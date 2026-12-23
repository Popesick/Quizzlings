// Handanpassungen, wo eine Karte mit den Regeln dieses Spiels sonst nicht zu schaffen wäre. Schlüssel: Karten-ID bzw. Levelnummer.
/** Kacheln x0…x1 (Pixel) in Zeile y durch ein Zeichen ersetzen. */
const put = (m, y, x0, x1, ch) => { const r = y / 8, a = Math.round(x0 / 8), b = Math.round(x1 / 8); m.rows[r] = m.rows[r].slice(0, a) + ch.repeat(b - a) + m.rows[r].slice(b); };
const mats = m => [...m.rows.join('')].map(k => m.tiles?.[k.charCodeAt(0) - 0x100]?.[0] || k);
const block = (m, x, y, w, h, ch) => { for (let j = y; j < y + h; j += 8) put(m, j, x, x + w, ch); };

export const MAPS = {
  map_1b: m => { // Stampfer: im Original bewegen sie sich, hier stehen sie oben
    const k = r => [...r].map(c => m.tiles[c.charCodeAt(0) - 0x100]?.[0] || c), g = m.rows.map(k), out = m.rows.map(r => [...r]);
    const q = g.flatMap((r, y) => r.flatMap((c, x) => c === '>' ? [[y, x]] : []));
    while (q.length) { const [y, x] = q.pop(); if (!'>#'.includes(g[y]?.[x] || ' ') || g[y][x] === ' ') continue; g[y][x] = ' '; out[y][x] = ' '; for (const a of [-1, 0, 1]) for (const b of [-1, 0, 1]) q.push([y + a, x + b]); }
    m.rows = out.map(r => r.join(''));
  },
  map_6b: m => { block(m, 336, 120, 24, 16, ' '); m.exits.find(e => e.x === 340).y = 136; }, // Ausgang unten links war ringsum zugemauert
  map_2e: m => { block(m, 400, 88, 32, 16, ' '); block(m, 424, 48, 24, 16, ' '); }, // sonst liegt der Ausgang hinter geschlossenem Stahl
};
/** Kleiner Anschlag aus Bausteinen, an dem alle umkehren: Fuß bei y, 13 Pixel hoch. */
const stop = (x, y) => [1, 4, 7, 10, 13].map(k => [x, y - k, x + 1, y - k]);
/** Level, in denen ein Stück Brücke schon steht: [x0, y0, x1, y1] = Lauffläche. */
export const LEVELS = {
  34: l => { l.bricks = [[256, 44, 263, 54], [291, 86, 230, 128]]; },
  40: l => { l.bricks = [[200, 163, 292, 117], ...stop(50, 163)]; },
  59: l => { l.bricks = [[712, 88, 916, 73]]; },
  61: l => { l.trapdoors = l.trapdoors.map(d => ({ ...d, y: 34 })); }, // unter der Plattform sitzen alle fest
  64: l => { l.bricks = [[390, 125, 468, 110], ...stop(468, 110)]; Object.assign(l, { saveBronze: 24, saveSilver: 26, saveGold: 28 }); },
  84: l => { l.bricks = [[567, 50, 552, 72], [520, 72, 504, 96], [472, 96, 456, 112]]; },
  94: l => { l.bricks = [[176, 152, 232, 89], [424, 152, 471, 118], [471, 118, 448, 98], [448, 98, 479, 76], [479, 76, 448, 60], [448, 60, 484, 55]]; },
  99: l => { l.bricks = [[262, 100, 300, 141], ...stop(262, 100)]; },
  112: l => { l.bricks = [[200, 163, 292, 117], ...stop(50, 163)]; l.skills = { ...l.skills, basher: 2 }; },
  116: l => { l.bricks = [[360, 150, 431, 104], [431, 104, 380, 86], [388, 77, 416, 74], [416, 74, 448, 48]]; },
  119: l => { l.skills = { ...l.skills, builder: 3 }; },
  120: l => { l.bricks = [[1190, 148, 1064, 143], ...stop(138, 88), ...stop(245, 144), ...stop(1404, 152)]; },
};

const DE = { climber: 'Climber', floater: 'Floater', bomber: 'Bomber', blocker: 'Blocker', builder: 'Builder', basher: 'Basher', miner: 'Miner', digger: 'Digger' };
const ONLY = {
  digger: 'Hier wird nur gegraben, und zwar senkrecht nach unten.', floater: 'Der Sturz ist zu tief. Gib jedem rechtzeitig einen Schirm.', blocker: 'Blocker schicken die anderen zurück, aber sie selbst bleiben stehen.',
  basher: 'Basher graben waagerecht durch alles außer Stahl.', builder: 'Hier wird nur gebaut. Fang jede Brücke kurz vor der Kante an.', bomber: 'Jeder Knall kostet einen Quizzling. Er zündet erst nach fünf Sekunden, also plane den Weg voraus.', miner: 'Miner graben schräg nach unten. Achte auf die Laufrichtung.', climber: 'Climber kommen jede senkrechte Wand hoch.' };
/** Kurzer Tipp fürs Briefing, abgeleitet aus Skills, Zielen und Karte. */
export function hint(l, m) {
  const have = Object.keys(l.skills).filter(k => l.skills[k]), out = [], n = l.totalQuizzlings;
  const rare = have.filter(k => l.skills[k] === 1);
  if (!have.length) out.push('Keine Skills, nur die Uhr. Schau zu und halte die Daumen.');
  else if (have.length === 1) out.push(ONLY[have[0]]);
  else if (have.length === 2 && l.skills.blocker && l.skills.bomber) out.push('Halte die Menge mit Blockern auf und spreng den Weg frei.');
  else if (have.every(k => l.skills[k] >= 20)) out.push('Von allem reichlich. Hier darfst du ausprobieren.');
  else if (l.skills.builder >= 12) out.push(l.skills.blocker ? 'Lass einen vorausbauen und halte die anderen mit Blockern zurück.' : 'Ohne Blocker musst du schneller bauen, als die anderen laufen.');
  else if (rare.length > 1) out.push(`Nur je einmal: ${rare.map(k => DE[k]).join(', ').replace(/, ([^,]*)$/, ' und $1')}.`);
  else if (new Set(have.map(k => l.skills[k])).size === 1) out.push('Alle Skills sind gleich knapp. Überleg dir den Weg, bevor du anfängst.');
  else out.push(`Am knappsten ist hier der ${DE[have.reduce((a, b) => l.skills[a] <= l.skills[b] ? a : b)]}.`);
  if (l.bricks) out.push('Ein Stück Weg steht schon.');
  if (l.trapdoors.length > 1) out.push(l.trapdoors.length === 2 ? 'Sie kommen aus zwei Falltüren.' : `Sie kommen aus ${l.trapdoors.length === 3 ? 'drei' : 'vier'} Falltüren.`);
  else if (l.saveBronze === n && n > 1) out.push('Niemand darf verloren gehen.');
  else if (l.minReleaseRate >= 80) out.push('Sie kommen dicht hintereinander.');
  else if (mats(m).some(k => k === '<' || k === '>') && have.some(k => ['basher', 'miner'].includes(k))) out.push('Wände mit Pfeilen lassen sich nur in Pfeilrichtung graben.');
  else if (mats(m).filter(k => k === 'S').length > 200) out.push('Durch Stahl kommt niemand.');
  return out.join(' ');
}
