// Spielt jedes Level mit der Lösung aus tools/solutions.json durch und prüft die Kernregeln.
import { readFileSync } from 'node:fs';
import { Simulation, medal, spawnInterval } from '../engine/simulation.js';
import { replay } from './solve.js';
const data = JSON.parse(readFileSync(new URL('../data/levels.json', import.meta.url)));
const only = process.argv[2];

const solutions = JSON.parse(readFileSync(new URL('solutions.json', import.meta.url)));
let bad = 0;
const check = (name, ok, info = '') => { if (!ok) bad++; console.log(ok ? 'ok  ' : 'FAIL', name, info); };
const NAME = ['kein Beweis', 'Bronze', 'Silber', 'Gold'], count = [0, 0, 0, 0], missing = [];
for (const l of data.levels) {
  if (only && +only !== l.index) continue;
  const map = { ...data.maps.find(m => m.id === l.mapId), trapdoors: l.trapdoors }, plan = solutions[l.index] || [], seen = {};
  const r = replay(map, l, plan, only && (s => { for (const e of s.events) if (['splat', 'splash', 'fallout', 'clink', 'assign', 'gem'].includes(e.type)) { const k = e.type + e.x; if (!seen[k]) console.log(`  t${s.tick} ${e.type} ${e.skill || ''} @${e.x},${e.y}`); seen[k] = 1; } }));
  const m = medal(l, r.saved, r.gems), idle = replay(map, l, []);
  count[m]++; if (!m) missing.push(l.index);
  if (r.bad || only) check(`Level ${l.index} ${l.title}`, !r.bad && m, `${r.saved}/${l.totalQuizzlings} gerettet, ${NAME[m]}, ${Math.round(r.ticks / 20)} s von ${l.timeLimitSec} s`);
  if (idle.saved >= l.saveBronze && l.saveBronze > 0 && Object.values(l.skills).some(Boolean)) check(`Level ${l.index} braucht Eingriff`, false, `ohne Eingriff ${idle.saved} gerettet`);
}
if (!only) check('Jedes Level mindestens Bronze', !missing.length, `Gold ${count[3]}, Silber ${count[2]}, Bronze ${count[1]}, offen: ${missing.join(' ') || 'keins'}`);
if (!only) {
  const map = (terrain, extra = {}) => ({ width: 300, height: 160, theme: 'dirt_cavern', trapdoors: [{ x: 50, y: 20, dir: 1 }], exits: [{ x: 290, y: 150 }], terrain, ...extra });
  const lvl = { skills: Object.fromEntries(['climber', 'floater', 'bomber', 'blocker', 'builder', 'basher', 'miner', 'digger'].map(k => [k, 9])), startReleaseRate: 1, minReleaseRate: 1, timeLimitSec: 300, totalQuizzlings: 1 };
  const run = (m, n, f, l = lvl) => { const s = new Simulation(m, l); for (let i = 0; i < n && !s.over; i++) { s.step(); f?.(s, s.list[0]); } return s; };
  const rect = (...r) => ({ rect: r });
  check('Release Rate', spawnInterval(1) === 53 && spawnInterval(99) === 4);
  check('Fall 63 überlebt', run(map([rect(0, 89, 300, 71)]), 110).lost === 0);
  check('Fall 64 tödlich', run(map([rect(0, 90, 300, 70)]), 110).lost === 1);
  const floor = rect(0, 80, 300, 80);
  check('Stufe 6 begehbar', run(map([floor, rect(100, 74, 200, 6)]), 200).list[0].y === 74);
  check('Stufe 7 ist Wand', run(map([floor, rect(100, 73, 200, 7)]), 160).list[0].dir === -1);
  let s = run(map([floor, rect(100, 40, 60, 40)]), 260, (s, q) => { if (s.tick === 70) s.assign(q, 'climber'); });
  check('Climber oben', s.list[0].x >= 160, `${s.list[0].x},${s.list[0].y}`);
  s = run(map([floor, rect(100, 20, 60, 60), rect(90, 50, 10, 6)]), 200, (s, q) => { if (s.tick === 70) s.assign(q, 'climber'); });
  check('Climber am Überhang', s.list[0].x < 100 && s.list[0].dir === -1);
  let bricks = 0;
  s = run(map([floor]), 260, (s, q) => { if (s.tick === 80) s.assign(q, 'builder'); for (const e of s.events) if (e.type.startsWith('brick')) bricks++; s.events.length = 0; });
  check('Builder legt 12 Stufen', bricks === 12, bricks);
  s = run(map([rect(0, 80, 300, 10)], { steelRects: [{ x: 60, y: 84, w: 200, h: 6 }] }), 300, (s, q) => { if (s.tick === 100) s.assign(q, 'digger'); });
  check('Digger stoppt am Stahl', s.list[0]?.y <= 84 && s.lost === 0);
  s = run(map([floor]), 400, (s, q) => { if (s.tick === 100) s.nuke(); }, { ...lvl, totalQuizzlings: 40, startReleaseRate: 80 });
  check('Nuke beendet Level', s.over && s.lost === s.spawned);
  const a = run(map([floor]), 300), b = run(map([floor]), 300);
  check('Deterministisch', JSON.stringify(a.list) === JSON.stringify(b.list));
  // Auswahl
  s = run(map([floor]), 60);
  const q = (id, x, dir, state = 'WALKER') => ({ id, x, y: 80, dir, state });
  s.list = [q(0, 100, 1), q(1, 103, -1), q(2, 98, 1, 'BUILDER')]; s.list[2].actionCount = 9;
  check('Auswahl: Arbeitender zuerst', s.pick(103, 75, 10, 'basher').id === 2);
  s.list.length = 2;
  check('Auswahl: rechter Rand → Linksläufer', s.pick(104.5, 75, 10, 'basher').id === 1);
  check('Auswahl: linker Rand → Rechtsläufer', s.pick(99, 75, 10, 'basher').id === 0);
  check('Auswahl: Richtungsfilter', s.pick(104, 75, 10, 'basher', 1).id === 0);
}
console.log(bad ? `${bad} Fehler` : 'Alles bestanden');
process.exitCode = bad ? 1 : 0;
