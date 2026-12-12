// Signals: a simple kind of wiring.
//
// Sources: a lever (on or off), a button (on for a second), a pressure
// plate (on while a player or animal stands on it) and a daylight sensor
// (on while daylight falls on it; turned round, while it doesn't). Signal wire, laid on the
// ground, carries a signal from a source beside it up to 15 blocks, along
// the ground and a block up or down a step. Anything beside a live source or
// a live wire is powered:
//   - a signal lamp lights
//   - a door, fence gate or trapdoor opens when the power comes on, and shuts when it
//     goes (it can still be opened and shut by hand in between)
//   - a farm machine (harvester, collector, shearer, milker) stops
//     while powered: a lever is its off switch
// Gates take a signal at the back and give one at the front, one way only:
//   - a relay passes it on after a delay (0.1 to 0.4 s: use it to change),
//     fresh at full strength: so wire can run on past 15 blocks
//   - an inverter gives a signal while it has none (one fed its own output,
//     through wire, ticks on and off: a clock)
//   - a gauge reads the chest, furnace, trough or composter at its back and
//     gives a signal as strong as that's full: 1 for an item, 15 when full,
//     so wire from it runs that far
// A pusher with a signal shoves the blocks in front of it along one (up to
// 12 in a row; not bedrock, chests and the like, doors or beds) and leaves
// its plate out until the signal goes. Anything fragile in the way (a
// torch, a flower, wire) breaks off; creatures in the way are shoved too.
// A gripping pusher's plate holds on: when the signal goes it pulls the
// block in front of the plate back in with it.
// Power goes through a solid block (stone, planks, dirt: a plain full block,
// not glass, a lamp or a machine), one block deep:
//   - a lever or button set on it, a plate or sensor on top of it or a gate
//     facing into it charges it strongly: wire beside it carries a full signal on
//   - live wire on top of it, or running up to it and ending there, charges
//     it weakly: it works what's beside it, but wire beside it doesn't take
//     the signal up again
// Anything beside a charged block (a lamp, door, pusher, the back of a gate)
// is powered as if the wire ran right to it.
//
// Power is worked out again only round a change: a switch thrown, a plate
// stepped on, wire or a lamp laid or broken (BlockUpdates passes changes on).

import { B, blockInfo, R_SOLID, DOOR_TOP, DOOR_BOTTOM, DOOR_IDS, isDoor } from '../blocks/blocks.js';
import { itemInfo } from '../items/items.js';
import { CHUNK_Y } from '../core/constants.js';
import { nudgeFree, collides } from '../core/physics.js';
import { SCORCH } from './dimensions.js';

const MAX = 15;          // how far a signal runs along wire
const NET_LIMIT = 2048;  // wire looked at per change
const BUTTON_TIME = 1;   // seconds a button stays pressed
const N6 = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
const H4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];

export const SWITCHES = new Set([B.LEVER, B.BUTTON, B.PRESSURE_PLATE, B.SUN_SENSOR]);
export const WIRES = new Set([B.SIGNAL_WIRE, B.SIGNAL_WIRE_ON]);
const LAMPS = new Set([B.SIGNAL_LAMP, B.SIGNAL_LAMP_ON]);
export const GATES = new Set([B.SIGNAL_RELAY, B.SIGNAL_INVERTER]);
const EDGE = [[0, -1], [1, 0], [0, 1], [-1, 0]];   // a gate's front, by meta & 3
const GATE_ON = 16;
// a pusher's facing (meta & 7): the four edges, then up and down
const DIR6 = [[0, 0, -1], [1, 0, 0], [0, 0, 1], [-1, 0, 0], [0, 1, 0], [0, -1, 0]];
const PUSH_LIMIT = 12;
const PUSHER_OUT = 8;
const UNPUSHABLE = new Set([...DOOR_IDS, B.PAINTING, B.BED, B.PUSHER_HEAD, B.EMBER_PORTAL]);
const MACHINES = new Set([B.HARVESTER, B.COLLECTOR, B.SHEARER, B.MILKER]);
// changes between two of the same family (wire lighting up, a door swinging)
// are the signals' own doing, and set nothing off
const family = (id) => (WIRES.has(id) ? 'wire' : LAMPS.has(id) ? 'lamp' : isDoor(id) ? 'door' : id);
const PUSHERS = new Set([B.PUSHER, B.GRIP_PUSHER]);
const RELEVANT = new Set([...SWITCHES, ...GATES, B.SIGNAL_GAUGE, ...PUSHERS, B.PUSHER_HEAD, ...WIRES, ...LAMPS, ...DOOR_IDS, B.OAK_FENCE_GATE, B.OAK_TRAPDOOR, B.BOOST_RAIL, ...MACHINES]);

