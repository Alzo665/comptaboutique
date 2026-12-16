import { sql } from "@/lib/db";
import { exigerSession } from "@/lib/session";
import { dateHeure } from "@/lib/format";
import { obtenirArgent } from "@/lib/devise";
import { obtenirT } from "@/lib/i18n/serveur";
import { History, Receipt } from "lucide-react";
import { EnTetePage, TitreSection, Vide } from "@/components/Page";
import { BadgePaiement } from "@/components/Paiement";
import { Caisse, type ProduitCaisse } from "./Caisse";

export const dynamic = "force-dynamic";

export default async function PageVentes() {
  const fcfa = await obtenirArgent();
  const s = await exigerSession();
  const t = await obtenirT();
  const [produits, ventes] = await Promise.all([
    sql<ProduitCaisse[]>`
      SELECT id, nom, prix_vente, stock, unite, unite_gros, contenance, prix_vente_gros, fractionnable,
             unite_moyen, contenance_moyen, prix_vente_moyen, consigne, consigne_gros, icone, photo_v FROM produits
      WHERE boutique_id = ${s.boutiqueId} AND actif ORDER BY nom`,
    sql`SELECT v.id, v.total, v.consigne, v.mode_paiement, v.client, v.created_at,
               string_agg(lv.nom_produit || ' × ' || replace(rtrim(rtrim(lv.quantite::text, '0'), '.'), '.', ',')
                          || COALESCE(' (' || lv.montant || ' F)', ''), ', ') AS articles
        FROM ventes v LEFT JOIN lignes_vente lv ON lv.vente_id = v.id
        WHERE v.boutique_id = ${s.boutiqueId}
        GROUP BY v.id ORDER BY v.created_at DESC LIMIT 30`,
  ]);

  return (
    <div className="space-y-8 sm:space-y-10">
      <EnTetePage titre={t("caisse.titre")} />
      <Caisse produits={[...produits]} />

      <section className="carte overflow-hidden p-0">
        <div className="px-5 pt-5"><TitreSection titre={t("caisse.historique")} icone={History} /></div>
        {ventes.length === 0 ? (
          <Vide compact icone={Receipt} texte={t("caisse.aucuneVente")} />
        ) : (
          <div className="overflow-x-auto">
            <table className="tableau">
              <thead><tr><th className="ps-5">{t("caisse.colNumero")}</th><th>{t("commun.date")}</th><th>{t("caisse.colArticles")}</th><th>{t("commun.client")}</th><th>{t("commun.paiement")}</th><th className="pe-5 text-end">{t("commun.total")}</th></tr></thead>
              <tbody>
                {ventes.map((v) => (
                  <tr key={v.id}>
                    <td className="ps-5 font-mono text-xs text-encre-400">#{v.id}</td>
                    <td className="whitespace-nowrap font-chiffres tabular-nums text-encre-500">{dateHeure(v.created_at)}</td>
                    <td className="max-w-xs truncate text-encre-800" title={v.articles}>{v.articles}</td>
                    <td className="whitespace-nowrap font-medium text-encre-800">{v.client || <span className="text-encre-300">·</span>}</td>
                    <td><BadgePaiement mode={v.mode_paiement} libelle={t(`paiement.${v.mode_paiement}`)} /></td>
                    <td className="pe-5 text-end">
                      <span className="montant font-semibold">{fcfa(v.total)}</span>
                      {v.consigne > 0 && <span className="block whitespace-nowrap text-xs text-or-700">+ {t("consigne.courte")} {fcfa(v.consigne)}</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
