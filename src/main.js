// App orchestrator: main menu <-> game lifecycle.

import { Atlas } from './render/atlas.js';
import { Game } from './game.js';
import { SaveStore, loadSettings } from './save/store.js';
import { acquireWorldLock } from './save/worldLock.js';
import { Screens } from './ui/screens.js';
import { Sfx } from './audio/sfx.js';
import { applyGuiScale } from './ui/display.js';
import { GamepadController } from './core/gamepad.js';
import { swapDimension, DIMENSION_NAMES } from './world/dimensions.js';
import { initPwa, onLaunch, takeContinueFlag } from './core/pwa.js';
import { setBackdrop, showBackdrop } from './ui/backdrop.js';

initPwa();

const canvas = document.getElementById('game-canvas');
const uiRoot = document.getElementById('ui-root');
const hudEl = document.getElementById('hud');

const atlas = new Atlas();
const sfx = new Sfx();
let game = null;

// Ctrl is the sprint key, so Ctrl+W can close the tab mid-game outside
// fullscreen: save at once and let the browser ask "Leave site?"
// a closing tab, a phone app switch: save while the page is still alive
// (the write may not finish after unload, so the 10 s autosave matters too)
window.addEventListener('pagehide', () => { if (game?.running && !game.loading) game.save(); });
window.addEventListener('beforeunload', (e) => {
  if (!game?.running || game.loading) return;
  game.save();
  e.preventDefault();
  e.returnValue = '';
});
let screens = null;
let store = null;
let releaseWorld = null;   // the open world's tab lock

// three.js needs WebGL 2; without it (an old browser, or hardware
// acceleration turned off) say so instead of failing on the first world
function webgl2Available() {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    gl?.getExtension('WEBGL_lose_context')?.loseContext();   // browsers cap live contexts
    return !!gl;
  } catch { return false; }
}

// a start-up failure: replace the loading screen with what went wrong
function showFatal(title, detail) {
  uiRoot.innerHTML = '';
  const el = document.createElement('div');
  el.className = 'screen menu-bg boot-screen';
  const h = document.createElement('h1');
  h.className = 'title';
  h.textContent = 'BLOCKVERSE';
  const t = document.createElement('p');
  t.className = 'boot-error-title';
  t.textContent = title;
  const d = document.createElement('p');
  d.className = 'boot-note';
  d.textContent = detail;
  el.append(h, t, d);
  uiRoot.appendChild(el);
}

async function boot() {
  if (!webgl2Available()) {
    showFatal('Your browser can\u2019t run BlockVerse', 'It needs WebGL 2. Try a current version of Chrome, Edge, Firefox or Safari, and check that hardware acceleration is turned on in the browser\u2019s settings.');
    return;
  }
  try {
    store = await SaveStore.open();
  } catch (err) {
    console.error(err);
    showFatal('Saving isn\u2019t available', 'BlockVerse keeps worlds in your browser\u2019s storage (IndexedDB), which is blocked here. Private or incognito windows and strict privacy settings can block it. Try a normal window.');
    return;
  }
  const initial = loadSettings();
  sfx.setVolume(initial.volume);
  sfx.setMix(initial);
  sfx.setMusicVolume(initial.musicVolume ?? 0.5);
  applyGuiScale(initial.guiScale);

  screens = new Screens(uiRoot, {
    store,
    sfx,
    onPlay: (id) => startWorld(id),
    onQuitToTitle: () => quitToTitle(),
    onRespawn: () => respawn(),
    onResume: () => resumeGame(),
    onApplySettings: (s) => {
      sfx.setVolume(s.volume);
      sfx.setMix(s);
      sfx.setMusicVolume(s.musicVolume ?? 0.5);
      applyGuiScale(s.guiScale);
      game?.applySettings(s);
    },
  });

  // launched from the installed app's "Continue" shortcut: straight into the
  // last world played
  const resume = takeContinueFlag() ? (await store.listWorlds().catch(() => []))[0] : null;
  if (resume) startWorld(resume.id);
  else screens.showMain();
  new GamepadController({ getGame: () => game, uiRoot });
  // the installed app launched again while open: a world file (Files app →
  // Open with) or the Continue shortcut
  const continueLast = async () => {
    const last = (await store.listWorlds().catch(() => []))[0];
    if (last && !game && screens.current === 'main') startWorld(last.id);
  };
  onLaunch((file) => {
    if (!game) screens.importFile(file);
    else game.chat.message(`To import ${file.name}, save and quit to the title screen, then open it again.`, '#ffe9a8', 12000);
  }, continueLast);
}

