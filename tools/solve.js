// Sucht für ein Level einen Lösungsweg: Bestensuche mit der echten Simulation und der ganzen Gruppe.
// Ein „Held“ bekommt die Skills; Strategien legen fest, wie die Nachfolgenden aufgehalten werden.
import { Simulation, SKILLS, spawnInterval } from '../engine/simulation.js';
import { Terrain, HAZARD } from '../engine/terrain.js';
const GONE = new Set(['OHNO', 'SPLATTER', 'DROWNING', 'EXITING']);
const G = 4;

class Heap { constructor() { this.a = []; } get size() { return this.a.length; }
  push(p, v) { const a = this.a; a.push([p, v]); let i = a.length - 1; while (i) { const j = i - 1 >> 1; if (a[j][0] <= p) break; a[i] = a[j]; i = j; } a[i] = [p, v]; }
  pop() { const a = this.a, r = a[0], e = a.pop(); if (a.length) { let i = 0; for (;;) { let j = 2 * i + 1; if (j >= a.length) break; if (j + 1 < a.length && a[j + 1][0] < a[j][0]) j++; if (a[j][0] >= e[0]) break; a[i] = a[j]; i = j; } a[i] = e; } return r[1]; } }

/** Entfernungsfeld zum Ziel (rückwärts), gewichtet danach, was mit den vorhandenen Skills machbar ist. */
export function field(map, skills, goals, climb, bricks) {
  const t = new Terrain(map, true); if (bricks) t.stairs(bricks);
  const W = Math.ceil(t.w / G), H = Math.ceil(t.h / G), D = new Float64Array(W * H).fill(1e9);
  const kind = new Uint8Array(W * H), hz = new Uint8Array(W * H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let d = 0, s = 0, z = 0; for (let j = 0; j < G; j++) for (let i = 0; i < G; i++) { const m = t.at(x * G + i, y * G + j); if (m === 2) s++; else if (m) d++; if (t.trigger(x * G + i, y * G + j) === HAZARD) z++; } kind[y * W + x] = s > 4 ? 2 : d > 7 ? 1 : 0; hz[y * W + x] = z > 3 ? 1 : 0; }
  const dig = skills.basher + skills.miner + skills.digger, build = skills.builder;
  const near = (x, y) => { for (let j = 1; j <= 3; j++) if (y + j >= H || kind[(y + j) * W + x]) return y + j < H; return false; };
  const wall = (x, y) => (x > 0 && kind[y * W + x - 1]) || (x < W - 1 && kind[y * W + x + 1]);
  const h = new Heap();
  for (const [x, y] of goals) { const k = Math.min(H - 1, (y - 2) / G | 0) * W + (x / G | 0); D[k] = 0; h.push(0, k); }
  while (h.size) {
    const top = h.a[0]; h.pop();
    const [d, k] = top;
    if (d > D[k]) continue;
    const x = k % W, y = k / W | 0;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { // Vorgänger p → k
      const px = x + dx, py = y + dy;
      if (px < 0 || py < 0 || px >= W || py >= H) continue;
      const p = py * W + px;
      let c = kind[k] === 2 ? 500 : kind[k] === 1 ? (dig ? 2.5 : skills.bomber ? 8 : 40) : 1;
      if (hz[k]) c += 100;
      if (dy === 1 && kind[k] === 0) c += climb && wall(px, py) ? .5 : near(px, py) && near(x, y) ? 1 : build ? 2.5 : 25; // nach oben
      if (dy === 0 && !near(x, y) && kind[k] === 0) c += build ? 1 : 8;
      if (d + c < D[p]) { D[p] = d + c; h.push(d + c, p); }
    }
  }
  return (x, y) => D[Math.max(0, Math.min(H - 1, (y - 3) / G | 0)) * W + Math.max(0, Math.min(W - 1, x / G | 0))] * G;
}

