// Quizzling-Figuren, Icons und Kartenobjekte, alles aus einzelnen Pixeln gezeichnet.
const C = { body: '#ff6b57', shade: '#c7402f', face: '#ffedcb', eye: '#26202e', curl: '#ffd23f', shoe: '#2b3f8f', arm: '#ff8f78', tool: '#e8eef2', wood: '#a3683a' };
const CW = 32, CH = 34, OX = 16, OY = 28;
const cache = new Map();

function draw(p, pose, f) {
  const body = (ox = 0, oy = 0, eye = 1) => {
    p(ox - 3, oy - 9, 6, 7, C.body); p(ox - 2, oy - 10, 4, 1, C.body); p(ox - 3, oy - 3, 6, 1, C.shade); p(ox - 3, oy - 8, 1, 5, C.shade);
    p(ox, oy - 8, 3, 3, C.face); p(ox + 1 + (eye > 1 ? -1 : 0), oy - 7, 1, eye === 3 ? 1 : 2, C.eye);
    if (eye === 2) p(ox + 2, oy - 7, 1, 2, C.eye);
    // Fragezeichen-Locke
    p(ox - 1, oy - 14, 3, 1, C.curl); p(ox + 2, oy - 13, 1, 1, C.curl); p(ox, oy - 12, 2, 1, C.curl); p(ox, oy - 11, 1, 1, C.curl); p(ox - 2, oy - 13, 1, 1, C.curl);
  };
  const feet = (a, b, y = 0) => { p(a, y - 2, 2, 2, C.shoe); p(b, y - 2, 2, 2, C.shoe); };
  const F = [[-3, 1], [-2, 0], [-1, -1], [-2, 0]][f % 4];
  switch (pose) {
    case 'WALKER': feet(...F); body(0, f % 2 - 1); p(-1 + [1, 0, -1, 0][f % 4], -5 + f % 2, 2, 1, C.arm); break;
    case 'FALLER': feet(-3, 1); body(0, -1, 2); p(-5, -11 + f % 2, 1, 4, C.arm); p(4, -11 + (f + 1) % 2, 1, 4, C.arm); break;
    case 'FLOATER': {
      const s = f % 4 === 1 ? 1 : f % 4 === 3 ? -1 : 0;
      feet(-2, 0); body(0, -1); p(3, -20, 1, 14, C.tool);
      p(-4 + s, -23, 15, 2, '#35c2b1'); p(-2 + s, -25, 11, 2, '#35c2b1'); p(1 + s, -26, 5, 1, '#8ff0e2'); p(-4 + s, -21, 1, 1, '#fff'); p(0 + s, -21, 2, 1, '#fff'); p(5 + s, -21, 2, 1, '#fff'); p(10 + s, -21, 1, 1, '#fff'); break;
    }
    case 'CLIMBER': body(-2, f % 2 ? -1 : 0); p(1, -11 - (f % 4 < 2 ? 1 : -1), 2, 2, C.arm); p(1, -6 + (f % 4 < 2 ? 1 : -1), 2, 2, C.arm); p(0, -2 - (f % 4 < 2 ? 1 : 0), 2, 2, C.shoe); p(-3, -2 + (f % 4 < 2 ? 0 : -1), 2, 2, C.shoe); break;
    case 'BLOCKER': feet(-3, 1); body(0, 0, 2); p(-7, -7 - f % 2, 4, 1, C.arm); p(3, -7 - f % 2, 4, 1, C.arm); p(-8, -9 - f % 2, 1, 4, C.face); p(7, -9 - f % 2, 1, 4, C.face); break;
    case 'BUILDER': feet(-2, 1); body(0, f % 4 === 2 ? 1 : 0); if (f % 4 < 2) { p(2, -5, 2, 1, C.arm); p(3, -7, 5, 2, '#ffe08a'); } else { p(2, -3, 2, 1, C.arm); p(3, -2, 5, 2, '#ffe08a'); } p(-5, -7, 2, 4, C.wood); break;
    case 'SHRUG': feet(-2, 1); body(0, f % 2, 3); p(-5, -8, 2, 1, C.arm); p(3, -8, 2, 1, C.arm); p(-6, -9, 1, 1, C.face); p(5, -9, 1, 1, C.face); break;
    case 'BASHER': { const r = [0, 2, 4, 2][f % 4]; feet(-3, 1); body(r ? 1 : 0, 0); p(2, -6, 2 + r, 2, C.arm); p(3 + r, -7, 2, 3, C.tool); break; }
    case 'MINER': feet(-3, 0); body(-1, f % 4 > 1 ? 1 : 0); if (f % 4 < 2) { p(2, -12, 1, 6, C.wood); p(0, -13, 2, 1, C.tool); p(2, -14, 2, 2, C.tool); p(4, -13, 2, 1, C.tool); } else { p(2, -5, 5, 1, C.wood); p(6, -8, 2, 2, C.tool); p(7, -6, 2, 3, C.tool); p(6, -3, 2, 2, C.tool); } break;
    case 'DIGGER': { const u = f % 2; feet(-3, 1); body(0, u, 2); p(-5, -5 + 2 * u, 2, 4, C.arm); p(3, -5 + 2 * (1 - u), 2, 4, C.arm); p(-5, -2 + 2 * u, 2, 2, C.tool); p(3, -2 + 2 * (1 - u), 2, 2, C.tool); break; }
    case 'OHNO': { const s = f % 2 ? 1 : -1; feet(-3, 1); body(s, 0, 2); p(s - 4, -9, 1, 4, C.arm); p(s + 3, -9, 1, 4, C.arm); p(s, -5, 2, 1, C.eye); break; }
    case 'SPLATTER': { const w = Math.min(7, 2 + f * 2); p(-w, -1, 2 * w, 1, C.shade); p(-w + 1, -2, 2 * w - 3, 1, C.body); if (f < 5) { p(-w, -4 - f, 1, 1, C.curl); p(w, -5 - f, 1, 1, C.body); p(1, -7 - f, 2, 1, C.curl); } break; }
    case 'DROWNING': { const d = Math.min(9, f); const q = (x, y, w, h, c) => { const b = Math.min(0, y + h); if (b > y) p(x, y, w, b - y, c); }; const o = d; q(-3, -9 + o, 6, 6, C.body); q(0, -8 + o, 3, 3, C.face); q(1, -7 + o, 1, 2, C.eye); q(-1, -14 + o, 3, 1, C.curl); q(2, -13 + o, 1, 1, C.curl); q(0, -12 + o, 1, 2, C.curl); q(-5, -11 + o + f % 2, 1, 4, C.arm); q(4, -11 + o, 1, 4, C.arm); break; }
    case 'EXITING': { const h = [0, 3, 5, 6, 5, 3][f % 6]; feet(-3, 1, -h); body(0, -h, 2); p(-5, -12 - h, 1, 4, C.arm); p(4, -12 - h, 1, 4, C.arm); break; }
  }
}

