// Eigene Figuren: liest ein Spritesheet (8 × 8 Zellen, Aufbau wie SHEET), stellt frei und richtet alles an den Originalfiguren aus.
import { SHEET, original } from './sprites.js';
const box = (b, x, y, w = 1, h = 1) => { b.x0 = Math.min(b.x0, x); b.y0 = Math.min(b.y0, y); b.x1 = Math.max(b.x1, x + w); b.y1 = Math.max(b.y1, y + h); return b; };
const none = () => ({ x0: 1e9, y0: 1e9, x1: -1e9, y1: -1e9 });

/** Hintergrund durchsichtig machen: echte Transparenz, kräftige Schlüsselfarbe (Magenta) oder heller/karierter Grund vom Rand her. */
export function clear(d, w, h) {
  const n = w * h, near = (i, c, t) => (d[i] - c[0]) ** 2 + (d[i + 1] - c[1]) ** 2 + (d[i + 2] - c[2]) ** 2 < t * t;
  let open = 0; for (let i = 3; i < n * 4; i += 4) if (d[i] < 40) open++;
  if (open > n * .2) { for (let i = 3; i < n * 4; i += 4) if (d[i] < 40) d[i] = 0; return; }
  const edge = []; for (let x = 0; x < w; x++) edge.push(x, (h - 1) * w + x); for (let y = 0; y < h; y++) edge.push(y * w, y * w + w - 1);
  const tally = new Map();
  for (const e of edge) { const i = e * 4, k = (d[i] >> 4) << 8 | (d[i + 1] >> 4) << 4 | d[i + 2] >> 4, t = tally.get(k) || [0, 0, 0, 0]; t[0] += d[i]; t[1] += d[i + 1]; t[2] += d[i + 2]; t[3]++; tally.set(k, t); }
  const seeds = [...tally.values()].filter(t => t[3] > edge.length * .04).sort((a, b) => b[3] - a[3]).slice(0, 5).map(t => [t[0] / t[3], t[1] / t[3], t[2] / t[3]]);
  const key = seeds[0]; if (!key) return;
  if (Math.max(...key) - Math.min(...key) > 120) {
    for (let i = 0; i < n * 4; i += 4) {
      const dist = Math.hypot(d[i] - key[0], d[i + 1] - key[1], d[i + 2] - key[2]), a = Math.max(0, Math.min(1, (dist - 70) / 90));
      if (a < 1) { for (let k = 0; k < 3; k++) d[i + k] = a ? Math.max(0, Math.min(255, (d[i + k] - (1 - a) * key[k]) / a)) : 0; d[i + 3] = a < .15 ? 0 : a * 255; }
    }
    return;
  }
  const seen = new Uint8Array(n), stack = edge;
  while (stack.length) {
    const p = stack.pop(); if (seen[p]) continue; seen[p] = 1;
    if (!seeds.some(c => near(p * 4, c, 34))) continue;
    d[p * 4 + 3] = 0; const x = p % w;
    if (x) stack.push(p - 1); if (x < w - 1) stack.push(p + 1); if (p >= w) stack.push(p - w); if (p < n - w) stack.push(p + w);
  }
}

/** Zusammenhängende Teile suchen und der Zelle zuordnen, in der ihre Mitte liegt. So stören verrutschte Figuren nicht. */
export function split(d, w, h) {
  const cw = w / 8, ch = h / 8, seen = new Uint8Array(w * h), cells = Array.from({ length: 64 }, () => []), tiny = Math.max(3, cw * ch / 3000);
  for (let s = 0; s < w * h; s++) {
    if (seen[s] || !d[s * 4 + 3]) continue;
    const px = [s], b = none(); let sx = 0, sy = 0; seen[s] = 1;
    for (let k = 0; k < px.length; k++) {
      const p = px[k], x = p % w, y = p / w | 0; box(b, x, y); sx += x; sy += y;
      for (let j = Math.max(0, y - 1); j <= Math.min(h - 1, y + 1); j++) for (let i = Math.max(0, x - 1); i <= Math.min(w - 1, x + 1); i++) { const q = j * w + i; if (!seen[q] && d[q * 4 + 3]) { seen[q] = 1; px.push(q); } }
    }
    if (px.length < tiny) continue;
    const bw = b.x1 - b.x0, bh = b.y1 - b.y0;
    if ((bw > cw * 2.5 || bh > ch * 2.5) && px.length < bw * bh * .1) continue; // Rasterlinien
    if (bw > cw * 1.5 || bh > ch * 1.5) for (const p of px) cells[Math.min(7, (p / w | 0) / ch | 0) * 8 + Math.min(7, (p % w) / cw | 0)].push(p);
    else { const at = Math.min(7, sy / px.length / ch | 0) * 8 + Math.min(7, sx / px.length / cw | 0); for (const p of px) cells[at].push(p); }
  }
  return cells;
}

