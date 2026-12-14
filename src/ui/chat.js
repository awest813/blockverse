// Chat log + command console. All user text is rendered with textContent.

import { levelOf, pointsForLevel } from '../items/runes.js';
import { BLOCKS, isTechnicalBlock, B } from '../blocks/blocks.js';
import { itemInfo, I } from '../items/items.js';
import { GAMEMODE_CREATIVE, GAMEMODE_SURVIVAL, CHUNK_Y } from '../core/constants.js';
import { saveSettings } from '../save/store.js';
import * as MOBS from '../entities/mobs.js';
import * as ANIMALS from '../entities/animals.js';
import * as BOSSES from '../entities/bosses.js';
import * as SCORCH_MOBS from '../entities/scorchMobs.js';
import * as WILD_MOBS from '../entities/wildMobs.js';
import { arrivalPoint } from '../world/dimensions.js';

// /summon names -> classes (every exported mob class with a lower-case name)
const SUMMONABLE = {};
// (lit TNT; and Animal, the kin of the four-legged beasts, not a beast itself: it came out invisible)
const NOT_SUMMONABLE = new Set(['PrimedTnt', 'Animal']);
const SUMMON_NAME = {};   // 'ashdrake' -> 'an ash drake' (export names survive minifying; class names don't)
for (const mod of [MOBS, ANIMALS, BOSSES, SCORCH_MOBS, WILD_MOBS]) {
  for (const [name, Cls] of Object.entries(mod)) {
    if (typeof Cls === 'function' && /^[A-Z]/.test(name) && Cls.prototype?.think && !NOT_SUMMONABLE.has(name)) {
      SUMMONABLE[name.toLowerCase()] = Cls;
      const words = name.replace(/([a-z])([A-Z])/g, '$1 $2').toLowerCase();
      SUMMON_NAME[name.toLowerCase()] = `${/^[aeiou]/.test(words) ? 'an' : 'a'} ${words}`;
    }
  }
}

// x y z as typed: plain numbers, or ~ / ~n relative to where you are
function parseCoords(args, p) {
  const out = args.slice(0, 3).map((a, i) => {
    const here = [p.x, p.y, p.z][i];
    if (a.startsWith('~')) return here + (a.length > 1 ? Number(a.slice(1)) : 0);
    return Number(a);
  });
  if (!out.every(Number.isFinite)) throw new Error('coordinates must be numbers (or ~ for where you are)');
  // the world's block maths wraps past ~30 million: stay inside it
  if (Math.abs(out[0]) > 30000000 || Math.abs(out[2]) > 30000000 || out[1] < -64 || out[1] > 1024) throw new Error('that\'s outside the world (x and z within 30,000,000)');
  return out;
}

const HOSTILE_NAMES = new Set(['zombie', 'husk', 'drowned', 'rimewalker', 'bogtoad', 'skeleton', 'spider', 'creeper', 'scorpion', 'zombiebrute', 'bonearcher', 'broodmother', 'skeletonknight', 'knightcaptain', 'ashdrake', 'cinderwisp', 'slagbrute', 'scorchdragon', 'shade']);

// what Tab can complete, per command argument
const COMMANDS = ['help', 'tp', 'time', 'give', 'setblock', 'fill', 'summon', 'gamemode', 'difficulty', 'seed', 'spawn', 'kill', 'heal', 'clear', 'rd', 'dimension', 'weather', 'xp'];
const ARGS = {
  time: [['set'], ['day', 'noon', 'sunset', 'night', 'midnight']],
  gamemode: [['survival', 'creative']],
  difficulty: [['peaceful', 'easy', 'normal', 'hard']],
  dimension: [['overworld', 'scorchlands']],
  weather: [['clear', 'rain']],
};

// name -> id lookup across blocks and items
const NAME_TO_ID = new Map();
for (const b of BLOCKS) if (b && b.id !== 0 && !isTechnicalBlock(b.id)) NAME_TO_ID.set(b.name, b.id);
for (const id of Object.values(I)) {
  const info = itemInfo(id);
  if (info) NAME_TO_ID.set(info.name, id);
}

// blocks by name, for /setblock and /fill (air, water and lava too: pools and moats)
const BLOCK_NAMES = new Map([['air', B.AIR], ['water', B.WATER], ['lava', B.LAVA]]);
for (const b of BLOCKS) if (b && b.id !== 0 && !isTechnicalBlock(b.id)) BLOCK_NAMES.set(b.name, b.id);
const FILL_LIMIT = 32768;

