// Canvas-2D-Renderer: Hintergrund, Terrain, Objekte, Figuren, Hervorhebung, Lupe, Minimap.
import { hash } from './themes.js';
import { drawQuizzling, drawExit, drawTrapdoor, customSkin, painted } from './sprites.js';

/** Einzelne Flammen und Fallen: animiert, füllen ihr Rechteck. */
function drawFlame(g, h, tick) {
  for (let x = 0; x < h.w; x++) {
    const u = (h.x + x) * .9, k = .5 + .28 * Math.sin(u + tick * .35) + .22 * Math.sin(u * .43 - tick * .22), top = h.deep ? 0 : Math.round((1 - k) * Math.min(6, h.h - 1));
    const col = (c, d) => { if (top + d < h.h) { g.fillStyle = c; g.fillRect(h.x + x, h.y + top + d, 1, h.h - top - d); } };
    if (!h.deep) col('#d8401c', 0);
    col('#f77f22', h.deep ? 0 : 2); col('#ffc23a', h.deep ? Math.round(3 - 3 * k) : 5);
  }
}
function drawTrap(g, h, tick) {
  g.fillStyle = 'rgba(214,60,200,.28)'; g.fillRect(h.x, h.y, h.w, h.h);
  for (let y = 2; y < h.h; y += 8) { let py = h.y + y; for (let x = 0; x < h.w; x += 2) { py = Math.max(h.y, Math.min(h.y + h.h - 2, py + Math.round((hash(h.x + x, h.y + y, tick >> 1) - .5) * 5))); g.fillStyle = x % 6 ? '#ff7bf0' : '#fff'; g.fillRect(h.x + x, py, 2, 1); } }
}
function drawGem(g, x, y, tick) {
  const b = Math.round(Math.sin(tick * .15 + x) * 1.2), w = [1, 3, 5, 7, 7, 5, 3, 1];
  w.forEach((n, i) => { g.fillStyle = i < 2 ? '#d9fbff' : i < 5 ? '#67d9f0' : '#2f9cc6'; g.fillRect(x - (n >> 1), y - 4 + i + b, n, 1); });
  g.fillStyle = '#fff'; g.fillRect(x - 1, y - 2 + b, 1, 2);
}
const LIQUID = { water: ['rgba(40,140,200,.82)', '#8fe0f5', '#cdf6ff'], lava: ['rgba(226,72,24,.95)', '#ffb02e', '#fff0a0'] };
const DIGIT = ['111101101101111', '010110010010111', '111001111100111', '111001111001111', '101101111001001', '111100111001111'];
const HUD_FONT = '"Jersey 10", ui-monospace, Menlo, monospace';

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.g = canvas.getContext('2d');
    this.layer = document.createElement('canvas');
    this.layer.addEventListener('contextrestored', () => { const t = this.sim?.terrain; if (t) { t.touch(0, 0); t.touch(t.w - 1, t.h - 1); } }); // Inhalt verloren, siehe painted()
    this.particles = [];
    this.time = 0;
  }
  resize(w, h) {
    this.dpr = Math.min(3, devicePixelRatio || 1);
    this.canvas.width = Math.round(w * this.dpr); this.canvas.height = Math.round(h * this.dpr);
    this.vw = w; this.vh = h;
  }
  setSim(sim) {
    this.sim = sim;
    this.layer.width = sim.terrain.w; this.layer.height = sim.terrain.h;
    this.lg = this.layer.getContext('2d');
    this.image = new ImageData(sim.terrain.rgba, sim.terrain.w, sim.terrain.h);
    this.bg = background(sim.terrain.theme);
    this.particles = [];
    this.flush();
  }
  /** Nur den geänderten Bereich der Kollisionsmaske neu auf die Terrain-Canvas übertragen. */
  flush() {
    const d = this.sim.terrain.dirty;
    if (!d) return;
    this.lg.putImageData(this.image, 0, 0, d[0], d[1], d[2] - d[0] + 1, d[3] - d[1] + 1);
    this.sim.terrain.dirty = null;
  }

  burst(type, x, y) {
    const th = this.sim.terrain.theme.tones.map(c => '#' + c.toString(16).padStart(6, '0'));
    const add = (n, cols, v, up, life) => { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, s = Math.random() * v; this.particles.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - up, life: life * (.5 + Math.random() * .5), c: cols[i % cols.length], g: 90 }); } };
    if (type === 'boom') { add(46, [...th, '#ffd23f', '#ff6b57', '#fff'], 90, 30, .9); this.flash = { x, y, t: .14 }; }
    else if (type === 'dig') add(2, th, 22, 14, .35);
    else if (type === 'splash') add(12, ['#cdf6ff', '#8fe0f5'], 26, 34, .5);
    else if (type === 'burn') add(12, ['#fff0a0', '#ffb02e'], 26, 34, .5);
    else if (type === 'gem') add(12, ['#d9fbff', '#67d9f0', '#fff'], 40, 26, .6);
    else if (type === 'exit') add(8, ['#ffd23f', '#fff', '#49c5bd'], 26, 22, .5);
    else if (type === 'clink') add(6, ['#fff', '#ffe88f'], 40, 10, .25);
    if (this.particles.length > 500) this.particles.splice(0, this.particles.length - 500);
  }

  scene(g, camX, camY, z, vw, vh, a) {
    const { sim } = this, t = sim.terrain, tick = sim.tick;
    g.imageSmoothingEnabled = false;
    g.fillStyle = t.theme.bg[0]; g.fillRect(0, 0, vw, vh);
    const top = -camY * z, H = t.h * z;
    g.fillStyle = t.theme.bg[1]; g.fillRect(0, top + H - 1, vw, Math.max(0, vh - top - H + 1));
    const bw = this.bg.width * z;
    for (let x = -(((camX * .4 * z) % bw) + bw) % bw; x < vw; x += bw) g.drawImage(this.bg, x, top, bw + .5, H);
    g.save();
    g.translate(-camX * z, -camY * z); g.scale(z, z);
    g.beginPath(); g.rect(0, -40, t.w, t.h + 40); g.clip();
    for (const e of sim.map.exits) drawExit(g, e.x, e.y, tick);
    g.drawImage(this.layer, 0, 0);
    for (const h of sim.map.hazards || []) {
      if (h.type === 'fire') { drawFlame(g, h, tick); continue; }
      if (h.type === 'trap') { drawTrap(g, h, tick); continue; }
      const [c, hi, sp] = LIQUID[h.type];
      g.fillStyle = c; g.fillRect(h.x, h.y + (h.deep ? 0 : 1), h.w, h.h - (h.deep ? 0 : 1));
      if (h.deep) continue;
      for (let i = 0; i < h.w; i++) {
        const w = Math.sin((i + tick * .5) * .5) + Math.sin(i * .23 - tick * .17);
        g.fillStyle = hi; g.fillRect(h.x + i, h.y + (w > .5 ? 0 : 1), 1, 1);
        if (hash(i, tick >> 3) > .97) { g.fillStyle = sp; g.fillRect(h.x + i, h.y + 3 + Math.floor(hash(i, 5) * (h.h - 4)), 2, 1); }
      }
    }
    for (const e of sim.gems) drawGem(g, e.x, e.y, tick);
    for (const d of sim.map.trapdoors) drawTrapdoor(g, d.x, d.y, sim.doorOpen);
    for (const q of sim.list) {
      const near = Math.abs(q.x - q.px) + Math.abs(q.y - q.py) < 9;
      const x = near ? q.px + (q.x - q.px) * a : q.x, y = near ? q.py + (q.y - q.py) * a : q.y;
      drawQuizzling(g, q, x, y);
      if (customSkin()) { // fremde Figuren: Merkpunkte über dem Kopf statt Stirnband und Rucksack
        if (q.isClimber) { g.fillStyle = '#7be0ff'; g.fillRect(x - 3, y - 17, 2, 2); }
        if (q.isFloater && q.state !== 'FLOATER') { g.fillStyle = '#35c2b1'; g.fillRect(x + 1, y - 17, 2, 2); }
      } else if (q.isClimber && q.state !== 'CLIMBER') { g.fillStyle = '#7be0ff'; g.fillRect(x - 3, y - 11, 6, 1); }
      if (!customSkin() && q.isFloater && q.state !== 'FLOATER') { g.fillStyle = '#35c2b1'; g.fillRect(x - 3 - q.dir, y - 6, 1, 3); }
      if (q.bomberTicks > 0) {
        const n = Math.min(5, Math.ceil(q.bomberTicks / 20)), b = DIGIT[n];
        g.fillStyle = '#26202e'; g.fillRect(x - 2, y - 22, 5, 7);
        g.fillStyle = n < 3 ? '#ffd23f' : '#fff';
        for (let i = 0; i < 15; i++) if (b[i] === '1') g.fillRect(x - 1 + i % 3, y - 21 + (i / 3 | 0), 1, 1);
      }
    }
    for (const p of this.particles) { g.fillStyle = p.c; g.fillRect(p.x, p.y, 1.4, 1.4); }
    if (this.flash) { g.fillStyle = '#fffbe2'; g.beginPath(); g.arc(this.flash.x, this.flash.y - 6, 13, 0, 7); g.fill(); }
    g.restore();
  }

  frame(cam, alpha, dt, ui) {
    const { g } = this;
    this.flush();
    if (!ui.frozen) {
      for (const p of this.particles) { p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += p.g * dt; }
      this.particles = this.particles.filter(p => p.life > 0);
      if (this.flash && (this.flash.t -= dt) <= 0) this.flash = null;
    }
    g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    this.scene(g, cam.x, cam.y, cam.zoom, this.vw, this.vh, alpha);
    const at = q => [q.px + (q.x - q.px) * alpha, q.py + (q.y - q.py) * alpha];
    if (ui.target) {
      const [x, y] = cam.toScreen(...at(ui.target));
      this.bracket(g, x, y, cam.zoom, ui.target);
    }
    if (ui.loupe) this.loupe(cam, alpha, ui, at);
  }

  bracket(g, x, y, z, q) {
    const w = 13 * z, h = 17 * z, l = x - w / 2 + z / 2, t = y - 15.5 * z, k = 4 * z;
    g.strokeStyle = '#fff'; g.lineWidth = Math.max(1.5, z * .5);
    g.beginPath();
    for (const [a, b, i, j] of [[l, t, 1, 1], [l + w, t, -1, 1], [l, t + h, 1, -1], [l + w, t + h, -1, -1]]) { g.moveTo(a + i * k, b); g.lineTo(a, b); g.lineTo(a, b + j * k); }
    g.stroke();
    const text = q.state + (q.state === 'BUILDER' ? ` (${q.actionCount})` : '') + (q.dir > 0 ? ' →' : ' ←');
    g.font = `400 19px ${HUD_FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
    const tw = g.measureText(text).width + 12, cx = Math.max(tw / 2 + 2, Math.min(this.vw - tw / 2 - 2, x)), ty = t - 14 < 12 ? t + h + 14 : t - 14;
    g.fillStyle = 'rgba(8,28,32,.88)'; g.fillRect(cx - tw / 2, ty - 10, tw, 20);
    g.fillStyle = '#fff'; g.fillText(text, cx, ty + 1);
  }

  loupe(cam, alpha, ui, at) {
    const { g } = this, [sx, sy] = ui.loupe, r = 52, z = Math.max(cam.zoom * 1.8, 5);
    const cx = Math.max(r + 4, Math.min(this.vw - r - 4, sx)), cy = sy - 60 - r < 4 ? sy + 60 + r : sy - 60 - r + 20;
    const [wx, wy] = cam.toWorld(sx, sy);
    g.save();
    g.beginPath(); g.arc(cx, cy, r, 0, 7); g.clip();
    g.translate(cx - r, cy - r);
    this.scene(g, wx - r / z, wy - r / z, z, 2 * r, 2 * r, alpha);
    if (ui.target) { const [x, y] = at(ui.target); g.strokeStyle = '#fff'; g.lineWidth = 2; g.strokeRect((x - 6 - wx) * z + r, (y - 15 - wy) * z + r, 13 * z, 16 * z); }
    g.restore();
    g.strokeStyle = '#ffd23f'; g.lineWidth = 4; g.beginPath(); g.arc(cx, cy, r, 0, 7); g.stroke();
    g.fillStyle = '#fff'; g.fillRect(cx - 1, cy - 5, 2, 10); g.fillRect(cx - 5, cy - 1, 10, 2);
  }

  minimap(canvas, cam) {
    const cw = canvas.clientWidth, ch = canvas.clientHeight, t = this.sim.terrain;
    if (!cw || !ch) return;
    const W = Math.round(cw * this.dpr), H = Math.round(ch * this.dpr);
    if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; }
    const g = canvas.getContext('2d'), sx = W / t.w, sy = H / t.h;
    g.fillStyle = '#081c20'; g.fillRect(0, 0, W, H);
    g.drawImage(this.layer, 0, 0, W, H);
    const d = Math.max(2, 2 * this.dpr);
    for (const h of this.sim.map.hazards || []) { g.fillStyle = (LIQUID[h.type] || LIQUID.lava)[1]; g.fillRect(h.x * sx, h.y * sy, h.w * sx, h.h * sy); }
    g.fillStyle = '#67d9f0'; for (const e of this.sim.gems) g.fillRect(e.x * sx - d, e.y * sy - d, 2 * d, 2 * d);
    g.fillStyle = '#49c5bd'; for (const e of this.sim.map.exits) g.fillRect(e.x * sx - 2 * d, e.y * sy - 3 * d, 4 * d, 3 * d);
    g.fillStyle = '#ffd23f'; for (const q of this.sim.list) g.fillRect(q.x * sx - d / 2, (q.y - 5) * sy - d / 2, d, d);
    g.strokeStyle = '#fff'; g.lineWidth = Math.max(1, 1.5 * this.dpr);
    const x0 = Math.max(0, cam.x * sx), y0 = Math.max(0, cam.y * sy), x1 = Math.min(W, (cam.x + cam.vw / cam.zoom) * sx), y1 = Math.min(H, (cam.y + cam.vh / cam.zoom) * sy);
    g.strokeRect(x0 + 1, y0 + 1, x1 - x0 - 2, y1 - y0 - 2);
  }

  /** Vorschaubild einer Karte fürs Briefing. */
  preview(canvas, sim) {
    const old = this.sim, parts = this.particles;
    this.setSim(sim); sim.doorOpen = 10;
    canvas.width = sim.terrain.w; canvas.height = sim.terrain.h;
    this.scene(canvas.getContext('2d'), 0, 0, 1, sim.terrain.w, sim.terrain.h, 1);
    if (old) { old.terrain.touch(0, 0); old.terrain.touch(old.terrain.w - 1, old.terrain.h - 1); this.setSim(old); this.particles = parts; }
  }
}

const background = th => painted(480, 168, g => paintBackground(g, th));
function paintBackground(g, th) {
  const W = 480, H = 168, [top, bottom, far, near] = th.bg;
  const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, top); gr.addColorStop(1, bottom);
  g.fillStyle = gr; g.fillRect(0, 0, W, H);
  const r = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x, y, w, h); if (x + w > W) g.fillRect(x - W, y, w, h); };
  const wave = (x, s) => Math.sin(x / W * 6.283 * 2 + s) * .5 + Math.sin(x / W * 6.283 * 5 + s * 2) * .3 + Math.sin(x / W * 6.283 * 9 + s) * .2;
  const hills = (col, base, amp, s, step = 1) => { g.fillStyle = col; for (let x = 0; x < W; x += step) { const y = Math.round(base - wave(x, s) * amp); g.fillRect(x, y, step, H - y); } };
  const peaks = (col, base, amp, s) => { g.fillStyle = col; for (let i = 0; i < 8; i++) { const cx = i * 60 + hash(i, s) * 30, h = amp * (.5 + hash(i, s, 2)); for (let y = 0; y < h + H - base; y++) { const w = Math.floor(y * .62); for (const o of [-W, 0, W]) g.fillRect(Math.round(cx - w + o), Math.round(base - h + y), 2 * w + 1, 1); } } };
  const dots = (n, col, maxY) => { for (let i = 0; i < n; i++) r(Math.floor(hash(i, 1, 5) * W), Math.floor(hash(i, 2, 5) * maxY), hash(i, 3) > .85 ? 2 : 1, 1, col); };
  const cols = (col, n, w0, w1, y0, y1, s, cap) => { for (let i = 0; i < n; i++) { const w = Math.round(w0 + hash(i, s) * (w1 - w0)), x = Math.round(i * W / n + hash(i, s, 1) * W / n * .5), y = Math.round(y0 + hash(i, s, 2) * (y1 - y0)); r(x, y, w, H - y, col); cap?.(x, y, w, i); } };
  switch (th.motif) {
    case 'hills': dots(60, '#5f87a3', 90); for (let y = -13; y < 14; y++) for (let x = -13; x < 14; x++) if (x * x + y * y < 170 && (x - 6) ** 2 + (y + 4) ** 2 > 140) r(380 + x, 34 + y, 1, 1, '#e9efc8'); hills(far, 104, 22, 1); hills(near, 128, 16, 3); break;
    case 'peaks': dots(80, '#7f8cc9', 100); for (let k = 0; k < 3; k++) for (let x = 0; x < W; x++) { const y = 24 + k * 12 + wave(x, k + 1) * 10; g.fillStyle = ['rgba(110,240,200,.16)', 'rgba(120,200,255,.14)', 'rgba(170,150,255,.12)'][k]; g.fillRect(x, y, 1, 24); } peaks(far, 120, 62, 1); peaks(near, 142, 46, 6); break;
    case 'ruins': dots(30, '#8b7895', 70); for (const [col, s, y] of [[far, 1, 50], [near, 5, 84]]) cols(col, 8, 22, 40, y, y + 40, s, (x, yy, w) => { r(x - 2, yy - 4, w + 4, 4, col); for (let i = 0; i < w; i += 8) r(x + i, yy - 8, 4, 4, col); r(x + (w >> 1) - 3, yy + 10, 6, 10, bottom); }); break;
    case 'pipes': for (let k = 0; k < 2; k++) { const col = k ? near : far; for (let i = 0; i < 5; i++) { const y = 14 + i * 30 + k * 13; r(0, y, W, 7 - k * 2, col); } cols(col, 6, 8, 14, 0, 1, 3 + k); for (let i = 0; i < 4; i++) { g.fillStyle = col; g.beginPath(); g.arc(60 + i * 120 + k * 50, 60 + k * 40, 22, 0, 7); g.fill(); g.fillStyle = bottom; g.beginPath(); g.arc(60 + i * 120 + k * 50, 60 + k * 40, 13, 0, 7); g.fill(); } } break;
    case 'crystals': dots(40, '#5560a8', 150); for (const [col, s, k] of [[far, 2, 1], [near, 8, .7]]) for (let i = 0; i < 14; i++) { const x = i * 34 + hash(i, s) * 20, h = (40 + hash(i, s, 2) * 70) * k, w = 7 + hash(i, s, 3) * 8, up = i % 3; g.fillStyle = col; g.beginPath(); if (up) { g.moveTo(x - w, H); g.lineTo(x - w * .7, H - h * .8); g.lineTo(x, H - h); g.lineTo(x + w, H - h * .7); g.lineTo(x + w, H); } else { g.moveTo(x - w, 0); g.lineTo(x, h); g.lineTo(x + w, 0); } g.fill(); } break;
    case 'pillars': g.fillStyle = '#3f8379'; g.beginPath(); g.arc(240, 70, 34, 0, 7); g.fill(); for (const [col, s, n, y] of [[far, 1, 9, 30], [near, 4, 6, 60]]) cols(col, n, 14, 20, y, y + 24, s, (x, yy, w) => { r(x - 4, yy - 5, w + 8, 5, col); r(x - 2, yy - 1, w + 4, 4, col); }); break;
    case 'fungi': dots(50, '#3f8f8c', 150); for (const [col, s, y] of [[far, 1, 34], [near, 6, 70]]) cols(col, 8, 5, 9, y, y + 50, s, (x, yy, w) => { g.fillStyle = col; for (const o of [-W, 0, W]) { g.beginPath(); g.ellipse(x + w / 2 + o, yy + 4, 22, 15, 0, Math.PI, 0); g.fill(); } }); break;
    case 'volcano': peaks(far, 130, 70, 3); g.fillStyle = '#ff7a2e'; for (let i = 0; i < 40; i++) g.fillRect(hash(i, 1) * W, hash(i, 2) * 130, 1, 1); peaks(near, 150, 46, 9); break;
    case 'lab': for (let y = 0; y < H; y += 20) r(0, y, W, 1, far); for (let x = 0; x < W; x += 20) r(x, 0, 1, H, far); for (let i = 0; i < 6; i++) { r(20 + i * 80, 30 + hash(i, 1) * 50 | 0, 40, 26, near); r(24 + i * 80, 34 + hash(i, 1) * 50 | 0, 32, 1, far); r(24 + i * 80, 40 + hash(i, 1) * 50 | 0, 20, 1, '#3f7a86'); } break;
    case 'candy': for (let i = 0; i < 9; i++) { g.fillStyle = 'rgba(255,255,255,.5)'; const x = hash(i, 1) * W, y = 14 + hash(i, 2) * 50; for (const [a, b, q] of [[0, 0, 8], [9, 2, 6], [-9, 2, 6]]) { g.beginPath(); g.arc(x + a, y + b, q, 0, 7); g.fill(); } } hills(far, 108, 20, 2); hills(near, 132, 14, 5); break;
    case 'stars': dots(160, '#8fa3d6', 160); dots(24, '#ffffff', 120); g.fillStyle = '#28406e'; g.beginPath(); g.arc(120, 60, 34, 0, 7); g.fill(); g.fillStyle = '#35538a'; g.beginPath(); g.arc(112, 52, 24, 0, 7); g.fill(); r(66, 60, 108, 2, '#6d8bc4'); cols(near, 10, 16, 34, 110, 140, 2, (x, y, w) => { r(x + 4, y - 8, 2, 8, near); r(x + 4, y + 6, 3, 2, '#ffd86b'); }); break;
  }
}
