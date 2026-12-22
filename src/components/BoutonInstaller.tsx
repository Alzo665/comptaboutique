"use client";
import { useEffect, useState } from "react";
import { Download, ExternalLink, Share, X } from "lucide-react";
import { useT } from "./Langue";

type Invitation = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };
type Fenetre = Window & { __installation?: Invitation | null };

/** Rouvre la page dans Chrome (Android) depuis WhatsApp, Facebook ou un autre navigateur intégré qui ne sait pas installer. */
function lienChrome() {
  const { host, pathname } = window.location;
  const retour = encodeURIComponent(`https://${host}${pathname}?installer=aide`);
  return `intent://${host}${pathname}?installer=1#Intent;scheme=https;package=com.android.chrome;S.browser_fallback_url=${retour};end`;
}

function attendreInvitation(ms: number): Promise<Invitation | null> {
  const w = window as Fenetre;
  if (w.__installation) return Promise.resolve(w.__installation);
  return new Promise((ok) => {
    const f = () => { if (w.__installation) { clearTimeout(fin); window.removeEventListener("installation-possible", f); ok(w.__installation); } };
    const fin = setTimeout(() => { window.removeEventListener("installation-possible", f); ok(w.__installation ?? null); }, ms);
    window.addEventListener("installation-possible", f);
  });
}

/**
 * Bouton « Installer l'application » : un clic sur Android (Chrome) et sur ordinateur (Chrome, Edge), puis la confirmation
 * du navigateur. Depuis WhatsApp il rouvre la page dans Chrome ; sur iPhone il explique les gestes imposés par Apple.
 * Affiché tout de suite ; masqué seulement dans l'application installée.
 */
export function BoutonInstaller({ className = "", clair = false, signalerInstallee = false }: { className?: string; clair?: boolean; signalerInstallee?: boolean }) {
  const t = useT();
  const [dejaInstallee, setDejaInstallee] = useState(false);
  const [invitation, setInvitation] = useState<Invitation | null>(null);
  const [aide, setAide] = useState(false);
  const [attente, setAttente] = useState(false);
  const [appareil, setAppareil] = useState({ ios: false, android: false, integre: false });

  useEffect(() => {
    const w = window as Fenetre;
    const maj = () => { setInvitation(w.__installation ?? null); if (w.__installation) setAide(false); };
    maj();
    const ua = navigator.userAgent;
    setDejaInstallee(window.matchMedia("(display-mode: standalone)").matches || (navigator as Navigator & { standalone?: boolean }).standalone === true);
    setAppareil({
      ios: /iphone|ipad|ipod/i.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1),
      android: /android/i.test(ua),
      integre: /; wv\)|FBAN|FBAV|FB_IAB|Instagram|Snapchat|TikTok|WhatsApp/i.test(ua),
    });
    // Retour de lienChrome() quand Chrome n'est pas sur le téléphone : on affiche les étapes.
    if (new URLSearchParams(location.search).get("installer") === "aide" && !w.__installation) setAide(true);
    window.addEventListener("installation-possible", maj);
    return () => window.removeEventListener("installation-possible", maj);
  }, []);

  if (dejaInstallee) return signalerInstallee ? (
    <div className={`${className} max-w-sm rounded-2xl bg-white p-4 text-sm text-encre-800`}>
      <p className="font-semibold">{t("pwa.dejaInstallee")}</p>
      <a href="/tableau-de-bord" className="btn mt-3">{t("pwa.ouvrir")}</a>
    </div>
  ) : null;

  async function installer() {
    if (!invitation && appareil.android && appareil.integre) {
      window.location.href = lienChrome();
      setTimeout(() => setAide(true), 1500); // si rien ne s'ouvre, les étapes s'affichent
      return;
    }
    setAttente(true);
    const inv = invitation ?? (appareil.ios ? null : await attendreInvitation(3000));
    setAttente(false);
    if (inv) {
      // Une invitation ne sert qu'une fois : après un refus, on attend la suivante au lieu de réutiliser l'ancienne.
      (window as Fenetre).__installation = null;
      setInvitation(null);
      try {
        await inv.prompt();
        const { outcome } = await inv.userChoice;
        if (outcome === "accepted") setDejaInstallee(true);
      } catch { setAide(true); }
      return;
    }
    setAide(true);
  }

  const style = clair
    ? "inline-flex items-center justify-center gap-2 rounded-xl border border-white/20 px-6 py-3.5 text-base font-semibold text-white transition hover:bg-white/10"
    : "btn px-6 py-3.5 text-base";
  return (
    <div className={className}>
      <button type="button" onClick={installer} disabled={attente} className={style}>
        <Download size={18} aria-hidden />{attente ? t("commun.patientez") : t("pwa.installer")}
      </button>
      {aide && (
        <div className="relative mt-3 max-w-md rounded-2xl bg-white p-4 text-start text-sm text-encre-800 shadow-lg ring-1 ring-encre-200">
          <button type="button" onClick={() => setAide(false)} className="absolute end-2 top-2 grid h-7 w-7 place-items-center rounded-lg text-encre-500 hover:bg-encre-100" aria-label={t("commun.fermer")}><X size={16} /></button>
          <p className="pe-6 font-semibold text-encre-950">{t("pwa.titreAide")}</p>
          {appareil.ios ? (
            <ol className="mt-2 list-decimal space-y-1 ps-5 text-encre-600">
              <li>{t("pwa.ios1")}</li>
              <li className="flex flex-wrap items-center gap-1">{t("pwa.ios2")} <Share size={15} className="inline" /></li>
              <li>{t("pwa.ios3")}</li>
            </ol>
          ) : !appareil.android ? (
            <ol className="mt-2 list-decimal space-y-1 ps-5 text-encre-600">
              <li>{t("pwa.pc1")}</li>
              <li>{t("pwa.pc2")}</li>
              <li>{t("pwa.pc3")}</li>
            </ol>
          ) : (
            <>
              <a href={lienChrome()} className="btn mt-3 px-4 py-2 text-sm"><ExternalLink size={15} />{t("pwa.ouvrirChrome")}</a>
              <ol className="mt-3 list-decimal space-y-1 ps-5 text-encre-600">
                <li>{t("pwa.android1")}</li>
                <li>{t("pwa.android2")}</li>
                <li>{t("pwa.android3")}</li>
              </ol>
            </>
          )}
          <p className="mt-2 text-xs text-encre-500">{t("pwa.apres")}</p>
        </div>
      )}
    </div>
  );
}
