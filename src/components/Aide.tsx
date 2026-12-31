"use client";

import { useEffect, useState } from "react";
import { CircleHelp, Square, Volume2 } from "lucide-react";
import { useLangue, useT } from "./Langue";

const VOIX: Record<string, string> = { en: "en-GB", ar: "ar-SA", pt: "pt-PT", es: "es-ES" };

/** « Comment faire ? » : trois étapes courtes, que le téléphone peut lire à voix haute. */
export function Aide({ page }: { page: "accueil" | "ventes" | "produits" | "depenses" | "dettes" }) {
  const t = useT();
  const langue = useLangue();
  const [ouvert, setOuvert] = useState(false);
  const [parle, setParle] = useState(false);
  const [voix, setVoix] = useState(false);
  useEffect(() => { setVoix("speechSynthesis" in window); return () => { if ("speechSynthesis" in window) speechSynthesis.cancel(); }; }, []);
  const etapes = [1, 2, 3].map((n) => t(`aide.${page}.${n}`));

  function ecouter() {
    speechSynthesis.cancel();
    if (parle) { setParle(false); return; }
    const m = new SpeechSynthesisUtterance(etapes.join(" "));
    // Les langues sans voix de synthèse affichent l'aide en français : elle est lue en français
    m.lang = VOIX[langue] ?? "fr-FR";
    m.rate = 0.9;
    m.onend = m.onerror = () => setParle(false);
    setParle(true);
    speechSynthesis.speak(m);
  }

  return (
    <section className="pas-imprimer rounded-2xl border border-marque-200 bg-marque-50/60">
      <button type="button" aria-expanded={ouvert} onClick={() => { setOuvert(!ouvert); if (ouvert && voix) { speechSynthesis.cancel(); setParle(false); } }}
        className="flex w-full items-center gap-2.5 px-4 py-3 text-start font-semibold text-marque-800">
        <CircleHelp size={20} aria-hidden />{t("aide.titre")}
      </button>
      {ouvert && (
        <div className="space-y-4 px-4 pb-4">
          <ol className="space-y-3">
            {etapes.map((e, i) => (
              <li key={i} className="flex items-start gap-3 text-[0.9375rem] leading-relaxed text-encre-800">
                <span className="montant flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-marque-600 text-sm font-semibold text-white">{i + 1}</span>{e}
              </li>
            ))}
          </ol>
          {voix && <button type="button" className="btn-sec py-2 text-sm" onClick={ecouter}>{parle ? <Square size={15} aria-hidden /> : <Volume2 size={17} aria-hidden />}{t(parle ? "voix.arreter" : "aide.ecouter")}</button>}
        </div>
      )}
    </section>
  );
}
