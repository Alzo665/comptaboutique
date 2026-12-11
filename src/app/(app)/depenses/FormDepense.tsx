"use client";

import { useActionState, useEffect, useRef } from "react";
import { ajouterDepense } from "../../actions/depenses";
import { BoutonEnvoi, Formulaire, Message } from "@/components/ui";
import { CATEGORIES_DEPENSE } from "@/lib/format";
import { useT } from "@/components/Langue";

export function FormDepense() {
  const [etat, action] = useActionState(ajouterDepense, undefined);
  const t = useT();
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => { if (etat?.ok) ref.current?.reset(); }, [etat]);
  const aujourdhui = new Date().toISOString().slice(0, 10);

  return (
    <Formulaire ref={ref} action={action} className="carte grid gap-3 sm:grid-cols-2">
      <h2 className="font-semibold sm:col-span-2">{t("dep.nouvelle")}</h2>
      <div className="sm:col-span-2">
        <label className="etiquette">{t("dep.libelle")}</label>
        <input name="libelle" required className="champ" placeholder={t("dep.exemple")} />
      </div>
      <div>
        <label className="etiquette">{t("commun.categorie")}</label>
        <select name="categorie" className="champ" defaultValue="autre">
          {CATEGORIES_DEPENSE.map((k) => <option key={k} value={k}>{t(`categorie.${k}`)}</option>)}
        </select>
      </div>
      <div>
        <label className="etiquette">{t("commun.montantFcfa")}</label>
        <input name="montant" type="number" min={1} required className="champ" />
      </div>
      <div>
        <label className="etiquette">{t("commun.date")}</label>
        <input name="date" type="date" required defaultValue={aujourdhui} className="champ" />
      </div>
      <div className="flex items-end"><BoutonEnvoi className="btn w-full">{t("commun.enregistrer")}</BoutonEnvoi></div>
      <div className="sm:col-span-2"><Message etat={etat} /></div>
    </Formulaire>
  );
}
