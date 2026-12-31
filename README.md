# ComptaBoutique

Application web de gestion pour petites boutiques (Afrique francophone) : stock, caisse, dépenses et bénéfices, en FCFA. Fonctionne sur téléphone et ordinateur.

👉 **Essayer ComptaBoutique : [comptaboutique.vercel.app](https://comptaboutique.vercel.app)** (30 jours gratuits, puis 3 000 FCFA/mois par Wave ou Orange Money). Disponible en français, wolof, pulaar, bambara, haoussa, lingala, anglais, arabe, portugais et espagnol.

## Fonctionnalités (version 0.1)

- **Inscription / connexion** par numéro de téléphone + mot de passe (une boutique par compte)
- **Stock** : produits, prix d'achat et de vente, réapprovisionnement, alerte de stock bas, valeur du stock
- **Caisse** : panier tactile, paiement Espèces / Mobile Money / Carte / Crédit, stock déduit automatiquement, historique
- **Dépenses** : par catégorie (loyer, salaires, électricité…), total du mois
- **Dettes** : ce que les clients me doivent et ce que je dois aux fournisseurs, case à cocher « remboursée », échéances et retards ; une vente « À crédit » crée la dette automatiquement
- **Tableau de bord** : ventes, marge brute, dépenses et bénéfice net du jour et du mois, ruptures, meilleures ventes

- **Vendeurs** : un compte par vendeur (caisse, consignes et ses propres ventes seulement) ; le gérant crée, bloque, change le mot de passe
- **Mode hors ligne** : la caisse s'ouvre et enregistre les ventes sans réseau, puis les envoie au retour d'Internet, sans doublon. La caisse doit avoir été ouverte une fois avec Internet. Seule la caisse fonctionne hors ligne.
- **Rapport du mois** : bilan par jour, paiement, vendeur, produit et dépense, à télécharger en PDF ou Excel

Technologies : Next.js 15, PostgreSQL, Tailwind CSS.

## Mettre en ligne sur Vercel (gratuit)

1. Sur [vercel.com](https://vercel.com) : **Add New → Project**, puis importez le dépôt `Alzo665/comptaboutique`.
2. Avant de cliquer sur Deploy, ouvrez **Environment Variables** et ajoutez :
   - `SESSION_SECRET` : une longue phrase secrète au hasard (32 caractères ou plus).
3. Cliquez sur **Deploy** (le premier déploiement peut échouer faute de base de données, c'est normal).
4. Dans le projet Vercel : onglet **Storage → Create Database → Neon (Postgres)**, puis reliez-la au projet. Vercel ajoute automatiquement `DATABASE_URL`.
5. Onglet **Deployments** → les trois points du dernier déploiement → **Redeploy**.

Les tables sont créées automatiquement à chaque déploiement.

## Lancer sur son ordinateur

```bash
cp .env.example .env.local   # puis remplissez DATABASE_URL et SESSION_SECRET
npm install
npm run db:init
npm run dev                  # http://localhost:3000
```

## Prochaines étapes possibles

- Reçu imprimable / envoi par WhatsApp
