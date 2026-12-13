import { suggererIcone } from "@/lib/icones";

/** Image d'un produit : sa photo, sinon son image toute prête (choisie, ou devinée d'après le nom), sinon sa première lettre sur une couleur. */
const COULEURS = ["bg-amber-100 text-amber-800", "bg-sky-100 text-sky-800", "bg-rose-100 text-rose-800", "bg-lime-100 text-lime-800", "bg-violet-100 text-violet-800", "bg-orange-100 text-orange-800"];

export function ImageProduit({ p, taille = 48, className = "" }: {
  p: { id: number; nom: string; icone?: string | null; photo_v?: number | null };
  taille?: number; className?: string;
}) {
  const style = { width: taille, height: taille };
  if (p.photo_v) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={`/produits/photo/${p.id}?v=${p.photo_v}`} alt="" width={taille} height={taille} loading="lazy" decoding="async"
      className={`shrink-0 rounded-lg bg-gray-100 object-cover ${className}`} style={style} />;
  }
  const icone = p.icone || suggererIcone(p.nom);
  if (icone) {
    return <span aria-hidden className={`flex shrink-0 items-center justify-center rounded-lg bg-gray-50 leading-none ${className}`}
      style={{ ...style, fontSize: Math.round(taille * 0.62) }}>{icone}</span>;
  }
  const c = COULEURS[(p.nom.codePointAt(0) ?? 0) % COULEURS.length];
  return <span aria-hidden className={`flex shrink-0 items-center justify-center rounded-lg font-bold leading-none ${c} ${className}`}
    style={{ ...style, fontSize: Math.round(taille * 0.45) }}>{(p.nom.trim()[0] ?? "?").toUpperCase()}</span>;
}
