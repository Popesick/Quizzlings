// Farbpaletten und prozedurale Pixel-Texturen: jede Karte bekommt ihren eigenen Look.
// tones: dunkel → hell, cap: Oberkante, bg: [oben, unten, ferne Silhouette, nahe Silhouette]
export const THEMES = {
  dirt_cavern:  { tex: 'dirt',    tones: [0x4a2c23, 0x6d4029, 0x8a5733, 0xa87242], cap: [0x9bd84a, 0x5fae36, 0x3a7a2e], brick: [0xf3d38a, 0xc79a4e], bg: ['#10263f', '#1f4a63', '#17395a', '#122c47'], motif: 'hills', deco: 'grass' },
  snow_cliff:   { tex: 'ice',     tones: [0x3b6ea8, 0x5790c6, 0x7bb3dd, 0xa9d8f0], cap: [0xffffff, 0xe8f6ff, 0xc4e4f7], brick: [0xffb26b, 0xc97b3f], bg: ['#141b46', '#3d4a8c', '#2a3472', '#1f285d'], motif: 'peaks', deco: 'pine' },
  brick_ruins:  { tex: 'brick',   tones: [0x4b3a4a, 0x7a5a5c, 0x97706a, 0xb58c7d], cap: [0xc9c08a, 0x8f9a5a, 0x66703f], brick: [0xffe08a, 0xc9a03f], bg: ['#1c1b33', '#54415f', '#3a2f50', '#2a2340'], motif: 'ruins', deco: 'grass' },
  copper_works: { tex: 'plate',   tones: [0x5a2f22, 0x8a4a2d, 0xae6439, 0xd08a52], cap: [0xf0b877, 0xd08a52, 0x8a4a2d], brick: [0x9ff0dc, 0x4fa898], bg: ['#0c2527', '#1f4c4a', '#17393a', '#112c2e'], motif: 'pipes', deco: 'none' },
  crystal_cave: { tex: 'crystal', tones: [0x33306e, 0x4c479b, 0x6d66c4, 0x9a94ea], cap: [0xd7d2ff, 0x9a94ea, 0x6d66c4], brick: [0xffe39a, 0xd0a04a], bg: ['#0b1030', '#1b2354', '#161c49', '#10163b'], motif: 'crystals', deco: 'shard' },
  sun_temple:   { tex: 'block',   tones: [0x8a6432, 0xb98a46, 0xd3a75c, 0xecc97e], cap: [0xfff0b8, 0xecc97e, 0xb98a46], brick: [0x8fe3ff, 0x4a9cc0], bg: ['#17383f', '#2c6a66', '#22555a', '#1b454b'], motif: 'pillars', deco: 'none' },
  fungus_wood:  { tex: 'bark',    tones: [0x3a2436, 0x5b3650, 0x7b4a66, 0x9c6580], cap: [0x7fe0b0, 0x46ab88, 0x2c7a68], brick: [0xf6d58f, 0xc4975a], bg: ['#0c2430', '#1c4b52', '#163b44', '#102d37'], motif: 'fungi', deco: 'shroom' },
  ember_rift:   { tex: 'rock',    tones: [0x2b2630, 0x443c49, 0x5d5461, 0x7d7280], cap: [0xa89ba6, 0x7d7280, 0x5d5461], brick: [0xffe9a8, 0xc9a35a], bg: ['#1d0f1c', '#5b2024', '#3d1720', '#2b111c'], motif: 'volcano', deco: 'none' },
  test_lab:     { tex: 'tile',    tones: [0x7f99a6, 0xa9c0ca, 0xc6d8df, 0xe6f1f4], cap: [0xffd23f, 0x2b3a44, 0xa9c0ca], brick: [0xffb45e, 0xc4793a], bg: ['#122b36', '#1f4656', '#1a3a49', '#15303d'], motif: 'lab', deco: 'none' },
  candy_hills:  { tex: 'candy',   tones: [0x7a3b2e, 0xe59bb4, 0xf4bccb, 0xffe0e6], cap: [0xffffff, 0xfff1d6, 0xf4bccb], brick: [0x8a4a2f, 0x5c2f20], bg: ['#2a4f86', '#6fa6cf', '#5688ba', '#4374a8'], motif: 'candy', deco: 'lolly' },
  star_station: { tex: 'plate',   tones: [0x26455c, 0x37637d, 0x4e84a0, 0x7ab2c9], cap: [0xd8f5ff, 0x7ab2c9, 0x4e84a0], brick: [0xffd86b, 0xc79a35], bg: ['#05070f', '#141a33', '#1a2142', '#10162e'], motif: 'stars', deco: 'none' },
};

