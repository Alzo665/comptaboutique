import {
  Apple, Axe, Baby, Banana, Battery, Bean, Beef, BottleWine, Brush, Bubbles, Candy, Carrot, Cheese, Cherry, Cigarette,
  Citrus, Coffee, Cookie, CookingPot, Croissant, Cuboid, CupSoda, Cylinder, Droplet, Drumstick, Egg, Fish, Flame,
  FlameKindling, Footprints, GlassWater, Grid2x2, Hexagon, IceCreamCone, Leaf, LeafyGreen, Lightbulb, Lollipop, Milk, Nut,
  Package, PaintBucket, Pencil, Pill, Popcorn, Salad, Sandwich, Scroll, Shirt, ShoppingBag, Smartphone, Snowflake, Soup,
  Sparkle, Sprout, SprayCan, Square, TreePalm, Vegan, WashingMachine, Wheat, type LucideIcon,
} from "lucide-react";

/**
 * Pictogramme affiché pour chaque image toute prête d'un produit.
 * La clé reste l'emoji enregistré en base (compatibilité avec les produits existants),
 * mais l'écran montre une icône dessinée, de la même couleur quel que soit le téléphone.
 */
type Famille = "epicerie" | "laitier" | "frais" | "proteine" | "boisson" | "hygiene" | "maison" | "divers";

export const COULEURS_FAMILLE: Record<Famille, string> = {
  epicerie: "bg-or-50 text-or-700 ring-or-600/15",
  laitier: "bg-sky-50 text-sky-700 ring-sky-600/15",
  frais: "bg-marque-50 text-marque-700 ring-marque-600/15",
  proteine: "bg-rose-50 text-rose-700 ring-rose-600/15",
  boisson: "bg-cyan-50 text-cyan-700 ring-cyan-600/15",
  hygiene: "bg-teal-50 text-teal-700 ring-teal-600/15",
  maison: "bg-orange-50 text-orange-700 ring-orange-600/15",
  divers: "bg-encre-100 text-encre-600 ring-encre-900/10",
};

export const PICTOS: Record<string, { icone: LucideIcon; famille: Famille }> = {
  "🍚": { icone: Soup, famille: "epicerie" }, "🌾": { icone: Wheat, famille: "epicerie" },
  "🧂": { icone: Sparkle, famille: "epicerie" }, "🍬": { icone: Candy, famille: "epicerie" },
  "🫗": { icone: Droplet, famille: "epicerie" }, "🥛": { icone: Milk, famille: "laitier" },
  "🍼": { icone: Baby, famille: "laitier" }, "🧈": { icone: Cuboid, famille: "laitier" },
  "🧀": { icone: Cheese, famille: "laitier" }, "🥚": { icone: Egg, famille: "laitier" },
  "🍞": { icone: Sandwich, famille: "epicerie" }, "🥖": { icone: Croissant, famille: "epicerie" },
  "🍪": { icone: Cookie, famille: "epicerie" }, "🍟": { icone: Popcorn, famille: "epicerie" },
  "🍫": { icone: Square, famille: "epicerie" }, "🍭": { icone: Lollipop, famille: "epicerie" },
  "🍝": { icone: CookingPot, famille: "epicerie" }, "🥫": { icone: Cylinder, famille: "epicerie" },
  "🍅": { icone: Cherry, famille: "frais" }, "🧅": { icone: Sprout, famille: "frais" },
  "🧄": { icone: Vegan, famille: "frais" }, "🥔": { icone: Bean, famille: "frais" },
  "🌶️": { icone: Flame, famille: "frais" }, "🥕": { icone: Carrot, famille: "frais" },
  "🥬": { icone: Salad, famille: "frais" }, "🌽": { icone: Wheat, famille: "frais" },
  "🥜": { icone: Nut, famille: "frais" }, "🫘": { icone: Bean, famille: "frais" },
  "🐟": { icone: Fish, famille: "proteine" }, "🍗": { icone: Drumstick, famille: "proteine" },
  "🥩": { icone: Beef, famille: "proteine" }, "🍌": { icone: Banana, famille: "frais" },
  "🍊": { icone: Citrus, famille: "frais" }, "🥭": { icone: Apple, famille: "frais" },
  "🍉": { icone: Cherry, famille: "frais" }, "🥥": { icone: TreePalm, famille: "frais" },
  "🍋": { icone: Citrus, famille: "frais" }, "🍯": { icone: Hexagon, famille: "epicerie" },
  "☕": { icone: Coffee, famille: "boisson" }, "🫖": { icone: Leaf, famille: "boisson" },
  "💧": { icone: GlassWater, famille: "boisson" }, "🥤": { icone: CupSoda, famille: "boisson" },
  "🧃": { icone: LeafyGreen, famille: "boisson" }, "🍾": { icone: BottleWine, famille: "boisson" },
  "🧊": { icone: Snowflake, famille: "boisson" }, "🍦": { icone: IceCreamCone, famille: "laitier" },
  "🧼": { icone: Bubbles, famille: "hygiene" }, "🧴": { icone: SprayCan, famille: "hygiene" },
  "🪥": { icone: Brush, famille: "hygiene" }, "🧻": { icone: Scroll, famille: "hygiene" },
  "🧽": { icone: Grid2x2, famille: "hygiene" }, "🪣": { icone: PaintBucket, famille: "maison" },
  "🧺": { icone: WashingMachine, famille: "hygiene" }, "🕯️": { icone: FlameKindling, famille: "maison" },
  "🔋": { icone: Battery, famille: "maison" }, "💡": { icone: Lightbulb, famille: "maison" },
  "🔥": { icone: Flame, famille: "maison" }, "🪵": { icone: Axe, famille: "maison" },
  "🚬": { icone: Cigarette, famille: "divers" }, "📱": { icone: Smartphone, famille: "divers" },
  "✏️": { icone: Pencil, famille: "divers" }, "👕": { icone: Shirt, famille: "divers" },
  "👟": { icone: Footprints, famille: "divers" }, "💊": { icone: Pill, famille: "divers" },
  "🛍️": { icone: ShoppingBag, famille: "divers" }, "📦": { icone: Package, famille: "divers" },
};

/** Icône d'un produit à partir de sa clé (emoji enregistré) ; icône « carton » par défaut. */
export function picto(cle: string | null | undefined) {
  return (cle && PICTOS[cle]) || null;
}
