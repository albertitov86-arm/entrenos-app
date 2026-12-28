// Service worker: la app abre sin conexión. Siempre pide la última versión
// al servidor (sin caché HTTP) y solo usa la copia guardada si no hay red.
const CACHE = "entrenos-v21";
const SHELL = ["./", "index.html", "panel.css?v=21", "clasico.css?v=21", "graficos.js?v=21", "clasico.js?v=21", "tiempo.js?v=21", "nutricion.js?v=21", "segmentos.js?v=21", "recorrido.js?v=21", "panel.js?v=21", "app.js?v=21", "manifest.webmanifest", "icon-192.png", "icon-512.png"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => Promise.allSettled(SHELL.map(u => c.add(new Request(u, { cache: "reload" }))))));
  self.skipWaiting();
});

self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))));
  self.clients.claim();
});

self.addEventListener("fetch", e => {
  const url = new URL(e.request.url);
  if (url.origin !== location.origin || e.request.method !== "GET") return;   // GitHub API: sin caché
  e.respondWith(
    fetch(e.request, { cache: "no-store" }).then(r => {
      if (r.ok) { const copia = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copia)); }
      return r;
    }).catch(() => caches.match(e.request))
  );
});