// Themen der Level-Vorlage. Die benannten bekommen einen festen Look, die „retro“-Karten entstehen aus ihren beiden C64-Farben.
const C64 = { black: 0x3a3a44, white: 0xf4f4f4, red: 0x9a4a42, cyan: 0x7cc7c9, purple: 0x9a57a6, green: 0x5fa653, blue: 0x4a46a4, yellow: 0xd2d977, orange: 0xb07738, brown: 0x7a5a24, light_red: 0xcf8079, dark_grey: 0x5c5c66, grey: 0x85858f, light_green: 0xa6df98, light_blue: 0x8a84dc, light_grey: 0xb2b2bc };
const css = c => '#' + c.toString(16).padStart(6, '0');
function duo(a, b, tex, motif, deco = 'none') {
  const A = C64[a], B = C64[b], night = 0x0b1220;
  return { tex, tones: [mix(A, night, .55), mix(A, night, .22), A, mix(A, 0xffffff, .3)], cap: [mix(B, 0xffffff, .55), mix(B, 0xffffff, .15), mix(B, night, .3)], brick: [0xffe39a, 0xc9a03f],
    bg: [css(mix(B, night, .86)), css(mix(B, night, .6)), css(mix(B, night, .7)), css(mix(B, night, .78))], motif, deco };
}
Object.assign(THEMES, {
  marble_temple: { tex: 'block', tones: [0x8d7f86, 0xc3b7b6, 0xd8cdc8, 0xf0e8e0], cap: [0xffffff, 0xf0e8e0, 0xc3b7b6], brick: [0xffc76b, 0xc98a36], bg: ['#3a1d33', '#8a4a4c', '#6b3745', '#512a3d'], motif: 'pillars', deco: 'none' },
  crystal_cavern: THEMES.crystal_cave, brick_fortress: THEMES.brick_ruins, snow_mountain: THEMES.snow_cliff, fire_lava: THEMES.ember_rift, special_collectible: THEMES.candy_hills,
  industrial_steel: THEMES.copper_works,
  stone_ruins: { ...THEMES.brick_ruins, tex: 'rock', tones: [0x47505a, 0x6b7680, 0x87929a, 0xa9b3b8], cap: [0xb6cf7a, 0x7f9f55, 0x566f45], bg: ['#16232c', '#3b5560', '#2b4350', '#20343f'] },
  ice_crystal: { tex: 'crystal', tones: [0x2f6f9c, 0x4d9cc6, 0x7cc3e2, 0xb6e6f5], cap: [0xffffff, 0xdff6ff, 0xa9dcf0], brick: [0xffb26b, 0xc97b3f], bg: ['#0a1c38', '#1f4a70', '#183c60', '#112e4e'], motif: 'crystals', deco: 'shard' },
  retro_grey_orange: duo('grey', 'orange', 'rock', 'fungi', 'shroom'),
  retro_orange_light_blue: duo('orange', 'light_blue', 'block', 'stars'),
  retro_light_red_orange: duo('light_red', 'orange', 'brick', 'ruins'),
  retro_light_blue_dark_grey: duo('light_blue', 'dark_grey', 'plate', 'lab'),
  retro_green_brown: duo('green', 'brown', 'bark', 'hills', 'grass'),
  retro_light_blue_brown: duo('light_blue', 'brown', 'tile', 'hills'),
  retro_light_red_brown: duo('light_red', 'brown', 'dirt', 'volcano'),
  retro_light_grey_light_red: duo('light_grey', 'light_red', 'candy', 'candy', 'lolly'),
  retro_brown_grey: duo('brown', 'grey', 'bark', 'fungi', 'shroom'),
  retro_black_brown: duo('black', 'brown', 'plate', 'pipes'),
  retro_orange_grey: duo('orange', 'grey', 'brick', 'ruins'),
  retro_light_blue_grey: duo('light_blue', 'grey', 'ice', 'peaks', 'pine'),
});

