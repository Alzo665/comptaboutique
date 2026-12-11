import { sql } from "@/lib/db";
import { exigerSession } from "@/lib/session";
import { ChangerMotDePasse } from "./ChangerMotDePasse";
import { CodeSecours } from "./CodeSecours";

export const dynamic = "force-dynamic";

export default async function Compte({
  searchParams,
}: {
  searchParams: Promise<{ bienvenue?: string; reinitialise?: string }>;
}) {
  const s = await exigerSession();
  const { bienvenue, reinitialise } = await searchParams;
  const [u] = await sql`SELECT telephone, code_secours IS NOT NULL AS a_code FROM utilisateurs WHERE id = ${s.utilisateurId}`;

  return (
    <div className="mx-auto max-w-lg space-y-6">
      <h1 className="text-2xl font-bold">Mon compte</h1>

      {bienvenue && (
        <p className="rounded-lg bg-marque-50 px-3 py-2 text-sm text-marque-700">
          🎉 Votre boutique est créée ! Dernière étape : créez votre code de secours ci-dessous.
        </p>
      )}
      {reinitialise && (
        <p className="rounded-lg bg-marque-50 px-3 py-2 text-sm text-marque-700">
          ✅ Mot de passe changé. Votre ancien code de secours a été utilisé : créez-en un nouveau ci-dessous.
        </p>
      )}

      <section className="carte space-y-1">
        <p className="font-semibold">{s.nom}</p>
        <p className="text-sm text-gray-600">{s.boutique} · {u?.telephone}</p>
      </section>

      <section className="carte space-y-3">
        <h2 className="text-lg font-semibold">🔑 Code de secours</h2>
        <CodeSecours aDejaUnCode={Boolean(u?.a_code)} />
      </section>

      <section className="carte space-y-3">
        <h2 className="text-lg font-semibold">Changer mon mot de passe</h2>
        <ChangerMotDePasse />
      </section>
    </div>
  );
}
