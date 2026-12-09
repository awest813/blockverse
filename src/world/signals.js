// Signals: a simple kind of wiring.
//
// Sources: a lever (on or off), a button (on for a second) and a pressure
// plate (on while a player or animal stands on it). Signal wire, laid on the
// ground, carries a signal from a source beside it up to 15 blocks, along
// the ground and a block up or down a step. Anything beside a live source or
// a live wire is powered:
//   - a signal lamp lights
//   - a door or fence gate opens when the power comes on, and shuts when it
//     goes (it can still be opened and shut by hand in between)
//   - a farm machine (harvester, collector, shearer, milker) stops
//     while powered: a lever is its off switch
// There's no power through solid blocks: wire runs to the thing it works.
//
// Power is worked out again only round a change: a switch thrown, a plate
// stepped on, wire or a lamp laid or broken (BlockUpdates passes changes on).

import { B } from '../blocks/blocks.js';

const MAX = 15;          // how far a signal runs along wire
const NET_LIMIT = 2048;  // wire looked at per change
const BUTTON_TIME = 1;   // seconds a button stays pressed
const N6 = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
const H4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];

export const SWITCHES = new Set([B.LEVER, B.BUTTON, B.PRESSURE_PLATE]);
export const WIRES = new Set([B.SIGNAL_WIRE, B.SIGNAL_WIRE_ON]);
const LAMPS = new Set([B.SIGNAL_LAMP, B.SIGNAL_LAMP_ON]);
const MACHINES = new Set([B.HARVESTER, B.COLLECTOR, B.SHEARER, B.MILKER]);
// changes between two of the same family (wire lighting up, a door swinging)
// are the signals' own doing, and set nothing off
const family = (id) => (WIRES.has(id) ? 'wire' : LAMPS.has(id) ? 'lamp' : id === B.OAK_DOOR || id === B.OAK_DOOR_TOP ? 'door' : id);
const RELEVANT = new Set([...SWITCHES, ...WIRES, ...LAMPS, B.OAK_DOOR, B.OAK_DOOR_TOP, B.OAK_FENCE_GATE, ...MACHINES]);

const key = (x, y, z) => `${x},${y},${z}`;

export class Signals {
  constructor(game) {
    this.game = game;
    this.pending = new Map();   // cells to work out again round
    this.buttons = [];          // [x, y, z, seconds left]
    this.plates = new Map();    // pressed plates: key -> [x, y, z]
    this.opened = new Map();    // doors and gates: the power each last saw (so a hand can still work them)
    this.plateT = 0;
  }

  get world() { return this.game.world; }

  // a block changed (from BlockUpdates)
  changed(x, y, z, old, now) {
    if (!RELEVANT.has(old) && !RELEVANT.has(now)) return;
    if (family(old) === family(now) && !SWITCHES.has(now)) return;
    this.touch(x, y, z);
  }

  touch(x, y, z) { this.pending.set(key(x, y, z), [x, y, z]); }

  // is this switch giving a signal?
  live(x, y, z) {
    const id = this.world.getBlockW(x, y, z);
    return SWITCHES.has(id) && (this.world.getMetaW(x, y, z) & 8) !== 0;
  }

  // is the cell powered: a live switch or live wire beside it (or it's one itself)
  poweredAt(x, y, z) {
    const w = this.world;
    for (const [dx, dy, dz] of N6) {
      const id = w.getBlockW(x + dx, y + dy, z + dz);
      if (id === B.SIGNAL_WIRE_ON || (SWITCHES.has(id) && (w.getMetaW(x + dx, y + dy, z + dz) & 8))) return true;
    }
    return false;
  }

