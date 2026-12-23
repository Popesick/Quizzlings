// Deterministische Spiellogik mit fester Tickrate. Kennt weder DOM noch Zeichnen; meldet Ereignisse über sim.events.
import { Terrain, HAZARD, EXIT } from './terrain.js';

export const TPS = 20;
export const SKILLS = ['climber', 'floater', 'bomber', 'blocker', 'builder', 'basher', 'miner', 'digger'];
export const SAFE_FALL = 63, STEP_UP = 6, STEP_DOWN = 3, BRICKS = 12;
/** Krater der Bomber in Vorlagenleveln: halbe Breite je Zeile, von 7 Pixel über bis 5 Pixel unter den Füßen. */
const BLAST = [3, 4, 5, 5, 6, 6, 6, 6, 5, 5, 4, 4, 3];
const GROUND = new Set(['WALKER', 'BUILDER', 'BASHER', 'MINER', 'DIGGER', 'SHRUG']);
const WORKING = new Set(['BUILDER', 'BASHER', 'MINER', 'DIGGER']);
const TURNABLE = new Set(['WALKER', 'BUILDER', 'BASHER', 'MINER']);
const GONE = new Set(['OHNO', 'SPLATTER', 'DROWNING', 'EXITING']);
const HEAD = 10;

export const spawnInterval = rr => Math.max(4, Math.round(53 - rr * .49));

export class Simulation {
  constructor(map, level, seed = 1, headless = false) {
    this.map = map;
    this.level = level;
    this.terrain = new Terrain(map, headless);
    if (level.bricks) this.terrain.stairs(level.bricks);
    this.skills = { ...level.skills };
    this.rr = level.startReleaseRate;
    this.list = [];
    this.tick = 0;
    this.timeLeft = level.timeLimitSec * TPS;
    this.spawned = 0;
    this.total = level.totalQuizzlings;
    this.toSpawn = this.total;
    this.saved = 0;
    this.lost = 0;
    this.nextSpawn = 45;
    this.doorOpen = 0;
    this.nuked = false;
    this.over = false;
    this.events = [];
    this.seed = seed;
    this.gems = (map.gems || []).map(g => ({ ...g })); // Diamanten, die noch liegen
    this.gemTotal = this.gems.length;
  }

  /** Unabhängige Kopie ohne Bilddaten, für den Löser. */
  clone() {
    const s = Object.assign(Object.create(Simulation.prototype), this);
    s.terrain = this.terrain.clone(); s.skills = { ...this.skills }; s.list = this.list.map(q => ({ ...q })); s.gems = this.gems.slice(); s.events = [];
    return s;
  }

  /** Diamanten einsammeln. Karten ohne Ausgang sind geschafft, sobald alle eingesammelt sind: Wer noch da ist, gilt als gerettet. */
  collect(q) {
    const n = this.gems.length;
    this.gems = this.gems.filter(g => Math.abs(g.x - q.x) > 6 || g.y < q.y - 14 || g.y > q.y + 4);
    if (this.gems.length === n) return;
    this.emit('gem', q);
    if (!this.gems.length && !this.map.exits.length) { this.toSpawn = 0; for (const o of this.list) if (!GONE.has(o.state)) { this.set(o, 'EXITING'); this.emit('exit', o); } }
  }

  random() { this.seed = Math.imul(this.seed ^ this.seed >>> 15, 1 | this.seed) + 0x6D2B79F5 | 0; return ((this.seed ^ this.seed >>> 14) >>> 0) / 4294967296; }
  emit(type, q, extra) { this.events.push({ type, x: q?.x, y: q?.y, ...extra }); }
  get active() { let n = 0; for (const q of this.list) if (!GONE.has(q.state)) n++; return n; }

  setRate(v) { this.rr = Math.max(this.level.minReleaseRate, Math.min(99, v)); this.nextSpawn = Math.min(this.nextSpawn, spawnInterval(this.rr)); }

  nuke() {
    if (this.nuked || this.over) return;
    this.nuked = true;
    this.toSpawn = 0;
    for (const q of this.list) if (!GONE.has(q.state)) q.bomberTicks = 35 + Math.floor(this.random() * 15);
    this.emit('nuke');
  }

