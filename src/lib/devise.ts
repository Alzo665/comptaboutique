import "server-only";
import { cache } from "react";
import { sql } from "@/lib/db";
import { lireSession } from "@/lib/session";
import { estDevise, montant, type Devise } from "@/lib/format";

/** Monnaie de la boutique connectée (lue une seule fois par requête). */
export const obtenirDevise = cache(async (): Promise<Devise> => {
  const s = await lireSession();
  if (!s) return "FCFA";
  const [b] = await sql`SELECT devise FROM boutiques WHERE id = ${s.boutiqueId}`;
  return estDevise(b?.devise) ? b.devise : "FCFA";
});

/** Fonction d'affichage des montants dans la monnaie de la boutique (composants serveur). */
export async function obtenirArgent() {
  const d = await obtenirDevise();
  return (n: number | string | null | undefined) => montant(n, d);
}
