import { fr, type Cle } from "./fr";
import { ff } from "./ff";

export type { Cle };
export type Langue = "fr" | "ff";
export const LANGUES: { code: Langue; nom: string }[] = [
  { code: "fr", nom: "Français" },
  { code: "ff", nom: "Pulaar" },
];
export const COOKIE_LANGUE = "cb_langue";

const DICTIONNAIRES: Record<Langue, Record<Cle, string>> = { fr, ff };

export function estLangue(v: unknown): v is Langue {
  return v === "fr" || v === "ff";
}

export type Traduire = (cle: Cle | string, vars?: Record<string, string | number>) => string;

/** Traduit une clé ; les clés inconnues (ex. message déjà rédigé) sont renvoyées telles quelles. */
export function traducteur(langue: Langue): Traduire {
  const dico = DICTIONNAIRES[langue];
  return (cle, vars) => {
    let texte: string = (dico as Record<string, string>)[cle] ?? (fr as Record<string, string>)[cle] ?? cle;
    if (vars) for (const [k, v] of Object.entries(vars)) texte = texte.replaceAll(`{${k}}`, String(v));
    return texte;
  };
}
