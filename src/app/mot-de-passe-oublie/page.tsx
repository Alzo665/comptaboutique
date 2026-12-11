"use client";

import Link from "next/link";
import { useActionState } from "react";
import { reinitialiserMotDePasse } from "../actions/compte";
import { BoutonEnvoi, Formulaire, Message } from "@/components/ui";

export default function MotDePasseOublie() {
  const [etat, action] = useActionState(reinitialiserMotDePasse, undefined);
  return (
    <main className="mx-auto flex min-h-screen max-w-sm flex-col justify-center px-6 py-10">
      <h1 className="mb-1 text-2xl font-bold">Mot de passe oublié</h1>
      <p className="mb-6 text-gray-600">
        Entrez votre téléphone et votre <strong>code de secours</strong> (le code noté sur papier,
        du type <span className="font-mono">K7QM-3XPA</span>), puis choisissez un nouveau mot de passe.
      </p>
      <Formulaire action={action} className="space-y-4">
        <div>
          <label className="etiquette" htmlFor="telephone">Téléphone</label>
          <input id="telephone" name="telephone" type="tel" required className="champ" placeholder="77 123 45 67" />
        </div>
        <div>
          <label className="etiquette" htmlFor="code">Code de secours</label>
          <input id="code" name="code" required autoCapitalize="characters" autoComplete="off"
            className="champ font-mono uppercase tracking-widest" placeholder="XXXX-XXXX" />
        </div>
        <div>
          <label className="etiquette" htmlFor="motDePasse">Nouveau mot de passe</label>
          <input id="motDePasse" name="motDePasse" type="password" required minLength={6} className="champ" />
        </div>
        <div>
          <label className="etiquette" htmlFor="confirmation">Confirmer le mot de passe</label>
          <input id="confirmation" name="confirmation" type="password" required className="champ" />
        </div>
        <Message etat={etat} />
        <BoutonEnvoi className="btn w-full">Changer mon mot de passe</BoutonEnvoi>
      </Formulaire>
      <div className="mt-6 rounded-lg bg-gray-50 p-3 text-sm text-gray-600">
        Pas de code de secours ? Contactez la personne qui vous a présenté ComptaBoutique :
        elle pourra vous aider à récupérer votre compte.
      </div>
      <Link href="/connexion" className="mt-4 text-center text-sm font-medium text-marque-600">
        Retour à la connexion
      </Link>
    </main>
  );
}