  // ---------- Skill-Zuweisung ----------
  canAssign(q, skill) {
    if (GONE.has(q.state) || q.gone) return false;
    switch (skill) {
      case 'climber': return !q.isClimber && q.state !== 'BLOCKER';
      case 'floater': return !q.isFloater && q.state !== 'BLOCKER';
      case 'bomber': return !q.bomberTicks;
      case 'blocker': return GROUND.has(q.state) && !this.list.some(b => b.state === 'BLOCKER' && Math.abs(b.x - q.x) < 9 && Math.abs(b.y - q.y) < 10);
      case 'builder': return GROUND.has(q.state) && (q.state !== 'BUILDER' || q.actionCount <= 3);
      default: return GROUND.has(q.state) && q.state !== skill.toUpperCase();
    }
  }

  assign(q, skill) {
    if (this.over || !(this.skills[skill] > 0) || !this.canAssign(q, skill)) return false;
    this.skills[skill]--;
    if (skill === 'climber') q.isClimber = true;
    else if (skill === 'floater') q.isFloater = true;
    else if (skill === 'bomber') q.bomberTicks = 5 * TPS;
    else if (skill === 'builder' && q.state === 'BUILDER') q.actionCount += BRICKS;
    else { this.set(q, skill.toUpperCase()); if (skill === 'builder') q.actionCount = BRICKS; }
    this.emit('assign', q, { skill });
    return true;
  }

  set(q, state) { q.state = state; q.animTick = 0; q.actionCount = 0; if (state === 'FALLER') q.fallDist = 0; }

  // ---------- Tick ----------
  step() {
    if (this.over) return;
    this.tick++;
    this.timeLeft--;
    if (this.tick === 12) this.emit('letsgo');
    if (this.tick > 20 && this.doorOpen < 10) this.doorOpen++;
    if (this.toSpawn > 0 && --this.nextSpawn <= 0) this.spawn();
    this.blockers = this.list.filter(q => q.state === 'BLOCKER');
    for (const q of this.list) { q.px = q.x; q.py = q.y; this.update(q); }
    if (this.list.some(q => q.gone)) this.list = this.list.filter(q => !q.gone);
    if (this.timeLeft <= 0 || (this.toSpawn <= 0 && !this.list.length)) {
      // Sammelkarten ohne Ausgang: Bei Zeitablauf reicht die Hälfte der Diamanten, damit die Überlebenden zählen
      if (!this.map.exits.length && this.gemTotal && this.gems.length * 2 <= this.gemTotal && !this.nuked) this.saved += this.list.filter(q => !GONE.has(q.state)).length;
      this.over = true; this.emit('over'); }
  }

  spawn() {
    const doors = this.map.trapdoors, d = doors[this.spawned % doors.length];
    this.list.push({ id: this.spawned, x: d.x, y: d.y + 6, px: d.x, py: d.y + 6, dir: d.dir || 1, state: 'FALLER', fallDist: 0, isClimber: false, isFloater: false, bomberTicks: 0, actionCount: 0, animTick: 0 });
    this.spawned++;
    this.toSpawn--;
    this.nextSpawn = spawnInterval(this.rr);
  }

  lose(q) { q.gone = true; this.lost++; }

  update(q) {
    q.animTick++;
    const t = this.terrain;
    if (q.bomberTicks > 0 && !GONE.has(q.state)) {
      if (--q.bomberTicks === 0) {
        if (q.state === 'FALLER' || q.state === 'FLOATER' || q.state === 'CLIMBER') return this.explode(q);
        this.set(q, 'OHNO');
        this.emit('ohno', q);
      }
    }
    if (TURNABLE.has(q.state)) for (const b of this.blockers) {
      if (b === q || b.state !== 'BLOCKER' || Math.abs(b.x - q.x) > 6 || Math.abs(b.y - q.y) > HEAD) continue;
      if (q.x < b.x && q.dir > 0) q.dir = -1; else if (q.x > b.x && q.dir < 0) q.dir = 1;
    }
    this[q.state](q, t);
    if (q.gone || GONE.has(q.state)) return;
    if (q.y >= t.h) { this.emit('fallout', q); return this.lose(q); }
    if (this.gems.length) { this.collect(q); if (q.state === 'EXITING') return; }
    const tr = t.trigger(q.x, q.y - 1);
    if (tr === HAZARD) { this.set(q, 'DROWNING'); this.emit('splash', q, { hazard: this.hazardAt(q.x, q.y - 1) }); }
    else if (tr === EXIT && q.state !== 'FALLER' && q.state !== 'FLOATER' && q.state !== 'BLOCKER') { this.set(q, 'EXITING'); this.emit('exit', q); }
  }
  hazardAt(x, y) { return (this.map.hazards || []).find(z => x >= z.x && x < z.x + z.w && y >= z.y && y < z.y + z.h)?.type; }

