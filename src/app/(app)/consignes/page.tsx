import Link from "next/link";
import { sql } from "@/lib/db";
import { exigerSession } from "@/lib/session";
import { obtenirT } from "@/lib/i18n/serveur";
import { dateHeure } from "@/lib/format";
import { obtenirArgent } from "@/lib/devise";
import { ArrowRight, BottleWine, Boxes, History, Coins, PackageOpen, Table2 } from "lucide-react";
import { EnTetePage, Stat, TitreSection, Valeur, Vide } from "@/components/Page";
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
    sql`SELECT c.id, c.nom_produit, c.client, c.type, c.bouteilles, c.casiers, c.montant, c.vente_id, c.created_at, u.nom AS vendeur
        FROM consignes c LEFT JOIN utilisateurs u ON u.id = c.utilisateur_id
        WHERE c.boutique_id = ${s.boutiqueId} ORDER BY c.created_at DESC, c.id DESC LIMIT 100`,
  ]);
  const totalArgent = produits.reduce((a, p) => a + p.encaisse, 0);
  const totalBouteilles = produits.reduce((a, p) => a + p.bouteilles, 0);
  const totalCasiers = produits.reduce((a, p) => a + p.casiers, 0);

  return (
    <div className="space-y-8">
      <EnTetePage titre={t("consigne.titrePage")} sousTitre={t("consigne.explication")} />

      {produits.length === 0 ? (
        <div className="carte">
          <Vide icone={BottleWine} texte={t("consigne.aucunProduit")}
            action={s.role === "proprietaire" ? <Link href="/produits" className="btn-sec">{t("consigne.allerStock")}<ArrowRight size={16} className="rtl:rotate-180" aria-hidden /></Link> : undefined} />
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4">
            <div className="col-span-2 sm:col-span-1" data-argent-consigne-carte>
              <Stat libelle={t("consigne.argentGarde")} valeur={<span data-argent-consigne><Valeur v={fcfa(totalArgent)} /></span>} detail={t("consigne.argentAide")} icone={Coins} teinte="or" ton="or" className="h-full" />
            </div>
            <Stat libelle={t("consigne.bouteillesDehors")} valeur={<span data-bouteilles-dehors>{totalBouteilles}</span>} icone={BottleWine} teinte="ciel" />
            <Stat libelle={t("consigne.casiersDehors")} valeur={<span data-casiers-dehors>{totalCasiers}</span>} icone={Boxes} teinte="encre" />
          </div>

          <div className="grid items-start gap-4 lg:grid-cols-[400px_minmax(0,1fr)] lg:gap-6">
            <RetourVides produits={produits.filter((p) => p.bouteilles > 0 || p.casiers > 0)} />

            <section className="carte overflow-hidden p-0">
              <div className="px-5 pt-5"><TitreSection titre={t("consigne.parProduit")} icone={Table2} /></div>
              <div className="overflow-x-auto">
                <table className="tableau">
                  <thead><tr><th className="ps-5">{t("stock.colProduit")}</th><th>{t("consigne.tarif")}</th><th className="text-end">{t("consigne.colBouteilles")}</th><th className="text-end">{t("consigne.colCasiers")}</th><th className="pe-5 text-end">{t("consigne.colArgent")}</th></tr></thead>
                  <tbody>
                    {produits.map((p) => (
                      <tr key={p.id}>
                        <td className="ps-5 font-semibold text-encre-900">{p.nom}</td>
                        <td className="whitespace-nowrap font-chiffres text-sm tabular-nums text-encre-500">
                          {p.consigne ? `${fcfa(p.consigne)} / ${p.unite || t("stock.exempleDetail")}` : ""}
                          {p.consigne_gros ? <span className="block">{fcfa(p.consigne_gros)} / {p.unite_gros}</span> : null}
                        </td>
                        <td className="montant text-end">{p.bouteilles}</td>
                        <td className="montant text-end">{p.casiers}</td>
                        <td className="montant pe-5 text-end font-semibold text-or-700">{fcfa(p.encaisse)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          </div>

          <section className="carte overflow-hidden p-0">
            <div className="px-5 pt-5"><TitreSection titre={t("consigne.historique")} icone={History} /></div>
            {mouvements.length === 0 ? (
              <Vide compact icone={PackageOpen} texte={t("consigne.aucunMouvement")} />
            ) : (
              <div className="overflow-x-auto">
                <table className="tableau">
                  <thead><tr><th className="ps-5">{t("commun.date")}</th><th>{t("stock.colProduit")}</th><th>{t("consigne.colMouvement")}</th><th>{t("commun.client")}</th><th className="pe-5 text-end">{t("consigne.colArgent")}</th></tr></thead>
                  <tbody>
                    {mouvements.map((m) => (
                      <tr key={m.id}>
                        <td className="whitespace-nowrap ps-5 font-chiffres text-sm tabular-nums text-encre-500">{dateHeure(m.created_at)}</td>
                        <td className="font-medium text-encre-900">{m.nom_produit}</td>
                        <td className="text-sm">
                          <span className={m.type === "encaissee" ? "badge-alerte" : "badge-ok"}>
                            {m.type === "encaissee" ? t("consigne.sortie") : t("consigne.retour")}
                          </span>
                          <span className="ms-2 text-encre-600">
                            {[m.bouteilles > 0 ? t("consigne.nBouteilles", { n: m.bouteilles }) : "", m.casiers > 0 ? t("consigne.nCasiers", { n: m.casiers }) : ""].filter(Boolean).join(" + ")}
                          </span>
                          {m.vente_id ? <span className="ms-1 font-mono text-xs text-encre-400">#{m.vente_id}</span> : null}
                        </td>
                        <td className="text-sm text-encre-700">{m.client ?? ""}{m.vendeur && <span className="block text-xs text-encre-400">{t("vendeurs.par", { nom: m.vendeur })}</span>}</td>
                        <td className={`montant pe-5 text-end font-semibold ${m.type === "encaissee" ? "text-marque-700" : "text-red-600"}`}>
                          {m.type === "encaissee" ? "+" : "−"} {fcfa(m.montant)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}
