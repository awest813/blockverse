// Full-screen UI shell: main menu, world management, loading, pause,
// settings, death screen.

import { hashString } from '../core/rng.js';
import { GAMEMODE_SURVIVAL, GAMEMODE_CREATIVE } from '../core/constants.js';
import { loadSettings, saveSettings } from '../save/store.js';
import { ACTIONS, RESERVED, resolveBindings, keyLabel, findConflicts } from '../core/keybinds.js';
import { mouseCode } from '../core/input.js';
import { PAD_LAYOUT } from '../core/gamepad.js';
import { isFullscreen, setFullscreen, fullscreenSupported, autoGuiScale, isChromeOS, currentGuiScale, guiScaleSetting as guiSetting } from './display.js';
import { worldOpenElsewhere, acquireWorldLock } from '../save/worldLock.js';
import { setBackdrop } from './backdrop.js';
import { dimensionOf, SCORCH } from '../world/dimensions.js';
import { canInstall, promptInstall, hasUpdate, applyUpdate, checkForUpdate, requestPersistence } from '../core/pwa.js';

const GUI_SCALES = [0, 0.75, 1, 1.25, 1.5, 2];   // 0 = auto

const DEATH_MESSAGES = {
  fall: 'You hit the ground too hard',
  drown: 'You drowned',
  starve: 'You starved to death',
  zombie: 'You were slain by a Zombie',
  skeleton: 'You were shot by a Skeleton',
  spider: 'You were slain by a Spider',
  explosion: 'You blew up',
  dog: 'You were mauled by a Dog',
  watch: 'You were run off by the village watch',
  goat: 'You were butted off your feet by a Goat',
  polarbear: 'You were mauled by a Polar Bear',
  scorpion: 'You were stung by a Scorpion',
  crab: 'You were pinched to death by a Crab',
  freeze: 'You froze to death',
  fire: 'You went up in flames',
  lava: 'You tried to swim in lava',
  husk: 'You were slain by a Husk',
  drowned: 'You were slain by a Drowned',
  rimewalker: 'You were frozen stiff by a Rimewalker',
  bogtoad: 'You were flattened by a Bog Toad',
  brute: 'You were crushed by a Zombie Brute',
  bonearcher: 'You were shot by the Bone Archer',
  broodmother: 'You were devoured by the Brood Mother',
  spiderling: 'You were swarmed by spiderlings',
  knight: 'You were cut down by a Skeleton Knight',
  captain: 'You were bested by the Knight Captain',
  drake: 'You were burnt to a crisp by an Ash Drake',
  cinderhound: 'You were mauled by a Cinder Hound',
  wisp: 'You were seared by a Cinder Wisp',
  cinderboar: 'You were gored by a Cinder Boar',
  slagbrute: 'You were flattened by a Slag Brute',
  shade: 'You were taken by a Shade',
  fireball: 'You were struck by a fireball',
  dragon: 'You were torn apart by the Scorch Dragon',
  dragonfire: 'You were burnt to ashes by the Scorch Dragon',
  void: 'You fell out of the world',
  command: 'You were killed by a command',
};

// Pause-screen cheat sheet, labelled with the player's current bindings.
function controlsList(bindings) {
  const k = (id) => keyLabel(bindings[id]);
  return [
    [`${k('forward')} ${k('left')} ${k('back')} ${k('right')}`, 'Move'], ['Mouse', 'Look'],
    ['Left-click', 'Mine / attack'], ['Right-click', 'Place / use'],
    [k('jump'), 'Jump (double-tap: fly in creative)'], [`${k('sprint')} / ${k('sneak')}`, 'Sprint / sneak'],
    [`Middle-click / ${k('pickBlock')}`, 'Pick block'], ['1–9 / wheel', 'Hotbar'],
    [k('inventory'), 'Inventory'], [k('drop'), 'Drop item (Ctrl: stack)'],
    [`${k('chat')} or ${k('command')}`, 'Chat & commands'], [k('hideHud'), 'Hide HUD'],
    [k('debug'), 'Debug info'], [k('screenshot'), 'Screenshot'], ['Esc', 'Pause'],
  ];
}

const TOUCH_LAYOUT = [
  ['Left stick', 'Move (push fully: sprint)'], ['Drag', 'Look around'],
  ['Tap', 'Use / place / hit'], ['Touch & hold', 'Mine'],
  ['⤒', 'Jump (double-tap: fly)'], ['Sneak', 'Toggle sneaking'],
  ['▦', 'Inventory'], ['Drop', 'Drop held item'],
  ['Hotbar', 'Tap a slot to select'], ['Inventory', 'Tap: pick up · Hold: split'],
];

function cheatSheet(rows) {
  const dl = document.createElement('dl');
  dl.className = 'controls';
  for (const [k, v] of rows) {
    const dt = document.createElement('dt');
    dt.textContent = k;
    const dd = document.createElement('dd');
    dd.textContent = v;
    dl.appendChild(dt);
    dl.appendChild(dd);
  }
  return dl;
}

function timeAgo(ts) {
  if (!ts) return 'never played';
  const s = Math.max(0, (Date.now() - ts) / 1000);
  if (s < 60) return 'just now';
  if (s < 3600) return `${Math.floor(s / 60)} min ago`;
  if (s < 86400) return `${Math.floor(s / 3600)} h ago`;
  if (s < 86400 * 7) return `${Math.floor(s / 86400)} d ago`;
  return new Date(ts).toLocaleDateString();
}

// how long you've played, for the world list: "3 h 20 min", "12 min"
function playTimeLabel(secs) {
  if (!secs || secs < 60) return '';
  const m = Math.floor(secs / 60), h = Math.floor(m / 60);
  return h ? `${h} h${m % 60 ? ` ${m % 60} min` : ''} played` : `${m} min played`;
}

const DIFFICULTY_NAMES = ['Peaceful', 'Easy', 'Normal', 'Hard'];

// filled in by the build (vite.config.js define)
/* global __APP_VERSION__, __BUILD_DATE__ */
const APP_VERSION = typeof __APP_VERSION__ === 'string' ? __APP_VERSION__ : 'dev';
const BUILD_DATE = typeof __BUILD_DATE__ === 'string' ? __BUILD_DATE__ : '';

// the facts under a world's name: mode, difficulty, day, time played, when
function worldDetails(w, short = false) {
  const out = [w.mode === GAMEMODE_CREATIVE ? 'Creative' : 'Survival'];
  if (!short) out.push(DIFFICULTY_NAMES[w.difficulty ?? 2] ?? 'Normal');
  if (w.playerData) out.push(`Day ${w.day ?? 1}`);
  if (dimensionOf(w) === SCORCH) out.push('in the Scorchlands');
  const t = playTimeLabel(w.playTime);
  if (t && !short) out.push(t);
  out.push(w.playerData ? timeAgo(w.lastPlayed) : 'not played yet');
  return out;
}

// a world's picture (its last snapshot), or a drawn stand-in before it has one
function worldThumb(w, cls) {
  const d = document.createElement('div');
  d.className = `${cls} world-thumb`;
  if (w.thumb) d.style.backgroundImage = `url("${w.thumb}")`;
  else d.classList.add(dimensionOf(w) === SCORCH || w.thumbDim === SCORCH ? 'blank-scorch' : 'blank');
  if (w.mode === GAMEMODE_CREATIVE) {
    const b = document.createElement('span');
    b.className = 'mode-badge';
    b.textContent = 'Creative';
    d.appendChild(b);
  }
  return d;
}

