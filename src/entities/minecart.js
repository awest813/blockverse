// A minecart: set on a rail from your hand, climbed into with a use. On
// track it follows the rails exactly: round bends, up and down slopes (it
// slows climbing and speeds descending), pushed along by booster rails with
// a signal and braked by ones without, a little by you leaning forward, and
// otherwise coasting slowly to a stop. At the open end of a line it runs off
// and rolls to a halt; at a wall it bumps back. Two blows break it.

import { Boat } from './boat.js';
import { moveEntity } from '../core/physics.js';
import { B, isSolid } from '../blocks/blocks.js';
import { I } from '../items/itemIds.js';
import { DIRS, EXITS, isRail, slopeDir, opposite } from '../world/rails.js';

const G = 7;           // along a slope, blocks/s²
const MAX = 11;
const BOOST = 12;      // a powered booster's push
const PUSH = 3;        // a rider leaning on it
const DRAG = 0.1;      // rolling resistance (a fraction of speed a second)

export class Minecart extends Boat {
  constructor(scene, world, x, y, z) {
    super(scene, world, x, y, z);
    this.kind = 'minecart';
    this.label = 'minecart';
    this.w = 0.98; this.h = 0.7;
    this.health = 4;
    this.track = null;   // {x, y, z, a, b, shape}: the rail it's on, entered from side a, heading for side b
    this.s = 0;          // along it: -0.5 at side a, 0 at the middle, 0.5 at side b
    this.v = 0;          // blocks a second toward b
  }

  buildModel() {
    const iron = 0x7c7f86, dark = 0x4a4c52, rim = 0x9ea2aa;
    this.part(0.9, 0.08, 1.2, dark, 0, 0.16, 0);
    this.part(0.08, 0.46, 1.2, iron, -0.45, 0.4, 0);
    this.part(0.08, 0.46, 1.2, iron, 0.45, 0.4, 0);
    this.part(0.9, 0.46, 0.08, iron, 0, 0.4, 0.6);
    this.part(0.9, 0.46, 0.08, iron, 0, 0.4, -0.6);
    this.part(0.98, 0.06, 0.06, rim, 0, 0.64, 0.62);
    this.part(0.98, 0.06, 0.06, rim, 0, 0.64, -0.62);
    for (const [x, z] of [[-0.42, 0.38], [0.42, 0.38], [-0.42, -0.38], [0.42, -0.38]]) this.part(0.06, 0.2, 0.2, 0x2a2a2e, x, 0.1, z);
  }

  get seat() { return 0.2; }

  // the rail a cart at its position is on: [x, y, z] or null
  railHere() {
    const x = Math.floor(this.x), z = Math.floor(this.z), y = Math.floor(this.y + 0.2);
    for (const yy of [y, y - 1]) if (isRail(this.world.getBlockW(x, yy, z))) return [x, yy, z];
    return null;
  }

  // set onto the rail at (x, y, z), keeping its way of going
  snap(x, y, z) {
    const shape = this.world.getMetaW(x, y, z) & 15;
    let [a, b] = EXITS[shape] ?? EXITS[0];
    const vx = this.vx, vz = this.vz;
    const sp = Math.hypot(vx, vz);
    // head for the end it's moving toward (or the one it faces)
    const hx = sp > 0.05 ? vx : -Math.sin(this.yaw), hz = sp > 0.05 ? vz : -Math.cos(this.yaw);
    if (hx * DIRS[a][0] + hz * DIRS[a][1] > hx * DIRS[b][0] + hz * DIRS[b][1]) [a, b] = [b, a];
    this.track = { x, y, z, a, b, shape };
    const rx = this.x - (x + 0.5), rz = this.z - (z + 0.5);
    const along = (d) => rx * DIRS[d][0] + rz * DIRS[d][1];
    this.s = along(b) >= along(a) ? Math.min(0.5, Math.max(0, along(b))) : -Math.min(0.5, Math.max(0, along(a)));
    this.v = sp * Math.max(0, (vx * DIRS[b][0] + vz * DIRS[b][1]) / (sp || 1));
  }

  // the way along the track at s, as a unit [x, z]
  tangent() {
    const t = this.track, d = this.s < 0 ? opposite(t.a) : t.b;
    return DIRS[d];
  }

  // move onto the next rail through side `side` of this one; false at the end of the line
  advance(side, forward) {
    const t = this.track, [dx, dz] = DIRS[side];
    const up = slopeDir(t.shape) === side;
    const nx = t.x + dx, nz = t.z + dz;
    for (const ny of up ? [t.y + 1] : [t.y, t.y - 1]) {
      if (!isRail(this.world.getBlockW(nx, ny, nz))) continue;
      const shape = this.world.getMetaW(nx, ny, nz) & 15, ex = EXITS[shape];
      const back = opposite(side);
      if (!ex.includes(back)) return false;   // a rail that doesn't join this one
      const other = ex[0] === back ? ex[1] : ex[0];
      this.track = forward ? { x: nx, y: ny, z: nz, a: back, b: other, shape } : { x: nx, y: ny, z: nz, a: other, b: back, shape };
      return true;
    }
    return false;
  }

