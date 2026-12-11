"use server";

import bcrypt from "bcryptjs";
import { redirect } from "next/navigation";
import { z } from "zod";
import { sql } from "@/lib/db";
import { creerSession, supprimerSession } from "@/lib/session";

export type EtatForm = { erreur?: string; ok?: string } | undefined;

const tel = (v: string) => v.replace(/[\s.-]/g, "");

const schemaInscription = z.object({
  boutique: z.string().trim().min(2, "Nom de la boutique trop court"),
  ville: z.string().trim().optional(),
  nom: z.string().trim().min(2, "Votre nom est trop court"),
  telephone: z.string().trim().min(8, "Numéro de téléphone invalide"),
  motDePasse: z.string().min(6, "Le mot de passe doit faire au moins 6 caractères"),
});

export async function inscrire(_: EtatForm, fd: FormData): Promise<EtatForm> {
  const r = schemaInscription.safeParse(Object.fromEntries(fd));
  if (!r.success) return { erreur: r.error.issues[0].message };
  const d = r.data;
  const telephone = tel(d.telephone);

  const existe = await sql`SELECT 1 FROM utilisateurs WHERE telephone = ${telephone}`;
  if (existe.length) return { erreur: "Ce numéro est déjà utilisé. Connectez-vous." };

  const hash = await bcrypt.hash(d.motDePasse, 10);
  const [u] = await sql.begin(async (tx) => {
    const [b] = await tx`INSERT INTO boutiques (nom, ville) VALUES (${d.boutique}, ${d.ville || null}) RETURNING id`;
    return tx`INSERT INTO utilisateurs (boutique_id, nom, telephone, mot_de_passe)
              VALUES (${b.id}, ${d.nom}, ${telephone}, ${hash}) RETURNING id, boutique_id`;
  });

  await creerSession({ utilisateurId: u.id, boutiqueId: u.boutique_id, nom: d.nom, boutique: d.boutique });
  redirect("/compte?bienvenue=1");
}

export async function connecter(_: EtatForm, fd: FormData): Promise<EtatForm> {
  const telephone = tel(String(fd.get("telephone") ?? ""));
  const motDePasse = String(fd.get("motDePasse") ?? "");
  if (!telephone || !motDePasse) return { erreur: "Remplissez tous les champs." };

  const [u] = await sql`
    SELECT u.id, u.nom, u.mot_de_passe, u.boutique_id, b.nom AS boutique
    FROM utilisateurs u JOIN boutiques b ON b.id = u.boutique_id
    WHERE u.telephone = ${telephone}`;
  if (!u || !(await bcrypt.compare(motDePasse, u.mot_de_passe))) {
    return { erreur: "Téléphone ou mot de passe incorrect." };
  }

  await creerSession({ utilisateurId: u.id, boutiqueId: u.boutique_id, nom: u.nom, boutique: u.boutique });
  redirect("/tableau-de-bord");
}

export async function deconnecter() {
  await supprimerSession();
  redirect("/connexion");
}
