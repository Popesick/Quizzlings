// Titelbild: die Buchstaben sind echtes Terrain, auf dem Quizzlings herumklettern.
import { Simulation } from './simulation.js';
const GLYPH = { Q: '01110100011000110001101011001001101', U: '10001100011000110001100011000101110', I: '01110001000010000100001000010001110', Z: '11111000010001000100010001000011111', L: '10000100001000010000100001000011111', N: '10001110011010110011100011000110001', G: '01110100011000010111100011000101110', S: '01111100001000001110000010000111110' };

export function titleSim(vw, vh) {
  const aspect = vw / vh, rows = aspect >= 1.4 ? ['QUIZZLINGS'] : ['QUIZZ', 'LINGS'];
  const H = Math.ceil(rows.length > 1 ? Math.max(230, 196 / aspect) : Math.max(160, 380 / aspect)), W = Math.ceil(H * aspect);
  const ground = Math.round(H * .6), s = 6, terrain = [], cells = [];
  rows.forEach((t, r) => {
    const x0 = Math.round((W - (t.length * 36 - 6)) / 2), y0 = ground - 42 - (rows.length - 1 - r) * 58;
    [...t].forEach((ch, i) => [...GLYPH[ch]].forEach((b, k) => { if (b === '1') cells.push([x0 + i * 36 + k % 5 * s, y0 + (k / 5 | 0) * s]); }));
  });
  terrain.push({ rect: [0, ground, W, H - ground] });
  for (const [x, y] of cells) terrain.push({ rect: [x, y, s, s], mat: 'brick' });
  const map = { width: W, height: H, theme: 'dirt_cavern', terrain, trapdoors: [{ x: Math.round(W * .5) + 14, y: Math.max(10, ground - 42 * rows.length - (rows.length - 1) * 16 - 30), dir: 1 }], exits: [], hazards: [] };
  const sim = new Simulation(map, { skills: {}, startReleaseRate: 40, minReleaseRate: 1, timeLimitSec: 1e7, totalQuizzlings: rows.length > 1 ? 10 : 16 });
  const has = new Set(cells.map(c => c.join()));
  for (const [x, y] of cells) for (let j = 0; j < s; j++) for (let i = 0; i < s; i++) {
    const up = has.has(`${x},${y - s}`), down = has.has(`${x},${y + s}`), left = has.has(`${x - s},${y}`);
    sim.terrain.pixel(x + i, y + j, j === 0 && !up ? 0xfffbe2 : i === 0 && !left ? 0xffe88f : j > 3 && !down ? 0xe08a2c : 0xffd23f);
  }
  const step = sim.step.bind(sim);
  sim.step = () => { step(); for (const q of sim.list) q.isClimber = q.isFloater = true; sim.events.length = 0; };
  for (let i = 0; i < 420; i++) sim.step();
  return sim;
}
