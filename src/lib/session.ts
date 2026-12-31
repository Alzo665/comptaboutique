import "server-only";
import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { sql } from "@/lib/db";

const COOKIE = "cb_session";
const DUREE_JOURS = 30;

export type Role = "proprietaire" | "vendeur";

/** Contenu du cookie. Le rôle n'y est pas : il est relu dans la base à chaque requête. */
type Jeton = { utilisateurId: number; boutiqueId: number; nom: string; boutique: string; v?: number };

export type Session = {
  utilisateurId: number;
  boutiqueId: number;
  nom: string;
  boutique: string;
  role: Role;
};

function cle() {
  const secret = process.env.SESSION_SECRET;
  if (!secret || secret.length < 16) {
    throw new Error("SESSION_SECRET manquante ou trop courte (16 caractères minimum).");
  }
  return new TextEncoder().encode(secret);
}

export async function creerSession(s: Jeton) {
  const jeton = await new SignJWT(s)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${DUREE_JOURS}d`)
    .sign(cle());
  (await cookies()).set(COOKIE, jeton, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: DUREE_JOURS * 24 * 3600,
  });
}

/** Session valable, ou null. Un vendeur bloqué, ou dont le mot de passe a été remplacé, est déconnecté aussitôt. */
export const lireSession = cache(async (): Promise<Session | null> => {
  const jeton = (await cookies()).get(COOKIE)?.value;
  if (!jeton) return null;
  let j: Jeton;
  try {
    j = (await jwtVerify(jeton, cle())).payload as unknown as Jeton;
  } catch {
    return null;
  }
  const [u] = await sql`SELECT nom, role, actif, session_v FROM utilisateurs WHERE id = ${j.utilisateurId} AND boutique_id = ${j.boutiqueId}`;
  if (!u || !u.actif || u.session_v !== (j.v ?? 0)) return null;
  return { utilisateurId: j.utilisateurId, boutiqueId: j.boutiqueId, nom: u.nom, boutique: j.boutique, role: u.role === "vendeur" ? "vendeur" : "proprietaire" };
});

export async function exigerSession(): Promise<Session> {
  const s = await lireSession();
  if (!s) redirect("/connexion");
  return s;
}

/** Pages et actions réservées au gérant : un vendeur est renvoyé à la caisse. */
export async function exigerGerant(): Promise<Session> {
  const s = await exigerSession();
  if (s.role !== "proprietaire") redirect("/ventes");
  return s;
}

export async function supprimerSession() {
  (await cookies()).delete(COOKIE);
}
