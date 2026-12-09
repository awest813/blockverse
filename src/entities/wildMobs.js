// The overworld's wilder things.
//
//   Deer     shy woodland grazers. They bolt the moment you come near,
//            unless you creep up (sneak) or hold out an apple; fed apples
//            they settle down and breed like farm animals. Stags carry
//            antlers. Venison, and now and then a hide.
//   Firefly  a little glowing beetle that blinks over grass, swamp and
//            riverbank on warm nights. Harmless; catch one in a glass jar
//            for a firefly jar, a soft green-gold light.
//   Shade    a thin shadow that walks at night. It shuns light: a torch in
//            your hand drives it back, lamplight withers it, and dawn
//            unmakes it. Leaves a dusk shard.

import { Mob } from './mob.js';
import { Animal } from './animals.js';
import { I } from '../items/itemIds.js';
import { B } from '../blocks/blocks.js';
import { GAMEMODE_CREATIVE } from '../core/constants.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
// what a player can hold up against the dark
export const HELD_LIGHTS = new Set([B.TORCH, B.LANTERN, B.EMBER_LANTERN, B.MOTH_JAR, B.FIREFLY_JAR, B.JACK_O_LANTERN, B.GLOWSTONE, B.CANDLE, B.SIGNAL_LAMP]);
const holdsLight = (player) => HELD_LIGHTS.has(player.heldStack?.()?.id);
const dayLevel = (world) => world.materials.uniforms.uDay.value;

// ---------- deer ----------

export class Deer extends Animal {
  constructor(scene, world, x, y, z) {
    super(scene, world, x, y, z);
    this.w = 0.7; this.h = 1.3; this.health = 10; this.speed = 1.3; this.fleeSpeed = 5.2; this.kind = 'deer';
    this.hurtSound = 'deer'; this.ambientSound = 'deer';
    this.breedItem = I.APPLE;
    this.graze = 0;   // seconds left with its head down
  }

  buildModel() {
    const coat = 0x9a6a3e, belly = 0xe6d6bc, dark = 0x3a2616, nose = 0x1c1410, antler = 0xd8c8a4;
    this.part(0.42, 0.42, 0.86, coat, 0, 0.88, 0.04);          // body
    this.part(0.34, 0.1, 0.7, belly, 0, 0.67, 0.04);           // pale belly
    this.part(0.14, 0.14, 0.08, belly, 0, 1.0, 0.5);           // the white scut
    // the head and neck: one piece, hinged at the shoulder so it can drop to graze
    this.neck = this.part(0.18, 0.5, 0.18, coat, 0, 0, 0);
    const add = (w, h, d, c, x, y, z) => { const m = this.part(w, h, d, c, x, y, z); this.group.remove(m); this.neck.add(m); return m; };
    this.neck.geometry = this.neck.geometry.clone();
    this.neck.geometry.translate(0, 0.25, 0);
    this.neck.position.set(0, 1.0, -0.34);
    this.neck.rotation.x = -0.35;   // (leaning forward: -z is its front)
    add(0.26, 0.24, 0.34, coat, 0, 0.56, -0.1);                // head
    add(0.16, 0.14, 0.14, dark, 0, 0.5, -0.32);                // muzzle
    add(0.06, 0.05, 0.03, nose, 0, 0.54, -0.4);
    add(0.05, 0.05, 0.02, nose, -0.1, 0.62, -0.24);            // eyes
    add(0.05, 0.05, 0.02, nose, 0.1, 0.62, -0.24);
    add(0.06, 0.16, 0.1, coat, -0.16, 0.72, 0);                // ears
    add(0.06, 0.16, 0.1, coat, 0.16, 0.72, 0);
    // (built before the constructor's own lines run: so decided here)
    this.stag = Math.random() < 0.45;
    this.antlers = [];
    if (this.stag) {
      for (const s of [-1, 1]) {
        this.antlers.push(add(0.05, 0.3, 0.05, antler, s * 0.1, 0.84, 0.02), add(0.05, 0.05, 0.2, antler, s * 0.1, 0.92, -0.06),
          add(0.05, 0.16, 0.05, antler, s * 0.14, 1.02, 0.06), add(0.14, 0.05, 0.05, antler, s * 0.18, 0.84, 0.02));
      }
    }
    this.quadLegs(coat, 0.1, 0.62, 0.13, 0.3, 0.62);
  }

  // still for a sneak, an apple held out, or one it knows
  calm(player) {
    return player.sneaking || this.persistent || this.leash || player.heldStack?.()?.id === I.APPLE;
  }

