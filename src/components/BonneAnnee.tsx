"use client";

import { useEffect, useState } from "react";
import { Store, X } from "lucide-react";
import { useLangue } from "./Langue";

/** Vœux 2027 : affichés jusqu'au 15 janvier 2027 inclus, puis plus jamais. Ce composant peut alors être supprimé. */
const FIN = Date.UTC(2027, 0, 16);
const CLE = "voeux_2027";
const TEXTES: Record<string, [string, string, string]> = {
  fr: ["Bonne et heureuse année 2027 !", "Que vos clients soient nombreux, vos rayons bien remplis et vos bénéfices en hausse. Merci de faire confiance à ComptaBoutique.", "Fermer"],
  en: ["Happy New Year 2027!", "May your customers be many, your shelves full and your profits growing. Thank you for trusting ComptaBoutique.", "Close"],
  ar: ["سنة 2027 سعيدة!", "نتمنى لكم زبائن كثيرين ورفوفًا ممتلئة وأرباحًا متزايدة. شكرًا لثقتكم في ComptaBoutique.", "إغلاق"],
  pt: ["Feliz Ano Novo 2027!", "Muitos clientes, prateleiras cheias e lucros a crescer. Obrigado por confiar na ComptaBoutique.", "Fechar"],
  es: ["¡Feliz Año Nuevo 2027!", "Muchos clientes, estantes llenos y beneficios en alza. Gracias por confiar en ComptaBoutique.", "Cerrar"],
};

export function BonneAnnee() {
  const [visible, setVisible] = useState(false);
  const langue = useLangue();
  const [titre, texte, fermerTexte] = TEXTES[langue] ?? TEXTES.fr;
  useEffect(() => {
    let ferme = false;
    try { ferme = localStorage.getItem(CLE) === "1"; } catch { /* navigation privée */ }
    setVisible(!ferme && Date.now() < FIN);
  }, []);
  if (!visible) return null;
  function fermer() {
    setVisible(false);
    try { localStorage.setItem(CLE, "1"); } catch { /* le message reviendra à la prochaine visite */ }
  }
  return (
    <aside role="status" className="pas-imprimer bg-marque-950 text-white">
      <div className="mx-auto flex max-w-6xl items-start gap-3 px-4 py-3.5 sm:items-center sm:px-6">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-or-400 text-marque-950"><Store size={20} aria-hidden /></span>
        <p className="min-w-0 flex-1 text-sm leading-relaxed"><strong className="block font-display text-lg font-semibold text-or-300">{titre}</strong>{texte}</p>
        <button type="button" onClick={fermer} aria-label={fermerTexte} className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-white/70 transition hover:bg-white/10 hover:text-white"><X size={18} aria-hidden /></button>
      </div>
    </aside>
  );
}
