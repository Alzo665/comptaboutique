import "server-only";
import { sql } from "@/lib/db";
import { MODES_PAIEMENT } from "@/lib/format";

const deux = (n: number) => String(n).padStart(2, "0");
export const moisActuel = () => new Date().toISOString().slice(0, 7);
/** Mois demandé (« 2026-12 »), ou le mois en cours s'il est absent, invalide ou futur. */
export function lireMois(v: unknown): string {
  return typeof v === "string" && /^20\d\d-(0[1-9]|1[0-2])$/.test(v) && v <= moisActuel() ? v : moisActuel();
}
export function decalerMois(mois: string, n: number): string {
  const [a, m] = mois.split("-").map(Number);
  const d = new Date(Date.UTC(a, m - 1 + n, 1));
  return `${d.getUTCFullYear()}-${deux(d.getUTCMonth() + 1)}`;
}
export function nomMois(mois: string, langue: string): string {
  const locale = ({ en: "en-GB", ar: "ar-u-nu-latn", pt: "pt-PT", es: "es-ES" } as Record<string, string>)[langue] ?? "fr-FR";
  return new Intl.DateTimeFormat(locale, { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${mois}-01T00:00:00Z`));
}

/**
 * Bilan d'un mois. Mêmes règles que le tableau de bord : la consigne n'est pas une vente,
 * marge = ventes − coût d'achat, bénéfice net = marge − dépenses ; une vente à crédit compte le jour de la vente.
 */
export async function rapportMois(b: number, mois: string) {
  const debut = `${mois}-01`, fin = `${decalerMois(mois, 1)}-01`;
  const [[tot], jV, jD, modes, vendeurs, produits, categories, depenses] = await Promise.all([
    sql`SELECT COALESCE(SUM(total),0)::float8 AS ca, COALESCE(SUM(benefice),0)::float8 AS marge, COUNT(*)::int AS nb
        FROM ventes WHERE boutique_id = ${b} AND created_at >= ${debut}::date AND created_at < ${fin}::date`,
    sql`SELECT to_char(created_at, 'YYYY-MM-DD') AS jour, SUM(total)::float8 AS ca, SUM(benefice)::float8 AS marge, COUNT(*)::int AS nb
        FROM ventes WHERE boutique_id = ${b} AND created_at >= ${debut}::date AND created_at < ${fin}::date GROUP BY 1`,
    sql`SELECT to_char(date_depense, 'YYYY-MM-DD') AS jour, SUM(montant)::float8 AS total
        FROM depenses WHERE boutique_id = ${b} AND date_depense >= ${debut}::date AND date_depense < ${fin}::date GROUP BY 1`,
    sql`SELECT mode_paiement AS mode, SUM(total)::float8 AS ca, COUNT(*)::int AS nb
        FROM ventes WHERE boutique_id = ${b} AND created_at >= ${debut}::date AND created_at < ${fin}::date GROUP BY 1`,
    sql`SELECT COALESCE(u.nom, '?') AS nom, SUM(v.total)::float8 AS ca, COUNT(*)::int AS nb
        FROM ventes v LEFT JOIN utilisateurs u ON u.id = v.utilisateur_id
        WHERE v.boutique_id = ${b} AND v.created_at >= ${debut}::date AND v.created_at < ${fin}::date GROUP BY u.id, u.nom ORDER BY ca DESC`,
    sql`SELECT lv.nom_produit AS nom, SUM(lv.quantite)::float8 AS qte, SUM(COALESCE(lv.montant, round(lv.prix_unitaire * lv.quantite)))::float8 AS ca
        FROM lignes_vente lv JOIN ventes v ON v.id = lv.vente_id
        WHERE v.boutique_id = ${b} AND v.created_at >= ${debut}::date AND v.created_at < ${fin}::date GROUP BY 1 ORDER BY ca DESC, nom`,
    sql`SELECT categorie, SUM(montant)::float8 AS total FROM depenses
        WHERE boutique_id = ${b} AND date_depense >= ${debut}::date AND date_depense < ${fin}::date GROUP BY 1 ORDER BY total DESC`,
    sql`SELECT to_char(date_depense, 'YYYY-MM-DD') AS jour, libelle, categorie, montant FROM depenses
        WHERE boutique_id = ${b} AND date_depense >= ${debut}::date AND date_depense < ${fin}::date ORDER BY date_depense, id`,
  ]);
  const jours = new Map<string, { jour: string; ca: number; marge: number; nb: number; depenses: number }>();
  const ligne = (jour: string) => {
    if (!jours.has(jour)) jours.set(jour, { jour, ca: 0, marge: 0, nb: 0, depenses: 0 });
    return jours.get(jour)!;
  };
  for (const v of jV) Object.assign(ligne(v.jour), { ca: v.ca, marge: v.marge, nb: v.nb });
  for (const d of jD) ligne(d.jour).depenses = d.total;
  const totalDepenses = categories.reduce((a, c) => a + c.total, 0);
  return {
    mois,
    ca: tot.ca as number, marge: tot.marge as number, nb: tot.nb as number, depensesTotal: totalDepenses as number, net: (tot.marge - totalDepenses) as number,
    parJour: [...jours.values()].sort((a, z) => a.jour.localeCompare(z.jour)),
    modes: MODES_PAIEMENT.flatMap((m) => modes.filter((x) => x.mode === m)) as unknown as { mode: string; ca: number; nb: number }[],
    vendeurs: [...vendeurs] as unknown as { nom: string; ca: number; nb: number }[],
    produits: [...produits] as unknown as { nom: string; qte: number; ca: number }[],
    categories: [...categories] as unknown as { categorie: string; total: number }[],
    depenses: [...depenses] as unknown as { jour: string; libelle: string; categorie: string; montant: number }[],
  };
}
export type Rapport = Awaited<ReturnType<typeof rapportMois>>;

/** Toutes les ventes du mois, une par une (fichier Excel). */
export async function ventesDuMois(b: number, mois: string) {
  return sql<{ id: number; date: Date; articles: string | null; client: string | null; vendeur: string | null; mode: string; total: number; benefice: number; consigne: number }[]>`
    SELECT v.id, v.created_at AS date, v.client, u.nom AS vendeur, v.mode_paiement AS mode, v.total, v.benefice, v.consigne,
           (SELECT string_agg(lv.nom_produit || ' × ' || replace(CASE WHEN lv.quantite = trunc(lv.quantite) THEN trunc(lv.quantite)::text ELSE rtrim(lv.quantite::text, '0') END, '.', ','), ', ' ORDER BY lv.id)
            FROM lignes_vente lv WHERE lv.vente_id = v.id) AS articles
    FROM ventes v LEFT JOIN utilisateurs u ON u.id = v.utilisateur_id
    WHERE v.boutique_id = ${b} AND v.created_at >= ${`${mois}-01`}::date AND v.created_at < ${`${decalerMois(mois, 1)}-01`}::date
    ORDER BY v.created_at, v.id`;
}
