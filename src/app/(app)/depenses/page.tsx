import { sql } from "@/lib/db";
import { exigerSession } from "@/lib/session";
import { dateCourte } from "@/lib/format";
import { obtenirArgent } from "@/lib/devise";
import { obtenirT } from "@/lib/i18n/serveur";
import { supprimerDepense } from "../../actions/depenses";
import { FormDepense } from "./FormDepense";

export const dynamic = "force-dynamic";

export default async function PageDepenses() {
  const fcfa = await obtenirArgent();
  const s = await exigerSession();
  const t = await obtenirT();
  const [depenses, parCategorie] = await Promise.all([
    sql`SELECT id, libelle, categorie, montant, date_depense FROM depenses
        WHERE boutique_id = ${s.boutiqueId} ORDER BY date_depense DESC, id DESC LIMIT 50`,
    sql`SELECT categorie, SUM(montant)::int AS total FROM depenses
        WHERE boutique_id = ${s.boutiqueId} AND date_depense >= date_trunc('month', now())::date
        GROUP BY categorie ORDER BY total DESC`,
  ]);
  const totalMois = parCategorie.reduce((t, c) => t + c.total, 0);

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">{t("dep.titre")}</h1>
      <div className="grid gap-4 lg:grid-cols-[1fr_320px]">
        <FormDepense />
        <section className="carte">
          <h2 className="font-semibold">{t("dep.ceMois")}</h2>
          <p className="mb-3 text-2xl font-bold">{fcfa(totalMois)}</p>
          <ul className="space-y-1 text-sm">
            {parCategorie.map((c) => (
              <li key={c.categorie} className="flex justify-between">
                <span className="text-gray-600">{t(`categorie.${c.categorie}`)}</span>
                <span className="font-medium">{fcfa(c.total)}</span>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <section className="carte overflow-x-auto">
        <h2 className="mb-3 font-semibold">{t("dep.dernieres")}</h2>
        {depenses.length === 0 ? (
          <p className="text-sm text-gray-500">{t("dep.aucune")}</p>
        ) : (
          <table className="tableau">
            <thead><tr><th>{t("commun.date")}</th><th>{t("dep.colLibelle")}</th><th>{t("commun.categorie")}</th><th className="text-right">{t("commun.montantFcfa")}</th><th></th></tr></thead>
            <tbody>
              {depenses.map((d) => (
                <tr key={d.id}>
                  <td className="whitespace-nowrap">{dateCourte(d.date_depense)}</td>
                  <td>{d.libelle}</td>
                  <td className="text-gray-500">{t(`categorie.${d.categorie}`)}</td>
                  <td className="whitespace-nowrap text-right font-medium">{fcfa(d.montant)}</td>
                  <td className="text-right">
                    <form action={supprimerDepense}>
                      <input type="hidden" name="id" value={d.id} />
                      <button className="text-xs text-red-600 hover:underline">{t("commun.supprimer")}</button>
                    </form>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </div>
  );
}
