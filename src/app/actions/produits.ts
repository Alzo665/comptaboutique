"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { sql } from "@/lib/db";
import { exigerGerant, exigerSession } from "@/lib/session";
import { abonnementBloque } from "@/lib/abonnement";
import type { EtatForm } from "./auth";
import { EMOJIS } from "@/lib/icones";
import { aNiveauMoyen, facteur, nomNiveau, nomsProduit, r3, texteQte, venteAuDetail, type Conditionnement, type Niveau } from "@/lib/unites";

const entier = z.coerce.number().int("err.entier").min(0, "err.negatif").max(1_000_000_000, "err.quantite");
/** Montant facultatif : champ vide = 0. */
const entierFacultatif = z.preprocess((x) => (x === "" || x == null ? 0 : x),
  z.coerce.number().int("err.entier").min(0, "err.negatif").max(1_000_000, "err.quantite"));

/** Quantité pouvant avoir une virgule (0,5 kg) ; arrondie à 3 décimales. */
const quantiteDec = z.coerce.number("err.quantite").min(0, "err.negatif").max(1_000_000_000, "err.quantite").transform(r3);

const schemaProduit = z.object({
  nom: z.string().trim().min(1, "err.nomProduit").max(120),
  categorie: z.string().trim().max(80).optional(),
  unite: z.string().trim().max(20).optional(),
  prixAchat: entier,
  prixVente: entier,
  stock: quantiteDec,
  seuilAlerte: quantiteDec,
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
  stockDetail: quantiteDec,
  seuilGros: entier,
});

/** 3e niveau facultatif : carton → paquet → bonbon. On saisit « paquets par carton » et « bonbons par paquet ». */
const schemaMoyen = z.object({
  uniteMoyen: z.string().trim().min(1, "err.uniteMoyen").max(20),
  moyensParGros: z.coerce.number().int("err.contenance").min(2, "err.contenance").max(100000, "err.contenance"),
  detailParMoyen: z.coerce.number().int("err.contenance").min(2, "err.contenance").max(100000, "err.contenance"),
  prixVenteMoyen: entier,
  stockMoyen: entier,
});

/** Petites mesures : « verre », 20 dans 1 kg, 50 F. */
const schemaMesures = z.array(z.object({
  nom: z.string().trim().min(1).max(20), parts: z.number().min(1).max(100000), prix: z.number().int().min(1).max(100_000_000),
})).max(8);

