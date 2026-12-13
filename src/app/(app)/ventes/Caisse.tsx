"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { enregistrerVente } from "../../actions/ventes";
import { fcfa, MODES_PAIEMENT } from "@/lib/format";
import { useT } from "@/components/Langue";
import { texteStock, unitesDeStock, venteAuDetail, type Conditionnement } from "@/lib/unites";

export type ProduitCaisse = Conditionnement & { id: number; nom: string; prix_vente: number; stock: number; prix_vente_gros: number | null };
type P = ProduitCaisse;
type U = "detail" | "gros";
const cle = (id: number, u: U) => `${id}:${u}`;

export function Caisse({ produits }: { produits: P[] }) {
  const router = useRouter();
  const t = useT();
  // Panier : « id:unité » → quantité (le même produit peut être pris en sac ET au kg)
  const [panier, setPanier] = useState<Record<string, number>>({});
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

  const prixDe = (p: P, u: U) => (u === "gros" ? (p.prix_vente_gros ?? p.prix_vente * (p.contenance ?? 1)) : p.prix_vente);
  const lignes = Object.entries(panier)
    .map(([k, q]) => { const [id, u] = k.split(":"); return { p: parId.get(Number(id))!, u: u as U, q }; })
    .filter((l) => l.p);
  const total = lignes.reduce((t, l) => t + prixDe(l.p, l.u) * l.q, 0);

  /** Unités de stock déjà prises dans le panier pour ce produit (sacs convertis en kg). */
  const pris = (p: P, c: Record<string, number> = panier) =>
    unitesDeStock(p, c[cle(p.id, "gros")] ?? 0, "gros") + unitesDeStock(p, c[cle(p.id, "detail")] ?? 0, "detail");
  const peutAjouter = (p: P, u: U) => pris(p) + unitesDeStock(p, 1, u) <= p.stock;

  function ajuster(id: number, u: U, delta: number) {
    setRecu(null); setErreur(null);
    setPanier((c) => {
      const p = parId.get(id)!;
      const k = cle(id, u);
      const actuel = c[k] ?? 0;
      if (delta > 0 && pris(p, c) + unitesDeStock(p, delta, u) > p.stock) return c;
      const q = Math.max(0, actuel + delta);
      const n = { ...c };
      if (q === 0) delete n[k]; else n[k] = q;
      return n;
    });
  }

  const nomUnite = (p: P, u: U) => (venteAuDetail(p) ? (u === "gros" ? p.unite_gros : p.unite) : p.unite);

  function valider() {
    setErreur(null);
    demarrer(async () => {
      const r = await enregistrerVente({
        lignes: lignes.map((l) => ({ produitId: l.p.id, quantite: l.q, unite: l.u })),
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
            const dansPanier = pris(p);
            const restant = p.stock - dansPanier;
            const detail = venteAuDetail(p);
            const infoStock = <p className="text-xs text-gray-400">{p.stock === 0 ? t("commun.rupture") : t("caisse.stockDe", { n: texteStock(restant, p) })}</p>;
            if (!detail) {
              return (
                <button key={p.id} disabled={restant <= 0} onClick={() => ajuster(p.id, "detail", 1)}
                  className={`carte text-left transition hover:border-marque-500 disabled:opacity-40 ${dansPanier ? "border-marque-500 ring-2 ring-marque-100" : ""}`}>
                  <p className="font-medium leading-tight">{p.nom}</p>
                  <p className="mt-1 text-sm text-marque-700">{fcfa(p.prix_vente)}{p.unite ? ` / ${p.unite}` : ""}</p>
                  {infoStock}
                </button>
              );
            }
            return (
              <div key={p.id} className={`carte col-span-2 space-y-2 sm:col-span-1 ${restant <= 0 && !dansPanier ? "opacity-40" : ""} ${dansPanier ? "border-marque-500 ring-2 ring-marque-100" : ""}`}>
                <div>
                  <p className="font-medium leading-tight">{p.nom}</p>
                  {infoStock}
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {(["gros", "detail"] as const).map((u) => (
                    <button key={u} disabled={!peutAjouter(p, u)} onClick={() => ajuster(p.id, u, 1)}
                      className="btn-sec flex min-w-0 flex-col items-center gap-0 px-1 py-1.5 text-sm disabled:opacity-40">
                      <span className="max-w-full truncate font-semibold">+1 {nomUnite(p, u)}</span>
                      <span className="whitespace-nowrap text-xs text-marque-700">{fcfa(prixDe(p, u))}</span>
                    </button>
                  ))}
                </div>
              </div>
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
            {lignes.map(({ p, u, q }) => (
              <li key={cle(p.id, u)} className="flex items-center justify-between gap-2 py-2 text-sm">
                <div className="min-w-0">
                  <p className="truncate font-medium">{p.nom}{venteAuDetail(p) ? ` (${nomUnite(p, u)})` : ""}</p>
                  <p className="text-xs text-gray-500">{fcfa(prixDe(p, u))} × {q}{nomUnite(p, u) ? ` ${nomUnite(p, u)}` : ""}</p>
                </div>
                <div className="flex items-center gap-1">
                  <button className="btn-sec h-8 w-8 p-0" onClick={() => ajuster(p.id, u, -1)} aria-label="−">−</button>
                  <span className="w-6 text-center">{q}</span>
                  <button className="btn-sec h-8 w-8 p-0" onClick={() => ajuster(p.id, u, 1)} disabled={!peutAjouter(p, u)} aria-label="+">+</button>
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
