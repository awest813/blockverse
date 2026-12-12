// Flowing water and lava.
//
// A fluid cell's meta is its level: 0 a source (the sea, a lake, a bucket's
// worth), 1-7 flowing (the further from its source the higher, and the
// shallower it's drawn), 8 falling (fed from straight above: a waterfall,
// drawn full). Water runs 7 cells across flat ground from where it lands;
// lava 3 (it steps two levels a cell), slower, and twice as far and faster in
// the Scorchlands. Fluid falls before it spreads, so it pours off ledges
// and down holes. Take the source away and what ran from it dries up, a
// cell at a time. Water between two sources (on something solid, or over
// more source) becomes a source itself: a 2x2 pool never runs dry.
//
// Nothing flows by itself: a cell is looked at only when something changes
// beside it (World.setBlock -> world.blockChanges -> poke), so the sea and a
// generated lake stay as they are until someone digs into them.
//
// Running water washes plants, torches and the like away (dropping them);
// lava burns them. Water meeting lava sets it: a lava source to obsidian,
// running lava to cobblestone. Lava sets what burns beside it alight.

import { B, BLOCKS, blockInfo, R_CROSS, R_TORCH } from '../blocks/blocks.js';
import { flammability, lightFire } from './fire.js';

export const SOURCE = 0, FALLING = 8;
const WATER_DELAY = 0.25, LAVA_DELAY = 1.5;
const SIDES = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const N6 = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
const PER_FRAME = 300;
const MAX_SAVED = 4000;   // settling cells kept in a save at most   // cells looked at a frame at most (the rest wait)

// the fluid a block counts as (kelp and seagrass stand in water), or 0
export function fluidOf(id) {
  if (id === B.WATER || id === B.LAVA) return id;
  return BLOCKS[id]?.waterlogged ? B.WATER : 0;
}

// a fluid cell's level (a waterlogged plant is a source)
export function fluidLevel(world, x, y, z, id) {
  return id === B.WATER || id === B.LAVA ? world.getMetaW(x, y, z) : SOURCE;
}

// how high a fluid surface sits in its cell, from its level
export function fluidHeight(level) {
  if (level === SOURCE || level >= FALLING) return 0.875;
  return Math.max(0.1, 0.875 * (8 - level) / 8);
}

// Which way running fluid at a spot pushes (unit [x, z], or [0, 0]):
// downhill, toward its higher-numbered neighbours and over edges.
export function flowAt(world, x, y, z) {
  const fx = Math.floor(x), fy = Math.floor(y), fz = Math.floor(z);
  const id = world.getBlockW(fx, fy, fz), fluid = fluidOf(id);
  if (!fluid) return [0, 0];
  const eff = (lv) => (lv >= FALLING ? 0 : lv);
  const mine = eff(fluidLevel(world, fx, fy, fz, id));
  let vx = 0, vz = 0;
  for (const [dx, dz] of SIDES) {
    const nid = world.getBlockW(fx + dx, fy, fz + dz);
    let d = 0;
    if (fluidOf(nid) === fluid) d = eff(fluidLevel(world, fx + dx, fy, fz + dz, nid)) - mine;
    else if ((nid === B.AIR || washable(nid)) && !BLOCKS[world.getBlockW(fx + dx, fy - 1, fz + dz)]?.solid) d = 4;   // over the edge
    vx += dx * d; vz += dz * d;
  }
  const n = Math.hypot(vx, vz);
  return n ? [vx / n, vz / n] : [0, 0];
}

// things running water carries off (and lava burns): plants, torches, fire
export function washable(id) {
  const b = BLOCKS[id];
  if (!b || b.waterlogged || b.fluid || id === B.LILY_PAD) return false;
  if (b.replaceable) return true;
  return (b.render === R_CROSS && b.hardness <= 0.1) || b.render === R_TORCH;
}