// the line under the title: a different one each time the game is opened
const SPLASHES = [
  'An open-source voxel sandbox!', 'Now with horses!', 'Mind the goat!', 'Ducks!', 'Lead them home!',
  'Harvest time!', 'Rare finds glint!', 'Beware the Brood Mother!', 'Plant carrots!', 'Bake a potato!',
  'Saddle up!', 'Sprinklers included!', 'Whales and dolphins!', 'Build anything!', 'Survive the night!',
  'Infinite worlds!', 'Made of blocks!', 'Works on Chromebooks!', 'Tame a dog!', 'Mine deep!',
];

// Auto GUI scale shrinks everything to fit the tallest thing, the inventory.
// A menu that needs less room (pause, the world list, dialogs) is grown back
// toward its full size, so on a phone its buttons are big enough to tap.
export function fitScreen(el) {
  if (!el?.isConnected || guiSetting() > 0) { if (el) el.style.zoom = ''; return; }
  el.style.zoom = '';
  el.style.removeProperty('--mz');
  const cs = getComputedStyle(el);
  const pad = parseFloat(cs.paddingTop) + parseFloat(cs.paddingBottom), gap = parseFloat(cs.rowGap) || 0;
  const kids = [...el.children].filter((c) => c.offsetParent && !/absolute|fixed/.test(getComputedStyle(c).position));   // (not the footer)
  if (!kids.length) return;
  const needH = kids.reduce((h, c) => h + c.offsetHeight, 0) + gap * (kids.length - 1) + pad;
  const needW = Math.max(...kids.map((c) => c.offsetWidth)) + parseFloat(cs.paddingLeft) + parseFloat(cs.paddingRight);
  const gui = currentGuiScale();
  const k = Math.min(el.clientHeight / needH, el.clientWidth / needW, 1 / gui);   // never past full size
  if (k > 1.05) { el.style.zoom = k.toFixed(3); el.style.setProperty('--mz', k.toFixed(3)); }
}

window.addEventListener('resize', () => requestAnimationFrame(() => document.querySelectorAll('#ui-root > .screen').forEach(fitScreen)));

export class Screens {
  constructor(root, { onPlay, onQuitToTitle, onRespawn, onResume, onApplySettings, store, sfx }) {
    this.root = root;
    this.onPlay = onPlay;
    this.onQuitToTitle = onQuitToTitle;
    this.onRespawn = onRespawn;
    this.onResume = onResume;
    this.onApplySettings = onApplySettings;
    this.store = store;
    this.sfx = sfx;
    this.current = null;
    this.settings = loadSettings();
    this.onKey = null;   // per-screen keyboard handler for menus outside a game
    this.rebind = null;  // set while a keybind button waits for its new key
    // an install offer or a new version turning up while the title screen shows
    window.addEventListener('pwa-change', () => {
      const bar = this.current === 'main' && this.root.querySelector('.app-bar');
      if (bar) this.renderAppBar(bar);
    });

    document.addEventListener('keydown', (e) => {
      if (this.onKey && this.onKey(e)) e.preventDefault();
    });
    // capture phase on window runs before the game's document listener, so the
    // key being bound (even Esc or E) never reaches gameplay or menu handlers
    window.addEventListener('keydown', (e) => {
      if (!this.rebind) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      this.rebind(e);
    }, true);
    // ...or a mouse's middle or side button (left and right mine and place)
    window.addEventListener('mousedown', (e) => {
      const code = this.rebind && mouseCode(e.button);
      if (!code) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      this.rebind({ code });
    }, true);
  }

  clear() {
    this.root.innerHTML = '';
    this.current = null;
    this.onKey = null;
    this.rebind = null;
  }

  screen(className = 'screen menu-bg') {
    this.clear();
    const el = document.createElement('div');
    el.className = className;
    this.root.appendChild(el);
    // once it's filled in (and whenever it changes), grow it to fit (see fitScreen)
    let queued = false;
    const refit = () => { if (queued) return; queued = true; requestAnimationFrame(() => { queued = false; fitScreen(el); }); };
    refit();
    new MutationObserver(refit).observe(el, { childList: true, subtree: true });
    return el;
  }

  btn(label, onClick, cls = 'btn') {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = cls;
    b.textContent = label;
    b.addEventListener('click', () => { this.sfx?.play('click'); onClick(); });
    return b;
  }

  heading(el, text) {
    const h = document.createElement('h1');
    h.className = 'title title-sm';
    h.textContent = text;
    el.appendChild(h);
    return h;
  }

  title(el, sub = true) {
    const t = document.createElement('h1');
    t.className = 'title';
    t.textContent = 'BLOCKVERSE';
    el.appendChild(t);
    if (sub) {
      const s = document.createElement('div');
      s.className = 'subtitle';
      // a different line each visit (the same one while you stay on the menus)
      this.splash ??= SPLASHES[(Math.random() * SPLASHES.length) | 0];
      s.textContent = this.splash;
      el.appendChild(s);
    }
  }

  // ---------- home (the title screen) ----------

  // The first screen: the world you played last, ready to continue, and the
  // way to everything else. selectId: a world just left (the most recent one
  // anyway) or chosen elsewhere.
  async showMain(selectId = null) {
    const worlds = await this.loadWorlds();
    if (!worlds) return;
    const el = this.screen('screen menu-bg home');
    this.current = 'main';
    this.title(el);
    const last = worlds.find((w) => w.id === selectId) ?? worlds[0] ?? null;
    setBackdrop(last?.thumb);

    const hero = document.createElement('div');
    hero.className = 'hero';
    let first;
    if (last) {
      hero.appendChild(worldThumb(last, 'hero-thumb'));
      const body = document.createElement('div');
      body.className = 'hero-body';
      const kicker = document.createElement('div');
      kicker.className = 'hero-kicker';
      kicker.textContent = last.playerData ? 'Continue' : 'Ready to start';   // (made, but never entered)
      const name = document.createElement('div');
      name.className = 'hero-name';
      name.textContent = last.name;
      name.title = last.name;
      const info = document.createElement('div');
      info.className = 'hero-info';
      info.textContent = worldDetails(last).join(' · ');
      first = this.btn('Play', () => this.onPlay(last.id), 'btn primary hero-play play-icon');
      first.setAttribute('aria-label', `Play ${last.name}`);
      body.append(kicker, name, info, first);
      hero.appendChild(body);
    } else {
      hero.classList.add('welcome');
      const h = document.createElement('div');
      h.className = 'hero-name';
      h.textContent = 'Welcome!';
      const p = document.createElement('p');
      p.className = 'hero-info';
      p.textContent = 'Explore a world that goes on and on. Mine, craft, build, farm and tame — and get through the night.';
      first = this.btn('Create New World', () => this.showCreate(), 'btn primary hero-play');
      hero.append(h, p, first);
    }
    el.appendChild(hero);

    if (worlds.length) {
      const row = document.createElement('div');
      row.className = 'row home-row';
      const all = this.btn(`All Worlds (${worlds.length})`, () => this.showWorlds(last?.id), 'btn half');
      row.append(all, this.btn('Create New World', () => this.showCreate(), 'btn half'));
      el.appendChild(row);
    }
    const row2 = document.createElement('div');
    row2.className = 'row home-row small';
    // (the Install / Update button joins this row when there is one)
    const appBar = document.createElement('span');
    appBar.className = 'app-bar';
    row2.append(
      this.btn('Settings', () => this.showSettings(() => this.showMain(last?.id)), 'btn small'),
      this.btn('Import…', () => this.pickImport(), 'btn small'),
      this.btn('About', () => this.showAbout(() => this.showMain(last?.id)), 'btn small'),
      appBar,
    );
    el.appendChild(row2);
    this.renderAppBar(appBar);
    checkForUpdate();

    const foot = document.createElement('div');
    foot.className = 'footer';
    foot.textContent = 'BlockVerse — an original open-source voxel game. Not affiliated with Mojang or Microsoft.';
    el.appendChild(foot);

    first.dataset.padStart = '';
    first.focus();
    this.onKey = (e) => {
      if (e.target instanceof HTMLButtonElement && e.key === 'Enter') return false;
      if (e.key === 'Enter') { first.click(); return true; }
      if (e.ctrlKey || e.metaKey || e.altKey) return false;   // (Ctrl+N is the browser's new window)
      if (e.key === 'w' || e.key === 'W') { if (worlds.length) this.showWorlds(last?.id); return true; }
      if (e.key === 'n' || e.key === 'N') { this.showCreate(); return true; }
      return false;
    };
  }

