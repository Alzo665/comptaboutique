import Link from "next/link";
import type { Traduire } from "@/lib/i18n";

/** Résumé de la valeur du stock : coût d'achat, valeur à la vente, bénéfice attendu. */
export function ValeurMarchandise({ achat, vente, nb, t, fcfa, lien = true }: {
  achat: number; vente: number; nb: number; t: Traduire; fcfa: (n: number) => string; lien?: boolean;
}) {
  const benefice = vente - achat;
  return (
    <section className="carte space-y-3 border-marque-200">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="font-semibold">{t("valeur.titre")}</h2>
        <p className="text-xs text-gray-500">{t("valeur.produits", { n: nb })}</p>
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-lg bg-gray-50 p-3">
          <p className="text-xs text-gray-500">{t("valeur.achat")}</p>
          <p className="text-xl font-bold">{fcfa(achat)}</p>
          <p className="text-xs text-gray-400">{t("valeur.achatAide")}</p>
        </div>
        <div className="rounded-lg bg-gray-50 p-3">
          <p className="text-xs text-gray-500">{t("valeur.vente")}</p>
          <p className="text-xl font-bold">{fcfa(vente)}</p>
          <p className="text-xs text-gray-400">{t("valeur.venteAide")}</p>
        </div>
        <div className="rounded-lg bg-marque-50 p-3">
          <p className="text-xs text-gray-500">{t("valeur.benefice")}</p>
          <p className={`text-xl font-bold ${benefice >= 0 ? "text-marque-700" : "text-red-600"}`}>{fcfa(benefice)}</p>
          <p className="text-xs text-gray-400">{t("valeur.beneficeAide")}</p>
        </div>
      </div>
      {lien && <Link href="/produits/inventaire" className="pas-imprimer inline-block text-sm font-medium text-marque-700 underline">{t("valeur.voirInventaire")}</Link>}
    </section>
  );
}
