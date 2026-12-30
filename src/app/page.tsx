import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRight, Banknote, Check, Languages, Mic, Package, ShoppingCart, Smartphone, TrendingUp, Wallet } from "lucide-react";
import { SelecteurLangue } from "@/components/Langue";
import { Animations } from "@/components/Animations";
import { Logo } from "@/components/Logo";
import { ImageProduit } from "@/components/ImageProduit";
import { CarteQr } from "@/components/CarteQr";
import { BoutonInstaller } from "@/components/BoutonInstaller";
import { obtenirT } from "@/lib/i18n/serveur";
import { LANGUES } from "@/lib/i18n";
import { lireSession } from "@/lib/session";
import { fcfa } from "@/lib/format";

export default async function Accueil() {
  if (await lireSession()) redirect("/tableau-de-bord");
  const t = await obtenirT();
  const atouts = [
    { icone: Package, texte: t("accueil.atout1"), teinte: "bg-or-50 text-or-700" },
    { icone: ShoppingCart, texte: t("accueil.atout2"), teinte: "bg-marque-50 text-marque-700" },
    { icone: Wallet, texte: t("accueil.atout3"), teinte: "bg-sky-50 text-sky-700" },
    { icone: TrendingUp, texte: t("accueil.atout4"), teinte: "bg-rose-50 text-rose-700" },
  ];

  return (
    <div className="min-h-screen bg-encre-50">
      <Animations />
      {/* Bandeau principal */}
      <section className="relative overflow-hidden bg-marque-950 text-white">
        <div className="fond-grille pointer-events-none absolute inset-0 [mask-image:radial-gradient(ellipse_at_top,black_30%,transparent_75%)]" />
        <div className="pointer-events-none absolute -top-40 end-[-10%] h-[520px] w-[520px] rounded-full bg-marque-500/20 blur-[120px]" />

        <div className="relative mx-auto max-w-6xl px-5 sm:px-8">
          <header className="flex h-20 items-center justify-between gap-4">
            <Logo clair />
            <div className="flex items-center gap-3">
              <SelecteurLangue className="[&_select]:border-white/15 [&_select]:bg-white/10 [&_select]:text-white [&_svg]:text-white/60 [&_option]:text-encre-900" />
              <Link href="/connexion" className="hidden rounded-lg px-3 py-2 text-sm font-semibold text-white/80 transition hover:bg-white/10 hover:text-white sm:inline-flex">
                {t("accueil.connexion")}
              </Link>
            </div>
          </header>

          <div className="grid items-center gap-14 pb-20 pt-10 lg:grid-cols-[1.1fr_0.9fr] lg:gap-10 lg:pb-28 lg:pt-16">
            <div>
              <p className="entree inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-xs font-semibold text-marque-200">
                <span className="h-1.5 w-1.5 rounded-full bg-or-400" />
                {t("inscription.sousTitre")}
              </p>
              <h1 style={{ "--d": "90ms" } as React.CSSProperties} className="entree mt-6 max-w-xl font-display text-[2.5rem] font-semibold leading-[1.05] tracking-[-0.035em] text-white sm:text-[3.5rem]">
                {t("accueil.titre")}
              </h1>
              <p style={{ "--d": "180ms" } as React.CSSProperties} className="entree mt-6 max-w-lg text-lg leading-relaxed text-marque-100/80">{t("accueil.sousTitre")}</p>
              <p style={{ "--d": "260ms" } as React.CSSProperties} className="entree mt-5 flex max-w-lg items-start gap-3 rounded-2xl border border-or-400/30 bg-or-400/10 px-4 py-3 text-base font-semibold leading-snug text-white">
                <span className="onde mt-px inline-flex shrink-0 rounded-full text-or-400"><Mic size={20} aria-hidden /></span>{t("accueil.voix")}
              </p>
              <div style={{ "--d": "340ms" } as React.CSSProperties} className="entree mt-10 flex flex-col gap-3 sm:flex-row">
                <Link href="/inscription" className="btn bg-or-400 px-6 py-3.5 text-base text-marque-950 shadow-none hover:bg-or-300">
                  {t("accueil.creer")}
                  <ArrowRight size={18} className="rtl:rotate-180" aria-hidden />
                </Link>
                <Link href="/connexion" className="inline-flex items-center justify-center rounded-xl border border-white/20 px-6 py-3.5 text-base font-semibold text-white transition hover:bg-white/10">
                  {t("accueil.connexion")}
                </Link>
              </div>
              <BoutonInstaller clair className="mt-4" />
              <ul className="mt-10 flex flex-wrap gap-x-6 gap-y-3 text-sm text-marque-100/75">
                {[t("paiement.especes"), "Wave", "Orange Money"].map((m) => (
                  <li key={m} className="inline-flex items-center gap-2"><Check size={16} className="text-or-400" aria-hidden />{m}</li>
                ))}
              </ul>
            </div>

            {/* Aperçu de l'application */}
            <div data-relief style={{ "--d": "200ms" } as React.CSSProperties} className="scene-3d entree relative mx-auto w-full max-w-sm lg:max-w-none" aria-hidden>
              <div className="relief relative">
              <div className="absolute -inset-6 rounded-[2.5rem] bg-white/5 blur-2xl" />
              <div className="relative rounded-[2rem] border border-white/10 bg-white p-5 text-encre-900 shadow-[0_40px_80px_-24px_rgba(0,0,0,0.55)] sm:p-6 sm:pb-12">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="surtitre">{t("tdb.aujourdhui")}</p>
                    <p className="mt-1 font-display text-lg font-semibold tracking-titre">Boutique Awa</p>
                  </div>
                  <Logo avecNom={false} taille="sm" />
                </div>
                <div className="mt-5 grid grid-cols-2 gap-3">
                  <div className="rounded-2xl bg-encre-50 p-4">
                    <p className="text-xs text-encre-500">{t("tdb.ventes")}</p>
                    <p className="montant mt-2 text-xl font-semibold">{fcfa(48500)}</p>
                  </div>
                  <div className="rounded-2xl bg-marque-50 p-4">
                    <p className="text-xs text-marque-700/80">{t("tdb.beneficeNet")}</p>
                    <p className="montant mt-2 text-xl font-semibold text-marque-700">{fcfa(11200)}</p>
                  </div>
                </div>
                <div className="mt-4 flex h-24 items-end gap-2 rounded-2xl border border-encre-100 px-4 pb-3 pt-4">
                  {[38, 54, 46, 70, 62, 84, 100].map((h, i) => (
                    <span key={i} className={`pousse flex-1 rounded-md ${i === 6 ? "bg-marque-600" : "bg-marque-100"}`} style={{ height: `${h}%`, "--d": `${500 + i * 90}ms` } as React.CSSProperties} />
                  ))}
                </div>
                <ul className="mt-4 divide-y divide-encre-100">
                  {[
                    { nom: "Riz parfumé", icone: "🍚", prix: 19000 },
                    { nom: "Lait en poudre", icone: "🥛", prix: 2300 },
                    { nom: "Café Touba", icone: "☕", prix: 250 },
                  ].map((p, i) => (
                    <li key={p.nom} className="flex items-center gap-3 py-2.5">
                      <ImageProduit p={{ id: i, nom: p.nom, icone: p.icone }} taille={36} />
                      <span className="flex-1 text-sm font-medium">{p.nom}</span>
                      <span className="montant text-sm font-semibold">{fcfa(p.prix)}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="plan-proche absolute -bottom-5 start-6 hidden sm:block"><div className="flotte-3d hidden items-center gap-2.5 rounded-2xl bg-white px-4 py-3 text-sm font-semibold text-encre-900 shadow-levee sm:flex">
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-marque-600 text-white"><Smartphone size={16} /></span>
                {t("paiement.mobile_money")}
              </div></div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Atouts */}
      <section className="mx-auto max-w-6xl px-5 py-14 sm:px-8 sm:py-24">
        <CarteQr t={t} className="mb-6 sm:mb-10" />
        <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          {atouts.map(({ icone: Icone, texte, teinte }, i) => (
            <div key={texte} data-apparait style={{ "--d": `${i * 110}ms` } as React.CSSProperties} className="carte carte-vivante flex flex-col gap-4 p-4 sm:gap-5 sm:p-6">
              <span className={`icone-vivante inline-flex h-11 w-11 items-center justify-center rounded-xl ${teinte}`}>
                <Icone size={21} strokeWidth={1.9} aria-hidden />
              </span>
              <p className="text-[0.9375rem] font-semibold leading-snug text-encre-900 sm:text-[1.0625rem]">{texte}</p>
            </div>
          ))}
        </div>

        <div className="mt-3 grid gap-3 sm:mt-4 sm:gap-4 lg:grid-cols-[1fr_1.2fr]">
          <div data-apparait className="carte flex items-start gap-4 p-6">
            <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-encre-100 text-encre-700"><Banknote size={21} strokeWidth={1.9} /></span>
            <div>
              <p className="font-semibold text-encre-900">{t("inscription.titre")}</p>
              <p className="mt-1 text-sm leading-relaxed text-encre-500">{t("inscription.sousTitre")}</p>
            </div>
          </div>
          <div data-apparait className="carte flex items-start gap-4 p-6">
            <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-encre-100 text-encre-700"><Languages size={21} strokeWidth={1.9} /></span>
            <div>
              <p className="font-semibold text-encre-900">{t("langue.titre")}</p>
              <p className="mt-1 text-sm leading-relaxed text-encre-500">{LANGUES.map((l) => l.nom).join(" · ")}</p>
            </div>
          </div>
        </div>

        <div data-apparait className="mt-16 flex flex-col items-center gap-6 rounded-[1.75rem] bg-white px-6 py-12 text-center ring-1 ring-encre-200/80 sm:px-12">
          <h2 className="max-w-2xl font-display text-[1.75rem] font-semibold leading-tight tracking-titre sm:text-[2.25rem]">{t("accueil.titre")}</h2>
          <Link href="/inscription" className="btn px-6 py-3.5 text-base">
            {t("accueil.creer")}
            <ArrowRight size={18} className="rtl:rotate-180" aria-hidden />
          </Link>
        </div>
      </section>

      <footer className="border-t border-encre-200/70">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-5 py-8 text-sm text-encre-500 sm:px-8">
          <Logo taille="sm" />
          <p>© {new Date().getFullYear()} ComptaBoutique</p>
        </div>
      </footer>
    </div>
  );
}
