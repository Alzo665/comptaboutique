import { sql } from "@/lib/db";
import { exigerSession } from "@/lib/session";
import { fcfa, dateHeure, MODES_PAIEMENT } from "@/lib/format";
import { Caisse } from "./Caisse";

export const dynamic = "force-dynamic";

export default async function PageVentes() {
  const s = await exigerSession();
  const [produits, ventes] = await Promise.all([
    sql<{ id: number; nom: string; prix_vente: number; stock: number }[]>`
      SELECT id, nom, prix_vente, stock FROM produits
      WHERE boutique_id = ${s.boutiqueId} AND actif ORDER BY nom`,
    sql`SELECT v.id, v.total, v.mode_paiement, v.client, v.created_at,
               string_agg(lv.nom_produit || ' × ' || lv.quantite, ', ') AS articles
        FROM ventes v LEFT JOIN lignes_vente lv ON lv.vente_id = v.id
        WHERE v.boutique_id = ${s.boutiqueId}
        GROUP BY v.id ORDER BY v.created_at DESC LIMIT 30`,
  ]);

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Caisse</h1>
      <Caisse produits={[...produits]} />

      <section className="carte overflow-x-auto">
        <h2 className="mb-3 font-semibold">Historique des ventes</h2>
        {ventes.length === 0 ? (
          <p className="text-sm text-gray-500">Aucune vente pour le moment.</p>
        ) : (
          <table className="tableau">
            <thead><tr><th>N°</th><th>Date</th><th>Articles</th><th>Client</th><th>Paiement</th><th className="text-right">Total</th></tr></thead>
            <tbody>
              {ventes.map((v) => (
                <tr key={v.id}>
                  <td className="text-gray-400">#{v.id}</td>
                  <td className="whitespace-nowrap">{dateHeure(v.created_at)}</td>
                  <td className="max-w-xs truncate" title={v.articles}>{v.articles}</td>
                  <td>{v.client || "—"}</td>
                  <td>{MODES_PAIEMENT[v.mode_paiement]}</td>
                  <td className="whitespace-nowrap text-right font-medium">{fcfa(v.total)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </div>
  );
}
