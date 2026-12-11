"use client";

import Link from "next/link";
import { useActionState } from "react";
import { reinitialiserMotDePasse } from "../actions/compte";
import { BoutonEnvoi, Formulaire, Message } from "@/components/ui";
import { SelecteurLangue, useT } from "@/components/Langue";

export default function MotDePasseOublie() {
  const [etat, action] = useActionState(reinitialiserMotDePasse, undefined);
  const t = useT();
  return (
    <main className="mx-auto flex min-h-screen max-w-sm flex-col justify-center px-6 py-10">
      <SelecteurLangue className="mb-8 self-end" />
      <h1 className="mb-1 text-2xl font-bold">{t("oubli.titre")}</h1>
      <p className="mb-6 text-gray-600">{t("oubli.explication")}</p>
      <Formulaire action={action} className="space-y-4">
        <div>
          <label className="etiquette" htmlFor="telephone">{t("commun.telephone")}</label>
          <input id="telephone" name="telephone" type="tel" required className="champ" placeholder="77 123 45 67" />
        </div>
        <div>
          <label className="etiquette" htmlFor="code">{t("oubli.code")}</label>
          <input id="code" name="code" required autoCapitalize="characters" autoComplete="off"
            className="champ font-mono uppercase tracking-widest" placeholder="XXXX-XXXX" />
        </div>
        <div>
          <label className="etiquette" htmlFor="motDePasse">{t("oubli.nouveau")}</label>
          <input id="motDePasse" name="motDePasse" type="password" required minLength={6} className="champ" />
        </div>
        <div>
          <label className="etiquette" htmlFor="confirmation">{t("oubli.confirmer")}</label>
          <input id="confirmation" name="confirmation" type="password" required className="champ" />
        </div>
        <Message etat={etat} />
        <BoutonEnvoi className="btn w-full">{t("oubli.bouton")}</BoutonEnvoi>
      </Formulaire>
      <div className="mt-6 rounded-lg bg-gray-50 p-3 text-sm text-gray-600">
        {t("oubli.pasDeCode")}
      </div>
      <Link href="/connexion" className="mt-4 text-center text-sm font-medium text-marque-600">
        {t("oubli.retour")}
      </Link>
    </main>
  );
}
