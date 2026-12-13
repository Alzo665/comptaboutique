import { sql } from "@/lib/db";
import { exigerSession } from "@/lib/session";
import Link from "next/link";
import { obtenirT } from "@/lib/i18n/serveur";
import { etatAbonnement } from "@/lib/abonnement";
import { dateCourte } from "@/lib/format";
import { ChangerMotDePasse } from "./ChangerMotDePasse";
import { CodeSecours } from "./CodeSecours";
import { ChoixDevise } from "./ChoixDevise";

export const dynamic = "force-dynamic";

export default async function Compte({
  searchParams,
}: {
  searchParams: Promise<{ bienvenue?: string; reinitialise?: string }>;
}) {
  const s = await exigerSession();
  const t = await obtenirT();
  const abo = await etatAbonnement(s);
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

      <Link href="/abonnement" className="carte flex items-center justify-between gap-3 hover:border-marque-500">
        <div>
          <p className="font-semibold">💳 {t("abo.titre")}</p>
          <p className={`text-sm ${abo.actif ? "text-marque-700" : "text-red-600"}`}>
            {abo.actif ? t("abo.actifJusquau", { date: dateCourte(abo.fin) }) : t("abo.expireDepuis", { date: dateCourte(abo.fin) })}
          </p>
        </div>
        <span className="text-gray-400">›</span>
      </Link>

      <section className="carte space-y-3">
        <h2 className="text-lg font-semibold">💵 {t("devise.titre")}</h2>
        <ChoixDevise />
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