let starting = false;
async function startWorld(id) {
  if (game || starting) return; // guard against double-clicks starting two worlds
  starting = true;
  try { await openWorld(id); } finally { starting = false; }
}

// (travelling between dimensions reopens the world it already holds the lock for)
async function openWorld(id, { heldLock = null, loadingText = null } = {}) {
  const release = heldLock ?? await acquireWorldLock(id);
  if (!release) {
    screens.showConfirm('That world is already open', 'It\u2019s being played in another tab or window. Close it there first \u2014 two copies would save over each other.', 'OK', () => screens.showMain(id), () => screens.showMain(id));
    return;
  }
  let meta;
  try { meta = await store.loadWorld(id); } catch { meta = null; }
  if (!meta || game) {
    release();
    if (!meta) screens.showConfirm('Couldn\u2019t open that world', 'Its save couldn\u2019t be read.', 'OK', () => screens.showMain(), () => screens.showMain());
    return;
  }
  releaseWorld = release;
  // ask the browser to keep our saves even when space runs low
  navigator.storage?.persist?.().catch(() => {});
  screens.onCancelLoading = () => { screens._cancelEarly = true; };
  // the loading screen sits over the picture of where you'll be
  setBackdrop(meta.thumb);
  showBackdrop(true);
  screens.showLoading(loadingText ?? `Loading "${meta.name}"…`);

  const settings = screens.settings;
  try {
    game = new Game({
      canvas,
      atlas,
      worldMeta: meta,   // applySettings() below sets the render distance from settings
      store,
      sfx,
    });
    game.applySettings(settings);
    Game.building = null;
  } catch (err) {
    // a broken save or a missing browser feature: don't leave the loading
    // screen up, and let the world be opened again
    console.error(err);
    // a constructor that threw part-way has already hooked up input, chat and
    // the like: take all that down too, or a ghost game answers E and T
    (game ?? Game.building)?.teardown();
    Game.building = null;
    game = null;
    releaseWorld?.(); releaseWorld = null;
    screens.onCancelLoading = null;
    clearTimeout(screens._loadingSlow);
    screens.showConfirm('Couldn\u2019t open that world', String(err?.message ?? err), 'OK', () => screens.showMain(id), () => screens.showMain(id));
    return;
  }

  game.uiHooks = {
    showPause: () => {
      if (game.paused || game.player.dead || game.chat.open) return;
      game.pause();
      const level = ['Peaceful', 'Easy', 'Normal', 'Hard'][game.difficulty];
      screens.showPause(game.input.altInput, `Day ${game.day} · ${game.clockTime()} · ${level}`);
    },
    // through a portal (or home after dying in the Scorchlands)
    travel: (to, arrive) => { travelTo(to, arrive); },
    showDeath: (cause, dropped) => {
      game.setUiOpen(true);
      screens.showDeath(cause, dropped);
    },
    handleKey: (code) => {
      if (code === 'Escape' && screens.current === 'settings-pause') {
        screens.settingsBack?.();   // settings -> pause menu, like the Done button
        return true;
      }
      if (code === 'Escape' && screens.current === 'pause') {
        resumeGame();
        return true;
      }
      return false;
    },
  };

  game.setUiOpen(true); // block input until loaded
  game.loading = true;  // and hold off saving: Cancel must leave the save untouched
  game.start();

  // wait for the area around the player to be meshed (or for Cancel)
  let cancelled = false;
  await new Promise((resolve) => {
    const t0 = performance.now();
    const g = game;
    const poll = setInterval(() => {
      // (gone already: quit, or off through a portal)
      if (game !== g) { cancelled = true; clearInterval(poll); resolve(); return; }
      const pcx = Math.floor(g.player.x / 16);
      const pcz = Math.floor(g.player.z / 16);
      let meshed = 0;
      const R = 2, total = (2 * R + 1) ** 2;
      for (let dx = -R; dx <= R; dx++) {
        for (let dz = -R; dz <= R; dz++) {
          const c = g.world.getChunk(pcx + dx, pcz + dz);
          if (c?.mesh) meshed++;
        }
      }
      screens.setLoadingProgress(meshed / total);
      if (meshed >= total || performance.now() - t0 > 25000) {
        clearInterval(poll);
        resolve();
      }
    }, 200);
    screens.onCancelLoading = () => { cancelled = true; clearInterval(poll); resolve(); };
    if (screens._cancelEarly) { screens._cancelEarly = false; screens.onCancelLoading(); }
  });

  screens.onCancelLoading = null;
  clearTimeout(screens._loadingSlow);
  if (cancelled) { if (game) quitToTitle({ save: false }); return; }   // nothing was played: leave the save untouched
  // nothing was drawn behind the loading screen: get the shaders built while
  // it's still up, so the first frame you see doesn't stall on them
  // (and the chunks' meshes sent to the GPU: one frame drawn, still hidden)
  try { game.renderer.compile(game.scene, game.camera); game.renderer.render(game.scene, game.camera); } catch { /* the first frame will */ }
  screens.clear();
  showBackdrop(false);
  game.loading = false;
  game.setUiOpen(false);
  game.updateDebug();
  if (!meta.playerData) game.showWelcomeTips();
  game.finishArrival();   // (came by portal: stand in the one on this side)
  if (game.justArrived) game.arrivalNote();
}

