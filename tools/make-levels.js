// Baut data/levels.json aus der Level-Vorlage: node tools/make-levels.js <quizzlings-levels.json> <lemmings.bin>
// Ohne das ROM-Abbild entstehen nur die verdichteten Karten der Vorlage.
// Handanpassungen an Karten und Leveln stehen in tools/patches.js, vom Löser ermittelte Zuschläge in tools/adjust.json (Schlüssel: Nummer in der Vorlage).
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { importTemplate } from './import-template.js';
import { importRom } from './import-rom.js';
import * as classic from './classic.js';
import { MAPS, LEVELS, hint } from './patches.js';
const file = process.argv[2];
if (!file || !existsSync(file)) { console.error('Aufruf: node tools/make-levels.js <Level-Vorlage> [lemmings.bin]'); process.exit(1); }
const adjust = JSON.parse(readFileSync(new URL('adjust.json', import.meta.url)));
const rom = process.argv[3] && importRom(process.argv[3]);
const { template, maps } = importTemplate(file, rom?.shape);

for (const m of maps) MAPS[m.id]?.(m);
// Vier Buchstaben, sprechbar, eindeutig
const code = i => { const K = 'BDFGKLMNPRSTWZ', V = 'AEIOU', n = (i * 1597 + 733) % 4900; return K[n % 14] + V[(n / 14 | 0) % 5] + K[(n / 70 | 0) % 14] + V[(n / 980 | 0) % 5]; };
const levels = template.levels.map(l => {
  const p = l.parameters, o = { index: l.index, group: l.rating, rating: l.rating, title: l.title, accessCode: code(l.index), mapId: l.mapId, jukeboxTrack: classic.levels.length + l.jukeboxTrack, // hinter den 15 eigenen Stücken
    cameraStartX: p.cameraStartX,
    totalQuizzlings: p.totalQuizzlings, saveBronze: p.saveBronze, saveSilver: p.saveSilver, saveGold: p.saveGold, minReleaseRate: p.minReleaseRate, startReleaseRate: p.startReleaseRate, timeLimitSec: p.timeLimitSec, trapdoors: l.trapdoors, skills: l.skills };
  // Das Spiel fällt in Zweierschritten, der Startschritt und die Landetoleranz kommen hinzu: überlebt wird bis 2·⌈Grenze/2⌉ + 1 Pixel.
  o.safeFall = 2 * Math.ceil((rom?.fatal(l) ?? 66) / 2) + 1;
  o.trapdoors = o.trapdoors.map(d => ({ ...d, y: d.y + 4 })); // im Original starten die Füße 10 Pixel unter dem Türpunkt, hier 6
  LEVELS[l.index]?.(o);
  const { skills, ...more } = adjust[l.index] || {};
  Object.assign(o, more); o.skills = { ...o.skills, ...skills };
  o.hint = hint(o, maps.find(m => m.id === o.mapId));
  return o;
});
// Zuerst die Level aus der Vorlage, dahinter die eigenen als Bonus
maps.push(...classic.maps);
levels.push(...classic.levels.map(l => ({ ...l, index: template.levels.length + l.index, trapdoors: classic.maps.find(m => m.id === l.mapId).trapdoors })));
const line = o => JSON.stringify(o);
const mapText = ({ rows, terrain, ...rest }) => '    {' + Object.entries(rest).filter(([, v]) => !Array.isArray(v) || v.length).map(([k, v]) => `\n      "${k}": ${line(v)}`).join(',') + (rest.exits.length ? '' : ',\n      "exits": []') + `,\n      "${rows ? 'rows' : 'terrain'}": [\n        ` + (rows || terrain).map(line).join(',\n        ') + '\n      ]\n    }';
writeFileSync(new URL('../data/levels.json', import.meta.url), `{\n  "maps": [\n${maps.map(({ trapdoors, ...m }) => mapText(m)).join(',\n')}\n  ],\n  "levels": [\n${levels.map(l => '    ' + line(l)).join(',\n')}\n  ]\n}\n`);
console.log(maps.length, 'Karten,', levels.length, 'Level,', new Set(levels.map(l => l.accessCode)).size, 'Codes');