function blockNamed(name) {
  const id = BLOCK_NAMES.get(String(name ?? '').toLowerCase());
  if (id === undefined) throw new Error(`unknown block "${name ?? ''}"`);
  return id;
}

export class Chat {
  constructor(game) {
    this.game = game;
    this.logEl = document.getElementById('chat-log');
    this.rowEl = document.getElementById('chat-input-row');
    this.inputEl = document.getElementById('chat-input');
    this.open = false;
    this.history = [];      // previously sent lines, newest last
    this.historyPos = 0;
    this.logEl.innerHTML = '';

    // suggestions under the box, and a Send button for touch screens
    this.suggestEl = document.createElement('div');
    this.suggestEl.className = 'chat-suggest';
    this.rowEl.appendChild(this.suggestEl);
    const send = document.createElement('button');
    send.type = 'button';
    send.className = 'chat-send';
    send.textContent = 'Send';
    send.addEventListener('click', () => this.inputEl.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' })));
    this.rowEl.appendChild(send);
    this.sendEl = send;
    this.inputEl.addEventListener('input', () => this.suggest(), { signal: game.input.signal });

    this.inputEl.addEventListener('keydown', (e) => {
      e.stopPropagation();
      if (e.key === 'Tab') {
        e.preventDefault();
        this.complete();
        return;
      }
      if (e.key === 'Enter') {
        const text = this.inputEl.value.trim();
        this.hide();
        if (text) {
          if (this.history[this.history.length - 1] !== text) this.history.push(text);
          if (this.history.length > 50) this.history.shift();
          this.submit(text);
        }
      } else if (e.key === 'Escape') {
        this.hide();
      } else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
        e.preventDefault();
        if (!this.history.length) return;
        const dir = e.key === 'ArrowUp' ? -1 : 1;
        this.historyPos = Math.max(0, Math.min(this.history.length, this.historyPos + dir));
        this.inputEl.value = this.history[this.historyPos] ?? '';
      }
    }, { signal: game.input.signal });
  }

  dispose() {
    this.open = false;
    this.suggestEl.remove();
    this.sendEl.remove();
    this.rowEl.classList.add('hidden');
    this.logEl.classList.remove('open');
    this.logEl.innerHTML = '';
  }

  show(prefill = '') {
    this.open = true;
    this.historyPos = this.history.length;
    this.rowEl.classList.remove('hidden');
    this.logEl.classList.add('open');   // reveal faded messages while typing
    this.inputEl.value = prefill;
    this.suggest();
    this.game.setUiOpen(true);
    // focus now so fast typing isn't lost; the opening key's default is cancelled by the caller
    this.inputEl.focus();
  }

  hide() {
    this.open = false;
    this.rowEl.classList.add('hidden');
    this.logEl.classList.remove('open');
    this.inputEl.value = '';
    this.inputEl.blur();
    this.game.setUiOpen(false);
    this.game.input.requestLock();
  }

  message(text, color = '#fff', ms = 8000) {
    const el = document.createElement('div');
    el.className = 'msg';
    el.textContent = text;      // textContent: no HTML injection
    el.style.color = color;
    this.logEl.appendChild(el);
    while (this.logEl.children.length > 30) this.logEl.firstChild.remove();
    // fade out of the HUD but stay in the log, visible again while chat is open
    // (and once faded, gives up its row, so a short-lived line between
    // longer ones doesn't leave a gap)
    setTimeout(() => el.classList.add('faded'), ms);
    setTimeout(() => el.classList.add('gone'), ms + 1000);
  }

  submit(text) {
    if (!text.startsWith('/')) {
      this.message(`<you> ${text}`);
      return;
    }
    const [cmd, ...args] = text.slice(1).split(/\s+/);
    try {
      this.run(cmd.toLowerCase(), args);
    } catch (err) {
      this.message(`Error: ${err.message}`, '#ff8080');
    }
  }

