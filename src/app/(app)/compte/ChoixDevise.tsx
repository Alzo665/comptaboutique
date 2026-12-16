"use client";

import { useActionState } from "react";
import { changerDevise } from "../../actions/compte";
import { BoutonEnvoi, Formulaire, Message } from "@/components/ui";
import { useT } from "@/components/Langue";
import { useDevise } from "@/components/Devise";
import { DEVISES } from "@/lib/format";

export function ChoixDevise() {
  const t = useT();
  const devise = useDevise();
  const [etat, action] = useActionState(changerDevise, undefined);
  return (
    <Formulaire action={action} className="space-y-4">
      <p className="text-sm leading-relaxed text-encre-600">{t("devise.aide")}</p>
      <select name="devise" className="champ" defaultValue={devise} key={devise} aria-label={t("devise.titre")}>
        {DEVISES.map((d) => <option key={d} value={d}>{t(`devise.${d}`)}</option>)}
      </select>
      <Message etat={etat} />
      <BoutonEnvoi className="btn-sec w-full">{t("commun.enregistrer")}</BoutonEnvoi>
    </Formulaire>
  );
}