/** Canvas, die nur einmal bemalt wird. Handys verwerfen beim App-Wechsel den Inhalt aller Canvas; sobald der Browser sie wieder freigibt, wird neu gemalt. */
export function painted(w, h, paint) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d'); paint(g);
  c.addEventListener('contextrestored', () => paint(g));
  return c;
}
export function sprite(pose, frame, dir) {
  const k = pose + frame + (dir < 0 ? 'l' : 'r');
  let c = cache.get(k);
  if (!c) {
    c = painted(CW, CH, g => draw((x, y, w, h, col) => { g.fillStyle = col; g.fillRect(dir < 0 ? OX - x - w : OX + x, OY + y, w, h); }, pose, frame));
    cache.set(k, c);
  }
  return c;
}
/** Aufbau des Spritesheets: 8 Spalten, 8 Zeilen, je zwei Posen mit vier Bildern pro Zeile. n = welche Originalbilder gezeigt werden. */
export const SHEET = [
  ['WALKER', 'WALK'], ['FALLER', 'FALL'], ['FLOATER', 'FLOAT'], ['CLIMBER', 'CLIMB'], ['BLOCKER', 'BLOCK'], ['BUILDER', 'BUILD'], ['BASHER', 'BASH'], ['MINER', 'MINE'],
  ['DIGGER', 'DIG'], ['SHRUG', 'SHRUG'], ['OHNO', 'OHNO'], ['EXITING', 'JUMP', [0, 1, 3, 5]], ['SPLATTER', 'SPLAT', [0, 2, 4, 6]], ['DROWNING', 'DROWN', [0, 2, 4, 6]], ['DOOR', 'DOOR'], ['HATCH', 'HATCH'],
].map(([pose, label, n = [0, 1, 2, 3]]) => ({ pose, label, n }));
/** Originalbild einer Tabellenzelle als Rechtecke, Nullpunkt an den Füßen: p(x, y, b, h, Farbe). */
export function original(i, f, p) {
  const { pose, n } = SHEET[i], g = { fillRect(x, y, w, h) { p(x, y, w, h, this.fillStyle); } };
  if (pose === 'DOOR') drawExit(g, 0, 0, f * 8, true); else if (pose === 'HATCH') drawTrapdoor(g, 0, 0, [0, 3, 6, 10][f], true); else draw(p, pose, n[f]);
}
let skin = null;
export const setSkin = s => { skin = s; };
export const customSkin = () => !!skin;
function blit(g, pose, f, x, y, dir = 1) {
  const c = skin[pose]?.[f]; if (!c) return false;
  const old = g.imageSmoothingEnabled;
  g.imageSmoothingEnabled = g.getTransform().a < c.res; g.imageSmoothingQuality = 'high'; // verkleinern weich, vergrößern hart
  g.drawImage(dir < 0 ? c.left : c.right, x + (dir < 0 ? -c.x - c.w + 1 : c.x), y + c.y, c.w, c.h);
  g.imageSmoothingEnabled = old;
  return true;
}
const RATE = { WALKER: 3, FALLER: 3, FLOATER: 5, CLIMBER: 4, BLOCKER: 8, BUILDER: 3, SHRUG: 3, BASHER: 3, MINER: 3, DIGGER: 3, OHNO: 2, SPLATTER: 2, DROWNING: 2, EXITING: 2 };
const LEN = { SPLATTER: 7, DROWNING: 9, EXITING: 6 };
export function drawQuizzling(g, q, x, y) {
  const f = Math.floor(q.animTick / RATE[q.state]) % (LEN[q.state] || 4);
  if (skin && blit(g, q.state, Math.floor(f * 4 / (LEN[q.state] || 4)), x, y, q.dir)) return;
  g.drawImage(sprite(q.state, f, q.dir), x - OX + (q.dir < 0 ? 1 : 0), y - OY);
}

