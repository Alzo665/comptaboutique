import "server-only";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { sql } from "@/lib/db";
import type { Session } from "@/lib/session";
import { etatAbonnement } from "@/lib/abonnement";
import { obtenirArgent } from "@/lib/devise";
import { aNiveauMoyen, consigneLigne, coutAchat, nomNiveau, prixNiveau, r3, texteQte, texteStock, unitesDeStock, venteAuDetail, type Conditionnement, type Mesure } from "@/lib/unites";

type ProduitVente = Conditionnement & {
  id: number; nom: string; prix_vente: number; prix_achat: number; stock: number;
  prix_achat_gros: number | null; prix_vente_gros: number | null; fractionnable: boolean; prix_vente_moyen: number | null;
  consigne: number | null; consigne_gros: number | null; mesures: Mesure[];
};

const schemaVente = z.object({
  lignes: z
    .array(z.object({
      produitId: z.number().int().positive(),
      // Quantité à virgule possible (0,5 kg) ; ou un montant (« pour 100 F ») dont la quantité découle
      quantite: z.number().positive().max(100000),
      unite: z.enum(["detail", "moyen", "gros"]).default("detail"),
      montant: z.number().int().positive().max(100_000_000).optional(),
      // Petite mesure du commerçant (« verre ») ; partsVues sert seulement si elle a disparu avant l'envoi d'une vente hors ligne
      mesure: z.string().trim().min(1).max(20).optional(),
      partsVues: z.number().min(1).max(100000).optional(),
      // Bouteilles consignées : vrai si le client rapporte autant de vides (pas de consigne à payer)
      videsRapportes: z.boolean().default(false),
      // Prix de l'unité affiché au vendeur : sert seulement aux ventes faites hors ligne
      prixVu: z.number().int().min(0).max(1_000_000_000).optional(),
    }))
    .min(1, "err.panierVide").max(200),
  modePaiement: z.enum(["especes", "mobile_money", "carte", "credit"]),
  client: z.string().trim().max(100).optional(),
  // Identifiant créé par le téléphone : la même vente envoyée deux fois n'est enregistrée qu'une fois
  ref: z.string().regex(/^[A-Za-z0-9-]{16,64}$/),
  // Vente déjà faite sans réseau : secondes écoulées depuis (et non une date : l'horloge du téléphone peut être fausse)
  horsLigne: z.object({ age: z.number().min(0).max(1e10) }).optional(),
});
const AGE_MAX = 90 * 86400;

export type ResultatVente =
  | { ok: true; venteId: number; total: number; consigne: number }
  | { ok: false; erreur: string; vars?: Record<string, string | number>; panne?: true }; // erreur = clé de traduction

/** Erreur métier portant une clé de traduction. */
class ErreurVente extends Error {
  constructor(public cle: string, public vars?: Record<string, string | number>) { super(cle); }
}

/**
 * Enregistre une vente (caisse en ligne, ou vente faite hors ligne puis envoyée).
 * Hors ligne, la marchandise est déjà partie et l'argent déjà encaissé : on ne refuse pas pour un stock insuffisant ou un prix
 * changé entre-temps, on enregistre ce qui s'est passé et on le signale au gérant (ventes.alerte).
 */
