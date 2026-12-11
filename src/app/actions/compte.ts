"use server";

import bcrypt from "bcryptjs";
import { redirect } from "next/navigation";
import { z } from "zod";
import { sql } from "@/lib/db";
import { genererCodeSecours, normaliserCodeSecours } from "@/lib/codeSecours";
import { creerSession, exigerSession } from "@/lib/session";

export type EtatCode = { code?: string; erreur?: string } | undefined;
export type EtatForm = { erreur?: string; ok?: string } | undefined;

const MAX_ESSAIS_PAR_HEURE = 5;
// Hash factice : on fait le même calcul que l'utilisateur existe ou non,
// pour ne pas révéler par le temps de réponse quels numéros sont inscrits.
const HASH_FACTICE = bcrypt.hashSync("code-factice-jamais-valide", 10);

const tel = (v: string) => v.replace(/[\s.-]/g, "");

/** Crée (ou remplace) le code de secours de l'utilisateur connecté. */
export async function creerCodeSecours(): Promise<EtatCode> {
  const s = await exigerSession();
  const code = genererCodeSecours();
  const hash = await bcrypt.hash(code, 10);
  await sql`UPDATE utilisateurs SET code_secours = ${hash} WHERE id = ${s.utilisateurId}`;
  return { code };
}

const schemaReinit = z
  .object({
    telephone: z.string().trim().min(8, "Numéro de téléphone invalide"),
    code: z.string().trim().min(8, "Code de secours invalide"),
    motDePasse: z.string().min(6, "Le mot de passe doit faire au moins 6 caractères"),
    confirmation: z.string(),
  })
  .refine((d) => d.motDePasse === d.confirmation, { message: "Les deux mots de passe ne sont pas identiques" });

/** Mot de passe oublié : téléphone + code de secours → nouveau mot de passe. */
export async function reinitialiserMotDePasse(_: EtatForm, fd: FormData): Promise<EtatForm> {
  const r = schemaReinit.safeParse(Object.fromEntries(fd));
  if (!r.success) return { erreur: r.error.issues[0].message };
  const telephone = tel(r.data.telephone);
  const code = normaliserCodeSecours(r.data.code);

  const [{ n }] = await sql`
    SELECT COUNT(*)::int AS n FROM tentatives_reinit
    WHERE telephone = ${telephone} AND created_at > now() - interval '1 hour'`;
  if (n >= MAX_ESSAIS_PAR_HEURE) {
    return { erreur: "Trop d'essais. Patientez une heure avant de réessayer." };
  }

  const [u] = await sql`
    SELECT u.id, u.nom, u.code_secours, u.boutique_id, b.nom AS boutique
    FROM utilisateurs u JOIN boutiques b ON b.id = u.boutique_id
    WHERE u.telephone = ${telephone}`;
  const valide = await bcrypt.compare(code, u?.code_secours ?? HASH_FACTICE);

  if (!u || !u.code_secours || !valide) {
    await sql`INSERT INTO tentatives_reinit (telephone) VALUES (${telephone})`;
    return { erreur: "Téléphone ou code de secours incorrect." };
  }

  const hash = await bcrypt.hash(r.data.motDePasse, 10);
  // Le code est à usage unique : il est effacé, l'utilisateur en recrée un ensuite.
  await sql`UPDATE utilisateurs SET mot_de_passe = ${hash}, code_secours = NULL WHERE id = ${u.id}`;
  await sql`DELETE FROM tentatives_reinit WHERE telephone = ${telephone}`;

  await creerSession({ utilisateurId: u.id, boutiqueId: u.boutique_id, nom: u.nom, boutique: u.boutique });
  redirect("/compte?reinitialise=1");
}

const schemaChangement = z
  .object({
    actuel: z.string().min(1, "Indiquez votre mot de passe actuel"),
    motDePasse: z.string().min(6, "Le nouveau mot de passe doit faire au moins 6 caractères"),
    confirmation: z.string(),
  })
  .refine((d) => d.motDePasse === d.confirmation, { message: "Les deux mots de passe ne sont pas identiques" });

/** Changer son mot de passe quand on est connecté. */
export async function changerMotDePasse(_: EtatForm, fd: FormData): Promise<EtatForm> {
  const s = await exigerSession();
  const r = schemaChangement.safeParse(Object.fromEntries(fd));
  if (!r.success) return { erreur: r.error.issues[0].message };

  const [u] = await sql`SELECT mot_de_passe FROM utilisateurs WHERE id = ${s.utilisateurId}`;
  if (!u || !(await bcrypt.compare(r.data.actuel, u.mot_de_passe))) {
    return { erreur: "Mot de passe actuel incorrect." };
  }
  const hash = await bcrypt.hash(r.data.motDePasse, 10);
  await sql`UPDATE utilisateurs SET mot_de_passe = ${hash} WHERE id = ${s.utilisateurId}`;
  return { ok: "Mot de passe modifié." };
}
