/**
 * Images toutes prêtes pour les produits courants d'une boutique au Sénégal.
 * L'emoji sert seulement de clé enregistrée en base : l'écran affiche le pictogramme dessiné
 * correspondant (voir lib/pictos.ts).
 */
export const ICONES: { e: string; n: string }[] = [
  { e: "🍚", n: "riz" }, { e: "🌾", n: "mil, céréales" }, { e: "🧂", n: "sel" }, { e: "🍬", n: "bonbon, sucre" },
  { e: "🫗", n: "huile" }, { e: "🥛", n: "lait" }, { e: "🍼", n: "lait bébé" }, { e: "🧈", n: "beurre" },
  { e: "🧀", n: "fromage" }, { e: "🥚", n: "œufs" }, { e: "🍞", n: "pain" }, { e: "🥖", n: "baguette" },
  { e: "🍪", n: "biscuits" }, { e: "🍟", n: "chips" }, { e: "🍫", n: "chocolat" }, { e: "🍭", n: "sucette" },
  { e: "🍝", n: "pâtes" }, { e: "🥫", n: "conserve, tomate" }, { e: "🍅", n: "tomate" }, { e: "🧅", n: "oignon" },
  { e: "🧄", n: "ail" }, { e: "🥔", n: "pomme_de_terre" }, { e: "🌶️", n: "piment" }, { e: "🥕", n: "carotte" },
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

/**
 * Image proposée d'office d'après le nom du produit (mots courants au Sénégal).
 * L'ordre compte : « huile de coco » → huile, « lessive » avant « savon ».
 */
const MOTS: [string, string][] = [
  ["🍦", "yaourt thiakry creme_glacee"], ["📱", "credit recharge orange_money wave"],
  ["🍼", "bebe biberon cerelac"], ["🥛", "lait vitalait laicran caille lait_caille"],
  ["🧺", "lessive detergent javel omo"], ["🧴", "pommade lotion creme parfum deodorant"],
  ["🫗", "huile"], ["🍚", "riz"], ["🌾", "mil sorgho fonio farine semoule couscous arraw cere"],
  ["🧂", "sel cube cubes bouillon jumbo maggi adja poivre"], ["🍬", "bonbon bonbons sucre caramel"],
  ["🧈", "beurre margarine"], ["🧀", "fromage vache_qui_rit"], ["🥚", "oeuf oeufs"],
  ["🥖", "baguette tapalapa"], ["🍞", "pain pains"], ["🍪", "biscuit biscuits gateau gateaux galette"],
  ["🍟", "chips frites"], ["🍫", "chocolat chocopain nutella"], ["🍭", "sucette sucettes"],
  ["🍝", "pate pates spaghetti macaroni vermicelle"], ["🥫", "concentre conserve sardine sardines boite"],
  ["🍅", "tomate tomates"], ["🧅", "oignon oignons"], ["🧄", "ail"], ["🥔", "patate patates pomme_de_terre"],
  ["🌶️", "piment piments"], ["🥕", "carotte carottes"], ["🥬", "salade chou legume legumes gombo aubergine"],
  ["🌽", "mais"], ["🥜", "arachide arachides cacahuete cacahuetes"], ["🫘", "niebe haricot haricots lentille lentilles"],
  ["🐟", "poisson guedj yet kethiakh"], ["🍗", "poulet poulets volaille"], ["🥩", "viande boeuf mouton"],
  ["🍌", "banane bananes"], ["🍊", "orange oranges mandarine"], ["🥭", "mangue mangues"], ["🍉", "pasteque"],
  ["🥥", "coco"], ["🍋", "citron citrons"], ["🍯", "miel confiture"], ["☕", "cafe nescafe touba"],
  ["🫖", "the attaya lipton"], ["💧", "eau kirene"], ["🥤", "soda coca fanta sprite gazelle limonade"],
  ["🧃", "jus bissap bouye gingembre"], ["🍾", "bouteille bouteilles"], ["🧊", "glace glacon glacons"],
  ["🧼", "savon savons"], ["🪥", "brosse dentifrice"],
  ["🧻", "papier mouchoir mouchoirs couche couches"], ["🧽", "eponge"], ["🪣", "seau bassine"],
  ["🕯️", "bougie bougies"], ["🔋", "pile piles"], ["💡", "ampoule lampe torche"],
  ["🔥", "gaz charbon allumette allumettes"], ["🪵", "bois"], ["🚬", "cigarette cigarettes tabac"],
  ["✏️", "cahier cahiers stylo stylos bic crayon"],
  ["👕", "habit habits tissu pagne"], ["👟", "chaussure chaussures sandale sandales"],
  ["💊", "medicament paracetamol"], ["🛍️", "sachet sachets"], ["📦", "carton cartons"],
];
const normaliser = (s: string) => ` ${s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, " ")} `;
const INDEX = MOTS.map(([e, mots]) => [e, mots.split(" ").map((m) => ` ${m.replace(/_/g, " ")} `)] as const);

export function suggererIcone(nom: string): string | null {
  const n = normaliser(nom);
  for (const [e, mots] of INDEX) if (mots.some((m) => n.includes(m))) return e;
  return null;
}
