"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { sql } from "@/lib/db";
import { exigerSession } from "@/lib/session";
import { abonnementBloque } from "@/lib/abonnement";
import type { EtatForm } from "./auth";

const entier = z.coerce.number().int("err.entier").min(0, "err.negatif");

const schemaProduit = z.object({
  nom: z.string().trim().min(1, "err.nomProduit"),
  categorie: z.string().trim().optional(),
  prixAchat: entier,
  prixVente: entier,
  stock: entier,
  seuilAlerte: entier,
});

export async function enregistrerProduit(_: EtatForm, fd: FormData): Promise<EtatForm> {
  const s = await exigerSession();
  if (await abonnementBloque(s)) return { erreur: "err.abonnementExpire" };
  const r = schemaProduit.safeParse(Object.fromEntries(fd));
  if (!r.success) return { erreur: r.error.issues[0].message };
  const d = r.data;
  const id = Number(fd.get("id") || 0);

  if (id) {
    await sql`
      UPDATE produits SET nom = ${d.nom}, categorie = ${d.categorie || null},
        prix_achat = ${d.prixAchat}, prix_vente = ${d.prixVente},
        stock = ${d.stock}, seuil_alerte = ${d.seuilAlerte}
      WHERE id = ${id} AND boutique_id = ${s.boutiqueId}`;
  } else {
    await sql`
      INSERT INTO produits (boutique_id, nom, categorie, prix_achat, prix_vente, stock, seuil_alerte)
      VALUES (${s.boutiqueId}, ${d.nom}, ${d.categorie || null}, ${d.prixAchat}, ${d.prixVente}, ${d.stock}, ${d.seuilAlerte})`;
  }
  revalidatePath("/produits");
  return { ok: id ? "ok.produitModifie" : "ok.produitAjoute" };
}

export async function reapprovisionner(_: EtatForm, fd: FormData): Promise<EtatForm> {
  const s = await exigerSession();
  if (await abonnementBloque(s)) return { erreur: "err.abonnementExpire" };
  const id = Number(fd.get("id"));
  const quantite = Number(fd.get("quantite"));
  if (!Number.isInteger(quantite) || quantite <= 0) return { erreur: "err.quantite" };
  await sql`UPDATE produits SET stock = stock + ${quantite} WHERE id = ${id} AND boutique_id = ${s.boutiqueId}`;
  revalidatePath("/produits");
  return { ok: "ok.plusEnStock", vars: { n: quantite } };
}

export async function archiverProduit(fd: FormData) {
  const s = await exigerSession();
  if (await abonnementBloque(s)) return;
  await sql`UPDATE produits SET actif = false WHERE id = ${Number(fd.get("id"))} AND boutique_id = ${s.boutiqueId}`;
  revalidatePath("/produits");
}
