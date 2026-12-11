import type { Metadata, Viewport } from "next";
import { LangueProvider } from "@/components/Langue";
import { dictionnaire, lireLangue } from "@/lib/i18n/serveur";
import { LANGUES_RTL } from "@/lib/i18n";
import "./globals.css";

const DESCRIPTION =
  "Application gratuite 30 jours pour gérer votre boutique depuis votre téléphone : stock, caisse, dépenses, dettes et bénéfices en FCFA. Wave, Orange Money, espèces. En français, wolof, pulaar, bambara et plus.";

export const metadata: Metadata = {
  metadataBase: new URL("https://comptaboutique.vercel.app"),
  title: { default: "ComptaBoutique – Gestion de boutique simple sur téléphone (FCFA)", template: "%s · ComptaBoutique" },
  description: DESCRIPTION,
  keywords: ["gestion de boutique", "logiciel boutique Sénégal", "gestion de stock", "caisse", "comptabilité boutique", "FCFA", "Wave", "Orange Money", "boutiquier", "dettes clients"],
  openGraph: { title: "ComptaBoutique", description: DESCRIPTION, url: "/", siteName: "ComptaBoutique", locale: "fr_SN", type: "website" },
  // Code de vérification Google Search Console (variable Vercel GOOGLE_SITE_VERIFICATION).
  verification: process.env.GOOGLE_SITE_VERIFICATION ? { google: process.env.GOOGLE_SITE_VERIFICATION } : undefined,
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#17804a" };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const langue = await lireLangue();
  return (
    <html lang={langue} dir={LANGUES_RTL.includes(langue) ? "rtl" : "ltr"}>
      <body className="min-h-screen bg-gray-50 text-gray-900 antialiased">
        <LangueProvider langue={langue} dico={dictionnaire(langue)}>{children}</LangueProvider>
      </body>
    </html>
  );
}
