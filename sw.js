const CACHE_NAME = "before2027-v6";
const PRECACHE_URLS = [
  "./",
  "./index.html",
  "./css/theme.css",
  "./css/book.css",
  "./css/controls.css",
  "./css/print.css",
  "./js/content.js",
  "./js/audio.js",
  "./js/storage.js",
  "./js/export.js",
  "./js/app.js",
  "./vendor/page-flip.browser.js",
  "./manifest.json",
  "./assets/images/icon.svg",
  "./assets/images/icon-512.jpg",
  "./assets/images/og-image.jpg"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(PRECACHE_URLS)).catch(() => {})
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);

  // Never intercept Google verification or analytics beacons
  if (url.pathname.includes("google7423e146e271a383") || url.hostname.includes("clarity.ms")) {
    return;
  }

  // Network-first for HTML, CSS, JS, and manifest so updates apply immediately online
  // while falling back cleanly to cache when offline.
  const isAppShell =
    req.mode === "navigate" ||
    req.destination === "document" ||
    req.destination === "script" ||
    req.destination === "style" ||
    url.pathname.endsWith(".json");

  if (isAppShell && url.origin === self.location.origin) {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res && res.ok) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((c) => c.put(req, copy)).catch(() => {});
          }
          return res;
        })
        .catch(() => caches.match(req).then((r) => r || (req.mode === "navigate" ? caches.match("./index.html") : undefined)))
    );
    return;
  }

  // Cache-first with background refresh for images, fonts, and vendor assets
  if (url.origin === self.location.origin || url.hostname.includes("fonts.g")) {
    event.respondWith(
      caches.match(req).then((cached) => {
        const fetched = fetch(req)
          .then((res) => {
            if (res && res.ok) {
              const copy = res.clone();
              caches.open(CACHE_NAME).then((c) => c.put(req, copy)).catch(() => {});
            }
            return res;
          })
          .catch(() => cached);
        return cached || fetched;
      })
    );
  }
});
