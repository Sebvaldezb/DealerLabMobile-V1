const CACHE='dealerlab-blackjack-mobile-v1';
const FILES=['./','./index.html','./manifest.webmanifest','./icon-180.png','./icon-192.png','./icon-512.png'];
self.addEventListener('install',event=>event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(FILES)).then(()=>self.skipWaiting())));
self.addEventListener('activate',event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('dealerlab-blackjack-mobile-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',event=>{const req=event.request;if(req.method!=='GET'||!req.url.startsWith(self.registration.scope))return;if(req.mode==='navigate'){event.respondWith(caches.open(CACHE).then(c=>c.match('./index.html')).then(r=>r||fetch(req)));return;}event.respondWith(caches.open(CACHE).then(c=>c.match(req)).then(r=>r||fetch(req)));});
