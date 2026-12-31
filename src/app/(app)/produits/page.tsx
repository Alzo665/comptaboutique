import Link from "next/link";
import { sql } from "@/lib/db";
import { exigerGerant } from "@/lib/session";
import { valeurStock } from "@/lib/unites";
import { obtenirT } from "@/lib/i18n/serveur";
import { ValeurMarchandise } from "@/components/ValeurMarchandise";
import { obtenirArgent } from "@/lib/devise";
import { ArrowRight, BottleWine } from "lucide-react";
import { PastilleIcone } from "@/components/Page";
import { GestionProduits, type Produit } from "./GestionProduits";

export const dynamic = "force-dynamic";

export default async function PageProduits({ searchParams }: { searchParams: Promise<{ ajouter?: string }> }) {
  const { ajouter } = await searchParams;
  const s = await exigerGerant();
  const produits = await sql<Produit[]>`
    SELECT id, nom, categorie, prix_achat, prix_vente, stock, seuil_alerte,
           unite, unite_gros, contenance, prix_achat_gros, prix_vente_gros, fractionnable,
           unite_moyen, contenance_moyen, prix_vente_moyen, consigne, consigne_gros, icone, photo_v, autres_noms, mesures
    FROM produits WHERE boutique_id = ${s.boutiqueId} AND actif ORDER BY nom`;
  const t = await obtenirT();
  const total = produits.reduce((a, p) => { const v = valeurStock(p); return { achat: a.achat + v.achat, vente: a.vente + v.vente }; }, { achat: 0, vente: 0 });
  return (
    <div className="space-y-6">
      <GestionProduits produits={[...produits]} valeurStock={total.achat} ouvrirAjout={ajouter === "1"} />
      {produits.some((p) => p.consigne || p.consigne_gros) && (
        <Link href="/consignes" className="carte-lien group flex items-center justify-between gap-3">
          <span className="flex items-center gap-3 font-semibold text-encre-900"><PastilleIcone icone={BottleWine} teinte="or" />{t("consigne.titrePage")}</span>
          <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-marque-700">{t("consigne.voir")}<ArrowRight size={16} className="transition group-hover:translate-x-0.5 rtl:rotate-180" aria-hidden /></span>
        </Link>
      )}
      {produits.length > 0 && <ValeurMarchandise achat={total.achat} vente={total.vente} nb={produits.filter((p) => p.stock > 0).length} t={t} fcfa={await obtenirArgent()} />}
    </div>
  );
}
