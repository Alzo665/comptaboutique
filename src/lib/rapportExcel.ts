import "server-only";
import writeExcelFile from "write-excel-file/node";
import type { Traduire } from "@/lib/i18n";
import type { Rapport, ventesDuMois } from "@/lib/rapport";

type Cellule = { value: string | number | Date; type?: StringConstructor | NumberConstructor | DateConstructor; format?: string; fontWeight?: "bold"; backgroundColor?: string; textColor?: string; fontSize?: number; wrap?: boolean; alignVertical?: "top" } | null;
const VERT = "#17804A";
const N = (v: number, gras = false): Cellule => ({ value: v, type: Number, format: "#,##0", ...(gras ? { fontWeight: "bold" as const } : {}) });
const Q = (v: number): Cellule => ({ value: v, type: Number, format: Number.isInteger(v) ? "#,##0" : "#,##0.###" });
const T = (v: string | null | undefined, gras = false): Cellule => (v ? { value: v, type: String, ...(gras ? { fontWeight: "bold" as const } : {}) } : null);
const J = (jour: string): Cellule => ({ value: new Date(`${jour}T00:00:00Z`), type: Date, format: "dd/mm/yyyy" });
const entete = (...l: string[]): Cellule[] => l.map((value) => ({ value, type: String, fontWeight: "bold", backgroundColor: VERT, textColor: "#FFFFFF" }));

export async function rapportExcel(r: Rapport, ventes: Awaited<ReturnType<typeof ventesDuMois>>, o: { t: Traduire; devise: string; boutique: string; mois: string }): Promise<Buffer> {
  const { t } = o;
  const avec = (l: string) => `${l} (${o.devise})`;
  const largeurs = (...w: number[]) => w.map((width) => ({ width }));
  const total = t("commun.total");
  const resume: Cellule[][] = [
    [{ value: o.boutique, type: String, fontWeight: "bold", fontSize: 16 }],
    [T(`${t("rapport.titre")} : ${o.mois}`)], [],
    entete(t("rapport.resume"), avec(t("rapport.montant"))),
    [T(t("tdb.ventes")), N(r.ca)], [T(t("tdb.margeBrute")), N(r.marge)], [T(t("tdb.depenses")), N(r.depensesTotal)],
    [T(t("tdb.beneficeNet"), true), N(r.net, true)], [T(t("rapport.nbVentes")), N(r.nb)], [],
    entete(t("commun.paiement"), avec(t("tdb.ventes")), t("rapport.nbVentes")),
    ...r.modes.map((m) => [T(t(`paiement.${m.mode}`)), N(m.ca), N(m.nb)]), [],
    entete(t("vendeurs.colVendeur"), avec(t("tdb.ventes")), t("rapport.nbVentes")),
    ...r.vendeurs.map((v) => [T(v.nom), N(v.ca), N(v.nb)]), [],
    entete(t("tdb.depenses"), avec(t("rapport.montant"))),
    ...r.categories.map((c) => [T(t(`categorie.${c.categorie}`)), N(c.total)]),
  ];
  const jours: Cellule[][] = [
    entete(t("commun.date"), t("rapport.nbVentes"), avec(t("tdb.ventes")), avec(t("tdb.margeBrute")), avec(t("tdb.depenses")), avec(t("tdb.beneficeNet"))),
    ...r.parJour.map((j) => [J(j.jour), N(j.nb), N(j.ca), N(j.marge), N(j.depenses), N(j.marge - j.depenses)]),
    [T(total, true), N(r.nb, true), N(r.ca, true), N(r.marge, true), N(r.depensesTotal, true), N(r.net, true)],
  ];
  const listeVentes: Cellule[][] = [
    entete(t("caisse.colNumero"), t("commun.date"), t("caisse.colArticles"), t("commun.client"), t("vendeurs.colVendeur"), t("commun.paiement"), avec(t("commun.total")), avec(t("tdb.margeBrute")), avec(t("consigne.titre"))),
    ...ventes.map((v) => [{ value: v.id, type: Number }, { value: new Date(v.date), type: Date, format: "dd/mm/yyyy hh:mm" }, T(v.articles), T(v.client), T(v.vendeur), T(t(`paiement.${v.mode}`)), N(v.total), N(v.benefice), N(v.consigne)] as Cellule[]),
  ];
  const produits: Cellule[][] = [
    entete(t("stock.colProduit"), t("rapport.quantite"), avec(t("tdb.ventes"))),
    ...r.produits.map((p) => [T(p.nom), Q(p.qte), N(p.ca)]),
  ];
  const depenses: Cellule[][] = [
    entete(t("commun.date"), t("dep.colLibelle"), t("commun.categorie"), avec(t("rapport.montant"))),
    ...r.depenses.map((d) => [J(d.jour), T(d.libelle), T(t(`categorie.${d.categorie}`)), N(d.montant)]),
    [T(total, true), null, null, N(r.depensesTotal, true)],
  ];
  // Un nom d'onglet Excel : 31 caractères au plus, sans : \ / ? * [ ], et chacun différent
  const pris = new Set<string>();
  const onglet = (nom: string) => {
    const base = nom.replace(/[:\\/?*[\]]/g, " ").slice(0, 28).trim();
    let n = base, i = 2;
    while (pris.has(n.toLowerCase())) n = `${base} ${i++}`;
    pris.add(n.toLowerCase());
    return n;
  };
  const feuilles = [
    { sheet: onglet(t("rapport.resume")), data: resume, columns: largeurs(34, 22, 18) },
    { sheet: onglet(t("rapport.parJour")), data: jours, columns: largeurs(14, 18, 20, 22, 20, 22), stickyRowsCount: 1 },
    { sheet: onglet(t("tdb.ventes")), data: listeVentes, columns: largeurs(8, 18, 55, 22, 22, 18, 18, 20, 18), stickyRowsCount: 1 },
    { sheet: onglet(t("rapport.produits")), data: produits, columns: largeurs(42, 14, 22), stickyRowsCount: 1 },
    { sheet: onglet(t("tdb.depenses")), data: depenses, columns: largeurs(14, 42, 26, 22), stickyRowsCount: 1 },
  ];
  return writeExcelFile(feuilles as unknown as Parameters<typeof writeExcelFile>[0]).toBuffer() as unknown as Promise<Buffer>;
}
