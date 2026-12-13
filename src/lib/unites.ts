/**
 * Vente au détail : un produit peut se vendre en gros (1 sac, 1 carton) et au détail (1 kg, 1 pot).
 * Le stock est toujours compté dans l'unité de détail : vendre 1 kg entame le sac automatiquement.
 */
export type Conditionnement = {
  unite: string;              // unité de détail (kg, pot…) ; vide = « pièce »
  unite_gros: string | null;  // unité de gros (sac, carton…)
  contenance: number | null;  // nombre d'unités de détail dans 1 unité de gros
};

/** Arrondi à 3 décimales (les quantités sont stockées en NUMERIC(14,3)). */
export const r3 = (x: number) => Math.round(x * 1000) / 1000;

/** « 0,5 », « 12 », « 1,25 » */
export function texteQte(x: number): string {
  return new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 3 }).format(r3(x));
}

/** Unités usuelles proposées dans les champs (le boutiquier peut en écrire d'autres). */
export const UNITES_COURANTES = [
  "kg", "g", "litre", "cl", "mètre", "sac", "demi-sac", "carton", "paquet", "sachet", "pot", "boîte", "bouteille",
  "bidon", "pièce", "bonbon", "morceau", "douzaine", "tas", "botte", "rouleau", "plaquette", "barre", "tablette", "cigarette",
];
/** Unités pour lesquelles on vend naturellement des fractions (½ kg, ¼ litre, pour 100 F). */
export const UNITES_FRACTIONNABLES = ["kg", "g", "litre", "l", "cl", "mètre", "m", "metre", "kilo"];
export const estFractionnableParDefaut = (unite: string) => UNITES_FRACTIONNABLES.includes(unite.trim().toLowerCase());

/** Vrai si le produit se vend en gros ET au détail. */
export function venteAuDetail(p: Conditionnement): p is Conditionnement & { unite_gros: string; contenance: number } {
  return Boolean(p.unite_gros?.trim()) && (p.contenance ?? 0) >= 2;
}

/** Nombre d'unités de stock retirées pour une quantité vendue dans l'unité choisie. */
export function unitesDeStock(p: Conditionnement, quantite: number, unite: "gros" | "detail"): number {
  return r3(unite === "gros" && venteAuDetail(p) ? quantite * p.contenance : quantite);
}

/** « 3 sac + 12 kg », « 12 kg » ou « 12 » (produit simple sans unité). */
export function texteStock(stock: number, p: Conditionnement): string {
  const detail = p.unite.trim();
  if (!venteAuDetail(p)) return detail ? `${texteQte(stock)} ${detail}` : texteQte(stock);
  const gros = Math.floor(r3(stock) / p.contenance);
  const reste = r3(stock - gros * p.contenance);
  const morceaux: string[] = [];
  if (gros > 0) morceaux.push(`${gros} ${p.unite_gros}`);
  if (reste > 0 || gros === 0) morceaux.push(`${texteQte(reste)} ${detail}`);
  return morceaux.join(" + ");
}

/** Coût d'achat (FCFA) d'une quantité vendue, sans arrondi intermédiaire. */
export function coutAchat(
  p: Conditionnement & { prix_achat: number; prix_achat_gros: number | null },
  quantite: number,
  unite: "gros" | "detail",
): number {
  if (!venteAuDetail(p)) return p.prix_achat * quantite;
  const parDetail = p.prix_achat_gros != null ? p.prix_achat_gros / p.contenance : p.prix_achat;
  return Math.round(parDetail * unitesDeStock(p, quantite, unite));
}

/**
 * Valeur de la marchandise en stock :
 * - achat : ce qu'elle a coûté (pour le détail, prix du sac ÷ contenance) ;
 * - vente : ce qu'elle rapportera, les unités de gros pleines au prix de gros et le reste au prix de détail.
 */
export function valeurStock(p: Conditionnement & {
  stock: number; prix_achat: number; prix_vente: number; prix_achat_gros: number | null; prix_vente_gros: number | null;
}): { achat: number; vente: number } {
  const stock = Math.max(0, p.stock);
  if (!venteAuDetail(p)) return { achat: Math.round(stock * p.prix_achat), vente: Math.round(stock * p.prix_vente) };
  const achat = Math.round(stock * (p.prix_achat_gros != null ? p.prix_achat_gros / p.contenance : p.prix_achat));
  const pleins = Math.floor(r3(stock) / p.contenance);
  const reste = r3(stock - pleins * p.contenance);
  const vente = Math.round(pleins * (p.prix_vente_gros ?? p.prix_vente * p.contenance) + reste * p.prix_vente);
  return { achat, vente };
}
