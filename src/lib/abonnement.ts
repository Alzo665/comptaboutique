import "server-only";
import { sql } from "@/lib/db";
import type { Session } from "@/lib/session";

export const PRIX_MENSUEL = 3000;
export const DUREES_MOIS = [1, 3, 6, 12] as const;
export const MOYENS = { wave: "Wave", orange_money: "Orange Money" } as const;

/** Paiements déclarés qui attendent la vérification de l'administrateur. */
export async function paiementsEnAttente(): Promise<number> {
  const [r] = await sql`SELECT COUNT(*)::int AS n FROM demandes_paiement WHERE statut = 'en_attente'`;
  return r.n;
}

/** Numéro Wave / Orange Money affiché aux boutiquiers (réglage Vercel PAIEMENT_NUMERO). */
export function numeroPaiement(): string {
  return process.env.PAIEMENT_NUMERO?.trim() || "";
}

/** Numéro au format international pour WhatsApp (ex. 221770000000). */
export function numeroWhatsapp(): string {
  const chiffres = numeroPaiement().replace(/\D/g, "").replace(/^00/, "");
  if (!chiffres) return "";
  return chiffres.length === 9 ? `221${chiffres}` : chiffres;
}

const neufDerniers = (t: string) => t.replace(/\D/g, "").slice(-9);

/** L'utilisateur est-il l'administrateur (réglage Vercel ADMIN_TELEPHONES) ? */
export async function estAdmin(utilisateurId: number): Promise<boolean> {
  const admins = (process.env.ADMIN_TELEPHONES ?? "")
    .split(",").map(neufDerniers).filter((t) => t.length === 9);
  if (admins.length === 0) return false;
  const [u] = await sql`SELECT telephone, role FROM utilisateurs WHERE id = ${utilisateurId}`;
  if (!u || u.role !== "proprietaire") return false;
  const neuf = neufDerniers(u.telephone);
  if (!admins.includes(neuf)) return false;
  // Le numéro n'est pas vérifié à l'inscription : quelqu'un pourrait réinscrire celui de l'administrateur avec un autre
  // indicatif (« +221… »). Seul le premier compte créé avec ce numéro est administrateur.
  const [premier] = await sql`
    SELECT id FROM utilisateurs WHERE right(regexp_replace(telephone, '\\D', '', 'g'), 9) = ${neuf} ORDER BY id LIMIT 1`;
  return premier?.id === utilisateurId;
}

export type EtatAbonnement = { fin: Date; actif: boolean; joursRestants: number; admin: boolean };

export async function etatAbonnement(s: Session): Promise<EtatAbonnement> {
  const [[b], admin] = await Promise.all([
    sql`SELECT abonnement_fin FROM boutiques WHERE id = ${s.boutiqueId}`,
    estAdmin(s.utilisateurId),
  ]);
  const fin = b?.abonnement_fin ? new Date(b.abonnement_fin) : new Date(0);
  const ms = fin.getTime() - Date.now();
  return { fin, actif: admin || ms > 0, joursRestants: Math.max(0, Math.ceil(ms / 86_400_000)), admin };
}

/** Vrai si la boutique ne peut plus enregistrer (abonnement terminé, hors administrateur). */
export async function abonnementBloque(s: Session): Promise<boolean> {
  return !(await etatAbonnement(s)).actif;
}
