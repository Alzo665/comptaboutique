"use client";

import { createContext, useContext, useMemo, useTransition } from "react";
import { useRouter } from "next/navigation";
import { changerLangue } from "@/app/actions/langue";
import { LANGUES, traducteur, type Langue, type Traduire } from "@/lib/i18n";

const LangueContext = createContext<Langue>("fr");

export function LangueProvider({ langue, children }: { langue: Langue; children: React.ReactNode }) {
  return <LangueContext.Provider value={langue}>{children}</LangueContext.Provider>;
}

export function useLangue(): Langue {
  return useContext(LangueContext);
}

/** Fonction de traduction pour les composants client. */
export function useT(): Traduire {
  const langue = useLangue();
  return useMemo(() => traducteur(langue), [langue]);
}

/** Boutons « Français | Pulaar ». */
export function SelecteurLangue({ className = "" }: { className?: string }) {
  const actuelle = useLangue();
  const router = useRouter();
  const [enCours, demarrer] = useTransition();
  return (
    <div role="group" aria-label="Langue / Ɗemngal" className={`inline-flex rounded-lg border border-gray-200 bg-white p-0.5 text-sm ${className}`}>
      {LANGUES.map((l) => (
        <button
          key={l.code}
          type="button"
          lang={l.code}
          disabled={enCours}
          aria-pressed={actuelle === l.code}
          onClick={() => demarrer(async () => { await changerLangue(l.code); router.refresh(); })}
          className={`rounded-md px-2.5 py-1 font-medium ${actuelle === l.code ? "bg-marque-600 text-white" : "text-gray-600 hover:bg-gray-100"}`}
        >
          {l.nom}
        </button>
      ))}
    </div>
  );
}