export const hash = (x, y, s = 0) => {
  let n = Math.imul(x + 374761, 668265263) ^ Math.imul(y + 1274126, 374761393) ^ Math.imul(s + 97, 1103515245);
  n = Math.imul(n ^ n >>> 13, 1274126177);
  return ((n ^ n >>> 16) >>> 0) / 4294967296;
};
const cells = (x, y, s) => { // Voronoi-Zellen: [Abstand zum Rand, Zell-Zufall]
  const gx = Math.floor(x / s), gy = Math.floor(y / s);
  let a = 99, b = 99, id = 0;
  for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) {
    const px = (gx + i + hash(gx + i, gy + j, 1)) * s, py = (gy + j + hash(gx + i, gy + j, 2)) * s;
    const d = Math.hypot(px - x, py - y);
    if (d < a) { b = a; a = d; id = hash(gx + i, gy + j, 3); } else if (d < b) b = d;
  }
  return [b - a, id];
};

const TEX = {
  dirt(x, y) { const [d, r] = cells(x, y, 13); if (r > .72 && d > 2) return d > 5 ? 3 : 2; const n = hash(x >> 1, y >> 1); return n < .16 ? 0 : n > .88 ? 2 : 1; },
  ice(x, y) { const v = (x + y * 2 + Math.floor(hash(x >> 4, y >> 4) * 9)) % 23; return v < 2 ? 3 : v < 5 ? 2 : hash(x >> 2, y) < .12 ? 0 : 1; },
  brick(x, y) { const r = Math.floor(y / 6), o = (x + (r & 1) * 7) % 14; if (y % 6 === 5 || o === 13) return 0; const t = hash(Math.floor((x + (r & 1) * 7) / 14), r); return y % 6 === 0 || o === 0 ? 3 : t > .6 ? 2 : 1; },
  plate(x, y) { const u = x % 20, v = y % 16; if (u === 19 || v === 15) return 0; if (u === 0 || v === 0) return 3; if ((u === 3 || u === 15) && (v === 3 || v === 11)) return 3; return hash(Math.floor(x / 20), Math.floor(y / 16)) > .55 ? 2 : 1; },
  crystal(x, y) { const [d, r] = cells(x, y * .7, 12); return d < 1 ? 0 : d < 2.2 ? 3 : r > .5 ? 2 : 1; },
  block(x, y) { const r = Math.floor(y / 12), o = (x + (r & 1) * 12) % 24; if (y % 12 === 11 || o === 23) return 0; if (y % 12 === 0 || o === 0) return 3; const v = y % 12, gl = hash(Math.floor((x + (r & 1) * 12) / 24), r) > .7; return gl && o > 8 && o < 15 && v > 3 && v < 8 && (o === 9 || o === 14 || v === 4 || v === 7) ? 1 : 2; },
  bark(x, y) { const v = Math.floor(y / 3 + Math.sin(x / 9) * 1.6 + 40) % 4; return hash(x >> 3, y >> 1) < .08 ? 3 : [0, 1, 2, 1][v]; },
  rock(x, y) { const [d, r] = cells(x, y, 16); return d < 1.3 ? 0 : r > .66 ? 2 : hash(x, y) > .93 ? 3 : 1; },
  tile(x, y) { const u = x % 16, v = y % 16; return u === 15 || v === 15 ? 0 : u === 0 || v === 0 ? 3 : hash(x >> 4, y >> 4) > .75 ? 1 : 2; },
  candy(x, y, d) { if (d > 9 + 2 * Math.sin(x / 6)) return hash(x >> 1, y >> 1, 4) > .93 ? 1 : 0; return (x + y) % 12 < 5 ? 3 : 1; },
};
function mix(a, b, t) { return [16, 8, 0].reduce((o, s) => o | Math.round((a >> s & 255) * (1 - t) + (b >> s & 255) * t) << s, 0); }

