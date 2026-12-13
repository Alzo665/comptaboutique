"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { enregistrerVente } from "../../actions/ventes";
import { MODES_PAIEMENT } from "@/lib/format";
import { useArgent } from "@/components/Devise";
import { useT } from "@/components/Langue";
import { ImageProduit } from "@/components/ImageProduit";
import { aNiveauMoyen, consigneLigne, nomNiveau, prixNiveau, r3, texteQte, texteStock, unitesDeStock, venteAuDetail, type Conditionnement, type Niveau } from "@/lib/unites";

export type ProduitCaisse = Conditionnement & {
  id: number; nom: string; prix_vente: number; stock: number; prix_vente_gros: number | null; fractionnable: boolean;
  prix_vente_moyen: number | null; consigne: number | null; consigne_gros: number | null;
  icone: string | null; photo_v: number;
};
type P = ProduitCaisse;
type U = Niveau;

/**
 * Ligne du panier. Le même produit peut apparaître plusieurs fois : en sac, au kg, et « pour 100 F ».
 * - quantite : nombre d'unités (sac ou kg), à virgule possible pour un produit vendu en fractions ;
 * - montant : vente « pour X F », la quantité servie en découle (montant ÷ prix du kg).
 */
type Ligne = { cle: string; id: number; u: U; quantite: number; montant?: number };

