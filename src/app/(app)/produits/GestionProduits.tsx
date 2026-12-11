"use client";

import { useActionState, useEffect, useMemo, useRef, useState } from "react";
import { enregistrerProduit, reapprovisionner, archiverProduit } from "../../actions/produits";
import { BoutonEnvoi, Formulaire, Message } from "@/components/ui";
import { fcfa } from "@/lib/format";
import { useT } from "@/components/Langue";

export type Produit = {
  id: number; nom: string; categorie: string | null;
  prix_achat: number; prix_vente: number; stock: number; seuil_alerte: number;
};

export function GestionProduits({ produits, valeurStock }: { produits: Produit[]; valeurStock: number }) {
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
  const [etat, action] = useActionState(reapprovisionner, undefined);
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => { if (etat?.ok) ref.current?.reset(); }, [etat]);
  const alerte = p.stock <= p.seuil_alerte;
  const t = useT();
  return (
    <tr>
      <td className="pl-4">
        <p className="font-medium">{p.nom}</p>
        {p.categorie && <p className="text-xs text-gray-400">{p.categorie}</p>}
      </td>
      <td className="whitespace-nowrap">{fcfa(p.prix_achat)}</td>
      <td className="whitespace-nowrap">{fcfa(p.prix_vente)}</td>
      <td>
        <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${p.stock === 0 ? "bg-red-100 text-red-700" : alerte ? "bg-amber-100 text-amber-700" : "bg-marque-50 text-marque-700"}`}>
          {p.stock}
        </span>
        {etat?.erreur && <p className="text-xs text-red-600">{t(etat.erreur, etat.vars)}</p>}
      </td>
      <td className="pr-4">
        <div className="flex flex-wrap justify-end gap-2">
          <Formulaire ref={ref} action={action} className="flex gap-1">
            <input type="hidden" name="id" value={p.id} />
            <input name="quantite" type="number" min={1} placeholder={t("stock.qte")} className="champ w-16 px-2 py-1 text-sm" required />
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

  return (
    <Formulaire action={action} className="carte grid gap-3 sm:grid-cols-2">
      <h2 className="font-semibold sm:col-span-2">{produit ? t("stock.modifierTitre") : t("stock.nouveauTitre")}</h2>
      {produit && <input type="hidden" name="id" value={produit.id} />}
      <div>
        <label className="etiquette">{t("commun.nom")}</label>
        <input name="nom" required defaultValue={produit?.nom} className="champ" placeholder={t("stock.exempleNom")} />
      </div>
      <div>
        <label className="etiquette">{t("commun.categorie")}</label>
        <input name="categorie" defaultValue={produit?.categorie ?? ""} className="champ" placeholder={t("stock.exempleCategorie")} />
      </div>
      <div>
        <label className="etiquette">{t("stock.prixAchat")}</label>
        <input name="prixAchat" type="number" min={0} required defaultValue={produit?.prix_achat ?? ""} className="champ" />
      </div>
      <div>
        <label className="etiquette">{t("stock.prixVente")}</label>
        <input name="prixVente" type="number" min={0} required defaultValue={produit?.prix_vente ?? ""} className="champ" />
      </div>
      <div>
        <label className="etiquette">{t("stock.quantite")}</label>
        <input name="stock" type="number" min={0} required defaultValue={produit?.stock ?? 0} className="champ" />
      </div>
      <div>
        <label className="etiquette">{t("stock.seuil")}</label>
        <input name="seuilAlerte" type="number" min={0} required defaultValue={produit?.seuil_alerte ?? 5} className="champ" />
      </div>
      <div className="sm:col-span-2"><Message etat={etat} /></div>
      <div className="flex gap-2 sm:col-span-2">
        <BoutonEnvoi>{t("commun.enregistrer")}</BoutonEnvoi>
        <button type="button" className="btn-sec" onClick={fermer}>{t("commun.annuler")}</button>
      </div>
    </Formulaire>
  );
}
