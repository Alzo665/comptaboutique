"use client";

import { useActionState, useEffect, useMemo, useOptimistic, useRef, useState, useTransition } from "react";
import { ajouterDette, basculerRemboursement, supprimerDette } from "../../actions/dettes";
import { BoutonEnvoi, Formulaire, Message } from "@/components/ui";
import { dateCourte } from "@/lib/format";
import { useArgent } from "@/components/Devise";
import { useT } from "@/components/Langue";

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
  const t = useT();

  // Coche instantanée, confirmée ensuite par le serveur
  const [liste, cocher] = useOptimistic(dettes, (etat, m: { id: number; rembourse: boolean }) =>
    etat.map((d) => (d.id === m.id ? { ...d, rembourse: m.rembourse } : d)),
  );
  const [, demarrer] = useTransition();
  function basculer(d: Dette) {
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
        d.rembourse === (statut === "rembourse") &&
        (!q || `${d.personne} ${d.telephone ?? ""} ${d.description ?? ""}`.toLowerCase().includes(q)),
    );
  }, [liste, onglet, statut, recherche]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">{t("dettes.titre")}</h1>
        <button className="btn" onClick={() => setFormOuvert((o) => !o)}>
          {formOuvert ? t("commun.fermer") : t("dettes.nouvelle")}
        </button>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="carte">
          <p className="text-xs text-gray-500">{t("dettes.clientsDoivent")}</p>
          <p className="mt-1 text-lg font-bold text-marque-700 sm:text-xl">{fcfa(totalClients)}</p>
        </div>
        <div className="carte">
          <p className="text-xs text-gray-500">{t("dettes.jeDoisFourn")}</p>
          <p className="mt-1 text-lg font-bold text-red-600 sm:text-xl">{fcfa(totalFourn)}</p>
        </div>
      </div>

      {formOuvert && <FormDette typeParDefaut={onglet} />}

      <div className="flex flex-wrap gap-2">
        <Pastille actif={onglet === "client"} onClick={() => setOnglet("client")}>{t("dettes.clients")}</Pastille>
        <Pastille actif={onglet === "fournisseur"} onClick={() => setOnglet("fournisseur")}>{t("dettes.fournisseurs")}</Pastille>
        <span className="mx-1 w-px bg-gray-200" />
        <Pastille actif={statut === "en_cours"} onClick={() => setStatut("en_cours")}>{t("dettes.aRembourser")}</Pastille>
        <Pastille actif={statut === "rembourse"} onClick={() => setStatut("rembourse")}>{t("dettes.remboursees")}</Pastille>
      </div>

      <input className="champ" placeholder={t("dettes.rechercher")} value={recherche} onChange={(e) => setRecherche(e.target.value)} />

      {visibles.length === 0 ? (
        <p className="carte text-center text-sm text-gray-500">
          {statut === "en_cours" ? t("dettes.aucuneEnCours") : t("dettes.aucuneRemboursee")}
        </p>
      ) : (
        <ul className="space-y-2">
          {visibles.map((d) => {
            const enRetard = !d.rembourse && d.echeance && d.echeance < aujourdhui;
            return (
              <li key={d.id} className={`carte flex items-start gap-3 ${d.rembourse ? "opacity-70" : ""}`}>
                <label className="mt-0.5 flex cursor-pointer items-center">
                  <input
                    type="checkbox"
                    checked={d.rembourse}
                    onChange={() => basculer(d)}
                    className="h-6 w-6 cursor-pointer accent-marque-600"
                    aria-label={t("dettes.marquer", { nom: d.personne })}
                  />
                </label>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <p className={`font-semibold ${d.rembourse ? "line-through" : ""}`}>{d.personne}</p>
                    <p className={`font-bold ${d.rembourse ? "text-gray-400 line-through" : ""}`}>{fcfa(d.montant)}</p>
                  </div>
                  {d.description && <p className="text-sm text-gray-600">{d.description}</p>}
                  <p className="mt-1 flex flex-wrap gap-x-3 text-xs text-gray-400">
                    <span>{t("dettes.le", { date: dateCourte(d.date_dette) })}</span>
                    {d.telephone && <a href={`tel:${d.telephone}`} className="text-marque-600">📞 {d.telephone}</a>}
                    {d.echeance && !d.rembourse && (
                      <span className={enRetard ? "font-semibold text-red-600" : ""}>
                        {t(enRetard ? "dettes.retardDepuis" : "dettes.payerAvant", { date: dateCourte(d.echeance) })}
                      </span>
                    )}
                    {d.rembourse && d.date_remboursement && <span className="text-marque-700">{t("dettes.rembourseeLe", { date: dateCourte(d.date_remboursement) })}</span>}
                  </p>
                </div>
                <form action={supprimerDette} onSubmit={(e) => { if (!confirm(t("dettes.confirmerSuppression", { nom: d.personne }))) e.preventDefault(); }}>
                  <input type="hidden" name="id" value={d.id} />
                  <button className="text-xs text-gray-400 hover:text-red-600" aria-label={t("commun.supprimer")}>✕</button>
                </form>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

function Pastille({ actif, onClick, children }: { actif: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button onClick={onClick}
      className={`rounded-full px-3 py-1 text-sm font-medium ${actif ? "bg-marque-600 text-white" : "bg-white text-gray-600 ring-1 ring-gray-200"}`}>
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
    <Formulaire ref={ref} action={action} className="carte grid gap-3 sm:grid-cols-2">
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
        <input name="montant" type="number" min={1} required className="champ" />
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
      <div className="sm:col-span-2"><Message etat={etat} /></div>
      <div className="sm:col-span-2"><BoutonEnvoi>{t("dettes.enregistrer")}</BoutonEnvoi></div>
    </Formulaire>
  );
}
