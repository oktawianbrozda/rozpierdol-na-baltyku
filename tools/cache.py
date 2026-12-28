"""Generate the service worker with a revision of the offline assets."""
import hashlib
import json
from pathlib import Path


def offline_file(path):
    if not path.is_file() or 'example' in path.name:
        return False
    if 'vendor' in path.parts:
        return path.name == 'qr.js'
    if path.suffix == '.mp3':
        return 'comments' not in path.parts
    return path.suffix in ('.js', '.json', '.ttf', '.svg', '.webp', '.png', '.css')


paths = ['./'] + sorted(
    path.as_posix()
    for folder in ('css', 'assets', 'js', 'data')
    for path in Path(folder).rglob('*') if offline_file(path)
) + ['manifest.json', 'index.html']

worker = r"""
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
"""
listing = json.dumps(paths, indent=2)
revision = hashlib.sha256((listing + worker).encode())
for path in paths[1:]:
    revision.update(Path(path).read_bytes())
version = revision.hexdigest()[:10]
Path('sw.js').write_text(f'const version = "rnb-{version}", files = {listing};\n' + worker)