export async function enregistrerVente(s: Session, donnees: unknown): Promise<ResultatVente> {
  const r = schemaVente.safeParse(donnees);
  if (!r.success) return { ok: false, erreur: r.error.issues[0].message };
  const { lignes, modePaiement, client, ref } = r.data;
  const horsLigne = Boolean(r.data.horsLigne);
  const age = Math.min(r.data.horsLigne?.age ?? 0, AGE_MAX);

  const dejaFaite = async (): Promise<ResultatVente | null> => {
    const [v] = await sql`SELECT id, total, consigne FROM ventes WHERE boutique_id = ${s.boutiqueId} AND ref_client = ${ref}`;
    return v ? { ok: true, venteId: v.id, total: v.total, consigne: v.consigne } : null;
  };
  const deja = await dejaFaite();
  if (deja) return deja;

  // Une vente faite hors ligne quand l'abonnement était encore valable reste acceptée
  const abo = await etatAbonnement(s);
  if (!abo.actif && !(horsLigne && abo.fin.getTime() >= Date.now() - age * 1000)) return { ok: false, erreur: "err.abonnementExpire" };
  const argent = await obtenirArgent();
  if (modePaiement === "credit" && !client) {
    return { ok: false, erreur: "err.clientCredit" };
  }

  try {
    const res = await sql.begin(async (tx) => {
      let total = 0;
      let benefice = 0;
      const alerteStock = new Set<string>(), alertePrix = new Set<string>();
      // Consigne par produit (l'argent de consigne n'entre ni dans le total des ventes ni dans le bénéfice)
      const consignes = new Map<number, { nom: string; bouteilles: number; casiers: number; montant: number }>();
      const details: { id: number; nom: string; q: number; pv: number; pa: number; unite: string | null; qs: number; montant: number | null }[] = [];

      // Verrouille chaque produit une seule fois (ordre fixe) pour éviter deux ventes simultanées du même stock
      const ids = [...new Set(lignes.map((l) => l.produitId))].sort((a, b) => a - b);
      const produits = new Map<number, Record<string, unknown>>();
      for (const id of ids) {
        const [p] = await tx`
          SELECT id, nom, prix_vente, prix_achat, stock, unite, unite_gros, contenance, prix_achat_gros, prix_vente_gros, fractionnable,
                 unite_moyen, contenance_moyen, prix_vente_moyen, consigne, consigne_gros, mesures
          FROM produits WHERE id = ${id} AND boutique_id = ${s.boutiqueId} AND (actif OR ${horsLigne}) FOR UPDATE`;
        if (!p) throw new ErreurVente("err.produitIntrouvable");
        produits.set(id, p);
      }

      const besoin = new Map<number, number>();
      for (const l of lignes) {
        const p = produits.get(l.produitId)! as unknown as ProduitVente;
        const detail = venteAuDetail(p);
        if ((l.unite === "gros" && !detail) || (l.unite === "moyen" && !aNiveauMoyen(p))) throw new ErreurVente("err.produitIntrouvable");
        const fraction = l.montant != null || !Number.isInteger(l.quantite);
        // Fractions, montants et petites mesures : pour tous les produits, dans leur unité de détail
        if ((fraction || l.mesure) && l.unite !== "detail") throw new ErreurVente("err.quantite");
        let mesure = l.mesure ? p.mesures.find((m) => m.nom === l.mesure) : undefined;
        if (l.mesure && !mesure) {
          if (!horsLigne || !l.partsVues || l.prixVu == null) throw new ErreurVente("err.mesureChangee", { nom: p.nom });
          mesure = { nom: l.mesure, parts: l.partsVues, prix: l.prixVu };
          alertePrix.add(p.nom);
        }
        const prixActuel = mesure ? mesure.prix : prixNiveau(p, l.unite);
        const pv = horsLigne ? l.prixVu ?? prixActuel : prixActuel;
        if (pv !== prixActuel) alertePrix.add(p.nom);
        let quantite = r3(l.quantite);
        let montantLigne: number;
        if (l.montant != null) {
          if (pv <= 0) throw new ErreurVente("err.sansPrix", { nom: p.nom });
          quantite = r3(l.montant / pv);
          montantLigne = l.montant;
        } else {
          montantLigne = Math.round(pv * quantite);
        }
        if (quantite <= 0) throw new ErreurVente("err.quantite");
        const qs = mesure ? r3(quantite / mesure.parts) : unitesDeStock(p, quantite, l.unite);
        if (qs <= 0) throw new ErreurVente("err.quantite");
        besoin.set(p.id, r3((besoin.get(p.id) ?? 0) + qs));
        if (r3(p.stock) < besoin.get(p.id)!) {
          if (!horsLigne) throw new ErreurVente("err.stockInsuffisant", { nom: p.nom, n: texteStock(p.stock, p) });
          alerteStock.add(p.nom);
        }
        const cout = coutAchat(p, mesure ? qs : quantite, l.unite);
        const unite = mesure ? mesure.nom : detail ? nomNiveau(p, l.unite) : (p.unite || null);
        total += montantLigne;
        benefice += montantLigne - cout;
        details.push({ id: p.id, nom: detail || mesure ? `${p.nom} (${unite})` : p.nom, q: quantite, pv, pa: Math.round(cout / quantite), unite, qs, montant: l.montant ?? null });
        if (!l.videsRapportes && l.montant == null && !mesure) {
          const c = consigneLigne(p, quantite, l.unite);
          if (c.montant > 0) {
            const x = consignes.get(p.id) ?? { nom: p.nom, bouteilles: 0, casiers: 0, montant: 0 };
            consignes.set(p.id, { nom: p.nom, bouteilles: x.bouteilles + c.bouteilles, casiers: x.casiers + c.casiers, montant: x.montant + c.montant });
          }
        }
      }

      const totalConsigne = [...consignes.values()].reduce((a, c) => a + c.montant, 0);
      const alerte = alerteStock.size + alertePrix.size > 0 ? { stock: [...alerteStock], prix: [...alertePrix] } : null;
      const [v] = await tx`
        INSERT INTO ventes (boutique_id, utilisateur_id, total, benefice, mode_paiement, client, consigne, ref_client, hors_ligne, alerte, created_at)
        VALUES (${s.boutiqueId}, ${s.utilisateurId}, ${total}, ${benefice}, ${modePaiement}, ${client || null}, ${totalConsigne},
                ${ref}, ${horsLigne}, ${alerte ? tx.json(alerte) : null}, now() - make_interval(secs => ${age}))
        RETURNING id`;
      for (const [produitId, c] of consignes) {
        await tx`INSERT INTO consignes (boutique_id, produit_id, nom_produit, vente_id, client, type, bouteilles, casiers, montant, utilisateur_id, created_at)
                 VALUES (${s.boutiqueId}, ${produitId}, ${c.nom}, ${v.id}, ${client || null}, 'encaissee', ${c.bouteilles}, ${c.casiers}, ${c.montant}, ${s.utilisateurId}, now() - make_interval(secs => ${age}))`;
      }

      for (const d of details) {
        await tx`INSERT INTO lignes_vente (vente_id, produit_id, nom_produit, quantite, prix_unitaire, prix_achat, unite, quantite_stock, montant)
                 VALUES (${v.id}, ${d.id}, ${d.nom}, ${d.q}, ${d.pv}, ${d.pa}, ${d.unite}, ${d.qs}, ${d.montant})`;
        await tx`UPDATE produits SET stock = CASE WHEN stock - ${d.qs} < 0.0005 THEN 0 ELSE stock - ${d.qs} END WHERE id = ${d.id}`;
      }
      if (modePaiement === "credit") {
        const articles = details.map((d) => `${d.nom} × ${texteQte(d.q)}`).join(", ");
        const texteConsigne = totalConsigne > 0 ? ` + consigne ${argent(totalConsigne)}` : "";
        await tx`INSERT INTO dettes (boutique_id, type, personne, montant, description, vente_id, date_dette)
                 VALUES (${s.boutiqueId}, 'client', ${client!}, ${total + totalConsigne}, ${`N°${v.id} : ${articles}${texteConsigne}`}, ${v.id}, (now() - make_interval(secs => ${age}))::date)`;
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
    // Deux envois simultanés de la même vente : le second retrouve la vente du premier
    if ((e as { code?: string }).code === "23505") { const v = await dejaFaite(); if (v) return v; }
    console.error("[ventes]", e);
    return { ok: false, erreur: "commun.erreurInconnue", panne: true };
  }
}
