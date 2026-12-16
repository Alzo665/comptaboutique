"use client";

import { useActionState } from "react";
import { creerCodeSecours } from "../../actions/compte";
import { BoutonEnvoi, Formulaire } from "@/components/ui";
import { useT } from "@/components/Langue";
import { PencilLine, ShieldAlert, ShieldCheck } from "lucide-react";

export function CodeSecours({ aDejaUnCode }: { aDejaUnCode: boolean }) {
  const [etat, action] = useActionState(creerCodeSecours, undefined);
  const t = useT();

  if (etat?.code) {
    return (
      <div className="space-y-3">
        <p className="text-sm text-encre-600">{t("compte.voiciCode")}</p>
        <p className="rounded-2xl border-2 border-dashed border-marque-500 bg-marque-50 py-5 text-center font-mono text-[1.75rem] font-bold tracking-[0.18em] text-marque-800">
          {etat.code}
        </p>
        <p className="bandeau-alerte"><PencilLine size={18} className="mt-px shrink-0" aria-hidden />{t("compte.noterCode")}</p>
      </div>
    );
  }

  return (
    <Formulaire action={() => action()} className="space-y-4">
      {aDejaUnCode ? (
        <p className="flex items-start gap-2.5 text-sm leading-relaxed text-encre-600">
          <ShieldCheck size={18} className="mt-px shrink-0 text-marque-600" aria-hidden />{t("compte.dejaCode")}
        </p>
      ) : (
        <p className="flex items-start gap-2.5 text-sm leading-relaxed text-encre-600">
          <ShieldAlert size={18} className="mt-px shrink-0 text-or-600" aria-hidden />{t("compte.sansCode")}
        </p>
      )}
      <BoutonEnvoi className={aDejaUnCode ? "btn-sec w-full" : "btn w-full"}>
        {aDejaUnCode ? t("compte.nouveauCode") : t("compte.creerCode")}
      </BoutonEnvoi>
    </Formulaire>
  );
}
