"use client";

import Link from "next/link";
import { useActionState } from "react";
import { ArrowRight } from "lucide-react";
import { connecter } from "../actions/auth";
import { BoutonEnvoi, Formulaire, Message } from "@/components/ui";
import { useT } from "@/components/Langue";
import { CadreAuth } from "@/components/CadreAuth";

export default function Connexion() {
  const [etat, action] = useActionState(connecter, undefined);
  const t = useT();
  return (
    <CadreAuth
      titre={t("connexion.titre")}
      sousTitre={t("connexion.sousTitre")}
      pied={<p>{t("connexion.pasDeCompte")} <Link href="/inscription" className="lien">{t("connexion.creer")}</Link></p>}
    >
      <Formulaire action={action} className="space-y-5">
        <div>
          <label className="etiquette" htmlFor="telephone">{t("commun.telephone")}</label>
          <input id="telephone" name="telephone" type="tel" inputMode="tel" autoComplete="tel" required className="champ" placeholder="77 123 45 67" />
        </div>
        <div>
          <div className="mb-1.5 flex items-baseline justify-between gap-3">
            <label className="etiquette mb-0" htmlFor="motDePasse">{t("connexion.motDePasse")}</label>
            <Link href="/mot-de-passe-oublie" className="text-[0.8125rem] font-medium text-marque-700 hover:underline">{t("connexion.oublie")}</Link>
          </div>
          <input id="motDePasse" name="motDePasse" type="password" autoComplete="current-password" required className="champ" />
        </div>
        <Message etat={etat} />
        <BoutonEnvoi className="btn w-full py-3">
          {t("connexion.bouton")}<ArrowRight size={18} className="rtl:rotate-180" aria-hidden />
        </BoutonEnvoi>
      </Formulaire>
    </CadreAuth>
  );
}
