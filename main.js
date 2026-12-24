import { Simulation, SKILLS, TPS, medal } from './engine/simulation.js';
import { Camera } from './engine/camera.js';
import { Renderer } from './engine/renderer.js';
import { Input } from './engine/input.js';
import { Audio, TRACKS, OWN } from './engine/audio.js';
import { Store, findCode, nextOf, firsts, GROUPS } from './engine/storage.js';
import { icon, skillIcon, setSkin, SHEET, drawQuizzling, drawExit, drawTrapdoor } from './engine/sprites.js';
import { loadSkin, saveOwn, readOwn } from './engine/skins.js';
import { buzz, canVibrate, stayAwake, backGesture, atRoot, installer } from './engine/mobile.js';
import { titleSim } from './engine/title.js';

const $ = id => document.getElementById(id);
const NAMES = { climber: 'Climber', floater: 'Floater', bomber: 'Bomber', blocker: 'Blocker', builder: 'Builder', basher: 'Basher', miner: 'Miner', digger: 'Digger' };
const ABOUT = {
  climber: 'Klettert für immer senkrechte Wände hoch. Ein Überhang wirft ihn ab.', floater: 'Öffnet bei jedem tiefen Sturz einen Schirm und landet sicher.',
  bomber: 'Explodiert nach 5 Sekunden und sprengt einen Krater.', blocker: 'Bleibt stehen und schickt alle anderen zurück.',
  builder: 'Baut 12 Stufen schräg nach oben. Die letzten drei piepen: Dann kannst du verlängern.', basher: 'Gräbt waagerecht, bis Luft oder Stahl kommt.',
  miner: 'Gräbt schräg nach unten.', digger: 'Gräbt senkrecht nach unten.' };
const MEDALS = ['', 'Bronze', 'Silber', 'Gold'];
const mmss = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const stars = n => `<span class="stars" aria-label="${MEDALS[n] || 'Keine Wertung'}">${[1, 2, 3].map(i => icon('star', i <= n ? 'm' + i : 'off')).join('')}</span>`;

