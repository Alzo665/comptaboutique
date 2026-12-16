"use client";

import { Printer } from "lucide-react";

export function BoutonImprimer({ libelle }: { libelle: string }) {
  return <button type="button" className="btn pas-imprimer" onClick={() => window.print()}><Printer size={17} aria-hidden />{libelle}</button>;
}
