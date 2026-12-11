"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { sql } from "@/lib/db";
import { exigerSession } from "@/lib/session";
import { abonnementBloque } from "@/lib/abonnement";

const schemaVente = z.object({
  lignes: z
    .array(z.object({ produitId: z.number().int().positive(), quantite: z.number().int().positive() }))
    .min(1, "err.panierVide"),
  modePaiement: z.enum(["especes", "mobile_money", "carte", "credit"]),
  client: z.string().trim().max(100).optional(),
});

export type ResultatVente =
  | { ok: true; venteId: number; total: number }
  | { ok: false; erreur: string; vars?: Record<string, string | number> }; // erreur = clé de traduction

/** Erreur métier portant une clé de traduction. */
class ErreurVente extends Error {
  constructor(public cle: string, public vars?: Record<string, string | number>) { super(cle); }
}

export async function enregistrerVente(donnees: unknown): Promise<ResultatVente> {
  const s = await exigerSession();
  if (await abonnementBloque(s)) return { ok: false, erreur: "err.abonnementExpire" };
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
      const details: { id: number; nom: string; q: number; pv: number; pa: number }[] = [];

      for (const l of lignes) {
        // Verrouille la ligne pour éviter deux ventes simultanées du même stock
        const [p] = await tx`
          SELECT id, nom, prix_vente, prix_achat, stock FROM produits
          WHERE id = ${l.produitId} AND boutique_id = ${s.boutiqueId} AND actif FOR UPDATE`;
        if (!p) throw new ErreurVente("err.produitIntrouvable");
        if (p.stock < l.quantite) throw new ErreurVente("err.stockInsuffisant", { nom: p.nom, n: p.stock });
        total += p.prix_vente * l.quantite;
        benefice += (p.prix_vente - p.prix_achat) * l.quantite;
        details.push({ id: p.id, nom: p.nom, q: l.quantite, pv: p.prix_vente, pa: p.prix_achat });
      }

      const [v] = await tx`
        INSERT INTO ventes (boutique_id, utilisateur_id, total, benefice, mode_paiement, client)
        VALUES (${s.boutiqueId}, ${s.utilisateurId}, ${total}, ${benefice}, ${modePaiement}, ${client || null})
        RETURNING id`;

      for (const d of details) {
        await tx`INSERT INTO lignes_vente (vente_id, produit_id, nom_produit, quantite, prix_unitaire, prix_achat)
                 VALUES (${v.id}, ${d.id}, ${d.nom}, ${d.q}, ${d.pv}, ${d.pa})`;
        await tx`UPDATE produits SET stock = stock - ${d.q} WHERE id = ${d.id}`;
      }
      if (modePaiement === "credit") {
        const articles = details.map((d) => `${d.nom} × ${d.q}`).join(", ");
        await tx`INSERT INTO dettes (boutique_id, type, personne, montant, description, vente_id)
                 VALUES (${s.boutiqueId}, 'client', ${client!}, ${total}, ${`N°${v.id} : ${articles}`}, ${v.id})`;
      }
      return { venteId: v.id as number, total };
    });

    revalidatePath("/ventes");
    revalidatePath("/produits");
    revalidatePath("/tableau-de-bord");
    revalidatePath("/dettes");
    return { ok: true, ...res };
  } catch (e) {
    if (e instanceof ErreurVente) return { ok: false, erreur: e.cle, vars: e.vars };
    console.error("[ventes]", e);
    return { ok: false, erreur: "commun.erreurInconnue" };
  }
}
