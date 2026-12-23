// Pointer Events (Maus, Stift, Multi-Touch) und Tastatur. Übersetzt Gesten in Aktionen, kennt keine Spielregeln.
const DEAD = 10, LONG = 250;

export class Input {
  /** api: { cam, ready(), target(sx,sy) , assign(sx,sy), ui } */
  constructor(canvas, api) {
    this.api = api; this.canvas = canvas;
    this.pointers = new Map(); this.keys = new Set(); this.edgeScroll = false; this.hover = null; this.fast = false;
    const on = (t, f, o) => canvas.addEventListener(t, f, o);
    const pos = e => { const r = canvas.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    on('contextmenu', e => e.preventDefault());
    on('pointerdown', e => {
      if (!api.ready()) return;
      e.preventDefault();
      try { canvas.setPointerCapture(e.pointerId); } catch {}
      const [x, y] = pos(e);
      const p = { x, y, x0: x, y0: y, touch: e.pointerType === 'touch', button: e.button, moved: false };
      this.pointers.set(e.pointerId, p);
      if (e.button === 2) this.fast = true;
      if (this.pointers.size > 1) { for (const q of this.pointers.values()) q.moved = true; this.endLoupe(); this.pinch = null; } // zweiter Finger: nie zuweisen
      else if (p.touch) this.timer = setTimeout(() => { if (!p.moved && this.pointers.size === 1) { p.aim = true; this.loupe = [p.x, p.y]; } }, LONG);
    });
    on('pointermove', e => {
      const [x, y] = pos(e), p = this.pointers.get(e.pointerId);
      if (e.pointerType !== 'touch') this.hover = [x, y];
      if (!p) return;
      const dx = x - p.x, dy = y - p.y;
      if (p.aim) { p.x = x; p.y = y; this.loupe = [x, y]; return; }
      if (this.pointers.size === 2) {
        p.x = x; p.y = y;
        const [a, b] = [...this.pointers.values()], d = Math.hypot(a.x - b.x, a.y - b.y), mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
        if (this.pinch) { api.cam.pan(mx - this.pinch.mx, my - this.pinch.my); if (this.pinch.d > 0) api.cam.zoomAt(mx, my, api.cam.zoom * d / this.pinch.d); }
        this.pinch = { d, mx, my };
        return;
      }
      if (!p.moved) {
        if (Math.hypot(x - p.x0, y - p.y0) < DEAD) return;
        p.moved = true; clearTimeout(this.timer);
        p.x = x; p.y = y; return;
      }
      api.cam.pan(dx, dy); p.x = x; p.y = y;
    });
    const up = cancel => e => {
      const p = this.pointers.get(e.pointerId);
      if (!p) return;
      clearTimeout(this.timer);
      this.pointers.delete(e.pointerId); this.pinch = null;
      if (e.button === 2) this.fast = false;
      const aimed = p.aim && this.loupe;
      this.endLoupe();
      if (!cancel && p.button === 0 && (aimed || !p.moved) && api.ready()) api.assign(p.x, p.y);
    };
    on('pointerup', up(false)); on('pointercancel', up(true));
    on('pointerleave', () => { this.hover = null; });
    on('wheel', e => {
      if (!api.ready()) return;
      e.preventDefault();
      const [x, y] = pos(e), u = e.deltaMode === 1 ? 20 : 1;
      if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) api.cam.pan(-e.deltaX * u, 0);
      else api.cam.zoomAt(x, y, api.cam.zoom * Math.exp(-Math.max(-120, Math.min(120, e.deltaY * u)) * .0022));
    }, { passive: false });

    addEventListener('keydown', e => {
      if (e.ctrlKey || e.metaKey || e.altKey || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
      const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      if (k === 'Escape') { if (!e.repeat) api.key('Escape'); return; }
      if (!api.ready()) return;
      if (k === ' ' || k.startsWith('Arrow')) e.preventDefault();
      if (e.shiftKey && (k === 'ArrowLeft' || k === 'ArrowRight')) { api.holdFilter(k === 'ArrowLeft' ? -1 : 1); return; }
      this.keys.add(k);
      if (!e.repeat || '+-='.includes(k)) api.key(k);
    });
    addEventListener('keyup', e => { const k = e.key.length === 1 ? e.key.toLowerCase() : e.key; this.keys.delete(k); if (k === 'Shift' || k.startsWith('Arrow')) api.holdFilter(null); });
    addEventListener('blur', () => { this.keys.clear(); this.fast = false; api.holdFilter(null); });
  }
  endLoupe() { this.loupe = null; for (const p of this.pointers.values()) p.aim = false; }
  /** Position, für die gerade ein Ziel hervorgehoben werden soll. */
  get aimPoint() { return this.loupe || (this.pointers.size && [...this.pointers.values()][0].moved ? null : this.hover); }

  /** Pro Frame: gehaltene Tasten und Rand-Scrolling. */
  update(dt) {
    const { cam } = this.api, k = this.keys, v = 620 * dt;
    let x = (k.has('ArrowLeft') || k.has('a') ? 1 : 0) - (k.has('ArrowRight') || k.has('d') ? 1 : 0);
    const y = (k.has('ArrowUp') || k.has('w') ? 1 : 0) - (k.has('ArrowDown') ? 1 : 0);
    if (this.edgeScroll && this.hover && ![...this.pointers.values()].some(p => p.moved)) {
      const s = this.fast ? 2.5 : 1;
      if (this.hover[0] < 24) x = s; else if (this.hover[0] > cam.vw - 24) x = -s;
    }
    if (x || y) cam.pan(x * v, y * v);
    if (k.has('e')) cam.zoomBy(1 + 1.8 * dt);
    if (k.has('q')) cam.zoomBy(1 / (1 + 1.8 * dt));
  }
}
