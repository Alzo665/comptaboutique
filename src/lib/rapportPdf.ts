import "server-only";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { PDFDocument, rgb, type PDFFont, type PDFPage } from "pdf-lib";
import fontkit from "@pdf-lib/fontkit";
import type { Traduire } from "@/lib/i18n";
import type { Rapport } from "@/lib/rapport";
import { texteQte } from "@/lib/unites";
import { dateCourte, montant, type Devise } from "@/lib/format";

const L = 595.28, H = 841.89, M = 42;
const ENCRE = rgb(0.11, 0.1, 0.09), GRIS = rgb(0.42, 0.4, 0.37), TRAIT = rgb(0.87, 0.85, 0.81), VERT = rgb(0.09, 0.5, 0.29), ROUGE = rgb(0.76, 0.12, 0.12), FOND = rgb(0.96, 0.95, 0.93);
// Police DejaVu : contient les lettres du wolof, pulaar, bambara, haoussa (ɓ ɗ ŋ ɛ ɔ ñ) et l'arabe
const police = (f: string) => readFile(path.join(process.cwd(), "polices", f));

/** Bilan du mois en PDF (A4), à envoyer ou à imprimer. */
export async function rapportPdf(r: Rapport, o: { t: Traduire; devise: Devise; boutique: string; mois: string }): Promise<Uint8Array> {
  const { t } = o;
  const doc = await PDFDocument.create();
  doc.registerFontkit(fontkit);
  const [n, g] = await Promise.all([police("DejaVuSans.ttf"), police("DejaVuSans-Bold.ttf")]);
  const normal = await doc.embedFont(n, { subset: true }), gras = await doc.embedFont(g, { subset: true });
  doc.setTitle(`${t("rapport.titre")} ${o.mois} - ${o.boutique}`);
  doc.setCreator("ComptaBoutique");
  const argent = (x: number) => montant(x, o.devise);
  const chiffre = (x: number) => montant(x, o.devise).replace(` ${o.devise}`, "");

  let page: PDFPage = doc.addPage([L, H]);
  let y = H - M;
  // Emojis et caractères absents de la police : retirés, pour ne pas afficher de carrés
  const connus = new Set(normal.getCharacterSet());
  const net = (s: string) => [...s.replace(/\s+/g, " ")].filter((c) => connus.has(c.codePointAt(0)!)).join("").trim();
  const couper = (s: string, f: PDFFont, taille: number, max: number) => {
    let x = net(s);
    if (f.widthOfTextAtSize(x, taille) <= max) return x;
    while (x && f.widthOfTextAtSize(`${x}…`, taille) > max) x = [...x].slice(0, -1).join("");
    return `${x.trimEnd()}…`;
  };
  const ecrire = (s: string, x: number, yy: number, { f = normal, taille = 9, couleur = ENCRE, droite = false, max = L } = {}) => {
    const texte = couper(s, f, taille, max);
    page.drawText(texte, { x: droite ? x - f.widthOfTextAtSize(texte, taille) : x, y: yy, size: taille, font: f, color: couleur });
  };
  const place = (h: number) => { if (y - h < M + 22) { page = doc.addPage([L, H]); y = H - M; return true; } return false; };

  // En-tête
  ecrire(o.boutique, M, y - 18, { f: gras, taille: 20, max: L - 2 * M });
  ecrire(`${t("rapport.titre")} : ${o.mois}`, M, y - 38, { taille: 12, couleur: GRIS, max: L - 2 * M });
  y -= 56;
  // Chiffres du mois
  const largeur = (L - 2 * M - 3 * 8) / 4;
  [[t("tdb.ventes"), r.ca, ENCRE], [t("tdb.margeBrute"), r.marge, ENCRE], [t("tdb.depenses"), r.depensesTotal, ENCRE], [t("tdb.beneficeNet"), r.net, r.net >= 0 ? VERT : ROUGE]].forEach(([l, v, c], i) => {
    const x = M + i * (largeur + 8);
    page.drawRectangle({ x, y: y - 54, width: largeur, height: 54, color: FOND });
    ecrire(l as string, x + 9, y - 19, { taille: 8, couleur: GRIS, max: largeur - 18 });
    const s = argent(v as number);
    const taille = Math.min(12, (12 * (largeur - 18)) / gras.widthOfTextAtSize(s, 12));
    ecrire(s, x + 9, y - 40, { f: gras, taille, couleur: c as typeof ENCRE });
  });
  y -= 80;

  type Col = { titre: string; l: number; droite?: boolean };
  function tableau(titre: string, cols: Col[], lignes: string[][], pied?: string[]) {
    if (lignes.length === 0) return;
    const utile = L - 2 * M;
    const tete = () => {
      page.drawRectangle({ x: M, y: y - 16, width: utile, height: 16, color: FOND });
      let x = M;
      for (const c of cols) { const w = c.l * utile; ecrire(c.titre, c.droite ? x + w - 6 : x + 6, y - 11.5, { f: gras, taille: 7.5, couleur: GRIS, droite: c.droite, max: w - 10 }); x += w; }
      y -= 16;
    };
    const rang = (l: string[], f: PDFFont) => {
      let x = M;
      l.forEach((s, i) => { const c = cols[i], w = c.l * utile; if (s) ecrire(s, c.droite ? x + w - 6 : x + 6, y - 11.5, { f, taille: 8.5, droite: c.droite, max: w - 10 }); x += w; });
      y -= 16;
      page.drawLine({ start: { x: M, y }, end: { x: M + utile, y }, thickness: 0.5, color: TRAIT });
    };
    place(24 + 16 * 3);
    ecrire(titre, M, y - 11, { f: gras, taille: 11, max: utile });
    y -= 20;
    tete();
    for (const l of lignes) { if (place(16)) tete(); rang(l, normal); }
    if (pied) { if (place(16)) tete(); rang(pied, gras); }
    y -= 22;
  }

  const total = t("commun.total"), dv = ` (${o.devise})`;
  tableau(t("commun.paiement"), [{ titre: t("commun.paiement"), l: 0.5 }, { titre: t("rapport.nbVentes"), l: 0.2, droite: true }, { titre: t("tdb.ventes") + dv, l: 0.3, droite: true }],
    r.modes.map((m) => [t(`paiement.${m.mode}`), chiffre(m.nb), chiffre(m.ca)]), [total, chiffre(r.nb), chiffre(r.ca)]);
  tableau(t("rapport.parVendeur"), [{ titre: t("vendeurs.colVendeur"), l: 0.5 }, { titre: t("rapport.nbVentes"), l: 0.2, droite: true }, { titre: t("tdb.ventes") + dv, l: 0.3, droite: true }],
    r.vendeurs.map((v) => [v.nom, chiffre(v.nb), chiffre(v.ca)]));
  tableau(t("rapport.parJour"), [{ titre: t("commun.date"), l: 0.15 }, { titre: t("rapport.nbVentes"), l: 0.21, droite: true }, ...["tdb.ventes", "tdb.margeBrute", "tdb.depenses", "tdb.beneficeNet"].map((c) => ({ titre: t(c), l: 0.16, droite: true }))],
    r.parJour.map((j) => [dateCourte(`${j.jour}T12:00:00Z`), chiffre(j.nb), chiffre(j.ca), chiffre(j.marge), chiffre(j.depenses), chiffre(j.marge - j.depenses)]),
    [total, chiffre(r.nb), chiffre(r.ca), chiffre(r.marge), chiffre(r.depensesTotal), chiffre(r.net)]);
  const MAX = 30;
  tableau(r.produits.length > MAX ? `${t("rapport.produits")} (${MAX} / ${r.produits.length})` : t("rapport.produits"), [{ titre: t("stock.colProduit"), l: 0.55 }, { titre: t("rapport.quantite"), l: 0.15, droite: true }, { titre: t("tdb.ventes") + dv, l: 0.3, droite: true }],
    r.produits.slice(0, MAX).map((p) => [p.nom, texteQte(p.qte), chiffre(p.ca)]));
  tableau(t("tdb.depenses"), [{ titre: t("commun.date"), l: 0.17 }, { titre: t("dep.colLibelle"), l: 0.38 }, { titre: t("commun.categorie"), l: 0.22 }, { titre: t("rapport.montant") + dv, l: 0.23, droite: true }],
    r.depenses.map((d) => [dateCourte(`${d.jour}T12:00:00Z`), d.libelle, t(`categorie.${d.categorie}`), chiffre(d.montant)]), [total, "", "", chiffre(r.depensesTotal)]);

  const pages = doc.getPages();
  pages.forEach((p, i) => {
    page = p;
    ecrire(`ComptaBoutique · ${t("rapport.genereLe", { date: dateCourte(new Date()) })}`, M, 26, { taille: 7.5, couleur: GRIS });
    ecrire(`${i + 1} / ${pages.length}`, L - M, 26, { taille: 7.5, couleur: GRIS, droite: true });
  });
  return doc.save();
}
