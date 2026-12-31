"use client";

import { useRef, useState, useTransition } from "react";
import { Check, LoaderCircle, X } from "lucide-react";
import { enregistrerProduit, reapprovisionner } from "../../actions/produits";
import { ImageProduit } from "@/components/ImageProduit";
import { Micro } from "@/components/Micro";
import { useT } from "@/components/Langue";
import { Message } from "@/components/ui";
import { comprendre, comprendreRajout, memeProduit, niveauDit, PRODUITS_COURANTS } from "@/lib/dictee";
import { aNiveauMoyen, estFractionnableParDefaut, nomNiveau, nomsProduit, texteStock, UNITES_COURANTES, venteAuDetail, type Niveau } from "@/lib/unites";
import type { Produit } from "./GestionProduits";

type Fiche = { nom: string; quantite: string; unite: string; achat: string; vente: string };
const VIDE: Fiche = { nom: "", quantite: "", unite: "", achat: "", vente: "" };
const txt = (n: number | undefined, avant: string) => (n === undefined ? avant : String(n));
const niveaux = (p: Produit): Niveau[] => (venteAuDetail(p) ? ["gros", ...(aNiveauMoyen(p) ? ["moyen" as const] : []), "detail"] : ["detail"]);

/**
 * Charger la boutique en parlant : on touche un produit courant (ou on dit son nom), on dit la quantité et les prix,
 * on vérifie, on enregistre, et on passe au suivant. Un produit déjà en boutique : la quantité s'ajoute au stock.
 */
