"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { sql } from "@/lib/db";
import { exigerSession } from "@/lib/session";
import { abonnementBloque } from "@/lib/abonnement";
import type { EtatForm } from "./auth";
import { venteAuDetail, type Conditionnement } from "@/lib/unites";

const entier = z.coerce.number().int("err.entier").min(0, "err.negatif").max(1_000_000_000, "err.quantite");

const schemaProduit = z.object({
  nom: z.string().trim().min(1, "err.nomProduit").max(120),
  categorie: z.string().trim().max(80).optional(),
  unite: z.string().trim().max(20).optional(),
  prixAchat: entier,
  prixVente: entier,
  stock: entier,
  seuilAlerte: entier,
});

/** Vente au détail : unité de gros (sac), contenance (50 kg), prix du sac ; le stock est compté en unités de détail. */
const schemaDetail = z.object({
  unite: z.string().trim().min(1, "err.unitesDetail").max(20),
  uniteGros: z.string().trim().min(1, "err.unitesDetail").max(20),
  contenance: z.coerce.number().int("err.contenance").min(2, "err.contenance").max(100000, "err.contenance"),
  prixAchatGros: entier,
  prixVenteGros: entier,
  prixVente: entier,
  stockGros: entier,
  stockDetail: entier,
  seuilGros: entier,
});

export async function enregistrerProduit(_: EtatForm, fd: FormData): Promise<EtatForm> {
  const s = await exigerSession();
  if (await abonnementBloque(s)) return { erreur: "err.abonnementExpire" };
  const brut = Object.fromEntries(fd);
  const id = Number(fd.get("id") || 0);
  const nom = z.string().trim().min(1, "err.nomProduit").max(120).safeParse(brut.nom);
  if (!nom.success) return { erreur: nom.error.issues[0].message };
  const categorie = String(brut.categorie ?? "").trim().slice(0, 80) || null;

  let v: { unite: string; uniteGros: string | null; contenance: number | null; prixAchat: number; prixVente: number;
    prixAchatGros: number | null; prixVenteGros: number | null; stock: number; seuil: number };
  if (fd.get("detail") === "on") {
    const r = schemaDetail.safeParse(brut);
    if (!r.success) return { erreur: r.error.issues[0].message };
    const d = r.data;
    v = {
      unite: d.unite, uniteGros: d.uniteGros, contenance: d.contenance,
      prixAchat: Math.round(d.prixAchatGros / d.contenance), prixVente: d.prixVente,
      prixAchatGros: d.prixAchatGros, prixVenteGros: d.prixVenteGros,
      stock: d.stockGros * d.contenance + d.stockDetail, seuil: d.seuilGros * d.contenance,
    };
  } else {
    const r = schemaProduit.safeParse(brut);
    if (!r.success) return { erreur: r.error.issues[0].message };
    const d = r.data;
    v = { unite: d.unite ?? "", uniteGros: null, contenance: null, prixAchat: d.prixAchat, prixVente: d.prixVente,
      prixAchatGros: null, prixVenteGros: null, stock: d.stock, seuil: d.seuilAlerte };
  }

  if (v.stock > 2_000_000_000 || v.seuil > 2_000_000_000) return { erreur: "err.quantite" };

  if (id) {
    await sql`
      UPDATE produits SET nom = ${nom.data}, categorie = ${categorie}, unite = ${v.unite},
        unite_gros = ${v.uniteGros}, contenance = ${v.contenance},
        prix_achat = ${v.prixAchat}, prix_vente = ${v.prixVente},
        prix_achat_gros = ${v.prixAchatGros}, prix_vente_gros = ${v.prixVenteGros},
        stock = ${v.stock}, seuil_alerte = ${v.seuil}
      WHERE id = ${id} AND boutique_id = ${s.boutiqueId}`;
  } else {
    await sql`
      INSERT INTO produits (boutique_id, nom, categorie, unite, unite_gros, contenance, prix_achat, prix_vente,
        prix_achat_gros, prix_vente_gros, stock, seuil_alerte)
      VALUES (${s.boutiqueId}, ${nom.data}, ${categorie}, ${v.unite}, ${v.uniteGros}, ${v.contenance}, ${v.prixAchat},
        ${v.prixVente}, ${v.prixAchatGros}, ${v.prixVenteGros}, ${v.stock}, ${v.seuil})`;
  }
  revalidatePath("/produits");
  revalidatePath("/ventes");
  return { ok: id ? "ok.produitModifie" : "ok.produitAjoute" };
}

export async function reapprovisionner(_: EtatForm, fd: FormData): Promise<EtatForm> {
  const s = await exigerSession();
  if (await abonnementBloque(s)) return { erreur: "err.abonnementExpire" };
  const id = Number(fd.get("id"));
  const quantite = Number(fd.get("quantite"));
  if (!Number.isInteger(quantite) || quantite <= 0 || quantite > 1_000_000) return { erreur: "err.quantite" };
  const [p] = await sql`SELECT unite, unite_gros, contenance FROM produits WHERE id = ${id} AND boutique_id = ${s.boutiqueId}`;
  if (!p) return { erreur: "err.produitIntrouvable" };
  const enGros = fd.get("unite") !== "detail" && venteAuDetail(p as Conditionnement);
  const ajout = enGros ? quantite * (p.contenance as number) : quantite;
  await sql`UPDATE produits SET stock = stock + ${ajout} WHERE id = ${id} AND boutique_id = ${s.boutiqueId}`;
  revalidatePath("/produits");
  revalidatePath("/ventes");
  const unite = enGros ? p.unite_gros : p.unite;
  return { ok: "ok.plusEnStock", vars: { n: unite ? `${quantite} ${unite}` : quantite } };
}

export async function archiverProduit(fd: FormData) {
  const s = await exigerSession();
  if (await abonnementBloque(s)) return;
  await sql`UPDATE produits SET actif = false WHERE id = ${Number(fd.get("id"))} AND boutique_id = ${s.boutiqueId}`;
  revalidatePath("/produits");
}
