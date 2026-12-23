const V="priest-v108",CORE=["index.html","a3lib.js","visit-dates.js","guide-pc.js"],EXTRA=["privacy.html","manifest.webmanifest","words.json","icon-192.png","icon-512.png","icon-maskable-512.png"];
const fresh=u=>fetch(new Request(u,{cache:"reload"}));
self.addEventListener("install",e=>{e.waitUntil((async()=>{const c=await caches.open(V);
 await Promise.all(CORE.map(async u=>{const r=await fresh(u);if(!r.ok)throw new Error(u);await c.put(u,r)}));
 await Promise.all(EXTRA.map(async u=>{try{const r=await fresh(u);if(r.ok)await c.put(u,r)}catch(x){}}));
 await self.skipWaiting()})())});
self.addEventListener("activate",e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==V).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
self.addEventListener("fetch",e=>{
 const q=e.request,u=new URL(q.url);
 if(q.method!=="GET"||u.origin!==location.origin)return;
 const nav=q.mode==="navigate";
 const idx=/\/(index\.html)?$/.test(u.pathname),key=idx?"index.html":q;
 e.respondWith((async()=>{
  const c=await caches.open(V);
  const hit=await c.match(key,{ignoreSearch:nav||idx});
  const upd=fetch(q,{cache:"no-cache"}).then(r=>{if(r&&r.ok)c.put(key,r.clone()).catch(()=>{});return r});
  if(hit){e.waitUntil(upd.catch(()=>{}));return hit}
  try{return await upd}catch(x){return(nav&&await c.match("index.html"))||Response.error()}
 })())});
