import Link from "next/link";
import { ArrowRight, Coins, Package, Tag, TrendingUp } from "lucide-react";
import type { Traduire } from "@/lib/i18n";
import { PastilleIcone, Valeur } from "./Page";

/** Résumé de la valeur du stock : coût d'achat, valeur à la vente, bénéfice attendu. */
export function ValeurMarchandise({ achat, vente, nb, t, fcfa, lien = true }: {
  achat: number; vente: number; nb: number; t: Traduire; fcfa: (n: number) => string; lien?: boolean;
}) {
  const benefice = vente - achat;
  const cases = [
    { libelle: t("valeur.achat"), aide: t("valeur.achatAide"), valeur: fcfa(achat), icone: Coins, fond: "bg-encre-50", couleur: "text-encre-950" },
    { libelle: t("valeur.vente"), aide: t("valeur.venteAide"), valeur: fcfa(vente), icone: Tag, fond: "bg-encre-50", couleur: "text-encre-950" },
    { libelle: t("valeur.benefice"), aide: t("valeur.beneficeAide"), valeur: fcfa(benefice), icone: TrendingUp, fond: "bg-marque-50", couleur: benefice >= 0 ? "text-marque-700" : "text-red-600" },
  ];
  return (
    <section className="carte">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <PastilleIcone icone={Package} teinte="marque" taille="sm" />
          <div>
            <h2 className="titre-section">{t("valeur.titre")}</h2>
            <p className="mt-0.5 text-xs text-encre-500">{t("valeur.produits", { n: nb })}</p>
          </div>
        </div>
        {lien && (
          <Link href="/produits/inventaire" className="pas-imprimer btn-fantome text-marque-700 hover:text-marque-800">
            {t("valeur.voirInventaire")}<ArrowRight size={15} className="rtl:rotate-180" aria-hidden />
          </Link>
        )}
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        {cases.map(({ libelle, aide, valeur, icone: Icone, fond, couleur }) => (
          <div key={libelle} className={`rounded-xl p-4 ${fond}`}>
            <p className="flex items-center gap-1.5 text-xs font-medium text-encre-500"><Icone size={14} aria-hidden />{libelle}</p>
            <p className={`montant mt-2.5 text-2xl font-semibold ${couleur}`}><Valeur v={valeur} /></p>
            <p className="mt-1.5 text-xs leading-relaxed text-encre-400">{aide}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
