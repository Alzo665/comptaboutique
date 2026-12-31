"use client";

import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { useT } from "@/components/Langue";
import type { Mesure } from "@/lib/unites";

type Ligne = { nom: string; parts: string; prix: string };
const MAX = 8;

/** Petites mesures du commerçant : « 1 verre = 50 F, 20 verres dans 1 kg ». Chaque mesure devient un bouton à la caisse. */
export function MesuresPerso({ initiales, unite }: { initiales: Mesure[]; unite: string }) {
  const t = useT();
  const [lignes, setLignes] = useState<Ligne[]>(initiales.map((m) => ({ nom: m.nom, parts: String(m.parts), prix: String(m.prix) })));
  const changer = (i: number, c: Partial<Ligne>) => setLignes((l) => l.map((x, k) => (k === i ? { ...x, ...c } : x)));
  const remplies = lignes.filter((l) => l.nom.trim() || l.parts || l.prix);
  return (
    <div className="space-y-3 rounded-2xl border border-or-200 bg-or-50/50 p-4 sm:col-span-2">
      <input type="hidden" name="mesures" value={JSON.stringify(remplies.map((l) => ({ nom: l.nom.trim(), parts: Number(l.parts.replace(",", ".")), prix: Number(l.prix) })))} />
      <div>
        <p className="font-semibold text-encre-900">{t("mesure.titre")}</p>
        <p className="mt-0.5 text-sm leading-relaxed text-encre-500">{t("mesure.aide")}</p>
      </div>
      {lignes.map((l, i) => (
        <div key={i} className="grid grid-cols-2 items-end gap-2 rounded-xl bg-white p-3 ring-1 ring-inset ring-encre-200 sm:grid-cols-[1fr_1fr_1fr_auto]">
          <label className="col-span-2 sm:col-span-1"><span className="etiquette">{t("mesure.nom")}</span>
            <input className="champ py-2" maxLength={20} value={l.nom} placeholder={t("mesure.exemple")} onChange={(e) => changer(i, { nom: e.target.value })} /></label>
          <label><span className="etiquette">{t("stock.contenance", { gros: unite, detail: l.nom.trim() || t("mesure.exemple") })}</span>
            <input className="champ py-2" inputMode="decimal" value={l.parts} placeholder="20" onChange={(e) => changer(i, { parts: e.target.value.replace(/[^\d.,]/g, "") })} /></label>
          <label><span className="etiquette">{t("mesure.prix", { nom: l.nom.trim() || t("mesure.exemple") })}</span>
            <input className="champ py-2" inputMode="numeric" value={l.prix} placeholder="50" onChange={(e) => changer(i, { prix: e.target.value.replace(/\D/g, "") })} /></label>
          <button type="button" className="btn-icone hover:bg-red-50 hover:text-red-600" aria-label={t("commun.supprimer")} onClick={() => setLignes((x) => x.filter((_, k) => k !== i))}><Trash2 size={16} aria-hidden /></button>
        </div>
      ))}
      {lignes.length < MAX && <button type="button" className="btn-sec py-2 text-sm" onClick={() => setLignes((l) => [...l, { nom: "", parts: "", prix: "" }])}><Plus size={16} aria-hidden />{t("mesure.ajouter")}</button>}
    </div>
  );
}
