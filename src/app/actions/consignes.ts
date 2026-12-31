"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { sql } from "@/lib/db";
import { exigerSession } from "@/lib/session";
import { abonnementBloque } from "@/lib/abonnement";
import type { EtatForm } from "./auth";
import { obtenirArgent } from "@/lib/devise";

const schemaRetour = z.object({
  produitId: z.coerce.number().int().positive("err.produitIntrouvable"),
  bouteilles: z.coerce.number().int("err.entier").min(0, "err.negatif").max(100000, "err.quantite"),
  casiers: z.coerce.number().int("err.entier").min(0, "err.negatif").max(10000, "err.quantite"),
  client: z.string().trim().max(100).optional(),
});

/** Le client rapporte des bouteilles ou des casiers vides : on lui rend l'argent de la consigne. */
export async function rembourserConsigne(_: EtatForm, fd: FormData): Promise<EtatForm> {
  const s = await exigerSession();
  if (await abonnementBloque(s)) return { erreur: "err.abonnementExpire" };
  const r = schemaRetour.safeParse(Object.fromEntries(fd));
  if (!r.success) return { erreur: r.error.issues[0].message };
  const { produitId, bouteilles, casiers, client } = r.data;
  if (bouteilles + casiers === 0) return { erreur: "err.consigneRien" };

  return sql.begin(async (tx): Promise<EtatForm> => {
    const [p] = await tx`SELECT id, nom, consigne, consigne_gros FROM produits
                         WHERE id = ${produitId} AND boutique_id = ${s.boutiqueId} FOR UPDATE`;
    if (!p) return { erreur: "err.produitIntrouvable" };
    // On ne rembourse pas plus de vides que ce qui a été consigné pour ce produit
    const [enCours] = await tx`
      SELECT COALESCE(SUM(CASE WHEN type = 'encaissee' THEN bouteilles ELSE -bouteilles END), 0)::int AS bouteilles,
             COALESCE(SUM(CASE WHEN type = 'encaissee' THEN casiers ELSE -casiers END), 0)::int AS casiers
      FROM consignes WHERE boutique_id = ${s.boutiqueId} AND produit_id = ${produitId}`;
    if (bouteilles > enCours.bouteilles || casiers > enCours.casiers) {
      return { erreur: "err.consigneTropDeVides", vars: { b: String(enCours.bouteilles), c: String(enCours.casiers) } } as EtatForm;
    }
    const montant = bouteilles * (p.consigne ?? 0) + casiers * (p.consigne_gros ?? 0);
    await tx`INSERT INTO consignes (boutique_id, produit_id, nom_produit, client, type, bouteilles, casiers, montant, utilisateur_id)
             VALUES (${s.boutiqueId}, ${p.id}, ${p.nom}, ${client || null}, 'remboursee', ${bouteilles}, ${casiers}, ${montant}, ${s.utilisateurId})`;
    revalidatePath("/consignes");
    return { ok: "ok.consigneRemboursee", vars: { montant: (await obtenirArgent())(montant) } } as EtatForm;
  });
}
