"use client";

import { Fragment, useActionState, useEffect, useMemo, useRef, useState } from "react";
import { enregistrerProduit, reapprovisionner, archiverProduit } from "../../actions/produits";
import { BoutonEnvoi, Formulaire, Message } from "@/components/ui";
import { useArgent } from "@/components/Devise";
import { useT } from "@/components/Langue";
import { ImageProduit } from "@/components/ImageProduit";
import { Aide } from "@/components/Aide";
import { ChoixImage } from "./ChoixImage";
import { MesuresPerso } from "./MesuresPerso";
import { AjoutVocal } from "./AjoutVocal";
import { EnTetePage, Vide } from "@/components/Page";
import { Mic, PackageOpen, Pencil, Plus, Search, Trash2, X } from "lucide-react";
import { aNiveauMoyen, correspond, estFractionnableParDefaut, prixNiveau, texteStock, UNITES_COURANTES, venteAuDetail, type Conditionnement, type Mesure } from "@/lib/unites";

export type Produit = Conditionnement & {
  id: number; nom: string; categorie: string | null;
  prix_achat: number; prix_vente: number; stock: number; seuil_alerte: number;
  prix_achat_gros: number | null; prix_vente_gros: number | null; fractionnable: boolean; prix_vente_moyen: number | null;
  consigne: number | null; consigne_gros: number | null;
  icone: string | null; photo_v: number; autres_noms: string | null; mesures: Mesure[];
};

export function GestionProduits({ produits, valeurStock, ouvrirAjout = false }: { produits: Produit[]; valeurStock: number; ouvrirAjout?: boolean }) {
  const fcfa = useArgent();
  const [edition, setEdition] = useState<Produit | "nouveau" | null>(ouvrirAjout ? "nouveau" : null);
  const [vocal, setVocal] = useState(false);
  const [recherche, setRecherche] = useState("");
  const t = useT();

  const filtres = useMemo(() => {
    return produits.filter((p) => correspond(p, recherche));
  }, [produits, recherche]);

  return (
    <div className="space-y-6">
      <EnTetePage
        titre={t("stock.titre")}
        sousTitre={t("stock.resume", { n: produits.length, valeur: fcfa(valeurStock) })}
        action={
          <div className="flex flex-wrap gap-2">
            <button className="btn" onClick={() => { setEdition(null); setVocal(true); }}><Mic size={18} strokeWidth={2.4} aria-hidden />{t("voix.charger")}</button>
            <button className="btn-sec" onClick={() => { setVocal(false); setEdition("nouveau"); }}><Plus size={18} strokeWidth={2.4} aria-hidden />{t("stock.ajouter")}</button>
          </div>
        }
      />

      <Aide page="produits" />

      {vocal && <AjoutVocal produits={produits} fermer={() => setVocal(false)} />}

      {edition && (
        <FormProduit key={edition === "nouveau" ? "n" : edition.id}
          produit={edition === "nouveau" ? null : edition} fermer={() => setEdition(null)} />
      )}

      <div className="relative">
        <Search size={18} className="pointer-events-none absolute start-3.5 top-1/2 -translate-y-1/2 text-encre-400" aria-hidden />
        <input className="champ py-3 ps-11" placeholder={t("commun.rechercherProduit")} value={recherche} onChange={(e) => setRecherche(e.target.value)} />
      </div>

      {filtres.length === 0 ? (
        <div className="carte">
          {produits.length === 0
            ? <Vide icone={PackageOpen} texte={t("stock.premier")} action={<button className="btn" onClick={() => setEdition("nouveau")}><Plus size={17} aria-hidden />{t("stock.ajouter")}</button>} />
            : <Vide compact icone={Search} texte={t("commun.aucunResultat")} />}
        </div>
      ) : (
        <>
        {/* Téléphone : une carte par produit */}
        <ul className="space-y-3 md:hidden">
          {filtres.map((p) => <CarteProduit key={p.id} p={p} modifier={() => setEdition(p)} />)}
        </ul>
        <div className="carte hidden overflow-hidden p-0 md:block">
          <div className="overflow-x-auto">
            <table className="tableau">
              <thead>
                <tr><th className="ps-5">{t("stock.colProduit")}</th><th>{t("stock.colPrixAchat")}</th><th>{t("stock.colPrixVente")}</th><th>{t("stock.colStock")}</th><th className="pe-5 text-end">{t("stock.colActions")}</th></tr>
              </thead>
              <tbody>
                {filtres.map((p) => (
                  <LigneProduit key={p.id} p={p} modifier={() => setEdition(p)} />
                ))}
              </tbody>
            </table>
          </div>
        </div>
        </>
      )}
    </div>
  );
}