  async loadWorlds() {
    try {
      return await this.store.listWorlds();
    } catch (err) {
      // e.g. iOS Safari dropping the database connection while in the background
      console.error(err);
      this.showConfirm('Couldn’t read your worlds', `${err?.message ?? err}. Reloading the page usually fixes this.`, 'Reload', () => location.reload(), () => location.reload());
      return null;
    }
  }

  pickImport() {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json,application/json';
    input.addEventListener('change', () => { if (input.files?.[0]) this.importFile(input.files[0]); });
    input.click();
  }

  // ---------- all worlds ----------

  async showWorlds(selectId = null) {
    const worlds = await this.loadWorlds();
    if (!worlds) return;
    if (!worlds.length) { this.showMain(); return; }
    const el = this.screen('screen menu-bg worlds-screen');
    this.current = 'worlds';
    let selected = (worlds.find((w) => w.id === selectId) ?? worlds[0]).id;

    const top = document.createElement('div');
    top.className = 'worlds-top';
    const back = this.btn('‹ Back', () => this.showMain(selected), 'btn small back-btn');
    const h = document.createElement('h1');
    h.className = 'title title-sm';
    h.textContent = 'Your Worlds';
    const count = document.createElement('span');
    count.className = 'worlds-count';
    count.textContent = `${worlds.length} world${worlds.length === 1 ? '' : 's'}`;
    top.append(back, h, count);
    el.appendChild(top);

    // search + sort once there's more than a couple of worlds
    this.worldQuery ??= '';
    this.worldSort ??= 'played';
    const SORTS = { played: 'Last played', name: 'Name', created: 'Newest', time: 'Most played' };
    if (worlds.length <= 2) this.worldQuery = '';   // no search box: never filter by a stale query
    if (worlds.length > 2) {
      const tools = document.createElement('div');
      tools.className = 'world-tools';
      const search = document.createElement('input');
      search.type = 'search';
      search.className = 'world-search';
      search.placeholder = 'Search worlds…';
      search.setAttribute('aria-label', 'Search worlds');
      search.value = this.worldQuery;
      search.addEventListener('input', () => { this.worldQuery = search.value; renderList(); });
      search.addEventListener('keydown', (e) => { if (e.key === 'ArrowDown') { e.preventDefault(); const v = visible(); if (v.length) select(v[0].id, true); } });
      const sort = document.createElement('select');
      sort.className = 'world-sort';
      sort.setAttribute('aria-label', 'Sort worlds');
      for (const [k, label] of Object.entries(SORTS)) {
        const o = document.createElement('option');
        o.value = k; o.textContent = label;
        sort.appendChild(o);
      }
      sort.value = this.worldSort;
      sort.addEventListener('change', () => { this.worldSort = sort.value; renderList(); });
      tools.append(search, sort);
      el.appendChild(tools);
    }

    const list = document.createElement('div');
    list.className = 'world-grid';
    list.setAttribute('role', 'listbox');
    list.setAttribute('aria-label', 'Worlds');

    const current = () => worlds.find((x) => x.id === selected);
    const playBtn = this.btn('Play', () => { if (selected) this.onPlay(selected); }, 'btn primary half play-icon');
    // a world being played in another tab would just be saved back
    const busyElsewhere = async (w) => {
      if (!(await worldOpenElsewhere(w.id))) return false;
      this.showConfirm(`"${w.name}" is open in another tab`, 'Close it there first, then try again.', 'OK', () => this.showWorlds(w.id), () => this.showWorlds(w.id));
      return true;
    };
    const deleteBtn = this.btn('Delete…', async () => {
      const w = current();
      if (w && await busyElsewhere(w)) return;
      let deleting = false;   // (a second click or Enter while it's under way)
      if (w) this.showConfirm(`Delete "${w.name}"?`, 'This world will be lost forever. This cannot be undone.', 'Delete', async () => {
        if (deleting) return;
        deleting = true;
        // hold the world's lock while deleting: it may have been opened in
        // another tab since the dialog came up (whose saves would bring it back)
        const release = await acquireWorldLock(w.id);
        if (!release) {
          this.showConfirm(`"${w.name}" is open in another tab`, 'Close it there first, then try again.', 'OK', () => this.showWorlds(w.id), () => this.showWorlds(w.id));
          return;
        }
        try {
          await this.store.deleteWorld(w.id);
        } catch (err) {
          release();
          this.showConfirm('Couldn’t delete that world', String(err?.message ?? err), 'OK', () => this.showWorlds(w.id), () => this.showWorlds(w.id));
          return;
        }
        release();
        this.showWorlds();
      }, () => this.showWorlds(w.id));
    }, 'btn small danger');
    const renameBtn = this.btn('Rename…', async () => {
      const w = current();
      if (w && await busyElsewhere(w)) return;
      if (w) this.showRename(w);
    }, 'btn small');
    const dupBtn = this.btn('Duplicate', async () => {
      if (!selected) return;
      dupBtn.disabled = true;
      try {
        const copy = await this.store.duplicateWorld(selected);
        this.showWorlds(copy?.id ?? selected);
      } catch (err) {
        const id = selected;
        this.showConfirm('Couldn’t duplicate that world', `${err.message ?? err} — the browser may be out of storage space.`, 'OK', () => this.showWorlds(id), () => this.showWorlds(id));
      }
    }, 'btn small');
    const exportBtn = this.btn('Export', async () => {
      const w = current();
      if (!w) return;
      let data;
      try {
        data = await this.store.exportWorld(w.id);
      } catch (err) {
        this.showConfirm('Couldn’t export that world', String(err.message ?? err), 'OK', () => this.showWorlds(w.id), () => this.showWorlds(w.id));
        return;
      }
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([JSON.stringify(data)], { type: 'application/json' }));
      a.download = `${w.name.replace(/[^\w -]+/g, '').trim() || 'world'}.blockverse.json`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 5000);
      exportBtn.textContent = 'Exported ✓';
      setTimeout(() => { exportBtn.textContent = 'Export'; }, 1800);
    }, 'btn small');

    const entries = new Map();
    const select = (id, focus = false) => {
      selected = id;
      for (const [wid, e] of entries) {
        const on = wid === id;
        e.classList.toggle('selected', on);
        e.setAttribute('aria-selected', String(on));
        e.tabIndex = on ? 0 : -1;
        if (on && focus) { e.focus(); e.scrollIntoView({ block: 'nearest' }); }
      }
      for (const b of [playBtn, deleteBtn, renameBtn, dupBtn, exportBtn]) b.disabled = !selected;
      if (selected) setBackdrop(current()?.thumb);
    };

    // the worlds matching the search, in the chosen order
    const visible = () => {
      const q = this.worldQuery.trim().toLowerCase();
      const out = worlds.filter((w) => !q || w.name.toLowerCase().includes(q) || String(w.seed).includes(q));
      if (this.worldSort === 'name') out.sort((x, y) => x.name.localeCompare(y.name));
      else if (this.worldSort === 'created') out.sort((x, y) => (y.created ?? 0) - (x.created ?? 0));
      else if (this.worldSort === 'time') out.sort((x, y) => (y.playTime ?? 0) - (x.playTime ?? 0));
      return out;
    };

    const renderList = () => {
      list.innerHTML = '';
      entries.clear();
      const shown = visible();
      if (shown.length === 0) {
        const empty = document.createElement('div');
        empty.className = 'world-empty';
        empty.textContent = 'No worlds match your search.';
        list.appendChild(empty);
      }
      for (const w of shown) {
        const e = document.createElement('div');
        e.className = 'world-entry world-card';
        e.setAttribute('role', 'option');
        e.setAttribute('aria-label', `${w.name}: ${worldDetails(w).join(', ')}`);
        const pic = worldThumb(w, 'w-thumb');
        const play = document.createElement('span');
        play.className = 'w-play';
        play.textContent = '▶';
        play.title = `Play ${w.name}`;
        play.setAttribute('aria-hidden', 'true');
        pic.appendChild(play);
        const name = document.createElement('div');
        name.className = 'w-name';
        name.textContent = w.name;
        name.title = w.name;   // (long names are cut short with …)
        const info = document.createElement('div');
        info.className = 'w-info';
        info.textContent = worldDetails(w, true).join(' · ');
        info.title = w.lastPlayed ? `Last played ${new Date(w.lastPlayed).toLocaleString()}` : '';
        // copy the seed (to share a world with a friend)
        const seed = document.createElement('div');
        seed.className = 'w-seed';
        seed.textContent = `Seed ${w.seed}`;
        const copy = document.createElement('button');
        copy.type = 'button';
        copy.className = 'w-copy';
        copy.textContent = 'copy';
        copy.tabIndex = -1;
        copy.setAttribute('aria-label', 'Copy seed');
        copy.addEventListener('click', async (ev) => {
          ev.stopPropagation();
          try { await navigator.clipboard.writeText(String(w.seed)); copy.textContent = 'copied!'; } catch { copy.textContent = String(w.seed); }
          setTimeout(() => { copy.textContent = 'copy'; }, 1500);
        });
        seed.appendChild(copy);
        const text = document.createElement('div');
        text.className = 'w-text';
        text.append(name, info, seed);
        e.append(pic, text);
        e.addEventListener('click', () => select(w.id));
        e.addEventListener('dblclick', () => this.onPlay(w.id));
        play.addEventListener('click', (ev) => { ev.stopPropagation(); this.onPlay(w.id); });
        entries.set(w.id, e);
        list.appendChild(e);
      }
      if (!entries.has(selected)) selected = shown[0]?.id ?? null;
      select(selected);
    };
    renderList();
    el.appendChild(list);

    const actions = document.createElement('div');
    actions.className = 'row world-actions';
    actions.append(playBtn, renameBtn, dupBtn, exportBtn, deleteBtn);
    el.appendChild(actions);
    const more = document.createElement('div');
    more.className = 'row';
    more.append(this.btn('Create New World', () => this.showCreate(), 'btn small'), this.btn('Import…', () => this.pickImport(), 'btn small'));
    el.appendChild(more);

    select(selected, true);

    // arrow keys move through the grid, Enter plays, F2 renames, Delete asks
    // to delete, Esc goes back
    const columns = () => getComputedStyle(list).gridTemplateColumns.split(' ').filter(Boolean).length || 1;
    this.onKey = (e) => {
      // (Esc in the search box clears it first)
      if (e.key === 'Escape' && e.target instanceof HTMLInputElement && e.target.value) { e.target.value = ''; this.worldQuery = ''; renderList(); return true; }
      if (e.key === 'Escape') { this.showMain(selected); return true; }
      if (e.target instanceof HTMLButtonElement && e.key === 'Enter') return false;
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement) return false;   // typing in the search box
      const ids = visible().map((w) => w.id);
      const i = ids.indexOf(selected);
      const step = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: columns(), ArrowUp: -columns() }[e.key];
      if (step && ids.length) {
        if (!entries.get(selected)?.contains(document.activeElement) && document.activeElement !== entries.get(selected)) { select(selected, true); return true; }
        select(ids[Math.max(0, Math.min(ids.length - 1, i + step))], true);
        return true;
      }
      if (e.key === 'Enter' && selected) { this.onPlay(selected); return true; }
      if (e.key === 'Delete' && selected) { deleteBtn.click(); return true; }
      if (e.key === 'F2' && selected) { renameBtn.click(); return true; }
      return false;
    };
  }

  // a world file: from Import…, or opened with the installed app
  async importFile(file) {
    try {
      const meta = await this.store.importWorld(JSON.parse(await file.text()));
      this.showWorlds(meta.id);
    } catch (err) {
      this.showConfirm('Couldn’t import that file', `${file.name}: ${err.message ?? err}`, 'OK', () => this.showMain(), () => this.showMain());
    }
  }

  // Install / Update buttons on the title screen (see core/pwa.js)
  renderAppBar(bar) {
    bar.innerHTML = '';
    let b = null;
    if (hasUpdate()) {
      b = this.btn('Update now', () => applyUpdate(), 'btn small primary');
      b.title = 'A new version of BlockVerse is ready: restart into it';
    } else if (canInstall()) {
      b = this.btn('Install app', () => promptInstall(), 'btn small');
      b.title = 'Its own window and icon, and it plays offline';
    }
    if (b) bar.append(b);
  }

  // ---------- rename world ----------

  showRename(w) {
    const el = this.screen();
    this.current = 'rename';
    this.heading(el, 'Rename World');
    const form = document.createElement('form');
    form.className = 'form';
    const f = document.createElement('div');
    f.className = 'field';
    const input = document.createElement('input');
    input.id = 'rename-input';
    input.value = w.name;
    input.maxLength = 32;
    input.autocomplete = 'off';
    const l = document.createElement('label');
    l.htmlFor = input.id;
    l.textContent = 'World name';
    f.appendChild(l);
    f.appendChild(input);
    form.appendChild(f);
    const save = this.btn('Save', () => {}, 'btn primary');
    save.type = 'submit';
    form.appendChild(save);
    el.appendChild(form);
    el.appendChild(this.btn('Cancel', () => this.showWorlds(w.id), 'btn small'));
    let saving = false;   // (a second Enter while it's under way)
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (saving) return;
      saving = true;
      const name = input.value.trim();
      const release = await acquireWorldLock(w.id);   // (not while it's open elsewhere: its saves would undo it)
      if (!release) {
        this.showConfirm(`"${w.name}" is open in another tab`, 'Close it there first, then try again.', 'OK', () => this.showWorlds(w.id), () => this.showWorlds(w.id));
        return;
      }
      try {
        if (name && name !== w.name) await this.store.renameWorld(w.id, name);
        release();
      } catch (err) {
        release();
        this.showConfirm('Couldn\u2019t rename that world', String(err?.message ?? err), 'OK', () => this.showWorlds(w.id), () => this.showWorlds(w.id));
        return;
      }
      this.showWorlds(w.id);
    });
    this.onKey = (e) => {
      if (e.key === 'Escape') { this.showWorlds(w.id); return true; }
      return false;
    };
    input.focus();
    input.select();
  }

  // ---------- confirm dialog ----------

  showConfirm(titleText, body, okLabel, onOk, onCancel) {
    const el = this.screen();
    this.current = 'confirm';
    this.heading(el, titleText);
    const p = document.createElement('p');
    p.className = 'confirm-body';
    p.textContent = body;
    el.appendChild(p);
    const row = document.createElement('div');
    row.className = 'row';
    const cancel = this.btn('Cancel', onCancel, 'btn small');
    row.appendChild(cancel);
    row.appendChild(this.btn(okLabel, onOk, 'btn small danger solid'));
    el.appendChild(row);
    cancel.focus();
    this.onKey = (e) => {
      if (e.key === 'Escape') { onCancel(); return true; }
      return false;
    };
  }

  // ---------- create world ----------

  showCreate() {
    const el = this.screen('screen menu-bg create-screen');
    this.current = 'create';
    this.heading(el, 'Create New World');

    const form = document.createElement('form');
    form.className = 'form create-form';
    form.noValidate = true;
    el.appendChild(form);

    let fieldId = 0;
    // returns the hint element so callers can update it
    const mkField = (labelText, inputEl, hintText = '', parent = form) => {
      const f = document.createElement('div');
      f.className = 'field';
      const l = document.createElement(inputEl.tagName === 'DIV' ? 'div' : 'label');
      if (inputEl.tagName === 'DIV') { l.id = `field-${++fieldId}`; inputEl.setAttribute('aria-labelledby', l.id); } else { inputEl.id = `field-${++fieldId}`; l.htmlFor = inputEl.id; }
      l.className = 'field-label';
      l.textContent = labelText;
      f.appendChild(l);
      f.appendChild(inputEl);
      const h = document.createElement('div');
      h.className = 'field-hint';
      h.textContent = hintText;
      f.appendChild(h);
      parent.appendChild(f);
      return h;
    };
    // a row of buttons standing in for radio buttons (arrow keys move along it)
    const choice = (cls, options, value, onPick) => {
      const box = document.createElement('div');
      box.className = cls;
      box.setAttribute('role', 'radiogroup');
      const btns = options.map(([v, build]) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.setAttribute('role', 'radio');
        build(b);
        b.addEventListener('click', () => { this.sfx?.play('click'); pick(v); });
        b.addEventListener('keydown', (e) => {
          const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
          if (!d) return;
          e.preventDefault();
          e.stopPropagation();
          const i = (options.findIndex(([x]) => x === value) + d + options.length) % options.length;
          pick(options[i][0]);
          btns[i].focus();
        });
        box.appendChild(b);
        return b;
      });
      const pick = (v) => {
        value = v;
        options.forEach(([x], i) => { btns[i].setAttribute('aria-checked', String(x === v)); btns[i].tabIndex = x === v ? 0 : -1; btns[i].classList.toggle('on', x === v); });
        onPick(v);
      };
      pick(value);
      return box;
    };

    const nameIn = document.createElement('input');
    nameIn.value = 'New World';
    nameIn.maxLength = 32;
    nameIn.autocomplete = 'off';
    mkField('World name', nameIn);

    let mode = GAMEMODE_SURVIVAL;
    let diffField = null;   // (dimmed in creative, where monsters can't hurt you)
    const MODES = [
      [GAMEMODE_SURVIVAL, 'Survival', 'Gather, craft and build. Keep fed, and watch out at night.', 'survival'],
      [GAMEMODE_CREATIVE, 'Creative', 'Every block and item, unlimited. Fly, and nothing can hurt you.', 'creative'],
    ];
    const modes = choice('mode-cards', MODES.map(([v, label, text, icon]) => [v, (b) => {
      b.className = 'mode-card';
      const i = document.createElement('span');
      i.className = `mode-icon ${icon}`;
      i.setAttribute('aria-hidden', 'true');
      const t = document.createElement('span');
      t.className = 'mode-title';
      t.textContent = label;
      const d = document.createElement('span');
      d.className = 'mode-text';
      d.textContent = text;
      b.append(i, t, d);
    }]), mode, (v) => { mode = v; diffField?.classList.toggle('muted', v === GAMEMODE_CREATIVE); });
    mkField('Game mode', modes);

    let difficulty = 2;
    const DIFF_HINTS = ['No monsters at all; health comes back by itself.', 'Monsters hit for half.', 'The game as it’s meant to be.', 'More monsters, and they hit harder.'];
    let diffHint = null;
    const diffs = choice('segmented', DIFFICULTY_NAMES.map((n, v) => [v, (b) => { b.className = 'seg'; b.textContent = n; }]), difficulty, (v) => {
      difficulty = v;
      if (diffHint) diffHint.textContent = `${DIFF_HINTS[v]} Change it any time with /difficulty.`;
    });
    diffHint = mkField('Difficulty', diffs, `${DIFF_HINTS[difficulty]} Change it any time with /difficulty.`);
    diffField = diffHint.parentElement;

    const seedRow = document.createElement('div');
    seedRow.className = 'seed-row';
    const seedIn = document.createElement('input');
    seedIn.placeholder = 'Random';
    seedIn.autocomplete = 'off';
    seedIn.spellcheck = false;
    const dice = document.createElement('button');
    dice.type = 'button';
    dice.className = 'btn small dice';
    dice.textContent = '🎲';
    dice.title = 'Pick a random seed';
    dice.setAttribute('aria-label', 'Pick a random seed');
    dice.addEventListener('click', () => { this.sfx?.play('click'); seedIn.value = String((Math.random() * 0xffffffff) >>> 0); });
    seedRow.append(seedIn, dice);
    mkField('Seed', seedRow, 'Any text or number. The same seed always makes the same world — share one with a friend.');

    // more options, folded away
    const more = document.createElement('details');
    more.className = 'more-options';
    const sum = document.createElement('summary');
    sum.textContent = 'More options';
    more.appendChild(sum);
    form.appendChild(more);

    seedIn.setAttribute('aria-labelledby', seedRow.getAttribute('aria-labelledby'));

    const keepSel = document.createElement('select');
    for (const [v, label] of [['0', 'Drop items on death'], ['1', 'Keep inventory on death']]) {
      const o = document.createElement('option');
      o.value = v;
      o.textContent = label;
      keepSel.appendChild(o);
    }
    mkField('When you die', keepSel, 'Dropped items can be picked up again for 5 minutes.', more);

    const createBtn = this.btn('Create World', () => {}, 'btn primary');
    createBtn.type = 'submit';
    const backBtn = this.btn('Back', () => this.showMain(), 'btn small');
    const row = document.createElement('div');
    row.className = 'row create-actions';
    row.append(backBtn, createBtn);
    form.appendChild(row);

    let creating = false;
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (creating) return;
      requestPersistence();   // keep the worlds when the browser tidies storage (asked on a click: Firefox shows a prompt)
      creating = true;
      createBtn.disabled = true;
      const seedText = seedIn.value.trim();
      let seed;
      if (seedText === '') seed = (Math.random() * 0xffffffff) >>> 0;
      else if (/^-?\d+$/.test(seedText)) seed = (parseInt(seedText, 10) >>> 0);
      else seed = hashString(seedText);
      let meta;
      try {
        meta = await this.store.createWorld({
          name: nameIn.value.trim() || 'New World',
          seed,
          mode,
          renderDistance: this.settings.renderDistance,
          keepInventory: keepSel.value === '1',
          difficulty,
        });
      } catch (err) {
        console.error(err);
        this.showConfirm('Couldn’t create the world', `${err?.message ?? err} — the browser may be out of storage space.`, 'OK', () => this.showMain(), () => this.showMain());
        return;
      }
      this.onPlay(meta.id);
    });

    this.onKey = (e) => {
      if (e.key === 'Escape') { this.showMain(); return true; }
      return false;
    };
    nameIn.focus();
    nameIn.select();
  }

  // ---------- about ----------

  async showAbout(back) {
    const el = this.screen('screen menu-bg about-screen');
    this.current = 'about';
    this.title(el, false);
    const card = document.createElement('div');
    card.className = 'about-card';
    const line = (label, value) => {
      const r = document.createElement('div');
      r.className = 'about-row';
      const k = document.createElement('span');
      k.textContent = label;
      const v = document.createElement('span');
      v.textContent = value;
      r.append(k, v);
      card.appendChild(r);
      return v;
    };
    line('Version', `${APP_VERSION}${BUILD_DATE ? ` · ${BUILD_DATE}` : ''}`);
    const worldsV = line('Worlds', '…');
    const storeV = line('Storage', '…');
    line('Offline', navigator.serviceWorker?.controller ? 'Ready — plays without a connection' : 'Not yet (after the next visit online)');
    el.appendChild(card);

    const blurb = document.createElement('p');
    blurb.className = 'about-blurb';
    blurb.textContent = 'An original open-source voxel game: every texture and sound is made by code as it runs. '
      + 'Not affiliated with Mojang or Microsoft.';
    el.appendChild(blurb);

    const links = document.createElement('div');
    links.className = 'row';
    const link = (label, href) => {
      const a = document.createElement('a');
      a.className = 'btn small';
      a.textContent = label;
      a.href = href;
      a.target = '_blank';
      a.rel = 'noopener';
      links.appendChild(a);
    };
    link('Source code', 'https://github.com/awest813/blockverse');
    link('Report a problem', 'https://github.com/awest813/blockverse/issues');
    link('Licences', './licenses.md');
    el.appendChild(links);
    const backBtn = this.btn('Back', back, 'btn small');
    el.appendChild(backBtn);
    backBtn.focus();
    this.onKey = (e) => {
      if (e.key === 'Escape') { back(); return true; }
      return false;
    };

    // filled in as the answers come
    const worlds = await this.store.listWorlds().catch(() => null);
    if (worldsV.isConnected) worldsV.textContent = worlds ? String(worlds.length) : '—';
    try {
      const est = await navigator.storage?.estimate?.();
      const kept = await navigator.storage?.persisted?.();
      const mb = (n) => (n / 1048576 < 10 ? (n / 1048576).toFixed(1) : Math.round(n / 1048576));
      if (est && storeV.isConnected) {
        storeV.textContent = `${mb(est.usage ?? 0)} MB used${kept ? ' · kept safe by the browser' : ' · may be cleared if space runs low: Export worlds you care about'}`;
      } else if (storeV.isConnected) storeV.textContent = '—';
    } catch { if (storeV.isConnected) storeV.textContent = '—'; }
  }

  // ---------- loading ----------

  showLoading(text = 'Generating world…') {
    const el = this.screen('screen menu-bg');
    this.current = 'loading';
    this.title(el, false);
    const label = document.createElement('div');
    label.className = 'loading-label';
    label.textContent = text;
    el.appendChild(label);
    const track = document.createElement('div');
    track.className = 'loading-bar-track';
    track.setAttribute('role', 'progressbar');
    track.setAttribute('aria-valuemin', '0');
    track.setAttribute('aria-valuemax', '100');
    const fill = document.createElement('div');
    track.appendChild(fill);
    el.appendChild(track);
    const tip = document.createElement('div');
    tip.className = 'loading-tip';
    const keys = resolveBindings(this.settings.keys);
    const touch = window.matchMedia?.('(pointer: coarse)').matches;
    const tips = [
      touch ? 'Tip: tap … to open chat, then /help to list commands.'
        : `Tip: press ${keyLabel(keys.chat)} or ${keyLabel(keys.command)} to open chat, then /help to list commands.`,
      'Tip: feed two animals their favourite food and they\'ll have a baby.',
      'Tip: a full swing hits hardest — and a falling blow lands a critical hit.',
      'Tip: dig through the chiseled square in a desert temple\'s floor.',
      touch ? 'Tip: sprint underwater to swim fast wherever you look.'
        : `Tip: sprint (${keyLabel(keys.sprint)}) underwater to swim fast wherever you look.`,
      'Tip: break a dungeon\'s spawner cage to stop the monsters for good.',
      'Tip: pour a bucket of water onto lava to make obsidian.',
      `Tip: ${keyLabel(keys.screenshot)} saves a screenshot.`,
    ];
    tip.textContent = tips[(Math.random() * tips.length) | 0];
    el.appendChild(tip);
    // a slow device shouldn't feel stuck: say so, and offer a way out
    const slow = document.createElement('div');
    slow.className = 'loading-slow hidden';
    slow.textContent = 'Still building the terrain around you — this can take a while on slower devices.';
    el.appendChild(slow);
    if (this.onCancelLoading) el.appendChild(this.btn('Cancel', () => this.onCancelLoading(), 'btn small'));
    this._loadingSlow = setTimeout(() => slow.classList.remove('hidden'), 8000);
    this._loadingTrack = track;
    this._loadingFill = fill;
  }

  setLoadingProgress(frac) {
    if (!this._loadingFill) return;
    const pct = Math.round(frac * 100);
    this._loadingFill.style.width = `${pct}%`;
    this._loadingTrack.setAttribute('aria-valuenow', String(pct));
  }

  // ---------- pause ----------

  // altInput: 'gamepad' | 'touch' | null — picks which cheat sheet to show
  showPause(altInput = null, subtitle = '') {
    const el = this.screen('screen dim');
    this.current = 'pause';
    this.heading(el, 'Game Paused');
    if (subtitle) {
      const sub = document.createElement('div');
      sub.className = 'pause-sub';
      sub.textContent = subtitle;
      el.appendChild(sub);
    }
    el.appendChild(this.btn('Back to Game', () => this.onResume()));
    el.appendChild(this.btn('Settings', () => this.showSettings(() => this.showPause(altInput, subtitle))));
    el.appendChild(this.btn('Save & Quit to Title', () => this.onQuitToTitle()));

    const rows = altInput === 'gamepad' ? PAD_LAYOUT
      : altInput === 'touch' ? TOUCH_LAYOUT
        : controlsList(resolveBindings(this.settings.keys));
    const help = cheatSheet(rows);
    el.appendChild(help);
  }

  // ---------- settings ----------

  // focus: CSS selector of the element to focus after (re)rendering
  showSettings(back, tab = 'general', focus = null) {
    const inGame = this.current === 'pause' || this.current === 'settings-pause';
    const el = this.screen(inGame ? 'screen dim' : 'screen menu-bg');
    this.current = inGame ? 'settings-pause' : 'settings';
    this.settingsBack = back;
    // key bindings only where there's a keyboard (a touch-only phone has no use for them)
    const hasKeyboard = !window.matchMedia || window.matchMedia('(any-pointer: fine)').matches;
    this.heading(el, 'Settings');

    const tabs = document.createElement('div');
    tabs.className = 'tabs';
    tabs.setAttribute('role', 'tablist');
    for (const [id, label] of [['general', 'Video'], ['sound', 'Sound'], ['controls', 'Controls']]) {
      const t = this.btn(label, () => { if (id !== tab) this.showSettings(back, id, '.tab[aria-selected="true"]'); }, 'tab');
      t.setAttribute('role', 'tab');
      t.setAttribute('aria-selected', String(id === tab));
      tabs.appendChild(t);
    }
    el.appendChild(tabs);

    const panel = document.createElement('div');
    panel.className = 'settings-panel';
    panel.setAttribute('role', 'tabpanel');
    el.appendChild(panel);
    // (fades out at its foot while there's more to scroll to)
    const moreBelow = () => panel.classList.toggle('more', panel.scrollTop + panel.clientHeight < panel.scrollHeight - 2);
    panel.addEventListener('scroll', moreBelow, { passive: true });
    requestAnimationFrame(moreBelow);

    let n = 0;
    const row = (label, control, extra = null) => {
      const r = document.createElement('div');
      r.className = 'setting-row';
      control.id = `setting-${++n}`;
      const l = document.createElement('label');
      l.htmlFor = control.id;
      l.textContent = label;
      r.appendChild(l);
      r.appendChild(control);
      if (extra) r.appendChild(extra);
      panel.appendChild(r);
      return r;
    };
    // live=false applies only on release (for settings that move the slider itself)
    const slider = (label, min, max, step, value, fmt, onChange, live = true) => {
      const input = document.createElement('input');
      input.type = 'range';
      input.min = min; input.max = max; input.step = step; input.value = value;
      const val = document.createElement('output');
      val.className = 'val';
      val.textContent = fmt(value);
      input.addEventListener('input', () => {
        const v = parseFloat(input.value);
        val.textContent = fmt(v);
        if (live) { onChange(v); this.applySettings(); }
      });
      if (!live) {
        input.addEventListener('change', () => { onChange(parseFloat(input.value)); this.applySettings(); });
      }
      row(label, input, val);
      val.htmlFor = input.id;
      return input;
    };
    const toggle = (label, value, onChange) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'toggle';
      const paint = (v) => { b.textContent = v ? 'On' : 'Off'; b.setAttribute('aria-pressed', String(v)); };
      paint(value);
      b.addEventListener('click', async () => {
        value = !value;
        this.sfx?.play('click');
        // onChange may return the real resulting state (e.g. fullscreen refused)
        const result = await onChange(value);
        if (typeof result === 'boolean') value = result;
        paint(value);
        this.applySettings();
      });
      row(label, b);
      return b;
    };

    // a button that steps through a list of [value, label] choices
    const cycle = (label, choices, get, set) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'toggle';
      const paint = () => { b.textContent = (choices.find(([v]) => v === get()) ?? choices[0])[1]; };
      paint();
      b.addEventListener('click', () => {
        const i = choices.findIndex(([v]) => v === get());
        set(choices[(i + 1) % choices.length][0]);
        paint();
        this.sfx?.play('click');
        this.applySettings();
      });
      row(label, b);
      return b;
    };

    const s = this.settings;
    let first;
    if (tab === 'general') {
      first = slider('Render distance', 2, 16, 1, s.renderDistance, (v) => `${v} chunks`, (v) => { s.renderDistance = v; });
      slider('Field of view', 60, 110, 1, s.fov, (v) => `${v}°`, (v) => { s.fov = v; });
      // Auto drops the render resolution when frames slow down (integrated
      // graphics, Chromebooks) and brings it back when there's headroom
      cycle('Resolution', [['auto', 'Auto'], [1, 'Full'], [0.75, '75%'], [0.5, '50%']],
        () => s.renderScale ?? 'auto', (v) => { s.renderScale = v; });
      // far chunks meshed lighter (flat light, no grass): a big saving on
      // the GPU, little to see at that distance
      cycle('Distant terrain', [['simplified', 'Simplified (faster)'], ['full', 'Full detail']],
        () => s.farDetail ?? 'simplified', (v) => { s.farDetail = v; });
      cycle('Frame rate limit', [[0, 'Off'], [60, '60 FPS'], [30, '30 FPS (saves battery)']],
        () => s.maxFps ?? 0, (v) => { s.maxFps = v; });
      slider('Brightness', 0, 1, 0.05, s.brightness, (v) => (v === 0 ? 'Moody' : v === 1 ? 'Bright' : `${Math.round(v * 100)}%`), (v) => { s.brightness = v; });
      const gi = Math.max(0, GUI_SCALES.indexOf(s.guiScale));
      slider('GUI scale', 0, GUI_SCALES.length - 1, 1, gi,
        (i) => (GUI_SCALES[i] ? `${GUI_SCALES[i] * 100}%` : `Auto (${Math.round(autoGuiScale() * 100)}%)`),
        (i) => { s.guiScale = GUI_SCALES[i]; }, false);
      toggle('Show FPS', !!s.showFps, (v) => { s.showFps = v; });
      toggle('Show coordinates', !!s.showCoords, (v) => { s.showCoords = v; });
      toggle('Fire spreads', s.fireSpread !== false, (v) => { s.fireSpread = v; });
      toggle('View bobbing', s.viewBobbing !== false, (v) => { s.viewBobbing = v; });
      toggle('Swaying plants', s.plantSway !== false, (v) => { s.plantSway = v; });
      // crosshair: cycle through the styles
      const CROSS = [['plus', 'Plus'], ['big', 'Big plus'], ['dot', 'Dot'], ['off', 'Off']];
      const cb = document.createElement('button');
      cb.type = 'button';
      cb.className = 'toggle';
      const paintCross = () => { cb.textContent = (CROSS.find(([k]) => k === s.crosshair) ?? CROSS[0])[1]; };
      paintCross();
      cb.addEventListener('click', () => {
        const i = CROSS.findIndex(([k]) => k === s.crosshair);
        s.crosshair = CROSS[(i + 1) % CROSS.length][0];
        paintCross();
        this.sfx?.play('click');
        this.applySettings();
      });
      row('Crosshair', cb);
      if (fullscreenSupported()) toggle('Fullscreen', isFullscreen(), (v) => setFullscreen(v));
    } else if (tab === 'sound') {
      const pct = (v) => (v === 0 ? 'Off' : `${Math.round(v * 100)}%`);
      first = slider('Volume', 0, 1, 0.05, s.volume, pct, (v) => { s.volume = v; });
      slider('· Blocks & world', 0, 1, 0.05, s.blockVolume, pct, (v) => { s.blockVolume = v; });
      slider('· Creatures', 0, 1, 0.05, s.mobVolume, pct, (v) => { s.mobVolume = v; });
      slider('· Player & menus', 0, 1, 0.05, s.uiVolume, pct, (v) => { s.uiVolume = v; });
      slider('· Music', 0, 1, 0.05, s.musicVolume ?? 0.5, pct, (v) => { s.musicVolume = v; });
    } else {
      // (these steer touch-drag look as well as the mouse)
      first = slider('Look sensitivity', 0.2, 2.5, 0.05, s.sensitivity, (v) => `${(+v).toFixed(2)}×`, (v) => { s.sensitivity = v; });
      toggle('Invert look Y', !!s.invertY, (v) => { s.invertY = v; });
      cycle('Sneak', [[false, 'Hold'], [true, 'Toggle']], () => !!s.sneakToggle, (v) => { s.sneakToggle = v; });
      // (aims as the mouse moves, not as the system speeds it up; applies the next time the mouse is captured)
      if (matchMedia('(any-pointer: fine)').matches) toggle('Raw mouse input', s.rawMouse !== false, (v) => { s.rawMouse = v; });
      toggle('Vibration', s.vibration !== false, (v) => { s.vibration = v; });
      if (hasKeyboard) this.renderKeybinds(panel, back);
    }

    const footer = document.createElement('div');
    footer.className = 'row';
    if (tab === 'controls' && hasKeyboard) {
      footer.appendChild(this.btn('Reset Keys', () => {
        s.keys = {};
        this.applySettings();
        this.showSettings(back, 'controls');
      }, 'btn small'));
    }
    footer.appendChild(this.btn('Done', () => back(), 'btn small primary'));
    el.appendChild(footer);

    // keep focus where the player was (tab strip, the key just rebound) for keyboard / gamepad
    ((focus && el.querySelector(focus)) || first).focus();
    // in-game, Escape is routed through the game's key handler (back to the pause menu)
    if (!inGame) {
      this.onKey = (e) => {
        if (e.key === 'Escape') { back(); return true; }
        return false;
      };
    }
  }

  renderKeybinds(panel, back) {
    const s = this.settings;
    const bindings = resolveBindings(s.keys);
    const conflicts = findConflicts(bindings);
    let group = null;
    for (const a of ACTIONS) {
      if (a.group !== group) {
        group = a.group;
        const h = document.createElement('div');
        h.className = 'setting-group';
        h.textContent = group;
        panel.appendChild(h);
      }
      const r = document.createElement('div');
      r.className = 'setting-row';
      const l = document.createElement('span');
      l.className = 'setting-label';
      // (middle click picks a block only while it isn't bound to something else)
      l.textContent = a.id === 'pickBlock' && Object.values(bindings).includes('Mouse1') && bindings.pickBlock !== 'Mouse1' ? 'Pick block' : a.label;
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'keybind';
      b.textContent = keyLabel(bindings[a.id]);
      b.classList.toggle('conflict', conflicts.has(a.id));
      b.classList.toggle('changed', bindings[a.id] !== a.def);
      b.setAttribute('aria-label', `${a.label}: ${keyLabel(bindings[a.id])}. Press to change.`);
      if (conflicts.has(a.id)) {
        // say what it clashes with, inline (touch has no hover tooltips)
        const others = ACTIONS.filter((o) => o.id !== a.id && bindings[o.id] === bindings[a.id]).map((o) => o.label);
        b.title = `Also bound to: ${others.join(', ')}`;
        const note = document.createElement('span');
        note.className = 'keybind-clash';
        note.textContent = `also ${others.join(', ')}`;
        l.appendChild(note);
      }
      b.addEventListener('click', () => {
        this.sfx?.play('click');
        panel.querySelectorAll('.keybind.listening').forEach((x) => {
          x.classList.remove('listening');
          x.textContent = keyLabel(bindings[x.dataset.action]);
        });
        b.classList.add('listening');
        b.textContent = 'Press a key…';
        this.rebind = (e) => {
          this.rebind = null;
          if (e.code !== 'Escape' && !RESERVED.has(e.code)) {
            if (e.code === a.def) delete s.keys[a.id];
            else s.keys = { ...s.keys, [a.id]: e.code };
            this.applySettings();
          }
          this.showSettings(back, 'controls', `.keybind[data-action="${a.id}"]`);
        };
      });
      b.dataset.action = a.id;
      r.appendChild(l);
      r.appendChild(b);
      panel.appendChild(r);
    }
    const note = document.createElement('div');
    note.className = 'field-hint';
    note.textContent = 'Click a key to change it, then press the new key or a mouse\u2019s middle or side button (Esc cancels). '
      + 'Double-tap forward also sprints. Esc, 1–9 and the Search / Windows key are fixed.';
    panel.appendChild(note);
    if (isChromeOS()) {
      const cros = document.createElement('div');
      cros.className = 'field-hint';
      cros.textContent = 'On a Chromebook: hold Search (\u{1F50D}) with a top-row key for F1\u2013F10, or rebind those actions to letter keys. '
        + 'Two-finger click places blocks and two-finger scroll changes the hotbar slot. '
        + 'Ctrl + Space may switch your keyboard layout, so sprint-jumping is easier with double-tap forward.';
      panel.appendChild(cros);
    }

    const pad = document.createElement('div');
    pad.className = 'setting-group';
    pad.textContent = 'Controller';
    panel.appendChild(pad);
    const sheet = cheatSheet(PAD_LAYOUT);
    sheet.classList.add('controls-inline');
    panel.appendChild(sheet);
  }

  applySettings() {
    saveSettings(this.settings);
    this.onApplySettings?.(this.settings);
  }

  // ---------- death ----------

  // dropped: where the inventory was scattered ({x, y, z}) or null if kept
  showDeath(cause, dropped = null) {
    const el = this.screen('screen death');
    this.current = 'death';
    const h = document.createElement('h1');
    h.className = 'death-title';
    h.textContent = 'You died!';
    el.appendChild(h);
    const why = document.createElement('div');
    why.className = 'death-cause';
    why.textContent = DEATH_MESSAGES[cause] ?? 'You were slain';
    el.appendChild(why);
    if (dropped) {
      const items = document.createElement('div');
      items.className = 'death-items';
      items.textContent = `Your items were dropped at ${dropped.x}, ${dropped.y}, ${dropped.z} — get back within 5 minutes to recover them.`;
      el.appendChild(items);
    }
    // no autofocus: a held Space/Enter from gameplay must not trigger Respawn
    el.appendChild(this.btn('Respawn', () => this.onRespawn()));
    el.appendChild(this.btn('Save & Quit to Title', () => this.onQuitToTitle()));
  }
}
