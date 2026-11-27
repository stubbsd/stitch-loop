/* Stitch Loop service worker — cache-first, same-origin only, no external requests. */
const CACHE = "stitch-loop-v10";
const ASSETS = [
  "./",
  "./index.html",
  "./manifest.json",
  "./css/game.css",
  "./fonts/Fredoka.ttf",
  "./fonts/Nunito.ttf",
  "./js/config.js",
  "./js/audio.js",
  "./js/storage.js",
  "./js/path.js",
  "./js/supply.js",
  "./js/levels.js",
  "./js/solver.js",
  "./js/engine.js",
  "./js/render.js",
  "./js/ui.js",
  "./js/main.js",
  "./icons/favicon-32.png",
  "./icons/apple-touch-icon.png",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) => cache.addAll(ASSETS)).then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;
  event.respondWith(
    caches.match(event.request).then((cached) => {
      if (cached) return cached;
      return fetch(event.request).then((res) => {
        if (res.ok && event.request.method === "GET") {
          const copy = res.clone();
          caches.open(CACHE).then((cache) => cache.put(event.request, copy));
        }
        return res;
      }).catch(() => caches.match("./index.html"));
    })
  );
});
