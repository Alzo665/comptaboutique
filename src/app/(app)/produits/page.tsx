import { sql } from "@/lib/db";
import { exigerSession } from "@/lib/session";
import { venteAuDetail } from "@/lib/unites";
import { GestionProduits, type Produit } from "./GestionProduits";

export const dynamic = "force-dynamic";

export default async function PageProduits() {
  const s = await exigerSession();
  const produits = await sql<Produit[]>`
    SELECT id, nom, categorie, prix_achat, prix_vente, stock, seuil_alerte,
           unite, unite_gros, contenance, prix_achat_gros, prix_vente_gros
    FROM produits WHERE boutique_id = ${s.boutiqueId} AND actif ORDER BY nom`;
  // Valeur au prix d'achat ; pour un produit vendu au détail, au prix du sac divisé par sa contenance
  const valeurStock = Math.round(produits.reduce((t, p) =>
    t + p.stock * (venteAuDetail(p) && p.prix_achat_gros != null ? p.prix_achat_gros / p.contenance : p.prix_achat), 0));
  return <GestionProduits produits={[...produits]} valeurStock={valeurStock} />;
}
