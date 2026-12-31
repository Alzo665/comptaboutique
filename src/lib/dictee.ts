/**
 * Comprend une phrase dictée en français pour ajouter un produit :
 * « Riz parfumé 10 sacs acheté 15 000 vendu 17 000 » → nom, quantité, unité, prix d'achat, prix de vente.
 * Module pur : rien n'est enregistré ici, le boutiquier vérifie toujours avant.
 */
import { aNiveauMoyen, nomsProduit, venteAuDetail, type Conditionnement, type Niveau } from "./unites";

export type Dictee = { nom?: string; quantite?: number; unite?: string; achat?: number; vente?: number };

/** Produits courants proposés d'avance : le boutiquier touche, puis dit seulement la quantité et les prix. */
export const PRODUITS_COURANTS: { nom: string; unite: string }[] = [
  { nom: "Riz", unite: "sac" }, { nom: "Huile", unite: "bidon" }, { nom: "Sucre", unite: "sac" }, { nom: "Lait en poudre", unite: "sachet" },
  { nom: "Oignon", unite: "sac" }, { nom: "Pomme de terre", unite: "sac" }, { nom: "Savon", unite: "pièce" }, { nom: "Lessive", unite: "sachet" },
  { nom: "Eau de Javel", unite: "bouteille" }, { nom: "Café", unite: "sachet" }, { nom: "Thé", unite: "paquet" }, { nom: "Tomate concentrée", unite: "boîte" },
  { nom: "Bouillon cube", unite: "paquet" }, { nom: "Sel", unite: "sachet" }, { nom: "Farine", unite: "sac" }, { nom: "Mil", unite: "sac" },
  { nom: "Spaghetti", unite: "paquet" }, { nom: "Couscous", unite: "paquet" }, { nom: "Sardines", unite: "boîte" }, { nom: "Œufs", unite: "plateau" },
  { nom: "Mayonnaise", unite: "pot" }, { nom: "Beurre", unite: "pot" }, { nom: "Vinaigre", unite: "bouteille" }, { nom: "Biscuits", unite: "paquet" },
  { nom: "Bonbons", unite: "paquet" }, { nom: "Eau minérale", unite: "bouteille" }, { nom: "Boisson gazeuse", unite: "bouteille" }, { nom: "Jus", unite: "bouteille" },
  { nom: "Couches bébé", unite: "paquet" }, { nom: "Papier hygiénique", unite: "rouleau" }, { nom: "Dentifrice", unite: "pièce" }, { nom: "Allumettes", unite: "boîte" },
  { nom: "Bougies", unite: "paquet" }, { nom: "Piles", unite: "paquet" }, { nom: "Cahier", unite: "pièce" }, { nom: "Stylo", unite: "pièce" },
];

export const sansAccent = (s: string) => s.toLowerCase().replace(/œ/g, "oe").normalize("NFD").replace(/[\u0300-\u036f]/g, "");
/** Même nom à la casse, aux accents et aux espaces près. */
export const cleNom = (s: string) => sansAccent(s).replace(/[^a-z0-9]+/g, " ").trim();

const CONTENANTS: Record<string, string> = {
  sac: "sac", sacs: "sac", carton: "carton", cartons: "carton", paquet: "paquet", paquets: "paquet", sachet: "sachet", sachets: "sachet",
  pot: "pot", pots: "pot", boite: "boîte", boites: "boîte", bouteille: "bouteille", bouteilles: "bouteille", bidon: "bidon", bidons: "bidon",
  casier: "casier", casiers: "casier", pack: "pack", packs: "pack", canette: "canette", canettes: "canette", piece: "pièce", pieces: "pièce",
  douzaine: "douzaine", douzaines: "douzaine", rouleau: "rouleau", rouleaux: "rouleau", plateau: "plateau", plateaux: "plateau",
  plaquette: "plaquette", plaquettes: "plaquette", barre: "barre", barres: "barre", tablette: "tablette", tablettes: "tablette", tas: "tas",
  botte: "botte", bottes: "botte", fut: "fût", futs: "fût", caisse: "caisse", caisses: "caisse", morceau: "morceau", morceaux: "morceau", "demi-sac": "demi-sac", "demi-sacs": "demi-sac",
};
const MESURES: Record<string, string> = {
  kg: "kg", kilo: "kg", kilos: "kg", kilogramme: "kg", kilogrammes: "kg", g: "g", gramme: "g", grammes: "g", litre: "litre", litres: "litre", l: "litre",
  cl: "cl", centilitre: "cl", centilitres: "cl", metre: "mètre", metres: "mètre",
};
// La reconnaissance vocale écrit souvent « acheter » ou « vends » pour « acheté » et « vendu ».
const ACHAT = /^(achete|achetes|achetee|achetees|acheter|achetez|achat|achats|achetais|coute|coutent|cout)$/;
const VENTE = /^(vend|vends|vendu|vendus|vendue|vendues|vendre|vendez|vente|ventes|revendu|revendus|revends|revente)$/;
const STOCK = /^(quantite|stock)$/;

