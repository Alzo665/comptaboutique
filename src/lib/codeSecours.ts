import "server-only";
import { randomInt } from "node:crypto";

// Sans 0/O, 1/I/L : lisible et facile à recopier sur papier.
const ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";

/** Génère un code de secours du type « K7QM-3XPA ». */
export function genererCodeSecours(): string {
  let c = "";
  for (let i = 0; i < 8; i++) c += ALPHABET[randomInt(ALPHABET.length)];
  return `${c.slice(0, 4)}-${c.slice(4)}`;
}

/** Ignore espaces, tirets et minuscules dans la saisie. */
export function normaliserCodeSecours(saisie: string): string {
  const brut = saisie.toUpperCase().replace(/[^A-Z0-9]/g, "");
  return brut.length === 8 ? `${brut.slice(0, 4)}-${brut.slice(4)}` : brut;
}