/** Version téléphone d'une ligne du stock. */
function CarteProduit({ p, modifier }: { p: Produit; modifier: () => void }) {
  const fcfa = useArgent();
  const [etat, action] = useActionState(reapprovisionner, undefined);
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => { if (etat?.ok) ref.current?.reset(); }, [etat]);
  const alerte = p.stock <= p.seuil_alerte;
  const detail = venteAuDetail(p);
  const t = useT();
  return (
    <li className="carte space-y-4 p-4">
      <div className="flex items-start gap-3">
        <ImageProduit p={p} taille={48} />
        <div className="min-w-0 flex-1">
          <p className="font-semibold leading-snug text-encre-900">{p.nom}</p>
          {(p.autres_noms || p.categorie) && <p className="text-xs text-encre-400">{[p.autres_noms, p.categorie].filter(Boolean).join(" · ")}</p>}
          <span className={`mt-2 ${p.stock === 0 ? "badge-danger" : alerte ? "badge-alerte" : "badge-ok"}`}>
            <span className={`h-1.5 w-1.5 rounded-full ${p.stock === 0 ? "bg-red-500" : alerte ? "bg-or-500" : "bg-marque-500"}`} />
            {texteStock(p.stock, p)}
          </span>
        </div>
        <div className="flex shrink-0 -me-1.5 -mt-1.5">
          <button className="btn-icone" onClick={modifier} aria-label={t("stock.modifier")}><Pencil size={16} aria-hidden /></button>
          <form action={archiverProduit} onSubmit={(e) => { if (!confirm(t("stock.confirmerRetrait", { nom: p.nom }))) e.preventDefault(); }}>
            <input type="hidden" name="id" value={p.id} />
            <button className="btn-icone hover:bg-red-50 hover:text-red-600" aria-label={t("stock.retirer")}><Trash2 size={16} aria-hidden /></button>
          </form>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3 rounded-xl bg-encre-50 p-3 text-sm">
        <div>
          <p className="text-xs text-encre-500">{t("stock.colPrixAchat")}</p>
          <p className="montant mt-0.5 text-encre-700">{detail ? fcfa(p.prix_achat_gros ?? p.prix_achat * p.contenance) : fcfa(p.prix_achat)}{(detail ? p.unite_gros : p.unite) ? <span className="font-sans text-xs text-encre-400"> / {detail ? p.unite_gros : p.unite}</span> : null}</p>
        </div>
        <div>
          <p className="text-xs text-encre-500">{t("stock.colPrixVente")}</p>
          {detail && <p className="montant mt-0.5 font-semibold">{fcfa(prixNiveau(p, "gros"))}<span className="font-sans text-xs font-normal text-encre-400"> / {p.unite_gros}</span></p>}
          <p className="montant mt-0.5 font-semibold">{fcfa(p.prix_vente)}{p.unite ? <span className="font-sans text-xs font-normal text-encre-400"> / {p.unite}</span> : null}</p>
        </div>
      </div>
      <Formulaire ref={ref} action={action} className="flex items-center gap-2">
        <input type="hidden" name="id" value={p.id} />
        <input name="quantite" type="number" min={0.001} step="any" inputMode="decimal" placeholder={t("stock.qte")} className="champ py-2" required />
        {detail && (
          <select name="unite" className="champ w-auto py-2" aria-label={t("stock.uniteReappro")}>
            <option value="gros">{p.unite_gros}</option>
            {aNiveauMoyen(p) && <option value="moyen">{p.unite_moyen}</option>}
            <option value="detail">{p.unite}</option>
          </select>
        )}
        <BoutonEnvoi className="btn shrink-0 py-2"><Plus size={16} strokeWidth={2.4} aria-hidden />{t("stock.plusStock")}</BoutonEnvoi>
      </Formulaire>
      {etat?.erreur && <p className="text-xs text-red-600">{t(etat.erreur, etat.vars)}</p>}
    </li>
  );
}

