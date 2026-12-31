import type { Metadata, Viewport } from "next";
import { BonneAnnee } from "@/components/BonneAnnee";
import { LangueProvider } from "@/components/Langue";
import { dictionnaire, lireLangue } from "@/lib/i18n/serveur";
import { LANGUES_RTL } from "@/lib/i18n";
import "@fontsource-variable/plus-jakarta-sans";
import "@fontsource-variable/bricolage-grotesque";
import "@fontsource-variable/space-grotesk";
import "@fontsource-variable/source-serif-4";
import "@fontsource-variable/jetbrains-mono";
import "@fontsource-variable/noto-sans-arabic";
import "./globals.css";

const DESCRIPTION =
  "Application gratuite 30 jours pour gérer votre boutique depuis votre téléphone : stock, caisse, dépenses, dettes et bénéfices en FCFA. Wave, Orange Money, espèces. En français, wolof, pulaar, bambara et plus.";

export const metadata: Metadata = {
  metadataBase: new URL("https://comptaboutique.vercel.app"),
  title: { default: "ComptaBoutique : la gestion de boutique simple sur téléphone (FCFA)", template: "%s · ComptaBoutique" },
  description: DESCRIPTION,
  keywords: ["gestion de boutique", "logiciel boutique Sénégal", "gestion de stock", "caisse", "comptabilité boutique", "FCFA", "Wave", "Orange Money", "boutiquier", "dettes clients"],
  openGraph: { title: "ComptaBoutique", description: DESCRIPTION, url: "/", siteName: "ComptaBoutique", locale: "fr_SN", type: "website" },
  // Code de vérification Google Search Console (variable Vercel GOOGLE_SITE_VERIFICATION).
  appleWebApp: { capable: true, title: "ComptaBoutique", statusBarStyle: "default" },
  icons: { icon: "/icone.svg", apple: "/pwa-icon/180" },
  verification: process.env.GOOGLE_SITE_VERIFICATION ? { google: process.env.GOOGLE_SITE_VERIFICATION } : undefined,
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#17804a" };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const langue = await lireLangue();
  return (
    <html lang={langue} dir={LANGUES_RTL.includes(langue) ? "rtl" : "ltr"}>
      <body className="min-h-screen">
        {/* Application installable : service worker et invitation d'installation gardée pour le bouton « Installer l'application ». */}
        <script dangerouslySetInnerHTML={{ __html: "if('serviceWorker' in navigator)addEventListener('load',function(){navigator.serviceWorker.register('/sw.js').catch(function(){})});addEventListener('beforeinstallprompt',function(e){e.preventDefault();window.__installation=e;dispatchEvent(new Event('installation-possible'))});addEventListener('appinstalled',function(){window.__installation=null;dispatchEvent(new Event('installation-possible'))});" }} />
        <LangueProvider langue={langue} dico={dictionnaire(langue)}><BonneAnnee />{children}</LangueProvider>
      </body>
    </html>
  );
}
