// Service worker de ComptaBoutique : application installable et caisse utilisable sans réseau.
// - FIXES : styles, scripts, polices, icônes. Gardés d'une version à l'autre, car la copie de la caisse peut dater.
// - DONNEES : la dernière page « Caisse » et les photos des produits. Effacées à la déconnexion (voir src/lib/copieCaisse.ts).
// Toutes les autres pages passent toujours par le réseau.
const FIXES = "comptaboutique-v2";
const DONNEES = "comptaboutique-donnees";
const MAX_FIXES = 400;
const ATTENTE_MS = 8000; // réseau trop lent : on ouvre la copie de la caisse

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys()
    .then((cles) => Promise.all(cles.filter((c) => c !== FIXES && c !== DONNEES).map((c) => caches.delete(c))))
    .then(() => self.clients.claim()));
});

async function duCache(nom, req) {
  const c = await caches.open(nom);
  const trouve = await c.match(req, { ignoreVary: true });
  if (trouve) return trouve;
  const rep = await fetch(req);
  if (rep.ok) {
    await c.put(req, rep.clone());
    if (nom === FIXES) {
      const cles = await c.keys();
      if (cles.length > MAX_FIXES) await Promise.all(cles.slice(0, cles.length - MAX_FIXES).map((k) => c.delete(k)));
    }
  }
  return rep;
}

const PAGE_HORS_LIGNE = `<!doctype html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Hors ligne · ComptaBoutique</title>
<body style="margin:0;min-height:100vh;display:grid;place-items:center;font-family:system-ui,sans-serif;background:#f7f5f0;color:#1c1a16">
<main style="max-width:22rem;padding:2rem;text-align:center"><h1 style="font-size:1.4rem">Pas de connexion Internet</h1>
<p style="line-height:1.6">Ouvrez la caisse une première fois avec Internet : ensuite, vous pourrez vendre même sans réseau.</p>
<button onclick="location.reload()" style="margin-top:1rem;padding:.8rem 1.4rem;border:0;border-radius:.8rem;background:#17804a;color:#fff;font-size:1rem;font-weight:600">Réessayer</button></main>`;

async function naviguer(req, url) {
  const copie = await caches.match("/ventes", { cacheName: DONNEES, ignoreVary: true });
  const caisse = url.pathname === "/ventes";
  try {
    if (!copie || !caisse) return await fetch(req);
    return await Promise.race([fetch(req), new Promise((_, non) => setTimeout(() => non(new Error("lent")), ATTENTE_MS))]);
  } catch {
    if (copie) return caisse ? copie : Response.redirect("/ventes", 302);
    return new Response(PAGE_HORS_LIGNE, { status: 503, headers: { "Content-Type": "text/html; charset=utf-8" } });
  }
}

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith("/_next/static/") || url.pathname.startsWith("/pwa-icon/") || url.pathname === "/icone.svg") {
    e.respondWith(duCache(FIXES, req));
  } else if (url.pathname.startsWith("/produits/photo/")) {
    e.respondWith(duCache(DONNEES, req));
  } else if (req.mode === "navigate" && !url.pathname.startsWith("/api/")) {
    e.respondWith(naviguer(req, url));
  }
});
