"use client";

import { useActionState, useEffect, useRef } from "react";
import { changerMotDePasse } from "../../actions/compte";
import { BoutonEnvoi, Formulaire, Message } from "@/components/ui";

export function ChangerMotDePasse() {
  const [etat, action] = useActionState(changerMotDePasse, undefined);
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => { if (etat?.ok) ref.current?.reset(); }, [etat]);
  return (
    <Formulaire ref={ref} action={action} className="space-y-4">
      <div>
        <label className="etiquette" htmlFor="actuel">Mot de passe actuel</label>
        <input id="actuel" name="actuel" type="password" required className="champ" />
      </div>
      <div>
        <label className="etiquette" htmlFor="motDePasse">Nouveau mot de passe</label>
        <input id="motDePasse" name="motDePasse" type="password" required minLength={6} className="champ" />
      </div>
      <div>
        <label className="etiquette" htmlFor="confirmation">Confirmer</label>
        <input id="confirmation" name="confirmation" type="password" required className="champ" />
      </div>
      <Message etat={etat} />
      <BoutonEnvoi className="btn">Changer le mot de passe</BoutonEnvoi>
    </Formulaire>
  );
}
