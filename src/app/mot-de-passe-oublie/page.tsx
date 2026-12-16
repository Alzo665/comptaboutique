"use client";

import Link from "next/link";
import { useActionState } from "react";
import { ArrowLeft, Info } from "lucide-react";
import { reinitialiserMotDePasse } from "../actions/compte";
import { BoutonEnvoi, Formulaire, Message } from "@/components/ui";
import { useT } from "@/components/Langue";
import { CadreAuth } from "@/components/CadreAuth";

export default function MotDePasseOublie() {
  const [etat, action] = useActionState(reinitialiserMotDePasse, undefined);
  const t = useT();
  return (
    <CadreAuth
      titre={t("oubli.titre")}
      sousTitre={t("oubli.explication")}
      pied={
        <Link href="/connexion" className="inline-flex items-center gap-2 font-semibold text-encre-700 transition hover:text-encre-950">
          <ArrowLeft size={16} className="rtl:rotate-180" aria-hidden />{t("oubli.retour")}
        </Link>
      }
    >
      <Formulaire action={action} className="space-y-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="etiquette" htmlFor="telephone">{t("commun.telephone")}</label>
            <input id="telephone" name="telephone" type="tel" inputMode="tel" required className="champ" placeholder="77 123 45 67" />
          </div>
          <div>
            <label className="etiquette" htmlFor="code">{t("oubli.code")}</label>
            <input id="code" name="code" required autoCapitalize="characters" autoComplete="off"
              className="champ font-mono uppercase tracking-[0.2em]" placeholder="XXXX-XXXX" />
          </div>
        </div>
        <div>
          <label className="etiquette" htmlFor="motDePasse">{t("oubli.nouveau")}</label>
          <input id="motDePasse" name="motDePasse" type="password" autoComplete="new-password" required minLength={6} className="champ" />
        </div>
        <div>
          <label className="etiquette" htmlFor="confirmation">{t("oubli.confirmer")}</label>
          <input id="confirmation" name="confirmation" type="password" autoComplete="new-password" required className="champ" />
        </div>
        <Message etat={etat} />
        <BoutonEnvoi className="btn w-full py-3">{t("oubli.bouton")}</BoutonEnvoi>
        <p className="bandeau-info"><Info size={18} className="mt-px shrink-0 text-encre-500" aria-hidden />{t("oubli.pasDeCode")}</p>
      </Formulaire>
    </CadreAuth>
  );
}
