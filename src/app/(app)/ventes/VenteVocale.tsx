"use client";

import { useState } from "react";
import { Mic, X } from "lucide-react";
import { Micro } from "@/components/Micro";
import { useArgent } from "@/components/Devise";
import { useT } from "@/components/Langue";
import { comprendreVente, niveauDit } from "@/lib/dictee";
import { aNiveauMoyen, nomNiveau, prixNiveau, texteQte, venteAuDetail, type Niveau } from "@/lib/unites";
import type { ProduitCaisse } from "./Caisse";

export type AjoutDit = { id: number; u: Niveau; quantite: number; montant?: number };
type Question = { cle: string; dit: string; quantite: number; choix: { p: ProduitCaisse; u: Niveau }[] };

const niveaux = (p: ProduitCaisse): Niveau[] => (venteAuDetail(p) ? ["gros", ...(aNiveauMoyen(p) ? ["moyen" as const] : []), "detail"] : ["detail"]);

/** Vente dictée : les articles vont dans le panier ; le boutiquier vérifie puis valide lui-même. */
export function VenteVocale({ produits, ajouter, choisirMode, choisirClient, panierVide }: {
  produits: ProduitCaisse[]; ajouter: (a: AjoutDit[]) => string | null; choisirMode: (m: string) => void; choisirClient: (c: string) => void; panierVide: boolean;
}) {
  const t = useT();
  const fcfa = useArgent();
  const [ouvert, setOuvert] = useState(false);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [mis, setMis] = useState<string[]>([]);
  const [erreur, setErreur] = useState<string | null>(null);

  const texte = (p: ProduitCaisse, u: Niveau, q: number) => [texteQte(q), nomNiveau(p, u), p.nom].filter(Boolean).join(" ");

  // Panier vidé (vente validée) : on oublie ce qui avait été mis
  if (panierVide && mis.length > 0 && questions.length === 0) setMis([]);

  function comprendre(phrase: string) {
    const v = comprendreVente(phrase, produits);
    const surs: AjoutDit[] = [], noms: string[] = [], aDemander: Question[] = [];
    v.lignes.forEach((l, i) => {
      const p = l.produits[0];
      const q = l.quantite ?? 1;
      if (l.montant != null && l.produits.length === 1 && p.fractionnable && p.prix_vente > 0) {
        surs.push({ id: p.id, u: "detail", quantite: 0, montant: l.montant });
        noms.push(`${p.nom} (${fcfa(l.montant)})`);
        return;
      }
      const u = l.montant == null && l.produits.length === 1 ? niveauDit(p, l.unite) : null;
      if (u) { surs.push({ id: p.id, u, quantite: q }); noms.push(texte(p, u, q)); return; }
      // Plusieurs produits possibles, ou unité à préciser : au boutiquier de toucher le bon
      const choix = l.produits.flatMap((x) => {
        const dit = l.unite ? niveauDit(x, l.unite) : null;
        return (dit ? [dit] : niveaux(x)).map((n) => ({ p: x, u: n }));
      });
      aDemander.push({ cle: `${Date.now()}${i}`, dit: l.produits.length === 1 ? [texteQte(q), l.unite, p.nom].filter(Boolean).join(" ") : "", quantite: q, choix });
    });
    if (v.lignes.length === 0) { setMis([]); setQuestions([]); setErreur(t("voix.aucunProduit", { phrase })); }
    else {
      const probleme = surs.length ? ajouter(surs) : null;
      setErreur(probleme); setMis(probleme ? [] : noms); setQuestions(aDemander);
    }
    if (v.mode) choisirMode(v.mode);
    if (v.client) choisirClient(v.client);
  }

  function repondre(question: Question, c: { p: ProduitCaisse; u: Niveau }) {
    const probleme = ajouter([{ id: c.p.id, u: c.u, quantite: question.quantite }]);
    setErreur(probleme);
    if (!probleme) setMis((m) => [...m, texte(c.p, c.u, question.quantite)]);
    setQuestions((l) => l.filter((x) => x.cle !== question.cle));
  }

  if (!ouvert) {
    return <button type="button" className="btn w-full py-3.5 text-base" onClick={() => setOuvert(true)}><Mic size={20} aria-hidden />{t("voix.vendre")}</button>;
  }
  return (
    <section className="carte space-y-4 border-marque-200 ring-4 ring-marque-500/5">
      <div className="flex items-center justify-between gap-3">
        <h2 className="titre-section">{t("voix.vendre")}</h2>
        <button type="button" className="btn-icone" onClick={() => setOuvert(false)} aria-label={t("commun.fermer")}><X size={18} aria-hidden /></button>
      </div>
      <Micro surPhrase={comprendre} exemple={t("voix.exempleVente")} />
      {mis.length > 0 && !panierVide && <p role="status" className="bandeau-ok">{t("voix.panier", { liste: mis.join(", ") })}</p>}
      {questions.map((q) => (
        <div key={q.cle} className="space-y-2 rounded-2xl bg-or-50 p-3 ring-1 ring-inset ring-or-600/15">
          <p className="text-sm font-semibold text-or-800">{q.dit ? t("voix.preciser", { q: q.dit }) : t("voix.quel")}</p>
          <div className="flex flex-wrap gap-2">
            {q.choix.map((c) => (
              <button key={`${c.p.id}${c.u}`} type="button" className="btn-sec py-2 text-sm" onClick={() => repondre(q, c)}>
                {texte(c.p, c.u, q.quantite)}<span className="montant text-marque-700">{fcfa(Math.round(prixNiveau(c.p, c.u) * q.quantite))}</span>
              </button>
            ))}
          </div>
        </div>
      ))}
      {erreur && <p role="alert" className="bandeau-danger">{erreur}</p>}
    </section>
  );
}
