import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import { ArrowRight } from "lucide-react";

/** Briques de mise en page communes (utilisables côté serveur comme côté client). */

const TEINTES = {
  marque: "bg-marque-50 text-marque-700 ring-marque-600/10",
  or: "bg-or-50 text-or-700 ring-or-600/15",
  rouge: "bg-red-50 text-red-600 ring-red-600/10",
  encre: "bg-encre-100 text-encre-600 ring-encre-900/5",
  ciel: "bg-sky-50 text-sky-700 ring-sky-600/10",
} as const;
export type Teinte = keyof typeof TEINTES;

/** Affiche « 150 000 FCFA » avec la monnaie en plus petit : le chiffre reste lisible dans les petites cartes. */
export function Valeur({ v }: { v: React.ReactNode }) {
  if (typeof v !== "string") return <>{v}</>;
  const m = v.match(/^(.*\d)\s(FCFA|MRU)$/);
  if (!m) return <>{v}</>;
  return <span className="whitespace-nowrap">{m[1]} <span className="text-[0.58em] font-medium tracking-normal opacity-60">{m[2]}</span></span>;
}

/** Pastille ronde contenant une icône. */
export function PastilleIcone({ icone: Icone, teinte = "marque", taille = "md", className = "" }: {
  icone: LucideIcon; teinte?: Teinte; taille?: "sm" | "md" | "lg"; className?: string;
}) {
  const dim = taille === "sm" ? "h-8 w-8 rounded-lg" : taille === "lg" ? "h-12 w-12 rounded-2xl" : "h-10 w-10 rounded-xl";
  const ico = taille === "sm" ? 16 : taille === "lg" ? 22 : 19;
  return (
    <span className={`inline-flex shrink-0 items-center justify-center ring-1 ring-inset ${dim} ${TEINTES[teinte]} ${className}`}>
      <Icone size={ico} strokeWidth={1.9} aria-hidden />
    </span>
  );
}

/** En-tête d'une page : titre, phrase d'explication, et action principale à droite. */
export function EnTetePage({ titre, sousTitre, action, surtitre, className = "" }: {
  titre: React.ReactNode; sousTitre?: React.ReactNode; action?: React.ReactNode; surtitre?: React.ReactNode; className?: string;
}) {
  return (
    <div className={`flex flex-wrap items-end justify-between gap-x-6 gap-y-4 ${className}`}>
      <div className="min-w-0">
        {surtitre && <div className="surtitre mb-2">{surtitre}</div>}
        <h1 className="titre-page">{titre}</h1>
        {sousTitre && <p className="sous-titre-page">{sousTitre}</p>}
      </div>
      {action && <div className="flex max-w-full shrink-0 flex-wrap items-center gap-2">{action}</div>}
    </div>
  );
}

/** Titre de section, avec icône et action facultatives. */
export function TitreSection({ titre, icone, teinte = "encre", action, detail }: {
  titre: React.ReactNode; icone?: LucideIcon; teinte?: Teinte; action?: React.ReactNode; detail?: React.ReactNode;
}) {
  return (
    <div className="mb-4 flex items-center justify-between gap-3">
      <div className="flex min-w-0 items-center gap-3">
        {icone && <PastilleIcone icone={icone} teinte={teinte} taille="sm" />}
        <div className="min-w-0">
          <h2 className="titre-section">{titre}</h2>
          {detail && <p className="mt-0.5 text-xs text-encre-500">{detail}</p>}
        </div>
      </div>
      {action}
    </div>
  );
}

/** Indicateur chiffré. */
export function Stat({ libelle, valeur, detail, icone, teinte = "encre", ton = "neutre", grand = false, className = "" }: {
  libelle: React.ReactNode; valeur: React.ReactNode; detail?: React.ReactNode; icone?: LucideIcon; teinte?: Teinte;
  ton?: "neutre" | "pos" | "neg" | "or"; grand?: boolean; className?: string;
}) {
  const couleur = ton === "pos" ? "text-marque-700" : ton === "neg" ? "text-red-600" : ton === "or" ? "text-or-700" : "text-encre-950";
  return (
    <div className={`carte flex flex-col justify-between gap-4 p-4 sm:p-5 ${className}`}>
      <div className="flex items-start justify-between gap-3">
        <p className="text-[0.8125rem] font-medium leading-snug text-encre-500">{libelle}</p>
        {icone && <PastilleIcone icone={icone} teinte={teinte} taille="sm" />}
      </div>
      <div>
        <p className={`montant font-semibold leading-none ${grand ? "text-3xl sm:text-[2.125rem]" : "text-xl sm:text-2xl"} ${couleur}`}><Valeur v={valeur} /></p>
        {detail !== undefined && <p className="mt-2 min-h-4 text-xs leading-4 text-encre-400">{detail}</p>}
      </div>
    </div>
  );
}

/** État vide : icône, phrase, action. */
export function Vide({ icone: Icone, titre, texte, action, compact = false }: {
  icone: LucideIcon; titre?: React.ReactNode; texte?: React.ReactNode; action?: React.ReactNode; compact?: boolean;
}) {
  return (
    <div className={`flex flex-col items-center text-center ${compact ? "gap-2 py-6" : "gap-3 py-12"}`}>
      <span className={`inline-flex items-center justify-center rounded-2xl bg-encre-100 text-encre-400 ${compact ? "h-10 w-10" : "h-14 w-14"}`}>
        <Icone size={compact ? 20 : 26} strokeWidth={1.7} aria-hidden />
      </span>
      {titre && <p className="font-semibold text-encre-800">{titre}</p>}
      {texte && <p className="max-w-sm text-sm leading-relaxed text-encre-500">{texte}</p>}
      {action && <div className="mt-1">{action}</div>}
    </div>
  );
}

/** Carte cliquable vers une autre page, avec chiffres résumés. */
export function CarteRaccourci({ href, icone, teinte = "marque", titre, alerte, chiffres }: {
  href: string; icone: LucideIcon; teinte?: Teinte; titre: React.ReactNode; alerte?: React.ReactNode;
  chiffres: { libelle: React.ReactNode; valeur: React.ReactNode; ton?: "pos" | "neg" | "or" }[];
}) {
  return (
    <Link href={href} className="carte-lien group flex flex-col gap-5">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <PastilleIcone icone={icone} teinte={teinte} />
          <div>
            <p className="font-semibold text-encre-900">{titre}</p>
            {alerte}
          </div>
        </div>
        <ArrowRight size={18} className="mt-1 shrink-0 text-encre-300 transition group-hover:translate-x-0.5 group-hover:text-marque-600 rtl:rotate-180" aria-hidden />
      </div>
      <div className="grid grid-cols-2 gap-4 border-t border-encre-100 pt-4">
        {chiffres.map((c, i) => (
          <div key={i} className="min-w-0">
            <p className="truncate text-xs text-encre-500">{c.libelle}</p>
            <p className={`montant mt-1 truncate text-lg font-semibold ${c.ton === "pos" ? "text-marque-700" : c.ton === "neg" ? "text-red-600" : c.ton === "or" ? "text-or-700" : "text-encre-950"}`}><Valeur v={c.valeur} /></p>
          </div>
        ))}
      </div>
    </Link>
  );
}
