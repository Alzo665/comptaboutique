import { sql } from "@/lib/db";
import { exigerSession } from "@/lib/session";
import { obtenirT } from "@/lib/i18n/serveur";
import { ChangerMotDePasse } from "./ChangerMotDePasse";
import { CodeSecours } from "./CodeSecours";

export const dynamic = "force-dynamic";

export default async function Compte({
  searchParams,
}: {
  searchParams: Promise<{ bienvenue?: string; reinitialise?: string }>;
}) {
  const s = await exigerSession();
  const t = await obtenirT();
  const { bienvenue, reinitialise } = await searchParams;
  const [u] = await sql`SELECT telephone, code_secours IS NOT NULL AS a_code FROM utilisateurs WHERE id = ${s.utilisateurId}`;

  return (
    <div className="mx-auto max-w-lg space-y-6">
      <h1 className="text-2xl font-bold">{t("compte.titre")}</h1>

      {bienvenue && (
        <p className="rounded-lg bg-marque-50 px-3 py-2 text-sm text-marque-700">
          {t("compte.bienvenue")}
        </p>
      )}
      {reinitialise && (
        <p className="rounded-lg bg-marque-50 px-3 py-2 text-sm text-marque-700">
          {t("compte.reinitialise")}
        </p>
      )}

      <section className="carte space-y-1">
        <p className="font-semibold">{s.nom}</p>
        <p className="text-sm text-gray-600">{s.boutique} · {u?.telephone}</p>
      </section>

      <section className="carte space-y-3">
        <h2 className="text-lg font-semibold">{t("compte.codeTitre")}</h2>
        <CodeSecours aDejaUnCode={Boolean(u?.a_code)} />
      </section>

      <section className="carte space-y-3">
        <h2 className="text-lg font-semibold">{t("compte.changerTitre")}</h2>
        <ChangerMotDePasse />
      </section>
    </div>
  );
}