const UNITES: Record<string, number> = { zero: 0, un: 1, une: 1, deux: 2, trois: 3, quatre: 4, cinq: 5, six: 6, sept: 7, huit: 8, neuf: 9, dix: 10, onze: 11,
  douze: 12, treize: 13, quatorze: 14, quinze: 15, seize: 16, vingt: 20, vingts: 20, trente: 30, quarante: 40, cinquante: 50, soixante: 60 };

type Jeton = { brut: string; s: string; n?: number };

/** Lit un nombre en lettres à partir du mot i (« dix-sept mille cinq cents »). */
function nombreEnLettres(j: Jeton[], i: number): { n: number; fin: number } | null {
  let total = 0, bloc = 0, k = i, lu = false;
  for (; k < j.length; k++) {
    const m = j[k].s;
    if (m in UNITES) {
      const v = UNITES[m];
      if (v === 20 && bloc % 100 === 4) bloc += 76; // quatre-vingt
      else if (lu && bloc % 10 !== 0 && !(bloc % 100 === 10 && v < 10)) break;
      else if (lu && bloc % 100 !== 0 && v >= 20) break;
      else bloc += v;
      lu = true;
    } else if (/^cents?$/.test(m)) { bloc = (bloc % 100 || 1) * 100; lu = true; }
    else if (m === "mille") { total += (bloc || 1) * 1000; bloc = 0; lu = true; }
    else if (/^millions?$/.test(m) && lu) { total += (bloc || 1) * 1_000_000; bloc = 0; }
    else if (m === "et" && lu && /^(un|une|onze)$/.test(j[k + 1]?.s ?? "")) continue;
    else break;
  }
  return lu ? { n: total + bloc, fin: k } : null;
}

