import { notFound } from "next/navigation";
import { prolongerAbonnement } from "../../actions/admin";
import { estAdmin, PRIX_MENSUEL } from "@/lib/abonnement";
import { sql } from "@/lib/db";
import { dateCourte, fcfa } from "@/lib/format";
import { exigerSession } from "@/lib/session";

export const dynamic = "force-dynamic";

// Page réservée à l'administrateur (en français uniquement).
export default async function Admin({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const s = await exigerSession();
  if (!(await estAdmin(s.utilisateurId))) notFound();
  const q = ((await searchParams).q ?? "").trim();
  const motif = `%${q}%`;

  const [boutiques, [stats]] = await Promise.all([
    sql`SELECT b.id, b.nom, b.ville, b.created_at, b.abonnement_fin,
               u.nom AS proprietaire, u.telephone,
               (SELECT COUNT(*)::int FROM ventes v WHERE v.boutique_id = b.id) AS nb_ventes
        FROM boutiques b
        LEFT JOIN LATERAL (SELECT nom, telephone FROM utilisateurs WHERE boutique_id = b.id ORDER BY id LIMIT 1) u ON true
        WHERE ${q} = '' OR b.nom ILIKE ${motif} OR u.telephone ILIKE ${motif} OR u.nom ILIKE ${motif}
        ORDER BY b.abonnement_fin ASC NULLS FIRST LIMIT 200`,
    sql`SELECT COUNT(*)::int AS total,
               COUNT(*) FILTER (WHERE abonnement_fin > now())::int AS actives,
               (SELECT COALESCE(SUM(montant),0)::int FROM paiements_abonnement
                WHERE created_at >= date_trunc('month', now())) AS encaisse_mois
        FROM boutiques`,
  ]);
  const maintenant = Date.now();

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-bold">🛠️ Administration des abonnements</h1>
      <div className="grid grid-cols-3 gap-3">
        <div className="carte"><p className="text-xs text-gray-500">Boutiques</p><p className="text-xl font-bold">{stats.total}</p></div>
        <div className="carte"><p className="text-xs text-gray-500">Actives</p><p className="text-xl font-bold text-marque-700">{stats.actives}</p></div>
        <div className="carte"><p className="text-xs text-gray-500">Encaissé ce mois</p><p className="text-xl font-bold">{fcfa(stats.encaisse_mois)}</p></div>
      </div>

      <form className="flex gap-2">
        <input name="q" defaultValue={q} className="champ" placeholder="Rechercher une boutique, un nom, un téléphone…" />
        <button className="btn-sec">Chercher</button>
      </form>

      <ul className="space-y-2">
        {boutiques.map((b) => {
          const fin = b.abonnement_fin ? new Date(b.abonnement_fin) : null;
          const actif = fin !== null && fin.getTime() > maintenant;
          return (
            <li key={b.id} className="carte flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="font-semibold">{b.nom} <span className="text-xs font-normal text-gray-400">#{b.id}{b.ville ? ` · ${b.ville}` : ""}</span></p>
                <p className="text-sm text-gray-600">{b.proprietaire} · {b.telephone} · {b.nb_ventes} vente(s)</p>
                <p className={`text-xs font-semibold ${actif ? "text-marque-700" : "text-red-600"}`}>
                  {fin ? (actif ? `✅ Actif jusqu'au ${dateCourte(fin)}` : `⛔ Expiré depuis le ${dateCourte(fin)}`) : "⛔ Aucun abonnement"}
                  <span className="font-normal text-gray-400"> · inscrit le {dateCourte(b.created_at)}</span>
                </p>
              </div>
              <div className="flex gap-1">
                {[1, 3, 6, 12].map((m) => (
                  <form key={m} action={prolongerAbonnement}>
                    <input type="hidden" name="boutiqueId" value={b.id} />
                    <input type="hidden" name="mois" value={m} />
                    <button className="btn-sec px-2 py-1 text-sm" title={`Encaissé : ${fcfa(m * PRIX_MENSUEL)}`}>+{m} mois</button>
                  </form>
                ))}
              </div>
            </li>
          );
        })}
      </ul>
      {boutiques.length === 0 && <p className="carte text-center text-gray-500">Aucune boutique trouvée.</p>}
    </div>
  );
}
