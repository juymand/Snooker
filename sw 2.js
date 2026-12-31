// Offline support. Online copy first, so a new upload shows up at once; saved copy when there is no network.
const CACHE='snooker-v1';
const FILES=['manifest.webmanifest','icon-180.png','icon-192.png','icon-512.png','icon-maskable-512.png'];

self.addEventListener('install',e=>{
  e.waitUntil(caches.open(CACHE).then(async c=>{
    await c.add(new Request('./',{cache:'reload'}));
    await Promise.all(FILES.map(f=>c.add(f).catch(()=>{})));
  }).then(()=>self.skipWaiting()));
});

self.addEventListener('activate',e=>{
  e.waitUntil(caches.keys()
    .then(k=>Promise.all(k.filter(n=>n.startsWith('snooker-')&&n!==CACHE).map(n=>caches.delete(n))))
    .then(()=>self.clients.claim()));
});

self.addEventListener('fetch',e=>{
  const url=new URL(e.request.url);
  if(e.request.method!=='GET'||url.origin!==location.origin||!url.href.startsWith(self.registration.scope))return;
  const key=e.request.mode==='navigate'?'./':e.request;
  const net=fetch(e.request.url,{cache:'no-cache'}).then(async r=>{
    if(!r.ok)throw r;
    const c=await caches.open(CACHE);await c.put(key,r.clone());
    return r;
  });
  e.waitUntil(net.catch(()=>{}));
  e.respondWith((async()=>{
    const saved=await caches.match(key,{cacheName:CACHE,ignoreSearch:true});
    if(!saved)return net.catch(r=>r instanceof Response?r:Response.error());
    const slow=new Promise(done=>setTimeout(done,3000,saved));
    return Promise.race([net.catch(()=>saved),slow]);
  })());
});
