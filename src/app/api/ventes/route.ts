import { enregistrerVente } from "@/lib/vente";
import { lireSession } from "@/lib/session";

/**
 * Enregistrement d'une vente depuis la caisse. Une adresse fixe, et non une action serveur : une caisse ouverte hors ligne
 * depuis plusieurs jours doit pouvoir envoyer ses ventes même si l'application a été mise à jour entre-temps.
 */
export async function POST(req: Request) {
  if (!req.headers.get("content-type")?.startsWith("application/json")) return new Response(null, { status: 415 });
  const s = await lireSession();
  if (!s) return Response.json({ ok: false, erreur: "horsligne.reconnexion" }, { status: 401 });
  let donnees: unknown;
  try { donnees = await req.json(); } catch { return new Response(null, { status: 400 }); }
  const r = await enregistrerVente(s, donnees);
  return Response.json(r, { status: !r.ok && r.panne ? 500 : 200 });
}
