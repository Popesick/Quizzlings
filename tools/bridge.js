// node tools/bridge.js <Vorlagennummer> <ms> <Datei> [Ordner mit Ergebnissen…]
// Kommt nur eine einzelne Figur ans Ziel, steht ihre Brücke für die Gruppe schon da. Danach fällt jedes Stück wieder weg, das die Gruppe selbst bauen kann.
import { readFileSync, writeFileSync } from 'node:fs';
import { Simulation } from '../engine/simulation.js';
import { crowd, rules } from './crowd.js';
import { solve } from './solve.js';
const [i, ms, out, ...from] = process.argv.slice(2), data = JSON.parse(readFileSync(new URL('../data/levels.json', import.meta.url)));
const l = data.levels[i - 1], map = { ...data.maps.find(m => m.id === l.mapId), trapdoors: l.trapdoors }, N = l.totalQuizzlings, need = Math.min(l.saveBronze, Math.ceil(N * .5)), goal = Math.max(need, Math.min(l.saveBronze, Math.ceil(N * .8)));
const K = Object.keys(l.skills), loose = { ...l, skills: Object.fromEntries(K.map(k => [k, 200])), timeLimitSec: 1200 };
let hero = null;
for (const d of from) try { const x = JSON.parse(readFileSync(`${d}/${i}.json`)), r = x[i] || x; if (r.plan?.length && r.saved > (hero?.saved ?? 0)) hero = r; } catch {}
/** Plan nachspielen und jede gebaute Treppe als Strecke notieren. */
function trace(plan) {
  const s = new Simulation(map, { ...loose, startReleaseRate: hero.rr || l.startReleaseRate }, 1, true), segs = [], cur = new Map(); let k = 0;
  while (!s.over && (k < plan.length || s.list.length)) {
    while (k < plan.length && plan[k][0] <= s.tick) { const [, id, sk] = plan[k++]; if (sk === 'rate') s.setRate(id); else { const q = s.list.find(q => q.id === id); if (q) s.assign(q, sk); } }
    const was = new Map(s.list.filter(q => q.state === 'BUILDER').map(q => [q.id, [q.x, q.y, q.dir, q.actionCount]]));
    s.step();
    for (const [id, [x, y, dir, n]] of was) { const q = s.list.find(q => q.id === id), done = !q || q.state !== 'BUILDER' || q.actionCount !== n; if (!done) continue; const g = cur.get(id), e = [x + 5 * dir, y - 1]; if (g && g.dir === dir && Math.abs(g.s[2] - e[0]) < 6 && g.s[3] - e[1] < 4) { g.s[2] = e[0]; g.s[3] = e[1]; } else { const seg = { dir, s: [x, y - 1, ...e] }; cur.set(id, seg); segs.push(seg.s); } }
    if (s.tick > 24000) break;
  }
  return segs;
}
if (!hero) { console.log(i, l.title, 'kein Weg bekannt'); process.exit(); }
let bricks = trace(hero.plan), dig = rules(map, { ...loose, startReleaseRate: hero.rr || l.startReleaseRate }, hero.plan).filter(e => e.k !== 'builder');
const plus = Object.fromEntries(K.map(k => [k, l.skills[k] ? Math.max(l.skills[k], k === 'builder' ? l.skills[k] + 5 : l.skills[k] + 3) : ['basher', 'miner', 'digger', 'blocker'].includes(k) ? 2 : 0]));
const L = b => ({ ...l, skills: plus, bricks: b, saveBronze: need, timeLimitSec: Math.max(l.timeLimitSec, 420) }), end = Date.now() + +ms;
let best = { saved: -1 }, start = [dig, [{ k: 'rate', t: 0, cnt: 1 }, ...dig], []];
const go = (b, t, g) => { let r = crowd(map, L(b), { ms: t, goal: g, seed: i * 7 + bricks.length, start }); if (r.saved < g) { const q = solve(map, L(b), { ms: t * .5, nodes: 1e6, goal: g }); if (q.saved > r.saved) r = { ...q, genes: rules(map, L(b), q.plan) }; } return r; };
best = { ...go(bricks, +ms * .45, goal), bricks };
const all = bricks.length;
if (best.saved >= need) {
  for (let k = bricks.length - 1; k >= 0 && Date.now() < end; k--) {
    const b = bricks.filter((_, j) => j !== k); start = [best.genes || []];
    const r = go(b, Math.min(7000, +ms / 2 / all), Math.max(need, best.saved * .9)); if (r.saved >= Math.max(need, best.saved * .9)) { best = { ...r, bricks: b }; bricks = b; }
  }
}
const used = {}; for (const [, , k] of best.plan || []) if (k !== 'rate') used[k] = (used[k] || 0) + 1;
writeFileSync(out, JSON.stringify({ i: +i, ok: best.saved >= need, saved: best.saved, plan: best.plan, more: Object.fromEntries(Object.entries(used).filter(([k, n]) => n > l.skills[k])), rr: l.startReleaseRate, time: Math.max(l.timeLimitSec, 420), bricks: best.bricks }));
console.log(i, l.title, `${best.saved}/${N} (${l.saveBronze}/${l.saveSilver}/${l.saveGold})`, best.saved >= need ? 'OK' : '--', `Brücken ${bricks.length} von ${all}`, JSON.stringify(used));