export async function enregistrerProduit(_: EtatForm, fd: FormData): Promise<EtatForm> {
  const s = await exigerGerant();
  if (await abonnementBloque(s)) return { erreur: "err.abonnementExpire" };
  const brut = Object.fromEntries(fd);
  const id = Number(fd.get("id") || 0);
  const nom = z.string().trim().min(1, "err.nomProduit").max(120).safeParse(brut.nom);
  if (!nom.success) return { erreur: nom.error.issues[0].message };
  const categorie = String(brut.categorie ?? "").trim().slice(0, 80) || null;
  const fractionnable = fd.get("fractionnable") === "on";
  // Consigne (bouteilles en verre, casiers) : facultative, 0 ou vide = pas de consigne
  const consigneOk = z.object({ consigne: entierFacultatif, consigneGros: entierFacultatif }).safeParse(brut);
  if (!consigneOk.success) return { erreur: consigneOk.error.issues[0].message };
  const consigne = fd.get("aConsigne") === "on" ? consigneOk.data.consigne || null : null;
  const consigneGros = fd.get("aConsigne") === "on" && fd.get("detail") === "on" ? consigneOk.data.consigneGros || null : null;

  // Les mots du commerçant : autres noms et petites mesures
  const autresNoms = String(brut.autresNoms ?? "").split(",").map((x) => x.trim().slice(0, 60)).filter(Boolean).slice(0, 15).join(", ") || null;
  let mesures: z.infer<typeof schemaMesures>;
  try {
    const m = schemaMesures.safeParse(JSON.parse(String(brut.mesures || "[]")));
    if (!m.success) return { erreur: "err.mesure" };
    mesures = m.data;
  } catch { return { erreur: "err.mesure" }; }
  if (new Set(mesures.map((m) => m.nom.toLowerCase())).size < mesures.length) return { erreur: "err.mesureDouble" };

  let v: { unite: string; uniteGros: string | null; contenance: number | null; prixAchat: number; prixVente: number;
    prixAchatGros: number | null; prixVenteGros: number | null; stock: number; seuil: number;
    uniteMoyen: string | null; contenanceMoyen: number | null; prixVenteMoyen: number | null };
  if (fd.get("detail") === "on") {
    // Avec un niveau intermédiaire, la contenance du gros = paquets par carton × bonbons par paquet
    let moyen: z.infer<typeof schemaMoyen> | null = null;
    if (fd.get("moyen") === "on") {
      const m = schemaMoyen.safeParse(brut);
      if (!m.success) return { erreur: m.error.issues[0].message };
      moyen = m.data;
    }
    const r = schemaDetail.safeParse(moyen ? { ...brut, contenance: moyen.moyensParGros * moyen.detailParMoyen } : brut);
    if (!r.success) return { erreur: r.error.issues[0].message };
    const d = r.data;
    v = {
      uniteMoyen: moyen?.uniteMoyen ?? null, contenanceMoyen: moyen?.detailParMoyen ?? null, prixVenteMoyen: moyen?.prixVenteMoyen ?? null,
      unite: d.unite, uniteGros: d.uniteGros, contenance: d.contenance,
      prixAchat: Math.round(d.prixAchatGros / d.contenance), prixVente: d.prixVente,
      prixAchatGros: d.prixAchatGros, prixVenteGros: d.prixVenteGros,
      stock: d.stockGros * d.contenance + (moyen ? moyen.stockMoyen * moyen.detailParMoyen : 0) + d.stockDetail, seuil: d.seuilGros * d.contenance,
    };
  } else {
    const r = schemaProduit.safeParse(brut);
    if (!r.success) return { erreur: r.error.issues[0].message };
    const d = r.data;
    v = { unite: d.unite ?? "", uniteGros: null, contenance: null, prixAchat: d.prixAchat, prixVente: d.prixVente,
      prixAchatGros: null, prixVenteGros: null, stock: d.stock, seuil: d.seuilAlerte,
      uniteMoyen: null, contenanceMoyen: null, prixVenteMoyen: null };
  }

  // Image : emoji de la liste, et/ou petite photo déjà réduite par le téléphone
  const iconeBrute = String(brut.icone ?? "");
  const icone = EMOJIS.has(iconeBrute) ? iconeBrute : null;
  const photoAction = String(brut.photoAction ?? "garder");
  let photo: Buffer | null = null, photoType: string | null = null;
  if (photoAction === "nouvelle") {
    const m = /^data:(image\/(?:webp|jpeg));base64,([A-Za-z0-9+/]+=*)$/.exec(String(brut.photo ?? ""));
    if (!m || m[2].length > 120_000) return { erreur: "err.photo" };
    photo = Buffer.from(m[2], "base64"); photoType = m[1];
  }

  if (v.stock > 2_000_000_000 || v.seuil > 2_000_000_000) return { erreur: "err.quantite" };
  v.stock = r3(v.stock);

  if (id) {
    await sql`
      UPDATE produits SET nom = ${nom.data}, categorie = ${categorie}, unite = ${v.unite},
        unite_gros = ${v.uniteGros}, contenance = ${v.contenance},
        prix_achat = ${v.prixAchat}, prix_vente = ${v.prixVente},
        prix_achat_gros = ${v.prixAchatGros}, prix_vente_gros = ${v.prixVenteGros},
        stock = ${v.stock}, seuil_alerte = ${v.seuil}, fractionnable = ${fractionnable},
        unite_moyen = ${v.uniteMoyen}, contenance_moyen = ${v.contenanceMoyen}, prix_vente_moyen = ${v.prixVenteMoyen},
        consigne = ${consigne}, consigne_gros = ${consigneGros}, icone = ${icone},
        autres_noms = ${autresNoms}, mesures = ${sql.json(mesures)}
      WHERE id = ${id} AND boutique_id = ${s.boutiqueId}`;
    if (photoAction === "nouvelle") {
      await sql`UPDATE produits SET photo = ${photo}, photo_type = ${photoType}, photo_v = photo_v + 1
                WHERE id = ${id} AND boutique_id = ${s.boutiqueId}`;
    } else if (photoAction === "retirer") {
      await sql`UPDATE produits SET photo = NULL, photo_type = NULL, photo_v = 0 WHERE id = ${id} AND boutique_id = ${s.boutiqueId}`;
    }
  } else {
    await sql`
      INSERT INTO produits (boutique_id, nom, categorie, unite, unite_gros, contenance, prix_achat, prix_vente,
        prix_achat_gros, prix_vente_gros, stock, seuil_alerte, fractionnable, unite_moyen, contenance_moyen, prix_vente_moyen,
        consigne, consigne_gros, icone, photo, photo_type, photo_v, autres_noms, mesures)
      VALUES (${s.boutiqueId}, ${nom.data}, ${categorie}, ${v.unite}, ${v.uniteGros}, ${v.contenance}, ${v.prixAchat},
        ${v.prixVente}, ${v.prixAchatGros}, ${v.prixVenteGros}, ${v.stock}, ${v.seuil}, ${fractionnable},
        ${v.uniteMoyen}, ${v.contenanceMoyen}, ${v.prixVenteMoyen}, ${consigne}, ${consigneGros},
        ${icone}, ${photo}, ${photoType}, ${photo ? 1 : 0}, ${autresNoms}, ${sql.json(mesures)})`;
  }
  revalidatePath("/produits");
  revalidatePath("/ventes");
  return { ok: id ? "ok.produitModifie" : "ok.produitAjoute" };
}

