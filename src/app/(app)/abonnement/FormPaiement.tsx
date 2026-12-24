"use client";

import { useActionState } from "react";
import { BadgeCheck } from "lucide-react";
import { declarerPaiement } from "../../actions/paiement";
import { BoutonEnvoi, Formulaire, Message } from "@/components/ui";
import { useT } from "@/components/Langue";

/** Le client déclare son paiement ; les durées arrivent avec leur montant déjà calculé. */
export function FormPaiement({ durees, moyens }: { durees: { mois: number; montant: string }[]; moyens: [string, string][] }) {
  const [etat, action] = useActionState(declarerPaiement, undefined);
  const t = useT();
  return (
    <Formulaire action={action} className="mt-5 grid gap-4 sm:grid-cols-2">
      <div>
        <label className="etiquette" htmlFor="mois">{t("abo.duree")}</label>
        <select id="mois" name="mois" className="champ" defaultValue="1">
          {durees.map((d) => <option key={d.mois} value={d.mois}>{t("abo.moisMontant", { n: d.mois, montant: d.montant })}</option>)}
        </select>
      </div>
      <div>
        <label className="etiquette" htmlFor="moyen">{t("abo.moyen")}</label>
        <select id="moyen" name="moyen" className="champ" defaultValue="wave">
          {moyens.map(([code, nom]) => <option key={code} value={code}>{nom}</option>)}
        </select>
      </div>
      <div>
        <label className="etiquette" htmlFor="reference">{t("abo.reference")}</label>
        <input id="reference" name="reference" required minLength={4} maxLength={60} autoComplete="off" className="champ font-mono" />
      </div>
      <div>
        <label className="etiquette" htmlFor="telephone">{t("abo.telephonePayeur")}</label>
        <input id="telephone" name="telephone" type="tel" inputMode="tel" required className="champ font-mono" />
      </div>
      <BoutonEnvoi className="btn w-full py-3.5 text-base sm:col-span-2"><BadgeCheck size={19} aria-hidden />{t("abo.jaiPaye")}</BoutonEnvoi>
      <div className="empty:hidden sm:col-span-2"><Message etat={etat} /></div>
    </Formulaire>
  );
}