// blocks a signal goes through: plain full blocks
const CONDUCTOR = new Uint8Array(256);
for (let id = 1; id < 256; id++) {
  const info = blockInfo(id);
  if (info.id === id && info.solid && info.render === R_SOLID && !info.fluid && !RELEVANT.has(id)) CONDUCTOR[id] = 1;
}
// a block that changes beside one of these may make or break a path through it
const SENDERS = new Set([...SWITCHES, ...GATES, B.SIGNAL_GAUGE, ...WIRES]);

const key = (x, y, z) => `${x},${y},${z}`;
// what a saved chunk coming back in needs looked at again: gates (a clock
// stopped mid-tick, an input that changed while it was away) and switches
// saved mid-press
const WAKE = new Uint8Array(256);
for (const id of [B.SIGNAL_RELAY, B.SIGNAL_INVERTER, B.LEVER, B.BUTTON, B.PRESSURE_PLATE, B.PUSHER, B.GRIP_PUSHER, B.SUN_SENSOR, B.SIGNAL_GAUGE]) WAKE[id] = 1;   // (a lever: its wire may run into a chunk that came in first)

// how full a container is, as a signal strength 0-15
function fullness(st, meta = 0) {
  if (!st) return 0;
  let slots = null;
  if (st.kind === 'chest' || st.kind === 'trough') slots = st.slots ?? [];
  else if (st.kind === 'furnace') slots = [st.input, st.fuel, st.output];
  else if (st.kind === 'frame') return st.item ? 1 + 2 * ((meta >> 2) & 7) : 0;   // (an item frame: how far it's turned)
  else if (st.kind === 'composter') return Math.min(MAX, Math.round(((st.level ?? 0) / 7) * MAX));
  if (!slots || !slots.length) return 0;
  let f = 0, any = false;
  for (const s of slots) {
    if (!s || !(s.count > 0)) continue;
    any = true;
    f += Math.min(1, s.count / (itemInfo(s.id)?.stack ?? 64));
  }
  return any ? Math.min(MAX, 1 + Math.floor((f / slots.length) * (MAX - 1))) : 0;
}

export class Signals {
  constructor(game) {
    this.game = game;
    this.pending = new Map();   // cells to work out again round
    this.buttons = [];          // [x, y, z, seconds left]
    this.plates = new Map();    // pressed plates: key -> [x, y, z]
    this.opened = new Map();    // doors and gates: the power each last saw (so a hand can still work them)
    this.plateT = 0;
    this.gateTimers = new Map();   // gates about to change: key -> [x, y, z, seconds left]
    this.sensors = new Map();      // daylight sensors: key -> [x, y, z]
    this.gauges = new Map();       // gauges: key -> [x, y, z]
    this.gaugeT = 0;
    this.sensorT = 0;
  }

  get world() { return this.game.world; }