  // throw a lever, press a button
  use(x, y, z) {
    const w = this.world, id = w.getBlockW(x, y, z), meta = w.getMetaW(x, y, z);
    if (id === B.LEVER) {
      w.setBlock(x, y, z, id, meta ^ 8);
      this.game.sfx?.play('click', { pos: { x: x + 0.5, y: y + 0.5, z: z + 0.5 } });
    } else if (id === B.BUTTON) {
      if (!(meta & 8)) {
        w.setBlock(x, y, z, id, meta | 8);
        this.game.sfx?.play('click', { pos: { x: x + 0.5, y: y + 0.5, z: z + 0.5 } });
      }
      this.buttons = this.buttons.filter((b) => b[0] !== x || b[1] !== y || b[2] !== z);
      this.buttons.push([x, y, z, BUTTON_TIME]);
    } else return false;
    this.touch(x, y, z);
    return true;
  }

  update(dt) {
    const w = this.world;
    // buttons popping back out
    if (this.buttons.length) {
      this.buttons = this.buttons.filter((b) => {
        b[3] -= dt;
        if (b[3] > 0) return true;
        const [x, y, z] = b;
        if (w.getBlockW(x, y, z) === B.BUTTON) { w.setBlock(x, y, z, B.BUTTON, w.getMetaW(x, y, z) & ~8); this.touch(x, y, z); }
        return false;
      });
    }
    // pressure plates: who's standing on one
    this.plateT -= dt;
    if (this.plateT <= 0) {
      this.plateT = 0.1;
      this.scanPlates();
    }
    if (this.pending.size) {
      const cells = [...this.pending.values()];
      this.pending.clear();
      for (const [x, y, z] of cells) this.recompute(x, y, z);
    }
  }

  scanPlates() {
    const w = this.world, g = this.game, now = new Map();
    const feet = [g.player, ...g.entities.mobs];
    for (const e of feet) {
      if (!e || e.dead || e.flier || e.kind === 'falling' || (e === g.player && (g.player.flying || g.player.dead))) continue;
      const x = Math.floor(e.x), y = Math.floor(e.y + 0.01), z = Math.floor(e.z);
      if (w.getBlockW(x, y, z) === B.PRESSURE_PLATE) now.set(key(x, y, z), [x, y, z]);
    }
    for (const [k, [x, y, z]] of now) {
      if (this.plates.has(k)) continue;
      const meta = w.getMetaW(x, y, z);
      if (!(meta & 8)) { w.setBlock(x, y, z, B.PRESSURE_PLATE, meta | 8); this.touch(x, y, z); g.sfx?.play('click', { pos: { x: x + 0.5, y, z: z + 0.5 } }); }
    }
    for (const [k, [x, y, z]] of this.plates) {
      if (now.has(k)) continue;
      if (w.getBlockW(x, y, z) === B.PRESSURE_PLATE && (w.getMetaW(x, y, z) & 8)) {
        w.setBlock(x, y, z, B.PRESSURE_PLATE, w.getMetaW(x, y, z) & ~8);
        this.touch(x, y, z);
      }
    }
    this.plates = now;
  }

  // wire cells joined to (x, y, z): along the ground, and a step up or down
  wireNeighbours(x, y, z, out) {
    const w = this.world;
    for (const [dx, dz] of H4) {
      for (let dy = -1; dy <= 1; dy++) if (WIRES.has(w.getBlockW(x + dx, y + dy, z + dz))) out.push([x + dx, y + dy, z + dz]);
    }
  }

