// Packt die Musikvorlage in data/music.json: node tools/import-music.js <quizzlings-music-midi.json>
// Je Note 6 Zeichen: Abstand zur vorigen Note (2), Dauer (2), Tonhöhe und Kanal (2); Zeiten in 2-ms-Schritten. Gegenstück: unpack() in engine/audio.js
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { unpack } from '../engine/audio.js';
const file = process.argv[2];
if (!file || !existsSync(file)) { console.error('Aufruf: node tools/import-music.js <Pfad zur Musikvorlage>'); process.exit(1); }
const small = new Set(['of', 'the', 'a', 'in']), roman = /^(I|II|III|IV|V)$/;
const nice = s => s.replace(' - ', ' – ').replace(/'/g, '’').split(' ').map((w, i) => roman.test(w) ? w : i && small.has(w.toLowerCase()) ? w.toLowerCase() : w[0] + w.slice(1).toLowerCase()).join(' ').replace('Dk ', 'DK ');
const ch1 = v => { if (v < 0 || v > 87) throw new Error('Wert außerhalb: ' + v); v += 35; if (v >= 60) v++; if (v >= 92) v++; return String.fromCharCode(v); }, ch2 = v => ch1(Math.floor(v / 88)) + ch1(v % 88);
const { tracks } = JSON.parse(readFileSync(file)), out = [];
for (const t of tracks) {
  let last = 0, s = '';
  for (const [at, d, ch, midi] of t.events) { const a = Math.round(at * 500); s += ch2(a - last) + ch2(Math.max(1, Math.round(d * 500))) + ch2(midi * 4 + Math.min(3, ch)); last = a; }
  const end = t.events.at(-1)[0] + t.events.at(-1)[1];
  // Der kurze Jingle bringt fast nur Stille mit: Pause kürzen
  const o = { title: nice(t.title), dur: Math.min(t.extractedDurationSec, end + 4), loop: !!t.loopDetected, waves: [0, 1, 2].map(c => t.channels.find(x => x.ch === c)?.wave || 'square'), notes: s };
  unpack(o).forEach(([at, d, ch, midi], i) => { const e = t.events[i]; if (Math.abs(at - e[0]) > .0011 || Math.abs(d - e[1]) > .0011 || ch !== e[2] || midi !== e[3]) throw new Error(`${t.title}: Note ${i} stimmt nicht`); });
  out.push(o);
}
writeFileSync(new URL('../data/music.json', import.meta.url), '[\n' + out.map(o => JSON.stringify(o)).join(',\n') + '\n]\n');
console.log(out.length, 'Stücke,', out.reduce((a, o) => a + o.notes.length / 6, 0), 'Noten geprüft\n' + out.map((o, i) => `${i + 1} ${o.title}`).join('\n'));
