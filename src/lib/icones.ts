/**
 * Images toutes prêtes pour les produits courants d'une boutique au Sénégal.
 * Ce sont des emojis : affichés par le téléphone lui-même, sans internet ni téléchargement.
 */
export const ICONES: { e: string; n: string }[] = [
  { e: "🍚", n: "riz" }, { e: "🌾", n: "mil, céréales" }, { e: "🧂", n: "sel" }, { e: "🍬", n: "bonbon, sucre" },
  { e: "🫗", n: "huile" }, { e: "🥛", n: "lait" }, { e: "🍼", n: "lait bébé" }, { e: "🧈", n: "beurre" },
  { e: "🧀", n: "fromage" }, { e: "🥚", n: "œufs" }, { e: "🍞", n: "pain" }, { e: "🥖", n: "baguette" },
  { e: "🍪", n: "biscuits" }, { e: "🍟", n: "chips" }, { e: "🍫", n: "chocolat" }, { e: "🍭", n: "sucette" },
  { e: "🍝", n: "pâtes" }, { e: "🥫", n: "conserve, tomate" }, { e: "🍅", n: "tomate" }, { e: "🧅", n: "oignon" },
  { e: "🧄", n: "ail" }, { e: "🥔", n: "pomme de terre" }, { e: "🌶️", n: "piment" }, { e: "🥕", n: "carotte" },
  { e: "🥬", n: "légumes" }, { e: "🌽", n: "maïs" }, { e: "🥜", n: "arachide" }, { e: "🫘", n: "niébé, haricots" },
  { e: "🐟", n: "poisson" }, { e: "🍗", n: "poulet" }, { e: "🥩", n: "viande" }, { e: "🍌", n: "banane" },
  { e: "🍊", n: "orange" }, { e: "🥭", n: "mangue" }, { e: "🍉", n: "pastèque" }, { e: "🥥", n: "coco" },
  { e: "🍋", n: "citron" }, { e: "🍯", n: "miel" }, { e: "☕", n: "café" }, { e: "🫖", n: "thé (attaya)" },
  { e: "💧", n: "eau" }, { e: "🥤", n: "soda" }, { e: "🧃", n: "jus" }, { e: "🍾", n: "bouteille" },
  { e: "🧊", n: "glace" }, { e: "🍦", n: "glace, yaourt" }, { e: "🧼", n: "savon" }, { e: "🧴", n: "crème, lotion" },
  { e: "🪥", n: "brosse à dents" }, { e: "🧻", n: "papier" }, { e: "🧽", n: "éponge" }, { e: "🪣", n: "seau" },
  { e: "🧺", n: "lessive" }, { e: "🕯️", n: "bougie" }, { e: "🔋", n: "piles" }, { e: "💡", n: "ampoule" },
  { e: "🔥", n: "gaz, charbon" }, { e: "🪵", n: "bois" }, { e: "🚬", n: "cigarettes" }, { e: "📱", n: "crédit téléphone" },
  { e: "✏️", n: "fournitures" }, { e: "👕", n: "habits" }, { e: "👟", n: "chaussures" }, { e: "💊", n: "pharmacie" },
  { e: "🛍️", n: "sachet" }, { e: "📦", n: "carton" },
];
export const EMOJIS = new Set(ICONES.map((i) => i.e));
