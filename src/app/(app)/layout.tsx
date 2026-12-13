import Link from "next/link";
import { exigerSession } from "@/lib/session";
import { deconnecter } from "../actions/auth";
import { Navigation } from "@/components/Navigation";
import { SelecteurLangue } from "@/components/Langue";
import { obtenirT } from "@/lib/i18n/serveur";
import { etatAbonnement, PRIX_MENSUEL } from "@/lib/abonnement";
import { fcfa } from "@/lib/format";
import { DeviseProvider } from "@/components/Devise";
import { obtenirDevise } from "@/lib/devise";

export default async function LayoutApp({ children }: { children: React.ReactNode }) {
  const s = await exigerSession();
  const t = await obtenirT();
  const abo = await etatAbonnement(s);
  return (
    <div className="pb-20 sm:pb-0">
      <header className="sticky top-0 z-10 border-b border-gray-200 bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-3">
          <div className="min-w-0">
            <p className="truncate font-bold text-marque-700">{s.boutique}</p>
            <p className="truncate text-xs text-gray-500">{s.nom}</p>
          </div>
          <Navigation />
          <div className="flex shrink-0 items-center gap-3">
            {abo.admin && <Link href="/admin" className="text-sm font-semibold text-marque-700">Admin</Link>}
            <Link href="/compte" className="text-sm text-gray-500 hover:text-gray-800">{t("nav.monCompte")}</Link>
            <form action={deconnecter}>
              <button className="text-sm text-gray-500 hover:text-gray-800">{t("nav.deconnexion")}</button>
            </form>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-4 py-6">
        <div className="pas-imprimer mb-4 flex justify-end"><SelecteurLangue /></div>
        {!abo.actif && (
          <Link href="/abonnement" className="pas-imprimer mb-4 block rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-800">
            {t("abo.bandeauExpire", { prix: fcfa(PRIX_MENSUEL) })} <span className="font-semibold underline">{t("abo.payer")}</span>
          </Link>
        )}
        {abo.actif && !abo.admin && abo.joursRestants <= 5 && (
          <Link href="/abonnement" className="pas-imprimer mb-4 block rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900">
            {t("abo.bandeauBientot", { n: abo.joursRestants })} <span className="font-semibold underline">{t("abo.payer")}</span>
          </Link>
        )}
        <DeviseProvider devise={await obtenirDevise()}>{children}</DeviseProvider>
      </main>
    </div>
  );
}
