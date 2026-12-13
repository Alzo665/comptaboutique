import Link from "next/link";
import { sql } from "@/lib/db";
import { exigerSession } from "@/lib/session";
import { obtenirT } from "@/lib/i18n/serveur";
import { dateHeure } from "@/lib/format";
import { obtenirArgent } from "@/lib/devise";
import { RetourVides, type ProduitConsigne } from "./RetourVides";

export const dynamic = "force-dynamic";

export default async function PageConsignes() {
  const fcfa = await obtenirArgent();
  const s = await exigerSession();
  const t = await obtenirT();
  const [produits, mouvements] = await Promise.all([
    sql<(ProduitConsigne & { encaisse: number })[]>`
      SELECT p.id, p.nom, p.unite, p.unite_gros, p.consigne, p.consigne_gros,
             COALESCE(SUM(CASE WHEN c.type = 'encaissee' THEN c.bouteilles ELSE -c.bouteilles END), 0)::int AS bouteilles,
             COALESCE(SUM(CASE WHEN c.type = 'encaissee' THEN c.casiers ELSE -c.casiers END), 0)::int AS casiers,
             COALESCE(SUM(CASE WHEN c.type = 'encaissee' THEN c.montant ELSE -c.montant END), 0)::int AS encaisse
      FROM produits p LEFT JOIN consignes c ON c.produit_id = p.id AND c.boutique_id = p.boutique_id
      WHERE p.boutique_id = ${s.boutiqueId}
        AND ((p.actif AND (COALESCE(p.consigne, 0) > 0 OR COALESCE(p.consigne_gros, 0) > 0)) OR c.id IS NOT NULL)
      GROUP BY p.id ORDER BY p.nom`,
    sql`SELECT id, nom_produit, client, type, bouteilles, casiers, montant, vente_id, created_at
        FROM consignes WHERE boutique_id = ${s.boutiqueId} ORDER BY created_at DESC, id DESC LIMIT 100`,
  ]);
  const totalArgent = produits.reduce((a, p) => a + p.encaisse, 0);
  const totalBouteilles = produits.reduce((a, p) => a + p.bouteilles, 0);
  const totalCasiers = produits.reduce((a, p) => a + p.casiers, 0);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold">🍾 {t("consigne.titrePage")}</h1>
        <p className="mt-1 text-sm text-gray-600">{t("consigne.explication")}</p>
      </div>

      {produits.length === 0 ? (
        <div className="carte space-y-2 text-sm text-gray-600">
          <p>{t("consigne.aucunProduit")}</p>
          <Link href="/produits" className="font-semibold text-marque-700">{t("consigne.allerStock")} →</Link>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            <div className="carte col-span-2 sm:col-span-1">
              <p className="text-sm text-gray-500">{t("consigne.argentGarde")}</p>
              <p className="text-2xl font-bold text-amber-800" data-argent-consigne>{fcfa(totalArgent)}</p>
              <p className="text-xs text-gray-500">{t("consigne.argentAide")}</p>
            </div>
            <div className="carte">
              <p className="text-sm text-gray-500">{t("consigne.bouteillesDehors")}</p>
              <p className="text-2xl font-bold" data-bouteilles-dehors>{totalBouteilles}</p>
            </div>
            <div className="carte">
              <p className="text-sm text-gray-500">{t("consigne.casiersDehors")}</p>
              <p className="text-2xl font-bold" data-casiers-dehors>{totalCasiers}</p>
            </div>
          </div>

          <RetourVides produits={produits.filter((p) => p.bouteilles > 0 || p.casiers > 0)} />

          <section className="carte overflow-x-auto">
            <h2 className="mb-3 font-semibold">{t("consigne.parProduit")}</h2>
            <table className="tableau">
              <thead><tr><th>{t("stock.colProduit")}</th><th>{t("consigne.tarif")}</th><th className="text-right">{t("consigne.colBouteilles")}</th><th className="text-right">{t("consigne.colCasiers")}</th><th className="text-right">{t("consigne.colArgent")}</th></tr></thead>
              <tbody>
                {produits.map((p) => (
                  <tr key={p.id}>
                    <td className="font-medium">{p.nom}</td>
                    <td className="whitespace-nowrap text-sm text-gray-600">
                      {p.consigne ? `${fcfa(p.consigne)} / ${p.unite || t("stock.exempleDetail")}` : ""}
                      {p.consigne_gros ? <span className="block">{fcfa(p.consigne_gros)} / {p.unite_gros}</span> : null}
                    </td>
                    <td className="text-right">{p.bouteilles}</td>
                    <td className="text-right">{p.casiers}</td>
                    <td className="whitespace-nowrap text-right font-medium">{fcfa(p.encaisse)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>

          <section className="carte overflow-x-auto">
            <h2 className="mb-3 font-semibold">{t("consigne.historique")}</h2>
            {mouvements.length === 0 ? (
              <p className="text-sm text-gray-500">{t("consigne.aucunMouvement")}</p>
            ) : (
              <table className="tableau">
                <thead><tr><th>{t("commun.date")}</th><th>{t("stock.colProduit")}</th><th>{t("consigne.colMouvement")}</th><th>{t("commun.client")}</th><th className="text-right">{t("consigne.colArgent")}</th></tr></thead>
                <tbody>
                  {mouvements.map((m) => (
                    <tr key={m.id}>
                      <td className="whitespace-nowrap text-sm text-gray-500">{dateHeure(m.created_at)}</td>
                      <td>{m.nom_produit}</td>
                      <td className="text-sm">
                        {m.type === "encaissee" ? t("consigne.sortie") : t("consigne.retour")}
                        {" : "}
                        {[m.bouteilles > 0 ? t("consigne.nBouteilles", { n: m.bouteilles }) : "", m.casiers > 0 ? t("consigne.nCasiers", { n: m.casiers }) : ""].filter(Boolean).join(" + ")}
                        {m.vente_id ? <span className="text-gray-400"> (#{m.vente_id})</span> : null}
                      </td>
                      <td className="text-sm">{m.client ?? ""}</td>
                      <td className={`whitespace-nowrap text-right font-medium ${m.type === "encaissee" ? "text-marque-700" : "text-red-700"}`}>
                        {m.type === "encaissee" ? "+" : "−"} {fcfa(m.montant)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </section>
        </>
      )}
    </div>
  );
}
