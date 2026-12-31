"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { sql } from "@/lib/db";
import { estAdmin, PRIX_MENSUEL } from "@/lib/abonnement";
import { exigerGerant, exigerSession } from "@/lib/session";
import type { EtatForm } from "./auth";

const schema = z.object({
  mois: z.coerce.number().refine((m) => [1, 3, 6, 12].includes(m), "err.champsVides"),
  moyen: z.enum(["wave", "orange_money"], "err.champsVides"),
  reference: z.string().transform((r) => r.replace(/\s+/g, "").toUpperCase()).pipe(z.string().regex(/^[A-Z0-9._-]{4,60}$/, "err.reference")),
  telephone: z.string().transform((t) => t.replace(/\D/g, "")).pipe(z.string().regex(/^\d{8,15}$/, "err.telephone")),
});

/** Le boutiquier déclare avoir payé (possible même quand l'abonnement est terminé). Le montant ne vient jamais du navigateur. */
export async function declarerPaiement(_: EtatForm, fd: FormData): Promise<EtatForm> {
  const s = await exigerGerant();
  const r = schema.safeParse(Object.fromEntries(fd));
  if (!r.success) return { erreur: r.error.issues[0].message };
  const d = r.data;
  try {
    const place = await sql.begin(async (tx) => {
      // Un verrou par boutique : deux envois simultanés ne dépassent pas la limite.
      await tx`SELECT id FROM boutiques WHERE id = ${s.boutiqueId} FOR UPDATE`;
      const [{ n }] = await tx`SELECT COUNT(*)::int AS n FROM demandes_paiement WHERE boutique_id = ${s.boutiqueId} AND statut = 'en_attente'`;
      if (n >= 3) return false;
      await tx`INSERT INTO demandes_paiement (boutique_id, mois, montant, moyen, reference, telephone)
               VALUES (${s.boutiqueId}, ${d.mois}, ${d.mois * PRIX_MENSUEL}, ${d.moyen}, ${d.reference}, ${d.telephone})`;
      return true;
    });
    if (!place) return { erreur: "err.paiementsEnCours" };
  } catch (e) {
    if ((e as { code?: string }).code === "23505") return { erreur: "err.referenceUtilisee" };
    throw e;
  }
  revalidatePath("/abonnement");
  return { ok: "ok.paiementDeclare" };
}

/** L'administrateur confirme l'argent reçu (l'abonnement reprend aussitôt) ou refuse la déclaration. */
export async function traiterPaiement(_: EtatForm, fd: FormData): Promise<EtatForm> {
  const s = await exigerSession();
  if (!(await estAdmin(s.utilisateurId))) return { erreur: "Action réservée à l'administrateur." };
  const id = Number(fd.get("id"));
  const decision = fd.get("decision");
  const motif = String(fd.get("motif") ?? "").trim().slice(0, 300);
  if (!Number.isInteger(id) || (decision !== "confirmer" && decision !== "refuser")) return { erreur: "Décision invalide." };
  if (decision === "refuser" && !motif) return { erreur: "Écrivez la raison du refus : le client la verra." };
  const fait = await sql.begin(async (tx) => {
    const [d] = await tx`SELECT * FROM demandes_paiement WHERE id = ${id} AND statut = 'en_attente' FOR UPDATE`;
    if (!d) return false;
    if (decision === "refuser") {
      await tx`UPDATE demandes_paiement SET statut = 'rejetee', motif_rejet = ${motif}, traite_le = now() WHERE id = ${id}`;
      return true;
    }
    const [b] = await tx`SELECT abonnement_fin FROM boutiques WHERE id = ${d.boutique_id} FOR UPDATE`;
    // On repart de la date de fin si elle est dans le futur, sinon d'aujourd'hui (aucun jour perdu).
    const [{ fin }] = await tx`
      UPDATE boutiques SET abonnement_fin = GREATEST(COALESCE(abonnement_fin, now()), now()) + make_interval(months => ${d.mois})
      WHERE id = ${d.boutique_id} RETURNING abonnement_fin AS fin`;
    await tx`INSERT INTO paiements_abonnement (boutique_id, mois, montant, ancienne_fin, nouvelle_fin)
             VALUES (${d.boutique_id}, ${d.mois}, ${d.montant}, ${b.abonnement_fin}, ${fin})`;
    await tx`UPDATE demandes_paiement SET statut = 'confirmee', traite_le = now() WHERE id = ${id}`;
    return true;
  });
  revalidatePath("/", "layout");
  return fait ? { ok: "Fait." } : { erreur: "Ce paiement a déjà été traité." };
}