export function replay(map, level, plan, each) {
  const sim = new Simulation(map, level, 1, true);
  let i = 0, bad = 0;
  while (!sim.over) {
    while (i < plan.length && plan[i][0] <= sim.tick) { const [, id, sk] = plan[i++]; if (sk === 'rate') { sim.setRate(id); continue; } const q = sim.list.find(q => q.id === id); if (!q || !sim.assign(q, sk)) bad++; }
    sim.step(); each?.(sim); sim.events.length = 0;
  }
  return { saved: sim.saved, lost: sim.lost, ticks: sim.tick, bad, gems: sim.gems.length };
}

export function solve(map, level, { nodes = 15000, ms = 60000, goal = level.saveGold, log } = {}) {
  const t0 = Date.now(), S = level.skills, N = level.totalQuizzlings, gemsOnly = !map.exits.length;
  const idle = replay(map, level, []);
  let best = { saved: idle.saved, plan: [], how: 'ohne Eingriff' };
  if (best.saved >= goal) return best;
  const strategies = [];
  const digs = S.basher + S.miner + S.digger + S.builder;
  const blocks = S.blocker ? [null, { mode: 'work', gap: 10 }, { mode: 'drop', gap: 30 }, { mode: 'drop2', gap: 24 }, { mode: 'work', gap: 40 }, { mode: 'drop2', gap: 60 }] : [null];
  for (const block of blocks) for (const climb of S.climber ? (S.climber >= N ? [2, 0, 1] : [0, 1]) : [0]) strategies.push({ block, climb });
  if (S.bomber && !digs) strategies.reverse();
  if (!gemsOnly) { best = team(map, level, strategies, { ms: ms * (S.blocker ? .45 : .3), goal, best, log }); if (best.saved >= goal) return best; }
  strategies.length = 0;
  for (const heroBlock of S.blocker ? [1, 0] : [0]) for (const climb of S.climber ? (S.climber >= N ? [2, 0, 1] : [0, 1]) : [0]) strategies.push({ block: null, climb, heroBlock, cost: 20 });
  const fields = [0, 1].map(c => S.climber || !c ? (gemsOnly ? null : field(map, S, map.exits.map(e => [e.x, e.y]), c, level.bricks)) : null);
  const gemF = gemsOnly ? map.gems.map(g => ({ g, f: field(map, S, [[g.x, g.y + 6]], 0, level.bricks) })) : null;

  for (let r = 0; r < strategies.length; r++) {
    const st = strategies[r], left = ms - (Date.now() - t0);
    if (left < 0) break;
    const until = Date.now() + left / (strategies.length - r), H = fields[st.climb ? 1 : 0];
    const h = (s, q) => gemsOnly ? s.gems.length * 600 + Math.min(...gemF.filter(e => s.gems.includes(e.g) || s.gems.some(x => x.x === e.g.x && x.y === e.g.y)).map(e => e.f(q.x, q.y))) : H(q.x, q.y);
    const res = search(map, level, st, h, nodes, until, goal, best, gemsOnly);
    if (res) { best = { ...res, how: JSON.stringify({ b: st.block, c: st.climb }) }; log?.(`  ${JSON.stringify(st)} → ${best.saved}`); if (best.saved >= goal) break; }
  }
  best.near = strategies.map(s => s.near && { ...s.near, plan: undefined, b: s.block, c: s.climb }).filter(Boolean);
  return best;
}

/** Kommt nach dem Helden noch ein ganz normaler Quizzling von der Falltür zum Ausgang? */
function follows(end, door, S, N) {
  const s = end.clone(), q = { id: 9999, x: door.x, y: door.y + 6, px: door.x, py: door.y + 6, dir: door.dir || 1, state: 'FALLER', fallDist: 0, isClimber: S.climber >= N, isFloater: S.floater >= N, bomberTicks: 0, actionCount: 0, animTick: 0 };
  s.list = [q]; s.over = false; s.toSpawn = 1; s.nextSpawn = 1e9; s.timeLeft = 1e9;
  for (let i = 0; i < 5000; i++) { s.step(); s.events.length = 0; if (q.state === 'EXITING') return true; if (q.gone || q.state === 'DROWNING' || q.state === 'SPLATTER') return false; }
  return false;
}

