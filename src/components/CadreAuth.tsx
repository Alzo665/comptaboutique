"use client";

import Link from "next/link";
import { Check } from "lucide-react";
import { Logo } from "./Logo";
import { SelecteurLangue, useT } from "./Langue";

/** Mise en page des écrans de connexion, d'inscription et de mot de passe oublié. */
export function CadreAuth({ titre, sousTitre, children, pied }: {
  titre: React.ReactNode; sousTitre?: React.ReactNode; children: React.ReactNode; pied?: React.ReactNode;
}) {
  const t = useT();
  return (
    <div className="grid min-h-screen lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
      {/* Panneau de marque (ordinateur) */}
      <aside className="relative hidden overflow-hidden bg-marque-950 text-white lg:flex lg:flex-col lg:justify-between lg:p-12 xl:p-16">
        <div className="fond-grille pointer-events-none absolute inset-0 [mask-image:radial-gradient(ellipse_at_bottom_left,black_20%,transparent_70%)]" />
        <div className="pointer-events-none absolute -bottom-32 -start-24 h-96 w-96 rounded-full bg-marque-500/25 blur-[110px]" />
        <Link href="/" className="relative"><Logo clair /></Link>
        <div className="relative max-w-md">
          <p className="font-display text-[2.25rem] font-semibold leading-[1.1] tracking-[-0.03em]">{t("accueil.titre")}</p>
          <ul className="mt-10 space-y-4">
            {["accueil.atout1", "accueil.atout2", "accueil.atout3", "accueil.atout4"].map((k) => (
              <li key={k} className="flex items-start gap-3 text-[0.9375rem] leading-relaxed text-marque-100/85">
                <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-or-400 text-marque-950">
                  <Check size={13} strokeWidth={3} aria-hidden />
                </span>
                {t(k)}
              </li>
            ))}
          </ul>
        </div>
        <p className="relative text-sm text-marque-100/50">© {new Date().getFullYear()} ComptaBoutique</p>
      </aside>

      {/* Formulaire */}
      <main className="flex flex-col px-5 py-6 sm:px-10">
        <div className="flex items-center justify-between gap-4">
          <Link href="/" className="lg:invisible"><Logo taille="sm" /></Link>
          <SelecteurLangue />
        </div>
        <div className="entree mx-auto flex w-full max-w-[25rem] flex-1 flex-col justify-center py-12">
          <h1 className="font-display text-[2rem] font-semibold leading-tight tracking-titre text-encre-950">{titre}</h1>
          {sousTitre && <p className="mt-2 text-[0.9375rem] leading-relaxed text-encre-500">{sousTitre}</p>}
          <div className="mt-8">{children}</div>
          {pied && <div className="mt-8 border-t border-encre-200/80 pt-6 text-sm text-encre-500">{pied}</div>}
        </div>
      </main>
    </div>
  );
}
