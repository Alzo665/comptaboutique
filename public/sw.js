// Service worker de ComptaBoutique : rend l'application installable. Il ne garde aucune donnée de la boutique :
// les pages et les données passent toujours par le réseau ; seules les ressources fixes (styles, scripts, icônes) sont gardées.
const VERSION = "comptaboutique-v1";

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((cles) => Promise.all(cles.filter((c) => c !== VERSION).map((c) => caches.delete(c)))).then(() => self.clients.claim()));
});

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith("/_next/static/") || url.pathname.startsWith("/pwa-icon/") || url.pathname === "/icone.svg") {
    e.respondWith(caches.open(VERSION).then(async (c) => {
      const trouve = await c.match(req);
      if (trouve) return trouve;
      const rep = await fetch(req);
      if (rep.ok) c.put(req, rep.clone());
      return rep;
    }));
  }
});