const median = a => a.sort((x, y) => x - y)[a.length >> 1];
/** Bild → { frames: {Pose: [4 × {px, b, x, y, w, h}]}, missing: [Namen] }; Maße in Spielpixeln, Nullpunkt an den Füßen. */
/** exact: mitgelieferte Sets aus tools/figures.js, dort steht jede Figur mit den Füßen auf (128, 226) ihrer 256er-Zelle. */
export function parse(d, w, h, exact = false) {
  clear(d, w, h);
  const cells = split(d, w, h), frames = {}, missing = [];
  const src = (i, f) => { const px = cells[(i >> 1) * 8 + (i & 1) * 4 + f]; if (!px.length) return null; const b = none(); for (const p of px) box(b, p % w, p / w | 0); return { px, b }; };
  const ref = (i, f) => { const b = none(), r = []; original(i, f, (x, y, a, c) => { box(b, x, y, a, c); r.push([x, y, a, c]); }); const feet = none(), cut = b.y1 - (b.y1 - b.y0) * .15; for (const [x, y, a, c] of r) if (y + c > cut) box(feet, x, y, a, c); return { b, feet }; };
  const all = SHEET.map((s, i) => [0, 1, 2, 3].map(f => src(i, f)));
  const scale = (poses, side) => { const q = []; SHEET.forEach((s, i) => { if (poses.includes(s.pose)) all[i].forEach((c, f) => { if (c) { const r = ref(i, f).b; q.push((r[side + '1'] - r[side + '0']) / (c.b[side + '1'] - c.b[side + '0'])); } }); }); return q.length ? median(q) : 0; };
  const body = scale(['WALKER', 'BLOCKER', 'SHRUG', 'FALLER'], 'y'), door = scale(['DOOR'], 'y') || body, hatch = scale(['HATCH'], 'x') || body;
  SHEET.forEach(({ pose, label }, i) => {
    if (all[i].every(c => !c)) { missing.push(label); return; }
    if (all[i].some(c => !c)) missing.push(label + ' (Einzelbild)');
    const k = pose === 'DOOR' ? door : pose === 'HATCH' ? hatch : body || door;
    frames[pose] = all[i].map((c, f) => {
      let g = f; while (!all[i][g]) g = (g + 3) % 4;
      const { px, b } = c || all[i][g], r = ref(i, g), low = none(), cut = b.y1 - (b.y1 - b.y0) * .15, top = pose === 'HATCH';
      const stand = !['FLOATER', 'CLIMBER', 'SPLATTER', 'DROWNING', 'DOOR', 'HATCH', 'DIGGER', 'MINER'].includes(pose);
      if (stand) for (const p of px) if ((p / w | 0) >= cut) box(low, p % w, p / w | 0);
      const mid = q => (q.x0 + q.x1) / 2, cx = stand ? mid(low) : mid(b), rx = stand ? mid(r.feet) : mid(r.b);
      const cell = w / 8, own = exact && !['DOOR', 'CLIMBER'].includes(pose) && !top, fx = ((i & 1) * 4 + g + .5) * cell, fy = ((i >> 1) + 226 / 256) * cell;
      const x = own ? (b.x0 - fx) * k : rx - (cx - b.x0) * k, y = top ? r.b.y0 : own && !['EXITING', 'SPLATTER', 'DROWNING'].includes(pose) ? (b.y0 - fy) * k : r.b.y1 - (b.y1 - b.y0) * k;
      return { px, b, res: 1 / k, x, y, w: (b.x1 - b.x0) * k, h: (b.y1 - b.y0) * k };
    });
  });
  return { frames, missing };
}

/** Bildadresse laden und spielfertig machen. */
export async function loadSkin(src, exact = false) {
  const img = new Image(); img.src = src; await img.decode();
  const z = Math.min(1, 2048 / Math.max(img.naturalWidth, img.naturalHeight)), w = Math.round(img.naturalWidth * z), h = Math.round(img.naturalHeight * z);
  if (w < 128 || h < 64) throw Error('Das Bild ist zu klein für 8 mal 8 Felder.');
  const canvas = (a, b) => { const c = document.createElement('canvas'); c.width = a; c.height = b; return c; };
  const g = canvas(w, h).getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0, w, h);
  const d = g.getImageData(0, 0, w, h).data, { frames, missing } = parse(d, w, h, exact), skin = {};
  if (!frames.WALKER || missing.length > 8) throw Error('Darin erkenne ich keine 8 mal 8 Felder mit Figuren.');
  for (const [pose, list] of Object.entries(frames)) skin[pose] = list.map(({ px, b, ...f }) => {
    const right = canvas(b.x1 - b.x0, b.y1 - b.y0), left = canvas(right.width, right.height), q = right.getContext('2d'), o = q.createImageData(right.width, right.height);
    for (const p of px) { const i = p * 4, j = (((p / w | 0) - b.y0) * right.width + p % w - b.x0) * 4; o.data[j] = d[i]; o.data[j + 1] = d[i + 1]; o.data[j + 2] = d[i + 2]; o.data[j + 3] = d[i + 3]; }
    q.putImageData(o, 0, 0);
    const m = left.getContext('2d'); m.translate(left.width, 0); m.scale(-1, 1); m.drawImage(right, 0, 0);
    return { ...f, right, left };
  });
  return { skin, missing };
}

// Ein selbst geladenes Blatt bleibt im Browser gespeichert (IndexedDB); geht das nicht, gilt es bis zum Schließen der Seite.
let session = null;
const db = (mode, f) => new Promise((ok, no) => { const r = indexedDB.open('quizzlings', 1); r.onupgradeneeded = () => r.result.createObjectStore('skins'); r.onerror = () => no(r.error); r.onsuccess = () => { const t = r.result.transaction('skins', mode), q = f(t.objectStore('skins')); t.oncomplete = () => { r.result.close(); ok(q.result); }; t.onerror = t.onabort = () => { r.result.close(); no(t.error); }; }; });
export async function saveOwn(src) { session = src; try { await db('readwrite', s => src ? s.put(src, 'own') : s.delete('own')); } catch {} }
export async function readOwn() { try { return await db('readonly', s => s.get('own')) || session; } catch { return session; } }
