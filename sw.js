const version = "rnb-5bfed40f01", files = [
  "./",
  "assets/admirals/bobr.svg",
  "assets/admirals/bobr.webp",
  "assets/admirals/grazyna.svg",
  "assets/admirals/grazyna.webp",
  "assets/admirals/halinka.svg",
  "assets/admirals/halinka.webp",
  "assets/admirals/janusz.svg",
  "assets/admirals/janusz.webp",
  "assets/admirals/mewa.svg",
  "assets/admirals/mewa.webp",
  "assets/admirals/mietek.svg",
  "assets/admirals/mietek.webp",
  "assets/admirals/rybak.svg",
  "assets/admirals/rybak.webp",
  "assets/admirals/seba.svg",
  "assets/admirals/seba.webp",
  "assets/apps/allegro.svg",
  "assets/apps/bank.svg",
  "assets/apps/facebook.svg",
  "assets/apps/gmail.svg",
  "assets/apps/instagram.svg",
  "assets/apps/messages.svg",
  "assets/apps/messenger.svg",
  "assets/apps/olx.svg",
  "assets/apps/revolut.svg",
  "assets/apps/spotify.svg",
  "assets/apps/tinder.svg",
  "assets/apps/uber.svg",
  "assets/apps/whatsapp.svg",
  "assets/audio/gags/bell_02.mp3",
  "assets/audio/gags/dishes_03.mp3",
  "assets/audio/gags/plop_01.mp3",
  "assets/audio/gags/pot_02.mp3",
  "assets/audio/gags/spring_02.mp3",
  "assets/audio/gags/spring_08.mp3",
  "assets/audio/gags/toilet_01.mp3",
  "assets/audio/gags/weird_03.mp3",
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
  "assets/baltyk-sea.webp",
  "assets/baltyk.webp",
  "assets/fonts/Barlow-Medium.ttf",
  "assets/fonts/BarlowCondensed-ExtraBold.ttf",
  "assets/fonts/IBMPlexMono-Medium.ttf",
  "assets/icons/favicon.svg",
  "assets/icons/icon-180.png",
  "assets/icons/icon-192.png",
  "assets/icons/icon-512.png",
  "assets/ships/gruba_grazyna.svg",
  "assets/ships/gruba_grazyna.webp",
  "assets/ships/kaczucha.svg",
  "assets/ships/kaczucha.webp",
  "assets/ships/kredyt_hipoteczny.svg",
  "assets/ships/kredyt_hipoteczny.webp",
  "assets/ships/materac.svg",
  "assets/ships/materac.webp",
  "assets/ships/parawan.svg",
  "assets/ships/parawan.webp",
  "assets/ships/ponton.svg",
  "assets/ships/ponton.webp",
  "assets/ships/rozpierdol.svg",
  "assets/ships/rozpierdol.webp",
  "assets/ships/szwagier.svg",
  "assets/ships/szwagier.webp",
  "assets/ships/wiaderko.svg",
  "assets/ships/wiaderko.webp",
  "assets/ships/wpierdol.svg",
  "assets/ships/wpierdol.webp",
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
  "js/bulletins.js",
  "js/comments.js",
  "js/effects.js",
  "js/game-engine.js",
  "js/glass.js",
  "js/net.js",
  "js/offline.js",
  "js/placement.js",
  "js/pranks.js",
  "js/radio.js",
  "js/studio.js",
  "js/ui.js",
  "js/updates.js",
  "js/vendor/qr.js",
  "manifest.json",
  "index.html"
];

const voicePrefix="edmund-"+new URL(self.registration.scope).pathname+"-";
const voices=voicePrefix+"17aac9146949d2";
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
    if(k.startsWith(voicePrefix) && k!==voices) await caches.delete(k);
    if (k.startsWith("rnb-") && k !== version) await caches.delete(k);
  }
  await clients.claim();
})()));

self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET" || !req.url.startsWith(self.registration.scope)) return;
  e.respondWith((async () => {
    const clip=req.url.startsWith(url("assets/audio/comments/"));
    const cache = await caches.open(clip ? voices : version);
    const isHome = req.mode === "navigate" &&
      [url("./"), url("index.html")].includes(req.url.split("?")[0]);
    const hit = await cache.match(isHome ? url("index.html") : req);
    if (hit) return hit;
    let r;
    try {
      r = await fetch(req);
    } catch (error) {
      // WebKit exposes a rejected respondWith as an uncaught page error.
      // Let the player handle an unavailable optional track normally.
      if(clip) return new Response(null, {status:503,statusText:"Offline"});
      throw error;
    }
    if (r.ok && r.status === 200 && /\.(mp3|webp)$/.test(req.url)) {
      await cache.put(req, r.clone()).catch(() => {});
    }
    return r;
  })());
});
