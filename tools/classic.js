// Die 15 eigenen Level (Gruppe „Claude Bonus-Level“). tools/make-levels.js hängt sie hinter die Vorlagen-Level.
const R = (x, y, w, h, mat) => mat ? { rect: [x, y, w, h], mat } : { rect: [x, y, w, h] };
const H = (x, w, y, h) => ({ hill: [x, w, y, h] });
const S = (x, y, w, h) => ({ stal: [x, y, w, h] });
const P = (...p) => ({ poly: p });

export const maps = [
  { id: 'map_dig', height: 160, steelRects: [], hazards: [], width: 480, theme: 'dirt_cavern',
    terrain: [R(30, 70, 300, 30), R(30, 40, 10, 30), R(320, 40, 10, 30), R(0, 128, 480, 32), P(0, 0, 60, 0, 34, 14, 12, 34, 0, 60), P(480, 0, 360, 0, 400, 16, 440, 24, 480, 70),
      H(170, 60, 70, 5), H(250, 50, 70, 4), H(160, 90, 128, 5), S(60, 100, 26, 12), S(120, 100, 16, 7), S(210, 100, 34, 13), S(280, 100, 20, 9)],
    trapdoors: [{ x: 90, y: 18, dir: 1 }], exits: [{ x: 430, y: 128 }] },
  { id: 'map_cliff', height: 160, steelRects: [], hazards: [], width: 480, theme: 'snow_cliff',
    terrain: [R(0, 50, 200, 110), R(200, 140, 280, 20), P(480, 0, 480, 140, 448, 140, 456, 96, 440, 60, 452, 20, 436, 0), H(230, 70, 140, 8), H(316, 60, 140, 6)],
    trapdoors: [{ x: 40, y: 8, dir: 1 }], exits: [{ x: 412, y: 140 }] },
  { id: 'map_bridge', height: 160, steelRects: [], hazards: [], width: 480, theme: 'brick_ruins',
    terrain: [R(0, 100, 230, 60), R(270, 100, 210, 60), R(130, 72, 12, 28), R(0, 0, 14, 100), R(462, 40, 18, 60), H(310, 60, 100, 7), R(446, 62, 16, 6)],
    hazards: [{ type: 'water', x: 230, y: 148, w: 40, h: 12 }],
    trapdoors: [{ x: 60, y: 40, dir: 1 }], exits: [{ x: 420, y: 100 }] },
  { id: 'map_steel', height: 160, steelRects: [], hazards: [], width: 480, theme: 'copper_works',
    terrain: [R(0, 80, 480, 50), R(0, 150, 480, 10), R(330, 56, 60, 24), R(404, 64, 40, 16), S(60, 130, 18, 6), S(300, 130, 22, 6), S(380, 130, 14, 5)],
    steelRects: [{ x: 40, y: 20, w: 8, h: 64 }, { x: 200, y: 20, w: 16, h: 64 }],
    trapdoors: [{ x: 90, y: 22, dir: 1 }], exits: [{ x: 430, y: 150 }] },
  { id: 'map_oneway', height: 160, steelRects: [], hazards: [], width: 560, theme: 'crystal_cave',
    terrain: [R(0, 110, 560, 50), R(200, 60, 40, 50, 'left'), R(400, 94, 12, 16), P(0, 0, 40, 0, 20, 30, 12, 70, 0, 110), P(560, 0, 560, 110, 540, 110, 546, 60, 520, 0), H(440, 40, 110, 5)],
    trapdoors: [{ x: 70, y: 50, dir: 1 }], exits: [{ x: 510, y: 110 }] },
  { id: 'map_tower', height: 160, steelRects: [], hazards: [], width: 480, theme: 'sun_temple',
    terrain: [R(0, 120, 210, 40), R(160, 20, 40, 100, 'left'), R(200, 120, 200, 15), R(200, 150, 280, 10), R(400, 30, 80, 130), R(380, 58, 20, 12), R(0, 0, 12, 120)],
    steelRects: [{ x: 200, y: 120, w: 10, h: 40 }],
    trapdoors: [{ x: 60, y: 62, dir: 1 }], exits: [{ x: 236, y: 150 }] },
  { id: 'map_doors', height: 160, steelRects: [], hazards: [], width: 640, theme: 'fungus_wood',
    terrain: [R(0, 100, 180, 60), R(108, 78, 10, 22), R(215, 130, 230, 30), R(440, 60, 200, 100), P(640, 0, 640, 60, 618, 60, 610, 20, 590, 0), H(550, 50, 60, 5), H(340, 50, 130, 5)],
    hazards: [{ type: 'water', x: 180, y: 148, w: 35, h: 12 }],
    trapdoors: [{ x: 50, y: 44, dir: 1 }, { x: 510, y: 8, dir: -1 }], exits: [{ x: 312, y: 130 }] },
  { id: 'map_lava', height: 160, steelRects: [], hazards: [], width: 480, theme: 'ember_rift',
    terrain: [R(40, 50, 212, 20), R(40, 0, 8, 50), R(205, 50, 45, 16, 'cut'), R(250, 0, 30, 70), R(40, 110, 440, 50), R(0, 0, 40, 160), R(240, 70, 40, 40), P(480, 0, 480, 110, 462, 110, 452, 50, 470, 0), S(70, 70, 24, 12), S(140, 70, 18, 9), H(330, 50, 110, 6)],
    hazards: [{ type: 'lava', x: 205, y: 54, w: 45, h: 12 }],
    trapdoors: [{ x: 80, y: 10, dir: 1 }], exits: [{ x: 430, y: 110 }] },
  { id: 'map_shaft', height: 160, steelRects: [], hazards: [], width: 320, theme: 'test_lab',
    terrain: [R(108, 50, 104, 4), R(108, 85, 104, 4), R(108, 120, 104, 4), R(60, 150, 260, 10), R(250, 60, 40, 8), R(30, 40, 40, 8), R(24, 100, 44, 8)],
    steelRects: [{ x: 100, y: 14, w: 8, h: 146 }, { x: 212, y: 14, w: 8, h: 114 }],
    trapdoors: [{ x: 160, y: 10, dir: 1 }], exits: [{ x: 290, y: 150 }] },
  { id: 'map_candy', height: 160, steelRects: [], hazards: [], width: 640, theme: 'candy_hills',
    terrain: [R(0, 120, 200, 40), R(236, 120, 224, 40), R(320, 70, 30, 50), R(460, 96, 180, 64), H(60, 60, 120, 6), H(380, 44, 120, 5), H(490, 46, 96, 6), { ell: [335, 70, 24, 9] }],
    hazards: [{ type: 'water', x: 200, y: 146, w: 36, h: 14 }],
    trapdoors: [{ x: 40, y: 62, dir: 1 }], exits: [{ x: 590, y: 96 }] },
  { id: 'map_final', height: 160, steelRects: [], hazards: [], width: 960, theme: 'star_station',
    terrain: [R(0, 100, 200, 60), R(150, 74, 10, 26), R(240, 100, 180, 60), R(420, 140, 540, 20), R(560, 120, 60, 20), R(760, 110, 200, 50), R(0, 0, 10, 100), H(290, 60, 100, 6), H(650, 40, 140, 4), R(820, 60, 40, 8), R(300, 40, 60, 8)],
    steelRects: [{ x: 560, y: 30, w: 60, h: 90 }],
    hazards: [{ type: 'lava', x: 200, y: 148, w: 40, h: 12 }],
    trapdoors: [{ x: 60, y: 40, dir: 1 }], exits: [{ x: 910, y: 110 }] },
];