  /** Höhe des Hindernisses in Spalte x über Fußhöhe y (max. STEP_UP + 1). */
  rise(x, y) { let h = 0; while (h <= STEP_UP && this.terrain.solid(x, y - 1 - h)) h++; return h; }

  WALKER(q, t) {
    const nx = q.x + q.dir;
    if (nx < 0 || nx >= t.w) { q.dir = -q.dir; return; }
    const h = this.rise(nx, q.y);
    if (h > STEP_UP) { if (q.isClimber) this.set(q, 'CLIMBER'); else q.dir = -q.dir; return; }
    q.x = nx;
    if (h) { q.y -= h; return; }
    this.settle(q);
  }
  /** Boden suchen: bis STEP_DOWN absteigen, sonst fallen. */
  settle(q) {
    for (let d = 0; d <= STEP_DOWN; d++) if (this.terrain.solid(q.x, q.y + d)) { q.y += d; return true; }
    this.set(q, 'FALLER');
    return false;
  }

  FALLER(q, t) {
    for (let i = 0; i < 3; i++) {
      if (t.solid(q.x, q.y)) return this.land(q);
      q.y++; q.fallDist++;
      if (q.y >= t.h || t.trigger(q.x, q.y - 1) === HAZARD) return;
      if (q.isFloater && q.fallDist >= 16) return this.set(q, 'FLOATER');
    }
    if (t.solid(q.x, q.y)) this.land(q);
  }
  land(q) {
    if (q.fallDist > (this.level.safeFall || SAFE_FALL)) { this.set(q, 'SPLATTER'); this.emit('splat', q); } else this.set(q, 'WALKER');
  }
  FLOATER(q, t) {
    for (let i = 0; i < (q.animTick & 1 ? 1 : 2); i++) {
      if (t.solid(q.x, q.y)) return this.set(q, 'WALKER');
      q.y++;
      if (q.y >= t.h || t.trigger(q.x, q.y - 1) === HAZARD) return;
    }
    if (t.solid(q.x, q.y)) this.set(q, 'WALKER');
  }

  CLIMBER(q, t) {
    if (q.animTick & 1) return;
    if (!t.solid(q.x + q.dir, q.y - 1)) { q.x += q.dir; return this.set(q, 'WALKER'); } // oben (oder Wand weg)
    if (t.solid(q.x, q.y - HEAD) || q.y <= 4) { q.dir = -q.dir; return this.set(q, 'FALLER'); }
    q.y--;
  }

  BLOCKER(q, t) { if (!t.solid(q.x, q.y) && !t.solid(q.x - 1, q.y) && !t.solid(q.x + 1, q.y)) this.set(q, 'FALLER'); }

  BUILDER(q, t) {
    if (!t.solid(q.x, q.y)) { this.settle(q); if (q.state !== 'BUILDER') return; }
    if (q.animTick % 12) return;
    t.brick(q.x, q.y - 1, q.dir);
    q.actionCount--;
    this.emit(q.actionCount < 3 ? 'brickwarn' : 'brick', q);
    const y = q.y - 1;
    for (let i = 1; i <= 2; i++) {
      const x = q.x + q.dir, h = x < 0 || x >= t.w ? 99 : this.rise(x, y);
      if (h > STEP_UP || (h === 0 && t.solid(x, y - HEAD + 1))) { q.y = y; q.dir = -q.dir; return this.set(q, 'WALKER'); }
      q.x = x;
      if (h) { q.y = y - h; return this.set(q, 'WALKER'); } // Anschluss an begehbares Gelände
    }
    q.y = y;
    if (q.actionCount <= 0) this.set(q, 'SHRUG');
  }
  SHRUG(q) { if (!this.settle(q)) return; if (q.animTick >= 12) this.set(q, 'WALKER'); }

