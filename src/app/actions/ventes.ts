"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { sql } from "@/lib/db";
import { exigerSession } from "@/lib/session";
import { abonnementBloque } from "@/lib/abonnement";
import { obtenirArgent } from "@/lib/devise";
import { aNiveauMoyen, consigneLigne, coutAchat, nomNiveau, prixNiveau, r3, texteQte, texteStock, unitesDeStock, venteAuDetail, type Conditionnement } from "@/lib/unites";

type ProduitVente = Conditionnement & {
  id: number; nom: string; prix_vente: number; prix_achat: number; stock: number;
  prix_achat_gros: number | null; prix_vente_gros: number | null; fractionnable: boolean; prix_vente_moyen: number | null;
  consigne: number | null; consigne_gros: number | null;
};

const schemaVente = z.object({
  lignes: z
    .array(z.object({
      produitId: z.number().int().positive(),
      // Quantité à virgule possible (0,5 kg) ; ou un montant (« pour 100 F ») dont la quantité découle
      quantite: z.number().positive().max(100000),
      unite: z.enum(["detail", "moyen", "gros"]).default("detail"),
      montant: z.number().int().positive().max(100_000_000).optional(),
      // Bouteilles consignées : vrai si le client rapporte autant de vides (pas de consigne à payer)
      videsRapportes: z.boolean().default(false),
    }))
    .min(1, "err.panierVide").max(200),
  modePaiement: z.enum(["especes", "mobile_money", "carte", "credit"]),
  client: z.string().trim().max(100).optional(),
});

export type ResultatVente =
  | { ok: true; venteId: number; total: number; consigne: number }
  | { ok: false; erreur: string; vars?: Record<string, string | number> }; // erreur = clé de traduction

/** Erreur métier portant une clé de traduction. */
class ErreurVente extends Error {
  constructor(public cle: string, public vars?: Record<string, string | number>) { super(cle); }
}

