import { sql } from "@/lib/db";
import { exigerSession } from "@/lib/session";
import { dateHeure } from "@/lib/format";
import { obtenirArgent } from "@/lib/devise";
import { obtenirT } from "@/lib/i18n/serveur";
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
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">{t("caisse.titre")}</h1>
      <Caisse produits={[...produits]} />

      <section className="carte overflow-x-auto">
        <h2 className="mb-3 font-semibold">{t("caisse.historique")}</h2>
        {ventes.length === 0 ? (
          <p className="text-sm text-gray-500">{t("caisse.aucuneVente")}</p>
        ) : (
          <table className="tableau">
            <thead><tr><th>{t("caisse.colNumero")}</th><th>{t("commun.date")}</th><th>{t("caisse.colArticles")}</th><th>{t("commun.client")}</th><th>{t("commun.paiement")}</th><th className="text-right">{t("commun.total")}</th></tr></thead>
            <tbody>
              {ventes.map((v) => (
                <tr key={v.id}>
                  <td className="text-gray-400">#{v.id}</td>
                  <td className="whitespace-nowrap">{dateHeure(v.created_at)}</td>
                  <td className="max-w-xs truncate" title={v.articles}>{v.articles}</td>
                  <td>{v.client || "—"}</td>
                  <td>{t(`paiement.${v.mode_paiement}`)}</td>
                  <td className="whitespace-nowrap text-right font-medium">{fcfa(v.total)}{v.consigne > 0 && <span className="block text-xs font-normal text-gray-500">+ {t("consigne.courte")} {fcfa(v.consigne)}</span>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </div>
  );
}
