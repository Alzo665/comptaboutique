"use client";

import Link from "next/link";
import { useActionState } from "react";
import { connecter } from "../actions/auth";
import { BoutonEnvoi, Formulaire, Message } from "@/components/ui";
import { SelecteurLangue, useT } from "@/components/Langue";

export default function Connexion() {
  const [etat, action] = useActionState(connecter, undefined);
  const t = useT();
  return (
    <main className="mx-auto flex min-h-screen max-w-sm flex-col justify-center px-6">
      <SelecteurLangue className="mb-8 self-end" />
      <h1 className="mb-1 text-2xl font-bold">{t("connexion.titre")}</h1>
      <p className="mb-6 text-gray-600">{t("connexion.sousTitre")}</p>
      <Formulaire action={action} className="space-y-4">
        <div>
          <label className="etiquette" htmlFor="telephone">{t("commun.telephone")}</label>
          <input id="telephone" name="telephone" type="tel" required className="champ" placeholder="77 123 45 67" />
        </div>
        <div>
          <label className="etiquette" htmlFor="motDePasse">{t("connexion.motDePasse")}</label>
          <input id="motDePasse" name="motDePasse" type="password" required className="champ" />
        </div>
        <Message etat={etat} />
        <BoutonEnvoi className="btn w-full">{t("connexion.bouton")}</BoutonEnvoi>
      </Formulaire>
      <Link href="/mot-de-passe-oublie" className="mt-4 text-center text-sm font-medium text-marque-600">
        {t("connexion.oublie")}
      </Link>
      <p className="mt-6 text-sm text-gray-600">
        {t("connexion.pasDeCompte")} <Link href="/inscription" className="font-medium text-marque-600">{t("connexion.creer")}</Link>
      </p>
    </main>
  );
}
