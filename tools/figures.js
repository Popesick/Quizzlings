// node tools/figures.js [Name] [Kontrollbild.png]: macht aus einem unbewegten Bogen mit 4 × 4 Posen (spritesheet/<Name>-vorlage.png) ein animiertes Spritesheet (data/sprites/<Name>.png).
import { read, write } from './png.js';
import { SHEET } from '../engine/sprites.js';
/** Je Figur: Fußpunkte der Posen in der Vorlage, Farben und die Stellen, an denen Arme, Kopf und Werkzeug getrennt werden (relativ zum Fußpunkt). */
const SETS = {
  pubquizmaster: { feet: [[228, 206], [673, 206], [1104, 206], [1547, 206], [222, 426], [661, 426], [1101, 426], [1538, 426], [222, 650], [668, 648], [1103, 648], [1545, 640], [1112, 866], [1553, 826]],
    tall: 108, sleeve: [44, 44, 52], cloth: [58, 58, 66], skin: [246, 184, 148], hand: 26, wide: 26, pole: 21, mark: 107, rays: 114, mouth: [-3, -62], pick: [20, 47, 20, 33, [-55, -30, 0, 18]], doors: [[250, 130, 112], [196, 60, 44]], flap: 41 },
  assistentin: { feet: [[229, 199], [673, 199], [1105, 199], [1546, 201], [225, 428], [661, 428], [1104, 428], [1541, 429], [222, 651], [668, 651], [1106, 651], [1548, 651], [1111, 867], [1554, 826]],
    tall: 117, sleeve: [150, 26, 32], cloth: [184, 32, 38], skin: [252, 206, 172], hand: 36, wide: 30, pole: 24, mark: 116, rays: 120, mouth: [2, -67], pick: [14, 54, 8, 28, [-38, -20, 0, 12]], doors: [[214, 82, 84], [178, 48, 54]], flap: 32, lights: true },
  // Aus der neuen Vorlage mit 16 Posen auf Magenta; die Bewegungen stehen weiter unten in azubi()
  azubi: { magenta: true, feet: [[192, 237], [576, 237], [960, 238], [1344, 237], [192, 491], [576, 491], [960, 491], [1344, 491], [192, 747], [576, 747], [960, 747], [1344, 747], [960, 1004], [1344, 941], [192, 997], [576, 1004]],
    tall: 126, sleeve: [40, 40, 44], cloth: [50, 50, 54], skin: [255, 208, 150], hand: 30, wide: 23, pole: 22, mark: 140, rays: 140, mouth: [12, -64], pick: [15, 60, 4, 36, [-40, -20, 0, 12]], doors: [[255, 138, 112], [222, 68, 52]], flap: 48, gate: [48, 25, 23, 16, 73, 64] },
  // Meerschweinchen: Bewegungen in pig(), m = Schnittstellen je Pose [x0, x1, y0, y1] relativ zum Fußpunkt
  woody: { magenta: true, feet: [[192, 242], [570, 242], [945, 246], [1336, 247], [192, 482], [562, 482], [945, 483], [1332, 483], [186, 741], [570, 742], [945, 742], [1331, 742], [959, 1004], [1343, 941], [180, 995], [570, 1004]],
    tall: 110, sleeve: [96, 36, 22], cloth: [96, 36, 22], skin: [255, 226, 170], hand: 36, wide: 44, pole: 38, mark: 118, rays: 140, mouth: [20, -50], pick: [32, 44, 30, 22, [-25, -12, 0, 14]], doors: [[222, 178, 130], [186, 94, 54]], flap: 44, gate: [44, 26, 25, 13, 65, 66],
    m: { dark: [92, 34, 24], feet: [[-52, -24, 0], [-2, 19, 0], [22, 46, 1]], paw: [31, 60, -56, -33], arm: [28, -50], hind: [-40, -4, 30], fall: [-36, 44, -71, -40], block: [-48, 53, -66, -33], shrug: [-42, 50, -72, -38], cheer: [-44, 50, -86, -50], plank: 46,
      tool: [[29, 128, -45, -13], [56, 128, -60, 0]], shaft: [26, -45, 20, [92, 34, 24]], axe: [[50, 128, -110, 0], [32, 128, -44, -8]], spade: [20, 80, -38, 12], beam: [127, 117], body: [-58, 58], rim: 50 } },
  rocky: { magenta: true, feet: [[185, 244], [559, 239], [938, 248], [1338, 256], [182, 485], [553, 487], [937, 488], [1323, 488], [177, 746], [565, 745], [935, 746], [1323, 746], [959, 1002], [1346, 941], [177, 997], [559, 1002]],
    tall: 110, sleeve: [30, 22, 26], cloth: [30, 22, 26], skin: [255, 246, 220], hand: 36, wide: 44, pole: 43, mark: 118, rays: 140, mouth: [20, -50], pick: [36, 44, 38, 26, [-22, -10, 0, 10]], doors: [[240, 160, 142], [152, 74, 46]], flap: 46, gate: [46, 22, 22, 12, 70, 66],
    m: { dark: [30, 20, 26], feet: [[-54, -24, 0], [-4, 32, 1]], paw: [36, 60, -52, -22], arm: [33, -44], hind: [-52, -9, 30], fall: [-37, 59, -80, -36], block: [-42, 58, -79, -32], shrug: [-44, 56, -74, -35], cheer: [-38, 57, -90, -46], plank: 62,
      tool: [[48, 70, -39, -20], [69, 128, -60, -12]], shaft: [44, -36, 9, [112, 60, 24]], axe: [[66, 128, -110, 0], [56, 128, -46, -20], [36, 128, -37, -20]], spade: [26, 80, -28, 14], beam: [130, 130], body: [-58, 70], foam: true, down: true, rim: 45 } },
};
const name = process.argv[2] || 'pubquizmaster', P = SETS[name];
if (!P) { console.error('Bekannt sind:', Object.keys(SETS).join(', ')); process.exit(1); }
const src = read(new URL(`../spritesheet/${name}-vorlage.png`, import.meta.url)), C = 256, FX = 128, FY = 226, U = 5; // Zelle, Fußpunkt, ein grober Bildpixel
const pic = () => new Uint8ClampedArray(C * C * 4);
const get = (a, x, y) => { x = Math.round(x); y = Math.round(y); return x < 0 || y < 0 || x >= C || y >= C ? [0, 0, 0, 0] : a.subarray((y * C + x) * 4, (y * C + x) * 4 + 4); };
const set = (a, x, y, c) => { if (x >= 0 && y >= 0 && x < C && y < C) a.set(c.length === 3 ? [...c, 255] : c, (y * C + x) * 4); };
/** Neues Bild: für jeden Zielpunkt liefert f die Quellposition [x, y] oder null. */
const map = (a, f) => { const o = pic(); for (let y = 0; y < C; y++) for (let x = 0; x < C; x++) { const p = f(x, y); if (p) { const c = get(a, p[0], p[1]); if (c[3]) set(o, x, y, c); } } return o; };
const over = (...l) => { const o = pic(); for (const a of l) for (let i = 0; i < a.length; i += 4) if (a[i + 3]) o.set(a.subarray(i, i + 4), i); return o; };
const move = (a, dx, dy) => map(a, (x, y) => [x - dx, y - dy]);
const cut = (a, test) => map(a, (x, y) => test(x, y) ? [x, y] : null);
const rect = (a, x, y, w, h, c) => { const o = a.slice(); for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) set(o, i, j, c); return o; };
const turn = (a, cx, cy, deg) => { const s = Math.sin(-deg * Math.PI / 180), c = Math.cos(deg * Math.PI / 180); return map(a, (x, y) => [cx + (x - cx) * c - (y - cy) * s, cy + (x - cx) * s + (y - cy) * c]); };
const CLOTH = P.cloth, SKIN = P.skin, SLEEVE = P.sleeve;