function decouper(phrase: string): Jeton[] {
  const propre = phrase
    .replace(/[\u00a0\u202f\u2009]/g, " ").replace(/[’`]/g, "'")
    // « un demi-kilo », « 1/2 kg », « ½ litre » → 0.5 ; « trois quarts » → 0.75 ; « un quart » → 0.25
    .replace(/(^|\s)(?:une?\s+|1\s+)?demi[ -](?=(?:kilo|kg|litre|l\b|m[eè]tre))/gi, "$1 0.5 ")
    .replace(/½|\b1\/2\b/g, " 0.5 ").replace(/¾|\b3\/4\b|\btrois[ -]quarts?\b/gi, " 0.75 ").replace(/¼|\b1\/4\b|\bun[ -]quart\b/gi, " 0.25 ")
    // « 15 000 », « 15.000 » → 15000 ; « 2,5 » → 2.5
    .replace(/\b\d{1,3}(?:[ .]\d{3})+\b/g, (x) => x.replace(/[ .]/g, ""))
    .replace(/(\d),(\d)/g, "$1.$2")
    .replace(/(\d)([a-zà-ÿ])/gi, "$1 $2")
    .replace(/\b([dljmnstDLJMNST])'/g, "$1' ")
    .replace(/(?!(?<=\d)\.(?=\d))[.,;:!?«»"()]/g, " , ");
  const mots = propre.split(/\s+/).filter(Boolean).flatMap((m) => {
    // Tiret : séparé seulement dans un nombre en lettres (« dix-sept »), gardé dans un nom (« demi-sac »)
    const p = m.split("-");
    return p.length > 1 && p.every((x) => sansAccent(x) in UNITES || /^(cents?|mille|et)$/i.test(x)) ? p : [m];
  });
  const j: Jeton[] = mots.map((m) => ({ brut: m, s: sansAccent(m), ...(/^\d+(\.\d+)?$/.test(m) ? { n: Number(m) } : {}) }));
  const r: Jeton[] = [];
  for (let i = 0; i < j.length; i++) {
    // « 15 mille », « 2 mille 500 »
    if (j[i].n !== undefined && j[i + 1]?.s === "mille") {
      let n = j[i].n! * 1000, k = i + 2;
      if (j[k]?.n !== undefined && j[k].n! < 1000 && !(j[k + 1] && (j[k + 1].s in CONTENANTS || j[k + 1].s in MESURES))) n += j[k++].n!;
      r.push({ brut: String(n), s: String(n), n }); i = k - 1; continue;
    }
    if (j[i].n === undefined) {
      const x = nombreEnLettres(j, i);
      // « un », « une » seuls ne comptent que devant une unité (« un sac »), sinon c'est un article
      const suivant = x && j[x.fin]?.s;
      if (x && !(x.fin === i + 1 && /^une?$/.test(j[i].s) && !(suivant && (suivant in CONTENANTS || suivant in MESURES)))) {
        r.push({ brut: String(x.n), s: String(x.n), n: x.n }); i = x.fin - 1; continue;
      }
    }
    r.push(j[i]);
  }
  // « 1 kilo et demi » → 1.5 kilo
  for (let i = 0; i + 3 < r.length; i++) {
    if (r[i].n !== undefined && (r[i + 1].s in MESURES || r[i + 1].s in CONTENANTS) && r[i + 2].s === "et" && /^demie?$/.test(r[i + 3].s)) {
      r[i] = { brut: String(r[i].n! + 0.5), s: String(r[i].n! + 0.5), n: r[i].n! + 0.5 }; r.splice(i + 2, 2);
    }
  }
  return r;
}

const VIDES = /^(,|et|a|au|aux|de|d'|du|des|le|la|les|l'|j'|j|ai|il|y|en|on|je|n'|s'|prix|pour|avec|c'est|est|chaque|chacun|f|fr|franc|francs|cfa|fcfa|alors|euh|bon|nom|produit|ajoute|ajouter|ajoutez|rajoute|rajouter|rajoutez|rajoutes|remets|remettre|recu|recus|recois|encore|plus|nouveau|nouveaux|nouvelle|nouvelles)$/;

export function comprendre(phrase: string): Dictee {
  const j = decouper(phrase), pris = new Set<number>(), r: Dictee = {};
  const estPrix = (i: number) => ACHAT.test(j[i].s) || VENTE.test(j[i].s);
  const cles = j.map((_, i) => i).filter(estPrix);
  const premiere = cles[0] ?? j.length;
  const estUnite = (i: number) => Boolean(j[i]) && (j[i].s in CONTENANTS || j[i].s in MESURES);

  // Prix : le nombre après le mot (« acheté 15 000 ») ou, si la phrase est construite ainsi, juste avant (« 15 000 à l'achat »).
  const derniere = cles.at(-1);
  const apresDerniere = derniere !== undefined && j.slice(derniere + 1).some((x, k) => x.n !== undefined && !estUnite(derniere + 2 + k));
  for (const c of cles) {
    const champ = ACHAT.test(j[c].s) ? "achat" : "vente";
    if (r[champ] !== undefined) continue;
    let ou = -1;
    if (apresDerniere) {
      for (let k = c + 1; k < j.length && !estPrix(k); k++) if (j[k].n !== undefined && !pris.has(k) && !estUnite(k + 1)) { ou = k; break; }
    } else {
      for (let k = c - 1; k >= 0 && !estPrix(k); k--) if (j[k].n !== undefined && !pris.has(k) && !estUnite(k + 1)) { ou = k; break; }
    }
    if (ou >= 0) { r[champ] = Math.round(j[ou].n!); pris.add(ou); }
  }

  // Quantité : d'abord un nombre suivi d'un contenant (« 10 sacs »), puis « stock 10 », puis une mesure (« 20 kg »), puis un nombre seul.
  const libres = j.map((_, i) => i).filter((i) => j[i].n !== undefined && !pris.has(i));
  const q = libres.find((i) => j[i + 1] && j[i + 1].s in CONTENANTS)
    ?? libres.find((i) => STOCK.test(j[i - 1]?.s ?? "") || (STOCK.test(j[i - 2]?.s ?? "") && VIDES.test(j[i - 1].s)))
    ?? libres.findLast((i) => j[i + 1] && j[i + 1].s in MESURES && i < premiere)
    ?? libres.find((i) => !estUnite(i + 1));
  if (q !== undefined) {
    r.quantite = j[q].n; pris.add(q);
    if (estUnite(q + 1)) { r.unite = CONTENANTS[j[q + 1].s] ?? MESURES[j[q + 1].s]; pris.add(q + 1); }
  }
  // Deux nombres sans mot (« riz 10 sacs 15 000 17 000 ») : achat puis vente
  if (!cles.length) {
    const reste = libres.filter((i) => i !== q && !estUnite(i + 1));
    if (reste.length === 2) { r.achat = Math.round(j[reste[0]].n!); r.vente = Math.round(j[reste[1]].n!); reste.forEach((i) => pris.add(i)); }
  }

  // Nom : ce qui reste avant les prix, ou après s'il n'y a rien avant
  const nom = (de: number, a: number) => {
    const m = j.slice(de, a).map((x, k) => ({ ...x, i: de + k })).filter((x) => !pris.has(x.i) && x.s !== "," && !estPrix(x.i) && !STOCK.test(x.s));
    while (m.length && VIDES.test(m[0].s)) m.shift();
    while (m.length && VIDES.test(m[m.length - 1].s)) m.pop();
    return m.map((x) => x.brut.replace(".", x.n !== undefined ? "," : ".")).join(" ").replace(/' /g, "'").trim();
  };
  let n = nom(0, premiere);
  if (!n && cles.length) {
    const dernierPris = Math.max(-1, ...[...pris]);
    n = nom(dernierPris + 1, j.length);
    if (n && /^(unite|piece|sac|carton|paquet)$/.test(cleNom(n))) n = "";
  }
  if (n && !/^[\d\s,.]+$/.test(n)) r.nom = (n[0].toUpperCase() + n.slice(1)).slice(0, 120);
  return r;
}

/* ------------------------------------------------------------------ */
/* Produits déjà dans la boutique : rajout de stock et vente à la voix */
/* ------------------------------------------------------------------ */

type ProduitConnu = Conditionnement & { id: number; nom: string; prix_vente: number; fractionnable: boolean; autres_noms?: string | null };

/** Mot comparable : sans accent, sans pluriel, unités ramenées à une seule écriture (« kilos » → « kg »). */
const racine = (m: string) => {
  const s = sansAccent(m).replace(/[^a-z0-9.-]/g, "");
  const u = CONTENANTS[s] ?? MESURES[s];
  return u ? sansAccent(u) : s.length > 3 ? s.replace(/[sx]$/, "") : s;
};
const motsDuNom = (nom: string) => decouper(nom).filter((x) => x.s !== "," && !VIDES.test(x.s)).map((x) => racine(x.s)).filter(Boolean);

/** Deux noms désignent le même produit (casse, accents, pluriel et petits mots ignorés). */
export function memeProduit(a: string, b: string): boolean {
  const x = motsDuNom(a).join(" ");
  return x !== "" && x === motsDuNom(b).join(" ");
}

type Mention<P> = { debut: number; fin: number; produits: P[] };

/** Cherche dans la phrase les produits de la boutique. « riz » suffit pour « Riz parfumé » ; plusieurs possibles = au boutiquier de choisir. */
function trouverMentions<P extends ProduitConnu>(j: Jeton[], produits: P[]): Mention<P>[] {
  // Chaque produit est cherché sous tous ses noms, ceux du commerçant compris
  const noms = produits.flatMap((p) => nomsProduit(p).map((n) => ({ p, mots: motsDuNom(n) }))).filter((x) => x.mots.length > 0);
  const r: Mention<P>[] = [];
  for (let i = 0; i < j.length; i++) {
    if (j[i].s === "," || VIDES.test(j[i].s) || j[i].n !== undefined) continue;
    let mieux = 0, candidats: { p: P; complet: boolean; fin: number }[] = [];
    for (const { p, mots } of noms) {
      let k = i, lus = 0, fin = i;
      while (k < j.length && lus < mots.length) {
        if (racine(j[k].s) === mots[lus]) { lus++; k++; fin = k; } else if (lus > 0 && VIDES.test(j[k].s) && j[k].s !== "," && j[k].s !== "et") k++; else break;
      }
      // Un nom ne peut pas être reconnu seulement par son contenant (« sac » pour « Sac de riz »)
      if (lus === 0 || (lus < mots.length && mots.slice(0, lus).every((m) => Object.values(CONTENANTS).some((c) => sansAccent(c) === m)))) continue;
      // Mots de paiement : « à crédit » n'est pas « Crédit téléphone », « Orange Money » n'est pas le fruit
      if (lus < mots.length && lus === 1 && /^(credit|carte|wave|mobile|client)$/.test(mots[0])) continue;
      if (/^(orange|free)$/.test(j[i].s) && j[i + 1]?.s === "money" && lus < 2) continue;
      if (lus > mieux) { mieux = lus; candidats = []; }
      if (lus === mieux) candidats.push({ p, complet: lus === mots.length, fin });
    }
    if (!mieux) continue;
    const complets = candidats.filter((c) => c.complet);
    const gardes = complets.length ? complets : candidats;
    r.push({ debut: i, fin: gardes[0].fin, produits: [...new Set(gardes.map((c) => c.p))] });
    i = gardes[0].fin - 1;
  }
  return r;
}

/** Niveau (gros, moyen, détail) désigné par l'unité dite ; null si l'unité n'est pas celle du produit ou s'il faut préciser. */
export function niveauDit(p: Conditionnement, unite: string | undefined): Niveau | null {
  if (!unite) return venteAuDetail(p) ? null : "detail";
  const u = racine(unite);
  if (venteAuDetail(p) && racine(p.unite_gros) === u) return "gros";
  if (aNiveauMoyen(p) && racine(p.unite_moyen!) === u) return "moyen";
  if (racine(p.unite) === u || (!venteAuDetail(p) && !p.unite.trim() && u === "piece")) return "detail";
  return null;
}

/** « rajoute 5 sacs de riz » : quantité, unité et produits de la boutique possibles. */
export function comprendreRajout<P extends ProduitConnu>(phrase: string, produits: P[]): { quantite?: number; unite?: string; produits: P[] } {
  const j = decouper(phrase);
  const m = trouverMentions(j, produits)[0];
  const d = comprendre(phrase);
  return { quantite: d.quantite, unite: d.unite, produits: m?.produits ?? [] };
}

export type LigneDite<P> = { produits: P[]; quantite?: number; unite?: string; montant?: number };
export type VenteDite<P> = { lignes: LigneDite<P>[]; mode?: "especes" | "mobile_money" | "carte" | "credit"; client?: string };

/** « 2 sacs de riz et 3 savons, payé en espèces », « 500 francs de sucre », « un kilo de riz à crédit pour Fatou ». */
export function comprendreVente<P extends ProduitConnu>(phrase: string, produits: P[]): VenteDite<P> {
  const j = decouper(phrase), mentions = trouverMentions(j, produits), r: VenteDite<P> = { lignes: [] };
  const dansNom = (i: number) => mentions.some((m) => i >= m.debut && i < m.fin);

  // Paiement et client : seulement les mots qui ne sont pas dans un nom de produit (« crédit téléphone » est un produit)
  let finVente = j.length;
  for (let i = 0; i < j.length; i++) {
    if (dansNom(i)) continue;
    const s = j[i].s;
    if (/^(espece|especes|cash|liquide|comptant)$/.test(s)) r.mode = "especes";
    else if (s === "wave" || s === "mobile" || (s === "orange" && j[i + 1]?.s === "money") || (s === "free" && j[i + 1]?.s === "money")) r.mode = "mobile_money";
    else if (s === "carte") r.mode = "carte";
    else if (/^(credit|dette)$/.test(s)) r.mode = "credit";
    if (r.client === undefined && (/^(credit|dette|client|cliente)$/.test(s))) {
      const mots: string[] = [];
      for (let k = i + 1; k < j.length && !dansNom(k) && j[k].n === undefined && !/^(espece|especes|cash|wave|orange|carte|paye|payee)$/.test(j[k].s); k++) {
        if (j[k].s === "," || VIDES.test(j[k].s) || /^(client|cliente)$/.test(j[k].s)) { if (mots.length) break; continue; }
        mots.push(j[k].brut);
      }
      if (mots.length) r.client = mots.map((m) => m[0].toUpperCase() + m.slice(1)).join(" ").slice(0, 100);
      finVente = Math.min(finVente, i);
    }
  }

  // Nombres hors des noms : quantité ou somme d'argent (« pour 500 francs »)
  const nombres = j.map((x, i) => ({ i, n: x.n })).filter((x) => x.n !== undefined && !dansNom(x.i)).map(({ i, n }) => {
    const suite = j[i + 1]?.s ?? "", argent = /^(f|fr|franc|francs|cfa|fcfa)$/.test(suite) || j[i - 1]?.s === "pour";
    const unite = CONTENANTS[suite] ?? MESURES[suite];
    return { i, n: n!, argent: argent && !unite, unite };
  });
  const avant = nombres.length > 0 && mentions.length > 0 && nombres[0].i < mentions[0].debut;
  mentions.forEach((m, k) => {
    const de = avant ? (mentions[k - 1]?.fin ?? 0) : m.fin, a = avant ? m.debut : (mentions[k + 1]?.debut ?? j.length);
    const siens = nombres.filter((x) => x.i >= de && x.i < a);
    const q = siens.find((x) => !x.argent), somme = siens.find((x) => x.argent);
    const l: LigneDite<P> = { produits: m.produits };
    if (q) { l.quantite = q.n; if (q.unite) l.unite = q.unite; } else if (somme) l.montant = Math.round(somme.n);
    r.lignes.push(l);
  });
  return r;
}

/* ------------------------------------------------------------------ */
/* Dettes                                                              */
/* ------------------------------------------------------------------ */

export type DetteDite = {
  action: "dette" | "paiement"; type: "client" | "fournisseur";
  personne?: string; montant?: number; note?: string; tout?: boolean;
};

const PAIEMENT = /^(paye|payee|payes|payer|payez|rembourse|remboursee|rembourser|remboursement|verse|verser|versement|rendu|rendre|donne|donner|regle|regler|solde)$/;
const DOIT = /^(doit|dois|doivent|devoir|dette|dettes|credit|credits|pris|prend|prends)$/;
const HORS_NOM = /^(me|m'|moi|nous|vous|lui|elle|ils|elles|un|une|tout|toute|total|totalite|fini|client|cliente|fournisseur|a|as|aujourd'hui|aujourd|hui|hier|note|noter|notez|argent|somme|qui|que|qu'|sa|son|ses|ma|mon|encore|deja|ce|cette|matin|soir)$/;

/** « Fatou doit 5 000 », « Fatou a payé 2 000 », « je dois 20 000 à Diallo », « j'ai payé 10 000 à Diallo ». */
export function comprendreDette(phrase: string): DetteDite {
  const j = decouper(phrase);
  const dit = (r: RegExp) => j.findIndex((x) => r.test(x.s));
  const iDoit = dit(DOIT), iPaye = dit(PAIEMENT);
  // « a pris à crédit … » reste une dette même si « payer » est dit ensuite (« va payer demain »)
  const action = iPaye >= 0 && (iDoit < 0 || iPaye < iDoit) ? "paiement" : "dette";
  const verbe = action === "paiement" ? iPaye : iDoit;
  // C'est le boutiquier qui parle de lui : « je dois », « j'ai payé »
  const moi = verbe > 0 && j.slice(Math.max(0, verbe - 3), verbe).some((x) => /^(je|j'|j)$/.test(x.s)) && !/^(pris|prend|prends)$/.test(j[verbe].s);
  const type = moi || dit(/^fournisseurs?$/) >= 0 ? "fournisseur" : "client";
  const r: DetteDite = { action, type };

  const nombres = j.map((x, i) => i).filter((i) => j[i].n !== undefined && !(j[i + 1] && (j[i + 1].s in CONTENANTS || j[i + 1].s in MESURES)));
  const argent = nombres.find((i) => /^(f|fr|franc|francs|cfa|fcfa)$/.test(j[i + 1]?.s ?? ""));
  const iMontant = argent ?? (nombres.length ? nombres.reduce((a, b) => (j[b].n! > j[a].n! ? b : a)) : -1);
  if (iMontant >= 0) r.montant = Math.round(j[iMontant].n!);
  else if (action === "paiement" && j.some((x) => /^(tout|toute|totalite|fini|solde)$/.test(x.s))) r.tout = true;

  // Nom : premier groupe de mots qui n'est ni un verbe, ni un nombre, ni un petit mot
  const libre = (i: number) => j[i].n === undefined && j[i].s !== "," && !VIDES.test(j[i].s) && !HORS_NOM.test(j[i].s) && !DOIT.test(j[i].s) && !PAIEMENT.test(j[i].s) && j[i].s !== "fournisseurs" && !(j[i].s in CONTENANTS) && !(j[i].s in MESURES);
  const groupe = (de: number, a: number): [number, number] | null => {
    let d = de;
    while (d < a && !libre(d)) d++;
    let f = d;
    while (f < a && libre(f)) f++;
    return f > d ? [d, f] : null;
  };
  const g = (verbe > 0 && !moi ? groupe(0, verbe) : null) ?? groupe(Math.max(0, verbe), j.length);
  if (g) r.personne = j.slice(...g).map((x) => x.brut[0].toUpperCase() + x.brut.slice(1)).join(" ").slice(0, 100);

  // Note : « … a pris 2 sacs de riz … » ou « … pour 2 sacs de riz »
  if (action === "dette") {
    const texte = (de: number, a: number) => {
      const m = j.slice(de, a);
      const vide = (x: Jeton) => x.n === undefined && (VIDES.test(x.s) || HORS_NOM.test(x.s) || DOIT.test(x.s)) && !(/^une?$/.test(x.s));
      while (m.length && vide(m[0])) m.shift();
      while (m.length && vide(m[m.length - 1])) m.pop();
      return m.map((x) => (x.s === "," ? "" : x.brut)).filter(Boolean).join(" ").replace(/' /g, "'");
    };
    const iPris = dit(/^(pris|prend|prends)$/);
    const apres = Math.max(iMontant, g ? g[1] - 1 : -1) + 1;
    const n = iPris >= 0 ? texte(iPris + 1, iMontant > iPris ? iMontant : j.length) : j.slice(apres, apres + 4).some((x) => x.s === "pour" || x.s === "de" || x.s === "d'") ? texte(apres, j.length) : "";
    if (n && n !== r.personne) r.note = n.slice(0, 200);
  }
  return r;
}

/** Personnes déjà connues qui peuvent être celle dite : même nom, sinon « Fatou » pour « Fatou Diop ». */
export function personnesPossibles(dite: string, connues: string[]): string[] {
  const c = cleNom(dite);
  if (!c) return [];
  const exactes = connues.filter((x) => cleNom(x) === c);
  if (exactes.length) return exactes;
  return connues.filter((x) => cleNom(x).startsWith(`${c} `) || c.startsWith(`${cleNom(x)} `));
}