  // a block changed (from BlockUpdates)
  changed(x, y, z, old, now) {
    if (!RELEVANT.has(old) && !RELEVANT.has(now)) {
      // a block set or taken away between a switch and what it works
      if (old >= 256 || now >= 256 || CONDUCTOR[old] === CONDUCTOR[now]) return;
      const w = this.world;
      if (N6.some(([dx, dy, dz]) => SENDERS.has(w.getBlockW(x + dx, y + dy, z + dz)))) this.touch(x, y, z);
      return;
    }
    if (family(old) === family(now) && !SWITCHES.has(now) && !GATES.has(now) && !PUSHERS.has(now) && now !== B.SIGNAL_GAUGE) return;
    // a pusher taken away takes its plate with it; its plate broken off, it's back in
    if (old === B.PUSHER_HEAD && now !== B.PUSHER_HEAD) this.lostHead(x, y, z);
    if (PUSHERS.has(old) && !PUSHERS.has(now)) this.lostBase(x, y, z);
    this.touch(x, y, z);
  }

  touch(x, y, z) { this.pending.set(key(x, y, z), [x, y, z]); }

  // a saved chunk read back in
  wakeChunk(chunk) {
    const blocks = chunk.blocks;
    if (!blocks) return;
    for (let i = 0; i < blocks.length; i++) {
      if (blocks[i] >= 256 || !WAKE[blocks[i]]) continue;
      const y = i % CHUNK_Y, rest = (i - y) / CHUNK_Y, lz = rest % 16, lx = (rest - lz) / 16;
      this.touch(chunk.cx * 16 + lx, y, chunk.cz * 16 + lz);
    }
  }

  // does the block at s give a signal into the cell t beside it? (a live
  // switch into every side; a gate that's on, only out of its front)
  feeds(sx, sy, sz, tx, ty, tz) {
    const w = this.world, id = w.getBlockW(sx, sy, sz);
    if (SWITCHES.has(id)) return (w.getMetaW(sx, sy, sz) & 8) !== 0;
    if (id === B.SIGNAL_GAUGE) return this.strengthInto(sx, sy, sz, tx, ty, tz) > 0;
    if (!GATES.has(id) || sy !== ty) return false;
    const meta = w.getMetaW(sx, sy, sz);
    if (!(meta & GATE_ON)) return false;
    const [fx, fz] = EDGE[meta & 3];
    return sx + fx === tx && sz + fz === tz;
  }

  // does the live wire at (wx, wy, wz) run into the block a step (dx, dz)
  // along? (a dot of wire on its own runs every way; a line only out of its end)
  wireInto(wx, wy, wz, dx, dz) {
    const more = [];
    this.wireNeighbours(wx, wy, wz, more);
    if (more.length === 0) return true;
    if (more.length > 1) return false;
    return more[0][0] - wx === -dx && more[0][2] - wz === -dz;
  }

  // a switch charges only the block it's set on (a lever on the floor
  // charges the floor, not the wall beside it); a gate, what it faces
  heldBy(sx, sy, sz, x, y, z) {
    const w = this.world, id = w.getBlockW(sx, sy, sz);
    if (!SWITCHES.has(id)) return true;
    const meta = w.getMetaW(sx, sy, sz);
    if ((id === B.LEVER || id === B.BUTTON) && (meta & 4)) {
      const [ex, ez] = EDGE[meta & 3];
      return x === sx + ex && y === sy && z === sz + ez;
    }
    return x === sx && y === sy - 1 && z === sz;
  }

  // is the block at (x, y, z) charged? strongly: a live switch on it or a
  // gate facing into it; weakly (if !strongOnly): live wire on it or into it
  charged(x, y, z, strongOnly = false) {
    const w = this.world, id = w.getBlockW(x, y, z);
    if (id >= 256 || !CONDUCTOR[id]) return false;
    for (const [dx, dy, dz] of N6) {
      const sx = x + dx, sy = y + dy, sz = z + dz;
      if (this.feeds(sx, sy, sz, x, y, z) && this.heldBy(sx, sy, sz, x, y, z)) return true;
      if (strongOnly || dy < 0 || w.getBlockW(sx, sy, sz) !== B.SIGNAL_WIRE_ON) continue;
      if (dy > 0 || this.wireInto(sx, sy, sz, -dx, -dz)) return true;
    }
    return false;
  }

