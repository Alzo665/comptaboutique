import Link from "next/link";
import { CircleAlert, Clock, LogOut, ShieldCheck, UserRound } from "lucide-react";
import { exigerSession } from "@/lib/session";
import { deconnecter } from "../actions/auth";
import { Navigation } from "@/components/Navigation";
import { SelecteurLangue } from "@/components/Langue";
import { Logo } from "@/components/Logo";
import { obtenirT } from "@/lib/i18n/serveur";
import { etatAbonnement, paiementsEnAttente, PRIX_MENSUEL } from "@/lib/abonnement";
import { fcfa } from "@/lib/format";
import { DeviseProvider } from "@/components/Devise";
import { obtenirDevise } from "@/lib/devise";

export default async function LayoutApp({ children }: { children: React.ReactNode }) {
  const s = await exigerSession();
  const t = await obtenirT();
  const abo = await etatAbonnement(s);
  const aVerifier = abo.admin ? await paiementsEnAttente() : 0;
  const initiale = (s.nom.trim()[0] ?? "?").toUpperCase();
  return (
    <div className="pb-24 lg:pb-0">
      <header className="sticky top-0 z-20 border-b border-encre-200/70 bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
          <Link href="/tableau-de-bord" className="flex min-w-0 items-center gap-3" aria-label={t("nav.accueil")}>
            <Logo avecNom={false} />
            <span className="min-w-0 leading-tight">
              <span className="block truncate text-[0.9375rem] font-semibold text-encre-950">{s.boutique}</span>
              <span className="block truncate text-xs text-encre-500">{s.nom}</span>
            </span>
          </Link>
          <Navigation />
          <div className="flex shrink-0 items-center gap-1.5">
            <SelecteurLangue className="pas-imprimer hidden sm:inline-flex" />
            {abo.admin && (
              <Link href="/admin" className="btn-fantome relative text-marque-700 hover:text-marque-800" title="Admin">
                <ShieldCheck size={17} aria-hidden /><span className="hidden lg:inline">Admin</span>
                {aVerifier > 0 && <span className="absolute end-0 top-0 rounded-full bg-red-600 px-1.5 text-xs font-bold text-white" title="Paiements à vérifier">{aVerifier}</span>}
              </Link>
            )}
            <Link href="/compte" className="btn-icone" title={t("nav.monCompte")} aria-label={t("nav.monCompte")}>
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-marque-50 font-display text-sm font-semibold text-marque-700 ring-1 ring-marque-600/15">
                {initiale || <UserRound size={16} />}
              </span>
            </Link>
            <form action={deconnecter}>
              <button className="btn-icone" title={t("nav.deconnexion")} aria-label={t("nav.deconnexion")}>
                <LogOut size={18} className="rtl:rotate-180" aria-hidden />
              </button>
            </form>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 pb-10 pt-6 sm:px-6 sm:pt-10">
        <div className="pas-imprimer mb-5 flex justify-end sm:hidden"><SelecteurLangue /></div>
        {!abo.actif && (
          <Link href="/abonnement" className="pas-imprimer bandeau-danger mb-6 transition hover:bg-red-100/70">
            <CircleAlert size={18} className="mt-px shrink-0" aria-hidden />
            <span>{t("abo.bandeauExpire", { prix: fcfa(PRIX_MENSUEL) })} <span className="font-semibold underline underline-offset-4">{t("abo.payer")}</span></span>
          </Link>
        )}
        {abo.actif && !abo.admin && abo.joursRestants <= 5 && (
          <Link href="/abonnement" className="pas-imprimer bandeau-alerte mb-6 transition hover:bg-or-100/70">
            <Clock size={18} className="mt-px shrink-0" aria-hidden />
            <span>{t("abo.bandeauBientot", { n: abo.joursRestants })} <span className="font-semibold underline underline-offset-4">{t("abo.payer")}</span></span>
          </Link>
        )}
        <DeviseProvider devise={await obtenirDevise()}>{children}</DeviseProvider>
      </main>
    </div>
  );
}
