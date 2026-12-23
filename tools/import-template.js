// Liest die Level-Vorlage (ASCII-Karten, höchstens 60 Spalten breit) und macht daraus Kachelkarten in voller Breite.
// Mit `shapes` (siehe import-rom.js) kommen Kacheln und Kanten pixelgenau aus dem ROM, die Vorschau der Vorlage wird dann nicht gebraucht.
import { readFileSync } from 'node:fs';
const COLS = 60;

export function importTemplate(file, shapes) {
  const d = JSON.parse(readFileSync(file, 'utf8'));
  return { template: d, maps: d.mapAssets.map(m => convert(m, shapes?.(m.mapId))) };
}

function convert(m, cells) {
  const W = m.widthChars, P = m.asciiPreview, pw = P[0].length;
  // Breite Karten sind auf 60 Spalten verdichtet: Zeichen i steht für Kachel floor(i · W / 60).
  const src = c => { if (pw === W) return c; let i = Math.min(pw - 1, Math.floor(c * pw / W) + 1); while (i > 0 && Math.floor(i * W / pw) > c) i--; return i; };
  const grid = cells ? cells.map(r => r.map(c => c.m === '+' ? '#' : c.m)) : P.map(r => Array.from({ length: W }, (_, c) => r[src(c)] || ' '));
  // Zonen, die ihr Rechteck ganz füllen, sind genauer als die Vorschau.
  const exact = (zones, ch) => { for (const z of zones) if (z.tileCount === z.w * z.h / 64) for (let y = z.y / 8; y < (z.y + z.h) / 8; y++) for (let x = z.x / 8; x < (z.x + z.w) / 8; x++) if (grid[y]?.[x] != null && grid[y][x] !== '!') grid[y][x] = ch; };
  if (!cells) { exact(m.hazardZones, '~'); exact(m.oneWayLeftZones, '<'); exact(m.oneWayRightZones, '>'); exact(m.steelZones, 'S'); }
  const R = grid.length; // 21 Zeilen aus der Vorlage, 22 aus dem ROM
  const hot = /fire|orange$|light_red|dirt/.test(m.theme);
  // Zusammenhängende Gefahren: breite Flächen sind Flüssigkeit, kleine Gruppen Flammen, '!' Fallen.
  // C64-Farben Rot, Gelb, Orange, Braun, Hellrot sprechen für Lava
  const RED = new Set([2, 7, 8, 9, 10]), shape = cells;
  const warm = list => { if (!shape) return hot; let n = 0; for (const [r, c] of list) { const { ink, color } = shape[r][c]; [m.c64Colors.mc1, m.c64Colors.mc2, color].forEach((k, i) => { n += RED.has(k) ? ink[i] : -ink[i]; }); } return n > 0; };
  const seen = new Set(), hazards = [];
  for (let r = 0; r < R; r++) for (let c = 0; c < W; c++) {
    const k = grid[r][c];
    if ((k !== '~' && k !== '!') || seen.has(r * 999 + c)) continue;
    const q = [[r, c]], cells = [];
    seen.add(r * 999 + c);
    while (q.length) { const [a, b] = q.pop(); cells.push([a, b]); for (const [i, j] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) { const s = (a + i) * 999 + b + j; if (grid[a + i]?.[b + j] === k && !seen.has(s)) { seen.add(s); q.push([a + i, b + j]); } } }
    const cs = cells.map(e => e[1]), rs = cells.map(e => e[0]), w = Math.max(...cs) - Math.min(...cs) + 1, bottom = Math.max(...rs);
    const boxed = cells.every(([a, b]) => a < bottom || a === R - 1 || '#:S~'.includes(grid[a + 1]?.[b])) && (w >= 3 || (grid[bottom][Math.min(...cs) - 1] !== ' ' && grid[bottom][Math.max(...cs) + 1] !== ' ')) ;
    const type = k === '!' ? 'trap' : boxed && (w >= 4 || bottom >= 20) ? (warm(cells) ? 'lava' : 'water') : 'fire';
    // in Zeilenstreifen, gleiche Streifen untereinander zusammengefasst
    const open = [];
    for (let a = Math.min(...rs); a <= bottom; a++) {
      const line = cells.filter(e => e[0] === a).map(e => e[1]).sort((x, y) => x - y);
      for (let i = 0; i < line.length;) { let j = i; while (line[j + 1] === line[j] + 1) j++;
        const x = line[i] * 8, wd = (j - i + 1) * 8, o = open.find(o => o.x === x && o.w === wd && o.y + o.h === a * 8);
        if (o) o.h += 8; else { const n = { type, x, y: a * 8, w: wd, h: 8 }; open.push(n); hazards.push(n); }
        i = j + 1; }
    }
  }
  // Unter der Oberfläche liegende Streifen sind tief, nur der oberste zeigt Wellen.
  for (const h of hazards) if (hazards.some(o => o !== h && o.type === h.type && o.y + o.h === h.y && o.x < h.x + h.w && h.x < o.x + o.w)) h.deep = true;
  const gems = m.collectibleSpots.map(g => ({ x: g.x, y: g.y }));
  const base = { id: m.mapId, width: W * 8, height: R * 8, theme: m.theme };
  if (cells) {
    const { solid, ...shape } = pixelShape(cells, grid, W);
    // Der Ausgang steht genau auf dem Boden unter ihm.
    const exits = m.exits.map(e => { let y = e.y - 8; while (y < Math.min(R * 8, e.y + 14) && !solid(e.x, y)) y++; return { x: e.x, y: y < Math.min(R * 8, e.y + 14) ? y : e.y }; });
    return { ...base, exits, hazards, gems, ...shape };
  }
  const rows = grid.map(r => r.map(c => '#:S<>'.includes(c) ? c : ' ').join(''));
  const exits = m.exits.map(e => ({ x: e.x, y: Math.min(160, Math.ceil(e.y / 8) * 8) }));
  return { ...base, exits, hazards, gems, rows };
}

