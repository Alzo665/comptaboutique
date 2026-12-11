"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { sql } from "@/lib/db";
import { exigerSession } from "@/lib/session";
import { abonnementBloque } from "@/lib/abonnement";
import { CATEGORIES_DEPENSE } from "@/lib/format";
import type { EtatForm } from "./auth";

const schemaDepense = z.object({
  libelle: z.string().trim().min(1, "err.libelle"),
  categorie: z.enum(CATEGORIES_DEPENSE, "err.categorie"),
  montant: z.coerce.number().int().positive("err.montantPositif"),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "err.date"),
});

export async function ajouterDepense(_: EtatForm, fd: FormData): Promise<EtatForm> {
  const s = await exigerSession();
  if (await abonnementBloque(s)) return { erreur: "err.abonnementExpire" };
  const r = schemaDepense.safeParse(Object.fromEntries(fd));
  if (!r.success) return { erreur: r.error.issues[0].message };
  const d = r.data;
  await sql`INSERT INTO depenses (boutique_id, libelle, categorie, montant, date_depense)
            VALUES (${s.boutiqueId}, ${d.libelle}, ${d.categorie}, ${d.montant}, ${d.date})`;
  revalidatePath("/depenses");
  revalidatePath("/tableau-de-bord");
  return { ok: "ok.depense" };
}

export async function supprimerDepense(fd: FormData) {
  const s = await exigerSession();
  if (await abonnementBloque(s)) return;
  await sql`DELETE FROM depenses WHERE id = ${Number(fd.get("id"))} AND boutique_id = ${s.boutiqueId}`;
  revalidatePath("/depenses");
  revalidatePath("/tableau-de-bord");
}
