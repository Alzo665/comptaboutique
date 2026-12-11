import "server-only";
import { cookies } from "next/headers";
import { COOKIE_LANGUE, estLangue, traducteur, type Langue } from "./index";

export async function lireLangue(): Promise<Langue> {
  const v = (await cookies()).get(COOKIE_LANGUE)?.value;
  return estLangue(v) ? v : "fr";
}

/** Fonction de traduction pour les composants serveur et les actions. */
export async function obtenirT() {
  return traducteur(await lireLangue());
}
