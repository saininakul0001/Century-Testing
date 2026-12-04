const PREFIX='century:'+self.registration.scope+':';
const CACHE=PREFIX+'3.0.0-test5-design';
const ASSETS=["./", "index.html", "scorekeeper.html", "privacy.html", "manifest.webmanifest", "style.css", "chat.js", "voice.js", "ui.js", "reconnect.js", "cards.js", "network.js", "multiplayer.js", "sync.js", "stats.js", "invite.js", "common.js", "qr.js", "engine.js", "settings.js", "lobby.js", "ai.js", "pwa.js", "icons/icon-512.png", "icons/apple-touch-icon.png", "icons/icon-512-maskable.png", "icons/icon-192.png", "icons/icon-192-maskable.png"];
const urls=new Set(ASSETS.map(x=>new URL(x,self.registration.scope).href));
self.addEventListener('install',e=>e.waitUntil((async()=>{const c=await caches.open(CACHE);await c.addAll([...urls].map(u=>new Request(u,{cache:'reload'})));})()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{for(const k of await caches.keys())if(k.startsWith(PREFIX)&&k!==CACHE)await caches.delete(k);await self.clients.claim()})()));
self.addEventListener('fetch',e=>{if(e.request.method!=='GET')return;const u=new URL(e.request.url);u.search='';u.hash='';if(!urls.has(u.href))return;e.respondWith((async()=>{const c=await caches.open(CACHE);return await c.match(u.href)||fetch(e.request)})())});
