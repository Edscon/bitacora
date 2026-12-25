/* Service worker de Bitàcola: desa la web al dispositiu perquè s'obri sense connexió.
   Les dades (fitxes, portades) no passen per aquí: les desa i sincronitza Firebase.
   VERSIO i FITXERS els escriu «node eines/preparar.mjs»; no els toquis a mà. */
const VERSIO = "0566888570de";
const FITXERS = [
  "./",
  "manifest.webmanifest",
  "css/app.css",
  "css/fuentes.css",
  "js/anilist.js",
  "js/app.js",
  "js/archivo.js",
  "js/ca.js",
  "js/completar.js",
  "js/config.js",
  "js/ejemplos.js",
  "js/famosas.js",
  "js/firebase-config.js",
  "js/formulario.js",
  "js/frase.js",
  "js/fuentes.js",
  "js/iconos.js",
  "js/idioma.js",
  "js/imagen.js",
  "js/leer.js",
  "js/lista.js",
  "js/mapa.js",
  "js/nube.js",
  "js/repetidas.js",
  "js/resumen.js",
  "js/sagas.js",
  "js/steam.js",
  "js/store.js",
  "js/tema.js",
  "js/tiempo.js",
  "js/titulos.js",
  "js/traer.js",
  "js/ui.js",
  "js/util.js",
  "js/vistas.js",
  "vendor/firebase.js",
  "vendor/htm-preact.js",
  "vendor/leaflet.css",
  "vendor/leaflet.js",
  "fonts/big-shoulders-display-latin-ext.woff2",
  "fonts/big-shoulders-display-latin.woff2",
  "fonts/schibsted-grotesk-latin-ext.woff2",
  "fonts/schibsted-grotesk-latin.woff2",
  "icones/apple-touch-icon.png",
  "icones/drecera-afegir.png",
  "icones/favicon-32.png",
  "icones/favicon.png",
  "icones/favicon.svg",
  "icones/icona-192.png",
  "icones/icona-512.png",
  "icones/icona-maskable-192.png",
  "icones/icona-maskable-512.png"
];
const CAU = "bitacola-" + VERSIO;

self.addEventListener("install", (e) => {
  e.waitUntil((async () => {
    const cau = await caches.open(CAU);
    /* Tot o res: si un fitxer falla, la versió nova no s'instal·la i continua la que hi havia. */
    await cau.addAll(FITXERS.map((f) => new Request(f, { cache: "reload" })));
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", (e) => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) {
      if (k.startsWith("bitacola-") && k !== CAU) await caches.delete(k);
    }
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", (e) => {
  const r = e.request;
  if (r.method !== "GET") return;
  const u = new URL(r.url);
  /* Només el que és de la web. Firebase, Google i les imatges de fora van directes a la xarxa. */
  if (u.origin !== self.location.origin) return;
  if (!u.href.startsWith(self.registration.scope)) return;
  e.respondWith((async () => {
    const cau = await caches.open(CAU);
    const desat = r.mode === "navigate" ? await cau.match("./") : await cau.match(r, { ignoreSearch: true });
    if (desat) return desat;
    return fetch(r);
  })());
});
