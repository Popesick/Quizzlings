// Terrain: Logik-Bitmap (1 Byte pro Pixel) plus sichtbare RGBA-Pixel, ohne DOM-Abhängigkeit.
import { THEMES, texel, paintDeco } from './themes.js';

export const AIR = 0, DIRT = 1, STEEL = 2, BRICK = 3, ONEWAY_R = 4, HAZARD = 5, EXIT = 6, ONEWAY_L = 8;
const MAT = { dirt: DIRT, steel: STEEL, brick: BRICK, right: ONEWAY_R, left: ONEWAY_L, cut: AIR };

/**
 * Kachelkarte (8 × 8 Pixel je Zeichen) in Pixel umsetzen.
 * '#' Erde, ':' dünne Kante, 'S' Stahl, '<' und '>' One-Way. Einzelne Höhenstufen werden zu Rampen (Natur) oder Halbstufen (Bauwerk),
 * freie Ecken abgerundet. Zwei und mehr Kacheln Höhenunterschied bleiben eine Wand.
 */
const CELL = { '#': DIRT, ':': DIRT, S: STEEL, '<': ONEWAY_L, '>': ONEWAY_R };
const BUILT = new Set(['brick', 'plate', 'block', 'tile']);
function buildGrid(t, map) {
  const R = map.rows, H = R.length, W = R[0].length, built = BUILT.has(THEMES[map.theme].tex);
  const at = (r, c) => r < 0 || r >= H ? 0 : c < 0 ? CELL[R[r][0]] || 0 : c >= W ? CELL[R[r][W - 1]] || 0 : CELL[R[r][c]] || 0;
  const thin = (r, c) => (R[r]?.[c] === ':') && !at(r - 1, c);
  const put = (x, y, m) => { if (x >= 0 && y >= 0 && x < t.w && y < t.h) t.mask[y * t.w + x] = m; };
  for (let r = 0; r < H; r++) for (let c = 0; c < W; c++) {
    const m = at(r, c), x = c * 8, y = r * 8;
    if (m) {
      const y0 = thin(r, c) && at(r + 1, c) ? 4 : 0, y1 = thin(r, c) && !at(r + 1, c) ? 5 : 8;
      const cut = built || m !== DIRT ? 0 : 3;
      const tl = cut && !at(r - 1, c) && !at(r, c - 1), tr = cut && !at(r - 1, c) && !at(r, c + 1), bl = cut && !at(r + 1, c) && !at(r, c - 1), br = cut && !at(r + 1, c) && !at(r, c + 1);
      for (let j = y0; j < y1; j++) for (let i = 0; i < 8; i++) {
        const u = i, v = 7 - i, k = j - y0, n = y1 - 1 - j;
        if (tl && u + k < cut || tr && v + k < cut || bl && u + n < cut || br && v + n < cut) continue;
        put(x + i, y + j, m);
      }
    } else if (at(r + 1, c) && !thin(r + 1, c)) { // Rampe auf die nächste Stufe
      const up = d => at(r, c + d) && !thin(r, c + d) && !at(r - 1, c + d) && !at(r - 1, c);
      const a = up(1), b = up(-1), mat = at(r + 1, c) === STEEL && !(a && at(r, c + 1) !== STEEL) && !(b && at(r, c - 1) !== STEEL) ? STEEL : DIRT;
      if (a || b) for (let i = 0; i < 8; i++) {
        const q = k => built ? (k < 4 ? 0 : 4) : k + 1;
        const h = Math.max(a ? q(i) : 0, b ? q(7 - i) : 0);
        for (let j = 0; j < h; j++) put(x + i, y + 7 - j, mat);
      }
    }
  }
}

/** Pixelgenaue Kachelkarte: volle Kacheln als Zeichen, alle anderen (ab U+0100) als 8 × 8-Bitmuster in map.tiles. */
function buildTiles(t, map) {
  const tiles = map.tiles.map(k => ({ m: CELL[k[0]], b: k.slice(1).match(/../g).map(h => parseInt(h, 16)) }));
  map.rows.forEach((row, r) => { for (let c = 0; c < row.length; c++) {
    const k = tiles[row.charCodeAt(c) - 0x100] || { m: CELL[row[c]] };
    if (k.m) for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) if (!k.b || k.b[j] >> 7 - i & 1) t.mask[(r * 8 + j) * t.w + c * 8 + i] = k.m;
  } });
}

