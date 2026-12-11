"use server";

import { revalidatePath } from "next/cache";
import { sql } from "@/lib/db";
import { estAdmin, PRIX_MENSUEL } from "@/lib/abonnement";
import { exigerSession } from "@/lib/session";

/** Prolonge l'abonnement d'une boutique (réservé à l'administrateur). */
export async function prolongerAbonnement(fd: FormData) {
  const s = await exigerSession();
  if (!(await estAdmin(s.utilisateurId))) return;
  const boutiqueId = Number(fd.get("boutiqueId"));
  const mois = Number(fd.get("mois"));
  if (!Number.isInteger(boutiqueId) || ![1, 3, 6, 12].includes(mois)) return;

  await sql.begin(async (tx) => {
    const [b] = await tx`SELECT abonnement_fin FROM boutiques WHERE id = ${boutiqueId} FOR UPDATE`;
    if (!b) return;
    // On repart de la date de fin si elle est dans le futur, sinon d'aujourd'hui.
    const [{ fin }] = await tx`
      UPDATE boutiques
      SET abonnement_fin = GREATEST(COALESCE(abonnement_fin, now()), now()) + make_interval(months => ${mois})
      WHERE id = ${boutiqueId} RETURNING abonnement_fin AS fin`;
    await tx`INSERT INTO paiements_abonnement (boutique_id, mois, montant, ancienne_fin, nouvelle_fin)
             VALUES (${boutiqueId}, ${mois}, ${mois * PRIX_MENSUEL}, ${b.abonnement_fin}, ${fin})`;
  });
  revalidatePath("/admin");
}