/** Erst Wege für einen Einzelnen suchen, dann ausprobieren, wer sie wann geht und wo Blocker die Gruppe halten. */
function team(map, level, strategies, { ms, goal, best, log }) {
  const t0 = Date.now(), S = level.skills, N = level.totalQuizzlings, doors = map.trapdoors, gap = spawnInterval(level.startReleaseRate);
  const solo = { ...level, totalQuizzlings: 1, skills: { ...S, blocker: 0 } }, routes = doors.map(() => []);
  const climbs = S.climber >= N ? [2, 0, 1] : S.climber ? [0, 1] : [0];
  let seed = 7; const rnd = n => { seed = Math.imul(seed ^ seed >>> 15, 2246822519) + 3266489917 | 0; return ((seed ^ seed >>> 13) >>> 0) % n; };
  const run = c => { // c: { legs: [{ door, r, nth }], blocks: [{ x, dir, after }], bomb, climbAll }
    const s = new Simulation(map, level, 1, true), plan = [], ev = [];
    for (const l of c.legs) { const id = l.door + l.nth * doors.length; for (const [t, , sk] of l.r.plan) ev.push([t + id * gap, id, sk]); }
    ev.sort((a, b) => a[0] - b[0]);
    const heroes = new Set(ev.map(e => e[1])), pend = c.blocks.slice(), bl = []; let i = 0, done = 0, bad = 0, alive = 0;
    const act = (q, sk) => { if (s.assign(q, sk)) { plan.push([s.tick, q.id, sk]); return true; } return false; };
    while (!s.over) {
      while (i < ev.length && ev[i][0] <= s.tick) { const [, id, sk] = ev[i++], q = s.list.find(q => q.id === id); if (!q || !act(q, sk)) { if (q && sk === 'floater' && q.isFloater || q && sk === 'climber' && q.isClimber) continue; bad++; } }
      if (c.fast && done && s.tick === done + 1 && s.rr < 99) { s.setRate(99); plan.push([s.tick, 99, 'rate']); }
      for (const q of s.list) {
        if (q.state === 'FALLER' && !q.isFloater && s.skills.floater && q.fallDist > 44) { let g = false; for (let d = 0; d <= (s.level.safeFall || 63) - 3 - q.fallDist; d++) if (s.terrain.solid(q.x, q.y + d)) { g = true; break; } if (!g) act(q, 'floater'); }
        if (q.state !== 'WALKER') continue;
        if (c.climbAll && !q.isClimber && s.skills.climber) act(q, 'climber');
        if (pend.length && !heroes.has(q.id)) for (let k = 0; k < pend.length; k++) { const b = pend[k]; if (q.dir === b.dir && q.id >= b.after && Math.abs(q.x - b.x) < 2 && (b.free || Math.abs(q.y - b.y) < 30) && act(q, 'blocker')) { bl.push(q.id); pend.splice(k, 1); break; } }
      }
      if (!done && i >= ev.length && (c.legs.every(l => !l.r.end || s.tick >= l.r.end + (l.door + l.nth * doors.length) * gap - 60)) && ![...heroes].some(id => { const q = s.list.find(q => q.id === id); return q && !GONE.has(q.state) && q.state !== 'WALKER' && q.state !== 'FALLER'; })) { done = s.tick; alive = N - s.lost; }
      if (done && c.bomb >= 0 && s.tick >= done + c.bomb && bl.length) { const id = bl.pop(), q = s.list.find(q => q.id === id); if (q && s.skills.bomber) act(q, 'bomber'); }
      if (N - s.lost <= Math.max(best.saved, level.saveBronze - 1)) break;
      s.step(); s.events.length = 0;
    }
    if (s.over && s.saved > best.saved) { best = { saved: s.saved, plan, how: `Weg${c.legs.map(l => `#${l.door + l.nth * doors.length}`)} Blocker ${c.blocks.length}` }; log?.(best.how, best.saved); }
    return s.over ? s.saved * 10 + alive : alive + s.tick / 1e4;
  };
  const top = [];
  const consider = legs => {
    let b = 0;
    for (const nth of [0, 1, 3]) for (const climbAll of climbs[0] === 2 ? [1, 0] : [0]) { b = Math.max(b, run({ legs: legs.map(l => ({ ...l, nth })), blocks: [], bomb: -1, climbAll, fast: spawnInterval(level.startReleaseRate) * N > level.timeLimitSec * 14 })); if (best.saved >= goal) return; }
    b += legs.filter(l => l.r.walk).length * 1000 - Math.max(...legs.map(l => (l.r.plan.at(-1)?.[0] || 0) + 60 * l.r.plan.length)) / 40; top.push({ legs, b }); top.sort((x, y) => y.b - x.b || x.legs.reduce((s, l) => s + l.r.plan.length, 0) - y.legs.reduce((s, l) => s + l.r.plan.length, 0)); if (top.length > 16) top.length = 16;
  };
  doors.forEach((d, k) => {
    const m1 = { ...map, trapdoors: [d] };
    for (const [climb, cost] of climbs.flatMap(c => [[c, 60], [c, 15]])) {
      if (best.saved >= goal) return;
      const f = field(map, S, map.exits.map(e => [e.x, e.y]), climb ? 1 : 0, level.bricks), until = Date.now() + ms * .4 / doors.length / climbs.length / 2;
      const st = { block: null, climb, cost, noFloat: climb === 0 && S.floater < N };
      search(m1, solo, st, (s, q) => f(q.x, q.y), 1e6, until, 99, { saved: -1 }, false, (plan, end) => {
        const walk = follows(end, d, S, N);
        if (routes[k].filter(r => r.cost === cost && !r.walk === !walk).length > (walk ? 40 : 10)) return;
        if (walk) best.walk = (best.walk || 0) + 1;
        const r = { plan, path: [], walk, cost, end: end.tick };
        replay(m1, solo, plan, s => { const q = s.list[0]; if (q && q.state === 'WALKER' && s.tick % 4 === 0) r.path.push([q.x, q.y, q.dir]); });
        routes[k].push(r);
        if (doors.length === 1 && Date.now() < t0 + ms) consider([{ door: 0, r }]);
      });
    }
  });
  if (best.saved >= goal) return best;
  if (doors.length > 1) {
    for (let i = 0; i < 60 && best.saved < goal && Date.now() < t0 + ms; i++) {
      const legs = []; routes.forEach((r, door) => { if (r.length && rnd(4)) legs.push({ door, r: r[i < 4 ? Math.min(i, r.length - 1) : rnd(r.length)] }); });
      if (legs.length) consider(legs);
    }
  }
  // Zufällige Aufstellungen, die besten Wege zuerst
  if (S.blocker >= 2 * doors.length) for (const t of top.slice(0, 5)) for (const nth of [0, 2]) for (const a of [24, 45, 70]) for (const b of [24, 45, 70]) for (const bomb of [0, 200]) {
    if (best.saved >= goal || Date.now() > t0 + ms * .7) break;
    run({ legs: t.legs.map(l => ({ ...l, nth })), blocks: doors.flatMap(d => [{ x: d.x + a, y: 0, dir: 1, after: 0, free: true, near: 1 }, { x: d.x - b, y: 0, dir: -1, after: 0, free: true, near: 1 }]), bomb, climbAll: 0 });
  }
  let cur = null, curV = -1, idleN = 0;
  while (S.blocker && top.length && best.saved < goal && Date.now() < t0 + ms) {
    let c;
    const spot = r => { if (rnd(2)) { const d = doors[rnd(doors.length)], sd = rnd(2) ? 1 : -1; return { x: d.x + sd * (8 + rnd(70)), y: d.y + 40, dir: sd, after: 1 + rnd(4), free: true }; } const p = r.path[rnd(Math.max(1, Math.min(r.path.length, 4 + rnd(60))))] || [map.trapdoors[0].x, map.trapdoors[0].y + 20, 1], off = rnd(3) ? 0 : rnd(80) - 40; return { x: p[0] + off, y: p[1], dir: rnd(4) ? p[2] : -p[2], after: 1 + rnd(4) }; };
    if (cur && rnd(3)) { c = { ...cur, blocks: cur.blocks.map(b => ({ ...b })) }; const m = rnd(5), b = c.blocks[rnd(c.blocks.length)]; if (b && m < 2) b.x += rnd(17) - 8; else if (b && m === 2) b.after = 1 + rnd(5); else if (m === 3) c.legs = c.legs.map(l => ({ ...l, nth: rnd(4) })); else c.bomb = [-1, 0, 60, 200, 400][rnd(5)]; }
    else { const t = top[rnd(rnd(top.length) + 1)]; c = { legs: t.legs.map(l => ({ ...l, nth: rnd(3) })), blocks: Array.from({ length: Math.min(S.blocker, 1 + rnd(doors.length > 1 ? 4 : 3)) }, () => spot(t.legs[rnd(t.legs.length)].r)), bomb: [-1, 0, 60, 200][rnd(4)], climbAll: 0, fast: !rnd(4) }; }
    const v = run(c); if (v > curV) idleN = 0; if (v >= curV) { cur = c; curV = v; } else if (++idleN > 120) { cur = null; curV = -1; idleN = 0; }
  }
  best.routes = routes.map(r => r.length + '/' + r.filter(e => e.walk).length);
  return best;
}

export function search(map, level, st, h, nodes, until, goal, best, gemsOnly, onSolo) {
  const N = level.totalQuizzlings, root = { s: new Simulation(map, level, 1, true), hero: 0, plan: null, blk: st.block ? 0 : 9, b: [] };
  const open = new Heap(), seen = new Map();
  let ex = 0;
  const near = (st.near = { h: 1e12 });
  const floor = onSolo ? -1 : Math.max(0, Math.min(level.saveBronze, goal) - 1); // unter Bronze lohnt kein Weg
  let found = null, bestSaved = onSolo ? best.saved : Math.max(best.saved, floor), n = 0;
  const planOf = p => { const a = []; for (; p; p = p.up) a.push(p.a); return a.reverse(); };
  const act = (nd, q, sk) => { if (!nd.s.assign(q, sk)) return false; nd.plan = { a: [nd.s.tick, q.id, sk], up: nd.plan }; return true; };
  // Reflexe, die in jedem Tick für alle gelten
  const reflex = nd => {
    const s = nd.s;
    for (const q of s.list) {
      if (q.state === 'FALLER' && !q.isFloater && s.skills.floater && !st.noFloat && q.fallDist > 44) { let g = false; for (let d = 0; d <= (s.level.safeFall || 63) - 3 - q.fallDist; d++) if (s.terrain.solid(q.x, q.y + d)) { g = true; break; } if (!g) act(nd, q, 'floater'); }
      if (st.climb === 2 && !q.isClimber && s.skills.climber && q.state === 'WALKER') act(nd, q, 'climber');
    }
    if (nd.blk < 2 && s.skills.blocker) {
      const hero = s.list.find(q => q.id === nd.hero);
      if (!hero) return;
      const door = map.trapdoors || level.trapdoors, d0 = door[0];
      for (const q of s.list) {
        if (q === hero || q.state !== 'WALKER') continue;
        let ok = false;
        if (st.block.mode === 'work') ok = nd.blk === 0 && hero.state !== 'WALKER' && hero.state !== 'FALLER' && q.dir === hero.dir && (hero.x - q.x) * hero.dir > st.block.gap;
        else { const side = Math.sign(q.x - d0.x); ok = Math.abs(q.x - d0.x) >= st.block.gap && q.dir === side && side !== nd.side && (nd.blk === 0 || st.block.mode === 'drop2') && Math.abs(hero.x - q.x) > 10; if (ok && s.terrain.solid(q.x, q.y)) nd.side = side; }
        if (ok && act(nd, q, 'blocker')) { nd.b.push(q.id); nd.blk += st.block.mode === 'drop2' ? 1 : 9; break; }
      }
    }
  };
  const step = nd => { reflex(nd); nd.s.step(); nd.s.events.length = 0; };
  const release = nd => { for (const id of nd.b) { const q = nd.s.list.find(q => q.id === id); if (q && q.state === 'BLOCKER' && nd.s.skills.bomber) act(nd, q, 'bomber'); } nd.b = []; };
  const copy = nd => ({ ...nd, s: nd.s.clone(), b: nd.b.slice() });
  const note = nd => { if (nd.s.saved > bestSaved && nd.s.over) { bestSaved = nd.s.saved; found = { saved: nd.s.saved, plan: planOf(nd.plan) }; } };
  const finish = nd => { const c = copy(nd); release(c); while (!c.s.over) step(c); note(c); return c.s.saved; };
  const key = nd => { const q = nd.s.list.find(q => q.id === nd.hero); return q && `${nd.sharp ? q.x + 'k' : q.x >> 2},${nd.sharp ? q.y : q.y >> 2},${q.dir},${q.state[0] + q.state[1]},${q.isClimber | 0},${nd.s.saved},${nd.s.lost},${nd.s.gems.length},${q.bomberTicks >> 3}`; };
  const push = nd => {
    const q = nd.s.list.find(q => q.id === nd.hero);
    if (!q || N - nd.s.lost <= bestSaved) return;
    const hq = h(nd.s, q); if (hq < near.h) { near.h = hq; near.x = q.x; near.y = q.y; near.plan = nd.plan; near.n = ex; }
    const k = key(nd), c = seen.get(k) || 0; if (c >= wide) { cut++; return; } seen.set(k, c + 1);
    let used = 0; for (const sk of SKILLS) used += Math.min(40, level.skills[sk] - nd.s.skills[sk]);
    open.push(h(nd.s, q) * 1.5 + nd.s.tick * .25 + used * (st.cost || 4) + nd.s.lost * 60 - nd.s.saved * 40, nd);
  };
  /** Bis zur nächsten Entscheidung des Helden laufen; neuer Held, wenn er weg ist. */
  const advance = nd => {
    const { s } = nd;
    let x0 = null, st0 = null, k = 0; nd.sharp = false;
    for (;;) {
      if (s.over) { note(nd); return false; }
      let q = s.list.find(q => q.id === nd.hero);
      if (s.spawned > nd.hero && (!q || GONE.has(q.state) || q.state === 'BLOCKER')) { // ausgestiegen oder verloren
        if (onSolo) { if (s.saved || q?.state === 'EXITING') onSolo(planOf(nd.plan), s); return false; }
        if (finish(nd) >= goal) return false;
        if (q?.state === 'BLOCKER') nd.b.push(q.id);
        const c = s.list.filter(q => !GONE.has(q.state) && q.state !== 'BLOCKER');
        if (!c.length) { if (s.toSpawn) { nd.hero = s.spawned; continue; } return false; } else nd.hero = c.reduce((a, b) => h(s, a) <= h(s, b) ? a : b).id;
        return true;
      }
      step(nd); k++;
      if (++n % 512 === 0 && Date.now() > until) return false;
      q = s.list.find(q => q.id === nd.hero);
      if (!q || GONE.has(q.state)) continue;
      if (x0 === null) { x0 = q.x; st0 = q.state; continue; }
      if (q.state === 'FALLER' || q.state === 'FLOATER' || q.state === 'CLIMBER' || q.state === 'BLOCKER') { st0 = q.state; if (k > 1200) return false; continue; }
      if (q.state !== st0) { if (q.state === 'WALKER' && k < 2) { st0 = q.state; continue; } return true; }
      if (q.state === 'WALKER') {
        const t = s.terrain, nx = q.x + q.dir;
        nd.sharp = false;
        const wall = s.rise(nx, q.y) > 6 || nx < 0 || nx >= t.w;
        let edge = true; for (let d = 0; d <= 3; d++) if (t.solid(nx, q.y + d)) { edge = false; break; }
        if ((wall || (edge && !s.rise(nx, q.y))) && k > 1) return nd.sharp = true;
        if (Math.abs(q.x - x0) >= 8) return true;
        if (k > 60) return true;
      } else if (q.state !== 'BUILDER' && k >= 26) return true;
      else if (k > 200) return true;
    }
  };

  let wide = 0, cut = 0; const seed = copy(root);
  for (const w of [1, 3, 9, 30, 120]) {
  if (found && onSolo || Date.now() > until || bestSaved >= goal) break;
  wide = w; cut = 0; seen.clear(); open.a.length = 0;
  const start = copy(seed); if (!advance(start)) return found;
  push(start);
  while (open.size && ex < nodes && Date.now() < until && bestSaved < goal) {
    const nd = open.pop(); ex++;
    const q = nd.s.list.find(q => q.id === nd.hero); if (!q || N - nd.s.lost <= bestSaved) continue;
    const t = nd.s.terrain, S = nd.s.skills, acts = [];
    const ground = ['WALKER', 'BUILDER', 'BASHER', 'MINER', 'DIGGER', 'SHRUG'].includes(q.state);
    if (ground) {
      if (S.builder && q.state !== 'BUILDER') acts.push('builder');
      if (S.basher && t.countSolid(q.x + q.dir, q.y - 8, q.x + 8 * q.dir, q.y - 2)) acts.push('basher');
      if (S.miner && t.solid(q.x, q.y)) acts.push('miner');
      if (S.digger && t.solid(q.x, q.y)) acts.push('digger');
      if (S.blocker && !onSolo && (st.heroBlock || !level.skills.builder && !level.skills.basher && !level.skills.miner && !level.skills.digger)) acts.push('blocker');
      if (S.climber && st.climb === 1 && !q.isClimber) acts.push('climber');
      if (S.bomber && !q.bomberTicks && (level.skills.bomber > 3 || !S.basher)) acts.push('bomber');
    }
    for (const a of acts) { const c = copy(nd), cq = c.s.list.find(q => q.id === c.hero); if (cq.state === a.toUpperCase()) continue; if (!act(c, cq, a)) continue; if (advance(c)) push(c); if (bestSaved >= goal) break; }
    if (bestSaved < goal && advance(nd)) push(nd);
  }
  if (!cut) break;
  }
  st.ex = ex; return found;
}

// Aufruf: node tools/solve.js <von> <bis> <ms>  (ein Prozess je Teilbereich)
if (process.argv[1]?.endsWith('solve.js')) {
  const { readFileSync, writeFileSync } = await import('node:fs');
  const data = JSON.parse(readFileSync(new URL('../data/levels.json', import.meta.url)));
  const [ids, ms = 60000, out] = process.argv.slice(2), want = ids.split(',').map(Number), res = {};
  for (const i of want) {
    const l = data.levels[i - 1], m = { ...data.maps.find(m => m.id === l.mapId), trapdoors: l.trapdoors }, t = Date.now(), r = solve(m, l, { ms: +ms, nodes: 1e6 });
    res[i] = r;
    console.log(`${i} ${l.title} [${l.mapId}] gerettet ${r.saved}/${l.totalQuizzlings} (${l.saveBronze}/${l.saveSilver}/${l.saveGold}) ${r.saved >= l.saveGold ? 'GOLD' : r.saved >= l.saveSilver ? 'SILBER' : r.saved >= l.saveBronze ? 'BRONZE' : '-----'} ${((Date.now() - t) / 1000).toFixed(0)}s ${r.how} ${r.plan.length} Schritte, Wege ${r.routes}`);
    if (out) writeFileSync(out, JSON.stringify(res));
  }
}
