// Liest die Kartenformen aus dem Gmod2-Abbild von „Lemmings Reloaded“ (lemmings.bin). Nur als Daten: Der kleine 6502-Interpreter
// führt ausschließlich die Entpackroutine des Moduls aus, und zwar in einem eigenen 64-KB-Speicher ohne Zugriff auf irgendetwas sonst.
//
// Aufbau: 64 Bänke zu 8 KB. Bank 0 enthält ab $0786 das Dateiverzeichnis (133 × Bank, Offset lo/hi), jede Datei beginnt mit Länge + Ladeadresse.
// Eine Kartendatei enthält einen Kopf mit Zeigern auf Zeichensatz (8 Byte je Zeichen), Kachelplan, Materialtabelle (1 Byte je Zeichen)
// und Kachelaufbau (Zeichen je Kachel) sowie Kachelmaß und Kartenmaß. Material = oberes Halbbyte der Materialtabelle.
import { readFileSync } from 'node:fs';
const DIR = 0x786, FILES = 133, UNPACK = 0x1a5;
const ASM = `
ADC:i=69,z=65,zx=75,a=6d,ax=7d,ay=79,ix=61,iy=71
AND:i=29,z=25,zx=35,a=2d,ax=3d,ay=39,ix=21,iy=31
ASL:n=0a,z=06,zx=16,a=0e,ax=1e
BCC:r=90
BCS:r=b0
BEQ:r=f0
BIT:z=24,a=2c
BMI:r=30
BNE:r=d0
BPL:r=10
BRK:n=00
BVC:r=50
BVS:r=70
CLC:n=18
CLD:n=d8
CLI:n=58
CLV:n=b8
CMP:i=c9,z=c5,zx=d5,a=cd,ax=dd,ay=d9,ix=c1,iy=d1
CPX:i=e0,z=e4,a=ec
CPY:i=c0,z=c4,a=cc
DEC:z=c6,zx=d6,a=ce,ax=de
DEX:n=ca
DEY:n=88
EOR:i=49,z=45,zx=55,a=4d,ax=5d,ay=59,ix=41,iy=51
INC:z=e6,zx=f6,a=ee,ax=fe
INX:n=e8
INY:n=c8
JMP:a=4c,ind=6c
JSR:a=20
LDA:i=a9,z=a5,zx=b5,a=ad,ax=bd,ay=b9,ix=a1,iy=b1
LDX:i=a2,z=a6,zy=b6,a=ae,ay=be
LDY:i=a0,z=a4,zx=b4,a=ac,ax=bc
LSR:n=4a,z=46,zx=56,a=4e,ax=5e
NOP:n=ea
ORA:i=09,z=05,zx=15,a=0d,ax=1d,ay=19,ix=01,iy=11
PHA:n=48
PHP:n=08
PLA:n=68
PLP:n=28
ROL:n=2a,z=26,zx=36,a=2e,ax=3e
ROR:n=6a,z=66,zx=76,a=6e,ax=7e
RTI:n=40
RTS:n=60
SBC:i=e9,z=e5,zx=f5,a=ed,ax=fd,ay=f9,ix=e1,iy=f1
SEC:n=38
SED:n=f8
SEI:n=78
STA:z=85,zx=95,a=8d,ax=9d,ay=99,ix=81,iy=91
STX:z=86,zy=96,a=8e
STY:z=84,zx=94,a=8c
TAX:n=aa
TAY:n=a8
TSX:n=ba
TXA:n=8a
TXS:n=9a
TYA:n=98`;
const OPS = {};
for (const t of ASM.trim().split('\n')) { const [op, r] = t.split(':'); for (const e of r.split(',')) { const [m, o] = e.split('='); OPS[parseInt(o, 16)] = [op, m]; } }

