import { notFound } from "next/navigation";
import { prolongerAbonnement } from "../../actions/admin";
import { TraiterPaiement } from "./TraiterPaiement";
import { estAdmin, MOYENS, PRIX_MENSUEL } from "@/lib/abonnement";
import { sql } from "@/lib/db";
import { dateCourte, fcfa } from "@/lib/format";
import { exigerSession } from "@/lib/session";
import { Ban, Banknote, CircleCheck, MapPin, Phone, Search, ShieldCheck, Store, Receipt } from "lucide-react";
import { EnTetePage, Stat, Vide } from "@/components/Page";

export const dynamic = "force-dynamic";

// Page réservée à l'administrateur (en français uniquement).
export default async function Admin({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const s = await exigerSession();
  if (!(await estAdmin(s.utilisateurId))) notFound();
  const q = ((await searchParams).q ?? "").trim();
  const motif = `%${q}%`;

  const [boutiques, [stats], demandes] = await Promise.all([
    sql`SELECT b.id, b.nom, b.ville, b.created_at, b.abonnement_fin,
               u.nom AS proprietaire, u.telephone,
               (SELECT COUNT(*)::int FROM ventes v WHERE v.boutique_id = b.id) AS nb_ventes
        FROM boutiques b
        LEFT JOIN LATERAL (SELECT nom, telephone FROM utilisateurs WHERE boutique_id = b.id ORDER BY id LIMIT 1) u ON true
        WHERE ${q} = '' OR b.nom ILIKE ${motif} OR u.telephone ILIKE ${motif} OR u.nom ILIKE ${motif}
        ORDER BY b.abonnement_fin ASC NULLS FIRST LIMIT 200`,
    sql`SELECT COUNT(*)::int AS total,
               COUNT(*) FILTER (WHERE abonnement_fin > now())::int AS actives,
               (SELECT COALESCE(SUM(montant),0)::int FROM paiements_abonnement
                WHERE created_at >= date_trunc('month', now())) AS encaisse_mois
        FROM boutiques`,
    sql`SELECT d.*, b.nom AS boutique, (SELECT telephone FROM utilisateurs WHERE boutique_id = b.id ORDER BY id LIMIT 1) AS compte
        FROM demandes_paiement d JOIN boutiques b ON b.id = d.boutique_id
        WHERE d.statut = 'en_attente' ORDER BY d.created_at LIMIT 100`,
  ]);
  const maintenant = Date.now();

  return (
    <div className="space-y-8">
      <EnTetePage surtitre={<span className="inline-flex items-center gap-1.5 text-marque-700"><ShieldCheck size={13} aria-hidden />Admin</span>} titre="Administration des abonnements" />
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3">
        <Stat libelle="Boutiques" valeur={<span className="font-mono">{stats.total}</span>} icone={Store} />
        <Stat libelle="Actives" valeur={<span className="font-mono">{stats.actives}</span>} icone={CircleCheck} teinte="marque" ton="pos" />
        <Stat libelle="Encaissé ce mois" valeur={fcfa(stats.encaisse_mois)} icone={Banknote} teinte="or" className="col-span-2 lg:col-span-1" />
      </div>

      <section>
        <h2 className="mb-3 font-display text-xl font-semibold tracking-titre">Paiements à vérifier ({demandes.length})</h2>
        {demandes.length === 0 ? <p className="text-sm text-encre-500">Aucun paiement en attente.</p> : (
          <>
            <p className="mb-3 text-sm text-encre-600">Vérifiez d&apos;abord sur votre téléphone que l&apos;argent est arrivé. Une capture d&apos;écran ne suffit pas.</p>
            <ul className="space-y-3">
              {demandes.map((d) => (
                <li key={d.id} className="carte flex flex-wrap items-start justify-between gap-4 p-5">
                  <div className="min-w-0 space-y-1 text-sm text-encre-600">
                    <p className="font-semibold text-encre-900">{d.boutique} · {fcfa(d.montant)} ({d.mois} mois)</p>
                    <p>{MOYENS[d.moyen as keyof typeof MOYENS]} · envoyé par <span className="font-mono">{d.telephone}</span></p>
                    <p className="break-all">Référence : <span className="font-mono font-semibold">{d.reference}</span></p>
                    <p className="text-xs text-encre-400">Déclaré le {dateCourte(d.created_at)} · compte <span className="font-mono">{d.compte}</span></p>
                  </div>
                  <TraiterPaiement id={d.id} />
                </li>
              ))}
            </ul>
          </>
        )}
      </section>

      <form className="flex gap-2">
        <div className="relative flex-1">
          <Search size={17} className="pointer-events-none absolute start-3.5 top-1/2 -translate-y-1/2 text-encre-400" aria-hidden />
          <input name="q" defaultValue={q} className="champ ps-10" placeholder="Rechercher une boutique, un nom, un téléphone…" />
        </div>
        <button className="btn-sec">Chercher</button>
      </form>

      {boutiques.length === 0 ? (
        <div className="carte"><Vide icone={Store} texte="Aucune boutique trouvée." /></div>
      ) : (
        <ul className="space-y-3">
          {boutiques.map((b) => {
            const fin = b.abonnement_fin ? new Date(b.abonnement_fin) : null;
            const actif = fin !== null && fin.getTime() > maintenant;
            return (
              <li key={b.id} className="carte flex flex-wrap items-center justify-between gap-4 p-5">
                <div className="min-w-0 space-y-2">
                  <p className="flex flex-wrap items-center gap-2 font-semibold text-encre-900">
                    {b.nom}
                    <span className="font-mono text-xs font-normal text-encre-400">#{b.id}</span>
                    {actif
                      ? <span className="badge-ok"><CircleCheck size={12} aria-hidden />Actif jusqu&apos;au {dateCourte(fin!)}</span>
                      : <span className="badge-danger"><Ban size={12} aria-hidden />{fin ? `Expiré depuis le ${dateCourte(fin)}` : "Aucun abonnement"}</span>}
                  </p>
                  <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-encre-500">
                    <span>{b.proprietaire}</span>
                    <span className="inline-flex items-center gap-1.5 font-mono text-xs"><Phone size={13} aria-hidden />{b.telephone}</span>
                    {b.ville && <span className="inline-flex items-center gap-1.5"><MapPin size={13} aria-hidden />{b.ville}</span>}
                    <span className="inline-flex items-center gap-1.5"><Receipt size={13} aria-hidden /><span className="font-mono text-xs">{b.nb_ventes}</span> vente(s)</span>
                    <span className="text-encre-400">inscrit le {dateCourte(b.created_at)}</span>
                  </div>
                </div>
                <div className="inline-flex flex-wrap rounded-xl border border-encre-200 bg-encre-50/60 p-1">
                  {[1, 3, 6, 12].map((m) => (
                    <form key={m} action={prolongerAbonnement}>
                      <input type="hidden" name="boutiqueId" value={b.id} />
                      <input type="hidden" name="mois" value={m} />
                      <button className="rounded-lg px-3 py-1.5 font-mono text-sm font-semibold text-encre-700 transition hover:bg-white hover:text-marque-700 hover:shadow-carte" title={`Encaissé : ${fcfa(m * PRIX_MENSUEL)}`}>+{m}&nbsp;mois</button>
                    </form>
                  ))}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
