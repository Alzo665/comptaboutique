-- ComptaBoutique : schéma de base de données (idempotent)

CREATE TABLE IF NOT EXISTS boutiques (
  id          SERIAL PRIMARY KEY,
  nom         TEXT NOT NULL,
  ville       TEXT,
  devise      TEXT NOT NULL DEFAULT 'FCFA',
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS utilisateurs (
  id            SERIAL PRIMARY KEY,
  boutique_id   INTEGER NOT NULL REFERENCES boutiques(id) ON DELETE CASCADE,
  nom           TEXT NOT NULL,
  telephone     TEXT NOT NULL UNIQUE,
  mot_de_passe  TEXT NOT NULL,
  role          TEXT NOT NULL DEFAULT 'proprietaire',
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS produits (
  id            SERIAL PRIMARY KEY,
  boutique_id   INTEGER NOT NULL REFERENCES boutiques(id) ON DELETE CASCADE,
  nom           TEXT NOT NULL,
  categorie     TEXT,
  prix_achat    INTEGER NOT NULL DEFAULT 0,
  prix_vente    INTEGER NOT NULL DEFAULT 0,
  stock         INTEGER NOT NULL DEFAULT 0,
  seuil_alerte  INTEGER NOT NULL DEFAULT 5,
  actif         BOOLEAN NOT NULL DEFAULT true,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS produits_boutique_idx ON produits(boutique_id);

CREATE TABLE IF NOT EXISTS ventes (
  id              SERIAL PRIMARY KEY,
  boutique_id     INTEGER NOT NULL REFERENCES boutiques(id) ON DELETE CASCADE,
  utilisateur_id  INTEGER REFERENCES utilisateurs(id) ON DELETE SET NULL,
  total           INTEGER NOT NULL,
  benefice        INTEGER NOT NULL DEFAULT 0,
  mode_paiement   TEXT NOT NULL DEFAULT 'especes',
  client          TEXT,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS ventes_boutique_date_idx ON ventes(boutique_id, created_at);

CREATE TABLE IF NOT EXISTS lignes_vente (
  id             SERIAL PRIMARY KEY,
  vente_id       INTEGER NOT NULL REFERENCES ventes(id) ON DELETE CASCADE,
  produit_id     INTEGER REFERENCES produits(id) ON DELETE SET NULL,
  nom_produit    TEXT NOT NULL,
  quantite       INTEGER NOT NULL,
  prix_unitaire  INTEGER NOT NULL,
  prix_achat     INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS depenses (
  id            SERIAL PRIMARY KEY,
  boutique_id   INTEGER NOT NULL REFERENCES boutiques(id) ON DELETE CASCADE,
  libelle       TEXT NOT NULL,
  categorie     TEXT NOT NULL DEFAULT 'autre',
  montant       INTEGER NOT NULL,
  date_depense  DATE NOT NULL DEFAULT CURRENT_DATE,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS depenses_boutique_date_idx ON depenses(boutique_id, date_depense);

CREATE TABLE IF NOT EXISTS dettes (
  id                 SERIAL PRIMARY KEY,
  boutique_id        INTEGER NOT NULL REFERENCES boutiques(id) ON DELETE CASCADE,
  type               TEXT NOT NULL DEFAULT 'client',   -- 'client' = on me doit, 'fournisseur' = je dois
  personne           TEXT NOT NULL,
  telephone          TEXT,
  montant            INTEGER NOT NULL,
  description        TEXT,
  vente_id           INTEGER REFERENCES ventes(id) ON DELETE SET NULL,
  date_dette         DATE NOT NULL DEFAULT CURRENT_DATE,
  echeance           DATE,
  rembourse          BOOLEAN NOT NULL DEFAULT false,
  date_remboursement TIMESTAMPTZ,
  created_at         TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS dettes_boutique_idx ON dettes(boutique_id, rembourse);

-- Mot de passe oublié : code de secours (stocké haché) et limitation des essais
ALTER TABLE utilisateurs ADD COLUMN IF NOT EXISTS code_secours TEXT;

CREATE TABLE IF NOT EXISTS tentatives_reinit (
  id          SERIAL PRIMARY KEY,
  telephone   TEXT NOT NULL,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS tentatives_reinit_tel_idx ON tentatives_reinit(telephone, created_at);

-- Abonnement : date de fin par boutique (30 jours d'essai à l'inscription)
ALTER TABLE boutiques ADD COLUMN IF NOT EXISTS abonnement_fin TIMESTAMPTZ;
-- Boutiques déjà inscrites avant l'abonnement : 30 jours offerts à partir de la mise en place
UPDATE boutiques SET abonnement_fin = now() + interval '30 days' WHERE abonnement_fin IS NULL;
ALTER TABLE boutiques ALTER COLUMN abonnement_fin SET DEFAULT now() + interval '30 days';

CREATE TABLE IF NOT EXISTS paiements_abonnement (
  id           SERIAL PRIMARY KEY,
  boutique_id  INTEGER NOT NULL REFERENCES boutiques(id) ON DELETE CASCADE,
  mois         INTEGER NOT NULL CHECK (mois > 0),
  montant      INTEGER NOT NULL,
  ancienne_fin TIMESTAMPTZ,
  nouvelle_fin TIMESTAMPTZ NOT NULL,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS paiements_abonnement_boutique_idx ON paiements_abonnement(boutique_id, created_at);

-- Paiements déclarés par les boutiquiers : l'administrateur vérifie, puis l'abonnement reprend.
CREATE TABLE IF NOT EXISTS demandes_paiement (
  id          SERIAL PRIMARY KEY,
  boutique_id INTEGER NOT NULL REFERENCES boutiques(id) ON DELETE CASCADE,
  mois        INTEGER NOT NULL CHECK (mois IN (1, 3, 6, 12)),
  montant     INTEGER NOT NULL CHECK (montant > 0),
  moyen       TEXT NOT NULL CHECK (moyen IN ('wave', 'orange_money')),
  reference   TEXT NOT NULL CHECK (char_length(reference) BETWEEN 4 AND 60),
  telephone   TEXT NOT NULL,
  statut      TEXT NOT NULL DEFAULT 'en_attente' CHECK (statut IN ('en_attente', 'confirmee', 'rejetee')),
  motif_rejet TEXT CHECK (char_length(motif_rejet) <= 300),
  traite_le   TIMESTAMPTZ,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
-- Une même transaction ne sert qu'une fois (sauf si la déclaration a été refusée).
CREATE UNIQUE INDEX IF NOT EXISTS demandes_paiement_reference_idx ON demandes_paiement(reference) WHERE statut <> 'rejetee';
CREATE INDEX IF NOT EXISTS demandes_paiement_boutique_idx ON demandes_paiement(boutique_id, created_at);
CREATE INDEX IF NOT EXISTS demandes_paiement_attente_idx ON demandes_paiement(created_at) WHERE statut = 'en_attente';

-- Vente au détail : un produit peut se vendre en gros (sac, carton) et au détail (kg, pot).
-- Le stock est toujours compté dans l'unité de détail ; « contenance » = nombre d'unités de détail dans 1 unité de gros.
ALTER TABLE produits ADD COLUMN IF NOT EXISTS unite TEXT NOT NULL DEFAULT '';
ALTER TABLE produits ADD COLUMN IF NOT EXISTS unite_gros TEXT;
ALTER TABLE produits ADD COLUMN IF NOT EXISTS contenance INTEGER;
ALTER TABLE produits ADD COLUMN IF NOT EXISTS prix_achat_gros INTEGER;
ALTER TABLE produits ADD COLUMN IF NOT EXISTS prix_vente_gros INTEGER;
ALTER TABLE lignes_vente ADD COLUMN IF NOT EXISTS unite TEXT;
ALTER TABLE lignes_vente ADD COLUMN IF NOT EXISTS quantite_stock INTEGER;

-- Quantités à virgule : demi-kilo, quart de litre, « pour 100 F de sucre ».
-- Stock, seuil et quantités vendues passent en NUMERIC (3 décimales). Ne s'exécute qu'une fois.
DO $$
BEGIN
  IF (SELECT data_type FROM information_schema.columns WHERE table_name = 'produits' AND column_name = 'stock') = 'integer' THEN
    ALTER TABLE produits ALTER COLUMN stock TYPE NUMERIC(14,3);
    ALTER TABLE produits ALTER COLUMN seuil_alerte TYPE NUMERIC(14,3);
    ALTER TABLE lignes_vente ALTER COLUMN quantite TYPE NUMERIC(14,3);
    ALTER TABLE lignes_vente ALTER COLUMN quantite_stock TYPE NUMERIC(14,3);
  END IF;
END $$;
-- Produit vendu en fractions (½, ¼, au montant) : kg, litre, mètre…
ALTER TABLE produits ADD COLUMN IF NOT EXISTS fractionnable BOOLEAN NOT NULL DEFAULT false;
-- Montant demandé par le client (« pour 100 F ») : la quantité servie en découle
ALTER TABLE lignes_vente ADD COLUMN IF NOT EXISTS montant INTEGER;

-- 3e niveau d'unité (facultatif) : carton → paquet → bonbon.
-- « contenance » reste le nombre d'unités de détail dans 1 unité de gros ; « contenance_moyen » celui dans 1 unité intermédiaire.
ALTER TABLE produits ADD COLUMN IF NOT EXISTS unite_moyen TEXT;
ALTER TABLE produits ADD COLUMN IF NOT EXISTS contenance_moyen INTEGER;
ALTER TABLE produits ADD COLUMN IF NOT EXISTS prix_vente_moyen INTEGER;

-- Consignes (bouteilles en verre, casiers) : l'argent de consigne n'est pas une vente.
-- produits.consigne = consigne d'1 unité de détail (bouteille) ; consigne_gros = consigne du contenant de gros vide (casier).
ALTER TABLE produits ADD COLUMN IF NOT EXISTS consigne INTEGER;
ALTER TABLE produits ADD COLUMN IF NOT EXISTS consigne_gros INTEGER;
ALTER TABLE ventes ADD COLUMN IF NOT EXISTS consigne INTEGER NOT NULL DEFAULT 0;
-- Mouvements : 'encaissee' (le client laisse l'argent, emporte les bouteilles) ou 'remboursee' (il rapporte les vides)
CREATE TABLE IF NOT EXISTS consignes (
  id           SERIAL PRIMARY KEY,
  boutique_id  INTEGER NOT NULL REFERENCES boutiques(id) ON DELETE CASCADE,
  produit_id   INTEGER REFERENCES produits(id) ON DELETE SET NULL,
  nom_produit  TEXT NOT NULL,
  vente_id     INTEGER REFERENCES ventes(id) ON DELETE SET NULL,
  client       TEXT,
  type         TEXT NOT NULL CHECK (type IN ('encaissee', 'remboursee')),
  bouteilles   INTEGER NOT NULL DEFAULT 0,
  casiers      INTEGER NOT NULL DEFAULT 0,
  montant      INTEGER NOT NULL,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS consignes_boutique_idx ON consignes(boutique_id, created_at);

-- Images des produits (pour ceux qui ne lisent pas : on touche l'image à la caisse)
-- icone = image toute prête (emoji) ; photo = petite photo prise avec le téléphone (≈ 10 Ko, 192 px)
-- photo_v change à chaque nouvelle photo : l'adresse de l'image change et le téléphone peut la garder en cache.
ALTER TABLE produits ADD COLUMN IF NOT EXISTS icone TEXT;
ALTER TABLE produits ADD COLUMN IF NOT EXISTS photo BYTEA;
ALTER TABLE produits ADD COLUMN IF NOT EXISTS photo_type TEXT;
ALTER TABLE produits ADD COLUMN IF NOT EXISTS photo_v INTEGER NOT NULL DEFAULT 0;

-- Comptes vendeurs : role = 'proprietaire' (gérant) ou 'vendeur'. Un vendeur bloqué ne peut plus se connecter.
-- session_v change quand le gérant remplace le mot de passe : les téléphones déjà connectés sont déconnectés.
ALTER TABLE utilisateurs ADD COLUMN IF NOT EXISTS actif BOOLEAN NOT NULL DEFAULT true;
ALTER TABLE utilisateurs ADD COLUMN IF NOT EXISTS session_v INTEGER NOT NULL DEFAULT 0;
CREATE INDEX IF NOT EXISTS utilisateurs_boutique_idx ON utilisateurs(boutique_id);
ALTER TABLE consignes ADD COLUMN IF NOT EXISTS utilisateur_id INTEGER REFERENCES utilisateurs(id) ON DELETE SET NULL;

-- Mode hors ligne : ref_client identifie la vente dès le téléphone ; la renvoyer ne crée jamais de doublon.
-- alerte = ce que le gérant doit vérifier : {"stock": [noms], "prix": [noms]}
ALTER TABLE ventes ADD COLUMN IF NOT EXISTS ref_client TEXT;
ALTER TABLE ventes ADD COLUMN IF NOT EXISTS hors_ligne BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE ventes ADD COLUMN IF NOT EXISTS alerte JSONB;
CREATE UNIQUE INDEX IF NOT EXISTS ventes_ref_client_idx ON ventes(boutique_id, ref_client) WHERE ref_client IS NOT NULL;

-- Vente au détail de toute petite quantité (« pour 5 F ») : 6 décimales au lieu de 3. Ne s'exécute qu'une fois.
DO $$
BEGIN
  IF (SELECT numeric_scale FROM information_schema.columns WHERE table_schema = current_schema() AND table_name = 'produits' AND column_name = 'stock') = 3 THEN
    ALTER TABLE produits ALTER COLUMN stock TYPE NUMERIC(18,6), ALTER COLUMN seuil_alerte TYPE NUMERIC(18,6);
    ALTER TABLE lignes_vente ALTER COLUMN quantite TYPE NUMERIC(18,6), ALTER COLUMN quantite_stock TYPE NUMERIC(18,6);
  END IF;
END $$;
-- Les mots du commerçant : autres noms du produit (séparés par des virgules) et petites mesures de vente
-- mesures = [{"nom": "verre", "parts": 20, "prix": 50}] : 20 verres dans 1 unité de détail (1 kg), 50 F le verre
ALTER TABLE produits ADD COLUMN IF NOT EXISTS autres_noms TEXT;
ALTER TABLE produits ADD COLUMN IF NOT EXISTS mesures JSONB NOT NULL DEFAULT '[]';