class Cpu{constructor(mem){this.m=mem;this.a=this.x=this.y=0;this.s=0xff;this.c=this.z=this.n=this.v=0;this.pc=0;this.steps=0}
 rd(a){return this.m[a&0xffff]} wr(a,v){this.m[a&0xffff]=v&255}
 push(v){this.wr(0x100+this.s,v);this.s=this.s-1&255} pop(){this.s=this.s+1&255;return this.rd(0x100+this.s)}
 nz(v){v&=255;this.z=v===0;this.n=v>>7;return v}
 call(pc,max=5e6){this.push(0xff);this.push(0xfe);this.pc=pc;while(this.pc!==0xffff){this.step();if(++this.steps>max)throw Error('zu lang '+this.pc.toString(16))}}
 step(){const o=this.rd(this.pc),e=OPS[o];if(!e)throw Error('Opcode '+o.toString(16)+' @'+this.pc.toString(16));const [op,m]=e;let p=this.pc+1,ad=0;const b=()=>this.rd(p++),w=()=>b()|b()<<8;
 switch(m){case'i':ad=p++;break;case'z':ad=b();break;case'zx':ad=b()+this.x&255;break;case'zy':ad=b()+this.y&255;break;case'a':ad=w();break;case'ax':ad=w()+this.x;break;case'ay':ad=w()+this.y;break;case'ix':{const z=b()+this.x&255;ad=this.rd(z)|this.rd(z+1&255)<<8;break}case'iy':{const z=b();ad=(this.rd(z)|this.rd(z+1&255)<<8)+this.y;break}case'ind':{const z=w();ad=this.rd(z)|this.rd(z+1)<<8;break}case'r':{const d=b();ad=p+(d>127?d-256:d);break}}
 this.pc=p;const br=c=>{if(c)this.pc=ad&0xffff},cmp=r=>{const t=r-this.rd(ad);this.c=t>=0?1:0;this.nz(t)},adc=v=>{const t=this.a+v+this.c;this.v=(~(this.a^v)&(this.a^t)&128)?1:0;this.c=t>255?1:0;this.a=this.nz(t)};
 const rmw=f=>{if(m==='n')this.a=this.nz(f(this.a));else this.wr(ad,this.nz(f(this.rd(ad))))};
 switch(op){case'LDA':this.a=this.nz(this.rd(ad));break;case'LDX':this.x=this.nz(this.rd(ad));break;case'LDY':this.y=this.nz(this.rd(ad));break;case'STA':this.wr(ad,this.a);break;case'STX':this.wr(ad,this.x);break;case'STY':this.wr(ad,this.y);break;
 case'TAX':this.x=this.nz(this.a);break;case'TAY':this.y=this.nz(this.a);break;case'TXA':this.a=this.nz(this.x);break;case'TYA':this.a=this.nz(this.y);break;case'TSX':this.x=this.nz(this.s);break;case'TXS':this.s=this.x;break;
 case'INX':this.x=this.nz(this.x+1);break;case'INY':this.y=this.nz(this.y+1);break;case'DEX':this.x=this.nz(this.x-1);break;case'DEY':this.y=this.nz(this.y-1);break;case'INC':this.wr(ad,this.nz(this.rd(ad)+1));break;case'DEC':this.wr(ad,this.nz(this.rd(ad)-1));break;
 case'AND':this.a=this.nz(this.a&this.rd(ad));break;case'ORA':this.a=this.nz(this.a|this.rd(ad));break;case'EOR':this.a=this.nz(this.a^this.rd(ad));break;case'ADC':adc(this.rd(ad));break;case'SBC':adc(255-this.rd(ad));break;case'CMP':cmp(this.a);break;case'CPX':cmp(this.x);break;case'CPY':cmp(this.y);break;
 case'BIT':{const v=this.rd(ad);this.z=(v&this.a)===0;this.n=v>>7;this.v=v>>6&1;break}
 case'ASL':rmw(v=>{this.c=v>>7;return v<<1&255});break;case'LSR':rmw(v=>{this.c=v&1;return v>>1});break;case'ROL':rmw(v=>{const c=this.c;this.c=v>>7;return(v<<1|c)&255});break;case'ROR':rmw(v=>{const c=this.c;this.c=v&1;return v>>1|c<<7});break;
 case'BCC':br(!this.c);break;case'BCS':br(this.c);break;case'BEQ':br(this.z);break;case'BNE':br(!this.z);break;case'BMI':br(this.n);break;case'BPL':br(!this.n);break;case'BVC':br(!this.v);break;case'BVS':br(this.v);break;
 case'CLC':this.c=0;break;case'SEC':this.c=1;break;case'CLV':this.v=0;break;case'CLD':case'SED':case'SEI':case'CLI':case'NOP':break;
 case'JMP':this.pc=ad;break;case'JSR':this.push(p-1>>8);this.push(p-1&255);this.pc=ad;break;case'RTS':{const l=this.pop();this.pc=(l|this.pop()<<8)+1&0xffff;if(this.pc===0xffff)this.pc=0xffff;break}
 case'PHA':this.push(this.a);break;case'PLA':this.a=this.nz(this.pop());break;case'PHP':this.push(this.n<<7|this.v<<6|48|(this.z?2:0)|this.c);break;case'PLP':{const v=this.pop();this.n=v>>7;this.v=v>>6&1;this.z=(v>>1&1)===1;this.c=v&1;break}default:throw Error(op)}}}

