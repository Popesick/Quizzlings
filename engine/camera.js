// Kamera: camX/camY (Welt, oben links) und zoom (Logikpixel → CSS-Pixel).
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export class Camera {
  constructor() { this.x = 0; this.y = 0; this.zoom = 1; this.vw = 1; this.vh = 1; this.w = 1; this.h = 1; }
  setLevel(w, h) { this.w = w; this.h = h; this.limits(); this.zoom = this.base; this.clampPos(); }
  resize(vw, vh) {
    const rel = this.zoom / (this.base || 1), cx = this.x + this.vw / this.zoom / 2, cy = this.y + this.vh / this.zoom / 2;
    this.vw = Math.max(1, vw); this.vh = Math.max(1, vh);
    this.limits();
    this.zoom = clamp(this.base * rel, this.min, this.max);
    this.x = cx - this.vw / this.zoom / 2; this.y = cy - this.vh / this.zoom / 2;
    this.clampPos();
  }
  limits() {
    this.base = this.vh / this.h;
    this.min = Math.min(this.base, this.vw / this.w);
    this.max = this.base * 4;
  }
  clampPos() {
    const vw = this.vw / this.zoom, vh = this.vh / this.zoom;
    this.x = this.w <= vw ? (this.w - vw) / 2 : clamp(this.x, 0, this.w - vw);
    this.y = this.h <= vh ? (this.h - vh) / 2 : clamp(this.y, 0, this.h - vh);
  }
  toWorld(sx, sy) { return [sx / this.zoom + this.x, sy / this.zoom + this.y]; }
  toScreen(wx, wy) { return [(wx - this.x) * this.zoom, (wy - this.y) * this.zoom]; }
  /** Zoom um einen Bildschirmpunkt: der Weltpunkt darunter bleibt stehen. */
  zoomAt(sx, sy, z) {
    const [bx, by] = this.toWorld(sx, sy);
    this.zoom = clamp(z, this.min, this.max);
    this.x = bx - sx / this.zoom; this.y = by - sy / this.zoom;
    this.clampPos();
  }
  zoomBy(f) { this.zoomAt(this.vw / 2, this.vh / 2, this.zoom * f); }
  pan(dx, dy) { this.x -= dx / this.zoom; this.y -= dy / this.zoom; this.clampPos(); }
  centerOn(wx, wy = this.y + this.vh / this.zoom / 2) { this.x = wx - this.vw / this.zoom / 2; this.y = wy - this.vh / this.zoom / 2; this.clampPos(); }
  /** Fit-Taste: Fit-Height → 2x → Gesamtübersicht → … */
  cycle() {
    const near = z => Math.abs(this.zoom - z) < .01 * z;
    const z = near(this.base) ? this.base * 2 : near(this.base * 2) && this.min < this.base * .99 ? this.min : this.base;
    this.zoomAt(this.vw / 2, this.vh / 2, z);
  }
}
