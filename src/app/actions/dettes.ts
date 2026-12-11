"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { sql } from "@/lib/db";
import { exigerSession } from "@/lib/session";
import { abonnementBloque } from "@/lib/abonnement";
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
