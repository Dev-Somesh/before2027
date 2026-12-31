const CACHE_NAME = "before2027-v7";
const PRECACHE_URLS = [
  "./",
  "./index.html",
  "./css/theme.css?v=7",
  "./css/book.css?v=7",
  "./css/controls.css?v=7",
  "./css/print.css?v=7",
  "./js/clarity.js?v=7",
  "./js/content.js?v=7",
  "./js/audio.js?v=7",
  "./js/storage.js?v=7",
  "./js/export.js?v=7",
  "./js/app.js?v=7",
  "./vendor/page-flip.browser.js",
  "./manifest.json",
  "./assets/images/icon.svg",
  "./assets/images/icon-192.png",
  "./assets/images/icon-512.png",
  "./assets/images/apple-touch-icon.png",
  "./assets/images/og-image.jpg"
];

const ASSET_QUERY = "?v=7";

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) =>
      Promise.allSettled(PRECACHE_URLS.map((url) => cache.add(url))).then((results) => {
        results.forEach((result, i) => {
          if (result.status === "rejected") {
            console.warn("SW precache failed for", PRECACHE_URLS[i], result.reason);
          }
        });
      })
    )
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

function isCacheableResponse(res) {
  return Boolean(res && res.status === 200 && (res.type === "basic" || res.type === "cors"));
}

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);

  const isClarityHost =
    url.hostname === "www.clarity.ms" ||
    url.hostname.endsWith(".clarity.ms") ||
    url.hostname === "c.bing.com";

  // Never intercept Google verification or analytics beacons
  if (url.pathname.includes("google7423e146e271a383") || isClarityHost) {
    return;
  }

  // Network-first for HTML, CSS, JS, and manifest so updates apply immediately online
  // while falling back cleanly to cache when offline.
  const isNav = req.mode === "navigate" || req.destination === "document";
  const isAppShell =
    isNav ||
    req.destination === "script" ||
    req.destination === "style" ||
    url.pathname.endsWith(".json");

  if (isAppShell && url.origin === self.location.origin) {
    const cacheKey = isNav ? "./index.html" : req;
    const shouldStore = isNav || url.search === "" || url.search === ASSET_QUERY;
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (shouldStore && isCacheableResponse(res)) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((c) => c.put(cacheKey, copy)).catch(() => {});
          }
          return res;
        })
        .catch(() => {
          if (isNav) {
            return caches.match("./index.html");
          }
          return caches.match(req, { ignoreSearch: true });
        })
    );
    return;
  }

  const isGoogleFonts =
    url.hostname === "fonts.googleapis.com" || url.hostname === "fonts.gstatic.com";

  // Cache-first with background refresh for images, fonts, and vendor assets
  if (url.origin === self.location.origin || isGoogleFonts) {
    const matchOpts = url.origin === self.location.origin ? { ignoreSearch: true } : undefined;
    event.respondWith(
      caches.match(req, matchOpts).then((cached) => {
        const fetched = fetch(req)
          .then((res) => {
            if (isCacheableResponse(res)) {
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
