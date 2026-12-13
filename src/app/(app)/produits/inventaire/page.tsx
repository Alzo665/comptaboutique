import Link from "next/link";
import { sql } from "@/lib/db";
import { exigerSession } from "@/lib/session";
import { dateCourte } from "@/lib/format";
import { obtenirArgent } from "@/lib/devise";
import { obtenirT } from "@/lib/i18n/serveur";
import { texteStock, valeurStock } from "@/lib/unites";
import type { Produit } from "../GestionProduits";
import { ValeurMarchandise } from "@/components/ValeurMarchandise";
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
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link href="/produits" className="pas-imprimer text-sm text-gray-500 hover:underline">{t("inv.retour")}</Link>
          <h1 className="text-2xl font-bold">{t("inv.titre")}</h1>
          <p className="text-sm text-gray-500">{s.boutique} · {t("inv.le", { date: dateCourte(new Date()) })}</p>
        </div>
        {produits.length > 0 && <BoutonImprimer libelle={t("inv.imprimer")} />}
      </div>

      <ValeurMarchandise achat={total.achat} vente={total.vente} nb={enStock} t={t} fcfa={fcfa} lien={false} />

      {produits.length === 0 ? (
        <p className="carte text-center text-gray-500">{t("inv.vide")}</p>
      ) : (
        <>
          {parCategorie.size > 1 && (
            <section className="carte overflow-x-auto p-0">
              <h2 className="px-4 pt-4 font-semibold">{t("inv.categorie")}</h2>
              <table className="tableau">
                <thead><tr><th className="pl-4">{t("commun.categorie")}</th><th className="text-right">{t("inv.colValeurAchat")}</th><th className="pr-4 text-right">{t("inv.colValeurVente")}</th></tr></thead>
                <tbody>
                  {[...parCategorie].map(([c, v]) => (
                    <tr key={c}><td className="pl-4">{c} <span className="text-xs text-gray-400">({v.nb})</span></td>
                      <td className="whitespace-nowrap text-right">{fcfa(v.achat)}</td><td className="whitespace-nowrap pr-4 text-right">{fcfa(v.vente)}</td></tr>
                  ))}
                </tbody>
              </table>
            </section>
          )}

          <section className="carte overflow-x-auto p-0">
            <table className="tableau">
              <thead>
                <tr><th className="pl-4">{t("stock.colProduit")}</th><th>{t("inv.colQuantite")}</th><th className="text-right">{t("inv.colValeurAchat")}</th><th className="pr-4 text-right">{t("inv.colValeurVente")}</th></tr>
              </thead>
              <tbody>
                {lignes.map(({ p, achat, vente }) => (
                  <tr key={p.id} className={p.stock === 0 ? "text-gray-400" : ""}>
                    <td className="pl-4"><p className="font-medium">{p.nom}</p>{p.categorie && <p className="text-xs text-gray-400">{p.categorie}</p>}</td>
                    <td className="whitespace-nowrap">{texteStock(p.stock, p)}</td>
                    <td className="whitespace-nowrap text-right">{fcfa(achat)}</td>
                    <td className="whitespace-nowrap pr-4 text-right">{fcfa(vente)}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="font-bold"><td className="pl-4 pt-3" colSpan={2}>{t("inv.total")}</td>
                  <td className="whitespace-nowrap pt-3 text-right">{fcfa(total.achat)}</td><td className="whitespace-nowrap pr-4 pt-3 text-right">{fcfa(total.vente)}</td></tr>
              </tfoot>
            </table>
          </section>
          <p className="text-xs text-gray-500">{t("inv.note")}</p>
        </>
      )}
    </div>
  );
}