export function Caisse({ produits }: { produits: P[] }) {
  const fcfa = useArgent();
  const router = useRouter();
  const t = useT();
  const [panier, setPanier] = useState<Ligne[]>([]);
  const [recherche, setRecherche] = useState("");
  const [mode, setMode] = useState("especes");
  const [client, setClient] = useState("");
  const [recu, setRecu] = useState<string | null>(null);
  const [erreur, setErreur] = useState<string | null>(null);
  const [saisieMontant, setSaisieMontant] = useState<{ id: number; valeur: string } | null>(null);
  // Lignes dont le client a rapporté les vides (pas de consigne à payer)
  const [vides, setVides] = useState<Record<string, boolean>>({});
  const [enCours, demarrer] = useTransition();

  const parId = useMemo(() => new Map(produits.map((p) => [p.id, p])), [produits]);
  const visibles = useMemo(() => {
    const q = recherche.trim().toLowerCase();
    return produits.filter((p) => !q || p.nom.toLowerCase().includes(q));
  }, [produits, recherche]);

  const prixDe = (p: P, u: U) => prixNiveau(p, u);
  /** Quantité servie (montant converti en kg). */
  const quantiteDe = (l: Ligne) => (l.montant != null ? r3(l.montant / Math.max(1, prixDe(parId.get(l.id)!, "detail"))) : l.quantite);
  const montantDe = (l: Ligne) => (l.montant ?? Math.round(prixDe(parId.get(l.id)!, l.u) * l.quantite));
  const lignes = panier.filter((l) => parId.has(l.id));
  const total = lignes.reduce((s, l) => s + montantDe(l), 0);
  /** Consigne de la ligne (bouteilles + casiers), qu'elle soit due ou non. */
  const consigneDe = (l: Ligne) => (l.montant != null ? { bouteilles: 0, casiers: 0, montant: 0 } : consigneLigne(parId.get(l.id)!, l.quantite, l.u));
  const totalConsigne = lignes.reduce((s, l) => s + (vides[l.cle] ? 0 : consigneDe(l).montant), 0);

  /** Unités de stock prises dans le panier pour ce produit (sacs convertis en kg), en excluant éventuellement une ligne. */
  const pris = (p: P, liste: Ligne[] = panier, sauf?: string) =>
    r3(liste.filter((l) => l.id === p.id && l.cle !== sauf).reduce((s, l) => s + unitesDeStock(p, quantiteDe(l), l.u), 0));
  const tient = (p: P, u: U, q: number, liste: Ligne[] = panier, sauf?: string) => pris(p, liste, sauf) + unitesDeStock(p, q, u) <= r3(p.stock) + 1e-9;

  const nomUnite = (p: P, u: U) => nomNiveau(p, u);
  const texteVides = (b: number, c: number) =>
    [b > 0 ? t("consigne.nBouteilles", { n: b }) : "", c > 0 ? t("consigne.nCasiers", { n: c }) : ""].filter(Boolean).join(" + ");
  const reinit = () => { setRecu(null); setErreur(null); };

  /** Ajoute une quantité (1, ½, ¼) à la ligne « produit + unité » sans montant. */
  function ajouter(id: number, u: U, q: number) {
    reinit();
    setPanier((liste) => {
      const p = parId.get(id)!;
      if (!tient(p, u, q, liste)) return liste;
      const cle = `${id}:${u}`;
      const l = liste.find((x) => x.cle === cle);
      return l ? liste.map((x) => (x.cle === cle ? { ...x, quantite: r3(x.quantite + q) } : x)) : [...liste, { cle, id, u, quantite: q }];
    });
  }

  /** Change la quantité d'une ligne (boutons − / + ou saisie directe). */
  function changerQuantite(cle: string, q: number) {
    reinit();
    setPanier((liste) => {
      const l = liste.find((x) => x.cle === cle);
      if (!l) return liste;
      const p = parId.get(l.id)!;
      const nq = r3(Math.max(0, q));
      if (nq === 0) return liste.filter((x) => x.cle !== cle);
      if (!p.fractionnable && !Number.isInteger(nq)) return liste;
      if (!tient(p, l.u, nq, liste, cle)) return liste;
      return liste.map((x) => (x.cle === cle ? { ...x, quantite: nq } : x));
    });
  }

  /** Vente « pour X F » : une ligne à part par montant. */
  function ajouterMontant(id: number, montant: number) {
    const p = parId.get(id)!;
    if (!Number.isInteger(montant) || montant <= 0) { setErreur(t("caisse.montantInvalide")); return; }
    const q = r3(montant / Math.max(1, p.prix_vente));
    if (q <= 0) { setErreur(t("caisse.montantTropPetit")); return; }
    if (!tient(p, "detail", q)) { setErreur(t("err.stockInsuffisant", { nom: p.nom, n: texteStock(r3(p.stock - pris(p)), p) })); return; }
    reinit();
    setPanier((liste) => [...liste, { cle: `${id}:m:${Date.now()}`, id, u: "detail", quantite: q, montant }]);
    setSaisieMontant(null);
  }

  function valider() {
    setErreur(null);
    demarrer(async () => {
      const r = await enregistrerVente({
        lignes: lignes.map((l) => (l.montant != null
          ? { produitId: l.id, quantite: quantiteDe(l), unite: l.u, montant: l.montant }
          : { produitId: l.id, quantite: l.quantite, unite: l.u, videsRapportes: Boolean(vides[l.cle]) })),
        modePaiement: mode,
        client: client || undefined,
      });
      if (r.ok) {
        setRecu(t("caisse.recu", { id: r.venteId, total: fcfa(r.total) })
          + (r.consigne > 0 ? " " + t("consigne.recu", { montant: fcfa(r.consigne), total: fcfa(r.total + r.consigne) }) : "")
          + (mode === "credit" ? t("caisse.ajouteeDettes") : ""));
        setPanier([]); setClient(""); setVides({});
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
            const restant = r3(p.stock - dansPanier);
            const detail = venteAuDetail(p);
            const infoStock = <p className="text-xs text-gray-400">{p.stock <= 0 ? t("commun.rupture") : t("caisse.stockDe", { n: texteStock(Math.max(0, restant), p) })}</p>;

            // Produit simple, vendu à l'unité : toute la carte est le bouton
            if (!detail && !p.fractionnable) {
              return (
                <button key={p.id} disabled={!tient(p, "detail", 1)} onClick={() => ajouter(p.id, "detail", 1)}
                  className={`carte flex flex-col items-center gap-1 p-3 text-center transition hover:border-marque-500 disabled:opacity-40 ${dansPanier ? "border-marque-500 ring-2 ring-marque-100" : ""}`}>
                  <ImageProduit p={p} taille={72} />
                  <p className="font-medium leading-tight">{p.nom}</p>
                  <p className="mt-1 text-sm text-marque-700">{fcfa(p.prix_vente)}{p.unite ? ` / ${p.unite}` : ""}</p>
                  {infoStock}
                </button>
              );
            }

            const ud = nomUnite(p, "detail");
            const boutons: { cle: string; haut: string; bas: string; q: number; u: U }[] = [];
            if (detail) boutons.push({ cle: "g", haut: `+1 ${p.unite_gros}`, bas: fcfa(prixDe(p, "gros")), q: 1, u: "gros" });
            if (aNiveauMoyen(p)) boutons.push({ cle: "m", haut: `+1 ${p.unite_moyen}`, bas: fcfa(prixDe(p, "moyen")), q: 1, u: "moyen" });
            boutons.push({ cle: "d", haut: `+1 ${ud}`, bas: fcfa(p.prix_vente), q: 1, u: "detail" });
            if (p.fractionnable) {
              boutons.push({ cle: "demi", haut: `+½ ${ud}`, bas: fcfa(Math.round(p.prix_vente / 2)), q: 0.5, u: "detail" });
              boutons.push({ cle: "quart", haut: `+¼ ${ud}`, bas: fcfa(Math.round(p.prix_vente / 4)), q: 0.25, u: "detail" });
            }
            const montantOuvert = saisieMontant?.id === p.id;
            const valeurMontant = montantOuvert ? Number(saisieMontant.valeur) : 0;
            return (
              <div key={p.id} className={`carte col-span-2 space-y-2 sm:col-span-1 ${restant <= 0 && !dansPanier ? "opacity-40" : ""} ${dansPanier ? "border-marque-500 ring-2 ring-marque-100" : ""}`}>
                <div className="flex items-center gap-3">
                  <ImageProduit p={p} taille={56} />
                  <div className="min-w-0">
                    <p className="font-medium leading-tight">{p.nom}</p>
                    {infoStock}
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {boutons.map((b) => (
                    <button key={b.cle} disabled={!tient(p, b.u, b.q)} onClick={() => ajouter(p.id, b.u, b.q)}
                      className="btn-sec flex min-w-0 flex-col items-center gap-0 px-1 py-1.5 text-sm disabled:opacity-40">
                      <span className="max-w-full truncate font-semibold">{b.haut}</span>
                      <span className="whitespace-nowrap text-xs text-marque-700">{b.bas}</span>
                    </button>
                  ))}
                  {p.fractionnable && p.prix_vente > 0 && !montantOuvert && (
                    <button disabled={restant <= 0} onClick={() => { reinit(); setSaisieMontant({ id: p.id, valeur: "" }); }}
                      className="btn-sec col-span-2 px-1 py-1.5 text-sm font-semibold disabled:opacity-40">
                      💰 {t("caisse.pourMontant")}
                    </button>
                  )}
                </div>
                {montantOuvert && (
                  <form className="space-y-1" onSubmit={(e) => { e.preventDefault(); ajouterMontant(p.id, valeurMontant); }}>
                    <label className="etiquette text-xs">{t("caisse.montantClient")}</label>
                    <div className="flex gap-1">
                      <input autoFocus type="number" inputMode="numeric" min={1} step={1} className="champ px-2 py-1" placeholder="100"
                        value={saisieMontant.valeur} onChange={(e) => setSaisieMontant({ id: p.id, valeur: e.target.value })} />
                      <button className="btn px-3 py-1 text-sm" disabled={!(valeurMontant > 0)}>{t("caisse.ajouter")}</button>
                      <button type="button" className="btn-sec px-2 py-1 text-sm" onClick={() => setSaisieMontant(null)} aria-label={t("commun.annuler")}>✕</button>
                    </div>
                    {valeurMontant > 0 && (
                      <p className="text-xs text-gray-600">{t("caisse.servir", { q: texteQte(r3(valeurMontant / p.prix_vente)), u: ud || "" })}</p>
                    )}
                  </form>
                )}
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
            {lignes.map((l) => {
              const p = parId.get(l.id)!;
              const u = nomUnite(p, l.u);
              const nom = `${p.nom}${venteAuDetail(p) ? ` (${u})` : ""}`;
              if (l.montant != null) {
                return (
                  <li key={l.cle} className="flex items-center justify-between gap-2 py-2 text-sm">
                    <ImageProduit p={p} taille={32} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-medium">{nom}</p>
                      <p className="text-xs text-gray-500">{t("caisse.ligneMontant", { montant: fcfa(l.montant), q: texteQte(quantiteDe(l)), u: u || "" })}</p>
                    </div>
                    <button className="btn-sec h-8 px-2 text-xs text-red-600" onClick={() => { reinit(); setPanier((x) => x.filter((y) => y.cle !== l.cle)); }}>{t("caisse.retirer")}</button>
                  </li>
                );
              }
              const fraction = p.fractionnable && l.u === "detail";
              const cons = consigneDe(l);
              return (
                <li key={l.cle} className="py-2 text-sm">
                <div className="flex items-center justify-between gap-2">
                  <ImageProduit p={p} taille={32} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium">{nom}</p>
                    <p className="text-xs text-gray-500">{fcfa(prixDe(p, l.u))} × {texteQte(l.quantite)}{u ? ` ${u}` : ""} = {fcfa(montantDe(l))}</p>
                  </div>
                  <div className="flex items-center gap-1">
                    <button className="btn-sec h-8 w-8 p-0" onClick={() => changerQuantite(l.cle, l.quantite - 1)} aria-label="−">−</button>
                    {fraction ? (
                      <input type="number" min={0} step="any" inputMode="decimal" aria-label={t("stock.qte")}
                        className="champ h-8 w-16 px-1 text-center text-sm" defaultValue={l.quantite} key={l.quantite}
                        onBlur={(e) => { const v = Number(e.target.value.replace(",", ".")); if (Number.isFinite(v)) changerQuantite(l.cle, v); }} />
                    ) : (
                      <span className="w-8 text-center">{texteQte(l.quantite)}</span>
                    )}
                    <button className="btn-sec h-8 w-8 p-0" onClick={() => changerQuantite(l.cle, l.quantite + 1)} disabled={!tient(p, l.u, 1)} aria-label="+">+</button>
                  </div>
                </div>
                {cons.montant > 0 && (
                  <div className="mt-1 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 rounded-md bg-amber-50 px-2 py-1 text-xs text-amber-900">
                    <span className={vides[l.cle] ? "line-through opacity-60" : ""}>
                      🍾 {t("consigne.ligne", { montant: fcfa(cons.montant), detail: texteVides(cons.bouteilles, cons.casiers) })}
                    </span>
                    <label className="flex items-center gap-1 font-medium">
                      <input type="checkbox" className="h-4 w-4" checked={Boolean(vides[l.cle])}
                        onChange={(e) => { reinit(); setVides((v) => ({ ...v, [l.cle]: e.target.checked })); }} />
                      {t("consigne.videsRapportes")}
                    </label>
                  </div>
                )}
                </li>
              );
            })}
          </ul>
        )}
        {totalConsigne > 0 ? (
          <div className="space-y-1 border-t pt-3">
            <div className="flex items-center justify-between text-sm"><span>{t("consigne.articles")}</span><span>{fcfa(total)}</span></div>
            <div className="flex items-center justify-between text-sm text-amber-900"><span>{t("consigne.titre")}</span><span>+ {fcfa(totalConsigne)}</span></div>
            <div className="flex items-center justify-between text-lg font-bold" data-total-a-payer><span>{t("consigne.aPayer")}</span><span>{fcfa(total + totalConsigne)}</span></div>
          </div>
        ) : (
          <div className="flex items-center justify-between border-t pt-3 text-lg font-bold">
            <span>{t("commun.total")}</span><span>{fcfa(total)}</span>
          </div>
        )}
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
