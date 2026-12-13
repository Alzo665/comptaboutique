"use client";

import { Fragment, useActionState, useEffect, useMemo, useRef, useState } from "react";
import { enregistrerProduit, reapprovisionner, archiverProduit } from "../../actions/produits";
import { BoutonEnvoi, Formulaire, Message } from "@/components/ui";
import { useArgent } from "@/components/Devise";
import { useT } from "@/components/Langue";
import { ImageProduit } from "@/components/ImageProduit";
import { ChoixImage } from "./ChoixImage";
import { aNiveauMoyen, estFractionnableParDefaut, prixNiveau, texteStock, UNITES_COURANTES, venteAuDetail, type Conditionnement } from "@/lib/unites";

export type Produit = Conditionnement & {
  id: number; nom: string; categorie: string | null;
  prix_achat: number; prix_vente: number; stock: number; seuil_alerte: number;
  prix_achat_gros: number | null; prix_vente_gros: number | null; fractionnable: boolean; prix_vente_moyen: number | null;
  consigne: number | null; consigne_gros: number | null;
  icone: string | null; photo_v: number;
};

export function GestionProduits({ produits, valeurStock }: { produits: Produit[]; valeurStock: number }) {
  const fcfa = useArgent();
  const [edition, setEdition] = useState<Produit | "nouveau" | null>(null);
  const [recherche, setRecherche] = useState("");
  const t = useT();

  const filtres = useMemo(() => {
    const q = recherche.trim().toLowerCase();
    return q ? produits.filter((p) => `${p.nom} ${p.categorie ?? ""}`.toLowerCase().includes(q)) : produits;
  }, [produits, recherche]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">{t("stock.titre")}</h1>
          <p className="text-sm text-gray-500">{t("stock.resume", { n: produits.length, valeur: fcfa(valeurStock) })}</p>
        </div>
        <button className="btn" onClick={() => setEdition("nouveau")}>{t("stock.ajouter")}</button>
      </div>

      {edition && (
        <FormProduit key={edition === "nouveau" ? "n" : edition.id}
          produit={edition === "nouveau" ? null : edition} fermer={() => setEdition(null)} />
      )}

      <input className="champ" placeholder={t("commun.rechercherProduit")} value={recherche} onChange={(e) => setRecherche(e.target.value)} />

      {filtres.length === 0 ? (
        <p className="carte text-center text-gray-500">
          {produits.length === 0 ? t("stock.premier") : t("commun.aucunResultat")}
        </p>
      ) : (
        <div className="carte overflow-x-auto p-0">
          <table className="tableau">
            <thead>
              <tr><th className="pl-4">{t("stock.colProduit")}</th><th>{t("stock.colPrixAchat")}</th><th>{t("stock.colPrixVente")}</th><th>{t("stock.colStock")}</th><th className="pr-4 text-right">{t("stock.colActions")}</th></tr>
            </thead>
            <tbody>
              {filtres.map((p) => (
                <LigneProduit key={p.id} p={p} modifier={() => setEdition(p)} />
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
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
      <td className="pl-4">
        <div className="flex items-center gap-2">
          <ImageProduit p={p} taille={40} />
          <div>
            <p className="font-medium">{p.nom}</p>
            {p.categorie && <p className="text-xs text-gray-400">{p.categorie}</p>}
          </div>
        </div>
      </td>
      <td className="whitespace-nowrap">
        {detail ? <>{fcfa(p.prix_achat_gros ?? p.prix_achat * p.contenance)}{par(p.unite_gros)}</> : <>{fcfa(p.prix_achat)}{par(p.unite)}</>}
      </td>
      <td className="whitespace-nowrap">
        {detail && <p>{fcfa(prixNiveau(p, "gros"))}{par(p.unite_gros)}</p>}
        {aNiveauMoyen(p) && <p>{fcfa(prixNiveau(p, "moyen"))}{par(p.unite_moyen!)}</p>}
        <p>{fcfa(p.prix_vente)}{par(p.unite)}</p>
      </td>
      <td>
        <span className={`whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-semibold ${p.stock === 0 ? "bg-red-100 text-red-700" : alerte ? "bg-amber-100 text-amber-700" : "bg-marque-50 text-marque-700"}`}>
          {texteStock(p.stock, p)}
        </span>
        {detail && <p className="mt-1 text-xs text-gray-400">
          {aNiveauMoyen(p)
            ? `${t("stock.contenanceCourte", { gros: p.unite_gros, n: p.contenance / p.contenance_moyen!, detail: p.unite_moyen! })} · ${t("stock.contenanceCourte", { gros: p.unite_moyen!, n: p.contenance_moyen!, detail: p.unite })}`
            : t("stock.contenanceCourte", { gros: p.unite_gros, n: p.contenance, detail: p.unite })}
        </p>}
        {etat?.erreur && <p className="text-xs text-red-600">{t(etat.erreur, etat.vars)}</p>}
      </td>
      <td className="pr-4">
        <div className="flex flex-wrap justify-end gap-2">
          <Formulaire ref={ref} action={action} className="flex gap-1">
            <input type="hidden" name="id" value={p.id} />
            <input name="quantite" type="number" min={p.fractionnable ? 0.001 : 1} step={p.fractionnable ? "any" : 1} inputMode={p.fractionnable ? "decimal" : "numeric"} placeholder={t("stock.qte")} className="champ w-16 px-2 py-1 text-sm" required />
            {detail && (
              <select name="unite" className="champ w-auto px-1 py-1 text-sm" aria-label={t("stock.uniteReappro")}>
                <option value="gros">{p.unite_gros}</option>
                {aNiveauMoyen(p) && <option value="moyen">{p.unite_moyen}</option>}
                <option value="detail">{p.unite}</option>
              </select>
            )}
            <BoutonEnvoi className="btn-sec px-2 py-1 text-sm">{t("stock.plusStock")}</BoutonEnvoi>
          </Formulaire>
          <button className="btn-sec px-2 py-1 text-sm" onClick={modifier}>{t("stock.modifier")}</button>
          <form action={archiverProduit} onSubmit={(e) => { if (!confirm(t("stock.confirmerRetrait", { nom: p.nom }))) e.preventDefault(); }}>
            <input type="hidden" name="id" value={p.id} />
            <button className="px-2 py-1 text-sm text-red-600 hover:underline">{t("stock.retirer")}</button>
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
  const pas = fraction ? "any" : 1;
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
    <Formulaire action={action} className="carte grid gap-3 sm:grid-cols-2">
      <h2 className="font-semibold sm:col-span-2">{produit ? t("stock.modifierTitre") : t("stock.nouveauTitre")}</h2>
      {produit && <input type="hidden" name="id" value={produit.id} />}
      <div>
        <label className="etiquette">{t("commun.nom")}</label>
        <input name="nom" required value={nomSaisi} onChange={(e) => setNomSaisi(e.target.value)} className="champ" placeholder={t("stock.exempleNom")} />
      </div>
      <div>
        <label className="etiquette">{t("commun.categorie")}</label>
        <input name="categorie" defaultValue={produit?.categorie ?? ""} className="champ" placeholder={t("stock.exempleCategorie")} />
      </div>
      <ChoixImage produit={produit} nom={nomSaisi} />

      <label className="flex items-start gap-3 rounded-lg border border-marque-200 bg-marque-50 p-3 sm:col-span-2">
        <input type="checkbox" name="detail" checked={detail} onChange={(e) => setDetail(e.target.checked)} className="mt-1 h-5 w-5" />
        <span>
          <span className="block font-medium">{t("stock.vendDetail")}</span>
          <span className="block text-sm text-gray-600">{t("stock.vendDetailAide")}</span>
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
          <label className="flex items-start gap-3 rounded-lg border border-gray-200 p-3 sm:col-span-2">
            <input type="checkbox" name="moyen" checked={moyen} onChange={(e) => setMoyen(e.target.checked)} className="mt-1 h-5 w-5" />
            <span>
              <span className="block font-medium">{t("stock.niveauMoyen")}</span>
              <span className="block text-sm text-gray-600">{t("stock.niveauMoyenAide")}</span>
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
          <div className="sm:col-span-2">
            <label className="etiquette">{t("stock.seuilGros", { gros })}</label>
            <input name="seuilGros" type="number" min={0} required defaultValue={initDetail.seuilGros} className="champ" />
          </div>
          {produit && !avaitDetail && <p className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800 sm:col-span-2">{t("stock.verifierConversion", { gros })}</p>}
          <p className="text-sm text-gray-500 sm:col-span-2">{t("stock.aideDetail", { gros, detail: det })}</p>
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
          <div className="sm:col-span-2">
            <label className="etiquette">{t("stock.seuil")}</label>
            <input name="seuilAlerte" type="number" min={0} step={pas} required defaultValue={initSimple.seuil} className="champ" />
          </div>
        </Fragment>
      )}
      <label className="flex items-start gap-3 rounded-lg border border-gray-200 p-3 sm:col-span-2">
        <input type="checkbox" name="fractionnable" checked={fraction} onChange={(e) => { setFraction(e.target.checked); setFractionTouchee(true); }} className="mt-1 h-5 w-5" />
        <span>
          <span className="block font-medium">{t("stock.fractionnable", { u: unite.trim() || t("stock.exempleDetail") })}</span>
          <span className="block text-sm text-gray-600">{t("stock.fractionnableAide")}</span>
        </span>
      </label>
      <label className="flex items-start gap-3 rounded-lg border border-gray-200 p-3 sm:col-span-2">
        <input type="checkbox" name="aConsigne" checked={aConsigne} onChange={(e) => setAConsigne(e.target.checked)} className="mt-1 h-5 w-5" />
        <span>
          <span className="block font-medium">{t("consigne.produit")}</span>
          <span className="block text-sm text-gray-600">{t("consigne.produitAide")}</span>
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
      <datalist id="unites-courantes">{UNITES_COURANTES.map((u) => <option key={u} value={u} />)}</datalist>
      <div className="sm:col-span-2"><Message etat={etat} /></div>
      <div className="flex gap-2 sm:col-span-2">
        <BoutonEnvoi>{t("commun.enregistrer")}</BoutonEnvoi>
        <button type="button" className="btn-sec" onClick={fermer}>{t("commun.annuler")}</button>
      </div>
    </Formulaire>
  );
}
