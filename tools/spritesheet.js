// node tools/spritesheet.js → spritesheet/*.png: animierter Bogen (8 × 8 Zellen), derselbe mit Raster und Namen, dazu die unbewegte Vorlage für Bild-KIs (4 × 4 Posen).
import { writeFileSync } from 'node:fs';
import { deflateSync, crc32 } from 'node:zlib';
import { SHEET, original } from '../engine/sprites.js';
const W = 1536, H = 1024, CW = 192, CH = 128, Z = 4;
const L = { A: '010101111101101', B: '110101110101110', C: '011100100100011', D: '110101101101110', E: '111100110100111', F: '111100110100100', G: '011100101101011', H: '101101111101101', I: '111010010010111', J: '001001001101010', K: '101101110101101', L: '100100100100111', M: '101111111101101', N: '110101101101101', O: '010101101101010', P: '110101110100100', R: '110101110101101', S: '011100010001110', T: '111010010010010', U: '101101101101111', W: '101101111111101' };
function png(file, px) {
  const raw = Buffer.alloc(H * (W * 3 + 1));
  for (let y = 0; y < H; y++) px.copy(raw, y * (W * 3 + 1) + 1, y * W * 3, (y + 1) * W * 3);
  const part = (t, d) => { const b = Buffer.alloc(d.length + 12); b.writeUInt32BE(d.length); b.write(t, 4); d.copy(b, 8); b.writeUInt32BE(crc32(b.subarray(4, d.length + 8)), d.length + 8); return b; };
  const head = Buffer.alloc(13); head.writeUInt32BE(W); head.writeUInt32BE(H, 4); head[8] = 8; head[9] = 2;
  writeFileSync(new URL(`../spritesheet/${file}`, import.meta.url), Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), part('IHDR', head), part('IDAT', deflateSync(raw, { level: 9 })), part('IEND', Buffer.alloc(0))]));
}
const paper = () => { const px = Buffer.alloc(W * H * 3); return { px, rect: (x, y, w, h, c) => { const v = parseInt(c.length === 4 ? c.slice(1).replace(/./g, '$&$&') : c.slice(1), 16); for (let j = Math.max(0, y); j < Math.min(H, y + h); j++) for (let i = Math.max(0, x); i < Math.min(W, x + w); i++) px.writeUIntBE(v, (j * W + i) * 3, 3); } }; };
for (const named of [false, true]) {
  const { px, rect } = paper();
  rect(0, 0, W, H, '#ff00ff');
  SHEET.forEach(({ pose, label }, i) => {
    const x0 = (i & 1) * 4 * CW, y0 = (i >> 1) * CH;
    for (let f = 0; f < 4; f++) original(i, f, (x, y, w, h, c) => rect(x0 + f * CW + CW / 2 + x * Z, y0 + (pose === 'HATCH' ? 56 : 112) + y * Z, w * Z, h * Z, c));
    if (named) [...label].forEach((ch, k) => [...L[ch]].forEach((b, n) => b === '1' && rect(x0 + 6 + k * 12 + n % 3 * 3, y0 + 6 + (n / 3 | 0) * 3, 3, 3, '#ffffff')));
  });
  if (named) { for (let x = 0; x <= 8; x++) rect(Math.min(W - 1, x * CW), 0, x === 4 ? 3 : 1, H, '#ffffff'); for (let y = 0; y <= 8; y++) rect(0, Math.min(H - 1, y * CH), W, 1, '#ffffff'); }
  png(named ? 'quizzlings-spritesheet-beschriftet.png' : 'quizzlings-spritesheet.png', px);
}
// Unbewegt: je Pose das deutlichste Bild, achtfach vergrößert
{
  const { px, rect } = paper(), best = { WALKER: 0, BASHER: 2, MINER: 2, SPLATTER: 1, DROWNING: 1, HATCH: 3 };
  rect(0, 0, W, H, '#ff00ff');
  SHEET.forEach(({ pose }, i) => original(i, best[pose] ?? 0, (x, y, w, h, c) => rect(i % 4 * 384 + 192 + x * 8, (i >> 2) * 256 + (pose === 'HATCH' ? 104 : 236) + y * 8, w * 8, h * 8, c)));
  png('vorlage-16-posen.png', px);
}
