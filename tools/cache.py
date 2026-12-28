import os,json,hashlib
from pathlib import Path
paths=['./']+sorted(p.as_posix() for d in ['css','assets','js','data'] for p in Path(d).rglob('*') if p.is_file() and p.suffix in ('.js','.json','.ttf','.svg','.webp','.png','.css') and 'vendor' not in p.parts and 'example' not in p.name)+['manifest.json','index.html']
ver=hashlib.sha256(b''.join(Path(x).read_bytes() for x in paths[1:])).hexdigest()[:10]
open('sw.js','w').write("const version='rnb-"+ver+"', files="+json.dumps(paths,indent=2)+'''
const url=path=>new URL(path,self.registration.scope).href
self.addEventListener('install',e=>e.waitUntil(caches.open(version).then(c=>c.addAll(files.map(f=>new Request(url(f),{cache:'reload'}))))))
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 for(const k of await caches.keys())if(k.startsWith('rnb-')&&k!==version)await caches.delete(k)
 await clients.claim()
})()))
self.addEventListener('fetch',e=>{
 const req=e.request
 if(req.method!=='GET'||!req.url.startsWith(self.registration.scope))return
 e.respondWith((async()=>{
 const cache=await caches.open(version)
 const key=req.mode==='navigate'&&[url('./'),url('index.html')].includes(req.url.split('?')[0])?url('index.html'):req
 const hit=await cache.match(key)
 if(hit)return hit
 const r=await fetch(req)
 if(r.ok&&/\\.(mp3|webp)$/.test(req.url))await cache.put(req,r.clone())
 return r
 })())
})
''')
