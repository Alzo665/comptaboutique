import { Store } from "lucide-react";

/** Marque ComptaBoutique : pictogramme + nom. */
export function Logo({ clair = false, taille = "md", avecNom = true }: { clair?: boolean; taille?: "sm" | "md" | "lg"; avecNom?: boolean }) {
  const boite = taille === "lg" ? "h-11 w-11 rounded-[0.9rem]" : taille === "sm" ? "h-8 w-8 rounded-[0.6rem]" : "h-9 w-9 rounded-[0.7rem]";
  const ico = taille === "lg" ? 22 : taille === "sm" ? 16 : 18;
  const texte = taille === "lg" ? "text-xl" : taille === "sm" ? "text-[0.9375rem]" : "text-[1.0625rem]";
  return (
    <span className="inline-flex items-center gap-2.5">
      <span className={`relative inline-flex shrink-0 items-center justify-center ${boite} ${clair ? "bg-white text-marque-800" : "bg-marque-700 text-white shadow-bouton"}`}>
        <Store size={ico} strokeWidth={2.1} aria-hidden />
        <span className={`absolute -bottom-0.5 -end-0.5 h-2.5 w-2.5 rounded-full ring-2 ${clair ? "bg-or-400 ring-marque-950" : "bg-or-400 ring-white"}`} />
      </span>
      {avecNom && (
        <span className={`font-display font-semibold tracking-titre ${texte} ${clair ? "text-white" : "text-encre-950"}`}>
          Compta<span className={clair ? "text-marque-300" : "text-marque-700"}>Boutique</span>
        </span>
      )}
    </span>
  );
}