  run(cmd, args) {
    const g = this.game;
    const p = g.player;
    switch (cmd) {
      case 'help':
        this.message('/tp <x> <y> <z> — teleport (~ for where you are, ~5 for five on)');
        this.message('/time set <day|noon|sunset|night|midnight|0..1>');
        this.message('/give <item> [count] — e.g. /give diamond_pickaxe');
        this.message('/setblock <x y z> <block> [meta]   /fill <x1 y1 z1> <x2 y2 z2> <block> [hollow|outline|keep|replace <block>]');
        this.message('/gamemode <survival|creative>');
        this.message('/summon <mob> [x y z] — e.g. /summon dolphin, /summon owl ~ ~4 ~');
        this.message('/seed  /spawn  /kill  /clear  /rd <2-16>  /heal');
        this.message('/dimension <overworld|scorchlands>');
        this.message('/weather <clear|rain> [seconds]');
        this.message('/difficulty <peaceful|easy|normal|hard>');
        this.message('/xp <points> or /xp <levels>L — e.g. /xp 30L');
        this.message('Tab completes commands, items and mobs', '#aaa');
        break;
      case 'tp': {
        if (args.length < 3) throw new Error('usage: /tp x y z');
        const [x, y, z] = parseCoords(args, p);
        p.mount?.dismount();
        p.x = x; p.y = y; p.z = z;
        p.vx = p.vy = p.vz = 0;
        p.fallStart = null;
        this.message(`Teleported to ${Math.round(x)} ${Math.round(y)} ${Math.round(z)}`, '#9fdcff');
        break;
      }
      case 'time': {
        if (args[0] !== 'set' || args.length < 2) throw new Error('usage: /time set <value>');
        const presets = { day: 0.06, noon: 0.25, sunset: 0.5, night: 0.6, midnight: 0.75 };
        const v = presets[args[1]] ?? Number(args[1]);
        if (!Number.isFinite(v)) throw new Error('unknown time value');
        g.time = ((v % 1) + 1) % 1;
        this.message(`Time set to ${g.clockTime()}${presets[args[1]] !== undefined ? ` (${args[1]})` : ''}`, '#9fdcff');
        break;
      }
      case 'give': {
        if (!args[0]) throw new Error('usage: /give <item> [count]');
        const id = NAME_TO_ID.get(args[0].toLowerCase());
        if (!id) throw new Error(`unknown item "${args[0]}"`);
        const count = Math.max(1, Math.min(64, parseInt(args[1] ?? '1', 10) || 1));
        const left = p.give(id, count);
        g.hud.renderHotbar();
        this.message(`Gave ${count - left}× ${itemInfo(id).display}`, '#9fdcff');
        break;
      }
      case 'setblock': {
        if (args.length < 4) throw new Error('usage: /setblock x y z <block> [meta]');
        const [x, y, z] = parseCoords(args, p).map(Math.floor), id = blockNamed(args[3]);
        const meta = Math.max(0, Math.min(255, parseInt(args[4] ?? '0', 10) || 0));
        if (y < 0 || y >= CHUNK_Y || !g.world.isLoaded(x, z)) throw new Error('that spot isn\'t loaded');
        g.world.setBlock(x, y, z, id, meta);
        this.message(`Set ${x} ${y} ${z} to ${BLOCKS[id]?.display ?? 'air'}`, '#9fdcff');
        break;
      }
      case 'fill': {
        if (args.length < 7) throw new Error('usage: /fill x1 y1 z1 x2 y2 z2 <block> [hollow|outline|keep|replace <block>]');
        const a = parseCoords(args, p).map(Math.floor), b = parseCoords(args.slice(3), p).map(Math.floor);
        const id = blockNamed(args[6]), mode = (args[7] ?? '').toLowerCase();
        if (mode && !['hollow', 'outline', 'keep', 'replace'].includes(mode)) throw new Error(`unknown fill mode "${args[7]}"`);
        if (mode === 'replace' && !args[8]) throw new Error('usage: /fill ... <block> replace <block to replace>');
        const only = mode === 'replace' ? blockNamed(args[8]) : null;
        const lo = [0, 1, 2].map((i) => Math.min(a[i], b[i])), hi = [0, 1, 2].map((i) => Math.max(a[i], b[i]));
        lo[1] = Math.max(0, lo[1]); hi[1] = Math.min(CHUNK_Y - 1, hi[1]);
        const vol = (hi[0] - lo[0] + 1) * (hi[1] - lo[1] + 1) * (hi[2] - lo[2] + 1);
        if (vol > FILL_LIMIT) throw new Error(`that's ${vol.toLocaleString()} blocks: ${FILL_LIMIT.toLocaleString()} at most`);
        const w = g.world;
        for (let x = lo[0]; x <= hi[0]; x += 16) for (let z = lo[2]; z <= hi[2]; z += 16) if (!w.isLoaded(x, z) || !w.isLoaded(Math.min(x + 15, hi[0]), Math.min(z + 15, hi[2]))) throw new Error('part of that isn\'t loaded');
        let n = 0;
        for (let x = lo[0]; x <= hi[0]; x++) for (let y = lo[1]; y <= hi[1]; y++) for (let z = lo[2]; z <= hi[2]; z++) {
          const edge = x === lo[0] || x === hi[0] || y === lo[1] || y === hi[1] || z === lo[2] || z === hi[2];
          let want = id;
          if (!edge && mode === 'hollow') want = B.AIR;
          else if (!edge && mode === 'outline') continue;
          const was = w.getBlockW(x, y, z);
          if (mode === 'keep' && was !== B.AIR) continue;
          if (only !== null && was !== only) continue;
          if (was === want && w.getMetaW(x, y, z) === 0) continue;
          w.setBlock(x, y, z, want);
          n++;
        }
        this.message(`Filled ${n.toLocaleString()} block${n === 1 ? '' : 's'}`, '#9fdcff');
        break;
      }
      case 'gamemode': {
        const m = args[0]?.[0];
        if (m === 'c' || args[0] === '1') p.mode = GAMEMODE_CREATIVE;
        else if (m === 's' || args[0] === '0') { p.mode = GAMEMODE_SURVIVAL; p.flying = false; }
        else throw new Error('usage: /gamemode <survival|creative>');
        g.hud.renderStats();
        this.message(`Game mode: ${p.mode === GAMEMODE_CREATIVE ? 'creative' : 'survival'}`, '#9fdcff');
        break;
      }
      case 'xp': {
        const m = /^(\d+)(l?)$/i.exec(args[0] ?? '');
        if (!m) throw new Error(`you're level ${levelOf(p.xp).level} (${p.xp} points) \u2014 usage: /xp <points> or /xp <levels>L`);
        const n = Math.min(100000, parseInt(m[1], 10));
        const pts = m[2] ? pointsForLevel(levelOf(p.xp).level + n) - pointsForLevel(levelOf(p.xp).level) : n;
        p.addXp(pts);
        this.message(`Level ${levelOf(p.xp).level} (${p.xp} points)`, '#b8ff6a');
        break;
      }
      case 'difficulty': {
        const names = ['peaceful', 'easy', 'normal', 'hard'];
        const n = names.findIndex((d) => d.startsWith((args[0] ?? '').toLowerCase()) && args[0]);
        if (n < 0) throw new Error(`difficulty is ${names[g.difficulty]} — usage: /difficulty <peaceful|easy|normal|hard>`);
        g.setDifficulty(n);
        this.message(`Difficulty: ${names[n]}`, '#9fdcff');
        break;
      }
      case 'seed':
        this.message(`Seed: ${g.worldMeta.seed}`, '#9fdcff');
        break;
      case 'spawn':
        p.mount?.dismount();   // (or the saddle pulls you straight back)
        p.x = p.spawnPoint.x; p.y = p.spawnPoint.y; p.z = p.spawnPoint.z;
        p.vx = p.vy = p.vz = 0;
        p.fallStart = null;
        this.message('Returned to spawn', '#9fdcff');
        break;
      case 'kill':
        if (p.mode === GAMEMODE_CREATIVE) throw new Error('nothing can hurt you in creative \u2014 /gamemode survival first');
        p.hurtCooldown = 0;
        p.damage(1000, 'command');
        break;
      case 'heal':
        p.health = p.maxHealth;
        p.hunger = 20;
        p.air = 20;
        g.hud.renderStats();
        this.message('Healed', '#9fdcff');
        break;
      case 'clear':
        p.inventory.fill(null);
        p.events.dispatchEvent(new CustomEvent('inventory'));
        this.message('Inventory cleared', '#9fdcff');
        break;
      case 'rd': {
        const n = parseInt(args[0], 10);
        if (!n || n < 2 || n > 16) throw new Error('usage: /rd <2-16>');
        g.world.renderDistance = n;
        g.world.centerCx = Infinity; // force re-stream
        // and keep it: the settings slider shows it, and it outlasts the next settings change
        if (g.settings) { g.settings.renderDistance = n; saveSettings(g.settings); }
        this.message(`Render distance: ${n}`, '#9fdcff');
        break;
      }
      // jump between the overworld and the Scorchlands (a cheat, like /tp:
      // the portal is the honest way), landing at the matching spot
      case 'weather': {
        const kind = (args[0] ?? '').toLowerCase();
        if (kind !== 'clear' && kind !== 'rain') throw new Error('usage: /weather <clear|rain> [seconds]');
        if (g.dimension === 'scorch') throw new Error('no weather in the Scorchlands');
        const secs = args[1] !== undefined ? Number(args[1]) : undefined;
        if (secs !== undefined && !(secs > 0)) throw new Error('seconds must be a positive number');
        g.setWeather(kind, secs);
        this.message(kind === 'rain' ? 'It starts to rain' : 'The sky clears');
        break;
      }
      case 'dimension': {
        const to = { overworld: 'overworld', scorch: 'scorch', scorchlands: 'scorch' }[(args[0] ?? '').toLowerCase()];
        if (!to) throw new Error('usage: /dimension <overworld|scorchlands>');
        if (to === g.dimension) throw new Error(`you're already there`);
        this.message(`Travelling to ${to === 'scorch' ? 'the Scorchlands' : 'the Overworld'}\u2026`, '#9fdcff');
        g.travel(to, arrivalPoint(g.dimension, to, p.x, p.z));
        break;
      }
      case 'summon': {
        const key = (args[0] ?? '').toLowerCase();
        const Cls = SUMMONABLE[key];
        if (!Cls) throw new Error(`usage: /summon <${Object.keys(SUMMONABLE).slice(0, 6).join('|')}|…>`);
        if (g.difficulty === 0 && HOSTILE_NAMES.has(key)) {
          throw new Error('monsters can\'t be summoned in Peaceful');
        }
        // where it's told to go, or three blocks in front of you
        let at;
        if (args.length >= 4) at = parseCoords(args.slice(1), p);
        else if (args.length > 1) throw new Error('usage: /summon <mob> [x y z]');
        else { const dir = p.lookDir(); at = [p.x + dir.x * 3, p.y + 0.2, p.z + dir.z * 3]; }
        if (!g.world.isLoaded(Math.floor(at[0]), Math.floor(at[2]))) throw new Error('that spot isn\'t loaded');
        const mob = g.mobSpawner.spawnMob(Cls, at[0], at[1], at[2]);
        mob.setDifficulty?.(g.difficulty);   // bosses scale with the world
        this.message(`Summoned ${SUMMON_NAME[key]}`, '#9fdcff');
        break;
      }
      default:
        throw new Error(`unknown command /${cmd} — try /help`);
    }
  }

