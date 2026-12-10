export function fcfa(n: number | string | null | undefined) {
  const v = Number(n ?? 0);
  return new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 0 }).format(v).replace(/ | /g, " ") + " FCFA";
}

export function dateCourte(d: Date | string) {
  return new Date(d).toLocaleDateString("fr-FR", { day: "2-digit", month: "2-digit", year: "numeric" });
}

export function dateHeure(d: Date | string) {
  return new Date(d).toLocaleString("fr-FR", {
    day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit",
  });
}

export const MODES_PAIEMENT: Record<string, string> = {
  especes: "Espèces",
  mobile_money: "Mobile Money",
  carte: "Carte",
  credit: "À crédit",
};

export const CATEGORIES_DEPENSE: Record<string, string> = {
  loyer: "Loyer",
  salaires: "Salaires",
  electricite: "Électricité / eau",
  transport: "Transport",
  achat_stock: "Achat de marchandise",
  taxes: "Taxes / impôts",
  autre: "Autre",
};
