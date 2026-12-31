import { CalendarDays, Receipt, Trash2, Wallet } from "lucide-react";
import { sql } from "@/lib/db";
import { exigerGerant } from "@/lib/session";
import { dateCourte } from "@/lib/format";
import { obtenirArgent } from "@/lib/devise";
import { obtenirT } from "@/lib/i18n/serveur";
import { EnTetePage, TitreSection, Valeur, Vide } from "@/components/Page";
import { Aide } from "@/components/Aide";
import { BadgeCategorie, styleCategorie } from "@/components/CategorieDepense";
import { supprimerDepense } from "../../actions/depenses";
import { FormDepense } from "./FormDepense";

export const dynamic = "force-dynamic";

export default async function PageDepenses() {
  const fcfa = await obtenirArgent();
  const s = await exigerGerant();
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
    <div className="space-y-8 sm:space-y-10">
      <EnTetePage titre={t("dep.titre")} />
      <Aide page="depenses" />
      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_360px] lg:gap-6">
        <FormDepense />
        <section className="carte">
          <TitreSection titre={t("dep.ceMois")} icone={CalendarDays} teinte="or" />
          <p className="montant text-[2.25rem] font-semibold leading-none text-encre-950"><Valeur v={fcfa(totalMois)} /></p>
          {parCategorie.length > 0 && (
            <>
              <div className="mt-5 flex h-2.5 overflow-hidden rounded-full bg-encre-100">
                {parCategorie.map((c) => (
                  <span key={c.categorie} className={`h-full ${styleCategorie(c.categorie).barre}`} style={{ width: `${(c.total / Math.max(1, totalMois)) * 100}%` }} />
                ))}
              </div>
              <ul className="mt-5 space-y-3">
                {parCategorie.map((c) => {
                  const st = styleCategorie(c.categorie);
                  return (
                    <li key={c.categorie} className="flex items-center gap-3 text-sm">
                      <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${st.barre}`} />
                      <span className="flex-1 text-encre-600">{t(`categorie.${c.categorie}`)}</span>
                      <span className="text-xs text-encre-400">{Math.round((c.total / Math.max(1, totalMois)) * 100)}%</span>
                      <span className="montant w-28 text-end font-semibold">{fcfa(c.total)}</span>
                    </li>
                  );
                })}
              </ul>
            </>
          )}
        </section>
      </div>

      <section className="carte overflow-hidden p-0">
        <div className="px-5 pt-5"><TitreSection titre={t("dep.dernieres")} icone={Receipt} /></div>
        {depenses.length === 0 ? (
          <Vide compact icone={Wallet} texte={t("dep.aucune")} />
        ) : (
          <div className="overflow-x-auto">
            <table className="tableau">
              <thead><tr><th className="ps-5">{t("commun.date")}</th><th>{t("dep.colLibelle")}</th><th>{t("commun.categorie")}</th><th className="text-end">{t("commun.montantFcfa")}</th><th className="pe-5"><span className="sr-only">{t("commun.supprimer")}</span></th></tr></thead>
              <tbody>
                {depenses.map((d) => (
                  <tr key={d.id}>
                    <td className="whitespace-nowrap ps-5 font-chiffres tabular-nums text-encre-500">{dateCourte(d.date_depense)}</td>
                    <td className="font-medium text-encre-900">{d.libelle}</td>
                    <td><BadgeCategorie categorie={d.categorie} libelle={t(`categorie.${d.categorie}`)} /></td>
                    <td className="montant text-end font-semibold">{fcfa(d.montant)}</td>
                    <td className="pe-5 text-end">
                      <form action={supprimerDepense}>
                        <input type="hidden" name="id" value={d.id} />
                        <button className="btn-icone hover:bg-red-50 hover:text-red-600" title={t("commun.supprimer")} aria-label={t("commun.supprimer")}><Trash2 size={16} aria-hidden /></button>
                      </form>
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
