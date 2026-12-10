import Link from "next/link";
import { redirect } from "next/navigation";
import { lireSession } from "@/lib/session";

export default async function Accueil() {
  if (await lireSession()) redirect("/tableau-de-bord");
  return (
    <main className="mx-auto flex min-h-screen max-w-3xl flex-col justify-center px-6 py-16">
      <p className="mb-2 text-sm font-semibold uppercase tracking-wide text-marque-600">ComptaBoutique</p>
      <h1 className="text-4xl font-bold leading-tight">Gérez votre boutique simplement, depuis votre téléphone.</h1>
      <p className="mt-4 text-lg text-gray-600">
        Stock, ventes, dépenses et bénéfices au même endroit. En francs CFA, en espèces ou en Mobile Money.
      </p>
      <ul className="mt-8 grid gap-3 text-gray-700 sm:grid-cols-2">
        <li className="carte">📦 Suivi du stock avec alertes de rupture</li>
        <li className="carte">🧾 Caisse rapide et historique des ventes</li>
        <li className="carte">💸 Dépenses classées par catégorie</li>
        <li className="carte">📊 Bénéfice du jour et du mois en un coup d’œil</li>
      </ul>
      <div className="mt-10 flex flex-wrap gap-3">
        <Link href="/inscription" className="btn px-6 py-3 text-lg">Créer ma boutique gratuitement</Link>
        <Link href="/connexion" className="btn-sec px-6 py-3 text-lg">Se connecter</Link>
      </div>
    </main>
  );
}
