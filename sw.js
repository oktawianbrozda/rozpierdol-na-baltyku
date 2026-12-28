const version = "rnb-d2a36ef654", files = [
  "./",
  "assets/admirals/bobr.svg",
  "assets/admirals/grazyna.svg",
  "assets/admirals/halinka.svg",
  "assets/admirals/janusz.svg",
  "assets/admirals/mewa.svg",
  "assets/admirals/mietek.svg",
  "assets/admirals/rybak.svg",
  "assets/admirals/seba.svg",
  "assets/audio/sea/boom.mp3",
  "assets/audio/sea/glass.mp3",
  "assets/audio/sea/print.mp3",
  "assets/audio/sea/shot.mp3",
  "assets/audio/sea/splash.mp3",
  "assets/audio/sea/waves.mp3",
  "assets/audio/ships/gruba_grazyna.mp3",
  "assets/audio/ships/kaczucha.mp3",
  "assets/audio/ships/kredyt_hipoteczny.mp3",
  "assets/audio/ships/materac.mp3",
  "assets/audio/ships/parawan.mp3",
  "assets/audio/ships/ponton.mp3",
  "assets/audio/ships/rozpierdol.mp3",
  "assets/audio/ships/szwagier.mp3",
  "assets/audio/ships/wiaderko.mp3",
  "assets/audio/ships/wpierdol.mp3",
  "assets/baltyk.webp",
  "assets/fonts/Barlow-Medium.ttf",
  "assets/fonts/BarlowCondensed-ExtraBold.ttf",
  "assets/fonts/IBMPlexMono-Medium.ttf",
  "assets/icons/favicon.svg",
  "assets/icons/icon-180.png",
  "assets/icons/icon-192.png",
  "assets/icons/icon-512.png",
  "assets/ships/gruba_grazyna.svg",
  "assets/ships/kaczucha.svg",
  "assets/ships/kredyt_hipoteczny.svg",
  "assets/ships/materac.svg",
  "assets/ships/parawan.svg",
  "assets/ships/ponton.svg",
  "assets/ships/rozpierdol.svg",
  "assets/ships/szwagier.svg",
  "assets/ships/wiaderko.svg",
  "assets/ships/wpierdol.svg",
  "css/styles.css",
  "css/themes.css",
  "data/admirals.json",
  "data/assets-manifest.json",
  "data/comments.json",
  "data/firebase-rules.json",
  "data/online-config.js",
  "data/ships.json",
  "js/app.js",
  "js/audio.js",
  "js/battle-audio.js",
  "js/comments.js",
  "js/effects.js",
  "js/game-engine.js",
  "js/net.js",
  "js/placement.js",
  "js/ui.js",
  "js/updates.js",
  "js/vendor/qr.js",
  "manifest.json",
  "index.html"
];

const url = path => new URL(path, self.registration.scope).href;

self.addEventListener("install", e => e.waitUntil(
  caches.open(version).then(cache =>
    cache.addAll(files.map(f => new Request(url(f), {cache: "reload"})))
  )
));

self.addEventListener("message", e => {
  if (e.data !== "RNB_INSTALL" || !e.source) return;
  e.waitUntil((async () => {
    const windows = await clients.matchAll({type: "window", includeUncontrolled: true});
    if (windows.some(w => w.id !== e.source.id && w.url.startsWith(self.registration.scope))) {
      e.source.postMessage("RNB_OTHER_TAB");
      return;
    }
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", e => e.waitUntil((async () => {
  for (const k of await caches.keys()) {
    if (k.startsWith("rnb-") && k !== version) await caches.delete(k);
  }
  await clients.claim();
})()));

self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET" || !req.url.startsWith(self.registration.scope)) return;
  e.respondWith((async () => {
    const cache = await caches.open(version);
    const isHome = req.mode === "navigate" &&
      [url("./"), url("index.html")].includes(req.url.split("?")[0]);
    const hit = await cache.match(isHome ? url("index.html") : req);
    if (hit) return hit;
    const r = await fetch(req);
    if (r.ok && r.status === 200 && /\.(mp3|webp)$/.test(req.url)) {
      await cache.put(req, r.clone()).catch(() => {});
    }
    return r;
  })());
});
