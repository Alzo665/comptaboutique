import { sql } from "@/lib/db";
import { exigerSession } from "@/lib/session";
import { valeurStock } from "@/lib/unites";
import { obtenirT } from "@/lib/i18n/serveur";
import { ValeurMarchandise } from "@/components/ValeurMarchandise";
import { GestionProduits, type Produit } from "./GestionProduits";

export const dynamic = "force-dynamic";

export default async function PageProduits() {
  const s = await exigerSession();
  const produits = await sql<Produit[]>`
    SELECT id, nom, categorie, prix_achat, prix_vente, stock, seuil_alerte,
           unite, unite_gros, contenance, prix_achat_gros, prix_vente_gros, fractionnable,
           unite_moyen, contenance_moyen, prix_vente_moyen
    FROM produits WHERE boutique_id = ${s.boutiqueId} AND actif ORDER BY nom`;
  const t = await obtenirT();
  const total = produits.reduce((a, p) => { const v = valeurStock(p); return { achat: a.achat + v.achat, vente: a.vente + v.vente }; }, { achat: 0, vente: 0 });
  return (
    <div className="space-y-4">
      <GestionProduits produits={[...produits]} valeurStock={total.achat} />
      {produits.length > 0 && <ValeurMarchandise achat={total.achat} vente={total.vente} nb={produits.filter((p) => p.stock > 0).length} t={t} />}
    </div>
  );
}
