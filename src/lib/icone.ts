export const VERT_ICONE = "#14663d";

/** Icône de l'application installable : une boutique blanche sur fond vert, avec le point doré de la marque. */
export function svgIcone({ arrondi = true, echelle = 1 }: { arrondi?: boolean; echelle?: number } = {}) {
  const t = "stroke=\"#fff\" stroke-width=\"22\" stroke-linecap=\"round\" stroke-linejoin=\"round\" fill=\"none\"";
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
<rect width="512" height="512" rx="${arrondi ? 115 : 0}" fill="${VERT_ICONE}"/>
<g transform="translate(256 256) scale(${echelle}) translate(-256 -256)">
<path ${t} d="M132 214 L150 140 H362 L380 214"/>
<path ${t} d="M132 214 a31 31 0 0 0 62 0 a31 31 0 0 0 62 0 a31 31 0 0 0 62 0 a31 31 0 0 0 62 0"/>
<path ${t} d="M150 250 V372 H362 V250"/>
<path ${t} d="M226 372 V306 H286 V372"/>
<circle cx="372" cy="368" r="34" fill="#e8a52f" stroke="${VERT_ICONE}" stroke-width="14"/>
</g>
</svg>`;
}
