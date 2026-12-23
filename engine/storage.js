// Spielstand in localStorage. Funktioniert auch ohne Speicherzugriff, dann nur für die Sitzung.
const KEY = 'quizzlings.v1';
const FRESH = { unlocked: [1], tracks: [1], best: {}, last: 1, music: true, sfx: true, musicVol: 50, sfxVol: 50, order: 2, edge: false, zoom: 1, zoomTall: .7, buzz: true };

export class Store {
  constructor() {
    let d = {};
    try { d = JSON.parse(localStorage.getItem(KEY)) || {}; } catch {}
    if (d.last && d.order !== 2) { // ältere Spielstände: die 15 eigenen Level standen vorn, jetzt stehen sie hinter den 123 anderen
      const to = i => i > 15 ? i - 15 : i + 123;
      d.last = d.last > 1 || d.best?.[1] ? to(d.last) : 1; d.unlocked = (d.unlocked || []).map(to); d.best = Object.fromEntries(Object.entries(d.best || {}).map(([i, b]) => [to(+i), b])); d.order = 2;
    }
    this.data = { ...structuredClone(FRESH), ...d };
    this.open(1);
  }
  save() { try { localStorage.setItem(KEY, JSON.stringify(this.data)); } catch {} }
  set(k, v) { this.data[k] = v; this.save(); }
  isOpen(i) { return this.data.unlocked.includes(i); }
  open(i) { if (!this.isOpen(i)) { this.data.unlocked.push(i); this.save(); } }
  best(i) { return this.data.best[i] || { saved: 0, medal: 0 }; }
  /** Ergebnis eintragen; gibt zurück, was neu ist. */
  record(level, saved, medal, levels, tracks) {
    const old = this.best(level.index), res = { record: saved > old.saved && medal > 0, track: false };
    if (medal) {
      this.data.best[level.index] = { saved: Math.max(saved, old.saved), medal: Math.max(medal, old.medal) };
      const next = nextOf(levels, level);
      if (next) this.open(next.index);
      for (const t of [next?.jukeboxTrack ?? tracks, level.jukeboxTrack]) if (t && t <= tracks && !this.data.tracks.includes(t)) { this.data.tracks.push(t); res.track = t; }
    }
    this.save();
    return res;
  }
}
/** Nächstes Level derselben Schwierigkeit, danach das erste der nächsten. */
export const GROUPS = ['Fun', 'Tricky', 'Taxing', 'Mayhem', 'Special', 'Claude Bonus-Level'];
export function nextOf(levels, l) {
  const order = GROUPS.flatMap(r => levels.filter(x => x.group === r));
  return order[order.indexOf(l) + 1];
}
/** Jede Gruppe ist von Anfang an mit ihrem ersten Level offen. */
export const firsts = levels => GROUPS.map(r => levels.find(l => l.group === r)?.index).filter(Boolean);
export const findCode = (levels, code) => levels.find(l => l.accessCode === code.trim().toUpperCase());
