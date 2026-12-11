import Link from "next/link";
import { redirect } from "next/navigation";
import { SelecteurLangue } from "@/components/Langue";
import { obtenirT } from "@/lib/i18n/serveur";
import { lireSession } from "@/lib/session";

export default async function Accueil() {
  if (await lireSession()) redirect("/tableau-de-bord");
  const t = await obtenirT();
  return (
    <main className="mx-auto flex min-h-screen max-w-3xl flex-col justify-center px-6 py-16">
      <div className="mb-6 flex items-center justify-between gap-3">
        <p className="text-sm font-semibold uppercase tracking-wide text-marque-600">{t("app.nom")}</p>
        <SelecteurLangue />
      </div>
      <h1 className="text-4xl font-bold leading-tight">{t("accueil.titre")}</h1>
      <p className="mt-4 text-lg text-gray-600">{t("accueil.sousTitre")}</p>
      <ul className="mt-8 grid gap-3 text-gray-700 sm:grid-cols-2">
        <li className="carte">{t("accueil.atout1")}</li>
        <li className="carte">{t("accueil.atout2")}</li>
        <li className="carte">{t("accueil.atout3")}</li>
        <li className="carte">{t("accueil.atout4")}</li>
      </ul>
      <div className="mt-10 flex flex-wrap gap-3">
        <Link href="/inscription" className="btn px-6 py-3 text-lg">{t("accueil.creer")}</Link>
        <Link href="/connexion" className="btn-sec px-6 py-3 text-lg">{t("accueil.connexion")}</Link>
      </div>
    </main>
  );
}
