"use client";

import { useActionState, useEffect, useRef } from "react";
import { ajouterDepense } from "../../actions/depenses";
import { BoutonEnvoi, Formulaire, Message } from "@/components/ui";
import { CATEGORIES_DEPENSE } from "@/lib/format";

export function FormDepense() {
  const [etat, action] = useActionState(ajouterDepense, undefined);
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => { if (etat?.ok) ref.current?.reset(); }, [etat]);
  const aujourdhui = new Date().toISOString().slice(0, 10);

  return (
    <Formulaire ref={ref} action={action} className="carte grid gap-3 sm:grid-cols-2">
      <h2 className="font-semibold sm:col-span-2">Nouvelle dépense</h2>
      <div className="sm:col-span-2">
        <label className="etiquette">Libellé</label>
        <input name="libelle" required className="champ" placeholder="Facture électricité novembre" />
      </div>
      <div>
        <label className="etiquette">Catégorie</label>
        <select name="categorie" className="champ" defaultValue="autre">
          {Object.entries(CATEGORIES_DEPENSE).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
      </div>
      <div>
        <label className="etiquette">Montant (FCFA)</label>
        <input name="montant" type="number" min={1} required className="champ" />
      </div>
      <div>
        <label className="etiquette">Date</label>
        <input name="date" type="date" required defaultValue={aujourdhui} className="champ" />
      </div>
      <div className="flex items-end"><BoutonEnvoi className="btn w-full">Enregistrer</BoutonEnvoi></div>
      <div className="sm:col-span-2"><Message etat={etat} /></div>
    </Formulaire>
  );
}
