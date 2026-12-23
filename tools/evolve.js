// Zufallssuche über Regeln: „Quizzling #id bekommt Skill k, sobald er x in Richtung dir passiert, frühestens zum Zeitpunkt t“.
// Aufruf: node tools/evolve.js <Level> <ms> <Ausgabedatei> [früheres Ergebnis als Startpunkt]
import { readFileSync, writeFileSync } from 'node:fs';
import { Simulation, SKILLS } from '../engine/simulation.js';
import { field } from './solve.js';

export function evolve(map, level, { ms, goal = level.saveGold, seed = 99, start = [] }) {
  const until = Date.now() + ms, S = level.skills, N = level.totalQuizzlings, have = SKILLS.filter(k => S[k]);
  const f = field(map, S, (map.exits.length ? map.exits.map(e => [e.x, e.y]) : map.gems.map(g => [g.x, g.y + 6])), S.climber ? 1 : 0);
  const rnd = n => { seed = Math.imul(seed ^ seed >>> 15, 2246822519) + 3266489917 | 0; return ((seed ^ seed >>> 13) >>> 0) % n; };
  const h = q => Math.min(6000, f(q.x, q.y));
  let best = { saved: -1, plan: [] }, n = 0;
  const run = genes => {
    const s = new Simulation(map, level, 1, true), plan = [], left = genes.slice(), tr = []; let sum = 0, last = 0, got = 0;
    while (!s.over) {
      for (const q of s.list) {
        if (q.state === 'FALLER') {
          if (!q.isFloater && s.skills.floater && q.fallDist > 44) { let ok = false; for (let d = 0; d <= (s.level.safeFall || 63) - 3 - q.fallDist; d++) if (s.terrain.solid(q.x, q.y + d)) { ok = true; break; } if (!ok && s.assign(q, 'floater')) plan.push([s.tick, q.id, 'floater']); }
          continue;
        }
        if (s.tick % 16 === 0 && q.id < 8) tr.push([q.id, q.x, q.dir, s.tick]);
        for (let i = 0; i < left.length; i++) {
          const g = left[i];
          if (g.id !== q.id || s.tick < g.t || (g.x != null && (q.dir !== g.dir || Math.abs(q.x - g.x) > 1))) continue;
          if (s.assign(q, g.k)) { plan.push([s.tick, q.id, g.k]); left.splice(i, 1); last = s.tick; }
          break;
        }
      }
      const before = s.list.slice(); s.step();
      for (const q of before) if (q.gone && q.state !== 'EXITING') sum += h(q) + 400;
      s.events.length = 0;
      if (s.saved > got) { got = s.saved; last = s.tick; }
      if (map.exits.length && s.toSpawn <= 0 && s.tick - last > 1800 && !left.some(g => g.x == null && g.t > s.tick)) break; // hier passiert nichts mehr
    }
    for (const q of s.list) if (!q.gone) sum += h(q);
    const gems = s.gems.length;
    if (s.saved > best.saved) best = { saved: s.saved, plan, how: 'Regeln', gems, genes };
    return { v: s.saved * 3000 - sum / N * 3 - gems * 500 - genes.length * 4, tr };
  };
  const ok = g => { const c = {}; for (const e of g) if ((c[e.k] = (c[e.k] || 0) + 1) > S[e.k]) return false; return true; };
  const make = (g) => ({ g, ...run(g) });
  let pop = [make([]), ...start.map(make)].sort((a, b) => b.v - a.v), stale = 0;
  while (Date.now() < until && best.saved < goal) {
    const par = pop[Math.min(rnd(pop.length), rnd(pop.length))], g = par.g.map(e => ({ ...e })), tr = par.tr;
    for (let m = 1 + rnd(3); m--;) {
      const i = rnd(Math.max(1, g.length)), e = g[i], r = rnd(10);
      if (r < 4 || !e) { const p = tr.length ? tr[rnd(tr.length)] : [0, 0, 1, 0]; g.push({ id: p[0], k: have[rnd(have.length)], x: rnd(4) ? p[1] + rnd(9) - 4 : null, dir: p[2], t: Math.max(0, p[3] - 20) }); }
      else if (r < 6) { if (e.x != null) e.x += rnd(15) - 7; else e.t += rnd(61) - 30; }
      else if (r === 6) g.splice(i, 1);
      else if (r === 7) e.k = have[rnd(have.length)];
      else if (r === 8) e.id = Math.max(0, e.id + rnd(3) - 1);
      else e.t = Math.max(0, e.t + rnd(401) - 200);
    }
    if (!ok(g)) continue;
    const c = make(g); n++;
    if ((pop.length < 14 || c.v > pop.at(-1).v) && !pop.some(p => Math.abs(p.v - c.v) < .01)) { if (c.v > pop[0].v) stale = 0; pop.push(c); pop.sort((a, b) => b.v - a.v); if (pop.length > 14) pop.pop(); }
    if (++stale > 2500) { pop = [make([]), ...start.map(make)].sort((a, b) => b.v - a.v); stale = 0; }
  }
  return { ...best, n, top: pop.slice(0, 5).map(p => p.g) };
}

if (process.argv[1]?.endsWith('evolve.js')) {
  const [i, ms, out, from] = process.argv.slice(2), data = JSON.parse(readFileSync(new URL('../data/levels.json', import.meta.url)));
  const l = data.levels[i - 1], map = { ...data.maps.find(m => m.id === l.mapId), trapdoors: l.trapdoors };
  let start = []; // bekannte Lösung als Startpunkt
  try { const p = JSON.parse(readFileSync(new URL('solutions.json', import.meta.url)))[i]; if (p) start = [p.filter(e => e[2] !== 'rate' && e[2] !== 'floater').map(([t, id, k]) => ({ id, k, x: null, dir: 1, t }))]; } catch {}
  if (from) try { const p = JSON.parse(readFileSync(from))[i]; start.push(...(p.top || []), ...(p.genes ? [p.genes] : [])); } catch {}
  const r = evolve(map, l, { ms: +ms, start, seed: +i * 7919 + +ms });
  if (out) writeFileSync(out, JSON.stringify({ [i]: r }));
  console.log(`${i} ${l.title} ${r.saved}/${l.totalQuizzlings} (${l.saveBronze}/${l.saveSilver}/${l.saveGold}) ${r.saved >= l.saveGold && !r.gems ? 'GOLD' : r.saved >= l.saveSilver ? 'SILBER' : r.saved >= l.saveBronze ? 'BRONZE' : '-----'} ${r.n} Versuche`);
}
