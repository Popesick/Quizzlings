// Web Audio: synthetische Effekte und zwei Musikquellen: 15 eigene, erzeugte Stücke und die Noten aus data/music.json.
export const TRACKS = ['Los geht’s, Locke', 'Schirmherrschaft', 'Mauersegler', 'Kupferkessel', 'Frostfuge', 'Bruchrechnen', 'Kristallklar', 'Tempeltanz', 'Pilzpolka', 'Glutwalzer', 'Rückwärtsgang', 'Sternenmarsch', 'Kekskrümel', 'Kawumm-Blues', 'Zuckerschock'];
export const OWN = TRACKS.length; // danach folgen die Stücke der Musikvorlage
const PROG = [[0, 5, 3, 4], [0, 3, 4, 0], [0, 4, 5, 3], [5, 3, 0, 4], [0, 2, 3, 4], [0, 6, 5, 4]];
const MAJOR = [0, 2, 4, 5, 7, 9, 11], MINOR = [0, 2, 3, 5, 7, 8, 10];

/** Notenzeile aus data/music.json entpacken: [Start, Dauer, Kanal, MIDI-Note] in Sekunden. */
export function unpack({ notes }) {
  const v = i => { let c = notes.charCodeAt(i); if (c > 92) c--; if (c > 60) c--; return c - 35; }, out = [];
  for (let i = 0, t = 0; i < notes.length; i += 6) { t += v(i) * 88 + v(i + 1); const k = v(i + 4) * 88 + v(i + 5); out.push([t / 500, (v(i + 2) * 88 + v(i + 3)) / 500, k % 4 === 3 ? 9 : k % 4, k >> 2]); }
  return out;
}

export class Audio {
  constructor() { this.track = -1; this.musicOn = true; this.sfxOn = true; this.musicVol = this.sfxVol = 50; this.last = {}; this.scores = []; }
  /** Stücke der Musikvorlage hinten an die Liste hängen. */
  addScores(list) { this.scores = list; TRACKS.push(...list.map(s => s.title)); }
  unlock() {
    if (!this.ctx) {
      const A = window.AudioContext || window.webkitAudioContext;
      if (!A) return;
      this.ctx = new A();
      const out = this.ctx.createDynamicsCompressor(); out.connect(this.ctx.destination);
      this.music = this.ctx.createGain(); this.music.gain.value = this.level(true); this.music.connect(out);
      this.sfx = this.ctx.createGain(); this.sfx.gain.value = this.level(false); this.sfx.connect(out);
      const n = this.ctx.sampleRate, b = this.ctx.createBuffer(1, n, n), d = b.getChannelData(0);
      for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
      this.noiseBuf = b;
      setInterval(() => this.schedule(), 90);
      if (this.want != null) this.play(this.want);
    }
    if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
  }
  /** Lautstärke 0 bis 100; 50 ist der Normalwert. */
  level(music) { return music ? (this.musicOn ? .22 * this.musicVol / 50 : 0) : this.sfxOn ? .5 * this.sfxVol / 50 : 0; }
  mix() { if (this.ctx) { this.music.gain.setTargetAtTime(this.level(true), this.ctx.currentTime, .03); this.sfx.gain.setTargetAtTime(this.level(false), this.ctx.currentTime, .01); } }
  setMusic(on) { this.musicOn = on; this.mix(); }
  setSfx(on) { this.sfxOn = on; this.mix(); }
  setVolume(music, sfx) { this.musicVol = music; this.sfxVol = sfx; this.mix(); }
  suspend(on) { if (this.ctx) (on ? this.ctx.suspend() : this.ctx.resume()).catch(() => {}); }

