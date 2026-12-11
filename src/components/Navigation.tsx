"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useT } from "./Langue";

const LIENS = [
  { href: "/tableau-de-bord", label: "nav.accueil", icone: "📊" },
  { href: "/ventes", label: "nav.caisse", icone: "🧾" },
  { href: "/produits", label: "nav.stock", icone: "📦" },
  { href: "/depenses", label: "nav.depenses", icone: "💸" },
  { href: "/dettes", label: "nav.dettes", icone: "📒" },
];

export function Navigation() {
  const chemin = usePathname();
  const t = useT();
  return (
    <>
      {/* Ordinateur */}
      <nav className="hidden gap-1 sm:flex">
        {LIENS.map((l) => (
          <Link key={l.href} href={l.href}
            className={`rounded-lg px-3 py-2 text-sm font-medium ${chemin.startsWith(l.href) ? "bg-marque-50 text-marque-700" : "text-gray-600 hover:bg-gray-100"}`}>
            {t(l.label)}
          </Link>
        ))}
      </nav>
      {/* Téléphone : barre en bas */}
      <nav className="fixed inset-x-0 bottom-0 z-20 grid grid-cols-5 border-t border-gray-200 bg-white sm:hidden">
        {LIENS.map((l) => (
          <Link key={l.href} href={l.href}
            className={`flex flex-col items-center py-2 text-xs ${chemin.startsWith(l.href) ? "text-marque-700 font-semibold" : "text-gray-500"}`}>
            <span className="text-lg">{l.icone}</span>{t(l.label)}
          </Link>
        ))}
      </nav>
    </>
  );
}
