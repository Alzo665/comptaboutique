import type { Metadata, Viewport } from "next";
import { LangueProvider } from "@/components/Langue";
import { lireLangue } from "@/lib/i18n/serveur";
import "./globals.css";

export const metadata: Metadata = {
  title: "ComptaBoutique",
  description: "Gestion simple de stock, ventes et dépenses pour les boutiques.",
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#17804a" };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const langue = await lireLangue();
  return (
    <html lang={langue}>
      <body className="min-h-screen bg-gray-50 text-gray-900 antialiased">
        <LangueProvider langue={langue}>{children}</LangueProvider>
      </body>
    </html>
  );
}