// Water and lava meeting: the lava sets, a source to obsidian and running
// lava to cobblestone. Call after either arrives somewhere. True if it fizzed.
export function fluidContact(world, x, y, z, onFizz) {
  const id = world.getBlockW(x, y, z);
  if (id !== B.WATER && id !== B.LAVA && !BLOCKS[id]?.waterlogged) return false;
  const set = (lx, ly, lz) => world.setBlock(lx, ly, lz, world.getMetaW(lx, ly, lz) === SOURCE ? B.OBSIDIAN : B.COBBLESTONE);
  let fizz = false;
  for (const [dx, dy, dz] of N6) {
    const n = world.getBlockW(x + dx, y + dy, z + dz);
    if (id !== B.LAVA && n === B.LAVA) { set(x + dx, y + dy, z + dz); fizz = true; }
    if (id === B.LAVA && fluidOf(n) === B.WATER) { set(x, y, z); fizz = true; break; }
  }
  if (fizz) onFizz?.(x, y, z);
  return fizz;
}

export class Fluids {
  constructor(game) {
    this.game = game;
    this.t = 0;
    this.queue = [];          // [due, x, y, z] in order of due time (two delays: kept as two queues)
    this.lavaQueue = [];
    this.queued = new Set();
    // cells still settling when the world was saved (or whose chunk went out
    // of reach mid-flow): looked at again once their chunk is loaded
    const saved = game.worldMeta?.fluidsByDim?.[game.dimension];
    this.restore = Array.isArray(saved) ? saved.filter((c) => Array.isArray(c) && c.length === 3 && c.every(Number.isInteger)).slice(0, MAX_SAVED) : [];
    this.restoreFor = 120;   // seconds to wait for their chunks before letting them go
  }

  // what's still settling, for the save
  pending() {
    const cells = [...this.restore];
    for (const q of [this.queue, this.lavaQueue]) for (const [, x, y, z] of q) cells.push([x, y, z]);
    return cells.slice(0, MAX_SAVED);
  }

  get world() { return this.game.world; }

  // (a hiss and a puff of steam where they met; arrow so it can be handed on)
  fizz = (x, y, z) => {
    this.game.sfx?.play('sizzle', { pos: { x: x + 0.5, y: y + 0.5, z: z + 0.5 } });
    this.game.sparks?.(x + 0.5, y + 1, z + 0.5, 0xe8e8ec, 12);
  };

  reach(fluid) {
    const hot = this.world.dimension === 'scorch';
    return fluid === B.WATER ? { step: 1, delay: WATER_DELAY } : { step: hot ? 1 : 2, delay: hot ? LAVA_DELAY / 3 : LAVA_DELAY };
  }

  // a cell changed: it and the fluid about it have another look
  changed(x, y, z, old, now) {
    const w = this.world;
    if (fluidOf(old) || fluidOf(now)) this.poke(x, y, z);
    for (const [dx, dy, dz] of N6) if (fluidOf(w.getBlockW(x + dx, y + dy, z + dz))) this.poke(x + dx, y + dy, z + dz);
  }

  poke(x, y, z) {
    const f = fluidOf(this.world.getBlockW(x, y, z));
    if (!f) return;
    const k = `${x},${y},${z}`;
    if (this.queued.has(k)) return;
    this.queued.add(k);
    (f === B.LAVA ? this.lavaQueue : this.queue).push([this.t + this.reach(f).delay, x, y, z]);
  }

  update(dt) {
    this.t += dt;
    if (this.restore.length && (this.restoreFor -= dt) > 0 && (this.t % 1) < dt) {
      this.restore = this.restore.filter(([x, y, z]) => {
        if (!this.world.isLoaded(x, z)) return true;
        this.poke(x, y, z);
        return false;
      });
    } else if (this.restoreFor <= 0) this.restore = [];
    let n = 0;
    for (const q of [this.queue, this.lavaQueue]) {
      let i = 0;
      while (i < q.length && q[i][0] <= this.t && n < PER_FRAME) {
        const [, x, y, z] = q[i++];
        this.queued.delete(`${x},${y},${z}`);
        n++;
        this.tick(x, y, z);
      }
      if (i) q.splice(0, i);
    }
  }

