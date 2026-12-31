"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { CloudOff, CloudUpload, LoaderCircle, LogOut, Trash2, TriangleAlert } from "lucide-react";
import { deconnecter } from "@/app/actions/auth";
import { dateHeure } from "@/lib/format";
import { effacerCopie, garderCopie, reprendreCopie } from "@/lib/copieCaisse";
import { ajouterFile, ecouterFile, envoyerVente, lireBrut, lireFile, marquerErreur, retirerFile, type VenteEnAttente } from "@/lib/fileVentes";
import { useLangue, useT } from "./Langue";
import { useArgent } from "./Devise";

type Valeur = {
  enLigne: boolean; file: VenteEnAttente[]; envoi: boolean; sessionPerdue: boolean;
  garder: (v: VenteEnAttente) => void; retirer: (ref: string) => void; synchroniser: () => Promise<void>;
  signalerReseau: (ok: boolean) => void; rafraichirCopie: () => void;
};
const Contexte = createContext<Valeur | null>(null);
export function useHorsLigne(): Valeur {
  const v = useContext(Contexte);
  if (!v) throw new Error("useHorsLigne hors de HorsLigneProvider");
  return v;
}

/** Garde les ventes faites sans réseau et les envoie dès que la connexion revient, sur toutes les pages. */
export function HorsLigneProvider({ cle, children }: { cle: string; children: React.ReactNode }) {
  const router = useRouter();
  const langue = useLangue();
  const brut = useSyncExternalStore(ecouterFile, () => lireBrut(cle), () => "[]");
  const file = useMemo(() => lireFile(brut), [brut]);
  const [connecte, setConnecte] = useState(true);
  const [joignable, setJoignable] = useState(true);
  const [envoi, setEnvoi] = useState(false);
  const [sessionPerdue, setSessionPerdue] = useState(false);
  const occupe = useRef(false);
  const minuterie = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const rafraichirCopie = useCallback(() => {
    clearTimeout(minuterie.current);
    minuterie.current = setTimeout(() => void garderCopie(), 2500);
  }, []);

  const synchroniser = useCallback(async () => {
    if (occupe.current || !navigator.onLine) return;
    const liste = lireFile(lireBrut(cle));
    if (liste.length === 0) return;
    occupe.current = true;
    setEnvoi(true);
    let envoyees = 0;
    try {
      for (const v of liste) {
        const r = await envoyerVente(v, true);
        if (r.type === "reseau") { setJoignable(false); break; }
        setJoignable(true);
        if (r.type === "session") { setSessionPerdue(true); break; }
        setSessionPerdue(false);
        if (r.type === "ok") { retirerFile(cle, v.ref); envoyees++; }
        else marquerErreur(cle, v.ref, { cle: r.erreur, vars: r.vars });
      }
    } finally {
      occupe.current = false;
      setEnvoi(false);
    }
    if (envoyees > 0) { router.refresh(); rafraichirCopie(); }
  }, [cle, router, rafraichirCopie]);

  useEffect(() => {
    const maj = () => {
      setConnecte(navigator.onLine);
      if (navigator.onLine) { setJoignable(true); void synchroniser(); }
    };
    const visible = () => { if (document.visibilityState === "visible") void synchroniser(); };
    maj();
    window.addEventListener("online", maj);
    window.addEventListener("offline", maj);
    document.addEventListener("visibilitychange", visible);
    return () => { window.removeEventListener("online", maj); window.removeEventListener("offline", maj); document.removeEventListener("visibilitychange", visible); };
  }, [synchroniser]);

  // Nouvel essai régulier tant qu'il reste des ventes : « connecté » ne veut pas dire qu'Internet passe vraiment
  const reste = file.length > 0;
  useEffect(() => {
    if (!reste) return;
    const i = setInterval(() => void synchroniser(), 30_000);
    return () => clearInterval(i);
  }, [reste, synchroniser]);

  useEffect(() => { reprendreCopie(); rafraichirCopie(); return () => clearTimeout(minuterie.current); }, [rafraichirCopie, langue]);

  const valeur = useMemo<Valeur>(() => ({
    enLigne: connecte && joignable, file, envoi, sessionPerdue, synchroniser, rafraichirCopie,
    garder: (v) => { ajouterFile(cle, v); void navigator.storage?.persist?.().catch(() => {}); },
    retirer: (ref) => retirerFile(cle, ref),
    signalerReseau: setJoignable,
  }), [connecte, joignable, file, envoi, sessionPerdue, synchroniser, rafraichirCopie, cle]);
  return <Contexte.Provider value={valeur}>{children}</Contexte.Provider>;
}

