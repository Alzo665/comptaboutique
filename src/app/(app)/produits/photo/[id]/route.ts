import { sql } from "@/lib/db";
import { lireSession } from "@/lib/session";

/** Photo d'un produit, visible seulement par sa boutique. L'adresse contient ?v=… : on peut la garder longtemps en cache. */
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const s = await lireSession();
  if (!s) return new Response(null, { status: 401 });
  const id = Number((await params).id);
  if (!Number.isInteger(id) || id <= 0) return new Response(null, { status: 404 });
  const [p] = await sql`SELECT photo, photo_type FROM produits WHERE id = ${id} AND boutique_id = ${s.boutiqueId} AND photo IS NOT NULL`;
  if (!p) return new Response(null, { status: 404 });
  return new Response(new Uint8Array(p.photo as Buffer), {
    headers: {
      "Content-Type": p.photo_type === "image/jpeg" ? "image/jpeg" : "image/webp",
      "Cache-Control": "private, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
