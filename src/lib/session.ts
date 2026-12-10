import "server-only";
import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

const COOKIE = "cb_session";
const DUREE_JOURS = 30;

export type Session = {
  utilisateurId: number;
  boutiqueId: number;
  nom: string;
  boutique: string;
};

function cle() {
  const secret = process.env.SESSION_SECRET;
  if (!secret || secret.length < 16) {
    throw new Error("SESSION_SECRET manquante ou trop courte (16 caractères minimum).");
  }
  return new TextEncoder().encode(secret);
}

export async function creerSession(s: Session) {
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

export async function lireSession(): Promise<Session | null> {
  const jeton = (await cookies()).get(COOKIE)?.value;
  if (!jeton) return null;
  try {
    const { payload } = await jwtVerify(jeton, cle());
    return payload as unknown as Session;
  } catch {
    return null;
  }
}

export async function exigerSession(): Promise<Session> {
  const s = await lireSession();
  if (!s) redirect("/connexion");
  return s;
}

export async function supprimerSession() {
  (await cookies()).delete(COOKIE);
}
