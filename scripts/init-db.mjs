// Crée les tables si elles n'existent pas encore.
// Lancé automatiquement à chaque build (Vercel) et via `npm run db:init`.
import { readFileSync } from "node:fs";
import postgres from "postgres";

const url = process.env.DATABASE_URL || process.env.POSTGRES_URL;
if (!url) {
  console.warn("[init-db] Aucune DATABASE_URL : tables non créées (étape ignorée).");
  process.exit(0);
}

const sql = postgres(url, { max: 1, onnotice: () => {} });
const schema = readFileSync(new URL("./schema.sql", import.meta.url), "utf8");
try {
  await sql.unsafe(schema);
  console.log("[init-db] Base de données prête.");
} catch (e) {
  console.error("[init-db] Erreur :", e.message);
  process.exitCode = 1;
} finally {
  await sql.end();
}