  tone(f, t, d, type = 'square', v = .3, to = f, dest = this.sfx) {
    const o = this.ctx.createOscillator(), g = this.ctx.createGain(), s = this.ctx.currentTime + t;
    o.type = type; o.frequency.setValueAtTime(f, s); if (to !== f) o.frequency.exponentialRampToValueAtTime(Math.max(20, to), s + d);
    g.gain.setValueAtTime(v, s); g.gain.exponentialRampToValueAtTime(.001, s + d);
    o.connect(g).connect(dest); o.start(s); o.stop(s + d + .02);
  }
  noise(t, d, v, freq, type = 'lowpass', dest = this.sfx) {
    const o = this.ctx.createBufferSource(), g = this.ctx.createGain(), f = this.ctx.createBiquadFilter(), s = this.ctx.currentTime + t;
    o.buffer = this.noiseBuf; f.type = type; f.frequency.setValueAtTime(freq, s); if (type === 'lowpass') f.frequency.exponentialRampToValueAtTime(Math.max(60, freq * .15), s + d);
    g.gain.setValueAtTime(v, s); g.gain.exponentialRampToValueAtTime(.001, s + d);
    o.connect(f).connect(g).connect(dest); o.start(s, Math.random() * .5); o.stop(s + d + .02);
  }
  fx(name) {
    if (!this.ctx || this.ctx.state !== 'running' || !this.sfxOn) return;
    const now = this.ctx.currentTime, gap = { dig: .09, exit: .06, boom: .05, brick: .04, splat: .05 }[name] || .02;
    if (now - (this.last[name] ?? -1) < gap) return;
    this.last[name] = now;
    switch (name) {
      case 'letsgo': [392, 523, 659, 784].forEach((f, i) => this.tone(f, i * .09, .16, 'square', .25)); break;
      case 'assign': this.tone(660, 0, .05, 'square', .22); this.tone(990, .05, .08, 'square', .22); break;
      case 'deny': this.tone(170, 0, .1, 'square', .2, 120); break;
      case 'brick': this.tone(300, 0, .04, 'triangle', .35, 200); break;
      case 'brickwarn': this.tone(1320, 0, .09, 'square', .28); this.tone(1320, .12, .09, 'square', .28); break;
      case 'dig': this.noise(0, .05, .16, 900); break;
      case 'clink': this.tone(2100, 0, .16, 'triangle', .4); this.tone(3170, .01, .1, 'sine', .25); break;
      case 'ohno': this.tone(740, 0, .16, 'triangle', .45, 620); this.tone(520, .18, .3, 'triangle', .45, 330); break;
      case 'boom': this.noise(0, .45, .8, 1500); this.tone(130, 0, .3, 'sine', .6, 40); break;
      case 'splat': this.noise(0, .12, .5, 600); this.tone(220, 0, .12, 'square', .2, 60); break;
      case 'splash': this.noise(0, .35, .35, 1700, 'bandpass'); break;
      case 'burn': this.noise(0, .4, .3, 3500, 'highpass'); break;
      case 'fallout': this.tone(700, 0, .4, 'triangle', .25, 120); break;
      case 'exit': this.tone(880, 0, .07, 'square', .18); this.tone(1175, .06, .07, 'square', .18); this.tone(1568, .12, .12, 'square', .18); break;
      case 'gem': this.tone(1319, 0, .07, 'triangle', .4); this.tone(1976, .07, .16, 'triangle', .4); break;
      case 'nuke': for (let i = 0; i < 4; i++) this.tone(440, i * .22, .2, 'sawtooth', .2, 880); break;
      case 'win': [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => this.tone(f, i * .1, .22, 'square', .24)); break;
      case 'lose': [392, 370, 349, 294].forEach((f, i) => this.tone(f, i * .17, .25, 'triangle', .4)); break;
      case 'click': this.tone(520, 0, .04, 'square', .14); break;
    }
  }