  BASHER(q, t) {
    if (!t.solid(q.x, q.y) && !this.settle(q)) return;
    if (q.animTick % 3) return;
    const d = q.dir, x = q.x, y = q.y;
    if (!t.countSolid(x + d, y - 8, x + 8 * d, y - 2)) return this.set(q, 'WALKER');
    if (t.countHard(x + d, y - 9, x + 4 * d, y - 1, d) > 9) { this.emit('clink', q); return this.set(q, 'WALKER'); }
    let n = 0;
    for (let r = 1; r <= 9; r++) n += t.clearRect(x, y - r, x + d * (r > 2 && r < 8 ? 6 : r === 1 || r === 9 ? 4 : 5), y - r, d);
    if (n) this.emit('dig', { x: x + 4 * d, y: y - 5 });
    const h = this.rise(x + d, y);
    if (h > STEP_UP) { this.emit('clink', q); return this.set(q, 'WALKER'); }
    q.x += d;
    q.y -= h;
    this.settle(q);
  }

  MINER(q, t) {
    if (!t.solid(q.x, q.y) && !this.settle(q)) return;
    const flat = !!this.level.safeFall; // Vorlagenlevel: Stollen 2 vor, 1 tief wie im Original
    if (q.animTick % (flat ? 7 : 5)) return;
    const d = q.dir, nx = q.x + (flat ? 2 : 1) * d, ny = q.y + 1;
    if (t.countHard(nx, ny - 9, nx + 3 * d, ny - 1, d)) { this.emit('clink', q); return this.set(q, 'WALKER'); }
    if (t.clearRect(q.x, ny - 10, nx + 3 * d, ny - 1, d)) this.emit('dig', { x: nx + 2 * d, y: ny - 3 });
    q.x = nx; q.y = ny;
    if (!t.solid(nx, ny)) this.set(q, 'FALLER');
  }

  DIGGER(q, t) {
    const { x, y } = q;
    if (!t.countSolid(x - 4, y, x + 4, y)) return this.set(q, 'FALLER');
    if (q.animTick % 4) return;
    if (t.countHard(x - 2, y, x + 2, y, 0) > 1) { this.emit('clink', q); return this.set(q, 'WALKER'); }
    if (t.clearRect(x - 4, y - 2, x + 4, y, 0)) this.emit('dig', { x, y });
    q.y++;
  }

  OHNO(q, t) {
    for (let i = 0; i < 3 && !t.solid(q.x, q.y); i++) q.y++;
    if (q.y >= t.h) return this.lose(q);
    if (q.animTick >= 16) this.explode(q);
  }
  explode(q) {
    if (this.level.safeFall) BLAST.forEach((h, i) => this.terrain.clearRect(q.x - 2 * h, q.y - 7 + i, q.x + 2 * h + 1, q.y - 7 + i));
    else this.terrain.crater(q.x, q.y - 4, 8, 12);
    this.emit('boom', q); this.lose(q); }
  SPLATTER(q) { if (q.animTick >= 14) this.lose(q); }
  DROWNING(q) { if (q.animTick >= 18) this.lose(q); }
  EXITING(q) { if (q.animTick >= 12) { q.gone = true; this.saved++; } }

  // ---------- Zielerfassung ----------
  /** Rangfolge: annehmbar → arbeitet gerade → Richtung am Gruppenrand → Abstand. */
  pick(wx, wy, radius, skill, filter = 0) {
    const c = [];
    for (const q of this.list) {
      const dist = Math.hypot(q.x + .5 - wx, q.y - 5 - wy);
      if (dist <= radius && (!filter || q.dir === filter) && this.canAssign(q, skill)) c.push({ q, dist });
    }
    if (c.length < 2) return c[0]?.q || null;
    const off = wx - c.reduce((s, e) => s + e.q.x + .5, 0) / c.length;
    const want = off > 1 ? -1 : off < -1 ? 1 : 0;
    const rank = e => (WORKING.has(e.q.state) ? 0 : 2) + (want && e.q.dir !== want ? 1 : 0);
    c.sort((a, b) => rank(a) - rank(b) || a.dist - b.dist);
    return c[0].q;
  }
}

/** 0 = nicht bestanden, 1/2/3 = Bronze/Silber/Gold */
export const medal = (level, saved, gemsLeft = 0) => saved >= level.saveGold && !gemsLeft ? 3 : saved >= level.saveSilver ? 2 : saved >= level.saveBronze ? 1 : 0;
