import { BoutonCopier } from "./BoutonCopier";
import { etatAbonnement, numeroPaiement, numeroWhatsapp, PRIX_MENSUEL } from "@/lib/abonnement";
import { sql } from "@/lib/db";
import { dateCourte, fcfa } from "@/lib/format";
import { obtenirT } from "@/lib/i18n/serveur";
import { exigerSession } from "@/lib/session";

export const dynamic = "force-dynamic";

export default async function Abonnement() {
  const s = await exigerSession();
  const t = await obtenirT();
  const [etat, [u]] = await Promise.all([
    etatAbonnement(s),
    sql`SELECT telephone FROM utilisateurs WHERE id = ${s.utilisateurId}`,
  ]);
  const prix = fcfa(PRIX_MENSUEL);
  const numero = numeroPaiement();
  const wa = numeroWhatsapp();
  const message = t("abo.messageWhatsapp", { boutique: s.boutique, tel: u?.telephone ?? "" });

  return (
    <div className="mx-auto max-w-lg space-y-6">
      <h1 className="text-2xl font-bold">{t("abo.titre")}</h1>

      <section className={`carte ${etat.actif ? "" : "border-red-300 bg-red-50"}`}>
        <p className={`text-lg font-semibold ${etat.actif ? "text-marque-700" : "text-red-700"}`}>
          {etat.actif
            ? t("abo.actifJusquau", { date: dateCourte(etat.fin) })
            : t("abo.expireDepuis", { date: dateCourte(etat.fin) })}
        </p>
        {etat.actif && <p className="text-sm text-gray-600">{t("abo.joursRestants", { n: etat.joursRestants })}</p>}
        <p className="mt-2 text-sm text-gray-700">{t("abo.prix", { prix })}</p>
      </section>

      <section className="carte space-y-4">
        <h2 className="text-lg font-semibold">{t("abo.commentPayer")}</h2>
        <ol className="space-y-4 text-sm text-gray-700">
          <li>
            <p><b>1.</b> {t("abo.etape1", { prix })}</p>
            {numero ? (
              <div className="mt-2 flex flex-wrap items-center gap-3">
                <span className="rounded-lg bg-gray-100 px-3 py-2 font-mono text-xl font-bold tracking-wider">{numero}</span>
                <BoutonCopier texte={numero} />
              </div>
            ) : (
              <p className="mt-2 text-red-600">{t("abo.numeroManquant")}</p>
            )}
            <p className="mt-2 text-xs text-gray-500">{t("abo.moyens")}</p>
          </li>
          <li><p><b>2.</b> {t("abo.etape2")}</p></li>
          <li><p><b>3.</b> {t("abo.etape3")}</p></li>
        </ol>
        {wa && (
          <a href={`https://wa.me/${wa}?text=${encodeURIComponent(message)}`} target="_blank" rel="noopener noreferrer"
            className="btn w-full bg-[#25D366] py-3 text-lg hover:bg-[#1ebe5a]">
            💬 {t("abo.whatsapp")}
          </a>
        )}
      </section>
    </div>
  );
}