  update(dt, player) {
    if (this.dead) return;
    this.hurtCooldown = Math.max(0, this.hurtCooldown - dt);
    this.flashTime = Math.max(0, this.flashTime - dt);
    const ddx = this.x - player.x, ddz = this.z - player.z;
    if (!this.rider && ddx * ddx + ddz * ddz > 80 * 80) {
      if (this.fx?.stash?.(this) === false) return;
      this.kill();
      return;
    }
    if (!this.world.isLoaded(Math.floor(this.x), Math.floor(this.z))) return;
    const r = this.rider;
    if (r && (r.dead || r.mount !== this)) { this.rider = null; if (r.mount === this) r.mount = null; }

    // is the rail it was on still there?
    if (this.track && (!isRail(this.world.getBlockW(this.track.x, this.track.y, this.track.z)))) this.leaveTrack();
    if (this.track) this.ride(dt);
    else {
      this.vy -= 22 * dt;
      const res = moveEntity(this.world, this, dt);
      this.onGround = res.onGround;
      if (res.onGround) { this.vy = 0; const k = Math.exp(-3 * dt); this.vx *= k; this.vz *= k; }
      this.noSnap = Math.max(0, (this.noSnap ?? 0) - dt);
      const rail = !this.noSnap && (this.onGround || this.vy > -2) ? this.railHere() : null;
      if (rail) this.snap(...rail);
    }
    this.group.position.set(this.x, this.y, this.z);
    this.group.rotation.set(0, this.yaw, 0);
    const light = this.world.lightAt(this.x, this.y + 0.5, this.z);
    for (const { mat, base } of this.materials) mat.color.copy(base).multiplyScalar(this.flashTime > 0 ? light * 1.6 : light);
  }

  leaveTrack() {
    if (this.track) {
      const [tx, tz] = this.tangent();
      this.vx = tx * this.v; this.vz = tz * this.v; this.vy = 0;
    }
    this.track = null;
  }

  ride(dt) {
    let t = this.track;
    const rail = this.world.getBlockW(t.x, t.y, t.z), meta = this.world.getMetaW(t.x, t.y, t.z);
    let acc = 0;
    // slopes: the low end pulls
    const up = slopeDir(t.shape);
    if (up >= 0) acc += up === t.b ? -G : G;
    // boosters: with a signal, a shove along the way it's going (or off the
    // block behind it, from a stand); without, the brakes
    if (rail === B.BOOST_RAIL) {
      if (meta & 16) {
        if (Math.abs(this.v) < 0.2) {
          const [bx, bz] = DIRS[t.a];
          const wallBehindA = this.world.getBlockW(t.x + bx, t.y, t.z + bz);
          this.v = wallBehindA && wallBehindA !== B.AIR && !isRail(wallBehindA) ? 2 : this.v >= 0 ? 2 : -2;
        }
        if (Math.abs(this.v) < MAX) acc += Math.sign(this.v) * BOOST;
      } else this.v *= Math.exp(-6 * dt);
    }
    // the rider leaning the way they look
    const inp = this.rider?.rideInput;
    if (inp?.fwd > 0.1 && Math.abs(this.v) < 4) {
      const [tx, tz] = this.tangent();
      acc += PUSH * inp.fwd * (-Math.sin(this.rider.yaw) * tx - Math.cos(this.rider.yaw) * tz);
    }
    this.v += acc * dt;
    this.v -= this.v * DRAG * dt + Math.sign(this.v) * Math.min(Math.abs(this.v), 0.04 * dt);
    this.v = Math.max(-MAX, Math.min(MAX, this.v));
    this.s += this.v * dt;
    // through the ends onto the next rails (a few at most in a frame)
    for (let k = 0; k < 4; k++) {
      if (this.s > 0.5) {
        if (this.advance(this.track.b, true)) { this.s -= 1; continue; }
        this.endOfLine(this.track.b, 0.5);
        if (!this.track) return;
      } else if (this.s < -0.5) {
        if (this.advance(this.track.a, false)) { this.s += 1; continue; }
        this.endOfLine(this.track.a, -0.5);
        if (!this.track) return;
      }
      break;
    }
    t = this.track;
    const s = this.s, [ax, az] = DIRS[t.a], [bx, bz] = DIRS[t.b];
    this.x = t.x + 0.5 + (s < 0 ? -s * ax : s * bx);
    this.z = t.z + 0.5 + (s < 0 ? -s * az : s * bz);
    const upd = slopeDir(t.shape);
    const h = upd < 0 ? 0 : upd === t.b ? s + 0.5 : 0.5 - s;
    this.y = t.y + h + 1 / 16;
    this.vx = this.vy = this.vz = 0;
    const [tx, tz] = this.tangent();
    if (Math.abs(this.v) > 0.05) this.yaw = Math.atan2(-tx, -tz) + (this.v < 0 ? Math.PI : 0);
    // the wheels on the rails
    if (Math.abs(this.v) > 1) {
      this.clack = (this.clack ?? 0) + Math.abs(this.v) * dt;
      if (this.clack > 3) { this.clack = 0; this.fx?.sound('step', { block: 'stone', pos: this, vol: 0.35 }); }
    }
  }

  // the line ends on this side: a wall bumps it back; open ground, it runs off
  endOfLine(side, at) {
    const t = this.track, [dx, dz] = DIRS[side];
    if (isSolid(this.world.getBlockW(t.x + dx, t.y, t.z + dz))) {
      this.s = at;
      this.v = -this.v * 0.3;
      return;
    }
    this.s = at;
    this.leaveTrack();
    this.noSnap = 0.4;   // (not straight back onto the rail it just left)
  }

  damage(amount, source) {
    if (this.dead || this.hurtCooldown > 0) return false;
    if (source && source === this.rider) return false;
    this.hurtCooldown = 0.3;
    this.health -= Math.max(1, amount);
    this.flashTime = 0.2;
    this.fx?.sound('hit', { block: 'stone', pos: this });
    if (this.health <= 0) {
      if (this.rider) this.dismount();
      this.dropFn?.([{ id: I.MINECART, count: 1 }]);
      this.fx?.sound('break', { block: 'stone', pos: this });
      this.kill();
    }
    return true;
  }
}
