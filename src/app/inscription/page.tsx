"use client";

import Link from "next/link";
import { DEVISES } from "@/lib/format";
import { useActionState } from "react";
import { inscrire } from "../actions/auth";
import { BoutonEnvoi, Formulaire, Message } from "@/components/ui";
import { SelecteurLangue, useT } from "@/components/Langue";

export default function Inscription() {
  const [etat, action] = useActionState(inscrire, undefined);
  const t = useT();
  return (
    <main className="mx-auto flex min-h-screen max-w-sm flex-col justify-center px-6 py-10">
      <SelecteurLangue className="mb-8 self-end" />
      <h1 className="mb-1 text-2xl font-bold">{t("inscription.titre")}</h1>
      <p className="mb-6 text-gray-600">{t("inscription.sousTitre")}</p>
      <Formulaire action={action} className="space-y-4">
        <div>
          <label className="etiquette" htmlFor="boutique">{t("inscription.boutique")}</label>
          <input id="boutique" name="boutique" required className="champ" placeholder="Boutique Awa" />
        </div>
        <div>
          <label className="etiquette" htmlFor="ville">{t("inscription.ville")}</label>
          <input id="ville" name="ville" className="champ" placeholder="Dakar" />
        </div>
        <div>
          <label className="etiquette" htmlFor="devise">{t("devise.titre")}</label>
          <select id="devise" name="devise" className="champ" defaultValue="FCFA">
            {DEVISES.map((d) => <option key={d} value={d}>{t(`devise.${d}`)}</option>)}
          </select>
        </div>
        <div>
          <label className="etiquette" htmlFor="nom">{t("inscription.votreNom")}</label>
          <input id="nom" name="nom" required className="champ" />
        </div>
        <div>
          <label className="etiquette" htmlFor="telephone">{t("commun.telephone")}</label>
          <input id="telephone" name="telephone" type="tel" required className="champ" />
        </div>
        <div>
          <label className="etiquette" htmlFor="motDePasse">{t("inscription.motDePasse")}</label>
          <input id="motDePasse" name="motDePasse" type="password" minLength={6} required className="champ" />
        </div>
        <Message etat={etat} />
        <BoutonEnvoi className="btn w-full">{t("inscription.bouton")}</BoutonEnvoi>
      </Formulaire>
      <p className="mt-6 text-sm text-gray-600">
        {t("inscription.dejaInscrit")} <Link href="/connexion" className="font-medium text-marque-600">{t("inscription.seConnecter")}</Link>
      </p>
    </main>
  );
}