function unpack(rom, i) {
  const p = rom[DIR + i * 3] * 8192 + (rom[DIR + i * 3 + 1] | rom[DIR + i * 3 + 2] << 8);
  const len = (rom[p] | rom[p + 1] << 8) - 2, load = rom[p + 2] | rom[p + 3] << 8, end = load + len, mem = new Uint8Array(65536);
  mem.set(rom.subarray(UNPACK, UNPACK + 0x200), 0xc000);
  mem.set(rom.subarray(p + 4, p + 4 + len), load);
  const cpu = new Cpu(mem), wr = cpu.wr.bind(cpu);
  let lo = 65536, hi = 0;
  cpu.wr = (a, v) => { a &= 0xffff; if (a >= 0x200 && (a < 0xc000 || a >= 0xc200)) { if (a < lo) lo = a; if (a > hi) hi = a; } wr(a, v); };
  cpu.a = end & 255; cpu.x = end >> 8;
  cpu.call(0xc000);
  return { base: lo, f: mem.slice(lo, hi + 1) };
}

/** Aufbau eines Kopfs prüfen: Zeiger müssen aufsteigend in der Datei liegen und zu den Maßen passen. */
function header(f, base, o) {
  const w = o => f[o] | f[o + 1] << 8, p = [0, 2, 4, 6, 8].map(k => w(o + k) - base), [a, b, c, d, e] = p, n = w(o + 15);
  return a >= 0 && a < b && b <= c && c < d && d <= e && e <= f.length && (b - a) % 8 === 0 && (e - d) * 8 === b - a && f[o + 13] * f[o + 14] === n && n <= d - c && d - c < n + 400 && f[o + 11] % 9 && f[o + 11] < 9 && f[o + 12] && f[o + 12] < 9 ? p : null;
}
const MATERIAL = { 0: '#', 1: '.', 2: 'E', 3: '~', 7: '+', 9: '*', 10: 'S', 12: '~', 13: '<', 14: '>', 15: '!' };
/** Karte → 22 Zeilen (die Vorlage zeigt nur 21, die unterste liegt im Original hinter der Leiste, trägt aber) aus { m: Material wie in der Vorlage, bits: 8 Bytes, 1 = Pixel gesetzt }. */
function decode({ base, f }) {
  let h = -1, p;
  for (let o = 0; o < f.length - 0x30 && h < 0; o++) { p = header(f, base, o); if (p) h = o; }
  if (h < 0) throw Error('Kein Kartenkopf gefunden');
  const [chars, end, plan, attr, meta] = p, tw = f[h + 11], th = f[h + 12], mw = f[h + 13], n = (end - chars) / 8;
  return Array.from({ length: 22 }, (_, y) => Array.from({ length: mw * tw }, (_, x) => {
    const t = f[plan + (y / th | 0) * mw + (x / tw | 0)], c = tw * th > 1 ? f[meta + t * tw * th + y % th * tw + x % tw] : t;
    if (c >= n) throw Error('Zeichen außerhalb des Zeichensatzes');
    const a = f[attr + c], multi = a & 8, bits = Array.from(f.subarray(chars + c * 8, chars + c * 8 + 8), b => multi ? (b | b >> 1) & 0x55 | (b | b << 1) & 0xaa : b);
    // Anteile der drei Zeichenfarben: [mc1, mc2, eigene Farbe], für die Unterscheidung von Wasser und Lava
    const ink = [0, 0, 0]; for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i += 2) { const v = f[chars + c * 8 + j] >> 6 - i & 3; if (v) ink[multi ? v - 1 : 2]++; }
    const k = MATERIAL[a >> 4] || '#';
    return { m: k === '#' && !bits.some(Boolean) ? ' ' : k, bits, ink, color: multi ? a & 7 : a & 15 };
  }));
}

export function importRom(file) {
  const rom = readFileSync(file);
  if (rom.length !== 524288) throw Error('Erwartet wird das 512-KB-Abbild lemmings.bin');
  if (rom[DIR] > 63) throw Error('Kein Dateiverzeichnis gefunden');
  const load = id => unpack(rom, parseInt(id.replace('map_', ''), 16));
  return {
    shape: id => decode(load(id)),
    /** Tödliche Fallhöhe des Levels (Byte $4B im Levelkopf). Teilen sich zwei Level eine Karte, entscheiden Gruppengröße (Byte $24) und Skills. */
    fatal(l) {
      const { base, f } = load(l.mapId), want = Uint8Array.from(Object.values(l.skills)).sort().join(), hit = [];
      for (let o = 0; o < f.length - 0x50; o++) if (header(f, base, o)) {
        const skills = [0x27, 0x28].map(k => f.slice(o + k, o + k + 8).map(b => b === 255 ? 0 : b).sort().join());
        hit.push({ fatal: f[o + 0x4b], score: (f[o + 0x24] === l.parameters.totalQuizzlings ? 1 : 0) + (skills.includes(want) ? 2 : 0) });
      }
      return hit.sort((a, b) => b.score - a.score)[0].fatal;
    },
  };
}