/** Eine Figur freistellen. (x, y) = Fußpunkt in der Vorlage. Schwarz innerhalb der Figur (Brille, Falten) bleibt, Schwarz außen verschwindet. */
function take([fx, fy]) {
  const cw = src.w / 4, ch = src.h / 4, x0 = Math.floor(fx / cw) * cw, y0 = Math.floor((fy - 40) / ch) * ch, x1 = x0 + cw, y1 = Math.min(src.h, y0 + ch); // Feld der Vorlage
  const n = C * C, on = new Uint8Array(n), a = pic(), R = 3;
  for (let y = 0; y < C; y++) for (let x = 0; x < C; x++) { const sx = x + fx - FX, sy = y + fy - FY; if (sx < x0 || sy < y0 || sx >= x1 || sy >= y1) continue; const i = (sy * src.w + sx) * 4, c = src.d.subarray(i, i + 3); a.set([...c, 255], (y * C + x) * 4); if (P.magenta ? Math.min(c[0], c[2]) - c[1] < 60 : Math.max(...c) >= 26) on[y * C + x] = 1; }
  if (P.magenta) return key(a, on);
  const grow = (m, v) => { const o = new Uint8Array(n).fill(1 - v); for (let y = R; y < C - R; y++) for (let x = R; x < C - R; x++) { let hit = 0; for (let j = -R; j <= R && !hit; j++) for (let i = -R; i <= R; i++) if (Math.abs(i) + Math.abs(j) <= R + 1 && m[(y + j) * C + x + i] === v) { hit = 1; break; } o[y * C + x] = hit ? v : 1 - v; } return o; };
  const wide = grow(on, 1), out = new Uint8Array(n), st = [0];
  while (st.length) { const p = st.pop(); if (out[p] || wide[p]) continue; out[p] = 1; const x = p % C; if (x) st.push(p - 1); if (x < C - 1) st.push(p + 1); if (p >= C) st.push(p - C); if (p < n - C) st.push(p + C); }
  const body = grow(out.map(v => 1 - v), 0);
  for (let p = 0; p < n; p++) {
    if (!on[p] && (!body[p] || p % C < 9 || p % C > C - 10)) { a[p * 4 + 3] = 0; continue; }
    const c = a.subarray(p * 4, p * 4 + 3), hi = Math.max(...c), lo = Math.min(...c);
    if (hi < 75 && hi >= 26 && hi - lo < 22) for (let k = 0; k < 3; k++) c[k] = c[k] * 1.25 + (k === 2 ? 20 : 12); // schwarze Kleidung etwas anheben, sonst verschwindet sie vor dunklem Grund
  }
  return a;
}
/** Magenta als Grund: alles andere bleibt. Randpunkte mit Magentastich bekommen die Farbe des nächsten sauberen Nachbarn. */
function key(a, on) {
  const pure = p => { const c = a.subarray(p * 4, p * 4 + 3); return on[p] && Math.min(c[0], c[2]) - c[1] < 14; }, o = a.slice();
  for (let y = 0; y < C; y++) for (let x = 0; x < C; x++) {
    const p = y * C + x; if (!on[p]) { o[p * 4 + 3] = 0; continue; }
    let edge = 0, best = 99, from = p;
    for (let j = -3; j <= 3; j++) for (let i = -3; i <= 3; i++) { const u = x + i, v = y + j; if (u < 0 || v < 0 || u >= C || v >= C) continue; const q = v * C + u, d = i * i + j * j; if (!on[q] && d < 9) edge = 1; if (pure(q) && d < best) { best = d; from = q; } }
    if (edge && !pure(p)) o.set(a.subarray(from * 4, from * 4 + 3), p * 4);
    const c = o.subarray(p * 4, p * 4 + 3); if (Math.max(...c) < 75 && Math.max(...c) >= 26 && Math.max(...c) - Math.min(...c) < 22) for (let k = 0; k < 3; k++) c[k] = c[k] * 1.25 + (k === 2 ? 18 : 12);
  }
  return o;
}
const box = a => { let b = [C, C, 0, 0]; for (let y = 0; y < C; y++) for (let x = 0; x < C; x++) if (a[(y * C + x) * 4 + 3]) b = [Math.min(b[0], x), Math.min(b[1], y), Math.max(b[2], x), Math.max(b[3], y)]; return b; };

