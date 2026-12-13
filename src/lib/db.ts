import postgres from "postgres";

const globalForDb = globalThis as unknown as { sql?: ReturnType<typeof postgres> };

function creer() {
  const url = process.env.DATABASE_URL || process.env.POSTGRES_URL;
  if (!url) throw new Error("DATABASE_URL n'est pas configurée.");
  return postgres(url, {
    max: 5, idle_timeout: 20, onnotice: () => {},
    // Les quantités (stock, quantités vendues) sont en NUMERIC pour accepter 0,5 kg : on les lit comme des nombres.
    types: { numeric: { to: 1700, from: [1700], serialize: (x: number) => String(x), parse: (x: string) => Number(x) } },
  });
}

export const sql = globalForDb.sql ?? creer();
if (process.env.NODE_ENV !== "production") globalForDb.sql = sql;
