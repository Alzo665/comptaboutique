import Link from "next/link";
import { sql } from "@/lib/db";
import { exigerSession } from "@/lib/session";
import { dateCourte } from "@/lib/format";
import { obtenirArgent } from "@/lib/devise";
import { obtenirT } from "@/lib/i18n/serveur";
import { texteStock, valeurStock } from "@/lib/unites";
import type { Produit } from "../GestionProduits";
import { ValeurMarchandise } from "@/components/ValeurMarchandise";
import { ArrowLeft, ClipboardList, Layers, PackageOpen } from "lucide-react";
import { TitreSection, Vide } from "@/components/Page";
import { BoutonImprimer } from "./BoutonImprimer";

export const dynamic = "force-dynamic";

/** Inventaire : chaque produit avec sa quantité et sa valeur, totaux par catégorie ; imprimable. */
export default async function PageInventaire() {
  const fcfa = await obtenirArgent();
  const s = await exigerSession();
  const t = await obtenirT();
  const produits = await sql<Produit[]>`
    SELECT id, nom, categorie, prix_achat, prix_vente, stock, seuil_alerte,
           unite, unite_gros, contenance, prix_achat_gros, prix_vente_gros, fractionnable,
           unite_moyen, contenance_moyen, prix_vente_moyen
    FROM produits WHERE boutique_id = ${s.boutiqueId} AND actif ORDER BY categorie NULLS LAST, nom`;
  const lignes = produits.map((p) => ({ p, ...valeurStock(p) }));
  const total = lignes.reduce((a, l) => ({ achat: a.achat + l.achat, vente: a.vente + l.vente }), { achat: 0, vente: 0 });
  const enStock = lignes.filter((l) => l.p.stock > 0).length;

  const parCategorie = new Map<string, { achat: number; vente: number; nb: number }>();
  for (const l of lignes) {
    const c = l.p.categorie?.trim() || t("inv.sansCategorie");
    const v = parCategorie.get(c) ?? { achat: 0, vente: 0, nb: 0 };
    parCategorie.set(c, { achat: v.achat + l.achat, vente: v.vente + l.vente, nb: v.nb + 1 });
  }

  return (
    <div className="space-y-6">
      <Link href="/produits" className="pas-imprimer inline-flex items-center gap-2 text-sm font-semibold text-encre-500 transition hover:text-encre-900">
        <ArrowLeft size={16} className="rtl:rotate-180" aria-hidden />{t("inv.retour")}
      </Link>

      {/* En-tête façon document officiel */}
      <div className="flex flex-wrap items-end justify-between gap-6 border-b-2 border-encre-900 pb-6">
        <div>
          <p className="surtitre">{s.boutique}</p>
          <h1 className="mt-2 font-serif text-[2.25rem] font-semibold leading-tight tracking-tight text-encre-950 sm:text-[2.75rem]">{t("inv.titre")}</h1>
          <p className="mt-2 font-serif text-base italic text-encre-500">{t("inv.le", { date: dateCourte(new Date()) })}</p>
        </div>
        {produits.length > 0 && <BoutonImprimer libelle={t("inv.imprimer")} />}
      </div>

      <ValeurMarchandise achat={total.achat} vente={total.vente} nb={enStock} t={t} fcfa={fcfa} lien={false} />

      {produits.length === 0 ? (
        <div className="carte"><Vide icone={PackageOpen} texte={t("inv.vide")} /></div>
      ) : (
        <>
          {parCategorie.size > 1 && (
            <section className="carte overflow-hidden p-0">
              <div className="px-5 pt-5"><TitreSection titre={t("inv.categorie")} icone={Layers} /></div>
              <div className="overflow-x-auto">
                <table className="tableau">
                  <thead><tr><th className="ps-5">{t("commun.categorie")}</th><th className="text-end">{t("inv.colValeurAchat")}</th><th className="pe-5 text-end">{t("inv.colValeurVente")}</th></tr></thead>
                  <tbody>
                    {[...parCategorie].map(([c, v]) => (
                      <tr key={c}>
                        <td className="ps-5 font-medium text-encre-800">{c} <span className="badge-neutre ms-1">{v.nb}</span></td>
                        <td className="montant text-end text-encre-600">{fcfa(v.achat)}</td>
                        <td className="montant pe-5 text-end font-semibold">{fcfa(v.vente)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          <section className="carte overflow-hidden p-0">
            <div className="px-5 pt-5"><TitreSection titre={t("inv.titre")} icone={ClipboardList} /></div>
            <div className="overflow-x-auto">
              <table className="tableau">
                <thead>
                  <tr><th className="ps-5">{t("stock.colProduit")}</th><th>{t("inv.colQuantite")}</th><th className="text-end">{t("inv.colValeurAchat")}</th><th className="pe-5 text-end">{t("inv.colValeurVente")}</th></tr>
                </thead>
                <tbody>
                  {lignes.map(({ p, achat, vente }) => (
                    <tr key={p.id} className={p.stock === 0 ? "text-encre-400" : ""}>
                      <td className="ps-5"><p className="font-medium">{p.nom}</p>{p.categorie && <p className="text-xs text-encre-400">{p.categorie}</p>}</td>
                      <td className="whitespace-nowrap font-chiffres tabular-nums">{texteStock(p.stock, p)}</td>
                      <td className="montant text-end">{fcfa(achat)}</td>
                      <td className="montant pe-5 text-end font-semibold">{fcfa(vente)}</td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="border-t-2 border-encre-900 bg-encre-50">
                    <td className="ps-5 py-4 font-serif text-base font-semibold" colSpan={2}>{t("inv.total")}</td>
                    <td className="montant py-4 text-end text-base font-semibold">{fcfa(total.achat)}</td>
                    <td className="montant pe-5 py-4 text-end text-base font-semibold text-marque-700">{fcfa(total.vente)}</td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </section>
          <p className="font-serif text-sm italic leading-relaxed text-encre-500">{t("inv.note")}</p>
        </>
      )}
    </div>
  );
}
