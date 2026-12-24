"use client";

import { useActionState } from "react";
import { Check, X } from "lucide-react";
import { traiterPaiement } from "../../actions/paiement";
import { Message } from "@/components/ui";

export function TraiterPaiement({ id }: { id: number }) {
  const [etat, action, enCours] = useActionState(traiterPaiement, undefined);
  return (
    <div className="w-full space-y-3 sm:w-auto">
      <form action={action}>
        <input type="hidden" name="id" value={id} />
        <input type="hidden" name="decision" value="confirmer" />
        <button disabled={enCours} className="btn w-full"><Check size={17} aria-hidden />Argent reçu : activer</button>
      </form>
      <details className="text-sm">
        <summary className="cursor-pointer text-encre-500">Argent non reçu…</summary>
        <form action={action} className="mt-2 flex flex-wrap gap-2">
          <input type="hidden" name="id" value={id} />
          <input type="hidden" name="decision" value="refuser" />
          <input name="motif" required maxLength={300} className="champ" placeholder="Raison (le client la verra)" aria-label="Raison du refus" />
          <button disabled={enCours} className="btn-sec"><X size={16} aria-hidden />Refuser</button>
        </form>
      </details>
      <Message etat={etat} />
    </div>
  );
}