  play(i) {
    this.want = i;
    if (!this.ctx) return;
    this.cut();
    this.track = i; this.step = 0; this.loops = 0;
    if (i >= OWN) {
      const score = this.scores[i - OWN];
      this.song = score ? { score, notes: score.list ||= unpack(score), start: this.ctx.currentTime + .1 } : null;
      return;
    }
    let s = 1000 + i * 7919;
    const rnd = () => (s = Math.imul(s ^ s >>> 15, 2246822519) + 3266489917 | 0, ((s ^ s >>> 13) >>> 0) / 4294967296);
    for (let k = 0; k < 5; k++) rnd();
    const minor = i % 3 === 1 || i === 9 || i === 13, waltz = i === 9, len = waltz ? 12 : 16;
    // Zwei Motive (A, B) über eine Akkordfolge, Ablauf A A B A
    const riff = () => Array.from({ length: 4 }, () => { let d = [0, 2, 4][rnd() * 3 | 0]; return Array.from({ length: len }, (_, k) => { const strong = k % 4 === 0; if (!strong && rnd() < (k % 2 ? .72 : .35)) return null; d = strong ? [0, 2, 4, 7][rnd() * 4 | 0] : Math.max(-1, Math.min(9, d + [-2, -1, 1, 2][rnd() * 4 | 0])); return d; }); });
    this.song = { len, scale: minor ? MINOR : MAJOR, root: 45 + rnd() * 9 | 0, prog: PROG[i % PROG.length], a: riff(), b: riff(), dur: 60 / (104 + rnd() * 44) / 4, lead: i % 4 === 3 ? 'triangle' : 'square', swing: i % 5 === 3 ? .2 : 0 };
    this.nextTime = this.ctx.currentTime + .08;
  }
  /** Schon vorausgeplante Noten des alten Stücks verstummen lassen. */
  cut() {
    const old = this.bus, now = this.ctx.currentTime;
    if (old) { old.gain.setTargetAtTime(0, now, .02); setTimeout(() => old.disconnect(), 400); }
    this.bus = this.ctx.createGain(); this.bus.connect(this.music);
  }
  /** Ton mit gehaltener Lautstärke, wie ihn der SID-Chip spielt. */
  note(midi, s, d, type, v) {
    const o = this.ctx.createOscillator(), g = this.ctx.createGain(), e = s + Math.max(.05, d);
    o.type = type; o.frequency.value = 440 * 2 ** ((midi - 69) / 12);
    g.gain.setValueAtTime(0, s); g.gain.linearRampToValueAtTime(v, s + .006); g.gain.exponentialRampToValueAtTime(v * .45, e - .012); g.gain.linearRampToValueAtTime(0, e);
    o.connect(g).connect(this.bus); o.start(s); o.stop(e + .01);
  }
  playScore(s) {
    const now = this.ctx.currentTime, { score, notes } = s;
    if (s.start + (notes[this.step]?.[0] ?? score.dur) < now - .5) s.start = now + .05 - (notes[this.step]?.[0] ?? score.dur); // nach einer Pause weiterspielen statt aufholen
    while (this.song === s) {
      const n = notes[this.step];
      if (!n) {
        if (s.start + score.dur > now + .3) return;
        s.start += score.dur; this.step = 0;
        if (++this.loops >= (score.dur < 40 ? 2 : 1) && this.onEnd) this.onEnd();
        continue;
      }
      const at = s.start + n[0];
      if (at > now + .3) return;
      this.step++;
      const fade = score.loop ? 1 : Math.min(1, (score.dur - n[0]) / 3 + .1), [, d, ch, midi] = n, t = Math.max(0, at - now);
      if (ch === 9) {
        if (midi === 36) this.tone(140, t, .1, 'sine', .8 * fade, 42, this.bus);
        else if (midi === 42) this.noise(t, .04, .16 * fade, 7000, 'highpass', this.bus);
        else this.noise(t, .1, .4 * fade, 1800, 'bandpass', this.bus);
      } else { const w = score.waves[ch]; this.note(midi, now + t, d, w, [.2, .27, .12][ch] * (w === 'triangle' ? 1.9 : w === 'sawtooth' ? .85 : 1) * fade); }
    }
  }
  stop() { if (this.ctx) this.cut(); this.want = null; this.track = -1; this.song = null; }
  schedule() {
    const s = this.song;
    if (!s || this.ctx.state !== 'running') return;
    if (s.score) return this.playScore(s);
    if (this.nextTime < this.ctx.currentTime - .5) this.nextTime = this.ctx.currentTime + .05;
    while (this.song === s && this.nextTime < this.ctx.currentTime + .3) {
      const k = this.step % s.len, bar = Math.floor(this.step / s.len) % 16, chord = s.prog[bar % 4], part = (bar >> 2) === 2 ? s.b : s.a;
      const t = this.nextTime - this.ctx.currentTime + (k & 1 ? s.dur * s.swing : 0);
      const f = (deg, oct) => 440 * 2 ** ((s.root + 12 * oct + 12 * Math.floor(deg / 7) + s.scale[(deg % 7 + 7) % 7] - 69) / 12);
      const n = part[bar % 4][k];
      if (n != null) this.tone(f(chord + n, 2), t, s.dur * 1.9, s.lead, s.lead === 'square' ? .2 : .42, undefined, this.bus);
      if (k % 4 === 0 || (k % 4 === 2 && bar % 2)) this.tone(f(chord + (k % 8 === 4 ? 4 : 0), 0), t, s.dur * 2.4, 'triangle', .6, undefined, this.bus);
      if (bar > 3 && k % 2 === 0) this.tone(f(chord + [0, 2, 4, 2][k / 2 % 4], 1), t, s.dur * .9, 'square', .07, undefined, this.bus);
      if (k % 8 === 0) this.tone(120, t, .09, 'sine', .7, 45, this.bus);
      if (k % 8 === 4) this.noise(t, .09, .3, 2600, 'bandpass', this.bus);
      if (k % 2 === 0) this.noise(t, .025, .1, 7000, 'highpass', this.bus);
      this.nextTime += s.dur;
      if (++this.step >= s.len * 16) { this.step = 0; if (++this.loops >= 2 && this.onEnd) this.onEnd(); }
    }
  }
}
