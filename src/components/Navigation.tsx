"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BottleWine, HandCoins, LayoutDashboard, Package, ShoppingCart, UserRound, Wallet, type LucideIcon } from "lucide-react";
import { useT } from "./Langue";

const LIENS: { href: string; label: string; icone: LucideIcon }[] = [
  { href: "/tableau-de-bord", label: "nav.accueil", icone: LayoutDashboard },
  { href: "/ventes", label: "nav.caisse", icone: ShoppingCart },
  { href: "/produits", label: "nav.stock", icone: Package },
  { href: "/depenses", label: "nav.depenses", icone: Wallet },
  { href: "/dettes", label: "nav.dettes", icone: HandCoins },
];

/** Un vendeur ne voit que la caisse, les consignes et son compte. */
const LIENS_VENDEUR: typeof LIENS = [
  { href: "/ventes", label: "nav.caisse", icone: ShoppingCart },
  { href: "/consignes", label: "consigne.titrePage", icone: BottleWine },
  { href: "/compte", label: "nav.monCompte", icone: UserRound },
];

export function Navigation({ gerant }: { gerant: boolean }) {
  const liens = gerant ? LIENS : LIENS_VENDEUR;
  const chemin = usePathname();
  const t = useT();
  const actif = (href: string) => chemin.startsWith(href) || (gerant && href === "/produits" && chemin.startsWith("/consignes"));
  return (
    <>
      {/* Ordinateur */}
      <nav className="hidden items-center gap-1 rounded-xl bg-encre-100/80 p-1 lg:flex" aria-label="Navigation">
        {liens.map(({ href, label, icone: Icone }) => (
          <Link key={href} href={href} aria-current={actif(href) ? "page" : undefined}
            className={`inline-flex items-center gap-2 rounded-lg px-3 py-1.5 text-sm font-semibold transition ${actif(href)
              ? "bg-white text-marque-700 shadow-carte ring-1 ring-encre-900/5"
              : "text-encre-500 hover:text-encre-900"}`}>
            <Icone size={16} strokeWidth={2} aria-hidden />
            {t(label)}
          </Link>
        ))}
      </nav>
      {/* Téléphone : barre en bas */}
      <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-encre-200/80 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden" aria-label="Navigation">
        <div className={`grid ${gerant ? "grid-cols-5" : "grid-cols-3"}`}>
          {liens.map(({ href, label, icone: Icone }) => {
            const a = actif(href);
            return (
              <Link key={href} href={href} aria-current={a ? "page" : undefined}
                className={`relative flex flex-col items-center gap-1 pb-2 pt-2.5 text-[0.6875rem] font-semibold transition ${a ? "text-marque-700" : "text-encre-400"}`}>
                <span className={`absolute inset-x-5 top-0 h-0.5 rounded-full transition ${a ? "bg-marque-600" : "bg-transparent"}`} />
                <span className={`flex h-8 w-12 items-center justify-center rounded-full transition ${a ? "bg-marque-50" : ""}`}>
                  <Icone size={20} strokeWidth={a ? 2.2 : 1.8} aria-hidden />
                </span>
                {t(label)}
              </Link>
            );
          })}
        </div>
      </nav>
    </>
  );
}
