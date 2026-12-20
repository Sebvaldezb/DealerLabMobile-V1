importScripts('./release.js?build=81');
const {cache:CACHE,files:FILES,version:VERSION}=self.DLRelease;
self.addEventListener('install',e=>e.waitUntil((async()=>{
 const c=await caches.open(CACHE);
 await c.addAll(FILES.map(x=>new Request(x,{cache:'reload'})));
 await self.skipWaiting();
})()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 const c=await caches.open(CACHE);
 const hits=await Promise.all(FILES.map(x=>c.match(x)));
 if(hits.every(r=>r&&r.ok))await Promise.all((await caches.keys()).filter(k=>k.startsWith('dealerlab-blackjack-mobile-')&&k!==CACHE).map(k=>caches.delete(k)));
 await self.clients.claim();
})()));
self.addEventListener('message',e=>{
 if(e.data?.type!=='DL_HEALTH'||!e.ports[0])return;
 e.waitUntil((async()=>{try{
 const exists=await caches.has(CACHE);const missing=[];
 if(exists){const c=await caches.open(CACHE);await Promise.all(FILES.map(async f=>{const r=await c.match(f);if(!r||!r.ok)missing.push(f)}))}else missing.push(...FILES);
 e.ports[0].postMessage({version:VERSION,cache:CACHE,total:FILES.length,missing:missing.sort()});
 }catch{e.ports[0].postMessage({version:VERSION,error:'No se pudo leer la caché.'})}})());
});
// Network first for published resources. Normalize routes so offline URL parameters still work.
self.addEventListener('fetch',e=>{
 const request=e.request,scope=self.registration.scope;
 if(request.method!=='GET'||!request.url.startsWith(scope))return;
 const key='./'+new URL(request.url).pathname.slice(new URL(scope).pathname.length);
 if(!FILES.includes(key))return;
 const cache=caches.open(CACHE),url=new URL(key,scope);
 const network=fetch(new Request(url.href,{cache:'no-store',credentials:'same-origin'})).then(r=>{
 if(!r.ok||r.redirected)throw Error('Unavailable resource');
 return r;
 });
 e.waitUntil(network.then(async r=>{const copy=r.clone();await (await cache).put(key,copy)}).catch(()=>{}));
 e.respondWith((async()=>{
 let timer;
 try{return await Promise.race([network,new Promise((_,reject)=>{timer=setTimeout(reject,3500)})])}
 catch{const saved=await cache.then(c=>c.match(key)).catch(()=>null);return saved||network.catch(()=>Response.error())}
 finally{clearTimeout(timer)}
 })());
});
