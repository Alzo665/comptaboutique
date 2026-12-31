import { sql } from "@/lib/db";
import { exigerSession } from "@/lib/session";
import Link from "next/link";
import { ChevronRight, CircleCheck, Coins, CreditCard, FileText, KeyRound, Lock, Phone, Store, Users } from "lucide-react";
import { obtenirT } from "@/lib/i18n/serveur";
import { etatAbonnement } from "@/lib/abonnement";
import { dateCourte } from "@/lib/format";
import { EnTetePage, PastilleIcone, TitreSection } from "@/components/Page";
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
  const gerant = s.role === "proprietaire";
  const { bienvenue, reinitialise } = await searchParams;
  const [u] = await sql`SELECT telephone, code_secours IS NOT NULL AS a_code FROM utilisateurs WHERE id = ${s.utilisateurId}`;

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <EnTetePage titre={t("compte.titre")} className="mb-2" />

      {bienvenue && <p className="bandeau-ok"><CircleCheck size={18} className="mt-px shrink-0" aria-hidden />{t("compte.bienvenue")}</p>}
      {reinitialise && <p className="bandeau-ok"><CircleCheck size={18} className="mt-px shrink-0" aria-hidden />{t("compte.reinitialise")}</p>}

      {/* Profil */}
      <section className="carte flex flex-wrap items-center gap-5 p-6">
        <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-marque-700 font-display text-2xl font-semibold text-white shadow-bouton">
          {(s.nom.trim()[0] ?? "?").toUpperCase()}
        </span>
        <div className="min-w-0 flex-1">
          <p className="font-display text-xl font-semibold tracking-titre text-encre-950">{s.nom}</p>
          <div className="mt-1.5 flex flex-wrap gap-x-5 gap-y-1 text-sm text-encre-500">
            <span className="inline-flex items-center gap-1.5"><Store size={15} aria-hidden />{s.boutique}</span>
            <span className="inline-flex items-center gap-1.5 font-chiffres tabular-nums"><Phone size={15} aria-hidden />{u?.telephone}</span>
          </div>
        </div>
      </section>

      {/* Réservé au gérant */}
      {gerant && <>
      <Link href="/abonnement" className="carte-lien group flex items-center gap-4">
        <PastilleIcone icone={CreditCard} teinte={abo.actif ? "marque" : "rouge"} />
        <div className="min-w-0 flex-1">
          <p className="font-semibold text-encre-900">{t("abo.titre")}</p>
          <p className={`mt-0.5 text-sm font-medium ${abo.actif ? "text-marque-700" : "text-red-600"}`}>
            {abo.actif ? t("abo.actifJusquau", { date: dateCourte(abo.fin) }) : t("abo.expireDepuis", { date: dateCourte(abo.fin) })}
          </p>
        </div>
        <ChevronRight size={20} className="text-encre-300 transition group-hover:translate-x-0.5 group-hover:text-marque-600 rtl:rotate-180" aria-hidden />
      </Link>

      {[{ href: "/vendeurs", icone: Users, titre: t("vendeurs.titre"), aide: t("vendeurs.lienAide") },
        { href: "/rapports", icone: FileText, titre: t("rapport.titre"), aide: t("rapport.lienAide") }].map((l) => (
        <Link key={l.href} href={l.href} className="carte-lien group flex items-center gap-4">
          <PastilleIcone icone={l.icone} teinte="ciel" />
          <div className="min-w-0 flex-1">
            <p className="font-semibold text-encre-900">{l.titre}</p>
            <p className="mt-0.5 text-sm text-encre-500">{l.aide}</p>
          </div>
          <ChevronRight size={20} className="text-encre-300 transition group-hover:translate-x-0.5 group-hover:text-marque-600 rtl:rotate-180" aria-hidden />
        </Link>
      ))}

      <div className="grid gap-6 md:grid-cols-2">
        <section className="carte">
          <TitreSection titre={t("compte.codeTitre")} icone={KeyRound} teinte="or" />
          <CodeSecours aDejaUnCode={Boolean(u?.a_code)} />
        </section>
        <section className="carte">
          <TitreSection titre={t("devise.titre")} icone={Coins} teinte="ciel" />
          <ChoixDevise />
        </section>
      </div>
      </>}

      <section className="carte">
        <TitreSection titre={t("compte.changerTitre")} icone={Lock} />
        <ChangerMotDePasse />
      </section>
    </div>
  );
}
