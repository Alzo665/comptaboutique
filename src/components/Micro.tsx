"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowRight, Mic, Square } from "lucide-react";
import { useT } from "./Langue";

/** Reconnaissance vocale du navigateur (absente des types TypeScript). */
type Reconnaissance = {
  lang: string; interimResults: boolean; continuous: boolean; maxAlternatives: number;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }> }) => void) | null;
  onerror: ((e: { error: string }) => void) | null; onend: (() => void) | null;
  start(): void; stop(): void; abort(): void;
};
type Fenetre = { SpeechRecognition?: new () => Reconnaissance; webkitSpeechRecognition?: new () => Reconnaissance };

/** Gros bouton micro, avec la même phrase possible au clavier. Donne la phrase entendue ; n'enregistre jamais rien. */
export function Micro({ surPhrase, exemple }: { surPhrase: (phrase: string) => void; exemple: string }) {
  const t = useT();
  const [possible, setPossible] = useState(true);
  const [ecoute, setEcoute] = useState(false);
  const [texte, setTexte] = useState("");
  const [erreur, setErreur] = useState<string | null>(null);
  const rec = useRef<Reconnaissance | null>(null);
  const rappel = useRef(surPhrase);
  useEffect(() => { rappel.current = surPhrase; });
  useEffect(() => {
    const f = window as unknown as Fenetre;
    setPossible(Boolean(f.SpeechRecognition ?? f.webkitSpeechRecognition));
    return () => { if (rec.current) { rec.current.onend = null; rec.current.abort(); } };
  }, []);

  function parler() {
    if (ecoute) { rec.current?.stop(); return; }
    const f = window as unknown as Fenetre;
    const R = f.SpeechRecognition ?? f.webkitSpeechRecognition;
    if (!R) { setPossible(false); return; }
    const r = new R();
    let phrase = "", echec: string | null = null;
    r.lang = "fr-FR"; r.interimResults = true; r.continuous = false; r.maxAlternatives = 1;
    r.onresult = (e) => {
      phrase = Array.from(e.results).map((x) => x[0].transcript.trim()).join(" ").trim();
      setTexte(phrase);
    };
    r.onerror = (e) => {
      echec = e.error === "not-allowed" || e.error === "audio-capture" ? "voix.errMicro"
        : e.error === "service-not-allowed" || e.error === "language-not-supported" ? "voix.pasSupporte"
        : e.error === "network" ? "voix.errReseau" : "voix.errRien";
    };
    r.onend = () => {
      setEcoute(false); rec.current = null;
      if (phrase) rappel.current(phrase); else setErreur(echec ?? "voix.errRien");
    };
    rec.current = r;
    setErreur(null); setTexte("");
    try { r.start(); setEcoute(true); } catch { rec.current = null; setErreur("voix.pasSupporte"); }
  }

  return (
    <div className="space-y-3">
      {possible && (
        <div className="flex flex-col items-center gap-2 text-center">
          <span className={`inline-flex rounded-full ${ecoute ? "onde text-red-500" : ""}`}><button type="button" onClick={parler} aria-label={ecoute ? t("voix.arreter") : t("voix.parler")}
            className={`flex h-20 w-20 items-center justify-center rounded-full text-white shadow-levee transition active:scale-95 ${ecoute ? "bg-red-600 ring-8 ring-red-500/15" : "bg-marque-600 ring-8 ring-marque-500/10 hover:bg-marque-700"}`}>
            {ecoute ? <Square size={28} fill="currentColor" aria-hidden /> : <Mic size={34} aria-hidden />}
          </button></span>
          <p className="font-semibold text-encre-900" role="status">{ecoute ? t("voix.ecoute") : t("voix.parler")}</p>
        </div>
      )}
      <p className="text-center text-sm leading-relaxed text-encre-600">{exemple}</p>
      <p className={possible ? "text-center text-xs text-encre-400" : "bandeau-alerte"}>{t(possible ? "voix.enFrancais" : "voix.pasSupporte")}</p>
      <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); if (texte.trim()) { setErreur(null); surPhrase(texte.trim()); } }}>
        <input className="champ" value={texte} onChange={(e) => setTexte(e.target.value)} placeholder={t("voix.ecrire")} aria-label={t("voix.ecrire")} readOnly={ecoute} />
        <button className="btn-sec shrink-0 px-3.5" disabled={ecoute || !texte.trim()} aria-label="OK"><ArrowRight size={18} className="rtl:rotate-180" aria-hidden /></button>
      </form>
      {erreur && <p role="alert" className="refuse bandeau-danger">{t(erreur)}</p>}
    </div>
  );
}