/** Skill-Symbol als Data-URL. */
export function skillIcon(skill) {
  const pose = { climber: ['CLIMBER', 0], floater: ['FLOATER', 0], bomber: ['OHNO', 1], blocker: ['BLOCKER', 0], builder: ['BUILDER', 0], basher: ['BASHER', 2], miner: ['MINER', 0], digger: ['DIGGER', 0] }[skill];
  const own = skin?.[pose[0]]?.[pose[1]];
  if (own) return own.right.toDataURL();
  const c = document.createElement('canvas'), tall = skill === 'floater';
  c.width = tall ? 24 : 19; c.height = tall ? 27 : 16;
  const g = c.getContext('2d');
  if (skill === 'climber') { g.fillStyle = '#8a5733'; g.fillRect(12, 0, 5, 16); g.fillStyle = '#a87242'; g.fillRect(12, 0, 1, 16); }
  g.drawImage(sprite(pose[0], pose[1], 1), -OX + (tall ? 9 : 9), -OY + (tall ? 27 : 16));
  if (skill === 'bomber') { g.fillStyle = '#fff'; for (const [x, y, w, h] of [[16, 1, 3, 1], [16, 2, 1, 1], [16, 3, 3, 1], [18, 4, 1, 1], [16, 5, 3, 1]]) g.fillRect(x, y, w, h); }
  return c.toDataURL();
}