const [stand, fall, float, run, block, build, bash, mine, dig, shrug, ohno, jump, door, hatch, flat, wet] = P.feet.map(take);

if (name === 'assistentin') for (let y = FY - 26; y <= FY; y++) for (let x = FX - 20; x < FX; x++) { const c = get(build, x, y); if (c[3] && c[0] - c[1] > 35) { const v = (c[0] + c[1] + c[2]) / 3; c.set([v * 1.08, v * 1.04, v * .96]); } } // rosa Fleck auf der Hose
const LEG = FY - 20, legs = (a, y = LEG) => cut(a, (x, j) => j >= y), top = (a, y = LEG) => cut(a, (x, j) => j < y), flip = a => map(a, (x, y) => [2 * FX - x, y]);
const lift = (a, d) => over(a, move(top(a), 0, d)); // Oberkörper federt, Füße bleiben
const side = (a, l, r, dl, dr, y0 = 0, y1 = C) => over(cut(a, (x, y) => x >= l && x <= r || y < y0 || y > y1), move(cut(a, (x, y) => x < l && y >= y0 && y <= y1), 0, dl), move(cut(a, (x, y) => x > r && y >= y0 && y <= y1), 0, dr)); // Arme links und rechts heben oder senken
const run2 = over(top(run, FY - 32), flip(legs(run, FY - 32)));
const arm = (a, hand) => over(rect(rect(pic(), FX + 12, FY - Math.min(hand, 48), 24, 9, SLEEVE), FX + 29, FY - hand, 8, Math.max(9, hand - 39), SLEEVE), a, rect(pic(), FX + 28, FY - hand - 10, 11, 13, SKIN)); // greift an der Wand nach oben
const squash = (a, sx, sy) => map(a, (x, y) => [FX + (x - FX) / sx, FY - (FY - y) / sy]);
const sway = s => map(float, (x, y) => { const h = Math.max(0, (FY - 58 - y) / 120); return x > FX + P.pole || y < FY - (P.magenta ? 130 : 119) ? [x - s * h, y] : [x, y]; });
const FRONT = FX + 21, MUG = (x, y) => x > FX + 37 || x >= FRONT && y > FY - 52 && y < FY - 20, punch = d => { let o = over(cut(bash, (x, y) => !MUG(x, y)), move(cut(bash, MUG), d, 0)); return d ? over(rect(pic(), FRONT - 2, FY - 46, d + 4, 11, CLOTH), o) : o; };
const [HX, HY, PX, PY, ANGLES] = P.pick, PICK = (x, y) => x > FX + 37 || x > FX + HX && y < FY - 18 && y > FY - HY, pick = deg => over(turn(cut(mine, (x, y) => PICK(x, y)), FX + PX, FY - PY, deg), cut(mine, (x, y) => !PICK(x, y)));
const LENS = (x, y) => x > FX + 33 || x > FX + 16 && y > FY - 34;
const lens = d => over(cut(dig, (x, y) => !LENS(x, y)), move(cut(dig, LENS), 0, d));
const mark = (a, d, y0 = FY - P.mark) => over(cut(a, (x, y) => y >= y0), move(cut(a, (x, y) => y < y0), 0, d));
const mouth = a => rect(a, FX + P.mouth[0], FY + P.mouth[1], P.tall > 110 ? 9 : 13, 8, [120, 24, 28]);
const swap = map(door, (x, y) => [x, y]); { for (let p = 0; p < C * C; p++) { const x = p % C, c = swap.subarray(p * 4, p * 4 + 3); if (Math.abs(x - FX) < 74 || !swap[p * 4 + 3]) continue; if (c[0] > 200 && c[1] > 200) c.set([240, 130, 40]); else if (c[0] > 190 && c[1] < 175) c.set([255, 246, 205]); } }
if (P.lights) for (const [a, k] of [[door, 0], [swap, 1]]) for (const x of [FX - 80, FX + 74]) for (let i = 0; i < 4; i++) a.set(rect(a, x, FY - 132 + i * 34, 7, 12, i + k & 1 ? [240, 130, 40] : [255, 246, 205])); // Lichter wie beim Original
const HB = box(hatch), beam = cut(hatch, (x, y) => y < HB[1] + 62), LL = [HB[0] + 20, HB[0] + 34], bar = k => { // k = 0 zu … 1 offen
  const y = HB[1] + P.flap, half = 84, w = Math.round(half * (1 - k)), h = Math.round(70 * k) + 12; let o = cut(hatch, (x, j) => j < y || (x < LL[0] || x > HB[2] - 20) && j < HB[1] + 64);
  o = rect(o, LL[0], y, Math.max(14, w), 12, P.doors[0]); o = rect(o, HB[2] - 20 - Math.max(14, w), y, Math.max(14, w), 12, P.doors[1]);
  return k ? rect(rect(o, LL[0], y, 14, h, P.doors[0]), HB[2] - 34, y, 14, h, P.doors[1]) : o; };
