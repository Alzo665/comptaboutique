import { ImageResponse } from "next/og";
import { svgIcone } from "@/lib/icone";

/** Icônes PNG de l'application installable : 192 et 512 px (coins arrondis), 180 px pour iPhone et 512m « maskable » (carré plein). */
export async function GET(_req: Request, { params }: { params: Promise<{ taille: string }> }) {
  const { taille } = await params;
  const maskable = taille.endsWith("m");
  const n = parseInt(taille, 10);
  const px = n === 512 ? 512 : n === 180 ? 180 : 192;
  const plein = maskable || px === 180;
  const svg = svgIcone({ arrondi: !plein, echelle: maskable ? 0.78 : 1 });
  const src = `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`;
  return new ImageResponse(
    // eslint-disable-next-line @next/next/no-img-element
    (<img src={src} width={px} height={px} alt="" />),
    { width: px, height: px, headers: { "Cache-Control": "public, max-age=86400" } },
  );
}
