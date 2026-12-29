"use client";

import { useMemo, useState, useTransition } from "react";
import { Check, LoaderCircle, X } from "lucide-react";
import { ajouterDette, enregistrerPaiementDette } from "../../actions/dettes";
import { Micro } from "@/components/Micro";
import { useArgent } from "@/components/Devise";
import { useT } from "@/components/Langue";
import { Message } from "@/components/ui";
import { comprendreDette, personnesPossibles } from "@/lib/dictee";
import type { Dette } from "./GestionDettes";

type Fiche = { action: "dette" | "paiement"; type: "client" | "fournisseur"; personne: string; montant: string; note: string };
const SENS = [
  ["dette", "client", "voix.clientDoit"], ["paiement", "client", "voix.clientPaye"],
  ["dette", "fournisseur", "voix.jeDois"], ["paiement", "fournisseur", "voix.jaiPaye"],
] as const;
const cle = (s: string) => s.trim().toLowerCase();

/** Dettes à la voix : « Fatou doit 5 000 », « Fatou a payé 2 000 ». La personne vérifie toujours avant d'enregistrer. */
export function DetteVocale({ dettes, fermer }: { dettes: Dette[]; fermer: () => void }) {
  const t = useT();
  const fcfa = useArgent();
  const [fiche, setFiche] = useState<Fiche | null>(null);
  const [etat, setEtat] = useState<Awaited<ReturnType<typeof ajouterDette>>>(undefined);
  const [enCours, demarrer] = useTransition();

  /** Reste dû par personne (sans tenir compte des majuscules), pour chaque sens. */
  const soldes = useMemo(() => {
    const m = { client: new Map<string, { nom: string; du: number }>(), fournisseur: new Map<string, { nom: string; du: number }>() };
    for (const d of dettes) {
      const x = m[d.type].get(cle(d.personne)) ?? { nom: d.personne.trim(), du: 0 };
      if (!d.rembourse) x.du += d.montant;
      m[d.type].set(cle(d.personne), x);
    }
    return m;
  }, [dettes]);
  const connues = (f: Pick<Fiche, "action" | "type">) => [...soldes[f.type].values()].filter((x) => f.action === "dette" || x.du > 0).map((x) => x.nom);

  function entendu(phrase: string) {
    const d = comprendreDette(phrase);
    const possibles = d.personne ? personnesPossibles(d.personne, connues(d)) : [];
    // Un paiement va d'office à la seule personne possible ; une nouvelle dette garde le nom dit, sauf nom identique
    const personne = possibles.length === 1 && (d.action === "paiement" || cle(possibles[0]) === cle(d.personne!)) ? possibles[0] : d.personne ?? "";
    const montant = d.montant ?? (d.tout ? soldes[d.type].get(cle(personne))?.du : undefined);
    setEtat(undefined);
    setFiche({ action: d.action, type: d.type, personne, montant: montant ? String(montant) : "", note: d.note ?? "" });
  }

  const changer = (c: Partial<Fiche>) => { setEtat(undefined); setFiche((f) => f && { ...f, ...c }); };
  const montant = Number(fiche?.montant || 0);
  const solde = fiche ? soldes[fiche.type].get(cle(fiche.personne))?.du ?? 0 : 0;
  const proches = fiche ? personnesPossibles(fiche.personne, connues(fiche)).filter((n) => cle(n) !== cle(fiche.personne)) : [];
  const paiement = fiche?.action === "paiement";
  const pret = Boolean(fiche?.personne.trim()) && montant > 0 && (!paiement || (solde > 0 && montant <= solde));

  function enregistrer() {
    if (!fiche) return;
    demarrer(async () => {
      const fd = new FormData();
      fd.set("type", fiche.type); fd.set("personne", fiche.personne.trim()); fd.set("montant", String(montant));
      let r;
      if (paiement) r = await enregistrerPaiementDette(undefined, fd);
      else {
        fd.set("date", new Date().toISOString().slice(0, 10)); fd.set("description", fiche.note.trim());
        r = await ajouterDette(undefined, fd);
      }
      if (r?.ok) setFiche(null);
      setEtat(r);
    });
  }

  return (
    <section className="carte space-y-5 border-marque-200 p-5 shadow-levee ring-4 ring-marque-500/5 sm:p-7">
      <div className="flex items-center justify-between gap-3">
        <h2 className="font-display text-xl font-semibold tracking-titre">{t("voix.dettes")}</h2>
        <button type="button" className="btn-icone" onClick={fermer} aria-label={t("commun.fermer")}><X size={18} aria-hidden /></button>
      </div>
      {etat?.ok && <Message etat={etat} />}
      <Micro surPhrase={entendu} exemple={t("voix.exempleDette")} />

      {fiche && (
        <div className="space-y-4 rounded-2xl bg-encre-50 p-4">
          <p className="font-semibold text-encre-900">{t("voix.compris")}</p>
          <div className="grid grid-cols-2 gap-2">
            {SENS.map(([a, ty, k]) => {
              const sel = fiche.action === a && fiche.type === ty;
              return (
                <button key={k} type="button" aria-pressed={sel} onClick={() => changer({ action: a, type: ty })}
                  className={`rounded-xl border px-3 py-2.5 text-sm font-semibold ${sel ? "border-marque-600 bg-marque-50 text-marque-800 ring-4 ring-marque-500/10" : "border-encre-200 bg-white text-encre-600"}`}>{t(k)}</button>
              );
            })}
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block"><span className="etiquette">{t("commun.nom")}</span>
              <input className="champ" maxLength={100} value={fiche.personne} onChange={(e) => changer({ personne: e.target.value })} /></label>
            <label className="block"><span className="etiquette">{t("commun.montantFcfa")}</span>
              <input className="champ montant" inputMode="numeric" maxLength={10} value={fiche.montant} onChange={(e) => changer({ montant: e.target.value.replace(/\D/g, "") })} /></label>
            {!paiement && <label className="block sm:col-span-2"><span className="etiquette">{t("dettes.note")}</span>
              <input className="champ" maxLength={200} value={fiche.note} onChange={(e) => changer({ note: e.target.value })} /></label>}
          </div>
          {proches.length > 0 && (
            <div className="space-y-2">
              <p className="text-sm font-semibold text-or-800">{t("voix.memePersonne")}</p>
              <div className="flex flex-wrap gap-2">
                {proches.map((n) => <button key={n} type="button" className="btn-sec py-2 text-sm" onClick={() => changer({ personne: n })}>{n}</button>)}
              </div>
            </div>
          )}
          {paiement && fiche.personne.trim() && (solde === 0
            ? proches.length === 0 && <p className="bandeau-alerte">{t("voix.sansDette", { nom: fiche.personne })}</p>
            : montant > solde
              ? <p className="bandeau-danger">{t("err.paiementTropGrand", { montant: fcfa(solde) })}</p>
              : <p className="bandeau-ok">{t("voix.resteDu", { nom: fiche.personne, montant: fcfa(solde), reste: fcfa(solde - montant) })}</p>)}
          {etat?.erreur && <Message etat={etat} />}
          <div className="flex gap-2">
            <button type="button" className="btn-sec" onClick={() => { setFiche(null); setEtat(undefined); }}>{t("commun.annuler")}</button>
            <button type="button" className="btn flex-1 py-3.5 text-base" disabled={!pret || enCours} onClick={enregistrer}>
              {enCours ? <LoaderCircle size={18} className="animate-spin" aria-hidden /> : <Check size={20} strokeWidth={2.6} aria-hidden />}{t(paiement ? "voix.enregistrerPaiement" : "dettes.enregistrer")}
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
