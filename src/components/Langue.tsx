"use client";

import { createContext, useContext, useMemo, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Globe } from "lucide-react";
import { changerLangue } from "@/app/actions/langue";
import { useDevise } from "./Devise";
import { LANGUES, creerTraducteur, type Dictionnaire, type Langue, type Traduire } from "@/lib/i18n";

const LangueContext = createContext<{ langue: Langue; dico: Partial<Dictionnaire> }>({ langue: "fr", dico: {} });

/** Le serveur ne transmet que le dictionnaire de la langue choisie (page plus légère). */
export function LangueProvider({ langue, dico, children }: { langue: Langue; dico: Partial<Dictionnaire>; children: React.ReactNode }) {
  const valeur = useMemo(() => ({ langue, dico }), [langue, dico]);
  return <LangueContext.Provider value={valeur}>{children}</LangueContext.Provider>;
}

export function useLangue(): Langue {
  return useContext(LangueContext).langue;
}

/** Fonction de traduction pour les composants client. */
export function useT(): Traduire {
  const { dico } = useContext(LangueContext);
  const devise = useDevise();
  return useMemo(() => creerTraducteur(dico, { devise }), [dico, devise]);
}

/** Menu déroulant des langues. */
export function SelecteurLangue({ className = "" }: { className?: string }) {
  const actuelle = useLangue();
  const router = useRouter();
  const [enCours, demarrer] = useTransition();
  return (
    <label className={`relative inline-flex items-center ${className}`}>
      <Globe size={15} strokeWidth={2} className="pointer-events-none absolute start-2.5 text-encre-400" aria-hidden />
      <span className="sr-only">Langue / Language</span>
      <select
        value={actuelle}
        disabled={enCours}
        onChange={(e) => {
          const code = e.target.value;
          demarrer(async () => { await changerLangue(code); router.refresh(); });
        }}
        className="h-9 cursor-pointer appearance-none rounded-lg border border-encre-200 bg-white pe-3 ps-8 text-sm font-medium text-encre-700 transition hover:border-encre-300 disabled:opacity-60"
      >
        {LANGUES.map((l) => (
          <option key={l.code} value={l.code} lang={l.code}>{l.nom}</option>
        ))}
      </select>
    </label>
  );
}
