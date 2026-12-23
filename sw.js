// Erzeugt von tools/pwa.js, nicht von Hand ändern. Hält das ganze Spiel offline bereit.
const CACHE = 'quizzlings-3296b0494128', FONTS = 'quizzlings-fonts';
const FILES = ["./","index.html","style.css","main.js","manifest.webmanifest","engine/audio.js","engine/camera.js","engine/input.js","engine/mobile.js","engine/renderer.js","engine/simulation.js","engine/skins.js","engine/sprites.js","engine/storage.js","engine/terrain.js","engine/themes.js","engine/title.js","data/levels.json","data/music.json","data/sprites/assistentin.png","data/sprites/azubi.png","data/sprites/index.json","data/sprites/pubquizmaster.png","data/sprites/rocky.png","data/sprites/woody.png","icons/apple-180.png","icons/icon-192.png","icons/icon-512.png","icons/maskable-512.png"];
const CSS = 'https://fonts.googleapis.com/css2?family=Figtree:wght@400;600&family=Jersey+10&display=swap';
async function fonts() { // Schriften sind Beiwerk: klappt es nicht, springt eine Systemschrift ein
  const c = await caches.open(FONTS), r = await fetch(CSS, { mode: 'cors' }); if (!r.ok) return;
  await c.put(CSS, r.clone());
  const latin = [...(await r.text()).matchAll(/\/\* latin \*\/[^}]*url\(([^)]+)\)/g)].map(m => m[1]);
  await Promise.all([...new Set(latin)].map(u => fetch(u, { mode: 'cors' }).then(f => f.ok && c.put(u, f))));
}
addEventListener('install', e => { skipWaiting(); e.waitUntil(Promise.all([caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))), fonts().catch(() => {})])); });
addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('quizzlings-') && n !== CACHE && n !== FONTS).map(n => caches.delete(n)))).then(() => clients.claim())));
addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET') return;
  if (/^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname)) e.respondWith(caches.open(FONTS).then(async c => await c.match(e.request.url) || fetch(e.request).then(r => { if (r.ok) c.put(e.request.url, r.clone()); return r; })));
  else if (u.origin === location.origin) e.respondWith(caches.open(CACHE).then(async c => await c.match(e.request, { ignoreSearch: true }) || fetch(e.request)));
});
