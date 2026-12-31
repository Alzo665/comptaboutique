import Link from "next/link";
import {
  ArrowRight, Banknote, ChevronDown, FileText, BottleWine, CircleCheck, HandCoins, KeyRound, Package, Receipt, ShoppingCart,
  TrendingDown, TrendingUp, TriangleAlert, Trophy, Wallet,
} from "lucide-react";
import { CarteRaccourci, EnTetePage, Stat, TitreSection, Valeur, Vide } from "@/components/Page";
import { ImageProduit } from "@/components/ImageProduit";
import { BadgePaiement } from "@/components/Paiement";
import { sql } from "@/lib/db";
import { texteStock, valeurStock, type Conditionnement } from "@/lib/unites";
import { exigerGerant } from "@/lib/session";
import { dateHeure } from "@/lib/format";
import { obtenirArgent } from "@/lib/devise";
import { lireLangue, obtenirT } from "@/lib/i18n/serveur";
import { CarteQr } from "@/components/CarteQr";
import { Aide } from "@/components/Aide";
import { BoutonInstaller } from "@/components/BoutonInstaller";

export const dynamic = "force-dynamic";

export default async function TableauDeBord() {
  const fcfa = await obtenirArgent();
  const s = await exigerGerant();
  const t = await obtenirT();
  const b = s.boutiqueId;

  const [consig] = await sql`SELECT COALESCE(SUM(CASE WHEN type = 'encaissee' THEN montant ELSE -montant END), 0)::int AS argent,
               COALESCE(SUM(CASE WHEN type = 'encaissee' THEN bouteilles ELSE -bouteilles END), 0)::int AS bouteilles,
               COALESCE(SUM(CASE WHEN type = 'encaissee' THEN casiers ELSE -casiers END), 0)::int AS casiers,
               COUNT(*)::int AS nb
        FROM consignes WHERE boutique_id = ${b}`;
  const [[jour], [mois], [depJour], [depMois], ruptures, dernieres, top, [dettes]] = await Promise.all([
    sql`SELECT COALESCE(SUM(total),0)::int AS ca, COALESCE(SUM(benefice),0)::int AS benef, COUNT(*)::int AS nb
        FROM ventes WHERE boutique_id = ${b} AND created_at >= date_trunc('day', now())`,
    sql`SELECT COALESCE(SUM(total),0)::int AS ca, COALESCE(SUM(benefice),0)::int AS benef, COUNT(*)::int AS nb
        FROM ventes WHERE boutique_id = ${b} AND created_at >= date_trunc('month', now())`,
    sql`SELECT COALESCE(SUM(montant),0)::int AS total FROM depenses
        WHERE boutique_id = ${b} AND date_depense = CURRENT_DATE`,
    sql`SELECT COALESCE(SUM(montant),0)::int AS total FROM depenses
        WHERE boutique_id = ${b} AND date_depense >= date_trunc('month', now())::date`,
    sql`SELECT id, nom, stock, seuil_alerte, unite, unite_gros, contenance, unite_moyen, contenance_moyen, icone, photo_v FROM produits
        WHERE boutique_id = ${b} AND actif AND stock <= seuil_alerte ORDER BY stock ASC LIMIT 8`,
    sql`SELECT id, total, mode_paiement, client, created_at FROM ventes
        WHERE boutique_id = ${b} ORDER BY created_at DESC LIMIT 5`,
    sql`SELECT lv.nom_produit, SUM(lv.quantite)::int AS qte, SUM(lv.quantite * lv.prix_unitaire)::int AS ca
        FROM lignes_vente lv JOIN ventes v ON v.id = lv.vente_id
        WHERE v.boutique_id = ${b} AND v.created_at >= date_trunc('month', now())
        GROUP BY lv.nom_produit ORDER BY qte DESC LIMIT 5`,
    sql`SELECT COALESCE(SUM(montant) FILTER (WHERE type = 'client'),0)::int AS clients,
               COALESCE(SUM(montant) FILTER (WHERE type = 'fournisseur'),0)::int AS fournisseurs,
               COUNT(*) FILTER (WHERE echeance < CURRENT_DATE)::int AS en_retard
        FROM dettes WHERE boutique_id = ${b} AND NOT rembourse`,
  ]);

  const stockProduits = await sql<Parameters<typeof valeurStock>[0][]>`
    SELECT stock, prix_achat, prix_vente, unite, unite_gros, contenance, prix_achat_gros, prix_vente_gros,
           unite_moyen, contenance_moyen, prix_vente_moyen
    FROM produits WHERE boutique_id = ${b} AND actif AND stock > 0`;
  const marchandise = stockProduits.reduce((a, p) => { const v = valeurStock(p); return { achat: a.achat + v.achat, vente: a.vente + v.vente }; }, { achat: 0, vente: 0 });

  const [compte] = await sql`SELECT code_secours IS NULL AS sans_code FROM utilisateurs WHERE id = ${s.utilisateurId}`;

  const [{ nb: nbProduits, vendu: aVendu }] = await sql`
    SELECT (SELECT COUNT(*)::int FROM produits WHERE boutique_id = ${b} AND actif) AS nb, EXISTS (SELECT 1 FROM ventes WHERE boutique_id = ${b}) AS vendu`;

  const netJour = jour.benef - depJour.total;
  const netMois = mois.benef - depMois.total;

  const marge = jour.ca > 0 ? Math.round((jour.benef / jour.ca) * 100) : 0;
  const langue = await lireLangue();
  const locale = ({ en: "en-GB", ar: "ar", pt: "pt-PT", es: "es-ES" } as Record<string, string>)[langue] ?? "fr-FR";
  const dateDuJour = new Intl.DateTimeFormat(locale, { weekday: "long", day: "numeric", month: "long", timeZone: "Africa/Dakar" }).format(new Date());

  return (
    <div className="space-y-8 sm:space-y-10">
      {compte?.sans_code && (
        <Link href="/compte" className="bandeau-alerte transition hover:bg-or-100/70">
          <KeyRound size={18} className="mt-px shrink-0" aria-hidden />
          <span>{t("tdb.protegez")} <span className="font-semibold underline underline-offset-4">{t("tdb.creerMaintenant")}</span></span>
        </Link>
      )}

      <EnTetePage
        surtitre={<span className="first-letter:uppercase">{dateDuJour}</span>}
        titre={t("tdb.bonjour", { nom: s.nom.split(" ")[0] })}
      />

      {/* Les quatre gestes de tous les jours */}
      <nav className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4" aria-label={t("tdb.queFaire")}>
        {[
          { href: "/ventes", icone: ShoppingCart, texte: t("tdb.jeVends"), style: "bg-marque-700 text-white hover:bg-marque-800", rond: "bg-white/15" },
          { href: "/produits?ajouter=1", icone: Package, texte: t("tdb.jAjoute"), style: "bg-white text-encre-900 ring-1 ring-encre-200 hover:ring-marque-300", rond: "bg-marque-50 text-marque-700" },
          { href: "/depenses", icone: Wallet, texte: t("tdb.jAiDepense"), style: "bg-white text-encre-900 ring-1 ring-encre-200 hover:ring-or-300", rond: "bg-or-50 text-or-700" },
          { href: "/dettes", icone: HandCoins, texte: t("tdb.onMeDoitArgent"), style: "bg-white text-encre-900 ring-1 ring-encre-200 hover:ring-sky-300", rond: "bg-sky-50 text-sky-700" },
        ].map(({ href, icone: Icone, texte, style, rond }) => (
          <Link key={href} href={href} className={`flex min-h-32 flex-col items-center justify-center gap-3 rounded-2xl p-4 text-center text-base font-semibold leading-snug shadow-carte transition active:translate-y-px ${style}`}>
            <span className={`flex h-14 w-14 items-center justify-center rounded-2xl ${rond}`}><Icone size={28} aria-hidden /></span>{texte}
          </Link>
        ))}
      </nav>

      {/* Nouvelle boutique : par quoi commencer */}
      {(nbProduits === 0 || !aVendu) && (
        <section className="carte">
          <h2 className="titre-section">{t("guide.titre")}</h2>
          <ol className="mt-4 space-y-2">
            {[{ fait: nbProduits > 0, href: "/produits?ajouter=1", texte: t("guide.1") }, { fait: aVendu, href: "/ventes", texte: t("guide.2") }, { fait: false, href: null, texte: t("guide.3") }].map((e, i) => {
              const contenu = <>
                <span className={`montant flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-semibold ${e.fait ? "bg-marque-600 text-white" : "bg-encre-100 text-encre-600"}`}>{e.fait ? <CircleCheck size={18} aria-hidden /> : i + 1}</span>
                <span className={`flex-1 text-[0.9375rem] ${e.fait ? "text-encre-400 line-through" : "font-medium text-encre-800"}`}>{e.texte}</span>
              </>;
              return <li key={i}>{e.href && !e.fait
                ? <Link href={e.href} className="flex items-center gap-3 rounded-xl p-2 transition hover:bg-encre-50">{contenu}<ArrowRight size={18} className="text-marque-600 rtl:rotate-180" aria-hidden /></Link>
                : <div className="flex items-center gap-3 p-2">{contenu}</div>}</li>;
            })}
          </ol>
        </section>
      )}
      <Aide page="accueil" />

      {/* Aujourd'hui */}
      <section aria-labelledby="titre-jour">
        <h2 id="titre-jour" className="surtitre mb-3">{t("tdb.aujourdhui")}</h2>
        <div className="grid gap-3 sm:gap-4 lg:grid-cols-[1.15fr_1fr]">
          <div className="entree relative overflow-hidden rounded-2xl bg-marque-950 p-6 text-white shadow-levee sm:p-7">
            <div className="fond-grille pointer-events-none absolute inset-0 opacity-60 [mask-image:linear-gradient(to_left,black,transparent_70%)]" />
            <div className="relative flex h-full flex-col justify-between gap-8">
              <div className="flex items-center justify-between gap-3">
                <p className="text-sm font-medium text-marque-100/80">{t("tdb.beneficeNet")}</p>
                <span className={`badge ${netJour >= 0 ? "bg-marque-400/15 text-marque-200" : "bg-red-400/15 text-red-200"}`}>
                  {netJour >= 0 ? <TrendingUp size={13} aria-hidden /> : <TrendingDown size={13} aria-hidden />}
                  {marge}%
                </span>
              </div>
              <div>
                <p className={`montant text-[2.5rem] font-semibold leading-none sm:text-5xl ${netJour >= 0 ? "text-white" : "text-red-300"}`}><Valeur v={fcfa(netJour)} /></p>
                <p className="mt-3 text-sm text-marque-100/70">{t("tdb.explication")}</p>
              </div>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-1 xl:grid-cols-2">
            <Stat libelle={t("tdb.ventes")} valeur={fcfa(jour.ca)} detail={t("tdb.nbVentes", { n: jour.nb })} icone={ShoppingCart} teinte="marque" className="col-span-2 lg:col-span-1 xl:col-span-2" />
            <Stat libelle={t("tdb.margeBrute")} valeur={fcfa(jour.benef)} icone={TrendingUp} teinte="ciel" />
            <Stat libelle={t("tdb.depenses")} valeur={fcfa(depJour.total)} icone={Wallet} teinte="or" />
          </div>
        </div>
      </section>

      {ruptures.length > 0 && (
        <section className="carte">
          <TitreSection titre={t("tdb.stockBas")} icone={TriangleAlert} teinte="or"
            action={<Link href="/produits" className="btn-fantome"><span className="hidden sm:inline">{t("nav.stock")}</span><ArrowRight size={15} className="rtl:rotate-180" aria-hidden /></Link>} />
          {ruptures.length === 0 ? (
            <Vide compact icone={CircleCheck} texte={t("tdb.aucuneAlerte")} />
          ) : (
            <ul className="-mx-2 divide-y divide-encre-100">
              {ruptures.map((p) => (
                <li key={p.id} className="flex items-center gap-3 px-2 py-2.5">
                  <ImageProduit p={{ id: p.id, nom: p.nom, icone: p.icone, photo_v: p.photo_v }} taille={36} />
                  <span className="min-w-0 flex-1 truncate text-sm font-medium text-encre-800">{p.nom}</span>
                  <span className={p.stock === 0 ? "badge-danger" : "badge-alerte"}>
                    {p.stock === 0 ? t("commun.rupture") : t("tdb.restants", { n: texteStock(p.stock, p as unknown as Conditionnement) })}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      <details className="group">
        <summary className="btn-sec w-full cursor-pointer list-none py-3 [&::-webkit-details-marker]:hidden">{t("commun.voirPlus")}<ChevronDown size={18} className="transition group-open:rotate-180" aria-hidden /></summary>
        <div className="mt-8 space-y-8 sm:space-y-10">
      {/* Ce mois-ci */}
      <section aria-labelledby="titre-mois">
        <div className="mb-3 flex items-center justify-between gap-3">
          <h2 id="titre-mois" className="surtitre">{t("tdb.ceMois")}</h2>
          <Link href="/rapports" className="inline-flex items-center gap-1.5 text-sm font-semibold text-marque-700 hover:underline"><FileText size={15} aria-hidden />{t("rapport.titre")}</Link>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          <Stat libelle={t("tdb.ventes")} valeur={fcfa(mois.ca)} detail={t("tdb.nbVentes", { n: mois.nb })} />
          <Stat libelle={t("tdb.margeBrute")} valeur={fcfa(mois.benef)} detail="" />
          <Stat libelle={t("tdb.depenses")} valeur={fcfa(depMois.total)} detail="" />
          <Stat libelle={t("tdb.beneficeNet")} valeur={fcfa(netMois)} ton={netMois >= 0 ? "pos" : "neg"} detail="" />
        </div>
      </section>

      {/* Raccourcis */}
      <div className="grid gap-3 sm:gap-4 md:grid-cols-2 xl:grid-cols-3">
        <CarteRaccourci href="/dettes" icone={HandCoins} teinte="ciel" titre={t("tdb.dettesEnCours")}
          alerte={dettes.en_retard > 0
            ? <p className="mt-0.5 inline-flex items-center gap-1 text-xs font-semibold text-red-600"><TriangleAlert size={13} aria-hidden />{t("tdb.enRetard", { n: dettes.en_retard })}</p>
            : null}
          chiffres={[{ libelle: t("tdb.onMeDoit"), valeur: fcfa(dettes.clients), ton: "pos" }, { libelle: t("tdb.jeDois"), valeur: fcfa(dettes.fournisseurs), ton: "neg" }]} />
        {stockProduits.length > 0 && (
          <CarteRaccourci href="/produits/inventaire" icone={Package} teinte="marque" titre={t("valeur.titre")}
            chiffres={[{ libelle: t("valeur.achat"), valeur: fcfa(marchandise.achat) }, { libelle: t("valeur.vente"), valeur: fcfa(marchandise.vente), ton: "pos" }]} />
        )}
        {consig.nb > 0 && (
          <CarteRaccourci href="/consignes" icone={BottleWine} teinte="or" titre={t("consigne.titrePage")}
            chiffres={[{ libelle: t("consigne.argentGarde"), valeur: fcfa(consig.argent), ton: "or" }, { libelle: t("consigne.videsDehors"), valeur: `${consig.bouteilles} / ${consig.casiers}` }]} />
        )}
      </div>

      <div>
        <section className="carte">
          <TitreSection titre={t("tdb.meilleures")} icone={Trophy} teinte="marque" />
          {top.length === 0 ? (
            <Vide compact icone={Receipt} texte={t("tdb.pasDeVentesMois")} />
          ) : (
            <ol className="space-y-3.5">
              {top.map((v, i) => {
                const largeur = Math.max(6, Math.round((v.qte / top[0].qte) * 100));
                return (
                  <li key={v.nom_produit} className="flex items-center gap-3">
                    <span className={`montant flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-xs font-semibold ${i === 0 ? "bg-marque-600 text-white" : "bg-encre-100 text-encre-500"}`}>{i + 1}</span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-baseline justify-between gap-3">
                        <p className="truncate text-sm font-medium text-encre-800">{v.nom_produit} <span className="montant text-encre-400">× {v.qte}</span></p>
                        <p className="montant shrink-0 text-sm font-semibold">{fcfa(v.ca)}</p>
                      </div>
                      <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-encre-100">
                        <div className={`remplit h-full rounded-full ${i === 0 ? "bg-marque-600" : "bg-marque-300"}`} style={{ width: `${largeur}%`, "--d": `${150 + i * 110}ms` } as React.CSSProperties} />
                      </div>
                    </div>
                  </li>
                );
              })}
            </ol>
          )}
        </section>
      </div>

      <section className="carte overflow-hidden p-0">
        <div className="px-5 pt-5">
          <TitreSection titre={t("tdb.dernieresVentes")} icone={Banknote} teinte="encre"
            action={<Link href="/ventes" className="btn-fantome"><span className="hidden sm:inline">{t("nav.caisse")}</span><ArrowRight size={15} className="rtl:rotate-180" aria-hidden /></Link>} />
        </div>
        {dernieres.length === 0 ? (
          <Vide compact icone={Receipt} texte={t("tdb.aucuneVente")} action={<Link href="/ventes" className="lien text-sm">{t("tdb.faireVente")}</Link>} />
        ) : (
          <div className="overflow-x-auto">
            <table className="tableau">
              <tbody>
                {dernieres.map((v) => (
                  <tr key={v.id}>
                    <td className="whitespace-nowrap ps-5 font-chiffres text-encre-500 tabular-nums">{dateHeure(v.created_at)}</td>
                    <td className="whitespace-nowrap font-medium text-encre-800">{v.client || <span className="text-encre-300">·</span>}</td>
                    <td><BadgePaiement mode={v.mode_paiement} libelle={t(`paiement.${v.mode_paiement}`)} /></td>
                    <td className="montant pe-5 text-end font-semibold">{fcfa(v.total)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
      <BoutonInstaller className="-mt-2 [&>button]:border [&>button]:border-encre-200 [&>button]:bg-white [&>button]:px-4 [&>button]:py-2.5 [&>button]:text-sm [&>button]:text-encre-800" />
      <CarteQr t={t} />
        </div>
      </details>
    </div>
  );
}
