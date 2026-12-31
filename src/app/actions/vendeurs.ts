"use server";

import bcrypt from "bcryptjs";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { sql } from "@/lib/db";
import { exigerGerant } from "@/lib/session";
import { abonnementBloque } from "@/lib/abonnement";
import type { EtatForm } from "./auth";

const MAX_VENDEURS = 20;
const motDePasse = z.string().min(6, "err.motDePasseCourt").max(72, "err.motDePasseCourt");

const schemaVendeur = z.object({
  nom: z.string().trim().min(2, "err.nomCourt").max(80),
  telephone: z.string().transform((v) => v.replace(/[\s.-]/g, "")).pipe(z.string().regex(/^\+?\d{8,15}$/, "err.telephone")),
  motDePasse,
});

/** Le gérant crée le compte d'un vendeur : même boutique, accès limité à la caisse. */
export async function creerVendeur(_: EtatForm, fd: FormData): Promise<EtatForm> {
  const s = await exigerGerant();
  if (await abonnementBloque(s)) return { erreur: "err.abonnementExpire" };
  const r = schemaVendeur.safeParse(Object.fromEntries(fd));
  if (!r.success) return { erreur: r.error.issues[0].message };
  const d = r.data;
  const [{ n }] = await sql`SELECT COUNT(*)::int AS n FROM utilisateurs WHERE boutique_id = ${s.boutiqueId} AND role = 'vendeur'`;
  if (n >= MAX_VENDEURS) return { erreur: "err.tropVendeurs" };
  const hash = await bcrypt.hash(d.motDePasse, 10);
  const cree = await sql`
    INSERT INTO utilisateurs (boutique_id, nom, telephone, mot_de_passe, role)
    VALUES (${s.boutiqueId}, ${d.nom}, ${d.telephone}, ${hash}, 'vendeur')
    ON CONFLICT (telephone) DO NOTHING RETURNING id`;
  if (cree.length === 0) return { erreur: "err.vendeurTelephone" };
  revalidatePath("/vendeurs");
  return { ok: "ok.vendeurCree", vars: { nom: d.nom } };
}

/** Bloque ou débloque un vendeur. Ses ventes restent dans l'historique. */
export async function basculerVendeur(fd: FormData) {
  const s = await exigerGerant();
  await sql`UPDATE utilisateurs SET actif = ${fd.get("actif") === "1"}
            WHERE id = ${Number(fd.get("id"))} AND boutique_id = ${s.boutiqueId} AND role = 'vendeur'`;
  revalidatePath("/vendeurs");
}

/** Nouveau mot de passe pour un vendeur ; ses téléphones déjà connectés sont déconnectés. */
export async function changerMotDePasseVendeur(_: EtatForm, fd: FormData): Promise<EtatForm> {
  const s = await exigerGerant();
  const r = motDePasse.safeParse(fd.get("motDePasse"));
  if (!r.success) return { erreur: r.error.issues[0].message };
  const hash = await bcrypt.hash(r.data, 10);
  const fait = await sql`
    UPDATE utilisateurs SET mot_de_passe = ${hash}, session_v = session_v + 1
    WHERE id = ${Number(fd.get("id"))} AND boutique_id = ${s.boutiqueId} AND role = 'vendeur' RETURNING id`;
  return fait.length ? { ok: "ok.motDePasseModifie" } : { erreur: "commun.erreurInconnue" };
}
