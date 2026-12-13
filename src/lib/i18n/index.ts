import { fr, type Cle } from "./fr";

export type { Cle };
export type Dictionnaire = Record<Cle, string>;

export const LANGUES = [
  { code: "fr", nom: "Français" },
  { code: "wo", nom: "Wolof" },
  { code: "ff", nom: "Pulaar" },
  { code: "bm", nom: "Bamanankan" },
  { code: "snk", nom: "Soninkanxaane" },
  { code: "ha", nom: "Hausa" },
  { code: "ln", nom: "Lingála" },
  { code: "en", nom: "English" },
  { code: "ar", nom: "العربية" },
  { code: "pt", nom: "Português" },
  { code: "es", nom: "Español" },
] as const;
export type Langue = (typeof LANGUES)[number]["code"];
export const COOKIE_LANGUE = "cb_langue";
export const LANGUES_RTL: readonly Langue[] = ["ar"];

export function estLangue(v: unknown): v is Langue {
  return typeof v === "string" && LANGUES.some((l) => l.code === v);
}

export type Traduire = (cle: Cle | string, vars?: Record<string, string | number>) => string;

/** Traduit une clé ; repli sur le français, puis sur la clé elle-même (ex. message déjà rédigé). */
export function creerTraducteur(dico: Partial<Dictionnaire>, defauts: Record<string, string | number> = {}): Traduire {
  return (cle, vars) => {
    let texte: string = (dico as Record<string, string>)[cle] ?? (fr as Record<string, string>)[cle] ?? cle;
    for (const [k, v] of Object.entries({ ...defauts, ...vars })) texte = texte.replaceAll(`{${k}}`, String(v));
    return texte;
  };
}
