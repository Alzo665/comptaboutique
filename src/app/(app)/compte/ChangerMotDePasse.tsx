"use client";

import { useActionState, useEffect, useRef } from "react";
import { changerMotDePasse } from "../../actions/compte";
import { BoutonEnvoi, Formulaire, Message } from "@/components/ui";
import { useT } from "@/components/Langue";

export function ChangerMotDePasse() {
  const [etat, action] = useActionState(changerMotDePasse, undefined);
  const t = useT();
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => { if (etat?.ok) ref.current?.reset(); }, [etat]);
  return (
    <Formulaire ref={ref} action={action} className="grid gap-x-4 gap-y-5 sm:grid-cols-2">
      <div className="sm:col-span-2">
        <label className="etiquette" htmlFor="actuel">{t("compte.actuel")}</label>
        <input id="actuel" name="actuel" type="password" required className="champ" />
      </div>
      <div>
        <label className="etiquette" htmlFor="motDePasse">{t("compte.nouveau")}</label>
        <input id="motDePasse" name="motDePasse" type="password" required minLength={6} className="champ" />
      </div>
      <div>
        <label className="etiquette" htmlFor="confirmation">{t("compte.confirmer")}</label>
        <input id="confirmation" name="confirmation" type="password" required className="champ" />
      </div>
      <div className="empty:hidden sm:col-span-2"><Message etat={etat} /></div>
      <div className="flex justify-end sm:col-span-2"><BoutonEnvoi className="btn">{t("compte.changerBouton")}</BoutonEnvoi></div>
    </Formulaire>
  );
}
