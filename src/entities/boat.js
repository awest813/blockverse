// A boat: set on water from your hand, climbed into with a use, steered with
// the movement keys (it turns to where you look and rows forward; back
// slows and backs it). It floats, bobs a little, drifts to a stop when no
// one's rowing, crawls on land, and breaks back into a boat after a couple
// of blows. It rides the save like a kept animal (entities/entityManager.js).

import { Mob } from './mob.js';
import { moveEntity, entityCollides } from '../core/physics.js';
import { isWater, isSolid } from '../blocks/blocks.js';
import { flowAt } from '../world/fluids.js';
import { I } from '../items/itemIds.js';

const ROW = 5.2;       // top speed on water, blocks a second
const BACK = 1.6;
const LAND = 0.9;      // dragged over land
const TURN = 2.6;      // radians a second toward your look

const CURRENT = 1.6;   // blocks a second a stream carries a boat along

export class Boat extends Mob {
  constructor(scene, world, x, y, z) {
    super(scene, world, x, y, z);
    this.kind = 'boat';
    this.label = 'boat';
    this.w = 1.3; this.h = 0.55;
    this.health = 4;
    this.persistent = true;
    this.noLoot = false;
    this.bob = Math.random() * 6;
  }

  buildModel() {
    const wood = 0x9e7a4a, dark = 0x7a5a32, rim = 0xb48c56;
    this.part(1.2, 0.08, 1.9, dark, 0, 0.06, 0);            // the bottom
    this.part(0.08, 0.36, 1.9, wood, -0.6, 0.26, 0);        // sides
    this.part(0.08, 0.36, 1.9, wood, 0.6, 0.26, 0);
    this.part(1.2, 0.36, 0.08, wood, 0, 0.26, 0.95);        // stern
    this.part(1.0, 0.3, 0.08, wood, 0, 0.29, -1.02);        // bow, a touch narrower
    this.part(0.08, 0.06, 1.9, rim, -0.6, 0.46, 0);         // gunwales
    this.part(0.08, 0.06, 1.9, rim, 0.6, 0.46, 0);
    this.part(1.12, 0.06, 0.3, rim, 0, 0.3, 0.3);           // the seat
    // oars, resting along the sides
    this.oars = [this.part(0.05, 0.05, 1.3, 0x6a4a2a, -0.72, 0.42, 0.1), this.part(0.05, 0.05, 1.3, 0x6a4a2a, 0.72, 0.42, 0.1)];
  }

  get seat() { return 0.05; }

  // the water surface under/around it: the y of the top of the water it's in, or null
  waterTop() {
    const bx = Math.floor(this.x), bz = Math.floor(this.z);
    for (let y = Math.floor(this.y + 0.6); y >= Math.floor(this.y - 0.6); y--) {
      if (isWater(this.world.getBlockW(bx, y, bz))) return y + 1;
    }
    return null;
  }

  interact(player) {
    if (this.rider || player.mount) return false;
    if (entityCollides(this.world, { x: this.x, y: this.y + this.seat - 0.55 + 0.6, z: this.z, w: 0.6, h: 1.2 })) {
      this.fx?.notify?.('Not enough headroom to climb in here');
      return true;
    }
    this.rider = player;
    player.mount = this;
    player._sneakHeld = !!player.sneaking;
    player.flying = false;
    player.vx = player.vy = player.vz = 0;
    this.yaw = player.yaw;
    return true;
  }

  dismount() {
    const p = this.rider;
    this.rider = null;
    if (!p) return;
    p.mount = null;
    // onto the bank beside it if there's one, else beside it in the water, else on top of it
    const free = (x, y, z) => !entityCollides(this.world, { x, y, z, w: 0.6, h: 1.8 });
    const spots = [];
    for (const k of [1, -1]) for (const reach of [1.4, 2.2]) spots.push([this.x + Math.cos(this.yaw) * reach * k, this.z - Math.sin(this.yaw) * reach * k]);
    for (const [x, z] of spots) {
      for (const y of [Math.floor(this.y) + 1, Math.floor(this.y) + 2]) {   // (standing on a bank's top)
        const under = this.world.getBlockW(Math.floor(x), y - 1, Math.floor(z));
        if (free(x, y + 0.01, z) && isSolid(under) && !isWater(under)) { p.x = x; p.y = y + 0.01; p.z = z; return; }
      }
    }
    for (const [x, z] of spots) if (free(x, this.y + 0.05, z)) { p.x = x; p.y = this.y + 0.05; p.z = z; return; }
    p.x = this.x; p.y = this.y + this.h + 0.05; p.z = this.z;
  }

