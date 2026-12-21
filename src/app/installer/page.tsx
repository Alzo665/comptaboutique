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
    <main className="relative flex min-h-dvh flex-col items-center justify-center bg-marque-950 px-5 py-10 text-center text-white">
      <div className="absolute end-4 top-4"><SelecteurLangue className="[&_select]:border-white/15 [&_select]:bg-white/10 [&_select]:text-white [&_svg]:text-white/60 [&_option]:text-encre-900" /></div>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/pwa-icon/192" alt="" width={96} height={96} className="h-24 w-24 rounded-[22px] shadow-2xl" />
      <h1 className="mt-6 font-display text-3xl font-semibold text-white">ComptaBoutique</h1>
      <p className="mt-2 max-w-sm text-marque-100/80">{t("pwa.pageTexte")}</p>
      <BoutonInstaller signalerInstallee className="mt-8 flex flex-col items-center [&_.btn]:bg-or-400 [&_.btn]:text-marque-950" />
      <div className="mt-10"><Logo clair /></div>
    </main>
  );
}