/** Bandeau en haut des pages : hors ligne, ou ventes à envoyer. */
export function BandeauHorsLigne() {
  const t = useT();
  const { enLigne, file, envoi, sessionPerdue, synchroniser } = useHorsLigne();
  if (sessionPerdue) {
    return <a href="/connexion" className="pas-imprimer bandeau-danger mb-6"><TriangleAlert size={18} className="mt-px shrink-0" aria-hidden /><span>{t("horsligne.reconnexion")}</span></a>;
  }
  if (enLigne && file.length === 0) return null;
  return (
    <div role="status" className="pas-imprimer bandeau-alerte mb-6 flex-wrap items-center">
      {enLigne ? <CloudUpload size={18} className="shrink-0" aria-hidden /> : <CloudOff size={18} className="shrink-0" aria-hidden />}
      <span className="min-w-0 flex-1 basis-52">
        {!enLigne && <>{t("horsligne.bandeau")} </>}
        {file.length > 0 && <strong className="font-semibold">{t("horsligne.enAttente", { n: file.length })}</strong>}
      </span>
      {file.length > 0 && (
        <button type="button" className="btn-sec px-3 py-1.5 text-sm" disabled={envoi} onClick={() => void synchroniser()}>
          {envoi && <LoaderCircle size={15} className="animate-spin" aria-hidden />}{envoi ? t("horsligne.envoi") : t("horsligne.envoyer")}
        </button>
      )}
    </div>
  );
}

/** Détail des ventes pas encore envoyées (page Caisse). */
export function VentesEnAttente() {
  const t = useT();
  const fcfa = useArgent();
  const { file, retirer } = useHorsLigne();
  if (file.length === 0) return null;
  return (
    <section className="carte">
      <h2 className="titre-section flex items-center gap-2"><CloudUpload size={18} className="text-or-700" aria-hidden />{t("horsligne.titre")}</h2>
      <p className="aide">{t("horsligne.explication")}</p>
      <ul className="mt-3 divide-y divide-encre-100">
        {file.map((v) => (
          <li key={v.ref} className="flex items-start gap-3 py-3 text-sm">
            <div className="min-w-0 flex-1">
              <p className="font-medium text-encre-800">{v.articles}</p>
              <p className="text-xs text-encre-500">{[dateHeure(new Date(v.date)), t(`paiement.${v.modePaiement}`), v.client].filter(Boolean).join(" · ")}</p>
              {v.erreur && <p className="mt-1 text-xs font-semibold text-red-600">{t("horsligne.refusee")} {t(v.erreur.cle, v.erreur.vars)}</p>}
            </div>
            <span className="montant font-semibold">{fcfa(v.total + v.consigne)}</span>
            {v.erreur && (
              <button type="button" className="btn-icone -my-1.5 hover:bg-red-50 hover:text-red-600" title={t("commun.supprimer")} aria-label={t("commun.supprimer")}
                onClick={() => { if (confirm(t("horsligne.confirmerSuppression"))) retirer(v.ref); }}><Trash2 size={16} aria-hidden /></button>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Déconnexion : efface la copie de la caisse gardée sur le téléphone ; les ventes non envoyées restent. */
export function BoutonDeconnexion() {
  const t = useT();
  const { file } = useHorsLigne();
  return (
    <form action={async () => { await effacerCopie(); await deconnecter(); }}
      onSubmit={(e) => { if (!navigator.onLine) { e.preventDefault(); alert(t("horsligne.pasDeDeconnexion")); } else if (file.length > 0 && !confirm(t("horsligne.confirmerDeconnexion", { n: file.length }))) e.preventDefault(); }}>
      <button className="btn-icone" title={t("nav.deconnexion")} aria-label={t("nav.deconnexion")}>
        <LogOut size={18} className="rtl:rotate-180" aria-hidden />
      </button>
    </form>
  );
}