  think(dt, player, playerDist) {
    this.graze = Math.max(0, this.graze - dt);
    // shy: off at a bound when you come close
    const scare = player.mode === GAMEMODE_CREATIVE ? 4 : 9;
    if (!player.dead && playerDist < scare && !this.calm(player)) {
      if (this.state !== 'flee') this.fx?.sound('deer', { vol: 0.5, pos: this, pitch: 1.3 });
      this.state = 'flee';
      this.stateTime = 2.5;
      this.moving = true;
      this.graze = 0;
      this.face(player.x, player.z, true);
      // (the herd goes with it)
      for (const m of this.fx?.mobs() ?? []) {
        if (m !== this && m.kind === 'deer' && !m.dead && m.state !== 'flee' && this.dist(m) < 8 && !m.calm(player)) {
          m.state = 'flee'; m.stateTime = 2.5; m.moving = true; m.face(player.x, player.z, true);
        }
      }
      return;
    }
    super.think(dt, player, playerDist);
    // stood still: now and then lower its head to graze
    if (!this.moving && this.state === 'idle' && this.graze <= 0 && Math.random() < dt * 0.4) this.graze = 2 + Math.random() * 3;
    if (this.moving) this.graze = 0;
  }

  // a startled bound: a hop as it runs
  update(dt, player) {
    super.update(dt, player);
    if (this.dead || this.dying !== undefined) return;
    if (this.state === 'flee' && this.onGround && Math.random() < dt * 2.5) this.vy = Math.max(this.vy, 5.5);
  }

  animate(dt) {
    super.animate(dt);
    for (const a of this.antlers) a.visible = !this.baby;   // (a fawn grows them)
    const want = this.graze > 0 ? -1.9 : this.state === 'flee' ? -0.1 : -0.35;
    this.neck.rotation.x += (want - this.neck.rotation.x) * Math.min(1, dt * 6);
  }

  onDeath() {
    const drops = [{ id: I.VENISON_RAW, count: this.baby ? 0 : 1 + ((Math.random() * 2) | 0) }];
    if (Math.random() < 0.4) drops.push({ id: I.LEATHER, count: 1 });
    this.dropFn?.(drops);
  }
}

// ---------- fireflies ----------

export class Firefly extends Mob {
  constructor(scene, world, x, y, z) {
    super(scene, world, x, y, z);
    this.kind = 'firefly';
    this.flier = true;
    this.hostile = false;
    this.countsForCap = false;
    this.moving = true;
    this.w = 0.25; this.h = 0.2;
    this.health = 1;
    this.speed = 0.9;
    this.fleeSpeed = 3;
    this.knockScale = 2;
    this.hurtSound = 'moth';
    this.home = { x, y, z };
    this.blink = Math.random() * 4;   // seconds to its next flash
    this.lit = 0;                     // the glow of the flash, fading
  }

  buildModel() {
    this.part(0.08, 0.07, 0.16, 0x2a2018, 0, 0.1, 0);                 // body
    this.part(0.12, 0.02, 0.12, 0x6a4a30, 0, 0.14, 0.01);             // wing cases
    this.lamp = this.glowPart(0.09, 0.08, 0.09, 0xd8ff60, 0, 0.09, 0.1, 1);   // the lantern on its tail
    this.wings = [-1, 1].map((s) => {
      const w = this.part(0.14, 0.02, 0.1, 0xd0dcd8, s * 0.04, 0.15, 0);
      w.geometry = w.geometry.clone(); w.geometry.translate(s * 0.07, 0, 0);
      return w;
    });
  }

  think(dt) {
    this.stateTime -= dt;
    this.moving = true;
    // day comes: off into the grass (gone)
    if (dayLevel(this.world) > 0.6 && !this.persistent) { this.kill(); return; }
    if (this.state === 'flee' && this.stateTime > 0) { this.targetVy = 1.5; return; }
    if (this.stateTime <= 0) {
      // slow, aimless drifting a block or two over the grass, never far from home
      this.state = 'wander';
      this.stateTime = 0.8 + Math.random() * 2;
      const hx = this.home.x - this.x, hz = this.home.z - this.z;
      this.targetYaw = Math.hypot(hx, hz) > 5 ? Math.atan2(-hx, -hz) : this.yaw + (Math.random() - 0.5) * 2.5;
      let g = Math.floor(this.y);
      const bx = Math.floor(this.x), bz = Math.floor(this.z);
      while (g > 1 && g > this.y - 12 && this.world.getBlockW(bx, g, bz) === B.AIR) g--;
      const want = g + 1.4 + Math.random() * 2.2;
      this.targetVy = clamp((want - this.y) * 0.7, -1, 1);
    }
  }

  // a glass jar catches it
  interact(player, held) {
    if (held?.id !== I.GLASS_JAR) return false;
    if (player.mode !== GAMEMODE_CREATIVE) player.consumeHeld(1);
    if (player.give(B.FIREFLY_JAR, 1) > 0) this.dropFn?.([{ id: B.FIREFLY_JAR, count: 1 }]);
    player.events?.dispatchEvent(new CustomEvent('inventory'));
    this.fx?.sound?.('pickup', { pos: this });
    this.kill();
    return true;
  }

  damage(amount, source) {
    const hit = super.damage(amount, source);
    if (hit && !this.dead) { this.state = 'flee'; this.stateTime = 1.5; }
    return hit;
  }

