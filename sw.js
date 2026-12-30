const C='apex-v1.1'
self.addEventListener('install',e=>e.waitUntil((async()=>{const c=await caches.open(C),h=await (await fetch('/')).text()
await c.addAll(['/','/manifest.webmanifest','/icon.png',...[...h.matchAll(/(?:src|href)="(\/assets\/[^"]+)"/g)].map(m=>m[1])]);self.skipWaiting()})()))
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET'||new URL(r.url).origin!==location.origin)return
const net=()=>fetch(r).then(x=>{if(x.ok){const y=x.clone();caches.open(C).then(c=>c.put(r,y))}return x})
e.respondWith(r.mode==='navigate'?net().catch(()=>caches.match('/')):caches.match(r).then(h=>h||net()))})
