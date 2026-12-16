import { Banknote, CreditCard, HandCoins, Smartphone, type LucideIcon } from "lucide-react";

const ICONES: Record<string, { icone: LucideIcon; classe: string }> = {
  especes: { icone: Banknote, classe: "bg-marque-50 text-marque-700 ring-marque-600/15" },
  mobile_money: { icone: Smartphone, classe: "bg-sky-50 text-sky-700 ring-sky-600/15" },
  carte: { icone: CreditCard, classe: "bg-encre-100 text-encre-700 ring-encre-900/10" },
  credit: { icone: HandCoins, classe: "bg-or-50 text-or-700 ring-or-600/20" },
};

/** Pastille du mode de paiement (espèces, Mobile Money, carte, crédit). */
export function BadgePaiement({ mode, libelle }: { mode: string; libelle: string }) {
  const m = ICONES[mode] ?? ICONES.carte;
  const Icone = m.icone;
  return (
    <span className={`badge ring-1 ring-inset ${m.classe}`}>
      <Icone size={13} strokeWidth={2.1} aria-hidden />{libelle}
    </span>
  );
}

export function iconePaiement(mode: string): LucideIcon {
  return (ICONES[mode] ?? ICONES.carte).icone;
}