  animate(dt) {
    const flap = Math.sin(this.age * 30) * 0.7;
    this.wings[0].rotation.z = flap;
    this.wings[1].rotation.z = -flap;
    // a slow pulse of light, then dark for a while
    this.blink -= dt;
    if (this.blink <= 0) { this.lit = 1; this.blink = 1.2 + Math.random() * 2.8; }
    this.lit = Math.max(0, this.lit - dt * 1.4);
    const s = 0.35 + this.lit * 0.9;
    this.lamp.scale.set(s, s, s);
    this.lamp.visible = this.lit > 0.05;
  }

  onDeath() {}
}

// ---------- the shade ----------

const SHADE_REACH = 1.7;

export class Shade extends Mob {
  constructor(scene, world, x, y, z) {
    super(scene, world, x, y, z);
    this.kind = 'shade';
    this.hostile = true;
    this.w = 0.6; this.h = 2.1;
    this.health = 16;
    this.speed = 1.3;
    this.fleeSpeed = 3.3;
    this.attackCooldown = 0;
    this.ambientSound = 'shade'; this.hurtSound = 'shade';
    this.knockScale = 1.4;
    this.shy = 0;       // seconds it keeps backing off after the light's gone
    this.wither = 0;
  }

  buildModel() {
    const body = 0x120e16, edge = 0x221a2a, eye = 0xcfe0ff;
    this.part(0.46, 0.9, 0.3, body, 0, 1.3, 0);                // a long, narrow body
    this.part(0.4, 0.42, 0.38, body, 0, 1.98, 0);              // hooded head
    this.part(0.5, 0.08, 0.42, edge, 0, 2.2, 0.02);            // the hood's brim
    this.glowPart(0.09, 0.05, 0.02, eye, -0.1, 2.0, -0.2, 1);  // pale, slitted eyes
    this.glowPart(0.09, 0.05, 0.02, eye, 0.1, 2.0, -0.2, 1);
    // long arms that hang to the knee
    this.arms = [-1, 1].map((s) => {
      const a = this.part(0.12, 0.95, 0.12, body, s * 0.31, 0, 0);
      a.geometry = a.geometry.clone(); a.geometry.translate(0, -0.47, 0);
      a.position.set(s * 0.31, 1.7, 0);
      return a;
    });
    // ragged trailing hem, no feet: it doesn't so much walk as drift
    this.hem = [];
    for (let i = 0; i < 5; i++) {
      const x = -0.2 + i * 0.1, h = 0.5 + ((i * 37) % 5) * 0.08;
      this.hem.push(this.part(0.09, h, 0.26, i % 2 ? body : edge, x, 0.85 - h / 2, 0));
    }
  }

  // light it can't abide: held up near it, or a lamp's glow where it stands
  lightHere() {
    return this.world.getBlockLightW(Math.floor(this.x), Math.floor(this.y + 1), Math.floor(this.z));
  }

  think(dt, player, playerDist) {
    this.attackCooldown = Math.max(0, this.attackCooldown - dt);
    // dawn unmakes it
    if (dayLevel(this.world) > 0.55 && this.world.getSkyW(Math.floor(this.x), Math.floor(this.y + 1), Math.floor(this.z)) >= 12) {
      this.fx?.sound('shade', { vol: 0.6, pos: this, pitch: 0.7 });
      this.kill();
      return;
    }
    // lamplight withers it
    const lit = this.lightHere();
    if (lit >= 9) {
      this.wither -= dt;
      if (this.wither <= 0) { this.wither = 1; this.hurtCooldown = 0; this.damage(1, null); }
      if (this.dead || this.dying !== undefined) return;
    }
    // a light in your hand drives it back
    const held = !player.dead && playerDist < 9 && holdsLight(player);
    if (held || lit >= 9) this.shy = 2.5;
    else this.shy = Math.max(0, this.shy - dt);
    if (this.shy > 0) {
      this.state = 'flee';
      this.moving = true;
      if (playerDist < 14) this.steer(player, -1);
      else if (this.stateTime <= 0) { this.targetYaw = Math.random() * Math.PI * 2; this.stateTime = 1.5; }
      this.stateTime -= dt;
      return;
    }
    if (this.state === 'flee') { this.state = 'idle'; this.stateTime = 1; }
    if (!this.senses(player, 20, dt)) {
      this.loseTarget();
      super.think(dt, player, playerDist);
      return;
    }
    this.state = 'chase';
    this.moving = true;
    this.steer(player, 1);
    if (this.dist3(player) < SHADE_REACH && this.attackCooldown <= 0 && this.meleeHit(player, 4, 'shade')) {
      this.attackCooldown = 1.2;
      this.fx?.sound('shade', { vol: 0.8, pos: this, pitch: 1.2 });
    }
  }

  animate() {
    const t = this.age;
    const reach = this.state === 'chase' ? 1.1 : 0.15;
    this.arms[0].rotation.x = -reach + Math.sin(t * 2.1) * 0.08;
    this.arms[1].rotation.x = -reach + Math.sin(t * 2.1 + 1) * 0.08;
    for (let i = 0; i < this.hem.length; i++) this.hem[i].rotation.x = Math.sin(t * 3 + i) * 0.12;
  }

  onDeath() {
    if (Math.random() < 0.65) this.dropFn?.([{ id: I.DUSK_SHARD, count: 1 }]);
  }
}
