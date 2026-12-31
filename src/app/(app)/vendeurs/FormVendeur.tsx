"use client";

import { useActionState, useEffect, useRef } from "react";
import { UserPlus } from "lucide-react";
import { changerMotDePasseVendeur, creerVendeur } from "../../actions/vendeurs";
import { BoutonEnvoi, Formulaire, Message } from "@/components/ui";
import { TitreSection } from "@/components/Page";
import { useT } from "@/components/Langue";

export function FormVendeur() {
  const [etat, action] = useActionState(creerVendeur, undefined);
  const t = useT();
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => { if (etat?.ok) ref.current?.reset(); }, [etat]);
  return (
    <section className="carte">
      <TitreSection titre={t("vendeurs.ajouter")} icone={UserPlus} teinte="marque" />
      <Formulaire ref={ref} action={action} className="space-y-4">
        <div><label className="etiquette" htmlFor="v-nom">{t("commun.nom")}</label><input id="v-nom" name="nom" required maxLength={80} autoComplete="off" className="champ" /></div>
        <div><label className="etiquette" htmlFor="v-tel">{t("commun.telephone")}</label><input id="v-tel" name="telephone" type="tel" inputMode="tel" required autoComplete="off" className="champ" placeholder="77 123 45 67" /></div>
        <div>
          <label className="etiquette" htmlFor="v-mdp">{t("inscription.motDePasse")}</label>
          <input id="v-mdp" name="motDePasse" type="text" required minLength={6} autoComplete="off" autoCapitalize="none" className="champ" />
          <p className="aide">{t("vendeurs.motDePasseAide")}</p>
        </div>
        <Message etat={etat} />
        <BoutonEnvoi className="btn w-full">{t("vendeurs.creer")}</BoutonEnvoi>
      </Formulaire>
    </section>
  );
}

export function NouveauMotDePasse({ id }: { id: number }) {
  const [etat, action] = useActionState(changerMotDePasseVendeur, undefined);
  const t = useT();
  return (
    <details className="text-sm">
      <summary className="cursor-pointer font-medium text-encre-600">{t("vendeurs.nouveauMotDePasse")}</summary>
      <Formulaire action={action} className="mt-3 space-y-3">
        <input type="hidden" name="id" value={id} />
        <div className="flex gap-2">
          <input name="motDePasse" type="text" required minLength={6} autoComplete="off" autoCapitalize="none" aria-label={t("oubli.nouveau")} className="champ py-2" />
          <BoutonEnvoi className="btn shrink-0 py-2">{t("commun.enregistrer")}</BoutonEnvoi>
        </div>
        <Message etat={etat} />
      </Formulaire>
    </details>
  );
}
