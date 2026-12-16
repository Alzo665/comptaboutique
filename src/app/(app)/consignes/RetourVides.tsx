"use client";

import { useActionState, useState } from "react";
import { rembourserConsigne } from "../../actions/consignes";
import { BoutonEnvoi, Formulaire, Message } from "@/components/ui";
import { useArgent } from "@/components/Devise";
import { useT } from "@/components/Langue";
import { TitreSection } from "@/components/Page";
import { Undo2 } from "lucide-react";

export type ProduitConsigne = {
  id: number; nom: string; unite: string; unite_gros: string | null;
  consigne: number | null; consigne_gros: number | null;
  bouteilles: number; casiers: number;
};

/** Le client rapporte ses vides : on choisit le produit, le nombre de bouteilles et de casiers, et on rend l'argent. */
export function RetourVides({ produits }: { produits: ProduitConsigne[] }) {
  const fcfa = useArgent();
  const t = useT();
  const [etat, action] = useActionState(rembourserConsigne, undefined);
  const [id, setId] = useState(produits[0]?.id ?? 0);
  const [bouteilles, setBouteilles] = useState("");
  const [casiers, setCasiers] = useState("");
  const p = produits.find((x) => x.id === id) ?? produits[0];
  if (!p) return null;
  const b = Math.max(0, Math.floor(Number(bouteilles) || 0));
  const c = Math.max(0, Math.floor(Number(casiers) || 0));
  const aRendre = b * (p.consigne ?? 0) + c * (p.consigne_gros ?? 0);

  return (
    <section className="carte">
      <TitreSection titre={t("consigne.retourTitre")} icone={Undo2} teinte="or" />
      <Formulaire action={action} className="grid gap-x-4 gap-y-5 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label className="etiquette">{t("stock.colProduit")}</label>
          <select name="produitId" className="champ" value={p.id} onChange={(e) => setId(Number(e.target.value))}>
            {produits.map((x) => <option key={x.id} value={x.id}>{x.nom}</option>)}
          </select>
          <p className="aide">{t("consigne.dehors", { b: p.bouteilles, c: p.casiers })}</p>
        </div>
        <div>
          <label className="etiquette">{t("consigne.colBouteilles")} ({p.unite || t("stock.exempleDetail")})</label>
          <input name="bouteilles" type="number" min={0} max={p.bouteilles} step={1} inputMode="numeric" className="champ"
            value={bouteilles} onChange={(e) => setBouteilles(e.target.value)} placeholder="0" />
        </div>
        {(p.consigne_gros ?? 0) > 0 && (
          <div>
            <label className="etiquette">{t("consigne.colCasiers")} ({p.unite_gros})</label>
            <input name="casiers" type="number" min={0} max={p.casiers} step={1} inputMode="numeric" className="champ"
              value={casiers} onChange={(e) => setCasiers(e.target.value)} placeholder="0" />
          </div>
        )}
        <div className="sm:col-span-2">
          <label className="etiquette">{t("caisse.clientFacultatif")}</label>
          <input name="client" className="champ" maxLength={100} />
        </div>
        {(p.consigne_gros ?? 0) > 0 ? null : <input type="hidden" name="casiers" value="0" />}
        <p className="flex items-center justify-between gap-3 rounded-xl bg-or-50 px-4 py-3 text-sm font-semibold text-or-800 ring-1 ring-inset ring-or-600/20 sm:col-span-2" data-a-rendre>
          {t("consigne.aRendre", { montant: fcfa(aRendre) })}
        </p>
        <div className="empty:hidden sm:col-span-2"><Message etat={etat} /></div>
        <div className="sm:col-span-2"><BoutonEnvoi className="btn w-full">{t("consigne.rembourser")}</BoutonEnvoi></div>
      </Formulaire>
    </section>
  );
}
