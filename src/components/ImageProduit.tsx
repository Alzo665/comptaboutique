import { suggererIcone } from "@/lib/icones";
import { COULEURS_FAMILLE, picto } from "@/lib/pictos";

/** Image d'un produit : sa photo, sinon son pictogramme (choisi, ou deviné d'après le nom), sinon sa première lettre sur une couleur. */
const COULEURS = [
  "bg-or-50 text-or-700 ring-or-600/15", "bg-sky-50 text-sky-700 ring-sky-600/15", "bg-rose-50 text-rose-700 ring-rose-600/15",
  "bg-marque-50 text-marque-700 ring-marque-600/15", "bg-teal-50 text-teal-700 ring-teal-600/15", "bg-orange-50 text-orange-700 ring-orange-600/15",
];

export function ImageProduit({ p, taille = 48, className = "" }: {
  p: { id: number; nom: string; icone?: string | null; photo_v?: number | null };
  taille?: number; className?: string;
}) {
  const style = { width: taille, height: taille };
  const arrondi = taille >= 56 ? "rounded-2xl" : taille >= 36 ? "rounded-xl" : "rounded-lg";
  if (p.photo_v) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={`/produits/photo/${p.id}?v=${p.photo_v}`} alt="" width={taille} height={taille} loading="lazy" decoding="async"
      className={`shrink-0 bg-encre-100 object-cover ring-1 ring-inset ring-encre-900/5 ${arrondi} ${className}`} style={style} />;
  }
  const pi = picto(p.icone || suggererIcone(p.nom));
  if (pi) {
    const Icone = pi.icone;
    return (
      <span aria-hidden className={`flex shrink-0 items-center justify-center ring-1 ring-inset ${arrondi} ${COULEURS_FAMILLE[pi.famille]} ${className}`} style={style}>
        <Icone size={Math.round(taille * 0.46)} strokeWidth={taille >= 56 ? 1.6 : 1.9} />
      </span>
    );
  }
  const c = COULEURS[(p.nom.codePointAt(0) ?? 0) % COULEURS.length];
  return <span aria-hidden className={`flex shrink-0 items-center justify-center font-display font-semibold leading-none ring-1 ring-inset ${arrondi} ${c} ${className}`}
    style={{ ...style, fontSize: Math.round(taille * 0.42) }}>{(p.nom.trim()[0] ?? "?").toUpperCase()}</span>;
}
