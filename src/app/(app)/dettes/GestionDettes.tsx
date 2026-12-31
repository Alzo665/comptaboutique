"use client";

import { useActionState, useEffect, useMemo, useOptimistic, useRef, useState, useTransition } from "react";
import { DetteVocale } from "./DetteVocale";
import { ajouterDette, basculerRemboursement, supprimerDette } from "../../actions/dettes";
import { BoutonEnvoi, Formulaire, Message } from "@/components/ui";
import { dateCourte } from "@/lib/format";
import { useArgent } from "@/components/Devise";
import { useT } from "@/components/Langue";
import { Aide } from "@/components/Aide";
import { EnTetePage, Stat, TitreSection, Vide } from "@/components/Page";
import { ArrowDownLeft, ArrowUpRight, CalendarDays, Check, CircleCheck, Clock, HandCoins, Mic, Phone, Plus, Search, Trash2, TriangleAlert, X } from "lucide-react";

export type Dette = {
  id: number;
  type: "client" | "fournisseur";
  personne: string;
  telephone: string | null;
  montant: number;
  description: string | null;
  date_dette: string;
  echeance: string | null;
  rembourse: boolean;
  date_remboursement: string | null;
};

type Onglet = "client" | "fournisseur";
type Statut = "en_cours" | "rembourse";

