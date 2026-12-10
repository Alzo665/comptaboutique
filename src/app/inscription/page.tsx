"use client";

import Link from "next/link";
import { useActionState } from "react";
import { inscrire } from "../actions/auth";
import { BoutonEnvoi, Formulaire, Message } from "@/components/ui";

export default function Inscription() {
  const [etat, action] = useActionState(inscrire, undefined);
  return (
    <main className="mx-auto flex min-h-screen max-w-sm flex-col justify-center px-6 py-10">
      <h1 className="mb-1 text-2xl font-bold">Créer ma boutique</h1>
      <p className="mb-6 text-gray-600">Gratuit, en moins d’une minute.</p>
      <Formulaire action={action} className="space-y-4">
        <div>
          <label className="etiquette" htmlFor="boutique">Nom de la boutique</label>
          <input id="boutique" name="boutique" required className="champ" placeholder="Boutique Awa" />
        </div>
        <div>
          <label className="etiquette" htmlFor="ville">Ville</label>
          <input id="ville" name="ville" className="champ" placeholder="Dakar" />
        </div>
        <div>
          <label className="etiquette" htmlFor="nom">Votre nom</label>
          <input id="nom" name="nom" required className="champ" />
        </div>
        <div>
          <label className="etiquette" htmlFor="telephone">Téléphone</label>
          <input id="telephone" name="telephone" type="tel" required className="champ" />
        </div>
        <div>
          <label className="etiquette" htmlFor="motDePasse">Mot de passe (6 caractères minimum)</label>
          <input id="motDePasse" name="motDePasse" type="password" minLength={6} required className="champ" />
        </div>
        <Message etat={etat} />
        <BoutonEnvoi className="btn w-full">Créer ma boutique</BoutonEnvoi>
      </Formulaire>
      <p className="mt-6 text-sm text-gray-600">
        Déjà inscrit ? <Link href="/connexion" className="font-medium text-marque-600">Se connecter</Link>
      </p>
    </main>
  );
}
