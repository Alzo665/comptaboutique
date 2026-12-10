import { sql } from "@/lib/db";
import { exigerSession } from "@/lib/session";
import { GestionProduits, type Produit } from "./GestionProduits";

export const dynamic = "force-dynamic";

export default async function PageProduits() {
  const s = await exigerSession();
  const produits = await sql<Produit[]>`
    SELECT id, nom, categorie, prix_achat, prix_vente, stock, seuil_alerte
    FROM produits WHERE boutique_id = ${s.boutiqueId} AND actif ORDER BY nom`;
  const valeurStock = produits.reduce((t, p) => t + p.stock * p.prix_achat, 0);
  return <GestionProduits produits={[...produits]} valeurStock={valeurStock} />;
}