// Leave this dimension for the other: save and close it, move the world
// entry over (what's kept per side, where you land), and open it there.
let travelling = false;
async function travelTo(to, arrive) {
  const g = game;
  if (!g || travelling) return;
  travelling = true;
  game = null;
  hudEl.classList.add('hidden');
  showBackdrop(true);
  screens.showLoading(`Entering ${DIMENSION_NAMES[to]}\u2026`);
  try {
    const ok = await (g.stop({ save: true }) ?? true);
    if (!ok) throw g.lastSaveError ?? new Error('the save failed');
    const meta = g.worldMeta;   // brought up to date by that save
    swapDimension(meta, to, arrive);
    await store.saveWorld(meta, []);
    travelling = false;
    await openWorld(meta.id, { heldLock: releaseWorld, loadingText: `Entering ${DIMENSION_NAMES[to]}\u2026` });
  } catch (err) {
    travelling = false;
    console.error(err);
    const id = g.worldMeta.id;
    releaseWorld?.(); releaseWorld = null;
    screens.showConfirm('Couldn\u2019t travel', `${err?.message ?? err} \u2014 the world was saved as it was before.`, 'OK', () => screens.showMain(id), () => screens.showMain(id));
  }
}

function resumeGame() {
  if (!game) return;
  screens.clear();
  game.resume();
}

function respawn() {
  if (!game) return;
  screens.clear();
  game.respawnPlayer();   // (from the Scorchlands, this sends you home: the Game closes after this frame)
  game.hud.renderStats();
  game.hud.renderHotbar();
  game.setUiOpen(false);
  game.input.requestLock();
}

async function quitToTitle({ save = true } = {}) {
  const g = game;
  game = null;
  hudEl.classList.add('hidden');
  showBackdrop(true);
  if (g) {
    // wait for the save to land before the world list (and the tab lock) move on
    const saving = g.stop({ save });
    if (saving) screens.showLoading('Saving world\u2026');
    const ok = saving ? await saving : true;   // save() resolves false when the write failed
    if (!ok) {
      releaseWorld?.(); releaseWorld = null;
      const err = g.lastSaveError;
      screens.showConfirm('Couldn\u2019t save the world', `${err?.message ?? err ?? 'The write failed'} \u2014 the browser may be out of storage space. Changes since the last save are lost.`, 'OK', () => screens.showMain(g.worldMeta.id), () => screens.showMain(g.worldMeta.id));
      return;
    }
  }
  releaseWorld?.(); releaseWorld = null;
  screens.showMain(g?.worldMeta.id);
}

boot().catch((err) => {
  console.error(err);
  showFatal('Something went wrong', String(err?.message ?? err));
});

// ---- dev/verification helpers (harmless in production) ----
window.__app = { get game() { return game; }, atlas, sfx };
Object.defineProperty(window, '__game', { get: () => game, configurable: true });
Object.defineProperty(window, '__world', { get: () => game?.world, configurable: true });

// posts to the dev server's /__snap endpoint (vite.config.js), so dev only
if (import.meta.env.DEV) window.__snap = (name = 'snap', w = 640) => {
  if (!game) return Promise.resolve('no game');
  game.renderer.render(game.scene, game.camera);
  const c = document.createElement('canvas');
  const h = Math.round(w * canvas.height / canvas.width);
  c.width = w; c.height = h;
  c.getContext('2d').drawImage(canvas, 0, 0, w, h);
  return fetch(`/__snap?name=${name}`, { method: 'POST', body: c.toDataURL('image/jpeg', 0.85) })
    .then((r) => r.text()).catch(() => 'no endpoint');
};
