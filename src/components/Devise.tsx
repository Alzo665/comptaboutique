"use client";

import { createContext, useContext, useMemo } from "react";
import { montant, type Devise } from "@/lib/format";

const DeviseContext = createContext<Devise>("FCFA");

export function DeviseProvider({ devise, children }: { devise: Devise; children: React.ReactNode }) {
  return <DeviseContext.Provider value={devise}>{children}</DeviseContext.Provider>;
}

export function useDevise(): Devise {
  return useContext(DeviseContext);
}

/** Affichage des montants dans la monnaie de la boutique (composants client). */
export function useArgent() {
  const d = useDevise();
  return useMemo(() => (n: number | string | null | undefined) => montant(n, d), [d]);
}
