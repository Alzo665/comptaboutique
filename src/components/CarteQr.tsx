/** Code QR de l'application, à scanner ou à imprimer : accueil et tableau de bord. */
export function CarteQr({ t, className = "" }: { t: (cle: string) => string; className?: string }) {
  return (
    <section id="code-qr" aria-labelledby="titre-qr" className={`carte flex flex-col items-center gap-5 p-6 text-center sm:flex-row sm:gap-8 sm:text-start ${className}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/code-qr/code.png" alt="comptaboutique.vercel.app" width={176} height={176} className="h-44 w-44 shrink-0 rounded-2xl bg-white ring-1 ring-encre-200" />
      <div>
        <h2 id="titre-qr" className="font-display text-xl font-semibold text-encre-900">{t("pwa.qrTitre")}</h2>
        <p className="mt-2 max-w-md text-sm leading-relaxed text-encre-500">{t("pwa.qrTexte")}</p>
        <a href="/code-qr/affiche.png" download="affiche-comptaboutique.png" className="mt-4 inline-flex font-semibold text-marque-700 hover:underline">{t("pwa.qrAffiche")}</a>
      </div>
    </section>
  );
}