const sink = p => { const a = fall, H = P.tall, keep = Math.round(H * p); return map(a, (x, y) => y <= FY && y - (H - keep) >= 0 ? [x, y - (H - keep)] : null); };

const RAY = (x, y) => { const c = get(jump, x, y); return y < FY - 104 && c[0] - c[2] > 100 && c[1] > 120 || y < FY - P.rays; }, rays = cut(jump, RAY), still = cut(jump, (x, y) => !RAY(x, y));

const F = {
  WALKER: [run, lift(stand, -3), run2, lift(stand, -3)], FALLER: [fall, side(fall, FX - P.hand, FX + P.wide, -6, 6, 0, FY - 58), fall, side(fall, FX - P.hand, FX + P.wide, 6, -6, 0, FY - 58)],
  FLOATER: [float, sway(9), float, sway(-9)], CLIMBER: [arm(run, 84), arm(run, 66), arm(run2, 48), arm(run2, 66)],
  BLOCKER: [block, side(block, FX - 28, FX + 26, -6, -6, FY - 67, FY - 40), block, side(block, FX - 28, FX + 26, 5, 5, FY - 67, FY - 40)],
  BUILDER: [build, over(build, rect(pic(), FX + 72, FY - 52, 26, 10, [255, 224, 138])), over(build, rect(pic(), FX + 74, FY - 28, 26, 10, [255, 224, 138])), over(build, rect(pic(), FX + 76, FY - 10, 26, 10, [255, 224, 138]))],
  BASHER: [punch(0), punch(10), punch(20), punch(10)], MINER: [...ANGLES.map(pick)], DIGGER: [lens(0), lens(7), lens(0), lens(-7)],
  SHRUG: [shrug, over(mark(shrug, -5)), mark(side(shrug, FX - P.hand, FX + 26, -5, -5, FY - 80, FY - 40), -5), shrug], OHNO: [mouth(over(legs(ohno, LEG - 5), move(top(ohno), -4, 0))), mouth(over(legs(ohno, LEG - 5), move(top(ohno), 4, 0))), mouth(over(legs(ohno, LEG - 5), move(top(ohno), -4, -3))), mouth(over(legs(ohno, LEG - 5), move(top(ohno), 4, -3)))],
  EXITING: [still, jump, over(still, move(rays, 0, -6)), jump], SPLATTER: [squash(stand, 1.3, .45), squash(stand, 1.6, .22), squash(stand, 1.8, .14), squash(stand, 1.8, .1)],
  DROWNING: [sink(.72), sink(.58), sink(.44), sink(.3)], DOOR: [door, swap, door, swap], HATCH: [bar(0), bar(.35), bar(.7), bar(1)],
};
// Bausteine für die Sets aus der Vorlage mit 16 Posen
const at = (x0, x1, y0, y1) => (x, y) => x >= FX + x0 && x < FX + x1 && y >= FY + y0 && y < FY + y1, not = f => (x, y) => !f(x, y);
const part = (a, f, dx, dy) => over(cut(a, not(f)), move(cut(a, f), dx, dy));
const wave = (a, l, r, y0, y1, d, e = -d) => side(a, FX + l, FX + r, d, e, FY + y0, FY + y1);
const gate = k => { // Falltür: k = 0 zu … 1 offen
  const [gy, gl, gr, gw, gb, gh] = P.gate, y = HB[1] + gy, L = HB[0] + gl, Q = HB[2] - gr, w = Math.round(16 + 78 * (1 - k)), h = Math.round(16 + gh * k); let o = cut(hatch, (x, j) => j < y || (x < L || x > Q) && j < HB[1] + gb);
  for (const [d, c] of [[0, P.doors[0]], [1, P.doors[1]]]) { o = rect(o, d ? Q + 1 - (k === 1 ? gw : w) : L, y, k === 1 ? gw : w, 16, c); o = rect(o, d ? Q + 1 - gw : L, y, gw, h, c); } return o; };
