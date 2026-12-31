"use server";

import bcrypt from "bcryptjs";
import { redirect } from "next/navigation";
import { z } from "zod";
import { sql } from "@/lib/db";
import { creerSession, supprimerSession } from "@/lib/session";
import { DEVISES } from "@/lib/format";

/** erreur / ok contiennent une clé de traduction (voir src/lib/i18n/fr.ts). */
export type EtatForm = { erreur?: string; ok?: string; vars?: Record<string, string | number> } | undefined;

const tel = (v: string) => v.replace(/[\s.-]/g, "");

const schemaInscription = z.object({
  boutique: z.string().trim().min(2, "err.boutiqueCourt"),
  ville: z.string().trim().optional(),
  devise: z.enum(DEVISES).default("FCFA"),
  nom: z.string().trim().min(2, "err.nomCourt"),
  telephone: z.string().trim().min(8, "err.telephone"),
  motDePasse: z.string().min(6, "err.motDePasseCourt"),
});

export async function inscrire(_: EtatForm, fd: FormData): Promise<EtatForm> {
  const r = schemaInscription.safeParse(Object.fromEntries(fd));
  if (!r.success) return { erreur: r.error.issues[0].message };
  const d = r.data;
  const telephone = tel(d.telephone);

  const existe = await sql`SELECT 1 FROM utilisateurs WHERE telephone = ${telephone}`;
  if (existe.length) return { erreur: "err.telephoneUtilise" };

  const hash = await bcrypt.hash(d.motDePasse, 10);
  const [u] = await sql.begin(async (tx) => {
    const [b] = await tx`INSERT INTO boutiques (nom, ville, devise) VALUES (${d.boutique}, ${d.ville || null}, ${d.devise}) RETURNING id`;
    return tx`INSERT INTO utilisateurs (boutique_id, nom, telephone, mot_de_passe)
              VALUES (${b.id}, ${d.nom}, ${telephone}, ${hash}) RETURNING id, boutique_id`;
  });

  await creerSession({ utilisateurId: u.id, boutiqueId: u.boutique_id, nom: d.nom, boutique: d.boutique });
  redirect("/compte?bienvenue=1");
}

export async function connecter(_: EtatForm, fd: FormData): Promise<EtatForm> {
  const telephone = tel(String(fd.get("telephone") ?? ""));
  const motDePasse = String(fd.get("motDePasse") ?? "");
  if (!telephone || !motDePasse) return { erreur: "err.champsVides" };

  const [u] = await sql`
    SELECT u.id, u.nom, u.mot_de_passe, u.boutique_id, u.role, u.actif, u.session_v, b.nom AS boutique
    FROM utilisateurs u JOIN boutiques b ON b.id = u.boutique_id
    WHERE u.telephone = ${telephone}`;
  if (!u || !(await bcrypt.compare(motDePasse, u.mot_de_passe))) {
    return { erreur: "err.connexion" };
  }
  if (!u.actif) return { erreur: "err.compteBloque" };

  await creerSession({ utilisateurId: u.id, boutiqueId: u.boutique_id, nom: u.nom, boutique: u.boutique, v: u.session_v });
  redirect(u.role === "vendeur" ? "/ventes" : "/tableau-de-bord");
}

export async function deconnecter() {
  await supprimerSession();
  redirect("/connexion");
}
