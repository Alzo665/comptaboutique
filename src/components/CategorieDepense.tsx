import { Ellipsis, House, Landmark, Package, Truck, Users, Zap, type LucideIcon } from "lucide-react";

export const CATEGORIES_STYLE: Record<string, { icone: LucideIcon; classe: string; barre: string }> = {
  loyer: { icone: House, classe: "bg-sky-50 text-sky-700 ring-sky-600/15", barre: "bg-sky-500" },
  salaires: { icone: Users, classe: "bg-rose-50 text-rose-700 ring-rose-600/15", barre: "bg-rose-500" },
  electricite: { icone: Zap, classe: "bg-or-50 text-or-700 ring-or-600/20", barre: "bg-or-400" },
  transport: { icone: Truck, classe: "bg-teal-50 text-teal-700 ring-teal-600/15", barre: "bg-teal-500" },
  achat_stock: { icone: Package, classe: "bg-marque-50 text-marque-700 ring-marque-600/15", barre: "bg-marque-500" },
  taxes: { icone: Landmark, classe: "bg-orange-50 text-orange-700 ring-orange-600/15", barre: "bg-orange-500" },
  autre: { icone: Ellipsis, classe: "bg-encre-100 text-encre-600 ring-encre-900/10", barre: "bg-encre-400" },
};

export function styleCategorie(c: string) {
  return CATEGORIES_STYLE[c] ?? CATEGORIES_STYLE.autre;
}

/** Pastille d'une catégorie de dépense. */
export function BadgeCategorie({ categorie, libelle }: { categorie: string; libelle: string }) {
  const s = styleCategorie(categorie);
  const Icone = s.icone;
  return <span className={`badge ring-1 ring-inset ${s.classe}`}><Icone size={13} strokeWidth={2.1} aria-hidden />{libelle}</span>;
}