  // how strong a signal the block at s gives into the cell t beside it:
  // full from a switch or gate, from a gauge as full as its container
  strengthInto(sx, sy, sz, tx, ty, tz) {
    const w = this.world;
    if (w.getBlockW(sx, sy, sz) !== B.SIGNAL_GAUGE) return this.feeds(sx, sy, sz, tx, ty, tz) ? MAX : 0;
    const meta = w.getMetaW(sx, sy, sz), [fx, fz] = EDGE[meta & 3];
    return sy === ty && sx + fx === tx && sz + fz === tz ? meta >> 4 : 0;
  }

  // is the cell powered: a live switch, gate or live wire beside it, or a
  // block charged by one
  poweredAt(x, y, z) {
    const w = this.world;
    for (const [dx, dy, dz] of N6) {
      if (w.getBlockW(x + dx, y + dy, z + dz) === B.SIGNAL_WIRE_ON || this.feeds(x + dx, y + dy, z + dz, x, y, z)) return true;
    }
    for (const [dx, dy, dz] of N6) if (this.charged(x + dx, y + dy, z + dz)) return true;
    return false;
  }

  // a gate's input: live wire, a switch, another gate or a charged block right behind it
  gateInput(x, y, z, meta) {
    const [fx, fz] = EDGE[meta & 3], bx = x - fx, bz = z - fz;
    return this.world.getBlockW(bx, y, bz) === B.SIGNAL_WIRE_ON || this.feeds(bx, y, bz, x, y, z) || this.charged(bx, y, bz);
  }

  gateWants(id, x, y, z, meta) {
    const input = this.gateInput(x, y, z, meta);
    return id === B.SIGNAL_RELAY ? input : !input;
  }

