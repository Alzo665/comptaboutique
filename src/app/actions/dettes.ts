"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { sql } from "@/lib/db";
import { exigerSession } from "@/lib/session";
import { abonnementBloque } from "@/lib/abonnement";
import { obtenirArgent } from "@/lib/devise";
import type { EtatForm } from "./auth";

const dateOpt = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional().or(z.literal(""));

const schemaDette = z.object({
  type: z.enum(["client", "fournisseur"]),
  personne: z.string().trim().min(1, "err.nomPersonne"),
  telephone: z.string().trim().optional(),
  montant: z.coerce.number().int().positive("err.montantPositif"),
  description: z.string().trim().optional(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "err.date"),
  echeance: dateOpt,
});

function rafraichir() {
  revalidatePath("/dettes");
  revalidatePath("/tableau-de-bord");
}

export async function ajouterDette(_: EtatForm, fd: FormData): Promise<EtatForm> {
  const s = await exigerSession();
  if (await abonnementBloque(s)) return { erreur: "err.abonnementExpire" };
  const r = schemaDette.safeParse(Object.fromEntries(fd));
  if (!r.success) return { erreur: r.error.issues[0].message };
  const d = r.data;
  await sql`
    INSERT INTO dettes (boutique_id, type, personne, telephone, montant, description, date_dette, echeance)
    VALUES (${s.boutiqueId}, ${d.type}, ${d.personne}, ${d.telephone || null}, ${d.montant},
            ${d.description || null}, ${d.date}, ${d.echeance || null})`;
  rafraichir();
  return { ok: "ok.dette" };
}

const schemaPaiement = z.object({
  type: z.enum(["client", "fournisseur"]),
  personne: z.string().trim().min(1, "err.nomPersonne").max(200),
  montant: z.coerce.number("err.montantPositif").int("err.entier").positive("err.montantPositif").max(2_000_000_000, "err.quantite"),
});

/**
 * Paiement d'une personne, même d'une partie : les dettes les plus anciennes sont réglées d'abord.
 * Une dette payée en partie est coupée en deux : la part payée (remboursée, gardée dans l'historique) et le reste dû.
 */
export async function enregistrerPaiementDette(_: EtatForm, fd: FormData): Promise<EtatForm> {
  const s = await exigerSession();
  if (await abonnementBloque(s)) return { erreur: "err.abonnementExpire" };
  const r = schemaPaiement.safeParse(Object.fromEntries(fd));
  if (!r.success) return { erreur: r.error.issues[0].message };
  const { type, personne, montant } = r.data;
  const argent = await obtenirArgent();
  const etat = await sql.begin(async (tx): Promise<NonNullable<EtatForm>> => {
    const ouvertes = await tx<{ id: number; montant: number }[]>`
      SELECT id, montant FROM dettes
      WHERE boutique_id = ${s.boutiqueId} AND type = ${type} AND NOT rembourse AND lower(trim(personne)) = lower(${personne})
      ORDER BY date_dette, id FOR UPDATE`;
    const du = ouvertes.reduce((a, d) => a + d.montant, 0);
    if (du === 0) return { erreur: "err.aucuneDette" };
    if (montant > du) return { erreur: "err.paiementTropGrand", vars: { montant: argent(du) } };
    let reste = montant;
    for (const d of ouvertes) {
      if (reste <= 0) break;
      if (reste >= d.montant) {
        await tx`UPDATE dettes SET rembourse = true, date_remboursement = now() WHERE id = ${d.id} AND boutique_id = ${s.boutiqueId}`;
        reste -= d.montant;
      } else {
        await tx`
          INSERT INTO dettes (boutique_id, type, personne, telephone, montant, description, vente_id, date_dette, echeance, rembourse, date_remboursement)
          SELECT boutique_id, type, personne, telephone, ${reste}, description, vente_id, date_dette, echeance, true, now()
          FROM dettes WHERE id = ${d.id} AND boutique_id = ${s.boutiqueId}`;
        await tx`UPDATE dettes SET montant = montant - ${reste} WHERE id = ${d.id} AND boutique_id = ${s.boutiqueId}`;
        reste = 0;
      }
    }
    return { ok: "ok.paiementDette", vars: { montant: argent(montant) } };
  });
  if (etat.ok) rafraichir();
  return etat;
}

/** Coche / décoche « remboursée ». */
export async function basculerRemboursement(id: number, rembourse: boolean) {
  const s = await exigerSession();
  if (await abonnementBloque(s)) return;
  await sql`
    UPDATE dettes SET rembourse = ${rembourse},
      date_remboursement = ${rembourse ? sql`now()` : null}
    WHERE id = ${id} AND boutique_id = ${s.boutiqueId}`;
  rafraichir();
}

export async function supprimerDette(fd: FormData) {
  const s = await exigerSession();
  if (await abonnementBloque(s)) return;
  await sql`DELETE FROM dettes WHERE id = ${Number(fd.get("id"))} AND boutique_id = ${s.boutiqueId}`;
  rafraichir();
}