export function GestionDettes({ dettes }: { dettes: Dette[] }) {
  const fcfa = useArgent();
  const [onglet, setOnglet] = useState<Onglet>("client");
  const [statut, setStatut] = useState<Statut>("en_cours");
  const [recherche, setRecherche] = useState("");
  const [formOuvert, setFormOuvert] = useState(false);
  const [vocal, setVocal] = useState(false);
  const t = useT();

  // Coche instantanée, confirmée ensuite par le serveur
  const [liste, cocher] = useOptimistic(dettes, (etat, m: { id: number; rembourse: boolean }) =>
    etat.map((d) => (d.id === m.id ? { ...d, rembourse: m.rembourse } : d)),
  );
  const [, demarrer] = useTransition();
  // La dette qui vient d'être cochée reste visible un instant, le temps de voir la coche ; l'enregistrement part tout de suite.
  const [confirmee, setConfirmee] = useState<number | null>(null);
  useEffect(() => {
    if (confirmee == null) return;
    const m = setTimeout(() => setConfirmee(null), 900);
    return () => clearTimeout(m);
  }, [confirmee]);
  function basculer(d: Dette) {
    if (!d.rembourse) setConfirmee(d.id);
    demarrer(async () => {
      cocher({ id: d.id, rembourse: !d.rembourse });
      await basculerRemboursement(d.id, !d.rembourse);
    });
  }

  const totalClients = liste.filter((d) => d.type === "client" && !d.rembourse).reduce((t, d) => t + d.montant, 0);
  const totalFourn = liste.filter((d) => d.type === "fournisseur" && !d.rembourse).reduce((t, d) => t + d.montant, 0);
  const aujourdhui = new Date().toISOString().slice(0, 10);

  const visibles = useMemo(() => {
    const q = recherche.trim().toLowerCase();
    return liste.filter(
      (d) =>
        d.type === onglet &&
        (d.rembourse === (statut === "rembourse") || (d.rembourse && d.id === confirmee)) &&
        (!q || `${d.personne} ${d.telephone ?? ""} ${d.description ?? ""}`.toLowerCase().includes(q)),
    );
  }, [liste, onglet, statut, recherche, confirmee]);

  return (
    <div className="space-y-6 sm:space-y-8">
      <EnTetePage
        titre={t("dettes.titre")}
        action={
          <div className="flex flex-wrap gap-2">
          <button className="btn" onClick={() => { setFormOuvert(false); setVocal(true); }}><Mic size={18} strokeWidth={2.4} aria-hidden />{t("voix.dettes")}</button>
          <button className="btn-sec" onClick={() => { setVocal(false); setFormOuvert((o) => !o); }}>
            {formOuvert ? <><X size={17} aria-hidden />{t("commun.fermer")}</> : <><Plus size={18} strokeWidth={2.4} aria-hidden />{t("dettes.nouvelle")}</>}
          </button>
          </div>
        }
      />

      <Aide page="dettes" />

      <div className="grid grid-cols-2 gap-3 sm:gap-4">
        <Stat libelle={t("dettes.clientsDoivent")} valeur={fcfa(totalClients)} icone={ArrowDownLeft} teinte="marque" ton="pos" />
        <Stat libelle={t("dettes.jeDoisFourn")} valeur={fcfa(totalFourn)} icone={ArrowUpRight} teinte="rouge" ton="neg" />
      </div>

      {vocal && <DetteVocale dettes={dettes} fermer={() => setVocal(false)} />}
      {formOuvert && <FormDette typeParDefaut={onglet} />}

      <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
        <div className="flex flex-wrap gap-2">
          <Segments>
            <Segment actif={onglet === "client"} onClick={() => setOnglet("client")}>{t("dettes.clients")}</Segment>
            <Segment actif={onglet === "fournisseur"} onClick={() => setOnglet("fournisseur")}>{t("dettes.fournisseurs")}</Segment>
          </Segments>
          <Segments>
            <Segment actif={statut === "en_cours"} onClick={() => setStatut("en_cours")}><Clock size={14} aria-hidden />{t("dettes.aRembourser")}</Segment>
            <Segment actif={statut === "rembourse"} onClick={() => setStatut("rembourse")}><CircleCheck size={14} aria-hidden />{t("dettes.remboursees")}</Segment>
          </Segments>
        </div>
        <div className="relative flex-1">
          <Search size={17} className="pointer-events-none absolute start-3.5 top-1/2 -translate-y-1/2 text-encre-400" aria-hidden />
          <input className="champ ps-10" placeholder={t("dettes.rechercher")} value={recherche} onChange={(e) => setRecherche(e.target.value)} />
        </div>
      </div>

      {visibles.length === 0 ? (
        <div className="carte">
          <Vide icone={statut === "en_cours" ? CircleCheck : HandCoins} texte={statut === "en_cours" ? t("dettes.aucuneEnCours") : t("dettes.aucuneRemboursee")} />
        </div>
      ) : (
        <ul className="space-y-3">
          {visibles.map((d) => {
            const enRetard = !d.rembourse && d.echeance && d.echeance < aujourdhui;
            return (
              <li key={d.id} className={`carte flex items-start gap-4 p-4 transition sm:p-5 ${enRetard ? "border-red-200" : ""} ${d.id === confirmee ? "bg-marque-50" : d.rembourse ? "bg-encre-50/60" : ""}`}>
                <button type="button" onClick={() => basculer(d)} role="checkbox" aria-checked={d.rembourse}
                  aria-label={t("dettes.marquer", { nom: d.personne })}
                  className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2 transition ${d.rembourse
                    ? "border-marque-600 bg-marque-600 text-white"
                    : "border-encre-300 bg-white text-transparent hover:border-marque-500 hover:text-marque-500"}`}>
                  <Check size={15} strokeWidth={3} className={d.id === confirmee ? "surgit" : undefined} aria-hidden />
                </button>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                    <p className={`font-semibold text-encre-900 ${d.rembourse ? "text-encre-400 line-through" : ""}`}>{d.personne}</p>
                    <p className={`montant text-lg font-semibold ${d.rembourse ? "text-encre-400 line-through" : d.type === "client" ? "text-marque-700" : "text-red-600"}`}>{fcfa(d.montant)}</p>
                  </div>
                  {d.description && <p className="mt-0.5 text-sm text-encre-500">{d.description}</p>}
                  <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-encre-500">
                    <span className="inline-flex items-center gap-1.5"><CalendarDays size={13} aria-hidden />{t("dettes.le", { date: dateCourte(d.date_dette) })}</span>
                    {d.telephone && (
                      <a href={`tel:${d.telephone}`} className="inline-flex items-center gap-1.5 font-semibold text-marque-700 hover:underline">
                        <Phone size={13} aria-hidden />{d.telephone}
                      </a>
                    )}
                    {d.echeance && !d.rembourse && (
                      enRetard
                        ? <span className="badge-danger"><TriangleAlert size={12} aria-hidden />{t("dettes.retardDepuis", { date: dateCourte(d.echeance) })}</span>
                        : <span className="badge-neutre"><Clock size={12} aria-hidden />{t("dettes.payerAvant", { date: dateCourte(d.echeance) })}</span>
                    )}
                    {d.rembourse && d.date_remboursement && <span className="badge-ok"><CircleCheck size={12} aria-hidden />{t("dettes.rembourseeLe", { date: dateCourte(d.date_remboursement) })}</span>}
                  </div>
                </div>
                <form action={supprimerDette} onSubmit={(e) => { if (!confirm(t("dettes.confirmerSuppression", { nom: d.personne }))) e.preventDefault(); }}>
                  <input type="hidden" name="id" value={d.id} />
                  <button className="btn-icone -me-1.5 -mt-1.5 hover:bg-red-50 hover:text-red-600" title={t("commun.supprimer")} aria-label={t("commun.supprimer")}><Trash2 size={16} aria-hidden /></button>
                </form>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

function Segments({ children }: { children: React.ReactNode }) {
  return <div className="inline-flex rounded-xl bg-encre-100/80 p-1">{children}</div>;
}

function Segment({ actif, onClick, children }: { actif: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button onClick={onClick} aria-pressed={actif}
      className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-semibold transition ${actif ? "bg-white text-encre-950 shadow-carte ring-1 ring-encre-900/5" : "text-encre-500 hover:text-encre-800"}`}>
      {children}
    </button>
  );
}

function FormDette({ typeParDefaut }: { typeParDefaut: Onglet }) {
  const [etat, action] = useActionState(ajouterDette, undefined);
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => { if (etat?.ok) ref.current?.reset(); }, [etat]);
  const aujourdhui = new Date().toISOString().slice(0, 10);
  const t = useT();

  return (
    <Formulaire ref={ref} action={action} className="carte grid gap-x-4 gap-y-5 border-marque-200 shadow-levee ring-4 ring-marque-500/5 sm:grid-cols-2 sm:p-7">
      <div className="sm:col-span-2 [&>div]:mb-0"><TitreSection titre={t("dettes.nouvelle")} icone={HandCoins} teinte="ciel" /></div>
      <div className="sm:col-span-2">
        <label className="etiquette">{t("dettes.type")}</label>
        <select name="type" defaultValue={typeParDefaut} className="champ">
          <option value="client">{t("dettes.typeClient")}</option>
          <option value="fournisseur">{t("dettes.typeFournisseur")}</option>
        </select>
      </div>
      <div>
        <label className="etiquette">{t("commun.nom")}</label>
        <input name="personne" required className="champ" placeholder={t("dettes.exempleNom")} />
      </div>
      <div>
        <label className="etiquette">{t("commun.telephoneFacultatif")}</label>
        <input name="telephone" type="tel" className="champ" />
      </div>
      <div>
        <label className="etiquette">{t("commun.montantFcfa")}</label>
        <input name="montant" type="number" inputMode="numeric" min={1} required className="champ font-chiffres" />
      </div>
      <div>
        <label className="etiquette">{t("commun.date")}</label>
        <input name="date" type="date" required defaultValue={aujourdhui} className="champ" />
      </div>
      <div>
        <label className="etiquette">{t("dettes.echeance")}</label>
        <input name="echeance" type="date" className="champ" />
      </div>
      <div>
        <label className="etiquette">{t("dettes.note")}</label>
        <input name="description" className="champ" placeholder={t("dettes.exempleNote")} />
      </div>
      <div className="empty:hidden sm:col-span-2"><Message etat={etat} /></div>
      <div className="flex justify-end border-t border-encre-100 pt-5 sm:col-span-2"><BoutonEnvoi>{t("dettes.enregistrer")}</BoutonEnvoi></div>
    </Formulaire>
  );
}
