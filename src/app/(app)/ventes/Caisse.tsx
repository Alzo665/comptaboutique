"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { enregistrerVente } from "../../actions/ventes";
import { fcfa, MODES_PAIEMENT } from "@/lib/format";
import { useT } from "@/components/Langue";

type P = { id: number; nom: string; prix_vente: number; stock: number };

export function Caisse({ produits }: { produits: P[] }) {
  const router = useRouter();
  const t = useT();
  const [panier, setPanier] = useState<Record<number, number>>({});
  const [recherche, setRecherche] = useState("");
  const [mode, setMode] = useState("especes");
  const [client, setClient] = useState("");
  const [recu, setRecu] = useState<string | null>(null);
  const [erreur, setErreur] = useState<string | null>(null);
  const [enCours, demarrer] = useTransition();

  const parId = useMemo(() => new Map(produits.map((p) => [p.id, p])), [produits]);
  const visibles = useMemo(() => {
    const q = recherche.trim().toLowerCase();
    return produits.filter((p) => !q || p.nom.toLowerCase().includes(q));
  }, [produits, recherche]);

  const lignes = Object.entries(panier)
    .map(([id, q]) => ({ p: parId.get(Number(id))!, q }))
    .filter((l) => l.p);
  const total = lignes.reduce((t, l) => t + l.p.prix_vente * l.q, 0);

  function ajuster(id: number, delta: number) {
    setRecu(null); setErreur(null);
    setPanier((c) => {
      const p = parId.get(id)!;
      const q = Math.max(0, Math.min(p.stock, (c[id] ?? 0) + delta));
      const n = { ...c };
      if (q === 0) delete n[id]; else n[id] = q;
      return n;
    });
  }

  function valider() {
    setErreur(null);
    demarrer(async () => {
      const r = await enregistrerVente({
        lignes: lignes.map((l) => ({ produitId: l.p.id, quantite: l.q })),
        modePaiement: mode,
        client: client || undefined,
      });
      if (r.ok) {
        setRecu(t("caisse.recu", { id: r.venteId, total: fcfa(r.total) }) + (mode === "credit" ? t("caisse.ajouteeDettes") : ""));
        setPanier({}); setClient("");
        router.refresh();
      } else {
        setErreur(t(r.erreur, r.vars));
      }
    });
  }

  if (produits.length === 0) {
    return <p className="carte text-gray-500">{t("caisse.ajouterProduits")}</p>;
  }

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_360px]">
      <div className="space-y-3">
        <input className="champ" placeholder={t("commun.rechercherProduit")} value={recherche} onChange={(e) => setRecherche(e.target.value)} />
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {visibles.map((p) => {
            const dansPanier = panier[p.id] ?? 0;
            const epuise = p.stock - dansPanier <= 0;
            return (
              <button key={p.id} disabled={epuise} onClick={() => ajuster(p.id, 1)}
                className={`carte text-left transition hover:border-marque-500 disabled:opacity-40 ${dansPanier ? "border-marque-500 ring-2 ring-marque-100" : ""}`}>
                <p className="font-medium leading-tight">{p.nom}</p>
                <p className="mt-1 text-sm text-marque-700">{fcfa(p.prix_vente)}</p>
                <p className="text-xs text-gray-400">{p.stock === 0 ? t("commun.rupture") : t("caisse.stockDe", { n: p.stock })}</p>
              </button>
            );
          })}
        </div>
      </div>

      <aside className="carte h-fit space-y-3 lg:sticky lg:top-20">
        <h2 className="font-semibold">{t("caisse.panier")}</h2>
        {lignes.length === 0 ? (
          <p className="text-sm text-gray-500">{t("caisse.toucher")}</p>
        ) : (
          <ul className="divide-y divide-gray-100">
            {lignes.map(({ p, q }) => (
              <li key={p.id} className="flex items-center justify-between gap-2 py-2 text-sm">
                <div className="min-w-0">
                  <p className="truncate font-medium">{p.nom}</p>
                  <p className="text-xs text-gray-500">{fcfa(p.prix_vente)} × {q}</p>
                </div>
                <div className="flex items-center gap-1">
                  <button className="btn-sec h-8 w-8 p-0" onClick={() => ajuster(p.id, -1)}>−</button>
                  <span className="w-6 text-center">{q}</span>
                  <button className="btn-sec h-8 w-8 p-0" onClick={() => ajuster(p.id, 1)} disabled={q >= p.stock}>+</button>
                </div>
              </li>
            ))}
          </ul>
        )}
        <div className="flex items-center justify-between border-t pt-3 text-lg font-bold">
          <span>{t("commun.total")}</span><span>{fcfa(total)}</span>
        </div>
        <div>
          <label className="etiquette">{t("commun.paiement")}</label>
          <select className="champ" value={mode} onChange={(e) => setMode(e.target.value)}>
            {MODES_PAIEMENT.map((k) => <option key={k} value={k}>{t(`paiement.${k}`)}</option>)}
          </select>
        </div>
        <div>
          <label className="etiquette">{mode === "credit" ? t("caisse.clientCredit") : t("caisse.clientFacultatif")}</label>
          <input className="champ" value={client} onChange={(e) => setClient(e.target.value)} />
        </div>
        {erreur && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{erreur}</p>}
        {recu && <p className="rounded-lg bg-marque-50 px-3 py-2 text-sm text-marque-700">✅ {recu}</p>}
        <button className="btn w-full py-3 text-lg" disabled={lignes.length === 0 || enCours} onClick={valider}>
          {enCours ? t("caisse.enregistrement") : t("caisse.valider")}
        </button>
      </aside>
    </div>
  );
}
