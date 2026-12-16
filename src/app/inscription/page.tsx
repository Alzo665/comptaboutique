"use client";

import Link from "next/link";
import { DEVISES } from "@/lib/format";
import { useActionState } from "react";
import { ArrowRight } from "lucide-react";
import { inscrire } from "../actions/auth";
import { BoutonEnvoi, Formulaire, Message } from "@/components/ui";
import { useT } from "@/components/Langue";
import { CadreAuth } from "@/components/CadreAuth";

export default function Inscription() {
  const [etat, action] = useActionState(inscrire, undefined);
  const t = useT();
  return (
    <CadreAuth
      titre={t("inscription.titre")}
      sousTitre={t("inscription.sousTitre")}
      pied={<p>{t("inscription.dejaInscrit")} <Link href="/connexion" className="lien">{t("inscription.seConnecter")}</Link></p>}
    >
      <Formulaire action={action} className="space-y-6">
        <fieldset className="space-y-4">
          <div>
            <label className="etiquette" htmlFor="boutique">{t("inscription.boutique")}</label>
            <input id="boutique" name="boutique" required className="champ" placeholder="Boutique Awa" />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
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
          </div>
        </fieldset>
        <fieldset className="space-y-4 border-t border-encre-200/80 pt-6">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="etiquette" htmlFor="nom">{t("inscription.votreNom")}</label>
              <input id="nom" name="nom" autoComplete="name" required className="champ" />
            </div>
            <div>
              <label className="etiquette" htmlFor="telephone">{t("commun.telephone")}</label>
              <input id="telephone" name="telephone" type="tel" inputMode="tel" autoComplete="tel" required className="champ" />
            </div>
          </div>
          <div>
            <label className="etiquette" htmlFor="motDePasse">{t("inscription.motDePasse")}</label>
            <input id="motDePasse" name="motDePasse" type="password" autoComplete="new-password" minLength={6} required className="champ" />
          </div>
        </fieldset>
        <Message etat={etat} />
        <BoutonEnvoi className="btn w-full py-3">
          {t("inscription.bouton")}<ArrowRight size={18} className="rtl:rotate-180" aria-hidden />
        </BoutonEnvoi>
      </Formulaire>
    </CadreAuth>
  );
}
