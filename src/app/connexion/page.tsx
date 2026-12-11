"use client";

import Link from "next/link";
import { useActionState } from "react";
import { connecter } from "../actions/auth";
import { BoutonEnvoi, Formulaire, Message } from "@/components/ui";

export default function Connexion() {
  const [etat, action] = useActionState(connecter, undefined);
  return (
    <main className="mx-auto flex min-h-screen max-w-sm flex-col justify-center px-6">
      <h1 className="mb-1 text-2xl font-bold">Connexion</h1>
      <p className="mb-6 text-gray-600">Accédez à votre boutique.</p>
      <Formulaire action={action} className="space-y-4">
        <div>
          <label className="etiquette" htmlFor="telephone">Téléphone</label>
          <input id="telephone" name="telephone" type="tel" required className="champ" placeholder="77 123 45 67" />
        </div>
        <div>
          <label className="etiquette" htmlFor="motDePasse">Mot de passe</label>
          <input id="motDePasse" name="motDePasse" type="password" required className="champ" />
        </div>
        <Message etat={etat} />
        <BoutonEnvoi className="btn w-full">Se connecter</BoutonEnvoi>
      </Formulaire>
      <Link href="/mot-de-passe-oublie" className="mt-4 text-center text-sm font-medium text-marque-600">
        Mot de passe oublié ?
      </Link>
      <p className="mt-6 text-sm text-gray-600">
        Pas encore de compte ? <Link href="/inscription" className="font-medium text-marque-600">Créer ma boutique</Link>
      </p>
    </main>
  );
}
