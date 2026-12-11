export function fcfa(n: number | string | null | undefined) {
  const v = Number(n ?? 0);
  return new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 0 }).format(v).replace(/ | /g, " ") + " FCFA";
}

export function dateCourte(d: Date | string) {
  return new Date(d).toLocaleDateString("fr-FR", { day: "2-digit", month: "2-digit", year: "numeric" });
}

export function dateHeure(d: Date | string) {
  return new Date(d).toLocaleString("fr-FR", {
    day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit",
  });
}

// Les libellés sont traduits avec les clés « paiement.<code> » et « categorie.<code> ».
export const MODES_PAIEMENT = ["especes", "mobile_money", "carte", "credit"] as const;
export const CATEGORIES_DEPENSE = [
  "loyer", "salaires", "electricite", "transport", "achat_stock", "taxes", "autre",
] as const;