  update(dt, player) {
    if (this.dead) return;
    this.hurtCooldown = Math.max(0, this.hurtCooldown - dt);
    this.flashTime = Math.max(0, this.flashTime - dt);
    const dx = this.x - player.x, dz = this.z - player.z;
    // an empty boat far off is put away with the kept animals
    if (!this.rider && dx * dx + dz * dz > 80 * 80) {
      if (this.fx?.stash?.(this) === false) return;
      this.kill();
      return;
    }
    if (!this.world.isLoaded(Math.floor(this.x), Math.floor(this.z))) return;
    const r = this.rider;
    if (r && (r.dead || r.mount !== this)) { this.rider = null; if (r.mount === this) r.mount = null; }

    const top = this.waterTop();
    const afloat = top !== null;
    // rowing: turn toward your look, pull forward (or back)
    let want = 0;
    if (this.rider) {
      const inp = this.rider.rideInput ?? {};
      let d = this.rider.yaw - this.yaw;
      d = Math.atan2(Math.sin(d), Math.cos(d));
      this.yaw += Math.max(-TURN * dt, Math.min(TURN * dt, d));
      want = inp.fwd > 0.1 ? (afloat ? ROW : LAND) * inp.fwd : inp.fwd < -0.1 ? -(afloat ? BACK : LAND * 0.6) : 0;
    }
    const fx = -Math.sin(this.yaw), fz = -Math.cos(this.yaw);
    // (the stream's push is kept apart from the boat's own way through the water)
    const [dx0, dz0] = this.drift ?? [0, 0];
    const along = (this.vx - dx0) * fx + (this.vz - dz0) * fz;
    const target = want !== 0 ? want : along * Math.max(0, 1 - dt * (afloat ? 0.7 : 6));   // (a glide on water; a scrape on land)
    const k = Math.min(1, dt * (want !== 0 ? 1.6 : 4));
    const nextAlong = along + (target - along) * k;
    // sideways slip dies away fast (a keel)
    this.vx = fx * nextAlong; this.vz = fz * nextAlong;
    // running water carries it downstream
    const [cx, cz] = afloat ? flowAt(this.world, this.x, top - 0.5, this.z) : [0, 0];
    this.drift = [cx * CURRENT, cz * CURRENT];
    this.vx += this.drift[0]; this.vz += this.drift[1];
    // floating: the hull settles a little into the water and bobs
    if (afloat) {
      this.bob += dt * 1.7;
      const rest = top - 0.1 + Math.sin(this.bob) * 0.03;   // (riding high: most of the hull above the surface)
      this.vy += (rest - this.y) * 30 * dt - this.vy * Math.min(1, 6 * dt);
    } else {
      this.vy -= 22 * dt;
    }
    const res = moveEntity(this.world, this, dt);
    this.onGround = res.onGround;
    if (res.onGround && this.vy < 0) this.vy = 0;
    if (res.hitWall) { this.vx *= 0.2; this.vz *= 0.2; }
    // oars dip while you row
    if (this.oars) {
      this.oarPhase = (this.oarPhase ?? 0) + dt * (want > 0 ? 6 : 0);
      const a = want > 0 ? Math.sin(this.oarPhase) * 0.5 : 0;
      this.oars[0].rotation.y = a; this.oars[1].rotation.y = -a;
    }
    this.group.position.set(this.x, this.y, this.z);
    this.group.rotation.set(afloat ? Math.sin(this.bob * 0.8) * 0.03 : 0, this.yaw, afloat ? Math.sin(this.bob) * 0.04 : 0);
    const light = this.world.lightAt(this.x, this.y + 0.5, this.z);
    for (const { mat, base } of this.materials) mat.color.copy(base).multiplyScalar(this.flashTime > 0 ? light * 1.6 : light);
  }

  damage(amount, source) {
    if (this.dead || this.hurtCooldown > 0) return false;
    if (source && source === this.rider) return false;   // (no knocking your own boat apart from inside it)
    this.hurtCooldown = 0.3;
    this.health -= Math.max(1, amount);
    this.flashTime = 0.2;
    this.fx?.sound('hit', { block: 'wood', pos: this });
    if (this.health <= 0) {
      if (this.rider) this.dismount();
      this.dropFn?.([{ id: I.BOAT, count: 1 }]);
      this.fx?.sound('break', { block: 'wood', pos: this });
      this.kill();
    }
    return true;
  }
}