  // an empty spot above or beside lava, next to something that burns, catches
  kindle(x, y, z) {
    const w = this.world;
    for (const [dx, dy, dz] of N6) {
      if (dy < 0) continue;
      const ax = x + dx, ay = y + dy, az = z + dz;
      if (w.getBlockW(ax, ay, az) !== B.AIR) continue;
      if (N6.some(([ex, ey, ez]) => flammability(w.getBlockW(ax + ex, ay + ey, az + ez)) > 0)) { lightFire(w, ax, ay, az); return; }
    }
  }

  // what's in the way flows aside: water drops what it washes off, lava burns it
  flowInto(x, y, z, fluid, level) {
    const w = this.world, here = w.getBlockW(x, y, z);
    if (here !== B.AIR && fluid === B.WATER && here !== B.FIRE) this.game.interaction?.spawnBlockDrops(x, y, z, blockInfo(here), true);
    w.setBlock(x, y, z, fluid, level);
    fluidContact(w, x, y, z, this.fizz);
  }

  tick(x, y, z) {
    const w = this.world;
    // (a chunk unloaded mid-flow: pick it up again when it's back)
    if (!w.isLoaded(x, z)) {
      if (this.restore.length < MAX_SAVED) { this.restore.push([x, y, z]); this.restoreFor = Math.max(this.restoreFor, 120); }
      return;
    }
    const id = w.getBlockW(x, y, z), fluid = fluidOf(id);
    if (!fluid) return;
    // meeting the other fluid sets one of them (and that's all this cell does)
    fluidContact(w, x, y, z, this.fizz);
    if (w.getBlockW(x, y, z) !== id) return;
    const { step } = this.reach(fluid);
    const same = (nid) => fluidOf(nid) === fluid;
    // lava sets light to what burns beside it (with fire spread on)
    if (fluid === B.LAVA && this.game.settings?.fireSpread !== false && Math.random() < 0.3) this.kindle(x, y, z);
    const level = fluidLevel(w, x, y, z, id);

    // running fluid: is it still fed, and from how near?
    if (level !== SOURCE) {
      let want;
      if (same(w.getBlockW(x, y + 1, z))) want = FALLING;
      else {
        let best = 99, sources = 0;
        for (const [dx, dz] of SIDES) {
          const nid = w.getBlockW(x + dx, y, z + dz);
          if (!same(nid)) continue;
          const lv = fluidLevel(w, x + dx, y, z + dz, nid);
          if (lv === SOURCE) sources++;
          // (water falling into a cell spreads from it as from a source)
          best = Math.min(best, lv >= FALLING ? 0 : lv);
        }
        want = best + step;
        if (want > 7) { w.setBlock(x, y, z, B.AIR); return; }   // cut off: dries up
        if (fluid === B.WATER && sources >= 2) {
          const below = w.getBlockW(x, y - 1, z);
          if (BLOCKS[below]?.solid || (same(below) && fluidLevel(w, x, y - 1, z, below) === SOURCE)) want = SOURCE;
        }
      }
      if (want !== level) { w.setBlock(x, y, z, fluid, want); return; }   // (the change pokes it again to spread)
    }

    // down first
    const below = w.getBlockW(x, y - 1, z);
    if (below === B.AIR || washable(below)) { this.flowInto(x, y - 1, z, fluid, FALLING); return; }
    // pouring into more of itself: it spreads from down there, not here
    // (a lake's surface is the exception: it lies on its own sources)
    if (same(below) && fluidLevel(w, x, y - 1, z, below) !== SOURCE) return;
    if (fluidOf(below) && !same(below)) { fluidContact(w, x, y - 1, z, this.fizz); return; }

    // then out to the sides
    const next = (level >= FALLING ? 0 : level) + step;
    if (next > 7) return;
    for (const [dx, dz] of SIDES) {
      const nx = x + dx, nz = z + dz, nid = w.getBlockW(nx, y, nz);
      if (nid === B.AIR || washable(nid)) this.flowInto(nx, y, nz, fluid, next);
      else if (fluidOf(nid) && !same(nid)) fluidContact(w, nx, y, nz, this.fizz);
      // (running fluid beside works its own level out from what's about
      // it: pushing levels into it would keep stale ones alive)
    }
  }
}
