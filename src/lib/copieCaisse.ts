/** Copie de la page Caisse gardée sur le téléphone pour l'ouvrir sans réseau. Les noms sont ceux de public/sw.js. */
const FIXES = "comptaboutique-v2";
const DONNEES = "comptaboutique-donnees";
let ferme = false; // déconnexion en cours : ne plus rien garder

export async function garderCopie(): Promise<void> {
  if (ferme || typeof caches === "undefined" || !navigator.onLine) return;
  try {
    const rep = await fetch("/ventes", { cache: "no-store" });
    if (ferme) return;
    if (rep.redirected) { await caches.delete(DONNEES); return; } // session terminée ou compte bloqué
    if (!rep.ok) return;
    const html = await rep.clone().text();
    const donnees = await caches.open(DONNEES);
    if (ferme) return;
    await donnees.put("/ventes", rep);
    // Tout ce qu'il faut pour afficher la page : scripts et styles cités dans le HTML, photos des produits
    const fixes = await caches.open(FIXES);
    const ressources = new Set([...html.matchAll(/static\/(?:chunks|css)\/[^"'\\\s<>]+?\.(?:js|css)/g)].map((m) => `/_next/${m[0]}`));
    const photos = new Set([...html.matchAll(/\/produits\/photo\/\d+\?v=\d+/g)].map((m) => m[0]));
    await Promise.all([
      ...[...ressources].map(async (u) => { if (!(await fixes.match(u, { ignoreVary: true }))) await fixes.add(u); }),
      ...[...photos].map(async (u) => { if (!(await donnees.match(u, { ignoreVary: true }))) await donnees.add(u); }),
    ].map((p) => p.catch(() => {})));
  } catch { /* pas de réseau : l'ancienne copie reste */ }
}

export async function effacerCopie(): Promise<void> {
  ferme = true;
  try { await caches.delete(DONNEES); } catch { /* navigateur sans cache */ }
}

/** Nouvelle connexion sans rechargement complet de la page. */
export function reprendreCopie() { ferme = false; }
