import Link from "next/link";
import { CalendarDays, ChevronLeft, ChevronRight, FileSpreadsheet, FileText, Package, Receipt, Users, Wallet } from "lucide-react";
import { exigerGerant } from "@/lib/session";
import { obtenirArgent } from "@/lib/devise";
import { dateCourte } from "@/lib/format";
import { lireLangue, obtenirT } from "@/lib/i18n/serveur";
import { decalerMois, lireMois, moisActuel, nomMois, rapportMois } from "@/lib/rapport";
import { texteQte } from "@/lib/unites";
import { EnTetePage, Stat, TitreSection, Vide } from "@/components/Page";
import { BadgePaiement } from "@/components/Paiement";

export const dynamic = "force-dynamic";

export default async function PageRapports({ searchParams }: { searchParams: Promise<{ mois?: string }> }) {
  const s = await exigerGerant();
  const mois = lireMois((await searchParams).mois);
  const [t, fcfa, langue, r] = await Promise.all([obtenirT(), obtenirArgent(), lireLangue(), rapportMois(s.boutiqueId, mois)]);
  const vide = r.nb === 0 && r.depenses.length === 0;
  return (
    <div className="space-y-6">
      <EnTetePage titre={t("rapport.titre")} sousTitre={t("rapport.sousTitre")} action={vide ? undefined : (
        <>
          <a href={`/api/rapports/pdf?mois=${mois}`} download className="btn"><FileText size={17} aria-hidden />PDF</a>
          <a href={`/api/rapports/xlsx?mois=${mois}`} download className="btn-sec"><FileSpreadsheet size={17} aria-hidden />Excel</a>
        </>
      )} />

      <nav className="flex items-center justify-between gap-3 rounded-2xl border border-encre-200/80 bg-white p-2" aria-label={t("rapport.mois")}>
        <Link href={`/rapports?mois=${decalerMois(mois, -1)}`} className="btn-icone" aria-label={t("rapport.moisPrecedent")}><ChevronLeft size={20} className="rtl:rotate-180" aria-hidden /></Link>
        <p className="font-display text-lg font-semibold first-letter:uppercase">{nomMois(mois, langue)}</p>
        {mois < moisActuel()
          ? <Link href={`/rapports?mois=${decalerMois(mois, 1)}`} className="btn-icone" aria-label={t("rapport.moisSuivant")}><ChevronRight size={20} className="rtl:rotate-180" aria-hidden /></Link>
          : <span className="w-10" />}
      </nav>

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <Stat libelle={t("tdb.ventes")} valeur={fcfa(r.ca)} detail={t("tdb.nbVentes", { n: r.nb })} />
        <Stat libelle={t("tdb.margeBrute")} valeur={fcfa(r.marge)} detail="" />
        <Stat libelle={t("tdb.depenses")} valeur={fcfa(r.depensesTotal)} detail="" />
        <Stat libelle={t("tdb.beneficeNet")} valeur={fcfa(r.net)} ton={r.net >= 0 ? "pos" : "neg"} detail="" />
      </div>

      {vide ? <div className="carte"><Vide icone={Receipt} texte={t("rapport.vide")} /></div> : (
        <>
          <div className="grid items-start gap-4 lg:grid-cols-2">
            <Liste titre={t("commun.paiement")} icone={Wallet} vide={t("rapport.vide")}
              lignes={r.modes.map((m) => ({ cle: m.mode, nom: <BadgePaiement mode={m.mode} libelle={t(`paiement.${m.mode}`)} />, detail: t("tdb.nbVentes", { n: m.nb }), valeur: fcfa(m.ca) }))} />
            <Liste titre={t("rapport.parVendeur")} icone={Users} vide={t("rapport.vide")}
              lignes={r.vendeurs.map((v, i) => ({ cle: `${v.nom}${i}`, nom: v.nom, detail: t("tdb.nbVentes", { n: v.nb }), valeur: fcfa(v.ca) }))} />
            <Liste titre={t("rapport.produits")} icone={Package} vide={t("rapport.vide")}
              lignes={r.produits.slice(0, 10).map((p) => ({ cle: p.nom, nom: p.nom, detail: `× ${texteQte(p.qte)}`, valeur: fcfa(p.ca) }))} />
            <Liste titre={t("tdb.depenses")} icone={Receipt} vide={t("dep.aucune")}
              lignes={r.categories.map((c) => ({ cle: c.categorie, nom: t(`categorie.${c.categorie}`), detail: "", valeur: fcfa(c.total) }))} />
          </div>
          <section className="carte overflow-hidden p-0">
            <div className="px-5 pt-5"><TitreSection titre={t("rapport.parJour")} icone={CalendarDays} /></div>
            <div className="overflow-x-auto">
              <table className="tableau">
                <thead><tr><th className="ps-5">{t("commun.date")}</th><th className="text-end">{t("tdb.ventes")}</th><th className="text-end">{t("tdb.margeBrute")}</th><th className="text-end">{t("tdb.depenses")}</th><th className="pe-5 text-end">{t("tdb.beneficeNet")}</th></tr></thead>
                <tbody>
                  {r.parJour.map((j) => (
                    <tr key={j.jour}>
                      <td className="whitespace-nowrap ps-5 font-chiffres tabular-nums text-encre-500">{dateCourte(`${j.jour}T12:00:00Z`)}</td>
                      <td className="montant text-end font-semibold">{fcfa(j.ca)}</td>
                      <td className="montant text-end">{fcfa(j.marge)}</td>
                      <td className="montant text-end">{fcfa(j.depenses)}</td>
                      <td className={`montant pe-5 text-end font-semibold ${j.marge - j.depenses < 0 ? "text-red-600" : "text-marque-700"}`}>{fcfa(j.marge - j.depenses)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </div>
  );
}

function Liste({ titre, icone, lignes, vide }: { titre: string; icone: typeof Wallet; vide: string; lignes: { cle: string; nom: React.ReactNode; detail: string; valeur: string }[] }) {
  return (
    <section className="carte">
      <TitreSection titre={titre} icone={icone} />
      {lignes.length === 0 ? <p className="text-sm text-encre-500">{vide}</p> : (
        <ul className="divide-y divide-encre-100">
          {lignes.map((l) => (
            <li key={l.cle} className="flex items-center gap-3 py-2.5 text-sm">
              <span className="min-w-0 flex-1 truncate font-medium text-encre-800">{l.nom}</span>
              <span className="shrink-0 text-xs text-encre-400">{l.detail}</span>
              <span className="montant shrink-0 font-semibold">{l.valeur}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