export class Terrain {
  constructor(map, headless = false) {
    this.map = map;
    this.w = map.width;
    this.h = map.height;
    this.mask = new Uint8Array(this.w * this.h);   // feste Materialien
    this.trig = new Uint8Array(this.w * this.h);   // Auslöser: Gefahr und Ausgang
    this.rgba = headless ? null : new Uint8ClampedArray(this.w * this.h * 4);
    this.dirty = null;
    this.theme = THEMES[map.theme];
    if (map.rows) (map.tiles ? buildTiles : buildGrid)(this, map);
    for (const op of map.terrain || []) this.apply(op);
    for (const r of map.steelRects || []) this.apply({ rect: [r.x, r.y, r.w, r.h], mat: 'steel' });
    for (const z of map.hazards || []) this.fillTrig(z.x, z.y, z.w, z.h, HAZARD);
    for (const e of map.exits) this.fillTrig(e.x - 4, e.y - 6, 9, 6, EXIT);
    if (!headless) this.paint();
  }

  /** Zeichenbefehle: rect [x,y,w,h], poly [x,y,…], ell [cx,cy,rx,ry], hill [x,w,y,h] (sanfter Buckel auf y), stal [x,y,w,h] (Zapfen nach unten). */
  apply(op) {
    const m = MAT[op.mat || 'dirt'];
    const put = (x, y) => { if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.mask[y * this.w + x] = m; };
    if (op.rect) {
      const [x, y, w, h] = op.rect;
      for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) put(i, j);
    } else if (op.ell) {
      const [cx, cy, rx, ry] = op.ell;
      for (let j = -ry; j <= ry; j++) for (let i = -rx; i <= rx; i++)
        if ((i / rx) ** 2 + (j / ry) ** 2 <= 1) put(cx + i, cy + j);
    } else if (op.hill) {
      const [x, w, y, h] = op.hill;
      for (let i = 0; i < w; i++) {
        const top = Math.round(h * Math.sin(Math.PI * i / w) ** 2);
        for (let j = 1; j <= top; j++) put(x + i, y - j);
      }
    } else if (op.stal) {
      const [x, y, w, h] = op.stal;
      for (let i = 0; i < w; i++) {
        const len = Math.round(h * (1 - Math.abs(2 * i / (w - 1) - 1)) ** 1.6);
        for (let j = 0; j < len; j++) put(x + i, y + j);
      }
    } else if (op.poly) {
      const p = op.poly, n = p.length / 2;
      for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) {
        let c = false;
        for (let i = 0, j = n - 1; i < n; j = i++) {
          const xi = p[2 * i], yi = p[2 * i + 1], xj = p[2 * j], yj = p[2 * j + 1];
          if ((yi > y + .5) !== (yj > y + .5) && x + .5 < (xj - xi) * (y + .5 - yi) / (yj - yi) + xi) c = !c;
        }
        if (c) put(x, y);
      }
    }
  }

  /** Kopie für den Löser (ohne Bild). */
  clone() { const t = Object.create(Terrain.prototype); Object.assign(t, this); t.rgba = null; t.dirty = null; this.shared = t.shared = true; return t; }
  /** Copy-on-write: Klone teilen sich die Maske bis zur ersten Änderung. */
  own() { if (this.shared) { this.mask = this.mask.slice(); this.shared = false; } }

  fillTrig(x, y, w, h, v) {
    for (let j = Math.max(0, y); j < Math.min(this.h, y + h); j++)
      for (let i = Math.max(0, x); i < Math.min(this.w, x + w); i++) this.trig[j * this.w + i] = v;
  }

  /** Festes Material; seitlich außerhalb = Stahl, oben/unten außerhalb = Luft. */
  at(x, y) {
    if (y < 0 || y >= this.h) return AIR;
    if (x < 0 || x >= this.w) return STEEL;
    return this.mask[y * this.w + x];
  }
  solid(x, y) { return this.at(x, y) !== AIR; }
  trigger(x, y) { return x < 0 || y < 0 || x >= this.w || y >= this.h ? 0 : this.trig[y * this.w + x]; }

  /** dir: -1/1 beim waagerechten Graben, 0 bei Digger und Explosion (One-Way gilt nur seitlich). */
  static removable(m, dir) {
    if (m === DIRT || m === BRICK) return true;
    if (m === ONEWAY_R) return dir >= 0;
    if (m === ONEWAY_L) return dir <= 0;
    return false;
  }

  clear(x, y, dir = 0) {
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return false;
    let i = y * this.w + x;
    if (this.mask[i] === AIR || !Terrain.removable(this.mask[i], dir)) return false;
    this.own();
    this.mask[i] = AIR;
    if (!this.rgba) return true;
    this.rgba[i * 4 + 3] = 0;
    this.touch(x, y);
    // Pflanzen & Deko, die auf diesem Pixel standen, fallen mit weg.
    for (let j = y - 1; j >= 0; j--) {
      i -= this.w;
      if (this.mask[i] !== AIR || !this.rgba[i * 4 + 3]) break;
      this.rgba[i * 4 + 3] = 0;
      this.touch(x, j);
    }
    return true;
  }

  clearRect(x0, y0, x1, y1, dir = 0) {
    let n = 0;
    for (let y = y0; y <= y1; y++) for (let x = Math.min(x0, x1); x <= Math.max(x0, x1); x++) n += this.clear(x, y, dir);
    return n;
  }

  crater(cx, cy, rx, ry) {
    for (let j = -ry; j <= ry; j++) for (let i = -rx; i <= rx; i++)
      if ((i / rx) ** 2 + (j / ry) ** 2 <= 1) this.clear(cx + i, cy + j, 0);
  }

  brick(x, y, dir) {
    const [c, d] = this.theme.brick;
    for (let i = 0; i < 6; i++) {
      const px = x + i * dir;
      if (px < 0 || px >= this.w || y < 0 || y >= this.h) continue;
      const k = y * this.w + px;
      if (this.mask[k] !== AIR) continue;
      this.own();
      this.mask[k] = BRICK;
      if (!this.rgba) continue;
      this.pixel(px, y, i === 0 ? d : c);
      this.touch(px, y);
    }
  }

  /** Zählt nicht abtragbare Pixel in einem Rechteck. */
  countHard(x0, y0, x1, y1, dir) {
    let n = 0;
    for (let y = y0; y <= y1; y++) for (let x = Math.min(x0, x1); x <= Math.max(x0, x1); x++) {
      const m = this.at(x, y);
      if (m !== AIR && !Terrain.removable(m, dir)) n++;
    }
    return n;
  }
  countSolid(x0, y0, x1, y1) {
    let n = 0;
    for (let y = y0; y <= y1; y++) for (let x = Math.min(x0, x1); x <= Math.max(x0, x1); x++) n += this.solid(x, y);
    return n;
  }

  /** Vorgebaute Brückenstücke eines Levels: [x0, y0, x1, y1] ist die Lauffläche. */
  stairs(list) {
    const [c, d] = this.theme.brick;
    for (const [x0, y0, x1, y1] of list) for (let x = Math.min(x0, x1); x <= Math.max(x0, x1); x++) {
      const u = x0 + Math.round((x - x0) / 2) * 2, top = Math.round(y0 + (y1 - y0) * (x1 === x0 ? 0 : Math.max(0, Math.min(1, (u - x0) / (x1 - x0)))));
      for (let y = top; y < top + 3; y++) if (x >= 0 && x < this.w && y >= 0 && y < this.h && !this.mask[y * this.w + x]) { this.own(); this.mask[y * this.w + x] = BRICK; if (this.rgba) this.pixel(x, y, y === top && (x & 3) ? c : d); }
    }
  }

  pixel(x, y, rgb) {
    const k = (y * this.w + x) * 4;
    this.rgba[k] = rgb >> 16; this.rgba[k + 1] = rgb >> 8 & 255; this.rgba[k + 2] = rgb & 255; this.rgba[k + 3] = 255;
  }
  touch(x, y) {
    const d = this.dirty;
    if (!d) this.dirty = [x, y, x, y];
    else { if (x < d[0]) d[0] = x; if (y < d[1]) d[1] = y; if (x > d[2]) d[2] = x; if (y > d[3]) d[3] = y; }
  }

  paint() {
    const { w, h } = this;
    for (let x = 0; x < w; x++) {
      let depth = 0;
      for (let y = 0; y < h; y++) {
        const m = this.mask[y * w + x];
        if (m === AIR) { depth = 0; continue; }
        const edge = { top: depth, left: !this.solid(x - 1, y), right: !this.solid(x + 1, y), bottom: y + 1 < h && !this.solid(x, y + 1) };
        this.pixel(x, y, texel(this.theme, m, x, y, edge));
        depth++;
      }
    }
    paintDeco(this);
    this.dirty = [0, 0, w - 1, h - 1];
  }
}