const BITS = {
  pause: ['.##...##.', '####.####', '####.####', '.........', '..#####..', '.#######.', '#########', '#########', '.###.###.'], // Paws!
  play: ['..#......', '..###....', '..#####..', '..#######', '..#######', '..#####..', '..###....', '..#......', '.........'],
  nuke: ['..#####..', '.#######.', '#########', '###.#.###', '..#####..', '...###...', '...###...', '..#####..', '#########'],
  minus: ['.........', '.........', '.........', '.#######.', '.#######.', '.........', '.........', '.........', '.........'],
  plus: ['.........', '...##....', '...##....', '.######..', '.######..', '...##....', '...##....', '.........', '.........'],
  fit: ['###...###', '#.......#', '#..###..#', '...#.#...', '...###...', '#.......#', '#.......#', '###...###', '.........'],
  note: ['...######', '...######', '...#....#', '...#....#', '...#....#', '.###..###', '####.####', '.##...##.', '.........'],
  mute: ['#..######', '.#.######', '..##....#', '...#....#', '...##...#', '.###.#..#', '####..###', '.##...###', '........#'],
  menu: ['.........', '#########', '.........', '.........', '#########', '.........', '.........', '#########', '.........'],
  left: ['...#.....', '..##.....', '.########', '#########', '.########', '..##.....', '...#.....', '.........', '.........'],
  right: ['.....#...', '.....##..', '########.', '#########', '########.', '.....##..', '.....#...', '.........', '.........'],
  both: ['..#...#..', '.##...##.', '#########', '#########', '.##...##.', '..#...#..', '.........', '.........', '.........'],
  restart: ['..####.#.', '.#....##.', '#....###.', '#........', '#.......#', '#.......#', '.#.....#.', '..#####..', '.........'],
  lock: ['..#####..', '.#.....#.', '.#.....#.', '#########', '#########', '####.####', '####.####', '#########', '.........'],
  star: ['....#....', '....#....', '...###...', '#########', '.#######.', '..#####..', '..#####..', '.##...##.', '.#.....#.'],
  map: ['#########', '#.......#', '#.###...#', '#######.#', '#########', '#########', '.........', '.........', '.........'],
  close: ['##.....##', '###...###', '.###.###.', '..#####..', '...###...', '..#####..', '.###.###.', '###...###', '##.....##'],
};
export const icon = (n, cls = '') => `<svg class="ic ${cls}" viewBox="0 0 9 9" aria-hidden="true" shape-rendering="crispEdges"><path d="${BITS[n].map((r, y) => [...r].map((c, x) => c === '#' ? `M${x} ${y}h1v1h-1z` : '').join('')).join('')}"/></svg>`;

export function drawExit(g, x, y, tick, plain) {
  if (skin && !plain && blit(g, 'DOOR', (tick >> 3) % 4, x, y)) return;
  const r = (a, b, w, h, c) => { g.fillStyle = c; g.fillRect(x + a, y + b, w, h); };
  r(-12, -22, 25, 22, '#1d7f83'); r(-10, -25, 21, 3, '#1d7f83'); r(-7, -27, 15, 2, '#1d7f83');
  r(-12, -22, 2, 22, '#49c5bd'); r(-10, -25, 2, 3, '#49c5bd'); r(-7, -27, 15, 1, '#8ff0e2'); r(11, -22, 2, 22, '#0f5359');
  r(-8, -18, 17, 18, '#ffd23f'); r(-6, -20, 13, 2, '#ffd23f'); r(-6, -16, 13, 16, '#ffe88f'); r(-4, -13, 9, 13, '#fffbe2');
  const c = '#e8503c';
  r(-1, -25, 3, 1, c); r(2, -24, 1, 1, c); r(0, -23, 2, 1, c); r(0, -21, 1, 1, c);
  r(-13, -2, 4, 2, '#0f5359'); r(10, -2, 4, 2, '#0f5359');
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const b = (tick >> 3) + i & 1; r(s * 12 - (s < 0 ? 0 : -0), -19 + i * 5, 1, 2, b ? '#fff6c9' : '#f08a3c'); }
}
export function drawTrapdoor(g, x, y, open, plain) {
  if (skin && !plain && blit(g, 'HATCH', Math.round(open / 10 * 3), x, y)) return;
  const r = (a, b, w, h, c) => { g.fillStyle = c; g.fillRect(x + a, y + b, w, h); };
  const o = Math.round(open / 10 * 8);
  r(-15, -6, 30, 6, '#1d7f83'); r(-15, -6, 30, 1, '#8ff0e2'); r(-15, -1, 30, 1, '#0f5359');
  for (let i = -12; i < 13; i += 6) r(i, -4, 2, 2, '#ffd23f');
  if (open) r(-10, -1, 20, 1, '#081c20');
  r(-15, 0, 3, 3, '#0f5359'); r(12, 0, 3, 3, '#0f5359');
  if (o < 8) { r(-12, 0 + (o >> 1), 12 - o, 2, '#ff8f78'); r(o, 0 + (o >> 1), 12 - o, 2, '#ff6b57'); }
  if (o) { r(-12, 0, 2, 2 + o, '#ff8f78'); r(10, 0, 2, 2 + o, '#c7402f'); }
}
