// Lösungen zusammenführen: node tools/solutions.js [Ordner mit Ergebnissen des Lösers …]
// Jede Lösung wird mit der aktuellen Karte nachgespielt; nur die beste bleibt in tools/solutions.json.
import { readFileSync, writeFileSync, readdirSync, existsSync } from 'node:fs';
import { replay } from './solve.js';
const file = new URL('solutions.json', import.meta.url), data = JSON.parse(readFileSync(new URL('../data/levels.json', import.meta.url)));
const sol = existsSync(file) ? JSON.parse(readFileSync(file)) : {}, out = {}, open = [];
const more = process.argv.slice(2).filter(existsSync).flatMap(d => readdirSync(d).filter(f => f.endsWith('.json')).map(f => JSON.parse(readFileSync(`${d}/${f}`))));
const n = [0, 0, 0, 0];
for (const l of data.levels) {
  const map = { ...data.maps.find(m => m.id === l.mapId), trapdoors: l.trapdoors };
  let best = { saved: -1 };
  for (const plan of [sol[l.index], ...more.map(m => m[l.index]?.plan)]) if (plan) { const r = replay(map, l, plan); if (r.saved > best.saved && !r.bad) best = { saved: r.saved, plan, gems: r.gems }; }
  if (best.saved >= 0) out[l.index] = best.plan;
  const m = best.saved >= l.saveGold && !best.gems ? 3 : best.saved >= l.saveSilver ? 2 : best.saved >= l.saveBronze ? 1 : 0;
  n[m]++;
  if (m < 3) open.push(`${l.index}:${best.saved}/${l.saveBronze}/${l.saveSilver}/${l.saveGold}${m ? '' : '!'}`);
}
writeFileSync(file, '{\n' + Object.entries(out).map(([k, v]) => `"${k}": ${JSON.stringify(v)}`).join(',\n') + '\n}\n');
console.log(`Gold ${n[3]}, Silber ${n[2]}, Bronze ${n[1]}, ohne Beweis ${n[0]}\n${open.join(' ')}`);
