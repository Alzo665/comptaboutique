import { ShieldCheck, UserRound, Users } from "lucide-react";
import { sql } from "@/lib/db";
import { exigerGerant } from "@/lib/session";
import { obtenirArgent } from "@/lib/devise";
import { dateHeure } from "@/lib/format";
import { obtenirT } from "@/lib/i18n/serveur";
import { EnTetePage, PastilleIcone, TitreSection, Vide } from "@/components/Page";
import { basculerVendeur } from "../../actions/vendeurs";
import { FormVendeur, NouveauMotDePasse } from "./FormVendeur";

export const dynamic = "force-dynamic";

export default async function PageVendeurs() {
  const s = await exigerGerant();
  const [t, fcfa] = await Promise.all([obtenirT(), obtenirArgent()]);
  const vendeurs = await sql`
    SELECT u.id, u.nom, u.telephone, u.actif,
           COALESCE(SUM(v.total) FILTER (WHERE v.created_at >= date_trunc('day', now())), 0)::int AS jour,
           COALESCE(SUM(v.total), 0)::int AS mois, COUNT(v.id)::int AS nb, MAX(v.created_at) AS derniere
    FROM utilisateurs u LEFT JOIN ventes v ON v.utilisateur_id = u.id AND v.created_at >= date_trunc('month', now())
    WHERE u.boutique_id = ${s.boutiqueId} AND u.role = 'vendeur'
    GROUP BY u.id ORDER BY u.actif DESC, u.nom`;

  return (
    <div className="space-y-6">
      <EnTetePage titre={t("vendeurs.titre")} sousTitre={t("vendeurs.sousTitre")} />
      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_380px] lg:gap-6">
        <div className="space-y-4">
          {vendeurs.length === 0 && <div className="carte"><Vide icone={Users} texte={t("vendeurs.aucun")} /></div>}
          {vendeurs.map((v) => (
            <section key={v.id} className="carte space-y-4" data-vendeur={v.id}>
              <div className="flex items-start gap-3">
                <PastilleIcone icone={UserRound} teinte={v.actif ? "marque" : "encre"} />
                <div className="min-w-0 flex-1">
                  <p className="font-semibold text-encre-900">{v.nom} {!v.actif && <span className="badge-danger ms-1">{t("vendeurs.bloque")}</span>}</p>
                  <p className="font-chiffres text-sm tabular-nums text-encre-500">{v.telephone}</p>
                </div>
                <form action={basculerVendeur}>
                  <input type="hidden" name="id" value={v.id} />
                  <input type="hidden" name="actif" value={v.actif ? "0" : "1"} />
                  <button className="btn-sec px-3 py-1.5 text-sm">{t(v.actif ? "vendeurs.bloquer" : "vendeurs.debloquer")}</button>
                </form>
              </div>
              <dl className="grid grid-cols-2 gap-4 border-t border-encre-100 pt-4">
                <div><dt className="text-xs text-encre-500">{t("tdb.aujourdhui")}</dt><dd className="montant mt-1 text-lg font-semibold">{fcfa(v.jour)}</dd></div>
                <div><dt className="text-xs text-encre-500">{t("tdb.ceMois")} · {t("tdb.nbVentes", { n: v.nb })}</dt><dd className="montant mt-1 text-lg font-semibold">{fcfa(v.mois)}</dd></div>
              </dl>
              {v.derniere && <p className="text-xs text-encre-500">{t("vendeurs.derniereVente", { date: dateHeure(v.derniere) })}</p>}
              <NouveauMotDePasse id={v.id} />
            </section>
          ))}
        </div>
        <div className="space-y-4">
          <FormVendeur />
          <section className="carte">
            <TitreSection titre={t("vendeurs.droitsTitre")} icone={ShieldCheck} teinte="ciel" />
            <p className="text-sm leading-relaxed text-encre-600">{t("vendeurs.droitsOui")}</p>
            <p className="mt-2 text-sm leading-relaxed text-encre-600">{t("vendeurs.droitsNon")}</p>
          </section>
        </div>
      </div>
    </div>
  );
}