const L = (rating, title, accessCode, mapId, n, [b, s, g], rr, time, skills, hint, cam = 0) =>
  ({ rating, title, accessCode, mapId, cameraStartX: cam, totalQuizzlings: n, saveBronze: b, saveSilver: s, saveGold: g, minReleaseRate: rr, startReleaseRate: rr, timeLimitSec: time,
    skills: Object.fromEntries(['climber', 'floater', 'bomber', 'blocker', 'builder', 'basher', 'miner', 'digger'].map(k => [k, skills[k] || 0])), hint });

export const levels = [
  L('Fun', 'Einfach graben!', 'QUIZ', 'map_dig', 10, [1, 5, 10], 50, 300, { digger: 10 }, 'Wähle den Digger und tippe einen Quizzling an. Er gräbt senkrecht nach unten, die anderen folgen.'),
  L('Fun', 'Schirm auf!', 'FLUG', 'map_cliff', 10, [3, 7, 10], 25, 240, { floater: 10 }, 'Mehr als 63 Pixel Fall überlebt niemand. Gib jedem rechtzeitig einen Schirm.'),
  L('Fun', 'Trockenen Fußes', 'STEG', 'map_bridge', 20, [8, 14, 20], 40, 300, { climber: 5, blocker: 5, bomber: 5, builder: 10, basher: 5 }, 'Schick erst einen Kletterer über die Mauer. Er baut die Brücke, während die anderen sicher warten.'),
  L('Tricky', 'Unter dem Stahl durch', 'ERZE', 'map_steel', 30, [12, 22, 30], 60, 240, { miner: 1 }, 'Stahl lässt sich nicht abtragen. Aber was liegt darunter?'),
  L('Tricky', 'Ein Stollen für alle', 'WAND', 'map_cliff', 30, [12, 24, 30], 40, 180, { miner: 1 }, 'Der Miner gräbt schräg nach unten. Der Erste muss es richten.'),
  L('Tricky', 'Genau abgezählt', 'ZWEI', 'map_bridge', 40, [15, 30, 40], 60, 210, { climber: 1, builder: 2, basher: 1 }, 'Jeder Skill reicht genau einmal. Fang die Brücke knapp vor der Kante an.'),
  L('Taxing', 'Einbahnstraße', 'PFEI', 'map_oneway', 25, [12, 20, 24], 30, 300, { climber: 2, blocker: 1, basher: 1, bomber: 1, builder: 1 }, 'Die Pfeile zeigen, aus welcher Richtung gegraben werden darf.'),
  L('Taxing', 'Der Athlet', 'TURM', 'map_tower', 30, [10, 20, 30], 50, 300, { climber: 1, floater: 1, basher: 1, digger: 1 }, 'Ein Quizzling kann klettern und schweben zugleich.'),
  L('Taxing', 'Zwei Falltüren', 'DUOS', 'map_doors', 30, [14, 22, 30], 20, 300, { climber: 1, builder: 2, basher: 1, miner: 1 }, 'Rechts eilt es, links kannst du dir Zeit lassen.', 400),
  L('Mayhem', 'Tempo 99', 'GLUT', 'map_lava', 80, [40, 60, 70], 99, 180, { blocker: 1, digger: 1, basher: 1 }, 'Die Lava ist nah. Wer hält die Menge auf?'),
  L('Mayhem', 'Kehrtwende', 'DREH', 'map_oneway', 40, [20, 30, 40], 50, 270, { climber: 1, builder: 2, basher: 1 }, 'Ein Builder, der an eine Wand stößt, dreht um.'),
  L('Mayhem', 'Der lange Weg', 'STERN'.slice(0, 4), 'map_final', 50, [20, 35, 50], 50, 420, { climber: 1, builder: 4, basher: 2 }, 'Mauer, Abgrund, Stahl, Stufe. Eins nach dem anderen.'),
  L('Special', 'Süße Freiheit', 'KEKS', 'map_candy', 30, [10, 20, 29], 20, 420, { climber: 10, floater: 10, bomber: 10, blocker: 10, builder: 10, basher: 10, miner: 10, digger: 10 }, 'Von allem zehn. Hier darfst du ausprobieren.'),
  L('Special', 'Drei Knaller', 'BUMM', 'map_shaft', 20, [8, 14, 17], 70, 180, { bomber: 3 }, 'Dünne Böden, dicke Wände. Jeder Knall kostet einen Quizzling.'),
  L('Special', 'Zuckerschock', 'BONB', 'map_candy', 60, [30, 50, 58], 60, 300, { bomber: 1, blocker: 1, builder: 4, basher: 1 }, 'Dieselbe Karte, viel weniger Werkzeug.'),
].map((l, i) => ({ index: i + 1, group: 'Claude Bonus-Level', jukeboxTrack: i + 1, ...l }));
