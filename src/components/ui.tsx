"use client";

import { createContext, useContext, useTransition } from "react";
import { useFormStatus } from "react-dom";

const EnvoiContext = createContext(false);

/**
 * Formulaire qui appelle une action serveur SANS vider les champs en cas d'erreur
 * (le comportement par défaut de React 19 efface tout après chaque envoi).
 */
export function Formulaire({
  action, children, className, ref,
}: {
  action: (fd: FormData) => void;
  children: React.ReactNode;
  className?: string;
  ref?: React.Ref<HTMLFormElement>;
}) {
  const [enCours, demarrer] = useTransition();
  return (
    <EnvoiContext.Provider value={enCours}>
      <form
        ref={ref}
        className={className}
        onSubmit={(e) => {
          e.preventDefault();
          const fd = new FormData(e.currentTarget);
          demarrer(() => action(fd));
        }}
      >
        {children}
      </form>
    </EnvoiContext.Provider>
  );
}

export function BoutonEnvoi({ children, className = "btn" }: { children: React.ReactNode; className?: string }) {
  const { pending } = useFormStatus();
  const enCours = useContext(EnvoiContext) || pending;
  return (
    <button type="submit" disabled={enCours} className={className}>
      {enCours ? "Patientez…" : children}
    </button>
  );
}

export function Message({ etat }: { etat?: { erreur?: string; ok?: string } }) {
  if (!etat) return null;
  if (etat.erreur) return <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{etat.erreur}</p>;
  if (etat.ok) return <p className="rounded-lg bg-marque-50 px-3 py-2 text-sm text-marque-700">{etat.ok}</p>;
  return null;
}
