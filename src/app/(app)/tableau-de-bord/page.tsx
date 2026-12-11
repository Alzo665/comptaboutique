import Link from "next/link";
import { sql } from "@/lib/db";
import { exigerSession } from "@/lib/session";
import { fcfa, dateHeure, MODES_PAIEMENT } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function TableauDeBord() {
  const s = await exigerSession();
  const b = s.boutiqueId;

  const [[jour], [mois], [depJour], [depMois], ruptures, dernieres, top, [dettes]] = await Promise.all([
    sql`SELECT COALESCE(SUM(total),0)::int AS ca, COALESCE(SUM(benefice),0)::int AS benef, COUNT(*)::int AS nb
        FROM ventes WHERE boutique_id = ${b} AND created_at >= date_trunc('day', now())`,
    sql`SELECT COALESCE(SUM(total),0)::int AS ca, COALESCE(SUM(benefice),0)::int AS benef, COUNT(*)::int AS nb
        FROM ventes WHERE boutique_id = ${b} AND created_at >= date_trunc('month', now())`,
    sql`SELECT COALESCE(SUM(montant),0)::int AS total FROM depenses
        WHERE boutique_id = ${b} AND date_depense = CURRENT_DATE`,
    sql`SELECT COALESCE(SUM(montant),0)::int AS total FROM depenses
        WHERE boutique_id = ${b} AND date_depense >= date_trunc('month', now())::date`,
    sql`SELECT id, nom, stock, seuil_alerte FROM produits
        WHERE boutique_id = ${b} AND actif AND stock <= seuil_alerte ORDER BY stock ASC LIMIT 8`,
    sql`SELECT id, total, mode_paiement, client, created_at FROM ventes
        WHERE boutique_id = ${b} ORDER BY created_at DESC LIMIT 5`,
    sql`SELECT lv.nom_produit, SUM(lv.quantite)::int AS qte, SUM(lv.quantite * lv.prix_unitaire)::int AS ca
        FROM lignes_vente lv JOIN ventes v ON v.id = lv.vente_id
        WHERE v.boutique_id = ${b} AND v.created_at >= date_trunc('month', now())
        GROUP BY lv.nom_produit ORDER BY qte DESC LIMIT 5`,
    sql`SELECT COALESCE(SUM(montant) FILTER (WHERE type = 'client'),0)::int AS clients,
               COALESCE(SUM(montant) FILTER (WHERE type = 'fournisseur'),0)::int AS fournisseurs,
               COUNT(*) FILTER (WHERE echeance < CURRENT_DATE)::int AS en_retard
        FROM dettes WHERE boutique_id = ${b} AND NOT rembourse`,
  ]);

  const [compte] = await sql`SELECT code_secours IS NULL AS sans_code FROM utilisateurs WHERE id = ${s.utilisateurId}`;

  const netJour = jour.benef - depJour.total;
  const netMois = mois.benef - depMois.total;

  return (
    <div className="space-y-6">
      {compte?.sans_code && (
        <Link href="/compte" className="block rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          🔑 <strong>Protégez votre compte :</strong> créez votre code de secours pour pouvoir récupérer
          votre compte si vous oubliez votre mot de passe. <span className="underline">Le créer maintenant</span>
        </Link>
      )}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">Bonjour {s.nom.split(" ")[0]} 👋</h1>
        <Link href="/ventes" className="btn">+ Nouvelle vente</Link>
      </div>

      <section>
        <h2 className="mb-2 text-sm font-semibold uppercase text-gray-500">Aujourd’hui</h2>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Tuile titre="Ventes" valeur={fcfa(jour.ca)} detail={`${jour.nb} vente(s)`} />
          <Tuile titre="Marge brute" valeur={fcfa(jour.benef)} />
          <Tuile titre="Dépenses" valeur={fcfa(depJour.total)} />
          <Tuile titre="Bénéfice net" valeur={fcfa(netJour)} accent={netJour >= 0 ? "pos" : "neg"} />
        </div>
      </section>

      <section>
        <h2 className="mb-2 text-sm font-semibold uppercase text-gray-500">Ce mois-ci</h2>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Tuile titre="Ventes" valeur={fcfa(mois.ca)} detail={`${mois.nb} vente(s)`} />
          <Tuile titre="Marge brute" valeur={fcfa(mois.benef)} />
          <Tuile titre="Dépenses" valeur={fcfa(depMois.total)} />
          <Tuile titre="Bénéfice net" valeur={fcfa(netMois)} accent={netMois >= 0 ? "pos" : "neg"} />
        </div>
      </section>

      <Link href="/dettes" className="carte flex flex-wrap items-center justify-between gap-3 hover:border-marque-500">
        <div>
          <p className="font-semibold">📒 Dettes en cours</p>
          {dettes.en_retard > 0 && <p className="text-xs font-semibold text-red-600">⚠️ {dettes.en_retard} en retard</p>}
        </div>
        <div className="flex gap-6 text-sm">
          <div><p className="text-xs text-gray-500">On me doit</p><p className="font-bold text-marque-700">{fcfa(dettes.clients)}</p></div>
          <div><p className="text-xs text-gray-500">Je dois</p><p className="font-bold text-red-600">{fcfa(dettes.fournisseurs)}</p></div>
        </div>
      </Link>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="carte">
          <h2 className="mb-3 font-semibold">⚠️ Stock bas</h2>
          {ruptures.length === 0 ? (
            <p className="text-sm text-gray-500">Aucun produit en alerte.</p>
          ) : (
            <ul className="divide-y divide-gray-100">
              {ruptures.map((p) => (
                <li key={p.id} className="flex justify-between py-2 text-sm">
                  <span>{p.nom}</span>
                  <span className={p.stock === 0 ? "font-semibold text-red-600" : "text-amber-600"}>
                    {p.stock === 0 ? "Rupture" : `${p.stock} restant(s)`}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="carte">
          <h2 className="mb-3 font-semibold">🏆 Meilleures ventes du mois</h2>
          {top.length === 0 ? (
            <p className="text-sm text-gray-500">Pas encore de ventes ce mois-ci.</p>
          ) : (
            <ul className="divide-y divide-gray-100">
              {top.map((t) => (
                <li key={t.nom_produit} className="flex justify-between py-2 text-sm">
                  <span>{t.nom_produit} <span className="text-gray-400">× {t.qte}</span></span>
                  <span className="font-medium">{fcfa(t.ca)}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <section className="carte">
        <h2 className="mb-3 font-semibold">Dernières ventes</h2>
        {dernieres.length === 0 ? (
          <p className="text-sm text-gray-500">Aucune vente enregistrée. <Link href="/ventes" className="text-marque-600">Faire une vente</Link></p>
        ) : (
          <table className="tableau">
            <tbody>
              {dernieres.map((v) => (
                <tr key={v.id}>
                  <td className="text-gray-500">{dateHeure(v.created_at)}</td>
                  <td>{v.client || "—"}</td>
                  <td className="text-gray-500">{MODES_PAIEMENT[v.mode_paiement]}</td>
                  <td className="text-right font-medium">{fcfa(v.total)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </div>
  );
}

function Tuile({ titre, valeur, detail, accent }: { titre: string; valeur: string; detail?: string; accent?: "pos" | "neg" }) {
  const couleur = accent === "pos" ? "text-marque-700" : accent === "neg" ? "text-red-600" : "text-gray-900";
  return (
    <div className="carte">
      <p className="text-xs text-gray-500">{titre}</p>
      <p className={`mt-1 text-lg font-bold sm:text-xl ${couleur}`}>{valeur}</p>
      {detail && <p className="text-xs text-gray-400">{detail}</p>}
    </div>
  );
}
