import { lireSession } from "@/lib/session";
import { obtenirDevise } from "@/lib/devise";
import { creerTraducteur } from "@/lib/i18n";
import { dictionnaire, lireLangue } from "@/lib/i18n/serveur";
import { lireMois, nomMois, rapportMois, ventesDuMois } from "@/lib/rapport";
import { rapportExcel } from "@/lib/rapportExcel";
import { rapportPdf } from "@/lib/rapportPdf";

/** Téléchargement du bilan d'un mois : /api/rapports/pdf?mois=2026-12 ou /api/rapports/xlsx?mois=2026-12 (gérant seulement). */
export async function GET(req: Request, { params }: { params: Promise<{ format: string }> }) {
  const { format } = await params;
  if (format !== "pdf" && format !== "xlsx") return new Response(null, { status: 404 });
  const s = await lireSession();
  if (!s) return Response.redirect(new URL("/connexion", req.url), 302);
  if (s.role !== "proprietaire") return new Response(null, { status: 403 });
  const mois = lireMois(new URL(req.url).searchParams.get("mois"));
  const [devise, choisie, r] = await Promise.all([obtenirDevise(), lireLangue(), rapportMois(s.boutiqueId, mois)]);
  // Le PDF ne sait pas mélanger arabe et chiffres sur une même ligne : en arabe, il est écrit en français (l'Excel reste en arabe)
  const langue = format === "pdf" && choisie === "ar" ? "fr" : choisie;
  const t = creerTraducteur(dictionnaire(langue), { devise });
  const o = { t, devise, boutique: s.boutique, mois: nomMois(mois, langue) };
  const corps = format === "pdf" ? await rapportPdf(r, o) : await rapportExcel(r, await ventesDuMois(s.boutiqueId, mois), o);
  return new Response(new Uint8Array(corps), {
    headers: {
      "Content-Type": format === "pdf" ? "application/pdf" : "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="rapport-${mois}.${format}"`,
      "Cache-Control": "private, no-store",
    },
  });
}