  // throw a lever, press a button
  use(x, y, z) {
    const w = this.world, id = w.getBlockW(x, y, z), meta = w.getMetaW(x, y, z);
    if (id === B.SUN_SENSOR) {
      // turned round: day for night
      w.setBlock(x, y, z, id, meta ^ 1);
      this.sensors.set(key(x, y, z), [x, y, z]);
      this.sensorCheck(x, y, z);
      this.game.sfx?.play('click', { pos: { x: x + 0.5, y: y + 0.5, z: z + 0.5 } });
      this.game.hud?.showLabel(meta & 1 ? 'Daylight sensor: on in daylight' : 'Daylight sensor: on in the dark');
      return true;
    }
    if (id === B.SIGNAL_RELAY) {
      // a longer or shorter delay
      w.setBlock(x, y, z, id, (meta & ~12) | ((((meta >> 2) & 3) + 1) & 3) << 2);
      this.game.sfx?.play('click', { pos: { x: x + 0.5, y: y + 0.5, z: z + 0.5 } });
      return true;
    }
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
    // gates switching over
    if (this.gateTimers.size) {
      for (const [k, g] of [...this.gateTimers]) {
        g[3] -= dt;
        if (g[3] > 0) continue;
        this.gateTimers.delete(k);
        const [x, y, z] = g, id = w.getBlockW(x, y, z);
        if (PUSHERS.has(id)) { this.pusherAct(x, y, z); continue; }
        if (!GATES.has(id)) continue;
        const meta = w.getMetaW(x, y, z), want = this.gateWants(id, x, y, z, meta);
        if (want !== !!(meta & GATE_ON)) w.setBlock(x, y, z, id, want ? meta | GATE_ON : meta & ~GATE_ON);
      }
    }
    // daylight sensors (once a second: the light changes slowly)
    this.sensorT -= dt;
    if (this.sensorT <= 0 && this.sensors.size) {
      this.sensorT = 1;
      for (const [k, [x, y, z]] of this.sensors) {
        if (w.getBlockW(x, y, z) !== B.SUN_SENSOR) { this.sensors.delete(k); continue; }
        this.sensorCheck(x, y, z);
      }
    }
    // gauges: how full their containers are
    this.gaugeT -= dt;
    if (this.gaugeT <= 0 && this.gauges.size) {
      this.gaugeT = 0.25;
      for (const [k, [x, y, z]] of this.gauges) {
        if (w.getBlockW(x, y, z) !== B.SIGNAL_GAUGE) { this.gauges.delete(k); continue; }
        this.gaugeCheck(x, y, z);
      }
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
    for (const [dx, dy, dz] of N6) {
      const nx = x + dx, ny = y + dy, nz = z + dz;
      seed(nx, ny, nz);
      // (and wire on the far side of a block the change touches, or is)
      if (this.isConductor(nx, ny, nz)) for (const [ex, ey, ez] of N6) seed(nx + ex, ny + ey, nz + ez);
    }
    this.wireNeighbours(x, y, z, stack);
    while (stack.length && net.size < NET_LIMIT) {
      const c = stack.pop(), k = key(...c);
      if (net.has(k)) continue;
      net.set(k, { c, power: 0 });
      const more = [];
      this.wireNeighbours(c[0], c[1], c[2], more);
      for (const m of more) if (!net.has(key(...m))) stack.push(m);
    }
    // power: full beside a live switch (as strong as a gauge gives, beside
    // one), one less for each wire along
    const levels = Array.from({ length: MAX + 1 }, () => []);
    for (const n of net.values()) {
      const [cx, cy, cz] = n.c;
      for (const [dx, dy, dz] of N6) {
        const sx = cx + dx, sy = cy + dy, sz = cz + dz;
        const s = this.charged(sx, sy, sz, true) ? MAX : this.strengthInto(sx, sy, sz, cx, cy, cz);
        if (s > n.power) n.power = s;
        if (n.power === MAX) break;
      }
      if (n.power > 0) levels[n.power].push(n);
    }
    for (let p = MAX; p > 1; p--) {
      for (const n of levels[p]) {
        if (n.power !== p) continue;   // (reached stronger another way)
        const more = [];
        this.wireNeighbours(n.c[0], n.c[1], n.c[2], more);
        for (const m of more) {
          const o = net.get(key(...m));
          if (o && o.power < p - 1) { o.power = p - 1; levels[p - 1].push(o); }
        }
      }
    }
    // light the wire that carries a signal, darken the rest
    for (const n of net.values()) {
      const [cx, cy, cz] = n.c, want = n.power > 0 ? B.SIGNAL_WIRE_ON : B.SIGNAL_WIRE;
      if (w.getBlockW(cx, cy, cz) !== want) w.setBlock(cx, cy, cz, want);
    }
    // then everything beside the wire, the change, and the change itself
    const near = new Map([[key(x, y, z), [x, y, z]]]);
    // (through a block beside, too: what a charged block works)
    const around = (cx, cy, cz, deep) => {
      for (const [dx, dy, dz] of N6) {
        const nx = cx + dx, ny = cy + dy, nz = cz + dz;
        near.set(key(nx, ny, nz), [nx, ny, nz]);
        if (deep && this.isConductor(nx, ny, nz)) for (const [ex, ey, ez] of N6) near.set(key(nx + ex, ny + ey, nz + ez), [nx + ex, ny + ey, nz + ez]);
      }
    };
    around(x, y, z, true);
    for (const n of net.values()) around(n.c[0], n.c[1], n.c[2], true);
    for (const [cx, cy, cz] of near.values()) this.react(cx, cy, cz);
  }

  isConductor(x, y, z) {
    const id = this.world.getBlockW(x, y, z);
    return id < 256 && CONDUCTOR[id] === 1;
  }

  // a lamp, door or gate answers to the power where it is
  react(x, y, z) {
    const w = this.world, id = w.getBlockW(x, y, z);
    if (GATES.has(id)) {
      // (after its delay: it looks again then)
      const meta = w.getMetaW(x, y, z), k = key(x, y, z);
      if (this.gateWants(id, x, y, z, meta) === !!(meta & GATE_ON)) { this.gateTimers.delete(k); return; }
      if (!this.gateTimers.has(k)) this.gateTimers.set(k, [x, y, z, id === B.SIGNAL_RELAY ? (((meta >> 2) & 3) + 1) * 0.1 : 0.1]);
      return;
    }
    if (PUSHERS.has(id)) {
      const out = !!(w.getMetaW(x, y, z) & PUSHER_OUT), k = key(x, y, z);
      if (this.poweredAt(x, y, z) === out) { this.gateTimers.delete(k); return; }
      if (!this.gateTimers.has(k)) this.gateTimers.set(k, [x, y, z, 0.1]);
      return;
    }
    if (id === B.SUN_SENSOR) { this.sensors.set(key(x, y, z), [x, y, z]); this.sensorCheck(x, y, z); return; }
    if (id === B.SIGNAL_GAUGE) { this.gauges.set(key(x, y, z), [x, y, z]); this.gaugeCheck(x, y, z); return; }
    // a button or plate saved pressed (a world closed mid-press): let it go
    if (id === B.BUTTON && (w.getMetaW(x, y, z) & 8) && !this.buttons.some((b) => b[0] === x && b[1] === y && b[2] === z)) this.buttons.push([x, y, z, BUTTON_TIME]);
    if (id === B.PRESSURE_PLATE && (w.getMetaW(x, y, z) & 8)) this.plates.set(key(x, y, z), [x, y, z]);
    if (id === B.BOOST_RAIL) {
      const meta = w.getMetaW(x, y, z), on = this.poweredAt(x, y, z) || this.poweredAt(x, y - 1, z);
      if (!!(meta & 16) !== on) w.setBlock(x, y, z, B.BOOST_RAIL, on ? meta | 16 : meta & ~16);
      return;
    }
    if (LAMPS.has(id)) {
      const want = this.poweredAt(x, y, z) ? B.SIGNAL_LAMP_ON : B.SIGNAL_LAMP;
      if (id !== want) w.setBlock(x, y, z, want);
      return;
    }
    if (isDoor(id)) {
      const base = DOOR_BOTTOM[id] ?? id, top = DOOR_TOP[base], lower = id === base ? y : y - 1;
      if (w.getBlockW(x, lower, z) !== base) return;
      const on = this.poweredAt(x, lower, z) || this.poweredAt(x, lower + 1, z);
      if (!this.edge(x, lower, z, on)) return;
      const meta = (w.getMetaW(x, lower, z) & ~4) | (on ? 4 : 0);
      if (meta === w.getMetaW(x, lower, z)) return;
      w.setBlock(x, lower, z, base, meta);
      if (w.getBlockW(x, lower + 1, z) === top) w.setBlock(x, lower + 1, z, top, meta);
      this.game.sfx?.play('door', { open: on, pos: { x: x + 0.5, y: lower + 1, z: z + 0.5 } });
      return;
    }
    if (id === B.OAK_FENCE_GATE || id === B.OAK_TRAPDOOR) {
      const on = this.poweredAt(x, y, z);
      if (!this.edge(x, y, z, on)) return;
      const meta = (w.getMetaW(x, y, z) & ~4) | (on ? 4 : 0);
      if (meta === w.getMetaW(x, y, z)) return;
      w.setBlock(x, y, z, id, meta);
      this.game.sfx?.play('door', { open: on, pos: { x: x + 0.5, y: y + 0.5, z: z + 0.5 } });
    }
  }

  // a gauge reads the container at its back: 0 empty, 1 with anything in
  // it, up to 15 full
  gaugeCheck(x, y, z) {
    const w = this.world, meta = w.getMetaW(x, y, z), [fx, fz] = EDGE[meta & 3];
    if (!w.isLoaded(x - fx, z - fz)) return;   // (a chest whose chunk is away keeps its last reading)
    const n = fullness(w.blockEntityAt(x - fx, y, z - fz), w.getMetaW(x - fx, y, z - fz));
    if (n === meta >> 4) return;
    w.setBlock(x, y, z, B.SIGNAL_GAUGE, (meta & 15) | (n << 4));
    this.touch(x, y, z);
  }

  // is it light on the sensor: day, and the sky over it (a roof or deep
  // shade keeps it dark)
  sensorCheck(x, y, z) {
    const w = this.world, meta = w.getMetaW(x, y, z);
    // (no sun in the Scorchlands)
    const lit = !this.game.isNight?.() && w.getSkyW(x, y, z) >= 14 && this.game.dimension !== SCORCH;
    const on = lit !== !!(meta & 1);
    if (on === !!(meta & 8)) return;
    w.setBlock(x, y, z, B.SUN_SENSOR, on ? meta | 8 : meta & ~8);
    this.touch(x, y, z);
  }

  // did the power here just come on or go off? (the first look only notes it:
  // a door you left open stays open until a signal comes and goes)
  edge(x, y, z, on) {
    const k = key(x, y, z), was = this.opened.get(k);
    this.opened.set(k, on);
    if (this.opened.size > 4096) this.opened.delete(this.opened.keys().next().value);
    return was === undefined ? on : was !== on;
  }

  // ---- the pusher ----

  pusherAct(x, y, z) {
    const w = this.world, meta = w.getMetaW(x, y, z), out = !!(meta & PUSHER_OUT), want = this.poweredAt(x, y, z);
    if (want === out) return;
    const d = DIR6[meta & 7] ?? DIR6[0];
    const hx = x + d[0], hy = y + d[1], hz = z + d[2];
    const pos = { x: x + 0.5, y: y + 0.5, z: z + 0.5 };
    const self = w.getBlockW(x, y, z), grip = self === B.GRIP_PUSHER;
    if (!want) {
      // back in (a gripping one brings the block in front of its plate with it)
      this.retracting = true;
      if (w.getBlockW(hx, hy, hz) === B.PUSHER_HEAD) {
        const px = hx + d[0], py = hy + d[1], pz = hz + d[2], pid = w.getBlockW(px, py, pz);
        if (grip && this.pullable(px, py, pz, pid)) {
          w.setBlock(hx, hy, hz, pid, w.getMetaW(px, py, pz));
          w.setBlock(px, py, pz, B.AIR);
          this.game.interaction?.dropUnsupported(px, py, pz);   // (a torch on it, say)
        } else w.setBlock(hx, hy, hz, B.AIR);
      }
      this.retracting = false;
      w.setBlock(x, y, z, self, meta & ~PUSHER_OUT);
      this.game.sfx?.play('pusher', { pos, out: false });
      return;
    }
    // the row of blocks in front, up to the first gap
    const row = [];
    let cx = hx, cy = hy, cz = hz, end = null;
    for (let i = 0; i <= PUSH_LIMIT; i++) {
      if (cy < 1 || cy >= CHUNK_Y - 1 || !w.isLoaded(cx, cz)) return;
      const id = w.getBlockW(cx, cy, cz), info = blockInfo(id);
      if (id === B.AIR || info.replaceable || info.fluid) { end = [cx, cy, cz, id]; break; }
      if (!info.solid) { end = [cx, cy, cz, id]; break; }   // fragile: broken off where it stands
      if (i === PUSH_LIMIT || info.hardness < 0 || UNPUSHABLE.has(id) || (PUSHERS.has(id) && (w.getMetaW(cx, cy, cz) & PUSHER_OUT)) || w.blockEntityAt(cx, cy, cz)) {
        this.game.sfx?.play('click', { pos });   // (too much, or stuck fast)
        return;
      }
      row.push([cx, cy, cz, id, w.getMetaW(cx, cy, cz)]);
      cx += d[0]; cy += d[1]; cz += d[2];
    }
    if (!end) return;
    // whatever was at the end of the row breaks off (as if dug)
    const [ex, ey, ez, eid] = end, einfo = blockInfo(eid);
    if (eid !== B.AIR && !einfo.fluid) {
      const drops = einfo.drop === null ? [] : einfo.drop === undefined ? [{ id: eid, count: 1 }] : typeof einfo.drop === 'number' ? [{ id: einfo.drop, count: 1 }] : einfo.drop(Math.random) ?? [];
      if (drops.length && !einfo.replaceable) this.game.entities?.spawnDrops(ex + 0.5, ey + 0.3, ez + 0.5, drops);
    }
    // move the row along, far end first
    for (let i = row.length - 1; i >= 0; i--) {
      const [bx, by, bz, id, m] = row[i];
      w.setBlock(bx + d[0], by + d[1], bz + d[2], id, m);
    }
    w.setBlock(hx, hy, hz, B.PUSHER_HEAD, (meta & 7) | (grip ? 8 : 0));
    w.setBlock(x, y, z, self, meta | PUSHER_OUT);
    // and anyone standing in the way goes along too
    const cells = row.length + 1;
    const lo = [Math.min(hx, hx + d[0] * (cells - 1)), Math.min(hy, hy + d[1] * (cells - 1)), Math.min(hz, hz + d[2] * (cells - 1))];
    const hi = [Math.max(hx, hx + d[0] * (cells - 1)) + 1, Math.max(hy, hy + d[1] * (cells - 1)) + 1, Math.max(hz, hz + d[2] * (cells - 1)) + 1];
    for (const e of [this.game.player, ...(this.game.entities?.mobs ?? [])]) {
      if (!e || e.dead) continue;
      const hw = (e.w ?? 0.6) / 2, h = e.h ?? 1.8;
      if (e.x + hw <= lo[0] || e.x - hw >= hi[0] || e.y + h <= lo[1] || e.y >= hi[1] || e.z + hw <= lo[2] || e.z - hw >= hi[2]) continue;
      // along as far as it'll go (a wall behind it stops it), then out to the side of the plate
      const ew = e.w ?? 0.6;
      // (looked for from the full step back: the block it stood on has already moved into its feet)
      let moved = 1;
      for (let t = 1; t >= -0.0001; t -= 0.1) {
        moved = Math.max(0, t);
        if (!collides(w, e.x + d[0] * moved, e.y + d[1] * moved * 1.01, e.z + d[2] * moved, ew, h)) break;
      }
      e.x += d[0] * moved; e.y += d[1] * moved * 1.01; e.z += d[2] * moved;
      if (d[1] > 0) e.vy = Math.max(e.vy ?? 0, 2);
      nudgeFree(w, e, 1.2);
    }
    this.game.sfx?.play('pusher', { pos, out: true });
  }

  // can a gripping pusher pull the block at (x, y, z)? (what it could push)
  pullable(x, y, z, id) {
    if (y < 1 || y >= CHUNK_Y - 1 || id >= 256) return false;
    const info = blockInfo(id), w = this.world;
    if (id === B.AIR || !info.solid || info.fluid || info.replaceable || info.hardness < 0 || UNPUSHABLE.has(id)) return false;
    if (PUSHERS.has(id) && (w.getMetaW(x, y, z) & PUSHER_OUT)) return false;
    return !w.blockEntityAt(x, y, z);
  }

  // its plate gone (broken off, or something set in its place): the pusher's back in
  lostHead(x, y, z) {
    if (this.retracting) return;
    const w = this.world;
    for (let f = 0; f < 6; f++) {
      const [dx, dy, dz] = DIR6[f], bx = x - dx, by = y - dy, bz = z - dz;
      const bid = w.getBlockW(bx, by, bz);
      if (PUSHERS.has(bid) && (w.getMetaW(bx, by, bz) & 7) === f && (w.getMetaW(bx, by, bz) & PUSHER_OUT)) {
        w.setBlock(bx, by, bz, bid, w.getMetaW(bx, by, bz) & ~PUSHER_OUT);
      }
    }
  }

  // the pusher gone: its plate goes too
  lostBase(x, y, z) {
    const w = this.world;
    for (let f = 0; f < 6; f++) {
      const [dx, dy, dz] = DIR6[f], hx = x + dx, hy = y + dy, hz = z + dz;
      if (w.getBlockW(hx, hy, hz) === B.PUSHER_HEAD && (w.getMetaW(hx, hy, hz) & 7) === f) { this.retracting = true; w.setBlock(hx, hy, hz, B.AIR); this.retracting = false; }
    }
  }
}
