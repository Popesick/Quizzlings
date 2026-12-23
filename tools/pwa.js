// Baut die App-Symbole (icons/) aus der Spielfigur und sw.js mit der Liste aller Dateien. Nach jeder Änderung am Spiel neu ausführen, sonst bekommen installierte Apps sie nicht.
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { write } from './png.js';
import { original } from '../engine/sprites.js';
const root = new URL('..', import.meta.url), at = f => new URL(f, root);
mkdirSync(at('icons'), { recursive: true });
function symbol(file, n, part) { // part = Anteil der Figurenhöhe am Bild
  const parts = [], px = new Uint8ClampedArray(n * n * 4), rgb = c => { const h = c.slice(1), v = h.length < 6 ? [...h].map(x => x + x).join('') : h; return [0, 2, 4].map(i => parseInt(v.slice(i, i + 2), 16)); };
  original(0, 0, (x, y, w, h, c) => parts.push([x, y, w, h, c]));
  const x0 = Math.min(...parts.map(p => p[0])), x1 = Math.max(...parts.map(p => p[0] + p[2])), y0 = Math.min(...parts.map(p => p[1])), y1 = Math.max(...parts.map(p => p[1] + p[3]));
  const z = Math.floor(n * part / (y1 - y0)), ox = Math.round((n - (x1 - x0) * z) / 2) - x0 * z, oy = Math.round((n + (y1 - y0) * z) / 2) - y1 * z;
  const fill = (x, y, w, h, c) => { const v = rgb(c); for (let j = Math.max(0, y); j < Math.min(n, y + h); j++) for (let i = Math.max(0, x); i < Math.min(n, x + w); i++) px.set([...v, 255], (j * n + i) * 4); };
  const floor = oy + y1 * z;
  fill(0, 0, n, n, '#14555d'); fill(0, floor, n, z, '#8fe36a'); fill(0, floor + z, n, n, '#6b4427');
  for (const [x, y, w, h, c] of parts) fill(ox + x * z, oy + y * z, w * z, h * z, c);
  write(at(file), n, n, px);
}
symbol('icons/icon-192.png', 192, .66); symbol('icons/icon-512.png', 512, .66); symbol('icons/maskable-512.png', 512, .5); symbol('icons/apple-180.png', 180, .62);

const list = d => readdirSync(at(d)).filter(f => !f.startsWith('.')).map(f => d + f);
const files = ['index.html', 'style.css', 'main.js', 'manifest.webmanifest', ...list('engine/'), 'data/levels.json', 'data/music.json', ...list('data/sprites/'), ...list('icons/')];
const hash = createHash('sha256'); for (const f of files) hash.update(f).update(readFileSync(at(f)));
const version = hash.digest('hex').slice(0, 12);
writeFileSync(at('sw.js'), `// Erzeugt von tools/pwa.js, nicht von Hand ändern. Hält das ganze Spiel offline bereit.
const CACHE = 'quizzlings-${version}', FONTS = 'quizzlings-fonts';
const FILES = ${JSON.stringify(['./', ...files])};
const CSS = '${readFileSync(at('index.html'), 'utf8').match(/https:\/\/fonts\.googleapis\.com[^"]+/)[0].replaceAll('&amp;', '&')}';
async function fonts() { // Schriften sind Beiwerk: klappt es nicht, springt eine Systemschrift ein
  const c = await caches.open(FONTS), r = await fetch(CSS, { mode: 'cors' }); if (!r.ok) return;
  await c.put(CSS, r.clone());
  const latin = [...(await r.text()).matchAll(/\\/\\* latin \\*\\/[^}]*url\\(([^)]+)\\)/g)].map(m => m[1]);
  await Promise.all([...new Set(latin)].map(u => fetch(u, { mode: 'cors' }).then(f => f.ok && c.put(u, f))));
}
addEventListener('install', e => { skipWaiting(); e.waitUntil(Promise.all([caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))), fonts().catch(() => {})])); });
addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('quizzlings-') && n !== CACHE && n !== FONTS).map(n => caches.delete(n)))).then(() => clients.claim())));
addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET') return;
  if (/^fonts\\.(googleapis|gstatic)\\.com$/.test(u.hostname)) e.respondWith(caches.open(FONTS).then(async c => await c.match(e.request.url) || fetch(e.request).then(r => { if (r.ok) c.put(e.request.url, r.clone()); return r; })));
  else if (u.origin === location.origin) e.respondWith(caches.open(CACHE).then(async c => await c.match(e.request, { ignoreSearch: true }) || fetch(e.request)));
});
`);
console.log('sw.js', version, files.length, 'Dateien,', Math.round(files.reduce((a, f) => a + readFileSync(at(f)).length, 0) / 1024), 'KB');
