"use client";

import { useActionState } from "react";
import { creerCodeSecours } from "../../actions/compte";
import { BoutonEnvoi, Formulaire } from "@/components/ui";

export function CodeSecours({ aDejaUnCode }: { aDejaUnCode: boolean }) {
  const [etat, action] = useActionState(creerCodeSecours, undefined);

  if (etat?.code) {
    return (
      <div className="space-y-3">
        <p className="text-sm text-gray-700">Voici votre code de secours :</p>
        <p className="rounded-xl border-2 border-dashed border-marque-600 bg-marque-50 py-4 text-center font-mono text-3xl font-bold tracking-widest text-marque-700">
          {etat.code}
        </p>
        <p className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900">
          ✍️ <strong>Notez-le maintenant sur un papier</strong> et gardez-le en lieu sûr.
          Il ne sera plus jamais affiché. Il vous servira si vous oubliez votre mot de passe.
        </p>
      </div>
    );
  }

  return (
    <Formulaire action={() => action()} className="space-y-3">
      {aDejaUnCode ? (
        <p className="text-sm text-gray-700">
          ✅ Vous avez déjà un code de secours. Si vous l’avez perdu, créez-en un nouveau :
          l’ancien ne fonctionnera plus.
        </p>
      ) : (
        <p className="text-sm text-gray-700">
          Sans code de secours, vous ne pourrez pas récupérer votre compte si vous oubliez votre mot de passe.
        </p>
      )}
      <BoutonEnvoi className={aDejaUnCode ? "btn-sec" : "btn"}>
        {aDejaUnCode ? "Créer un nouveau code" : "Créer mon code de secours"}
      </BoutonEnvoi>
    </Formulaire>
  );
}