export function texel(th, m, x, y, e) {
  if (m === 2) { // Stahl: auf jeder Karte gleich, damit man ihn sofort erkennt
    const u = x % 8, v = y % 8;
    if (!e.top || e.left) return 0xe3edf2;
    if (e.bottom || e.right) return 0x37444f;
    if (u === 7 || v === 7) return 0x54646f;
    if (u === 0 || v === 0) return 0xb9c8d1;
    return u === 3 && v === 3 ? 0x54646f : (x + y >> 3) & 1 ? 0x8b9ca8 : 0x98a9b4;
  }
  const t = TEX[th.tex](x, y, e.top);
  let c = th.tones[t];
  if (m === 4 || m === 8) { // One-Way: Pfeile zeigen die erlaubte Grabrichtung
    const u = m === 4 ? x % 12 : 11 - x % 12, v = Math.abs(y % 12 - 5);
    c = mix(c, 0x10131a, .25);
    if (v < 5 && (u === 8 - v || u === 7 - v)) return 0xffd23f;
  }
  const ragged = e.top + (hash(x, 7) > .5 ? 1 : 0);
  if (ragged < 2 && e.top < 2) return th.cap[0];
  if (ragged < 4) return th.cap[1];
  if (ragged === 4 && th.deco !== 'none') return th.cap[2];
  if (e.left) return mix(c, 0xffffff, .22);
  if (e.right || e.bottom) return mix(c, 0x000010, .38);
  return c;
}

export function paintDeco(t) {
  const { deco, cap } = t.theme;
  if (deco === 'none') return;
  const put = (x, y, c) => { if (x >= 0 && x < t.w && y >= 0 && y < t.h && !t.mask[y * t.w + x]) t.pixel(x, y, c); };
  for (let x = 4; x < t.w - 4; x++) for (let y = 12; y < t.h; y++) {
    if (t.mask[y * t.w + x] !== 1 || t.mask[(y - 1) * t.w + x]) continue;
    const r = hash(x, y, 9);
    if (deco === 'grass') {
      if (r < .3) { put(x, y - 1, cap[0]); if (r < .12) put(x, y - 2, cap[1]); }
      if (r > .985) { for (let i = 1; i < 5; i++) put(x, y - i, cap[1]); for (const [i, j] of [[0, 6], [-1, 5], [1, 5], [0, 4]]) put(x + i, y - j, r > .992 ? 0xffe27a : 0xf6f0ff); put(x, y - 5, 0xff9e3d); }
    } else if (deco === 'pine' && r > .984) {
      put(x, y - 1, 0x5b3a2e); put(x, y - 2, 0x5b3a2e);
      for (let i = 0; i < 9; i++) { const w = Math.floor((8 - i) / 2) - (i % 3 === 2 ? 1 : 0); for (let j = -w; j <= w; j++) put(x + j, y - 3 - i, j < 0 && i % 3 === 0 ? 0xf4fbff : 0x2f6f74); }
    } else if (deco === 'shard' && r > .97) {
      const h = 4 + Math.floor(hash(x, y, 3) * 6);
      for (let i = 0; i < h; i++) { put(x, y - 1 - i, 0xc9f7ff); if (i < h - 2) put(x + 1, y - 1 - i, 0x67c6e0); }
    } else if (deco === 'shroom' && r > .972) {
      const h = 3 + Math.floor(hash(x, y, 3) * 5);
      for (let i = 1; i <= h; i++) put(x, y - i, 0xf0e4d0);
      for (let i = -3; i <= 3; i++) { put(x + i, y - h - 1, 0x4fc4e8); if (Math.abs(i) < 3) put(x + i, y - h - 2, i === -1 ? 0xffffff : 0x4fc4e8); if (Math.abs(i) < 2) put(x + i, y - h - 3, 0x9be8f7); }
    } else if (deco === 'lolly' && r > .982) {
      const h = 7;
      for (let i = 1; i <= h; i++) put(x, y - i, 0xffffff);
      for (let j = -3; j <= 3; j++) for (let i = -3; i <= 3; i++) if (i * i + j * j < 11) put(x + i, y - h - 3 + j, (Math.floor(Math.atan2(j, i) * 1.6 + Math.hypot(i, j) * .9 + 9) & 1) ? 0xffffff : 0x45c1b0);
    }
  }
}