async function boot() {
  const data = window.QUIZZLINGS_DATA || await (await fetch('data/levels.json')).json();
  const { levels } = data, mapOf = l => ({ ...data.maps.find(m => m.id === l.mapId), trapdoors: l.trapdoors });
  const store = new Store(), audio = new Audio(), cam = new Camera(), view = new Renderer($('field'));
  audio.addScores(window.QUIZZLINGS_MUSIC || await (await fetch('data/music.json')).json());
  for (const i of firsts(levels)) store.open(i);
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let tab = GROUPS[0], mode = 'menu', sim = null, level = null, skill = null, filter = 0, held = null, paused = false, speed = 1, acc = 0, armed = 0, target = null, screen = 'menu', back = 'menu';

  // ---------- Statisches ausfüllen ----------
  for (const b of document.querySelectorAll('[data-i]')) b.insertAdjacentHTML('afterbegin', icon(b.dataset.i));
  function skillButtons() {
    $('skills').innerHTML = SKILLS.map((s, i) => `<button class="skill" id="sk-${s}" data-s="${s}" title="${NAMES[s]} (${i + 1}): ${ABOUT[s]}" aria-label="${NAMES[s]}"><b></b><img src="${skillIcon(s)}" alt=""><small>${NAMES[s]}</small></button>`).join('');
    $('about').innerHTML = SKILLS.map(s => `<li><img src="${skillIcon(s)}" alt=""><p><b>${NAMES[s]}</b> ${ABOUT[s]}</p></li>`).join('');
    if (sim && level && mode !== 'menu') hud(true);
  }
  skillButtons();

  // ---------- Bildschirme ----------
  function show(name) {
    screen = name;
    for (const s of document.querySelectorAll('.screen')) s.hidden = s.id !== 'scr-' + name;
    document.body.dataset.mode = mode;
    const f = name && $('scr-' + name).querySelector('[data-focus]');
    if (f && matchMedia('(hover: hover)').matches) f.focus({ preventScroll: true });
    if (name) $('scr-' + name).scrollTop = 0;
    atRoot(name === 'menu');
  }
  function menu() {
    mode = 'menu'; level = null; target = null;
    show('menu');
    $('m-play').lastChild.textContent = Object.keys(store.data.best).length || store.data.last > 1 ? `Weiter mit Level ${store.data.last}` : 'Spielen';
    makeTitle();
    audio.play(0);
  }
  function makeTitle() {
    const r = $('view').getBoundingClientRect();
    if (r.width < 2 || r.height < 2) return;
    view.resize(r.width, r.height);
    sim = titleSim(r.width, r.height); view.setSim(sim);
    cam.vw = r.width; cam.vh = r.height; cam.setLevel(sim.terrain.w, sim.terrain.h);
  }
  function levelList() {
    mode = 'menu';
    if (level) tab = level.group;
    const done = r => levels.filter(l => l.group === r && store.best(l.index).medal).length;
    $('tabs').innerHTML = GROUPS.map(r => `<button role="tab" data-r="${r}" aria-selected="${r === tab}">${r}<small>${done(r)}/${levels.filter(l => l.group === r).length}</small></button>`).join('');
    $('levels').innerHTML = [tab].map(r => `<section><div class="cards">${levels.filter(l => l.group === r).map(l => {
      const o = store.isOpen(l.index), b = store.best(l.index);
      return `<button class="card ${o ? '' : 'locked'}" data-l="${l.index}" ${o ? '' : 'disabled'}><b>${l.index}</b><span>${l.title}</span>${o ? stars(b.medal) + (b.medal ? `<small>${b.saved} von ${l.totalQuizzlings} gerettet</small>` : '<small>Noch offen</small>') : icon('lock') + '<small>Gesperrt</small>'}</button>`;
    }).join('')}</div></section>`).join('');
    $('codemsg').textContent = 'Jedes Level hat einen Code mit vier Buchstaben.';
    show('levels');
  }
  function brief(l) {
    mode = 'menu'; level = l;
    const b = store.best(l.index);
    $('b-title').textContent = l.title;
    $('b-sub').textContent = `Level ${l.index}, ${l.rating}`;
    $('b-hint').textContent = l.hint;
    $('b-facts').innerHTML = [['Quizzlings', l.totalQuizzlings], ['Zeit', mmss(l.timeLimitSec)], ['Release Rate', l.startReleaseRate], ['Code', l.accessCode]].map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('');
    $('b-gems').textContent = mapOf(l).exits.length ? (mapOf(l).gems ? `Auf der Karte liegen ${mapOf(l).gems.length} Diamanten. Gold gibt es nur mit allen.` : '') : `Hier gibt es keinen Ausgang. Sammelt mindestens ${Math.ceil(mapOf(l).gems.length / 2)} der ${mapOf(l).gems.length} Diamanten ein und überlebt, bis die Zeit um ist. Gold gibt es nur mit allen.`;
    $('b-goals').innerHTML = [l.saveBronze, l.saveSilver, l.saveGold].map((n, i) => `<li>${icon('star', 'm' + (i + 1))}<b>${n}</b> ${MEDALS[i + 1]}</li>`).join('');
    $('b-skills').innerHTML = SKILLS.filter(s => l.skills[s]).map(s => `<li><img src="${skillIcon(s)}" alt=""><b>${l.skills[s]}</b> ${NAMES[s]}</li>`).join('');
    $('b-best').textContent = b.medal ? `Dein Rekord: ${b.saved} gerettet (${MEDALS[b.medal]})` : '';
    view.preview($('b-map'), new Simulation(mapOf(l), l));
    show('brief');
  }
  $('b-map').addEventListener('contextrestored', () => setTimeout(() => { if (screen === 'brief') view.preview($('b-map'), new Simulation(mapOf(level), level)); }, 200)); // erst nach Karte und Figuren
  const zoomKey = () => cam.vh > cam.vw ? 'zoomTall' : 'zoom'; // hochkant braucht mehr Überblick, deshalb getrennt gemerkt
  function start(l) {
    mode = 'play'; level = l; paused = false; acc = 0; armed = 0; target = null;
    store.set('last', l.index);
    sim = new Simulation(mapOf(l), l, l.index * 101 + 7);
    skill = SKILLS.find(s => sim.skills[s] > 0) || null;
    setSpeed(1); setFilter(0);
    $('t-name').textContent = `${l.index}. ${l.title}`;
    show(null);
    fit();
    view.setSim(sim);
    cam.setLevel(sim.terrain.w, sim.terrain.h);
    cam.zoomAt(0, 0, cam.base * store.data[zoomKey()]);
    const d = sim.map.trapdoors[0];
    const mid = l.cameraStartX + 160, reach = cam.vw / cam.zoom / 2 - 24; // die Vorlage rechnet mit 320 Pixel Bildbreite
    cam.centerOn(l.cameraStartX && Math.abs(mid - d.x) < reach ? mid : d.x, d.y + 50);
    audio.play(l.jukeboxTrack - 1);
    hud(true);
  }
  function finish() {
    mode = 'result'; target = null;
    store.set(zoomKey(), Math.round(cam.zoom / cam.base * 100) / 100);
    const m = medal(level, sim.saved, sim.gems.length), res = store.record(level, sim.saved, m, levels, TRACKS.length), next = nextOf(levels, level);
    if (m && next) store.set('last', next.index);
    $('r-title').textContent = m ? `${MEDALS[m]}!` : 'Nicht geschafft';
    $('r-stars').innerHTML = stars(m);
    $('r-count').textContent = `${sim.saved} von ${level.totalQuizzlings} gerettet`;
    const goal = [level.saveBronze, level.saveSilver, level.saveGold][m];
    $('r-goal').textContent = goal == null ? 'Mehr geht hier nicht.' : m === 2 && sim.saved >= goal ? 'Für Gold fehlen noch Diamanten.' : `Für ${MEDALS[m + 1]} brauchst du ${goal}.`;
    $('r-new').textContent = [res.record && 'Neuer Rekord.', res.track && `Neu in der Jukebox: ${TRACKS[res.track - 1]}.`, m && next && `Code für Level ${next.index}: ${next.accessCode}`, m && !next && 'Das war das letzte Level. Alle Quizzlings danken dir.'].filter(Boolean).join(' ');
    $('r-next').hidden = !next; $('r-next').textContent = m ? 'Nächstes Level' : 'Level überspringen'; $('r-next').classList.toggle('main', !!m);
    $('r-again').classList.toggle('main', !m || !next);
    audio.fx(m ? 'win' : 'lose');
    show('result');
    const f = m && next ? $('r-next') : $('r-again');
    if (matchMedia('(hover: hover)').matches) f.focus();
  }
  function pauseMenu() {
    mode = 'halt';
    $('p-title').textContent = level.title;
    $('p-edge').setAttribute('aria-pressed', store.data.edge);
    show('pause');
  }
  const resume = () => { mode = 'play'; show(null); hud(true); };
  const trackHint = t => { const l = levels.find(l => l.jukeboxTrack === t); return `Schaffe Level ${(l || levels.at(-1)).index}`; };
  function jukebox() {
    $('tracks').innerHTML = TRACKS.map((t, i) => { const o = store.data.tracks.includes(i + 1); return `${i === 0 ? '<li class="cap">Eigene Stücke</li>' : i === OWN ? '<li class="cap">Musikvorlage</li>' : ''}<li><button data-t="${i}" ${o ? '' : 'disabled'} class="${audio.want === i ? 'on' : ''}">${icon(o ? (audio.want === i ? 'note' : 'play') : 'lock')}<span>${i + 1}. ${o ? t : trackHint(i + 1)}</span></button></li>`; }).join('');
    $('j-shuffle').setAttribute('aria-pressed', !!audio.shuffle);
    show('jukebox');
  }
  // ---------- Figuren austauschen ----------
  const skins = window.QUIZZLINGS_SPRITES || await (await fetch('data/sprites/index.json')).json(); // [{ name, src }]
  let own = await readOwn();
  async function useSkin(id, src) {
    const from = src || (id === 'own' ? own : skins.find(s => s.name === id)?.src);
    const r = from ? await loadSkin(from, id !== 'own') : null;
    setSkin(r && r.skin); store.set('skin', from ? id : ''); skillButtons();
    return r;
  }
  function sound() {
    const d = store.data;
    $('o-music').setAttribute('aria-pressed', d.music); $('o-sfx').setAttribute('aria-pressed', d.sfx);
    for (const k of ['music', 'sfx']) { $(`o-${k}vol`).value = d[k + 'Vol']; $(`o-${k}val`).textContent = d[k + 'Vol'] + ' %'; }
  }
  function volume(k, v) { store.set(k + 'Vol', v); audio.setVolume(store.data.musicVol, store.data.sfxVol); sound(); }
  function optionsScreen(msg = '') {
    const now = store.data.skin || '';
    $('skinlist').innerHTML = [['', 'Original'], ...skins.map(s => [s.name, s.name]), ...(own ? [['own', 'Eigene']] : [])].map(([id, n]) => `<button data-k="${id}" aria-pressed="${id === now}">${n}</button>`).join('');
    $('s-del').hidden = !own;
    $('s-msg').textContent = msg || 'Ein Spritesheet hat 8 mal 8 Felder, aufgebaut wie die Vorlage. Es bleibt nur in diesem Browser.';
    sound(); show('options');
  }
  function skinPreview(now) {
    const c = $('skinview'), W = c.clientWidth, d = devicePixelRatio || 1; if (!W) return;
    if (c.width !== Math.round(W * d)) { c.width = Math.round(W * d); c.height = c.width / 2; }
    const g = c.getContext('2d'), z = c.width / 256, t = still ? 0 : Math.floor(now / 50); // 4 × 4 Felder zu 64 × 32 Spielpixeln
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, c.width, c.height); g.setTransform(z, 0, 0, z, 0, 0); g.imageSmoothingEnabled = false;
    SHEET.forEach(({ pose }, i) => {
      const x = i % 4 * 64 + 32, y = (i >> 2) * 32 + 29;
      if (pose === 'DOOR') drawExit(g, x, y, t); else if (pose === 'HATCH') drawTrapdoor(g, x, y - 14, Math.min(10, t % 40)); else { const [n, r] = { SPLATTER: [30, 14], DROWNING: [30, 18] }[pose] || [1e6, 0], k = t % n; if (!r || k < r) drawQuizzling(g, { state: pose, animTick: k, dir: 1 }, x, y); }
    });
  }
  async function pickSheet(file) {
    if (!file) return;
    try {
      const src = await new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = no; r.readAsDataURL(file); });
      const { missing } = await useSkin('own', src);
      own = src; await saveOwn(src);
      optionsScreen(missing.length ? `Geladen. Nicht gefunden: ${missing.join(', ')}. Dafür springen die Originale oder Nachbarbilder ein.` : 'Geladen. Alle 16 Posen sind da.');
    } catch (e) { audio.fx('deny'); optionsScreen(e.message?.startsWith('Da') ? e.message : 'Dieses Bild lässt sich nicht lesen. Nimm eine PNG-, WebP- oder JPEG-Datei.'); }
  }
  if (store.data.skin) await useSkin(store.data.skin).catch(() => setSkin(null));

  audio.onEnd = () => {
    if (mode !== 'menu' || screen !== 'jukebox' || !audio.all) return;
    const open = store.data.tracks.map(t => t - 1).sort((a, b) => a - b), i = open.indexOf(audio.want);
    let n = open[(i + 1) % open.length];
    if (audio.shuffle && open.length > 1) do n = open[Math.random() * open.length | 0]; while (n === audio.want);
    audio.play(n); jukebox();
  };

  // ---------- Steuerung im Spiel ----------
  const setSpeed = s => { speed = s; for (const b of document.querySelectorAll('.speed')) { b.textContent = s + 'x'; b.classList.toggle('on', s > 1); } };
  const setFilter = f => { filter = f; showFilter(); };
  function showFilter() { const f = held ?? filter; $('filter').innerHTML = icon(f < 0 ? 'left' : f > 0 ? 'right' : 'both'); $('filter').classList.toggle('on', f !== 0); $('filter').setAttribute('aria-label', f < 0 ? 'Nur Linksläufer' : f > 0 ? 'Nur Rechtsläufer' : 'Beide Richtungen'); }
  function setPause(p) { paused = p; hud(true); }
  function select(s) { if (sim.skills[s] > 0) { skill = s; audio.fx('click'); } else audio.fx('deny'); hud(true); }
  function setMusic(on) { store.set('music', on); audio.setMusic(on); $('music').innerHTML = icon(on ? 'note' : 'mute'); $('music').classList.toggle('off', !on); }
  function rate(d) { sim.setRate(sim.rr + d); hud(true); }
  function nuke() {
    const now = performance.now();
    if (now - armed < 600) { sim.nuke(); buzz(store.data.buzz, 60); armed = 0; paused = false; } else armed = now;
    hud(true);
  }
  function pickAt(x, y) {
    if (!skill || mode !== 'play') return null;
    const [wx, wy] = cam.toWorld(x, y);
    return sim.pick(wx, wy, Math.max(8, 22 / cam.zoom), skill, held ?? filter);
  }
  function assign(x, y) {
    const q = pickAt(x, y);
    if (!q || !sim.assign(q, skill)) return audio.fx('deny');
    buzz(store.data.buzz, 12);
    if (!sim.skills[skill]) skill = null;
    hud(true);
  }

  const last = {};
  const put = (id, v) => { if (last[id] !== v) { last[id] = v; $(id).textContent = v; } };
  function hud(full) {
    if (!level || !sim) return;
    const m = medal(level, sim.saved, sim.gems.length), goal = [level.saveBronze, level.saveSilver, level.saveGold, level.saveGold][m];
    put('t-active', sim.active); put('t-saved', `${sim.saved}/${goal}`); $('t-gems').parentNode.hidden = !sim.gemTotal; if (sim.gemTotal) put('t-gems', `${sim.gemTotal - sim.gems.length}/${sim.gemTotal}`); put('t-time', mmss(Math.max(0, Math.ceil(sim.timeLeft / TPS))));
    $('t-time').parentNode.classList.toggle('late', sim.timeLeft < 30 * TPS);
    if (last.medal !== m) { last.medal = m; $('t-stars').innerHTML = stars(m); }
    if (!full) return;
    put('rr', sim.rr); put('rrmin', `min ${level.minReleaseRate}`);
    for (const s of SKILLS) {
      const b = $('sk-' + s), n = sim.skills[s];
      b.firstChild.textContent = n || ''; b.classList.toggle('empty', !n); b.classList.toggle('on', s === skill); b.setAttribute('aria-pressed', s === skill);
    }
    $('pause').classList.toggle('on', paused); $('pausetag').hidden = !paused;
    $('nuke').classList.toggle('on', sim.nuked || armed > 0);
    $('nuketag').hidden = !armed;
  }

  function goBack() { // Esc und Zurück-Geste
    if (mode === 'play') pauseMenu(); else if (mode === 'halt') screen === 'info' || screen === 'options' ? show('pause') : resume();
    else if (mode === 'result') levelList(); else if (screen !== 'menu') screen === 'brief' ? levelList() : menu();
  }
  backGesture(goBack);
  const input = new Input($('field'), {
    cam, assign, ready: () => mode === 'play',
    holdFilter: f => { if (held !== f) { held = f; showFilter(); } },
    key(k) {
      if (k === 'Escape') return goBack();
      if (k >= '1' && k <= '8') return select(SKILLS[k - 1]);
      if (k === '+' || k === '=') rate(1); else if (k === '-') rate(-1);
      else if (k === 'p' || k === ' ') setPause(!paused);
      else if (k === 's') setMusic(!store.data.music);
      else if (k === 'f') setSpeed(speed === 4 ? 1 : speed * 2);
      else if (k === 'r') start(level);
      else if (k === '0') cam.cycle();
    },
  });
  input.edgeScroll = store.data.edge;

  const click = (id, f) => $(id).addEventListener('click', e => { audio.fx('click'); f(e); if (e.detail && mode === 'play') e.currentTarget?.blur(); });
  click('m-play', () => brief(levels[Math.min(store.data.last, levels.length) - 1]));
  click('m-levels', levelList); click('m-juke', jukebox); click('m-options', () => optionsScreen());
  $('skinlist').addEventListener('click', async e => { const b = e.target.closest('[data-k]'); if (b) { audio.fx('click'); try { await useSkin(b.dataset.k); optionsScreen(); } catch { optionsScreen('Diese Figuren lassen sich nicht laden.'); } } });
  click('s-load', () => $('s-file').click()); $('s-file').addEventListener('change', e => { pickSheet(e.target.files[0]); e.target.value = ''; });
  click('s-del', async () => { own = null; await saveOwn(null); if (store.data.skin === 'own') await useSkin(''); optionsScreen(); });
  click('m-info', () => { back = 'menu'; show('info'); });
  for (const b of document.querySelectorAll('.back')) b.addEventListener('click', () => { audio.fx('click'); if (b.dataset.to === 'levels') levelList(); else if (mode === 'halt') show('pause'); else menu(); });
  $('levels').addEventListener('click', e => { const b = e.target.closest('[data-l]'); if (b) { audio.fx('click'); brief(levels[b.dataset.l - 1]); } });
  $('tabs').addEventListener('click', e => { const b = e.target.closest('[data-r]'); if (b) { audio.fx('click'); level = null; tab = b.dataset.r; levelList(); $('tabs').querySelector('[aria-selected=true]').focus({ preventScroll: true }); } });
  $('codeform').addEventListener('submit', e => {
    e.preventDefault();
    const l = findCode(levels, $('code').value);
    if (!l) { $('codemsg').textContent = 'Diesen Code gibt es nicht. Prüfe die vier Buchstaben.'; audio.fx('deny'); return; }
    store.open(l.index); $('code').value = ''; brief(l);
  });
  click('b-go', () => start(level));
  click('r-next', () => { const n = nextOf(levels, level); store.open(n.index); store.set('last', n.index); brief(n); }); click('r-again', () => start(level)); click('r-levels', levelList);
  click('p-resume', resume); click('p-restart', () => start(level)); click('p-levels', levelList); click('p-info', () => show('info'));
  click('p-options', () => optionsScreen());
  click('o-music', () => { setMusic(!store.data.music); sound(); });
  click('o-sfx', () => { store.set('sfx', !store.data.sfx); audio.setSfx(store.data.sfx); sound(); if (store.data.sfx) audio.fx('click'); });
  for (const k of ['music', 'sfx']) $(`o-${k}vol`).addEventListener('input', e => volume(k, +e.target.value));
  $('o-sfxvol').addEventListener('change', () => audio.fx('exit')); // Hörprobe
  $('o-buzz').hidden = !canVibrate; $('o-buzz').setAttribute('aria-pressed', store.data.buzz);
  click('o-buzz', () => { store.set('buzz', !store.data.buzz); $('o-buzz').setAttribute('aria-pressed', store.data.buzz); buzz(store.data.buzz, 30); });
  const pwa = installer(state => {
    $('appbox').hidden = !state; $('o-install').hidden = state !== 'ready';
    $('o-app').textContent = { ready: 'Quizzlings lässt sich installieren und läuft dann im Vollbild, auch ohne Internet.', ios: 'So kommt Quizzlings auf den Home-Bildschirm: In Safari auf „Teilen“ tippen, dann „Zum Home-Bildschirm“. Danach läuft es im Vollbild, auch ohne Internet.', done: 'Quizzlings ist installiert und läuft auch ohne Internet.' }[state] || '';
  });
  click('o-install', () => pwa.install());
  click('p-edge', e => { store.set('edge', !store.data.edge); input.edgeScroll = store.data.edge; e.currentTarget.setAttribute('aria-pressed', store.data.edge); });
  $('tracks').addEventListener('click', e => { const b = e.target.closest('[data-t]'); if (b) { audio.all = false; audio.unlock(); audio.play(+b.dataset.t); if (!store.data.music) setMusic(true); jukebox(); } });
  click('j-all', () => { audio.all = true; if (!store.data.music) setMusic(true); audio.play(store.data.tracks.slice().sort((a, b) => a - b)[0] - 1); jukebox(); });
  click('j-shuffle', () => { audio.shuffle = !audio.shuffle; if (audio.shuffle) audio.all = true; jukebox(); });
  $('skills').addEventListener('click', e => { const b = e.target.closest('[data-s]'); if (b) { select(b.dataset.s); if (e.detail) b.blur(); } });
  click('zout', () => cam.zoomBy(1 / 1.35)); click('zin', () => cam.zoomBy(1.35)); click('zfit', () => cam.cycle());
  click('music', () => setMusic(!store.data.music)); click('menu', pauseMenu);
  click('filter', () => setFilter(filter === 0 ? -1 : filter < 0 ? 1 : 0));
  click('pause', () => setPause(!paused)); click('nuke', nuke);
  click('maptoggle', () => document.body.classList.toggle('nomap'));
  for (const b of document.querySelectorAll('.speed')) b.addEventListener('click', e => { setSpeed(speed === 4 ? 1 : speed * 2); if (e.detail) b.blur(); });
  for (const [id, d] of [['rrdown', -1], ['rrup', 1]]) { // gedrückt halten = weiterzählen
    let t;
    const stop = () => clearTimeout(t), run = ms => { rate(d); t = setTimeout(() => run(45), ms); };
    $(id).addEventListener('pointerdown', () => { stop(); run(320); });
    for (const ev of ['pointerup', 'pointerleave', 'pointercancel']) $(id).addEventListener(ev, stop);
    $(id).addEventListener('click', e => { if (!e.detail) rate(d); else $(id).blur(); });
  }
  const jump = e => { if (mode !== 'play' || !(e.buttons & 1)) return; const r = $('minimap').getBoundingClientRect(); cam.centerOn((e.clientX - r.left) / r.width * cam.w, (e.clientY - r.top) / r.height * cam.h); };
  $('minimap').addEventListener('pointerdown', e => { try { e.target.setPointerCapture(e.pointerId); } catch {} jump(e); });
  $('minimap').addEventListener('pointermove', jump);

  for (const ev of ['pointerdown', 'keydown']) addEventListener(ev, () => audio.unlock(), true);
  document.addEventListener('visibilitychange', () => { if (document.hidden && mode === 'play') setPause(true); audio.suspend(document.hidden); });

  function fit() {
    const r = $('view').getBoundingClientRect();
    if (r.width < 2 || r.height < 2 || (r.width === view.vw && r.height === view.vh)) return;
    if (mode === 'menu' && !$('scr-menu').hidden) return makeTitle();
    view.resize(r.width, r.height); cam.resize(r.width, r.height);
  }
  const ro = new ResizeObserver(fit); ro.observe($('view'));

  // ---------- Hauptschleife: feste Simulation, freies Rendern ----------
  let prev = performance.now(), n = 0;
  function frame(now) {
    if (!sim) { fit(); prev = now; return requestAnimationFrame(frame); }
    const dt = Math.min(.1, (now - prev) / 1000); prev = now;
    const playing = mode === 'play', runs = playing ? !paused : screen === 'menu' && !still;
    if (runs) {
      acc += dt * TPS * (playing ? speed : 1);
      while (acc >= 1 && !sim.over) {
        acc--; sim.step();
        for (const e of sim.events) {
          const burn = e.type === 'splash' && e.hazard !== 'water' ? 'burn' : e.type;
          audio.fx(burn);
          if (e.x != null) view.burst(burn, e.x, e.y);
        }
        sim.events.length = 0;
      }
      if (sim.over) acc = 0;
    }
    stayAwake(playing && !paused && !document.hidden);
    if (playing) {
      input.update(dt);
      const p = input.aimPoint;
      target = p ? pickAt(...p) : null;
      if (armed && now - armed > 600) { armed = 0; hud(true); }
      hud(false);
      if (sim.over) finish();
    }
    if (screen === 'options') skinPreview(now);
    view.frame(cam, runs ? Math.min(1, acc) : acc, dt, { target, loupe: playing && input.loupe, frozen: !runs });
    if (playing && n++ % 4 === 0) view.minimap($('minimap'), cam);
    requestAnimationFrame(frame);
  }
  audio.setVolume(store.data.musicVol, store.data.sfxVol); audio.sfxOn = store.data.sfx; audio.musicOn = store.data.music;
  setMusic(store.data.music); showFilter();
  menu();
  window.quizzlings = { audio, get sim() { return sim; }, cam, start: i => start(levels[i - 1]), input, store };
  requestAnimationFrame(frame);
}
boot().catch(e => { console.error(e); document.getElementById('fail').hidden = false; });
