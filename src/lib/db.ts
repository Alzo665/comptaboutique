import postgres from "postgres";

const globalForDb = globalThis as unknown as { sql?: ReturnType<typeof postgres> };

function creer() {
  const url = process.env.DATABASE_URL || process.env.POSTGRES_URL;
  if (!url) throw new Error("DATABASE_URL n'est pas configurée.");
  return postgres(url, { max: 5, idle_timeout: 20, onnotice: () => {} });
}

export const sql = globalForDb.sql ?? creer();
if (process.env.NODE_ENV !== "production") globalForDb.sql = sql;
