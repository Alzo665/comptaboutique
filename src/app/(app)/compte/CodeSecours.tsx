"use client";

import { useActionState } from "react";
import { creerCodeSecours } from "../../actions/compte";
import { BoutonEnvoi, Formulaire } from "@/components/ui";
import { useT } from "@/components/Langue";

export function CodeSecours({ aDejaUnCode }: { aDejaUnCode: boolean }) {
  const [etat, action] = useActionState(creerCodeSecours, undefined);
  const t = useT();

  if (etat?.code) {
    return (
      <div className="space-y-3">
        <p className="text-sm text-gray-700">{t("compte.voiciCode")}</p>
        <p className="rounded-xl border-2 border-dashed border-marque-600 bg-marque-50 py-4 text-center font-mono text-3xl font-bold tracking-widest text-marque-700">
          {etat.code}
        </p>
        <p className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900">
          {t("compte.noterCode")}
        </p>
      </div>
    );
  }

  return (
    <Formulaire action={() => action()} className="space-y-3">
      {aDejaUnCode ? (
        <p className="text-sm text-gray-700">
          {t("compte.dejaCode")}
        </p>
      ) : (
        <p className="text-sm text-gray-700">
          {t("compte.sansCode")}
        </p>
      )}
      <BoutonEnvoi className={aDejaUnCode ? "btn-sec" : "btn"}>
        {aDejaUnCode ? t("compte.nouveauCode") : t("compte.creerCode")}
      </BoutonEnvoi>
    </Formulaire>
  );
}
