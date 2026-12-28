import type { Metadata } from "next";
import { Logo } from "@/components/Logo";
import { SelecteurLangue } from "@/components/Langue";
import { BoutonInstaller } from "@/components/BoutonInstaller";
import { obtenirT } from "@/lib/i18n/serveur";

export const metadata: Metadata = { title: "Installer l'application" };

/** Page à envoyer aux commerçants (WhatsApp, SMS…) : un grand bouton pour installer l'application. */
export default async function PageInstaller() {
  const t = await obtenirT();
  return (
    <main className="relative flex min-h-dvh flex-col items-center justify-center bg-marque-950 px-5 pb-10 pt-20 text-center text-white">
      <div className="absolute end-4 top-4"><SelecteurLangue className="[&_select]:border-white/15 [&_select]:bg-white/10 [&_select]:text-white [&_svg]:text-white/60 [&_option]:text-encre-900" /></div>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/pwa-icon/192" alt="" width={96} height={96} className="h-24 w-24 rounded-[22px] shadow-2xl" />
      <h1 className="mt-6 font-display text-3xl font-semibold text-white">ComptaBoutique</h1>
      <p className="mt-2 max-w-sm text-marque-100/80">{t("pwa.pageTexte")}</p>
      <BoutonInstaller signalerInstallee className="mt-8 flex flex-col items-center [&_.btn]:bg-or-400 [&_.btn]:text-marque-950" />
      <section id="code-qr" aria-labelledby="titre-qr" className="mt-10 flex max-w-sm flex-col items-center gap-3">
        <h2 id="titre-qr" className="font-display text-xl font-semibold text-white">{t("pwa.qrTitre")}</h2>
        <p className="text-sm text-marque-100/80">{t("pwa.qrTexte")}</p>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/code-qr/code.png" alt="comptaboutique.vercel.app" width={208} height={208} className="h-52 w-52 rounded-2xl bg-white" />
        <a href="/code-qr/affiche.png" download="affiche-comptaboutique.png" className="text-sm font-semibold text-or-400 hover:underline">{t("pwa.qrAffiche")}</a>
      </section>
      <div className="mt-10"><Logo clair /></div>
    </main>
  );
}
