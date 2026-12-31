// Service Worker: macht das Spiel installierbar und lädt es schneller.
// Bei jeder neuen Version die Zahl erhöhen, dann werden alte Dateien ersetzt.
const CACHE = "mahjong-v15";
const CORE = [
  "/spielen",
  "/static/css/style.css",
  "/static/js/i18n.js",
  "/static/js/themes.js",
  "/static/js/sound.js",
  "/static/js/music.js",
  "/static/js/game.js",
  "/static/socket.io.min.js",
  "/manifest.webmanifest",
  "/static/icons/icon-192.png",
  "/static/icons/icon-512.png"
];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener("fetch", e => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== location.origin || url.pathname.startsWith("/socket.io/")) return;
  // Schriften ändern sich nie: aus dem Speicher, sonst laden und merken
  if (url.pathname.startsWith("/static/fonts/")) {
    e.respondWith(caches.match(e.request).then(hit => hit || fetch(e.request).then(res => {
      if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); }
      return res;
    })));
    return;
  }
  // Alles andere: zuerst das Netz (immer aktuell), bei Funkloch aus dem Speicher
  e.respondWith(fetch(e.request).then(res => {
    if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); }
    return res;
  }).catch(() => caches.match(e.request).then(hit => hit || caches.match("/spielen"))));
});