  // work the signals out again round a change at (x, y, z)
  recompute(x, y, z) {
    const w = this.world;
    // the wire networks touching the change
    const net = new Map();
    const stack = [];
    const seed = (sx, sy, sz) => { if (WIRES.has(w.getBlockW(sx, sy, sz))) stack.push([sx, sy, sz]); };
    seed(x, y, z);
    for (const [dx, dy, dz] of N6) seed(x + dx, y + dy, z + dz);
    this.wireNeighbours(x, y, z, stack);
    while (stack.length && net.size < NET_LIMIT) {
      const c = stack.pop(), k = key(...c);
      if (net.has(k)) continue;
      net.set(k, { c, power: 0 });
      const more = [];
      this.wireNeighbours(c[0], c[1], c[2], more);
      for (const m of more) if (!net.has(key(...m))) stack.push(m);
    }
    // power: full beside a live switch, one less for each wire along
    let frontier = [];
    for (const n of net.values()) {
      const [cx, cy, cz] = n.c;
      if (N6.some(([dx, dy, dz]) => this.live(cx + dx, cy + dy, cz + dz))) { n.power = MAX; frontier.push(n); }
    }
    for (let p = MAX - 1; p > 0 && frontier.length; p--) {
      const next = [];
      for (const n of frontier) {
        const more = [];
        this.wireNeighbours(n.c[0], n.c[1], n.c[2], more);
        for (const m of more) {
          const o = net.get(key(...m));
          if (o && o.power < p) { o.power = p; next.push(o); }
        }
      }
      frontier = next;
    }
    // light the wire that carries a signal, darken the rest
    for (const n of net.values()) {
      const [cx, cy, cz] = n.c, want = n.power > 0 ? B.SIGNAL_WIRE_ON : B.SIGNAL_WIRE;
      if (w.getBlockW(cx, cy, cz) !== want) w.setBlock(cx, cy, cz, want);
    }
    // then everything beside the wire, the change, and the change itself
    const near = new Map([[key(x, y, z), [x, y, z]]]);
    const around = (cx, cy, cz) => { for (const [dx, dy, dz] of N6) near.set(key(cx + dx, cy + dy, cz + dz), [cx + dx, cy + dy, cz + dz]); };
    around(x, y, z);
    for (const n of net.values()) around(...n.c);
    for (const [cx, cy, cz] of near.values()) this.react(cx, cy, cz);
  }

  // a lamp, door or gate answers to the power where it is
  react(x, y, z) {
    const w = this.world, id = w.getBlockW(x, y, z);
    if (LAMPS.has(id)) {
      const want = this.poweredAt(x, y, z) ? B.SIGNAL_LAMP_ON : B.SIGNAL_LAMP;
      if (id !== want) w.setBlock(x, y, z, want);
      return;
    }
    if (id === B.OAK_DOOR || id === B.OAK_DOOR_TOP) {
      const lower = id === B.OAK_DOOR ? y : y - 1;
      if (w.getBlockW(x, lower, z) !== B.OAK_DOOR) return;
      const on = this.poweredAt(x, lower, z) || this.poweredAt(x, lower + 1, z);
      if (!this.edge(x, lower, z, on)) return;
      const meta = (w.getMetaW(x, lower, z) & ~4) | (on ? 4 : 0);
      if (meta === w.getMetaW(x, lower, z)) return;
      w.setBlock(x, lower, z, B.OAK_DOOR, meta);
      if (w.getBlockW(x, lower + 1, z) === B.OAK_DOOR_TOP) w.setBlock(x, lower + 1, z, B.OAK_DOOR_TOP, meta);
      this.game.sfx?.play('door', { open: on, pos: { x: x + 0.5, y: lower + 1, z: z + 0.5 } });
      return;
    }
    if (id === B.OAK_FENCE_GATE) {
      const on = this.poweredAt(x, y, z);
      if (!this.edge(x, y, z, on)) return;
      const meta = (w.getMetaW(x, y, z) & ~4) | (on ? 4 : 0);
      if (meta === w.getMetaW(x, y, z)) return;
      w.setBlock(x, y, z, B.OAK_FENCE_GATE, meta);
      this.game.sfx?.play('door', { open: on, pos: { x: x + 0.5, y: y + 0.5, z: z + 0.5 } });
    }
  }

  // did the power here just come on or go off? (the first look only notes it:
  // a door you left open stays open until a signal comes and goes)
  edge(x, y, z, on) {
    const k = key(x, y, z), was = this.opened.get(k);
    this.opened.set(k, on);
    if (this.opened.size > 4096) this.opened.delete(this.opened.keys().next().value);
    return was === undefined ? on : was !== on;
  }
}
