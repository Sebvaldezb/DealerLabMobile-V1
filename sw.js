importScripts('./release.js');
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
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET'||!r.url.startsWith(self.registration.scope))return;
 e.respondWith((async()=>{const c=await caches.open(CACHE);const url=new URL(r.url);
 const path=url.pathname.slice(new URL(self.registration.scope).pathname.length)||'index.html';
 if(r.mode==='navigate'&&FILES.includes('./'+path)){const hit=await c.match('./'+path);if(hit)return hit}
 const hit=await c.match(r,{ignoreSearch:true});return hit||fetch(r);
 })());
});
