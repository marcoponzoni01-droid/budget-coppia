/* Serve ad aprire l'app al supermercato senza segnale. Prima la rete, la copia solo se manca. */
const CACHE='budget-v1';
const LIB='https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.min.js';
const FILES=['./','manifest.webmanifest','icon-180.png','icon-192.png',LIB];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
async function fromNet(req,key){
 const c=await caches.open(CACHE);
 const net=fetch(req,{cache:'no-cache'}).then(r=>{if(r.ok)c.put(key,r.clone());return r});
 net.catch(()=>{});
 /* segnale debole: dopo 3 secondi si usa la copia */
 const slow=new Promise(ok=>setTimeout(ok,3000)).then(()=>c.match(key));
 try{return await Promise.race([net,slow.then(r=>r||net)])}
 catch(e){const r=await c.match(key);if(r)return r;throw e}
}
self.addEventListener('fetch',e=>{
 const req=e.request,url=new URL(req.url);
 if(req.method!=='GET'||url.searchParams.has('_'))return; /* il controllo versione va sempre in rete */
 const scope=new URL('./',self.location);
 if(req.mode==='navigate'&&(url.pathname===scope.pathname||url.pathname===scope.pathname+'index.html'))e.respondWith(fromNet(url.href,scope.href));
 else if(req.url===LIB)e.respondWith(caches.match(LIB).then(r=>r||fetch(req)));
 else if(url.origin===location.origin)e.respondWith(fromNet(url.href,url.href));
});
