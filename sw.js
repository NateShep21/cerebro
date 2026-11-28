/* Cerebro service worker — cache-first, versioned, relative paths for GitHub Pages subpaths. */
const CACHE_NAME = "cerebro-v3";
const PRECACHE = [
  "./",
  "./index.html",
  "./css/features.css",
  "./css/fonts.css",
  "./css/hexbroadcast.css",
  "./css/mobile.css",
  "./css/secrets.css",
  "./css/style.css",
  "./favicon.svg",
  "./fonts/J7aHnp1uDWRBEqV98dVQztYldFcLowEF.woff2",
  "./fonts/LDI2apCSOBg7S-QT7pa8FvOreec.woff2",
  "./fonts/LDI2apCSOBg7S-QT7pb0EPOreec.woff2",
  "./fonts/LDI2apCSOBg7S-QT7pbYF_Oreec.woff2",
  "./fonts/LDIxapCSOBg7S-QT7p4HM-Y.woff2",
  "./fonts/yMJMMIlzdpvBhQQL_SC3X9yhF25-T1nyGy6BoWgz.woff2",
  "./fonts/yMJMMIlzdpvBhQQL_SC3X9yhF25-T1ny_CmBoWgz.woff2",
  "./fonts/yMJMMIlzdpvBhQQL_SC3X9yhF25-T1nymymBoWgz.woff2",
  "./fonts/yMJMMIlzdpvBhQQL_SC3X9yhF25-T1nyxSmBoWgz.woff2",
  "./icons/apple-touch-icon.png",
  "./icons/favicon-32.png",
  "./icons/icon-192-maskable.png",
  "./icons/icon-192.png",
  "./icons/icon-512-maskable.png",
  "./icons/icon-512.png",
  "./images/gambit.jpg",
  "./images/rogue-gambit.jpg",
  "./images/scarlet-witch.jpg",
  "./images/hex/wanda-atlas.png",
  "./js/app.js",
  "./js/audio.js",
  "./js/data.js",
  "./js/effects.js",
  "./js/features.js",
  "./js/hexbroadcast.js",
  "./js/pwa.js",
  "./js/secrets.js",
  "./manifest.json",
  "./splash/1125x2436.png",
  "./splash/1170x2532.png",
  "./splash/1179x2556.png",
  "./splash/1206x2622.png",
  "./splash/1242x2208.png",
  "./splash/1242x2688.png",
  "./splash/1284x2778.png",
  "./splash/1290x2796.png",
  "./splash/1320x2868.png",
  "./splash/1334x750.png",
  "./splash/1620x2160.png",
  "./splash/1640x2360.png",
  "./splash/1668x2388.png",
  "./splash/1792x828.png",
  "./splash/2048x2732.png",
  "./splash/2160x1620.png",
  "./splash/2208x1242.png",
  "./splash/2360x1640.png",
  "./splash/2388x1668.png",
  "./splash/2436x1125.png",
  "./splash/2532x1170.png",
  "./splash/2556x1179.png",
  "./splash/2622x1206.png",
  "./splash/2688x1242.png",
  "./splash/2732x2048.png",
  "./splash/2778x1284.png",
  "./splash/2796x1290.png",
  "./splash/2868x1320.png",
  "./splash/750x1334.png",
  "./splash/828x1792.png"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(PRECACHE)).then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    const cached = await cache.match(req, { ignoreSearch: true });
    if (cached) return cached;
    try {
      const res = await fetch(req);
      if (res && res.ok) {
        try { cache.put(req, res.clone()); } catch (err) { /* ignore */ }
      }
      return res;
    } catch (err) {
      if (req.mode === "navigate") {
        const page = await cache.match("./index.html") || await cache.match("./") || await cache.match("index.html");
        if (page) return page;
      }
      return new Response("Offline", { status: 503, statusText: "Offline", headers: { "Content-Type": "text/plain" } });
    }
  })());
});
