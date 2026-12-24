import { CalendarClock, CircleAlert, CircleCheck, MessageCircle, Smartphone } from "lucide-react";
import { BoutonCopier } from "./BoutonCopier";
import { FormPaiement } from "./FormPaiement";
import { DUREES_MOIS, etatAbonnement, MOYENS, numeroPaiement, numeroWhatsapp, PRIX_MENSUEL } from "@/lib/abonnement";
import { sql } from "@/lib/db";
import { dateCourte, fcfa } from "@/lib/format";
import { obtenirT } from "@/lib/i18n/serveur";
import { exigerSession } from "@/lib/session";
import { EnTetePage } from "@/components/Page";

export const dynamic = "force-dynamic";

export default async function Abonnement() {
  const s = await exigerSession();
  const t = await obtenirT();
  const [etat, [u], demandes] = await Promise.all([
    etatAbonnement(s),
    sql`SELECT telephone FROM utilisateurs WHERE id = ${s.utilisateurId}`,
    sql`SELECT id, mois, montant, moyen, reference, statut, motif_rejet, created_at FROM demandes_paiement
        WHERE boutique_id = ${s.boutiqueId} ORDER BY created_at DESC LIMIT 10`,
  ]);
  const prix = fcfa(PRIX_MENSUEL);
  const numero = numeroPaiement();
  const wa = numeroWhatsapp();
  const message = t("abo.messageWhatsapp", { boutique: s.boutique, tel: u?.telephone ?? "" });
  const etapes = [t("abo.etape1", { prix }), t("abo.etape2"), t("abo.etape3")];

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <EnTetePage titre={t("abo.titre")} className="mb-2" />

      {/* État de l'abonnement */}
      <section className={`relative overflow-hidden rounded-2xl p-6 sm:p-8 ${etat.actif ? "bg-marque-950 text-white shadow-levee" : "border border-red-200 bg-red-50"}`}>
        {etat.actif && <div className="fond-grille pointer-events-none absolute inset-0 opacity-50 [mask-image:linear-gradient(to_left,black,transparent_70%)]" />}
        <div className="relative flex flex-wrap items-end justify-between gap-6">
          <div>
            <p className={`inline-flex items-center gap-2 text-sm font-semibold ${etat.actif ? "text-marque-200" : "text-red-700"}`}>
              {etat.actif ? <CircleCheck size={17} aria-hidden /> : <CircleAlert size={17} aria-hidden />}
              {etat.actif ? t("abo.actifJusquau", { date: dateCourte(etat.fin) }) : t("abo.expireDepuis", { date: dateCourte(etat.fin) })}
            </p>
            {etat.actif && (
              <p className="mt-4 flex items-baseline gap-3">
                <span className="montant text-5xl font-semibold leading-none">{etat.joursRestants}</span>
                <span className="text-sm text-marque-100/70">{t("abo.joursRestants", { n: etat.joursRestants })}</span>
              </p>
            )}
          </div>
          <p className={`rounded-xl px-4 py-3 text-sm font-semibold ${etat.actif ? "bg-white/10 text-white" : "bg-white text-encre-800"}`}>{t("abo.prix", { prix })}</p>
        </div>
      </section>

      {/* Comment payer */}
      <section className="carte p-6 sm:p-8">
        <h2 className="flex items-center gap-2.5 font-display text-xl font-semibold tracking-titre">
          <CalendarClock size={20} className="text-marque-700" aria-hidden />{t("abo.commentPayer")}
        </h2>
        <ol className="mt-6 space-y-6">
          {etapes.map((texte, i) => (
            <li key={i} className="relative flex gap-4">
              {i < etapes.length - 1 && <span className="absolute start-4 top-10 h-[calc(100%-1rem)] w-px bg-encre-200" aria-hidden />}
              <span className="montant relative flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-marque-600 text-sm font-semibold text-white">{i + 1}</span>
              <div className="min-w-0 flex-1 pt-1">
                <p className="text-[0.9375rem] leading-relaxed text-encre-700">{texte}</p>
                {i === 0 && (numero ? (
                  <div className="mt-4 space-y-3">
                    <div className="flex flex-wrap items-center gap-3">
                      <span className="inline-flex items-center gap-2.5 rounded-xl bg-encre-50 px-4 py-3 font-mono text-xl font-bold tracking-wider text-encre-950 ring-1 ring-inset ring-encre-200">
                        <Smartphone size={18} className="text-encre-400" aria-hidden />{numero}
                      </span>
                      <BoutonCopier texte={numero} />
                    </div>
                    <p className="text-xs leading-relaxed text-encre-500">{t("abo.moyens")}</p>
                  </div>
                ) : (
                  <p className="bandeau-danger mt-3"><CircleAlert size={18} className="mt-px shrink-0" aria-hidden />{t("abo.numeroManquant")}</p>
                ))}
              </div>
            </li>
          ))}
        </ol>
        {numero && (
          <div className="mt-8 border-t border-encre-100 pt-6">
            <h3 className="font-display text-lg font-semibold tracking-titre">{t("abo.declarer")}</h3>
            <FormPaiement durees={DUREES_MOIS.map((m) => ({ mois: m, montant: fcfa(m * PRIX_MENSUEL) }))} moyens={Object.entries(MOYENS)} />
          </div>
        )}
        {wa && (
          <a href={`https://wa.me/${wa}?text=${encodeURIComponent(message)}`} target="_blank" rel="noopener noreferrer"
            className="btn mt-4 w-full bg-[#1DA851] py-3.5 text-base hover:bg-[#178f45]">
            <MessageCircle size={19} aria-hidden />{t("abo.whatsapp")}
          </a>
        )}
      </section>

      {demandes.length > 0 && (
        <section className="carte p-6 sm:p-8">
          <h2 className="font-display text-xl font-semibold tracking-titre">{t("abo.mesPaiements")}</h2>
          <ul className="mt-4 divide-y divide-encre-100">
            {demandes.map((d) => (
              <li key={d.id} className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm">
                <div className="min-w-0">
                  <p className="font-semibold text-encre-900">{fcfa(d.montant)} · {MOYENS[d.moyen as keyof typeof MOYENS]}</p>
                  <p className="break-all text-xs text-encre-500">{dateCourte(d.created_at)} · <span className="font-mono">{d.reference}</span></p>
                  {d.motif_rejet && <p className="mt-1 text-xs text-red-700">{d.motif_rejet}</p>}
                </div>
                <span className={d.statut === "confirmee" ? "badge-ok" : d.statut === "rejetee" ? "badge-danger" : "badge-alerte"}>{t(`abo.statut.${d.statut}`)}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