function pig() {
  const M = P.m, DARK = M.dark, any = l => (x, y) => l.some(b => at(...b)(x, y)), climb = run, plank = (a, dy) => rect(a, FX + M.plank, FY + dy, 36, 11, [244, 196, 130]);
  // Gehen: der Bauch endet etwas höher, darunter trippeln die Pfoten
  const step = (l, r, ul, ur, bob) => over(move(cut(stand, (x, y) => y < FY - 7), 0, bob), ...M.feet.map(([a, b, right]) => move(cut(stand, at(a, b, -12, 2)), right ? r : l, right ? ur : ul)));
  const PAW = at(...M.paw), [h0, h1, h2] = M.hind, grip = (d, l, q) => { const o = over(cut(climb, (x, y) => !PAW(x, y) && y < FY - 9), move(cut(climb, at(h0, h1, -9, 2)), 0, l), move(cut(climb, at(h1, h2, -9, 2)), 0, q)); if (M.down) return over(o, d ? rect(pic(), FX + M.paw[0], FY + M.paw[2], 14, d / 2 + 2, P.skin) : pic(), move(cut(climb, PAW), 0, d / 2)); return over(d ? rect(pic(), FX + M.arm[0], FY + M.arm[1] - d, 9, d + 8, DARK) : pic(), o, move(cut(climb, PAW), 0, -d)); };
  const TOOL = any(M.tool), [sx, sy, sh, sc] = M.shaft, stab = d => over(cut(bash, not(TOOL)), d ? rect(pic(), FX + sx, FY + sy, d + 5, sh, sc) : M.foam ? pic() : rect(pic(), FX + sx, FY + sy, 5, sh, sc), move(cut(bash, TOOL), d, 0));
  const AXE = any(M.axe), hack = deg => over(turn(cut(mine, AXE), FX + P.pick[2], FY - P.pick[3], deg), cut(mine, not(AXE)));
  const SPADE = at(...M.spade), scoop = d => over(cut(dig, not(SPADE)), move(cut(dig, SPADE), 0, d));
  const BEAM = (x, y) => y < FY - M.beam[0] || y < FY - M.beam[1] && (x < FX - 39 || x > FX + 37), rest = cut(jump, not(BEAM)), beams = cut(jump, BEAM), cheer = d => wave(rest, ...M.cheer, d);
  for (let i = 0; i < wet.length; i += 4) if (wet[i + 3] && wet[i + 2] > 150 && wet[i] > wet[i + 1] - 10 && wet[i + 2] > wet[i + 1] + 30) wet.set([84, 196, 246], i); // violette Reste vom Magenta im Wasser
  const WATER = (x, y) => { const c = get(wet, x, y); return c[3] && (c[2] > 150 && c[2] - c[0] > 25 || M.foam && (x <= FX + M.body[0] || x >= FX + M.body[1])); }, sea = cut(wet, WATER), pool = pic();
  for (let y = FY - 34; y < FY; y++) { let l = C, q = 0; for (let x = 0; x < C; x++) if (get(sea, x, y)[3]) { l = Math.min(l, x); q = x; } for (let x = l; x <= q; x++) set(pool, x, y, y < FY - 24 ? [38, 170, 232] : [48, 200, 246]); }
  const dive = d => over(pool, cut(move(cut(wet, (x, y) => !WATER(x, y) && x > FX + M.body[0] && x < FX + M.body[1]), 0, d), (x, y) => y < FY - 22), move(cut(sea, (x, y) => y < FY - M.rim), 0, -d / 4), cut(sea, (x, y) => y >= FY - M.rim));
  const shake = d => over(legs(ohno, FY - 14), move(top(ohno, FY - 10), d, 0));
  return {
    WALKER: [step(-6, 6, 0, -4, -3), stand, step(6, -6, -4, 0, -3), stand], FALLER: [fall, wave(fall, ...M.fall, -6), fall, wave(fall, ...M.fall, 6)],
    CLIMBER: [grip(0, 0, 0), grip(8, -5, 0), grip(16, 0, 0), grip(8, 0, -5)], BLOCKER: [block, wave(block, ...M.block, -6, -6), block, wave(block, ...M.block, 6, 6)],
    BUILDER: [plank(build, -64), plank(build, -50), build, build], BASHER: [stab(0), stab(8), stab(16), stab(8)], MINER: P.pick[4].map(hack), DIGGER: [scoop(0), scoop(-6), scoop(-11), scoop(-6)],
    SHRUG: [shrug, wave(shrug, ...M.shrug, -6, -6), wave(shrug, ...M.shrug, -6, -6), shrug], OHNO: [shake(-4), shake(4), shake(-4), shake(4)],
    EXITING: [rest, over(cheer(-6), beams), over(rest, move(beams, 0, -7)), over(cheer(6), beams)], SPLATTER: [squash(ohno, 1.12, .66), flat, flat, squash(flat, 1.04, .85)],
    DROWNING: [wet, dive(16), dive(36), dive(56)], HATCH: [gate(0), gate(.35), gate(.7), gate(1)],
  };
}
function azubi() {
  // Gehen: Beine unterhalb der Hüfte spreizen, dabei hebt abwechselnd ein Fuß ab
  const step = up => over(top(stand, FY - 24), ...[-1, 1].map(d => map(stand, (x, y) => { if ((x < FX ? -1 : 1) !== d) return null; const h = y < FY - 24 ? null : y < FY - 14 ? 4 : 9, sy = d === up ? y + 5 : y, sx = x - d * h; return h === null || (sx < FX ? -1 : 1) !== d || sy >= FY + 2 ? null : [sx, sy]; })), rect(pic(), FX - 22, FY - 25, 42, 8, [...get(stand, FX - 8, FY - 20)].slice(0, 3)));
  const HAND = at(12, 60, -60, -41), reach = (legsOf, d) => over(legs(legsOf, FY - 41), cut(top(climb, FY - 41), not(HAND)), rect(pic(), FX + 13, FY - 54 - d, 9, d + 10, SKIN), move(cut(climb, HAND), 0, -d));
  const climb = run, TOOL = (x, y) => at(17, 128, -57, -20)(x, y) || at(24, 128, -70, 10)(x, y), stab = d => over(cut(bash, not(TOOL)), rect(pic(), FX + 15, FY - 44, d + 3, 15, SKIN), move(cut(bash, TOOL), d, 0));
  const AXE = (x, y) => at(28, 128, -90, 0)(x, y) || at(15, 128, -60, -18)(x, y), hack = deg => over(turn(cut(mine, AXE), FX + 4, FY - 36, deg), cut(mine, not(AXE)));
  const PLANK = at(7, 60, -38, -22), SPADE = at(5, 90, -45, 20);
  const WATER = (x, y) => { const c = get(wet, x, y); return c[2] > 170 && c[2] - c[0] > 60; }, sea = cut(wet, WATER);
  for (let y = FY - 14; y < FY; y++) { let c = null; for (let x = 0; x < C; x++) { const q = get(sea, x, y); if (q[3]) c = [...q]; else if (c && x < FX + 28) set(sea, x, y, c); } }
  const dive = d => over(cut(move(cut(wet, (x, y) => !WATER(x, y) && x > FX - 36 && x < FX + 31), 0, d), (x, y) => y < FY - 12), move(cut(sea, (x, y) => y < FY - 22), 0, -d / 4), cut(sea, (x, y) => y >= FY - 22));
  const shake = d => over(legs(ohno, FY - 30), move(top(ohno, FY - 24), d, 0));
  return {
    WALKER: [step(-1), stand, step(1), stand], FALLER: [fall, wave(fall, -29, 22, -86, -54, -7), fall, wave(fall, -29, 22, -86, -54, 7)],
    CLIMBER: [reach(climb, 34), reach(stand, 18), reach(stand, 0), reach(climb, 18)], BLOCKER: [block, wave(block, -35, 34, -68, -46, -6, -6), block, wave(block, -35, 34, -68, -46, 6, 6)],
    BUILDER: [part(build, PLANK, 0, -16), part(build, PLANK, 0, -8), build, build], BASHER: [stab(0), stab(8), stab(16), stab(8)],
    MINER: P.pick[4].map(hack), DIGGER: [dig, part(dig, SPADE, 0, -8), part(dig, SPADE, 0, -14), part(dig, SPADE, 0, -8)], SHRUG: [shrug, wave(shrug, -28, 21, -73, -46, -6, -6), wave(shrug, -28, 21, -73, -46, -6, -6), shrug],
    OHNO: [shake(-4), shake(4), shake(-4), shake(4)], EXITING: [jump, wave(jump, -30, 23, -95, -60, -7), jump, wave(jump, -30, 23, -95, -60, 7)],
    SPLATTER: [squash(ohno, 1.15, .62), flat, flat, squash(flat, 1.04, .85)], DROWNING: [wet, dive(14), dive(34), dive(58)], HATCH: [gate(0), gate(.35), gate(.7), gate(1)],
  };
}
if (P.magenta) Object.assign(F, name === 'azubi' ? azubi() : pig());
const W = C * 8, sheet = new Uint8ClampedArray(W * W * 4);
SHEET.forEach(({ pose }, i) => F[pose].forEach((a, f) => { const x0 = ((i & 1) * 4 + f) * C, y0 = (i >> 1) * C; for (let y = 0; y < C; y++) sheet.set(a.subarray(y * C * 4, (y + 1) * C * 4), ((y0 + y) * W + x0) * 4); }));
for (let i = 0; i < sheet.length; i++) sheet[i] = i % 4 === 3 ? (sheet[i] > 127 ? 255 : 0) : sheet[i - i % 4 + 3] > 127 ? sheet[i] & 248 : 0; // weniger Farben, kleinere Datei
write(new URL(`../data/sprites/${name}.png`, import.meta.url), W, W, sheet);
if (process.argv[3]) { const o = new Uint8ClampedArray(sheet); for (let i = 0; i < o.length; i += 4) if (o[i + 3] < 255) { const a = o[i + 3] / 255; for (let k = 0; k < 3; k++) o[i + k] = o[i + k] * a + [40, 90, 110][k] * (1 - a); o[i + 3] = 255; } write(process.argv[3], W, W, o); }
