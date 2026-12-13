"use client";

export function BoutonImprimer({ libelle }: { libelle: string }) {
  return <button type="button" className="btn pas-imprimer" onClick={() => window.print()}>🖨️ {libelle}</button>;
}
