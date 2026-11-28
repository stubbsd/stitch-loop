/* Stitch Loop service worker — network-first for the shell, cache-first for fonts/icons. */
const CACHE = "stitch-loop-v14";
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
  "./js/pictures.js",
  "./js/endless.js",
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

function isShell(request, url) {
  if (request.mode === "navigate") return true;
  const path = url.pathname;
  return path.endsWith("/") || path.endsWith(".html") || path.endsWith(".js") || path.endsWith(".css");
}

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) => cache.addAll(ASSETS)).then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    const stale = keys.filter((k) => k !== CACHE);
    const upgrading = stale.length > 0;
    await Promise.all(stale.map((k) => caches.delete(k)));
    await self.clients.claim();
    // Old pages (v9 and earlier) have no reload listener. On a real upgrade,
    // navigate every window so a home-screen PWA picks up the new shell now.
    if (upgrading) {
      const windows = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
      await Promise.all(windows.map((c) => c.navigate(c.url).catch(() => {})));
    }
  })());
});

self.addEventListener("fetch", (event) => {
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;
  if (event.request.method !== "GET") return;

  if (isShell(event.request, url)) {
    event.respondWith(
      fetch(event.request).then((res) => {
        if (res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then((cache) => cache.put(event.request, copy));
        }
        return res;
      }).catch(() => caches.match(event.request).then((cached) => cached || caches.match("./index.html")))
    );
    return;
  }

  event.respondWith(
    caches.match(event.request).then((cached) => {
      if (cached) return cached;
      return fetch(event.request).then((res) => {
        if (res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then((cache) => cache.put(event.request, copy));
        }
        return res;
      }).catch(() => caches.match("./index.html"));
    })
  );
});
