/**
 * Vente au détail : un produit peut se vendre en gros (1 sac, 1 carton) et au détail (1 kg, 1 pot).
 * Le stock est toujours compté dans l'unité de détail : vendre 1 kg entame le sac automatiquement.
 */
export type Conditionnement = {
  unite: string;              // unité de détail (kg, pot…) ; vide = « pièce »
  unite_gros: string | null;  // unité de gros (sac, carton…)
  contenance: number | null;  // nombre d'unités de détail dans 1 unité de gros
  // 3e niveau facultatif (carton → paquet → bonbon) : unité intermédiaire et nombre d'unités de détail dedans
  unite_moyen?: string | null;
  contenance_moyen?: number | null;
};

export type Niveau = "gros" | "moyen" | "detail";

/** Vrai si le produit a une unité intermédiaire valide (entre le gros et le détail). */
export function aNiveauMoyen(p: Conditionnement): boolean {
  return venteAuDetail(p) && Boolean(p.unite_moyen?.trim()) && (p.contenance_moyen ?? 0) >= 2
    && p.contenance_moyen! < p.contenance! && p.contenance! % p.contenance_moyen! === 0;
}

/** Nombre d'unités de détail dans 1 unité du niveau donné. */
export function facteur(p: Conditionnement, u: Niveau): number {
  if (u === "gros" && venteAuDetail(p)) return p.contenance!;
  if (u === "moyen" && aNiveauMoyen(p)) return p.contenance_moyen!;
  return 1;
}

/** Nom de l'unité d'un niveau (« sac », « paquet », « kg »). */
export function nomNiveau(p: Conditionnement, u: Niveau): string {
  if (u === "gros" && venteAuDetail(p)) return p.unite_gros!;
  if (u === "moyen" && aNiveauMoyen(p)) return p.unite_moyen!;
  return p.unite;
}

/** Arrondi des quantités : 6 décimales, comme dans la base (NUMERIC(18,6)), pour vendre même « pour 5 F ». */
export const r3 = (x: number) => Math.round(x * 1e6) / 1e6;

/** Petite mesure du commerçant : 20 verres dans 1 kg, 50 F le verre. */
export type Mesure = { nom: string; parts: number; prix: number };
/** Tous les noms d'un produit : son nom, puis ceux que le commerçant a ajoutés. */
export const nomsProduit = (p: { nom: string; autres_noms?: string | null }): string[] =>
  [p.nom, ...(p.autres_noms ?? "").split(",").map((x) => x.trim()).filter(Boolean)];
const simple = (s: string) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
/** Recherche dans tous les noms, sans tenir compte des accents ni des majuscules. */
export const correspond = (p: { nom: string; autres_noms?: string | null; categorie?: string | null }, recherche: string) =>
  simple([...nomsProduit(p), p.categorie ?? ""].join(" ")).includes(simple(recherche.trim()));

/** « 0,5 », « 12 », « 1,25 » ; les toutes petites quantités gardent 2 chiffres utiles (« 0,00089 »). */
export function texteQte(x: number): string {
  if (x > 0 && x < 0.01) return new Intl.NumberFormat("fr-FR", { maximumSignificantDigits: 2 }).format(x);
  return new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 3 }).format(r3(x));
}

/** Unités usuelles proposées dans les champs (le boutiquier peut en écrire d'autres). */
export const UNITES_COURANTES = [
  "kg", "g", "litre", "cl", "mètre", "sac", "demi-sac", "carton", "paquet", "sachet", "pot", "boîte", "bouteille",
  "bidon", "casier", "pack", "canette", "fût", "verre", "pièce", "bonbon", "morceau", "douzaine", "tas", "botte", "rouleau", "plaquette", "barre", "tablette", "cigarette",
];
/** Unités pour lesquelles on vend naturellement des fractions (½ kg, ¼ litre, pour 100 F). */
export const UNITES_FRACTIONNABLES = ["kg", "g", "litre", "l", "cl", "mètre", "m", "metre", "kilo"];
export const estFractionnableParDefaut = (unite: string) => UNITES_FRACTIONNABLES.includes(unite.trim().toLowerCase());

/** Vrai si le produit se vend en gros ET au détail. */
export function venteAuDetail(p: Conditionnement): p is Conditionnement & { unite_gros: string; contenance: number } {
  return Boolean(p.unite_gros?.trim()) && (p.contenance ?? 0) >= 2;
}

