"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { VenteVocale, type AjoutDit } from "./VenteVocale";
import { useHorsLigne } from "@/components/HorsLigne";
import { envoyerVente, nouvelleRef, type VenteEnAttente } from "@/lib/fileVentes";
import { MODES_PAIEMENT } from "@/lib/format";
import { useArgent } from "@/components/Devise";
import { useT } from "@/components/Langue";
import { ImageProduit } from "@/components/ImageProduit";
import { Vide } from "@/components/Page";
import { iconePaiement } from "@/components/Paiement";
import { BottleWine, CircleAlert, CircleCheck, CloudOff, Coins, LoaderCircle, Minus, PackageOpen, Plus, Search, ShoppingBasket, Trash2, X } from "lucide-react";
import Link from "next/link";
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

export function Caisse({ produits: produitsServeur, gerant }: { produits: P[]; gerant: boolean }) {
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
  const [enCours, setEnCours] = useState(false);
  const [gardee, setGardee] = useState(false); // dernière vente gardée sur le téléphone, pas encore envoyée
  const { file, garder, signalerReseau, rafraichirCopie } = useHorsLigne();
  // Les ventes pas encore envoyées ont déjà sorti leur marchandise
  const produits = useMemo(() => {
    if (file.length === 0) return produitsServeur;
    const sorti = new Map<number, number>();
    for (const v of file) for (const [id, q] of Object.entries(v.stock)) sorti.set(Number(id), (sorti.get(Number(id)) ?? 0) + q);
    return produitsServeur.map((p) => (sorti.has(p.id) ? { ...p, stock: Math.max(0, r3(p.stock - sorti.get(p.id)!)) } : p));
  }, [produitsServeur, file]);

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

  /** Articles compris à la voix : mis dans le panier s'il reste assez de stock. Rien n'est vendu avant « Valider la vente ». */
  function ajouterDits(dits: AjoutDit[]): string | null {
    reinit();
    let liste = panier;
    let probleme: string | null = null;
    dits.forEach((d, i) => {
      const p = parId.get(d.id)!;
      const q = d.montant != null ? r3(d.montant / Math.max(1, p.prix_vente)) : d.quantite;
      if (!(q > 0) || (d.montant == null && !Number.isInteger(q) && !(p.fractionnable && d.u === "detail"))) { probleme ??= t("err.virguleInterdite"); return; }
      if (!tient(p, d.u, q, liste)) { probleme ??= t("err.stockInsuffisant", { nom: p.nom, n: texteStock(Math.max(0, r3(p.stock - pris(p, liste))), p) }); return; }
      if (d.montant != null) { liste = [...liste, { cle: `${d.id}:m:${Date.now()}${i}`, id: d.id, u: "detail", quantite: q, montant: d.montant }]; return; }
      const cle = `${d.id}:${d.u}`;
      liste = liste.some((x) => x.cle === cle) ? liste.map((x) => (x.cle === cle ? { ...x, quantite: r3(x.quantite + q) } : x)) : [...liste, { cle, id: d.id, u: d.u, quantite: q }];
    });
    setPanier(liste);
    return probleme;
  }

  async function valider() {
    if (enCours) return;
    setErreur(null);
    const nomClient = client.trim() || undefined;
    if (mode === "credit" && !nomClient) { setErreur(t("err.clientCredit")); return; }
    const stock: Record<number, number> = {};
    for (const l of lignes) stock[l.id] = r3((stock[l.id] ?? 0) + unitesDeStock(parId.get(l.id)!, quantiteDe(l), l.u));
    const vente: VenteEnAttente = {
      ref: nouvelleRef(), date: Date.now(), modePaiement: mode, client: nomClient, total, consigne: totalConsigne, stock,
      lignes: lignes.map((l) => {
        const prixVu = prixDe(parId.get(l.id)!, l.u);
        return l.montant != null
          ? { produitId: l.id, quantite: quantiteDe(l), unite: l.u, montant: l.montant, prixVu }
          : { produitId: l.id, quantite: l.quantite, unite: l.u, videsRapportes: Boolean(vides[l.cle]), prixVu };
      }),
      articles: lignes.map((l) => { const p = parId.get(l.id)!; return `${p.nom}${venteAuDetail(p) ? ` (${nomUnite(p, l.u)})` : ""} × ${texteQte(quantiteDe(l))}`; }).join(", "),
    };
    const vider = () => { setPanier([]); setClient(""); setVides({}); };
    setEnCours(true);
    try {
      const r = navigator.onLine ? await envoyerVente(vente, false) : { type: "reseau" as const };
      if (r.type === "ok") {
        signalerReseau(true);
        setGardee(false);
        setRecu(t("caisse.recu", { id: r.venteId, total: fcfa(r.total) })
          + (r.consigne > 0 ? " " + t("consigne.recu", { montant: fcfa(r.consigne), total: fcfa(r.total + r.consigne) }) : "")
          + (mode === "credit" ? t("caisse.ajouteeDettes") : ""));
        vider();
        router.refresh();
        rafraichirCopie();
      } else if (r.type === "refus") {
        signalerReseau(true);
        setErreur(t(r.erreur, r.vars));
      } else {
        // Pas de réseau : la vente est gardée. Même « ref » : si le serveur l'avait déjà reçue, elle ne sera pas comptée deux fois.
        try { garder(vente); } catch { setErreur(t("horsligne.memoirePleine")); return; }
        if (r.type === "reseau") signalerReseau(false);
        setGardee(true);
        setRecu(t("horsligne.gardee", { total: fcfa(total + totalConsigne) }));
        vider();
      }
    } finally {
      setEnCours(false);
    }
  }

  if (produits.length === 0) {
    return (
      <div className="carte">
        <Vide icone={PackageOpen} texte={t("caisse.ajouterProduits")}
          action={gerant ? <Link href="/produits" className="btn"><Plus size={17} aria-hidden />{t("stock.ajouter")}</Link> : undefined} />
      </div>
    );
  }

  const nbArticles = lignes.length;

  return (
    <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_380px] lg:gap-6">
      <div className="space-y-4">
        <VenteVocale produits={produits} ajouter={ajouterDits} choisirMode={setMode} choisirClient={setClient} panierVide={lignes.length === 0} />
        <div className="relative">
          <Search size={18} className="pointer-events-none absolute start-3.5 top-1/2 -translate-y-1/2 text-encre-400" aria-hidden />
          <input className="champ py-3 ps-11" placeholder={t("commun.rechercherProduit")} value={recherche} onChange={(e) => setRecherche(e.target.value)} />
        </div>
        {visibles.length === 0 && <div className="carte"><Vide compact icone={Search} texte={t("commun.aucunResultat")} /></div>}
        <div className="grid grid-flow-row-dense grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
          {visibles.map((p) => {
            const dansPanier = pris(p);
            const restant = r3(p.stock - dansPanier);
            const detail = venteAuDetail(p);
            const epuise = p.stock <= 0;
            const infoStock = (
              <p className={`text-xs ${epuise ? "font-semibold text-red-600" : restant <= 0 ? "text-or-700" : "text-encre-400"}`}>
                {epuise ? t("commun.rupture") : t("caisse.stockDe", { n: texteStock(Math.max(0, restant), p) })}
              </p>
            );
            const choisi = dansPanier > 0 ? "border-marque-500 ring-4 ring-marque-500/10" : "";

            // Produit simple, vendu à l'unité : toute la carte est le bouton
            if (!detail && !p.fractionnable) {
              return (
                <button key={p.id} disabled={!tient(p, "detail", 1)} onClick={() => ajouter(p.id, "detail", 1)}
                  className={`carte group relative flex flex-col items-center gap-3 p-4 text-center transition hover:-translate-y-px hover:border-marque-300 hover:shadow-levee active:translate-y-0 disabled:pointer-events-none disabled:opacity-45 ${choisi}`}>
                  {dansPanier > 0 && (
                    <span key={dansPanier} className="surgit montant absolute end-2.5 top-2.5 flex h-6 min-w-6 items-center justify-center rounded-full bg-marque-600 px-1.5 text-xs font-semibold text-white">{texteQte(dansPanier)}</span>
                  )}
                  <ImageProduit p={p} taille={64} />
                  <div className="space-y-1">
                    <p className="line-clamp-2 text-sm font-semibold leading-snug text-encre-900">{p.nom}</p>
                    <p className="montant text-[0.9375rem] font-semibold text-marque-700">{fcfa(p.prix_vente)}{p.unite ? <span className="font-sans text-xs font-normal text-encre-400"> / {p.unite}</span> : null}</p>
                    {infoStock}
                  </div>
                </button>
              );
            }

            const ud = nomUnite(p, "detail");
            const boutons: { cle: string; haut: string; bas: string; q: number; u: U }[] = [];
            if (detail) boutons.push({ cle: "g", haut: `1 ${p.unite_gros}`, bas: fcfa(prixDe(p, "gros")), q: 1, u: "gros" });
            if (aNiveauMoyen(p)) boutons.push({ cle: "m", haut: `1 ${p.unite_moyen}`, bas: fcfa(prixDe(p, "moyen")), q: 1, u: "moyen" });
            boutons.push({ cle: "d", haut: `1 ${ud}`, bas: fcfa(p.prix_vente), q: 1, u: "detail" });
            if (p.fractionnable) {
              boutons.push({ cle: "demi", haut: `½ ${ud}`, bas: fcfa(Math.round(p.prix_vente / 2)), q: 0.5, u: "detail" });
              boutons.push({ cle: "quart", haut: `¼ ${ud}`, bas: fcfa(Math.round(p.prix_vente / 4)), q: 0.25, u: "detail" });
            }
            const montantOuvert = saisieMontant?.id === p.id;
            const valeurMontant = montantOuvert ? Number(saisieMontant.valeur) : 0;
            return (
              <div key={p.id} className={`carte col-span-2 space-y-3 p-4 ${restant <= 0 && !dansPanier ? "opacity-45" : ""} ${choisi}`}>
                <div className="flex items-center gap-3">
                  <ImageProduit p={p} taille={48} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold leading-snug text-encre-900">{p.nom}</p>
                    {infoStock}
                  </div>
                  {dansPanier > 0 && <span key={dansPanier} className="surgit montant badge-ok">{texteStock(dansPanier, p)}</span>}
                </div>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {boutons.map((b) => (
                    <button key={b.cle} disabled={!tient(p, b.u, b.q)} onClick={() => ajouter(p.id, b.u, b.q)}
                      className="group flex min-w-0 flex-col items-center gap-0.5 rounded-xl border border-encre-200 bg-white px-2 py-2 transition hover:border-marque-400 hover:bg-marque-50/60 active:translate-y-px disabled:pointer-events-none disabled:opacity-40">
                      <span className="flex max-w-full items-center gap-1 truncate text-sm font-semibold text-encre-800">
                        <Plus size={13} strokeWidth={2.6} className="shrink-0 text-marque-600" aria-hidden />{b.haut}
                      </span>
                      <span className="montant text-xs font-medium text-marque-700">{b.bas}</span>
                    </button>
                  ))}
                  {p.fractionnable && p.prix_vente > 0 && !montantOuvert && (
                    <button disabled={restant <= 0} onClick={() => { reinit(); setSaisieMontant({ id: p.id, valeur: "" }); }}
                      className="col-span-full flex items-center justify-center gap-1.5 rounded-xl border border-dashed border-or-300 bg-or-50/60 px-2 py-2 text-sm font-semibold text-or-800 transition hover:bg-or-50 disabled:opacity-40">
                      <Coins size={15} aria-hidden />{t("caisse.pourMontant")}
                    </button>
                  )}
                </div>
                {montantOuvert && (
                  <form className="space-y-2 rounded-xl bg-or-50/70 p-3 ring-1 ring-inset ring-or-600/15" onSubmit={(e) => { e.preventDefault(); ajouterMontant(p.id, valeurMontant); }}>
                    <label className="etiquette">{t("caisse.montantClient")}</label>
                    <div className="flex gap-2">
                      <input autoFocus type="number" inputMode="numeric" min={1} step={1} className="champ py-2" placeholder="100"
                        value={saisieMontant.valeur} onChange={(e) => setSaisieMontant({ id: p.id, valeur: e.target.value })} />
                      <button className="btn px-3.5 py-2 text-sm" disabled={!(valeurMontant > 0)}>{t("caisse.ajouter")}</button>
                      <button type="button" className="btn-icone h-auto w-10 border border-encre-200 bg-white" onClick={() => setSaisieMontant(null)} aria-label={t("commun.annuler")}><X size={17} aria-hidden /></button>
                    </div>
                    {valeurMontant > 0 && (
                      <p className="text-xs font-medium text-or-800">{t("caisse.servir", { q: texteQte(r3(valeurMontant / p.prix_vente)), u: ud || "" })}</p>
                    )}
                  </form>
                )}
              </div>
            );
          })}
        </div>
      </div>

      <aside id="panier" className="scroll-mt-24 overflow-hidden rounded-2xl border border-encre-200/80 bg-white shadow-levee lg:sticky lg:top-24">
        <div className="flex items-center justify-between gap-3 border-b border-encre-100 px-5 py-4">
          <h2 className="flex items-center gap-2.5 font-semibold text-encre-950">
            <ShoppingBasket size={19} className="text-marque-700" aria-hidden />{t("caisse.panier")}
          </h2>
          {nbArticles > 0 && <span key={nbArticles} className="surgit montant badge-neutre">{nbArticles}</span>}
        </div>
        <div className="space-y-5 p-5">
          {lignes.length === 0 ? (
            <Vide compact icone={ShoppingBasket} texte={t("caisse.toucher")} />
          ) : (
            <ul className="barre-defilement-fine -mx-1 max-h-[28rem] divide-y divide-encre-100 overflow-y-auto px-1">
              {lignes.map((l) => {
                const p = parId.get(l.id)!;
                const u = nomUnite(p, l.u);
                const nom = `${p.nom}${venteAuDetail(p) ? ` (${u})` : ""}`;
                if (l.montant != null) {
                  return (
                    <li key={l.cle} className="ajoute flex items-center gap-3 rounded-lg py-3">
                      <ImageProduit p={p} taille={36} />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-encre-900">{nom}</p>
                        <p className="montant text-xs text-encre-500">{t("caisse.ligneMontant", { montant: fcfa(l.montant), q: texteQte(quantiteDe(l)), u: u || "" })}</p>
                      </div>
                      <button className="btn-icone text-encre-400 hover:bg-red-50 hover:text-red-600" title={t("caisse.retirer")} aria-label={t("caisse.retirer")}
                        onClick={() => { reinit(); setPanier((x) => x.filter((y) => y.cle !== l.cle)); }}><Trash2 size={16} aria-hidden /></button>
                    </li>
                  );
                }
                const fraction = p.fractionnable && l.u === "detail";
                const cons = consigneDe(l);
                return (
                  <li key={l.cle} className="ajoute space-y-2 rounded-lg py-3">
                    <div className="flex items-center gap-3">
                      <ImageProduit p={p} taille={36} />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-encre-900">{nom}</p>
                        <p className="montant text-xs text-encre-500">{fcfa(prixDe(p, l.u))} × {texteQte(l.quantite)}{u ? ` ${u}` : ""}</p>
                      </div>
                    </div>
                    <div className="flex items-center justify-between gap-3 ps-12">
                      <div className="inline-flex items-center rounded-xl border border-encre-200 bg-encre-50/60 p-0.5">
                        <button className="flex h-8 w-8 items-center justify-center rounded-lg text-encre-600 transition hover:bg-white hover:text-encre-900" onClick={() => changerQuantite(l.cle, l.quantite - 1)} aria-label="moins"><Minus size={15} strokeWidth={2.4} aria-hidden /></button>
                        {fraction ? (
                          <input type="number" min={0} step="any" inputMode="decimal" aria-label={t("stock.qte")}
                            className="montant h-8 w-14 rounded-lg border-0 bg-white text-center text-sm font-semibold outline-none focus:ring-2 focus:ring-marque-500/30" defaultValue={l.quantite} key={l.quantite}
                            onBlur={(e) => { const v = Number(e.target.value.replace(",", ".")); if (Number.isFinite(v)) changerQuantite(l.cle, v); }} />
                        ) : (
                          <span className="montant w-9 text-center text-sm font-semibold">{texteQte(l.quantite)}</span>
                        )}
                        <button className="flex h-8 w-8 items-center justify-center rounded-lg text-encre-600 transition hover:bg-white hover:text-encre-900 disabled:opacity-35" onClick={() => changerQuantite(l.cle, l.quantite + 1)} disabled={!tient(p, l.u, 1)} aria-label="plus"><Plus size={15} strokeWidth={2.4} aria-hidden /></button>
                      </div>
                      <p className="montant text-[0.9375rem] font-semibold">{fcfa(montantDe(l))}</p>
                    </div>
                    {cons.montant > 0 && (
                      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5 rounded-xl bg-or-50 px-3 py-2 text-xs text-or-800 ring-1 ring-inset ring-or-600/15">
                        <span className={`inline-flex items-center gap-1.5 ${vides[l.cle] ? "line-through opacity-60" : ""}`}>
                          <BottleWine size={14} aria-hidden />{t("consigne.ligne", { montant: fcfa(cons.montant), detail: texteVides(cons.bouteilles, cons.casiers) })}
                        </span>
                        <label className="flex cursor-pointer items-center gap-1.5 font-semibold">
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

          <div className="space-y-2 rounded-2xl bg-encre-50 p-4">
            {totalConsigne > 0 && (
              <>
                <div className="flex items-center justify-between text-sm text-encre-600"><span>{t("consigne.articles")}</span><span className="montant">{fcfa(total)}</span></div>
                <div className="flex items-center justify-between text-sm text-or-700"><span>{t("consigne.titre")}</span><span className="montant">+ {fcfa(totalConsigne)}</span></div>
              </>
            )}
            <div className="flex items-baseline justify-between gap-3" data-total-a-payer={totalConsigne > 0 ? "" : undefined}>
              <span className="text-sm font-semibold text-encre-700">{totalConsigne > 0 ? t("consigne.aPayer") : t("commun.total")}</span>
              <span key={total + totalConsigne} className="total-change montant text-[1.875rem] font-semibold leading-none text-encre-950">{fcfa(total + totalConsigne)}</span>
            </div>
          </div>

          <div>
            <p className="etiquette">{t("commun.paiement")}</p>
            <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label={t("commun.paiement")}>
              {MODES_PAIEMENT.map((k) => {
                const Icone = iconePaiement(k);
                const sel = mode === k;
                return (
                  <button key={k} type="button" role="radio" aria-checked={sel} onClick={() => setMode(k)}
                    className={`flex items-center gap-2 rounded-xl border px-3 py-2.5 text-sm font-semibold transition ${sel
                      ? "border-marque-600 bg-marque-50 text-marque-800 ring-4 ring-marque-500/10"
                      : "border-encre-200 bg-white text-encre-600 hover:border-encre-300"}`}>
                    <Icone size={16} strokeWidth={2} aria-hidden /><span className="truncate">{t(`paiement.${k}`)}</span>
                  </button>
                );
              })}
            </div>
          </div>
          <div>
            <label className="etiquette" htmlFor="client-caisse">{mode === "credit" ? t("caisse.clientCredit") : t("caisse.clientFacultatif")}</label>
            <input id="client-caisse" className="champ" value={client} onChange={(e) => setClient(e.target.value)} />
          </div>
          {erreur && <p role="alert" className="refuse bandeau-danger"><CircleAlert size={18} className="mt-px shrink-0" aria-hidden />{erreur}</p>}
          {recu && (
            <p role="status" className={`entree ${gardee ? "bandeau-alerte" : "bandeau-ok"}`}>
              {gardee ? <CloudOff size={18} className="mt-px shrink-0" aria-hidden /> : <CircleCheck size={18} className="surgit mt-px shrink-0" aria-hidden />}{recu}
            </p>
          )}
          <button className="btn w-full py-3.5 text-base" disabled={lignes.length === 0 || enCours} onClick={valider}>
            {enCours ? <><LoaderCircle size={18} className="animate-spin" aria-hidden />{t("caisse.enregistrement")}</> : t("caisse.valider")}
          </button>
        </div>
      </aside>

      {/* Téléphone : résumé du panier toujours visible au-dessus de la barre de navigation */}
      {nbArticles > 0 && (
        <a href="#panier" className="barre-monte fixed inset-x-3 bottom-[calc(4.75rem+env(safe-area-inset-bottom))] z-20 flex items-center gap-3 rounded-2xl bg-marque-950 px-4 py-3 text-white shadow-[0_16px_40px_-12px_rgba(6,38,25,0.6)] lg:hidden">
          <span className="relative flex h-10 w-10 items-center justify-center rounded-xl bg-white/10">
            <ShoppingBasket size={19} aria-hidden />
            <span key={nbArticles} className="surgit montant absolute -end-1.5 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-or-400 px-1 text-[0.6875rem] font-bold text-marque-950">{nbArticles}</span>
          </span>
          <span className="flex-1">
            <span className="block text-xs text-marque-100/70">{totalConsigne > 0 ? t("consigne.aPayer") : t("commun.total")}</span>
            <span key={total + totalConsigne} className="total-change montant !block !origin-left text-lg rtl:!origin-right font-semibold leading-tight">{fcfa(total + totalConsigne)}</span>
          </span>
          <span className="rounded-xl bg-white px-3.5 py-2 text-sm font-semibold text-marque-900">{t("caisse.panier")}</span>
        </a>
      )}
    </div>
  );
}