export function AjoutVocal({ produits, fermer }: { produits: Produit[]; fermer: () => void }) {
  const t = useT();
  const [tout, setTout] = useState(false);
  const [fiche, setFiche] = useState<Fiche>(VIDE);
  const [connus, setConnus] = useState<Produit[]>([]); // produits de la boutique possibles (rajout de stock)
  const [niveau, setNiveau] = useState<Niveau | null>(null);
  const [montrer, setMontrer] = useState(false);
  const [etat, setEtat] = useState<Awaited<ReturnType<typeof enregistrerProduit>>>(undefined);
  const [enCours, demarrer] = useTransition();
  const zoneMicro = useRef<HTMLDivElement>(null);

  const changer = (c: Partial<Fiche>) => { setEtat(undefined); setFiche((f) => ({ ...f, ...c })); };
  const connu = connus.length === 1 ? connus[0] : null;
  const restants = PRODUITS_COURANTS.filter((c) => !produits.some((p) => memeProduit(p.nom, c.nom)));
  const visibles = tout ? restants : restants.slice(0, 12);

  function entendu(phrase: string) {
    setEtat(undefined); setMontrer(true);
    const d = comprendre(phrase);
    const rajout = comprendreRajout(phrase, produits);
    // Déjà en boutique : même nom, ou phrase sans prix qui cite un produit connu (« rajoute 5 sacs de riz »)
    const exacts = d.nom ? produits.filter((p) => nomsProduit(p).some((n) => memeProduit(n, d.nom!))) : [];
    const sansPrix = d.achat === undefined && d.vente === undefined;
    const trouves = exacts.length ? exacts : sansPrix ? rajout.produits : [];
    if (trouves.length) {
      setConnus(trouves);
      setNiveau(trouves.length === 1 ? niveauDit(trouves[0], d.unite) : null);
      setFiche({ nom: d.nom ?? trouves[0].nom, quantite: txt(d.quantite, ""), unite: d.unite ?? "", achat: txt(d.achat, ""), vente: txt(d.vente, "") });
      return;
    }
    // Un autre nom que celui de la fiche = un autre produit ; sinon la phrase complète la fiche en cours
    const nouveau = Boolean(d.nom) && !memeProduit(d.nom!, fiche.nom);
    if (nouveau || !connu) setConnus([]);
    if (connu && !nouveau && d.unite) setNiveau(niveauDit(connu, d.unite));
    const base = nouveau ? VIDE : fiche;
    setFiche({ nom: nouveau ? d.nom! : base.nom, quantite: txt(d.quantite, base.quantite), unite: d.unite ?? base.unite, achat: txt(d.achat, base.achat), vente: txt(d.vente, base.vente) });
  }

  function choisir(nom: string, unite: string) {
    setEtat(undefined); setConnus([]); setNiveau(null); setMontrer(true);
    setFiche({ ...VIDE, nom, unite });
    // Sur téléphone, le micro est sous la liste : on y amène le boutiquier
    zoneMicro.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function choisirConnu(p: Produit) { setConnus([p]); setNiveau(niveauDit(p, fiche.unite || undefined)); }

  const nombre = (s: string) => Number(s.replace(",", "."));
  const manque = connu
    ? [fiche.quantite.trim() ? "" : t("stock.quantite"), niveau ? "" : t("stock.uniteReappro")]
    : [fiche.nom.trim() ? "" : t("commun.nom"), fiche.quantite.trim() ? "" : t("stock.quantite"), fiche.achat.trim() ? "" : t("stock.colPrixAchat"), fiche.vente.trim() ? "" : t("stock.colPrixVente")];
  const manquants = manque.filter(Boolean);
  const perte = !connu && fiche.achat && fiche.vente && nombre(fiche.vente) < nombre(fiche.achat);

  function enregistrer() {
    demarrer(async () => {
      const fd = new FormData();
      let r;
      if (connu) {
        fd.set("id", String(connu.id)); fd.set("quantite", fiche.quantite); fd.set("unite", niveau!);
        r = await reapprovisionner(undefined, fd);
      } else {
        const q = nombre(fiche.quantite);
        fd.set("nom", fiche.nom.trim()); fd.set("unite", fiche.unite.trim());
        fd.set("prixAchat", String(nombre(fiche.achat))); fd.set("prixVente", String(nombre(fiche.vente)));
        fd.set("stock", String(q)); fd.set("seuilAlerte", "5");
        if (estFractionnableParDefaut(fiche.unite)) fd.set("fractionnable", "on");
        r = await enregistrerProduit(undefined, fd);
      }
      if (r?.ok) { setFiche(VIDE); setConnus([]); setNiveau(null); setMontrer(false); }
      setEtat(r);
    });
  }

  const champ = (cle: keyof Fiche, libelle: string, chiffres = false) => (
    <label className="block">
      <span className="etiquette">{libelle}</span>
      <input className={`champ ${chiffres ? "montant" : ""}`} value={fiche[cle]} inputMode={chiffres ? "decimal" : "text"} maxLength={cle === "nom" ? 120 : 20}
        list={cle === "unite" ? "unites-voix" : undefined}
        onChange={(e) => changer({ [cle]: chiffres ? e.target.value.replace(/[^\d.,]/g, "") : e.target.value })} />
    </label>
  );
  const unite = fiche.unite.trim();

  return (
    <section className="carte space-y-6 border-marque-200 p-5 shadow-levee ring-4 ring-marque-500/5 sm:p-7">
      <div className="flex items-center justify-between gap-3">
        <h2 className="font-display text-xl font-semibold tracking-titre">{t("voix.charger")}</h2>
        <button type="button" className="btn-icone" onClick={fermer} aria-label={t("commun.fermer")}><X size={18} aria-hidden /></button>
      </div>
      {etat?.ok && <Message etat={etat} />}

      {visibles.length > 0 && (
        <div className="space-y-3">
          <p className="font-semibold text-encre-900">{t("voix.choisir")}</p>
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 lg:grid-cols-6">
            {visibles.map((c) => (
              <button key={c.nom} type="button" onClick={() => choisir(c.nom, c.unite)} aria-pressed={fiche.nom === c.nom}
                className={`flex flex-col items-center gap-1.5 rounded-xl border p-2.5 text-center transition active:translate-y-px ${fiche.nom === c.nom ? "border-marque-600 bg-marque-50 ring-4 ring-marque-500/10" : "border-encre-200 bg-white hover:border-marque-300"}`}>
                <ImageProduit p={{ id: 0, nom: c.nom }} taille={40} />
                <span className="text-xs font-semibold leading-tight text-encre-800">{c.nom}</span>
              </button>
            ))}
          </div>
          {!tout && restants.length > 12 && <button type="button" className="btn-fantome" onClick={() => setTout(true)}>{t("voix.toutVoir")}</button>}
        </div>
      )}

      <div ref={zoneMicro} className="scroll-mt-24 space-y-3">
        <p className="font-semibold text-encre-900">{t("voix.dire")}</p>
        <Micro surPhrase={entendu} exemple={t("voix.exempleNom", { nom: fiche.nom || "Riz", unite: !unite ? "sacs" : unite === "kg" || /[sx]$/.test(unite) ? unite : unite + (unite.endsWith("eau") ? "x" : "s") })} />
      </div>

      {montrer && (
        <div className="space-y-4 rounded-2xl bg-encre-50 p-4">
          <p className="font-semibold text-encre-900">{t("voix.compris")}</p>
          {connus.length > 1 ? (
            <div className="space-y-2">
              <p className="text-sm font-semibold text-or-800">{t("voix.quel")}</p>
              <div className="flex flex-wrap gap-2">
                {connus.map((p) => <button key={p.id} type="button" className="btn-sec py-2 text-sm" onClick={() => choisirConnu(p)}>{p.nom}</button>)}
              </div>
            </div>
          ) : connu ? (
            <>
              <div className="flex items-center gap-3">
                <ImageProduit p={connu} taille={48} />
                <p className="text-sm leading-relaxed text-encre-700">{t("voix.existe", { nom: connu.nom, stock: texteStock(connu.stock, connu) })}</p>
              </div>
              <div className="grid items-end gap-3 sm:grid-cols-2">
                {champ("quantite", t("stock.quantite"), true)}
                <div className="flex flex-wrap gap-2">
                  {niveaux(connu).map((n) => (
                    <button key={n} type="button" aria-pressed={niveau === n} onClick={() => setNiveau(n)}
                      className={`rounded-xl border px-3.5 py-2.5 text-sm font-semibold ${niveau === n ? "border-marque-600 bg-marque-50 text-marque-800" : "border-encre-200 bg-white text-encre-600"}`}>
                      {nomNiveau(connu, n) || "pièce"}
                    </button>
                  ))}
                </div>
              </div>
            </>
          ) : (
            <div className="grid grid-cols-2 items-end gap-3">
              <div className="col-span-2">{champ("nom", t("commun.nom"))}</div>
              {champ("quantite", t("stock.quantite"), true)}
              {champ("unite", t("voix.unite"))}
              {champ("achat", unite ? t("stock.prixAchatGros", { gros: unite }) : t("stock.prixAchat"), true)}
              {champ("vente", unite ? t("stock.prixVenteGros", { gros: unite }) : t("stock.prixVente"), true)}
              <datalist id="unites-voix">{UNITES_COURANTES.map((u) => <option key={u} value={u} />)}</datalist>
            </div>
          )}
          {connus.length > 0 && !produits.some((p) => memeProduit(p.nom, fiche.nom)) && (
            <button type="button" className="btn-fantome" onClick={() => { setConnus([]); setNiveau(null); }}>{t("voix.nouveau")}</button>
          )}
          {perte && <p className="bandeau-alerte">{t("voix.perte")}</p>}
          {manquants.length > 0 && connus.length <= 1 && <p className="text-sm text-or-800">{t("voix.manque", { liste: manquants.join(", ").toLowerCase() })}</p>}
          {etat?.erreur && <Message etat={etat} />}
          <div className="flex gap-2">
            <button type="button" className="btn-sec" onClick={() => { setMontrer(false); setFiche(VIDE); setConnus([]); setEtat(undefined); }}>{t("commun.annuler")}</button>
            <button type="button" className="btn flex-1 py-3.5 text-base" disabled={enCours || manquants.length > 0 || connus.length > 1} onClick={enregistrer}>
              {enCours ? <LoaderCircle size={18} className="animate-spin" aria-hidden /> : <Check size={20} strokeWidth={2.6} aria-hidden />}{connu ? t("voix.rajouter") : t("commun.enregistrer")}
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
