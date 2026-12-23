// Regelsuche für die ganze Gruppe: „Wer in Höhe y in Richtung dir an x vorbeikommt, bekommt Skill k“, nach skip Durchgängern höchstens cnt-mal, ab Zeitpunkt t.
// Aufruf: node tools/crowd.js <Level> <ms> <Ausgabedatei> [Startwert] [Ordner mit früheren Ergebnissen …]
import { readFileSync, writeFileSync } from 'node:fs';
import { Simulation, SKILLS } from '../engine/simulation.js';
import { field } from './solve.js';

export function crowd(map, level, { ms, goal = level.saveGold, seed = 1, start = [] }) {
  const until = Date.now() + ms, S = level.skills, N = level.totalQuizzlings, have = SKILLS.filter(k => S[k]);
  const f = field(map, S, map.exits.length ? map.exits.map(e => [e.x, e.y]) : map.gems.map(g => [g.x, g.y + 6]), S.climber ? 1 : 0);
  const rnd = n => { seed = Math.imul(seed ^ seed >>> 15, 2246822519) + 3266489917 | 0; return ((seed ^ seed >>> 13) >>> 0) % n; };
  let best = { saved: -1, plan: [] }, n = 0;
  const run = g => {
    const s = new Simulation(map, level, 1, true), plan = [], tr = [], st = g.map(() => ({ seen: new Set(), c: 0 })), fast = g.find(e => e.k === 'rate');
    let last = 0, got = 0, sum = 0, near = 1e9;
    const give = (q, k) => { if (!s.assign(q, k)) return false; plan.push([s.tick, q.id, k]); last = s.tick; return true; };
    while (!s.over) {
      if (fast && s.tick === fast.t) { s.setRate(99); plan.push([s.tick, 99, 'rate']); }
      for (const q of s.list) {
        if (q.state === 'FALLER') { if (!q.isFloater && s.skills.floater && q.fallDist > 44) { let ok = false; for (let d = 0; d <= (level.safeFall || 63) - 3 - q.fallDist; d++) if (s.terrain.solid(q.x, q.y + d)) { ok = true; break; } if (!ok) give(q, 'floater'); } continue; }
        if (s.tick % 14 === 0 && q.state !== 'EXITING' && (q.id < 4 || rnd(6) === 0)) { tr.push([q.x, q.y, q.dir, s.tick, q.id]); }
        for (let i = 0; i < g.length; i++) {
          const e = g[i], z = st[i];
          if (e.k === 'rate' || z.c >= e.cnt || s.tick < e.t) continue;
          if (e.free) { if (q.state !== 'BLOCKER') continue; if (give(q, 'bomber')) z.c++; continue; } // Blocker auflösen
          if (q.dir !== e.dir || Math.abs(q.x - e.x) > 1 || Math.abs(q.y - e.y) > 7) continue;
          if (!z.seen.has(q.id)) z.seen.add(q.id);
          if (z.seen.size <= e.skip) continue;
          if (give(q, e.k)) { z.c++; break; }
        }
      }
      const before = s.list; s.step();
      for (const q of before) if (q.gone && q.state !== 'EXITING') sum += Math.min(5000, f(q.x, q.y)) + 300;
      if (s.tick % 25 === 0) for (const q of s.list) near = Math.min(near, f(q.x, q.y));
      s.events.length = 0;
      if (s.saved > got) { got = s.saved; last = s.tick; }
      if (map.exits.length && s.toSpawn <= 0 && s.tick - last > 1500 && !g.some(e => e.t > s.tick)) break;
    }
    for (const q of s.list) if (!q.gone) sum += Math.min(5000, f(q.x, q.y));
    sum += (s.toSpawn || 0) * 3000;
    if (s.saved > best.saved) best = { saved: s.saved, plan, how: 'Gruppe', gems: s.gems.length, genes: g };
    return { v: s.saved * 1500 - sum / N * 4 - Math.min(5000, near) * 2 - s.gems.length * 500 - g.length * 5, tr };
  };
  const ok = g => { const c = {}; for (const e of g) if (e.k !== 'rate' && !e.free && e.cnt < 99) if ((c[e.k] = (c[e.k] || 0) + e.cnt) > S[e.k] + 3) return false; return g.length < 70; };
  const make = g => ({ g, ...run(g) });
  const init = () => [make([]), ...start.map(make)].sort((a, b) => b.v - a.v);
  let pop = init(), stale = 0;
  const fresh = tr => { const p = tr.length ? tr[rnd(tr.length)] : [0, 0, 1, 0], all = rnd(4) === 0; return { k: have[rnd(have.length)], x: p[0] + rnd(7) - 3, y: p[1], dir: p[2], t: rnd(3) ? 0 : Math.max(0, p[3] - 10), skip: rnd(3) ? 0 : rnd(4), cnt: all ? 99 : 1 + (rnd(3) ? 0 : rnd(3)) }; };
  while (Date.now() < until && best.saved < goal) {
    const par = pop[Math.min(rnd(pop.length), rnd(pop.length))]; let g = par.g.map(e => ({ ...e }));
    if (rnd(8) === 0 && pop.length > 2) { const o = pop[rnd(pop.length)].g; for (const e of o) if (rnd(2)) g.push({ ...e }); }
    for (let m = 1 + rnd(3); m--;) {
      const i = rnd(Math.max(1, g.length)), e = g[i], r = rnd(13);
      if (r < 4 || !e) g.push(fresh(par.tr));
      else if (r < 6) e.x += rnd(13) - 6;
      else if (r === 6) g.splice(i, 1);
      else if (r === 7 && !e.free && e.k !== 'rate') e.k = have[rnd(have.length)];
      else if (r === 8) e.cnt = [1, 1, 2, 3, 99][rnd(5)];
      else if (r === 9) e.skip = rnd(4);
      else if (r === 10) e.t = rnd(3) ? Math.max(0, e.t + rnd(401) - 200) : 0;
      else if (r === 11 && S.bomber && S.blocker) g.push({ k: 'bomber', free: true, t: 200 + rnd(level.timeLimitSec * 14), cnt: 1 + rnd(4), skip: 0 });
      else if (r === 12) { g = g.filter(e => e.k !== 'rate'); if (rnd(3)) g.push({ k: 'rate', t: 60 + rnd(1500), cnt: 1 }); }
    }
    if (!ok(g)) continue;
    const c = make(g); n++;
    if ((pop.length < 16 || c.v > pop.at(-1).v) && !pop.some(p => Math.abs(p.v - c.v) < .01)) { if (c.v > pop[0].v) stale = 0; pop.push(c); pop.sort((a, b) => b.v - a.v); if (pop.length > 16) pop.pop(); }
    if (++stale > 1500) { pop = init(); stale = 0; }
  }
  return { ...best, n };
}