export async function reapprovisionner(_: EtatForm, fd: FormData): Promise<EtatForm> {
  const s = await exigerGerant();
  if (await abonnementBloque(s)) return { erreur: "err.abonnementExpire" };
  const id = Number(fd.get("id"));
  const quantite = r3(Number(String(fd.get("quantite") ?? "").replace(",", ".")));
  if (!Number.isFinite(quantite) || quantite <= 0 || quantite > 1_000_000) return { erreur: "err.quantite" };
  const [p] = await sql`SELECT unite, unite_gros, contenance, fractionnable, unite_moyen, contenance_moyen FROM produits WHERE id = ${id} AND boutique_id = ${s.boutiqueId}`;
  if (!p) return { erreur: "err.produitIntrouvable" };
  const c = p as unknown as Conditionnement & { fractionnable: boolean };
  const demande = fd.get("unite");
  const niveau: Niveau = demande === "detail" ? "detail" : demande === "moyen" && aNiveauMoyen(c) ? "moyen" : venteAuDetail(c) ? "gros" : "detail";
  const ajout = r3(quantite * facteur(c, niveau));
  await sql`UPDATE produits SET stock = stock + ${ajout} WHERE id = ${id} AND boutique_id = ${s.boutiqueId}`;
  revalidatePath("/produits");
  revalidatePath("/ventes");
  const unite = nomNiveau(c, niveau);
  return { ok: "ok.plusEnStock", vars: { n: unite ? `${texteQte(quantite)} ${unite}` : texteQte(quantite) } };
}

export async function archiverProduit(fd: FormData) {
  const s = await exigerGerant();
  if (await abonnementBloque(s)) return;
  await sql`UPDATE produits SET actif = false WHERE id = ${Number(fd.get("id"))} AND boutique_id = ${s.boutiqueId}`;
  revalidatePath("/produits");
}

/** L'application apprend un mot du commerçant : « suukara » désigne ce produit. Ouvert aux vendeurs : cela n'ajoute qu'un nom. */
export async function apprendreNom(id: number, mot: string): Promise<boolean> {
  const s = await exigerSession();
  const nom = String(mot).replace(/,/g, " ").replace(/\s+/g, " ").trim().slice(0, 60);
  if (!Number.isInteger(id) || nom.length < 2 || (await abonnementBloque(s))) return false;
  const [p] = await sql`SELECT nom, autres_noms FROM produits WHERE id = ${id} AND boutique_id = ${s.boutiqueId} AND actif`;
  if (!p) return false;
  const noms = nomsProduit(p as { nom: string; autres_noms: string | null });
  if (noms.length > 15) return false;
  if (!noms.some((x) => x.toLowerCase() === nom.toLowerCase())) {
    await sql`UPDATE produits SET autres_noms = ${[...noms.slice(1), nom].join(", ")} WHERE id = ${id} AND boutique_id = ${s.boutiqueId}`;
  }
  revalidatePath("/ventes");
  revalidatePath("/produits");
  return true;
}
