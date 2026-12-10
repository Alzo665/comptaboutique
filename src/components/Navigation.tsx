"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const LIENS = [
  { href: "/tableau-de-bord", label: "Accueil", icone: "📊" },
  { href: "/ventes", label: "Caisse", icone: "🧾" },
  { href: "/produits", label: "Stock", icone: "📦" },
  { href: "/depenses", label: "Dépenses", icone: "💸" },
  { href: "/dettes", label: "Dettes", icone: "📒" },
];

export function Navigation() {
  const chemin = usePathname();
  return (
    <>
      {/* Ordinateur */}
      <nav className="hidden gap-1 sm:flex">
        {LIENS.map((l) => (
          <Link key={l.href} href={l.href}
            className={`rounded-lg px-3 py-2 text-sm font-medium ${chemin.startsWith(l.href) ? "bg-marque-50 text-marque-700" : "text-gray-600 hover:bg-gray-100"}`}>
            {l.label}
          </Link>
        ))}
      </nav>
      {/* Téléphone : barre en bas */}
      <nav className="fixed inset-x-0 bottom-0 z-20 grid grid-cols-5 border-t border-gray-200 bg-white sm:hidden">
        {LIENS.map((l) => (
          <Link key={l.href} href={l.href}
            className={`flex flex-col items-center py-2 text-xs ${chemin.startsWith(l.href) ? "text-marque-700 font-semibold" : "text-gray-500"}`}>
            <span className="text-lg">{l.icone}</span>{l.label}
          </Link>
        ))}
      </nav>
    </>
  );
}