function LigneProduit({ p, modifier }: { p: Produit; modifier: () => void }) {
  const fcfa = useArgent();
  const [etat, action] = useActionState(reapprovisionner, undefined);
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => { if (etat?.ok) ref.current?.reset(); }, [etat]);
  const alerte = p.stock <= p.seuil_alerte;
  const detail = venteAuDetail(p);
  const t = useT();
  const par = (u: string) => (u ? ` / ${u}` : "");
  return (
    <tr>
      <td className="min-w-[14rem] ps-5">
        <div className="flex items-center gap-3">
          <ImageProduit p={p} taille={40} />
          <div className="min-w-0">
            <p className="font-semibold text-encre-900">{p.nom}</p>
            {(p.autres_noms || p.categorie) && <p className="text-xs text-encre-400">{[p.autres_noms, p.categorie].filter(Boolean).join(" · ")}</p>}
          </div>
        </div>
      </td>
      <td className="montant text-encre-600">
        {detail ? <>{fcfa(p.prix_achat_gros ?? p.prix_achat * p.contenance)}<span className="font-sans text-xs text-encre-400">{par(p.unite_gros)}</span></> : <>{fcfa(p.prix_achat)}<span className="font-sans text-xs text-encre-400">{par(p.unite)}</span></>}
      </td>
      <td className="montant space-y-0.5 font-semibold text-encre-900">
        {detail && <p>{fcfa(prixNiveau(p, "gros"))}<span className="font-sans text-xs font-normal text-encre-400">{par(p.unite_gros)}</span></p>}
        {aNiveauMoyen(p) && <p>{fcfa(prixNiveau(p, "moyen"))}<span className="font-sans text-xs font-normal text-encre-400">{par(p.unite_moyen!)}</span></p>}
        <p>{fcfa(p.prix_vente)}<span className="font-sans text-xs font-normal text-encre-400">{par(p.unite)}</span></p>
      </td>
      <td>
        <span className={p.stock === 0 ? "badge-danger" : alerte ? "badge-alerte" : "badge-ok"}>
          <span className={`h-1.5 w-1.5 rounded-full ${p.stock === 0 ? "bg-red-500" : alerte ? "bg-or-500" : "bg-marque-500"}`} />
          {texteStock(p.stock, p)}
        </span>
        {detail && <p className="mt-1.5 text-xs text-encre-400">
          {aNiveauMoyen(p)
            ? `${t("stock.contenanceCourte", { gros: p.unite_gros, n: p.contenance / p.contenance_moyen!, detail: p.unite_moyen! })} · ${t("stock.contenanceCourte", { gros: p.unite_moyen!, n: p.contenance_moyen!, detail: p.unite })}`
            : t("stock.contenanceCourte", { gros: p.unite_gros, n: p.contenance, detail: p.unite })}
        </p>}
        {etat?.erreur && <p className="mt-1 text-xs text-red-600">{t(etat.erreur, etat.vars)}</p>}
      </td>
      <td className="pe-5">
        <div className="flex items-center justify-end gap-1.5">
          <Formulaire ref={ref} action={action} className="flex items-center gap-1 rounded-xl border border-encre-200 bg-encre-50/60 p-1">
            <input type="hidden" name="id" value={p.id} />
            <input name="quantite" type="number" min={0.001} step="any" inputMode="decimal" placeholder={t("stock.qte")}
              className="h-8 w-16 rounded-lg border-0 bg-white px-2 text-sm shadow-carte outline-none focus:ring-2 focus:ring-marque-500/30" required />
            {detail && (
              <select name="unite" className="h-8 cursor-pointer rounded-lg border-0 bg-white px-1.5 text-sm shadow-carte outline-none" aria-label={t("stock.uniteReappro")}>
                <option value="gros">{p.unite_gros}</option>
                {aNiveauMoyen(p) && <option value="moyen">{p.unite_moyen}</option>}
                <option value="detail">{p.unite}</option>
              </select>
            )}
            <BoutonEnvoi className="inline-flex h-8 items-center gap-1 whitespace-nowrap rounded-lg bg-marque-600 px-2.5 text-xs font-semibold text-white transition hover:bg-marque-700 disabled:opacity-50">
              <Plus size={14} strokeWidth={2.6} aria-hidden />{t("stock.plusStock")}
            </BoutonEnvoi>
          </Formulaire>
          <button className="btn-icone" onClick={modifier} title={t("stock.modifier")} aria-label={t("stock.modifier")}><Pencil size={16} aria-hidden /></button>
          <form action={archiverProduit} onSubmit={(e) => { if (!confirm(t("stock.confirmerRetrait", { nom: p.nom }))) e.preventDefault(); }}>
            <input type="hidden" name="id" value={p.id} />
            <button className="btn-icone hover:bg-red-50 hover:text-red-600" title={t("stock.retirer")} aria-label={t("stock.retirer")}><Trash2 size={16} aria-hidden /></button>
          </form>
        </div>
      </td>
    </tr>
  );
}