/**
 * Pixelform einer Karte. Haarrisse im Gestein (Zeichnung, keine Löcher) werden geschlossen.
 * Ergebnis: rows mit '#', 'S', '<', '>' für volle Kacheln, sonst ein Zeichen ab U+0100, das auf tiles[] zeigt (Material + 16 Hexziffern).
 */
function pixelShape(cells, grid, W) {
  const w = W * 8, H = grid.length, h = H * 8, mask = new Uint8Array(w * h), mats = '#S<>';
  const hard = (r, c) => r < 0 || c < 0 || r >= H || c >= W || mats.includes(grid[r][c]);
  const mat = grid.map((l, r) => l.map((k, c) => mats.includes(k) ? k : k === '.' && [[0, 1], [0, -1], [1, 0], [-1, 0]].filter(([a, b]) => hard(r + a, c + b)).length > 2 ? '#' : k));
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const r = y >> 3, c = x >> 3; mask[y * w + x] = mats.includes(mat[r][c]) && (grid[r][c] === '.' || cells[r][c].bits[y & 7] >> 7 - (x & 7) & 1) ? 1 : 0; }
  // Schließen: erst um 1 Pixel wachsen, dann um 1 Pixel schrumpfen. Mehr würde begehbare Schwellen zu Wänden machen.
  const pass = (src, dx, dy, any) => { const o = new Uint8Array(w * h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let v = any ? 0 : 1; for (let k = -1; k <= 1; k++) { const i = x + k * dx, j = y + k * dy; if (i < 0 || j < 0 || i >= w || j >= h) continue; const s = src[j * w + i]; if (any ? s : !s) { v = any ? 1 : 0; break; } } o[y * w + x] = v; } return o; };
  const full = pass(pass(pass(pass(mask, 1, 0, true), 0, 1, true), 1, 0, false), 0, 1, false);
  // Kleine Lufttaschen in dichtem Gestein sind gemalte Schatten. Gitterwerk (viel Luft ringsum) bleibt offen.
  const seen = new Uint8Array(w * h);
  for (let s0 = 0; s0 < w * h; s0++) if (!full[s0] && !seen[s0]) {
    const q = [s0]; seen[s0] = 1;
    for (let i = 0; i < q.length; i++) { const p = q[i], x = p % w; for (const n of [x ? p - 1 : -1, x < w - 1 ? p + 1 : -1, p - w, p + w]) if (n >= 0 && n < w * h && !full[n] && !seen[n]) { seen[n] = 1; q.push(n); } }
    if (q.length > 320 || q.some(p => '~!E*'.includes(mat[(p / w | 0) >> 3][p % w >> 3]))) continue;
    const own = new Set(q), ring = new Set();
    for (const p of q) for (let dy = -5; dy <= 5; dy++) for (let dx = -5; dx <= 5; dx++) { const x = p % w + dx, y = (p / w | 0) + dy; if (x >= 0 && x < w && y >= 0 && y < h && !own.has(y * w + x)) ring.add(y * w + x); }
    if ([...ring].filter(p => full[p]).length > ring.size * .8) for (const p of q) full[p] = 1;
  }
  const tiles = [], at = new Map();
  const rows = mat.map((l, r) => l.map((k, c) => {
    const m = mats.includes(k) ? k : '#';
    let hex = '';
    for (let j = 0; j < 8; j++) { let b = 0; for (let i = 0; i < 8; i++) { const q = (r * 8 + j) * w + c * 8 + i; b = b << 1 | (mask[q] | ('~!E'.includes(k) ? 0 : full[q])); } hex += b.toString(16).padStart(2, '0'); }
    if (/^0+$/.test(hex)) return ' ';
    if (/^f+$/.test(hex)) return m;
    const key = m + hex;
    if (!at.has(key)) { at.set(key, tiles.length); tiles.push(key); }
    return String.fromCharCode(0x100 + at.get(key));
  }).join(''));
  return { solid: (x, y) => { const k = rows[y >> 3][x >> 3], t = tiles[k.charCodeAt(0) - 0x100]; return t ? parseInt(t.substr(1 + (y & 7) * 2, 2), 16) >> 7 - (x & 7) & 1 : k !== ' '; }, tiles, rows };
}