/** Bekannten Weg (Zeitpunkt, Figur, Skill) in Ortsregeln übersetzen. */
export function rules(map, level, plan) {
  const s = new Simulation(map, level, 1, true), g = []; let i = 0;
  while (!s.over && i < plan.length) {
    while (i < plan.length && plan[i][0] <= s.tick) {
      const [t, id, k] = plan[i++];
      if (k === 'rate') { s.setRate(id); g.push({ k, t, cnt: 1 }); continue; }
      const q = s.list.find(q => q.id === id); if (!q) continue;
      if (q.state === 'BLOCKER' && k === 'bomber') g.push({ k, free: true, t, cnt: 1, skip: 0 });
      else if (q.state !== 'FALLER') g.push({ k, x: q.x, y: q.y, dir: q.dir, t: 0, skip: g.length ? 0 : id, cnt: 1 });
      s.assign(q, k);
    }
    s.step();
  }
  return g;
}

if (process.argv[1]?.endsWith('crowd.js')) {
  const [i, ms, out, sd = 1, ...from] = process.argv.slice(2), data = JSON.parse(readFileSync(new URL('../data/levels.json', import.meta.url)));
  const l = data.levels[i - 1], map = { ...data.maps.find(m => m.id === l.mapId), trapdoors: l.trapdoors };
  const start = from.flatMap(d => { try { const p = JSON.parse(readFileSync(`${d}/${i}.json`))[i]; return p.genes ? [p.genes] : p.plan?.length ? [rules(map, l, p.plan)] : []; } catch { return []; } });
  const r = crowd(map, l, { ms: +ms, start, seed: +i * 7919 + +sd });
  if (out) writeFileSync(out, JSON.stringify({ [i]: r }));
  console.log(`${i} ${l.title} ${r.saved}/${l.totalQuizzlings} (${l.saveBronze}/${l.saveSilver}/${l.saveGold}) ${r.saved >= l.saveGold && !r.gems ? 'GOLD' : r.saved >= l.saveSilver ? 'SILBER' : r.saved >= l.saveBronze ? 'BRONZE' : '-----'} ${r.n} Versuche`);
}