export async function enregistrerVente(donnees: unknown): Promise<ResultatVente> {
  const s = await exigerSession();
  if (await abonnementBloque(s)) return { ok: false, erreur: "err.abonnementExpire" };
  const argent = await obtenirArgent();
  const r = schemaVente.safeParse(donnees);
  if (!r.success) return { ok: false, erreur: r.error.issues[0].message };
  const { lignes, modePaiement, client } = r.data;
  if (modePaiement === "credit" && !client) {
    return { ok: false, erreur: "err.clientCredit" };
  }

  try {
    const res = await sql.begin(async (tx) => {
      let total = 0;
      let benefice = 0;
      // Consigne par produit (l'argent de consigne n'entre ni dans le total des ventes ni dans le bénéfice)
      const consignes = new Map<number, { nom: string; bouteilles: number; casiers: number; montant: number }>();
      const details: { id: number; nom: string; q: number; pv: number; pa: number; unite: string | null; qs: number; montant: number | null }[] = [];

      // Verrouille chaque produit une seule fois (ordre fixe) pour éviter deux ventes simultanées du même stock
      const ids = [...new Set(lignes.map((l) => l.produitId))].sort((a, b) => a - b);
      const produits = new Map<number, Record<string, unknown>>();
      for (const id of ids) {
        const [p] = await tx`
          SELECT id, nom, prix_vente, prix_achat, stock, unite, unite_gros, contenance, prix_achat_gros, prix_vente_gros, fractionnable,
                 unite_moyen, contenance_moyen, prix_vente_moyen, consigne, consigne_gros
          FROM produits WHERE id = ${id} AND boutique_id = ${s.boutiqueId} AND actif FOR UPDATE`;
        if (!p) throw new ErreurVente("err.produitIntrouvable");
        produits.set(id, p);
      }

      const besoin = new Map<number, number>();
      for (const l of lignes) {
        const p = produits.get(l.produitId)! as unknown as ProduitVente;
        const detail = venteAuDetail(p);
        if ((l.unite === "gros" && !detail) || (l.unite === "moyen" && !aNiveauMoyen(p))) throw new ErreurVente("err.produitIntrouvable");
        const fraction = l.montant != null || !Number.isInteger(l.quantite);
        // Fractions et montants : seulement pour l'unité de détail d'un produit « fractionnable » (kg, litre…)
        if (fraction && (!p.fractionnable || l.unite !== "detail")) throw new ErreurVente("err.fractionInterdite", { nom: p.nom });
        const pv = prixNiveau(p, l.unite);
        let quantite = r3(l.quantite);
        let montantLigne: number;
        if (l.montant != null) {
          if (pv <= 0) throw new ErreurVente("err.fractionInterdite", { nom: p.nom });
          quantite = r3(l.montant / pv);
          montantLigne = l.montant;
        } else {
          montantLigne = Math.round(pv * quantite);
        }
        if (quantite <= 0) throw new ErreurVente("err.quantite");
        const qs = unitesDeStock(p, quantite, l.unite);
        besoin.set(p.id, r3((besoin.get(p.id) ?? 0) + qs));
        if (r3(p.stock) < besoin.get(p.id)!) throw new ErreurVente("err.stockInsuffisant", { nom: p.nom, n: texteStock(p.stock, p) });
        const cout = coutAchat(p, quantite, l.unite);
        const unite = detail ? nomNiveau(p, l.unite) : (p.unite || null);
        total += montantLigne;
        benefice += montantLigne - cout;
        details.push({ id: p.id, nom: detail ? `${p.nom} (${unite})` : p.nom, q: quantite, pv, pa: Math.round(cout / quantite), unite, qs, montant: l.montant ?? null });
        if (!l.videsRapportes && l.montant == null) {
          const c = consigneLigne(p, quantite, l.unite);
          if (c.montant > 0) {
            const x = consignes.get(p.id) ?? { nom: p.nom, bouteilles: 0, casiers: 0, montant: 0 };
            consignes.set(p.id, { nom: p.nom, bouteilles: x.bouteilles + c.bouteilles, casiers: x.casiers + c.casiers, montant: x.montant + c.montant });
          }
        }
      }

      const totalConsigne = [...consignes.values()].reduce((a, c) => a + c.montant, 0);
      const [v] = await tx`
        INSERT INTO ventes (boutique_id, utilisateur_id, total, benefice, mode_paiement, client, consigne)
        VALUES (${s.boutiqueId}, ${s.utilisateurId}, ${total}, ${benefice}, ${modePaiement}, ${client || null}, ${totalConsigne})
        RETURNING id`;
      for (const [produitId, c] of consignes) {
        await tx`INSERT INTO consignes (boutique_id, produit_id, nom_produit, vente_id, client, type, bouteilles, casiers, montant)
                 VALUES (${s.boutiqueId}, ${produitId}, ${c.nom}, ${v.id}, ${client || null}, 'encaissee', ${c.bouteilles}, ${c.casiers}, ${c.montant})`;
      }

      for (const d of details) {
        await tx`INSERT INTO lignes_vente (vente_id, produit_id, nom_produit, quantite, prix_unitaire, prix_achat, unite, quantite_stock, montant)
                 VALUES (${v.id}, ${d.id}, ${d.nom}, ${d.q}, ${d.pv}, ${d.pa}, ${d.unite}, ${d.qs}, ${d.montant})`;
        await tx`UPDATE produits SET stock = stock - ${d.qs} WHERE id = ${d.id}`;
      }
      if (modePaiement === "credit") {
        const articles = details.map((d) => `${d.nom} × ${texteQte(d.q)}`).join(", ");
        const texteConsigne = totalConsigne > 0 ? ` + consigne ${argent(totalConsigne)}` : "";
        await tx`INSERT INTO dettes (boutique_id, type, personne, montant, description, vente_id)
                 VALUES (${s.boutiqueId}, 'client', ${client!}, ${total + totalConsigne}, ${`N°${v.id} : ${articles}${texteConsigne}`}, ${v.id})`;
      }
      return { venteId: v.id as number, total, consigne: totalConsigne };
    });

    revalidatePath("/ventes");
    revalidatePath("/produits");
    revalidatePath("/tableau-de-bord");
    revalidatePath("/dettes");
    revalidatePath("/consignes");
    return { ok: true, ...res };
  } catch (e) {
    if (e instanceof ErreurVente) return { ok: false, erreur: e.cle, vars: e.vars };
    console.error("[ventes]", e);
    return { ok: false, erreur: "commun.erreurInconnue" };
  }
}
