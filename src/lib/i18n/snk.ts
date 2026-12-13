import type { Dictionnaire } from "./index";

// Soninkanxaane (Sénégal, Mali, Mauritanie, Gambie).
// ⚠️ TRADUCTION INCOMPLÈTE : seuls les mots sûrs sont traduits.
// Les textes absents s'affichent en français tant qu'un locuteur ne les a pas ajoutés
// (voir le fichier de relecture). Pour ajouter un texte : copier la clé depuis fr.ts.
export const snk: Partial<Dictionnaire> = {
  "app.nom": "ComptaBoutique",
  "langue.titre": "Xanne",
  "commun.nom": "Toxo",
  "commun.telephone": "Telefon",
  "commun.date": "Kiye",
  "commun.montantFcfa": "Xaalisi (FCFA)",
  "nav.accueil": "Kaa",
  "nav.stock": "Stock",
  "inscription.boutique": "Butiki toxo",
  "inscription.votreNom": "An toxo",
  "inscription.ville": "Debe",
  "tdb.bonjour": "An moxo {nom} 👋",
  "tdb.aujourdhui": "Lenki",
  "tdb.ceMois": "Xaso ke",
  "paiement.mobile_money": "Mobile Money",
  "caisse.stockDe": "Stock: {n}",
  "stock.titre": "Stock",
  "stock.colStock": "Stock",
  "stock.plusStock": "+ Stock",
  // Vente au détail (gros / détail)
  "stock.vendDetail": "A ga sefe detayi ya",
  "stock.vendDetailAide": "Misali: sukaro saaku be ga sefe kilo ya, nono kartoŋ be ga sefe pot ya.",
  "stock.uniteGros": "Ŋaana xooro",
  "stock.uniteDetail": "Ŋaana lenmini (detayi)",
  "stock.exempleGros": "saaku",
  "stock.exempleDetail": "kilo",
  "stock.contenance": "{detail} hari ni 1 {gros} kanma?",
  "stock.prixAchatGros": "1 {gros} sanqu sere (FCFA)",
  "stock.prixVenteGros": "1 {gros} sefe sere (FCFA)",
  "stock.prixVenteDetail": "1 {detail} sefe sere (FCFA)",
  "stock.stockGros": "Stock: {gros} renmun hari",
  "stock.stockDetail": "+ {detail} be toxo {gros} kurunte kanma",
  "stock.seuilGros": "N tinkinmaxa ni a toxo ({gros})",
  "stock.verifierConversion": "Stock do sereni ŋa wa: an da kita ke, a ga xasu {gros} ya sisan.",
  "stock.aideDetail": "Stock ga xasu {detail} ya. Ni an da sefe detayi ya, {gros} ga kuru ke danŋa.",
  "stock.uniteSimple": "Sefe ŋaana (an na mulla)",
  "stock.exempleUniteSimple": "kilo, litiri, baane…",
  "stock.contenanceCourte": "1 {gros} = {n} {detail}",
  "stock.uniteReappro": "Ŋaana",
  "err.unitesDetail": "Ŋaana xooro do ŋaana lenmini safa.",
  "err.contenance": "Ŋaana lenmini hari ni ŋaana xooro baane kanma, ken safa (filli ma dangi).",
};
