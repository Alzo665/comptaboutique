import type { Niveau } from "@/lib/unites";

/** Ventes faites sans réseau, gardées sur le téléphone jusqu'à leur envoi. */
export type LigneEnvoi = { produitId: number; quantite: number; unite: Niveau; montant?: number; videsRapportes?: boolean; prixVu: number };
export type VenteEnAttente = {
  ref: string; date: number;
  lignes: LigneEnvoi[]; modePaiement: string; client?: string;
  total: number; consigne: number; articles: string;
  stock: Record<number, number>;                         // unités de stock prises par produit
  erreur?: { cle: string; vars?: Record<string, string | number> }; // refusée par le serveur
};
export type Reponse =
  | { type: "ok"; venteId: number; total: number; consigne: number }
  | { type: "refus"; erreur: string; vars?: Record<string, string | number> }
  | { type: "session" }
  | { type: "reseau" };

const EVENEMENT = "file-ventes";
export const cleFile = (boutiqueId: number, utilisateurId: number) => `cb_ventes:${boutiqueId}:${utilisateurId}`;

export const lireBrut = (cle: string) => { try { return localStorage.getItem(cle) ?? "[]"; } catch { return "[]"; } };
export function lireFile(brut: string): VenteEnAttente[] {
  try { const l = JSON.parse(brut); return Array.isArray(l) ? l : []; } catch { return []; }
}
/** Lève une erreur si le téléphone refuse d'écrire (mémoire pleine) : la vente n'est alors pas annoncée comme gardée. */
function ecrire(cle: string, f: (l: VenteEnAttente[]) => VenteEnAttente[]) {
  localStorage.setItem(cle, JSON.stringify(f(lireFile(lireBrut(cle)))));
  window.dispatchEvent(new Event(EVENEMENT));
}
export const ajouterFile = (cle: string, v: VenteEnAttente) => ecrire(cle, (l) => (l.some((x) => x.ref === v.ref) ? l : [...l, v]));
export const retirerFile = (cle: string, ref: string) => ecrire(cle, (l) => l.filter((x) => x.ref !== ref));
export const marquerErreur = (cle: string, ref: string, erreur: VenteEnAttente["erreur"]) =>
  ecrire(cle, (l) => l.map((x) => (x.ref === ref ? { ...x, erreur } : x)));
export function ecouterFile(f: () => void) {
  window.addEventListener(EVENEMENT, f);
  window.addEventListener("storage", f);
  return () => { window.removeEventListener(EVENEMENT, f); window.removeEventListener("storage", f); };
}

export function nouvelleRef(): string {
  if (typeof crypto.randomUUID === "function") return crypto.randomUUID();
  return [...crypto.getRandomValues(new Uint8Array(16))].map((b) => b.toString(16).padStart(2, "0")).join("");
}

export async function envoyerVente(v: Pick<VenteEnAttente, "ref" | "date" | "lignes" | "modePaiement" | "client">, horsLigne: boolean): Promise<Reponse> {
  const arret = new AbortController();
  const minuterie = setTimeout(() => arret.abort(), 12_000);
  try {
    const rep = await fetch("/api/ventes", {
      method: "POST", headers: { "Content-Type": "application/json" }, signal: arret.signal,
      body: JSON.stringify({
        ref: v.ref, lignes: v.lignes, modePaiement: v.modePaiement, client: v.client,
        ...(horsLigne ? { horsLigne: { age: Math.max(0, (Date.now() - v.date) / 1000) } } : {}),
      }),
    });
    if (rep.status === 401) return { type: "session" };
    if (rep.status >= 500 || rep.status === 429) return { type: "reseau" };
    const r = await rep.json();
    return r.ok ? { type: "ok", venteId: r.venteId, total: r.total, consigne: r.consigne } : { type: "refus", erreur: r.erreur, vars: r.vars };
  } catch {
    return { type: "reseau" };
  } finally {
    clearTimeout(minuterie);
  }
}