  // candidates for the word being typed: [prefix before it, the word, options]
  candidates() {
    const text = this.inputEl.value;
    if (!text.startsWith('/')) return null;
    const parts = text.slice(1).split(' ');
    const cmd = parts[0].toLowerCase();
    const word = parts[parts.length - 1].toLowerCase();
    const before = text.slice(0, text.length - parts[parts.length - 1].length);
    let options;
    if (parts.length === 1) options = COMMANDS;
    else if (cmd === 'give' && parts.length === 2) options = [...NAME_TO_ID.keys()];
    else if ((cmd === 'setblock' && parts.length === 5) || (cmd === 'fill' && (parts.length === 8 || (parts.length === 10 && parts[8] === 'replace')))) options = [...BLOCK_NAMES.keys()];
    else if (cmd === 'fill' && parts.length === 9) options = ['hollow', 'outline', 'keep', 'replace'];
    else if (cmd === 'summon' && parts.length === 2) options = Object.keys(SUMMONABLE);
    else options = ARGS[cmd]?.[parts.length - 2] ?? [];
    return { before, word, matches: options.filter((o) => o.startsWith(word)).sort() };
  }

  suggest() {
    const c = this.candidates();
    const show = c && c.matches.length && !(c.matches.length === 1 && c.matches[0] === c.word);
    this.suggestEl.textContent = show ? c.matches.slice(0, 8).join('   ') + (c.matches.length > 8 ? '   …' : '') : '';
  }

  // Tab: finish the word, or as much as all the matches share; pressing Tab
  // again cycles through the matches one by one
  complete() {
    if (this.cycle && this.inputEl.value === this.cycle.shown) {
      const { before, matches } = this.cycle;
      this.cycle.i = (this.cycle.i + 1) % matches.length;
      this.inputEl.value = this.cycle.shown = before + matches[this.cycle.i];
      return;
    }
    this.cycle = null;
    const c = this.candidates();
    if (!c || !c.matches.length) return;
    if (c.matches.length === 1) {
      this.inputEl.value = c.before + c.matches[0] + ' ';
    } else {
      let common = c.matches[0];
      for (const m of c.matches) while (!m.startsWith(common)) common = common.slice(0, -1);
      if (common.length > c.word.length) this.inputEl.value = c.before + common;
      else this.inputEl.value = (this.cycle = { before: c.before, matches: c.matches, i: 0, shown: c.before + c.matches[0] }).shown;
    }
    this.suggest();
  }
}