/** Nombre d'unités de stock retirées pour une quantité vendue dans l'unité choisie. */
export function unitesDeStock(p: Conditionnement, quantite: number, unite: Niveau): number {
  return r3(quantite * facteur(p, unite));
}

/** « 3 sac + 12 kg », « 12 kg » ou « 12 » (produit simple sans unité). */
export function texteStock(stock: number, p: Conditionnement): string {
  const detail = p.unite.trim();
  if (!venteAuDetail(p)) return detail ? `${texteQte(stock)} ${detail}` : texteQte(stock);
  const gros = Math.floor(r3(stock) / p.contenance);
  let reste = r3(stock - gros * p.contenance);
  const morceaux: string[] = [];
  if (gros > 0) morceaux.push(`${gros} ${p.unite_gros}`);
  if (aNiveauMoyen(p)) {
    const moyens = Math.floor(reste / p.contenance_moyen!);
    reste = r3(reste - moyens * p.contenance_moyen!);
    if (moyens > 0) morceaux.push(`${moyens} ${p.unite_moyen}`);
  }
  if (reste > 0 || morceaux.length === 0) morceaux.push(`${texteQte(reste)} ${detail}`);
  return morceaux.join(" + ");
}

/** Prix de vente d'1 unité du niveau donné. */
export function prixNiveau(p: Conditionnement & { prix_vente: number; prix_vente_gros: number | null; prix_vente_moyen?: number | null }, u: Niveau): number {
  if (u === "gros" && venteAuDetail(p)) return p.prix_vente_gros ?? p.prix_vente * p.contenance;
  if (u === "moyen" && aNiveauMoyen(p)) return p.prix_vente_moyen ?? p.prix_vente * p.contenance_moyen!;
  return p.prix_vente;
}

/** Coût d’achat (FCFA, entier) d’une quantité vendue, sans arrondi intermédiaire. */
export function coutAchat(
  p: Conditionnement & { prix_achat: number; prix_achat_gros: number | null },
  quantite: number,
  unite: Niveau,
): number {
  if (!venteAuDetail(p)) return Math.round(p.prix_achat * quantite);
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
  prix_vente_moyen?: number | null;
}): { achat: number; vente: number } {
  const stock = Math.max(0, p.stock);
  if (!venteAuDetail(p)) return { achat: Math.round(stock * p.prix_achat), vente: Math.round(stock * p.prix_vente) };
  const achat = Math.round(stock * (p.prix_achat_gros != null ? p.prix_achat_gros / p.contenance : p.prix_achat));
  const pleins = Math.floor(r3(stock) / p.contenance);
  let reste = r3(stock - pleins * p.contenance);
  let vente = pleins * (p.prix_vente_gros ?? p.prix_vente * p.contenance);
  if (aNiveauMoyen(p)) {
    const moyens = Math.floor(reste / p.contenance_moyen!);
    reste = r3(reste - moyens * p.contenance_moyen!);
    vente += moyens * (p.prix_vente_moyen ?? p.prix_vente * p.contenance_moyen!);
  }
  vente = Math.round(vente + reste * p.prix_vente);
  return { achat, vente };
}

/**
 * Consigne due pour une ligne de vente : chaque unité de détail (bouteille) a sa consigne,
 * et chaque unité de gros vendue (casier) ajoute la consigne du casier vide.
 * Rien si le client rapporte ses vides, ou pour un produit vendu en fractions (litre au détail).
 */
export function consigneLigne(
  p: Conditionnement & { consigne: number | null; consigne_gros: number | null },
  quantite: number, unite: Niveau,
): { bouteilles: number; casiers: number; montant: number } {
  const bouteilles = Number.isInteger(quantite) ? Math.round(quantite * facteur(p, unite)) : 0;
  const casiers = unite === "gros" && venteAuDetail(p) && Number.isInteger(quantite) ? quantite : 0;
  const b = (p.consigne ?? 0) > 0 ? bouteilles : 0;
  const c = (p.consigne_gros ?? 0) > 0 ? casiers : 0;
  return { bouteilles: b, casiers: c, montant: b * (p.consigne ?? 0) + c * (p.consigne_gros ?? 0) };
}
