// Handy und App: Installation, Offline-Betrieb, Zurück-Geste, wacher Bildschirm, Vibration. In der Einzeldatei quizzlings.html bleiben Installation und Zurück-Geste aus.
const app = !window.QUIZZLINGS_DATA, nav = navigator;
export const canVibrate = !!nav.vibrate && matchMedia('(pointer: coarse)').matches;
export const buzz = (on, ms) => { if (on && canVibrate) nav.vibrate(ms); };

/** Bildschirm wach halten, solange gespielt wird. Der Browser gibt die Sperre beim Wegwischen selbst frei. */
let want = false, lock = null, busy = false;
export async function stayAwake(on) {
  if (on === want && (!on || lock || busy)) return;
  want = on;
  if (!on) { lock?.release().catch(() => {}); lock = null; return; }
  if (!nav.wakeLock || document.hidden || busy) return;
  busy = true;
  try { const l = await nav.wakeLock.request('screen'); if (!want) return l.release(); lock = l; l.addEventListener('release', () => { if (lock === l) lock = null; }); }
  catch { lock = { release: async () => {} }; } // nicht erlaubt, z. B. im Energiesparmodus: nicht ständig neu fragen
  finally { busy = false; }
}

/** Zurück-Geste und Zurück-Taste: ein Schritt im Spiel statt aus der App. back() geht einen Bildschirm zurück. */
// Eingebettet (iFrame, z. B. im Pubquiz-Tool) bleibt der Verlauf unangetastet: Safari überspringt dort den Eintrag des Spiels,
// history.back() ginge dann auf der umgebenden Seite zurück und würde sie samt Spiel neu laden.
const framed = (() => { try { return window.top !== window; } catch { return true; } })();
let guard = false, skip = false;
export function backGesture(back) {
  if (!app || framed) return;
  guard = history.state?.quizzlings === 1;
  addEventListener('popstate', () => { if (skip) { skip = false; return; } guard = false; back(); });
}
export function atRoot(root) {
  if (!app || framed || root !== guard) return;
  if (root) { guard = false; skip = true; history.back(); } else { history.pushState({ quizzlings: 1 }, ''); guard = true; }
}

/** Installation: changed(state) meldet 'ready' (Knopf zeigen), 'ios' (Anleitung), 'done' (läuft als App) oder ''. */
export function installer(changed) {
  if (!app) return { install() {} };
  let ask = null;
  const alone = matchMedia('(display-mode: standalone)').matches || nav.standalone, ios = /iPhone|iPad|iPod/.test(nav.userAgent) || nav.platform === 'MacIntel' && nav.maxTouchPoints > 1;
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); ask = e; changed('ready'); });
  addEventListener('appinstalled', () => { ask = null; changed('done'); });
  changed(alone ? 'done' : ios ? 'ios' : '');
  const local = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
  if (nav.serviceWorker && (!local || location.search.includes('sw'))) nav.serviceWorker.register('sw.js').catch(e => console.warn('Offline-Betrieb nicht möglich:', e.message));
  return { async install() { if (!ask) return; ask.prompt(); await ask.userChoice; ask = null; changed(''); } };
}
for (const t of ['gesturestart', 'dblclick']) document.addEventListener(t, e => e.preventDefault(), { passive: false }); // iOS: kein Seitenzoom
document.addEventListener('contextmenu', e => { if (matchMedia('(pointer: coarse)').matches && !/^(INPUT|TEXTAREA)$/.test(e.target.tagName)) e.preventDefault(); });