function FormProduit({ produit, fermer }: { produit: Produit | null; fermer: () => void }) {
  const [etat, action] = useActionState(enregistrerProduit, undefined);
  useEffect(() => { if (etat?.ok) fermer(); }, [etat, fermer]);
  const t = useT();
  const avaitDetail = produit ? venteAuDetail(produit) : false;
  const [detail, setDetail] = useState(avaitDetail);
  const [uniteGros, setUniteGros] = useState(produit?.unite_gros ?? "");
  const [nomSaisi, setNomSaisi] = useState(produit?.nom ?? "");
  const [unite, setUnite] = useState(produit?.unite ?? "");
  // « Vendu en fractions » : coché d'office pour kg, litre, mètre… tant que le boutiquier n'y a pas touché
  const [fraction, setFraction] = useState(produit?.fractionnable ?? false);
  const [fractionTouchee, setFractionTouchee] = useState(Boolean(produit));
  const changerUnite = (v: string) => { setUnite(v); if (!fractionTouchee) setFraction(estFractionnableParDefaut(v)); };
  const pas = "any";
  const [aConsigne, setAConsigne] = useState(Boolean(produit?.consigne || produit?.consigne_gros));
  const avaitMoyen = produit ? aNiveauMoyen(produit) : false;
  const [moyen, setMoyen] = useState(avaitMoyen);
  const [uniteMoyen, setUniteMoyen] = useState(produit?.unite_moyen ?? "");
  const moy = uniteMoyen.trim() || t("stock.exempleMoyen");
  const gros = uniteGros.trim() || t("stock.exempleGros");
  const det = unite.trim() || t("stock.exempleDetail");

  // Valeurs de départ en mode détail. Un produit simple qui passe au détail : son ancien stock et ses prix
  // deviennent ceux de l'unité de gros (le boutiquier comptait ses sacs).
  const c = produit?.contenance ?? 0;
  const initDetail = avaitDetail && produit
    ? { stockGros: Math.floor(produit.stock / c), stockDetail: produit.stock % c, seuilGros: Math.round(produit.seuil_alerte / c),
        prixAchatGros: produit.prix_achat_gros ?? produit.prix_achat * c, prixVenteGros: produit.prix_vente_gros ?? produit.prix_vente * c, prixVente: produit.prix_vente }
    : { stockGros: produit?.stock ?? 0, stockDetail: 0, seuilGros: produit ? produit.seuil_alerte : 2,
        prixAchatGros: produit?.prix_achat ?? "", prixVenteGros: produit?.prix_vente ?? "", prixVente: "" };
  // Niveau intermédiaire : le stock se répartit en cartons pleins, paquets pleins et bonbons
  const cm = produit?.contenance_moyen ?? 0;
  const initMoyen = avaitMoyen && produit
    ? { moyensParGros: c / cm, detailParMoyen: cm, prixVenteMoyen: produit.prix_vente_moyen ?? produit.prix_vente * cm,
        stockMoyen: Math.floor((produit.stock % c) / cm), stockDetail: Math.round(((produit.stock % c) % cm) * 1000) / 1000 }
    : { moyensParGros: "", detailParMoyen: "", prixVenteMoyen: "", stockMoyen: 0, stockDetail: initDetail.stockDetail };
  const initSimple = avaitDetail && produit
    ? { stock: produit.stock, seuil: produit.seuil_alerte, prixAchat: produit.prix_achat, prixVente: produit.prix_vente }
    : { stock: produit?.stock ?? 0, seuil: produit?.seuil_alerte ?? 5, prixAchat: produit?.prix_achat ?? "", prixVente: produit?.prix_vente ?? "" };

  return (
    <Formulaire action={action} className="carte grid gap-x-4 gap-y-5 border-marque-200 p-5 shadow-levee ring-4 ring-marque-500/5 sm:grid-cols-2 sm:p-7">
      <div className="flex items-center justify-between gap-3 sm:col-span-2">
        <h2 className="font-display text-xl font-semibold tracking-titre">{produit ? t("stock.modifierTitre") : t("stock.nouveauTitre")}</h2>
        <button type="button" className="btn-icone" onClick={fermer} aria-label={t("commun.fermer")}><X size={18} aria-hidden /></button>
      </div>
      {produit && <input type="hidden" name="id" value={produit.id} />}
      <div>
        <label className="etiquette">{t("stock.nom")}</label>
        <input name="nom" required value={nomSaisi} onChange={(e) => setNomSaisi(e.target.value)} className="champ" placeholder={t("stock.exempleNom")} />
      </div>
      <div>
        <label className="etiquette">{t("stock.autresNoms")}</label>
        <input name="autresNoms" maxLength={400} defaultValue={produit?.autres_noms ?? ""} className="champ" placeholder={t("stock.exempleAutresNoms")} />
        <p className="aide">{t("stock.autresNomsAide")}</p>
      </div>
      <ChoixImage produit={produit} nom={nomSaisi} />

      <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-marque-200 bg-marque-50/70 p-4 transition hover:bg-marque-50 sm:col-span-2">
        <input type="checkbox" name="detail" checked={detail} onChange={(e) => setDetail(e.target.checked)} className="mt-0.5 h-5 w-5 shrink-0 cursor-pointer" />
        <span>
          <span className="block font-semibold text-encre-900">{t("stock.vendDetail")}</span>
          <span className="mt-0.5 block text-sm leading-relaxed text-encre-500">{t("stock.vendDetailAide")}</span>
        </span>
      </label>

      {/* Clés distinctes : sans elles, React réutiliserait les champs d'un mode dans l'autre (valeurs mélangées). */}
      {detail ? (
        <Fragment key="detail">
          <div>
            <label className="etiquette">{t("stock.uniteGros")}</label>
            <input name="uniteGros" required maxLength={20} list="unites-courantes" value={uniteGros} onChange={(e) => setUniteGros(e.target.value)} className="champ" placeholder={t("stock.exempleGros")} />
          </div>
          <div>
            <label className="etiquette">{t("stock.uniteDetail")}</label>
            <input name="unite" required maxLength={20} list="unites-courantes" value={unite} onChange={(e) => changerUnite(e.target.value)} className="champ" placeholder={t("stock.exempleDetail")} />
          </div>
          <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-encre-200 p-4 transition hover:bg-encre-50/70 sm:col-span-2">
            <input type="checkbox" name="moyen" checked={moyen} onChange={(e) => setMoyen(e.target.checked)} className="mt-0.5 h-5 w-5 shrink-0 cursor-pointer" />
            <span>
              <span className="block font-semibold text-encre-900">{t("stock.niveauMoyen")}</span>
              <span className="mt-0.5 block text-sm leading-relaxed text-encre-500">{t("stock.niveauMoyenAide")}</span>
            </span>
          </label>
          {moyen ? (
            <Fragment key="avec-moyen">
              <div className="sm:col-span-2">
                <label className="etiquette">{t("stock.uniteMoyen")}</label>
                <input name="uniteMoyen" required maxLength={20} list="unites-courantes" value={uniteMoyen} onChange={(e) => setUniteMoyen(e.target.value)} className="champ" placeholder={t("stock.exempleMoyen")} />
              </div>
              <div>
                <label className="etiquette">{t("stock.contenance", { gros, detail: moy })}</label>
                <input name="moyensParGros" type="number" min={2} required defaultValue={initMoyen.moyensParGros} className="champ" placeholder="20" />
              </div>
              <div>
                <label className="etiquette">{t("stock.contenance", { gros: moy, detail: det })}</label>
                <input name="detailParMoyen" type="number" min={2} required defaultValue={initMoyen.detailParMoyen} className="champ" placeholder="50" />
              </div>
            </Fragment>
          ) : (
            <div className="sm:col-span-2" key="sans-moyen">
              <label className="etiquette">{t("stock.contenance", { gros, detail: det })}</label>
              <input name="contenance" type="number" min={2} required defaultValue={produit?.contenance ?? ""} className="champ" placeholder="50" />
            </div>
          )}
          <div>
            <label className="etiquette">{t("stock.prixAchatGros", { gros })}</label>
            <input name="prixAchatGros" type="number" min={0} required defaultValue={initDetail.prixAchatGros} className="champ" />
          </div>
          <div>
            <label className="etiquette">{t("stock.prixVenteGros", { gros })}</label>
            <input name="prixVenteGros" type="number" min={0} required defaultValue={initDetail.prixVenteGros} className="champ" />
          </div>
          {moyen && (
            <div className="sm:col-span-2">
              <label className="etiquette">{t("stock.prixVenteGros", { gros: moy })}</label>
              <input name="prixVenteMoyen" type="number" min={0} required defaultValue={initMoyen.prixVenteMoyen} className="champ" />
            </div>
          )}
          <div className="sm:col-span-2">
            <label className="etiquette">{t("stock.prixVenteDetail", { detail: det })}</label>
            <input name="prixVente" type="number" min={0} required defaultValue={initDetail.prixVente} className="champ" />
          </div>
          <div>
            <label className="etiquette">{t("stock.stockGros", { gros })}</label>
            <input name="stockGros" type="number" min={0} required defaultValue={initDetail.stockGros} className="champ" />
          </div>
          {moyen && (
            <div>
              <label className="etiquette">{t("stock.stockMoyen", { moyen: moy })}</label>
              <input name="stockMoyen" type="number" min={0} required defaultValue={initMoyen.stockMoyen} className="champ" />
            </div>
          )}
          <div>
            <label className="etiquette">{moyen ? t("stock.stockDetailMoyen", { detail: det }) : t("stock.stockDetail", { gros, detail: det })}</label>
            <input name="stockDetail" type="number" min={0} step={pas} required defaultValue={moyen ? initMoyen.stockDetail : initDetail.stockDetail} className="champ" key={moyen ? "sd-m" : "sd"} />
          </div>
          {produit && !avaitDetail && <p className="bandeau-alerte sm:col-span-2">{t("stock.verifierConversion", { gros })}</p>}
          <p className="text-sm leading-relaxed text-encre-500 sm:col-span-2">{t("stock.aideDetail", { gros, detail: det })}</p>
        </Fragment>
      ) : (
        <Fragment key="simple">
          <div>
            <label className="etiquette">{t("stock.prixAchat")}</label>
            <input name="prixAchat" type="number" min={0} required defaultValue={initSimple.prixAchat} className="champ" />
          </div>
          <div>
            <label className="etiquette">{t("stock.prixVente")}</label>
            <input name="prixVente" type="number" min={0} required defaultValue={initSimple.prixVente} className="champ" />
          </div>
          <div>
            <label className="etiquette">{t("stock.quantite")}</label>
            <input name="stock" type="number" min={0} step={pas} required defaultValue={initSimple.stock} className="champ" />
          </div>
          <div>
            <label className="etiquette">{t("stock.uniteSimple")}</label>
            <input name="unite" maxLength={20} list="unites-courantes" value={unite} onChange={(e) => changerUnite(e.target.value)} className="champ" placeholder={t("stock.exempleUniteSimple")} />
          </div>
        </Fragment>
      )}
      <MesuresPerso initiales={produit?.mesures ?? []} unite={unite.trim() || (detail ? det : t("stock.piece"))} />
      <details className="rounded-2xl border border-encre-200 sm:col-span-2" open={aConsigne || undefined}>
        <summary className="cursor-pointer px-4 py-3.5 font-semibold text-encre-700">{t("commun.plusOptions")}</summary>
        <div className="grid gap-x-4 gap-y-5 border-t border-encre-100 p-4 sm:grid-cols-2">
      <div className="sm:col-span-2">
        <label className="etiquette">{t("commun.categorie")}</label>
        <input name="categorie" defaultValue={produit?.categorie ?? ""} className="champ" placeholder={t("stock.exempleCategorie")} />
      </div>
      {detail ? (
          <div className="sm:col-span-2" key="sg">
            <label className="etiquette">{t("stock.seuilGros", { gros })}</label>
            <input name="seuilGros" type="number" min={0} defaultValue={initDetail.seuilGros} className="champ" />
          </div>
      ) : (
          <div className="sm:col-span-2" key="ss">
            <label className="etiquette">{t("stock.seuil")}</label>
            <input name="seuilAlerte" type="number" min={0} step={pas} defaultValue={initSimple.seuil} className="champ" />
          </div>
      )}
      <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-encre-200 p-4 transition hover:bg-encre-50/70 sm:col-span-2">
        <input type="checkbox" name="fractionnable" checked={fraction} onChange={(e) => { setFraction(e.target.checked); setFractionTouchee(true); }} className="mt-0.5 h-5 w-5 shrink-0 cursor-pointer" />
        <span>
          <span className="block font-semibold text-encre-900">{t("stock.fractionnable", { u: unite.trim() || t("stock.exempleDetail") })}</span>
          <span className="mt-0.5 block text-sm leading-relaxed text-encre-500">{t("stock.fractionnableAide")}</span>
        </span>
      </label>
      <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-encre-200 p-4 transition hover:bg-encre-50/70 sm:col-span-2">
        <input type="checkbox" name="aConsigne" checked={aConsigne} onChange={(e) => setAConsigne(e.target.checked)} className="mt-0.5 h-5 w-5 shrink-0 cursor-pointer" />
        <span>
          <span className="block font-semibold text-encre-900">{t("consigne.produit")}</span>
          <span className="mt-0.5 block text-sm leading-relaxed text-encre-500">{t("consigne.produitAide")}</span>
        </span>
      </label>
      {aConsigne && (
        <Fragment key="consigne">
          <div>
            <label className="etiquette">{t("consigne.parUnite", { u: det })}</label>
            <input name="consigne" type="number" min={0} step={1} inputMode="numeric" defaultValue={produit?.consigne ?? ""} placeholder="100" className="champ" />
          </div>
          {detail && (
            <div>
              <label className="etiquette">{t("consigne.parGros", { u: gros })}</label>
              <input name="consigneGros" type="number" min={0} step={1} inputMode="numeric" defaultValue={produit?.consigne_gros ?? ""} placeholder="1000" className="champ" />
            </div>
          )}
        </Fragment>
      )}
        </div>
      </details>
      <datalist id="unites-courantes">{UNITES_COURANTES.map((u) => <option key={u} value={u} />)}</datalist>
      <div className="empty:hidden sm:col-span-2"><Message etat={etat} /></div>
      <div className="flex flex-wrap justify-end gap-2 border-t border-encre-100 pt-5 sm:col-span-2">
        <button type="button" className="btn-sec" onClick={fermer}>{t("commun.annuler")}</button>
        <BoutonEnvoi>{t("commun.enregistrer")}</BoutonEnvoi>
      </div>
    </Formulaire>
  );
}
