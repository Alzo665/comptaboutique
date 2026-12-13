import "server-only";
import { cookies } from "next/headers";
import { COOKIE_LANGUE, creerTraducteur, estLangue, type Dictionnaire, type Langue } from "./index";
import { fr } from "./fr";
import { obtenirDevise } from "@/lib/devise";
import { ff } from "./ff";
import { wo } from "./wo";
import { bm } from "./bm";
import { snk } from "./snk";
import { ha } from "./ha";
import { ln } from "./ln";
import { en } from "./en";
import { ar } from "./ar";
import { pt } from "./pt";
import { es } from "./es";

const DICTIONNAIRES: Record<Langue, Partial<Dictionnaire>> = { fr, ff, wo, bm, snk, ha, ln, en, ar, pt, es };

export function dictionnaire(langue: Langue): Partial<Dictionnaire> {
  return DICTIONNAIRES[langue];
}

export async function lireLangue(): Promise<Langue> {
  const v = (await cookies()).get(COOKIE_LANGUE)?.value;
  return estLangue(v) ? v : "fr";
}

/** Fonction de traduction pour les composants serveur et les actions. */
export async function obtenirT() {
  // {devise} est remplacé partout par la monnaie de la boutique (FCFA ou MRU)
  return creerTraducteur(dictionnaire(await lireLangue()), { devise: await obtenirDevise() });
}
