import { sql } from "@/lib/db";
import { exigerSession } from "@/lib/session";
import { GestionDettes, type Dette } from "./GestionDettes";

export const dynamic = "force-dynamic";

export default async function PageDettes() {
  const s = await exigerSession();
  const dettes = await sql<Dette[]>`
    SELECT id, type, personne, telephone, montant, description,
           to_char(date_dette, 'YYYY-MM-DD') AS date_dette,
           to_char(echeance, 'YYYY-MM-DD') AS echeance,
           rembourse, date_remboursement
    FROM dettes WHERE boutique_id = ${s.boutiqueId}
    ORDER BY rembourse ASC, COALESCE(echeance, date_dette) ASC, id DESC
    LIMIT 300`;
  return <GestionDettes dettes={dettes.map((d) => ({ ...d, date_remboursement: d.date_remboursement ? String(d.date_remboursement) : null }))} />;
}
