// The overworld's wilder things.
//
//   Deer     shy woodland grazers. They bolt the moment you come near,
//            unless you creep up (sneak) or hold out an apple; fed apples
//            they settle down and breed like farm animals. Stags carry
//            antlers. Venison, and now and then a hide.
//   Firefly  a little glowing beetle that blinks over grass, swamp and
//            riverbank on warm nights. Harmless; catch one in a glass jar
//            for a firefly jar, a soft green-gold light.
//   Hare     quick and nervous, it runs from you in zig-zag bounds
//   Owl      dozes in the treetops by day, glides between them at night
//   Heron    wades the shallows of rivers and swamps, spearing fish
//   Shade    a thin shadow that walks at night. It shuns light: a torch in
//            your hand drives it back, lamplight withers it, and dawn
//            unmakes it. Leaves a dusk shard.

import * as THREE from 'three';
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
// a bolting animal that runs into a tree or a wall swerves off along it
function swerve(mob, dt) {
  mob.swerveT = Math.max(0, (mob.swerveT ?? 0) - dt);
  if (mob.state !== 'flee' || !mob.lastHitWall || mob.swerveT > 0) return;
  mob.swerveT = 0.6;
  mob.targetYaw = mob.yaw + (Math.random() < 0.5 ? -1 : 1) * Math.PI / 2;
  mob.yaw = mob.targetYaw;   // (at once: it's in a hurry)
}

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
    // (built before the constructor's own lines run: so decided here; the
    // antlers are always made, and shown on a grown stag)
    this.stag = Math.random() < 0.45;
    // (in a group of their own: they merge into one draw, and show or hide together)
    this.antlers = new THREE.Group();
    this.neck.add(this.antlers);
    for (const s of [-1, 1]) {
      for (const b of [[0.05, 0.3, 0.05, s * 0.1, 0.84, 0.02], [0.05, 0.05, 0.2, s * 0.1, 0.92, -0.06], [0.05, 0.16, 0.05, s * 0.14, 1.02, 0.06], [0.14, 0.05, 0.05, s * 0.18, 0.84, 0.02]]) {
        const m = this.part(b[0], b[1], b[2], antler, b[3], b[4], b[5]);
        this.group.remove(m); this.antlers.add(m);
      }
    }
    this.quadLegs(coat, 0.1, 0.62, 0.13, 0.3, 0.62);
  }

  // a kept stag keeps its antlers (entities/entityManager.js)
  saveExtra() { return { stag: this.stag }; }
  loadExtra(e) { if (typeof e?.stag === 'boolean') this.stag = e.stag; }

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
      if (!(this.swerveT > 0)) this.face(player.x, player.z, true);   // (unless it's swerving round something)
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
    swerve(this, dt);
    if (this.state === 'flee' && this.onGround && Math.random() < dt * 2.5) this.vy = Math.max(this.vy, 5.5);
  }

  animate(dt) {
    super.animate(dt);
    this.antlers.visible = this.stag && !this.baby;   // (a fawn grows them)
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
    this.noShadow = true;   // (it is one)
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
    this.chase(dt, player);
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

// ---------- hares ----------

const SNOWY_GROUND = new Set([B.SNOWY_GRASS, B.SNOW_BLOCK, B.SNOW_LAYER]);

//   Hare  quick, nervous, and all legs. It nibbles about the meadows and
//         the snowfields (white in the snow) and runs from you in long
//         zig-zag bounds; foxes hunt them. Wild only: they don't breed.
export class Hare extends Animal {
  constructor(scene, world, x, y, z) {
    super(scene, world, x, y, z);
    this.w = 0.4; this.h = 0.5; this.health = 3; this.speed = 1.1; this.fleeSpeed = 6.2; this.kind = 'hare';
    this.hurtSound = 'hare';
    this.jink = 0;
  }

  buildModel() {
    // a snowfield hare is white (the ground under it, as it's made)
    const snow = SNOWY_GROUND.has(this.world.getBlockW(Math.floor(this.x), Math.floor(this.y) - 1, Math.floor(this.z)))
      || SNOWY_GROUND.has(this.world.getBlockW(Math.floor(this.x), Math.floor(this.y), Math.floor(this.z)));
    this.white = snow;
    const fur = snow ? 0xeeeef0 : 0x8a6a48, pale = snow ? 0xffffff : 0xd8c8b0, dark = 0x1a1410, tip = snow ? 0x2a2a2a : 0x4a3424;
    this.part(0.26, 0.24, 0.42, fur, 0, 0.3, 0.04);           // body
    this.part(0.22, 0.12, 0.3, pale, 0, 0.2, 0.06);           // belly
    this.part(0.2, 0.2, 0.22, fur, 0, 0.44, -0.2);            // head
    this.part(0.04, 0.04, 0.02, dark, -0.07, 0.48, -0.31);    // eyes
    this.part(0.04, 0.04, 0.02, dark, 0.07, 0.48, -0.31);
    this.part(0.05, 0.03, 0.02, 0xd89a9a, 0, 0.42, -0.31);    // nose
    this.ears = [-1, 1].map((s) => {
      const e = this.part(0.06, 0.3, 0.04, fur, s * 0.06, 0, -0.18);
      e.geometry = e.geometry.clone(); e.geometry.translate(0, 0.15, 0);
      e.position.set(s * 0.06, 0.52, -0.18);
      this.part(0.06, 0.06, 0.042, tip, s * 0.06, 0.8, -0.18);   // black tips
      return e;
    });
    this.part(0.1, 0.1, 0.08, pale, 0, 0.34, 0.28);           // scut
    this.quadLegs(fur, 0.07, 0.18, 0.08, 0.15, 0.18);
  }

  think(dt, player, playerDist) {
    // bolt from people who aren't creeping, and from foxes
    const fox = this.nearest((m) => m.kind === 'fox' && !m.tamed, 7);
    const scared = (!player.dead && player.mode !== GAMEMODE_CREATIVE && playerDist < 7 && !player.sneaking) ? player : fox;
    if (scared) {
      this.state = 'flee';
      this.stateTime = 2;
      this.moving = true;
      this.jink -= dt;
      if (this.jink <= 0 && !(this.swerveT > 0)) {
        // run away, but in jinks: hard to follow, harder to catch
        this.jink = 0.35 + Math.random() * 0.3;
        this.face(scared.x, scared.z, true);
        this.targetYaw += (Math.random() < 0.5 ? -1 : 1) * (0.5 + Math.random() * 0.6);
      }
      return;
    }
    super.think(dt, player, playerDist);
  }

  update(dt, player) {
    super.update(dt, player);
    if (this.dead || this.dying !== undefined) return;
    swerve(this, dt);
    // it goes everywhere in hops
    if (this.moving && this.onGround) this.vy = Math.max(this.vy, this.state === 'flee' ? 5 : 3.6);
  }

  animate(dt) {
    super.animate(dt);
    const up = this.state === 'flee' ? -0.7 : -0.1 + Math.sin(this.age * 1.3) * 0.12;
    this.ears[0].rotation.x = up; this.ears[1].rotation.x = up;
  }

  onDeath() {
    this.dropFn?.([{ id: I.HARE_RAW, count: 1 }, ...(Math.random() < 0.3 ? [{ id: I.LEATHER, count: 1 }] : [])]);
  }
}

// ---------- owls ----------

const PERCHES = new Set([B.OAK_LEAVES, B.BIRCH_LEAVES, B.SPRUCE_LEAVES, B.OAK_LOG, B.BIRCH_LOG, B.SPRUCE_LOG, B.OAK_FENCE, B.BIRCH_FENCE, B.SPRUCE_FENCE]);

//   Owl  sits up in the treetops. By day it dozes on its perch; at night it
//        wakes, hoots, turns its head right round, and glides from tree to
//        tree. Come close and it's off to another. Drops a feather or two.
export class Owl extends Mob {
  constructor(scene, world, x, y, z) {
    super(scene, world, x, y, z);
    this.kind = 'owl';
    this.flier = true;
    this.countsForCap = false;
    this.w = 0.4; this.h = 0.55;
    this.health = 4;
    this.speed = 3.4; this.fleeSpeed = 4.4;
    this.knockScale = 2;
    this.hurtSound = 'owl';
    this.perch = null;      // the spot it's sitting on, or flying to
    this.perched = false;
    this.restless = 4 + Math.random() * 12;   // seconds to its next flight (at night)
    this.look = 0; this.lookT = 0;
  }

  buildModel() {
    const feather = 0x8a6a4a, pale = 0xd8c8a8, dark = 0x3a2a1c;
    this.part(0.34, 0.36, 0.3, feather, 0, 0.24, 0.02);             // body
    this.part(0.26, 0.24, 0.06, pale, 0, 0.22, -0.13);              // speckled breast
    this.head = this.part(0.32, 0.26, 0.28, feather, 0, 0, 0);
    this.head.geometry = this.head.geometry.clone();
    this.head.position.set(0, 0.54, 0);
    const add = (w, h, d, c, x, y, z, glow) => { const m = glow ? this.glowPart(w, h, d, c, x, y, z, glow) : this.part(w, h, d, c, x, y, z); this.group.remove(m); this.head.add(m); return m; };
    add(0.24, 0.16, 0.02, pale, 0, -0.01, -0.145);                  // the facial disc
    this.eyes = [add(0.07, 0.07, 0.02, 0xf0b020, -0.06, 0.01, -0.155, 0.7), add(0.07, 0.07, 0.02, 0xf0b020, 0.06, 0.01, -0.155, 0.7)];
    this.lids = [add(0.08, 0.08, 0.02, feather, -0.06, 0.01, -0.16), add(0.08, 0.08, 0.02, feather, 0.06, 0.01, -0.16)];
    add(0.04, 0.06, 0.04, 0x40342a, 0, -0.05, -0.16);               // beak
    add(0.06, 0.08, 0.06, feather, -0.11, 0.16, 0);                 // ear tufts
    add(0.06, 0.08, 0.06, feather, 0.11, 0.16, 0);
    this.wings = [-1, 1].map((s) => {
      const w = this.part(0.06, 0.3, 0.26, dark, s * 0.18, 0.26, 0.04);
      w.geometry = w.geometry.clone(); w.geometry.translate(0, -0.12, 0);
      w.position.set(s * 0.18, 0.38, 0.04);
      return w;
    });
    this.part(0.04, 0.06, 0.04, 0x5a4a30, -0.07, 0.03, -0.02);      // talons
    this.part(0.04, 0.06, 0.04, 0x5a4a30, 0.07, 0.03, -0.02);
  }

  // a treetop (or a fence post) within reach, with room to sit
  findPerch(range = 14) {
    const w = this.world;
    for (let i = 0; i < 14; i++) {
      const bx = Math.floor(this.x + (Math.random() - 0.5) * 2 * range), bz = Math.floor(this.z + (Math.random() - 0.5) * 2 * range);
      if (Math.hypot(bx + 0.5 - this.x, bz + 0.5 - this.z) < 3) continue;
      let y = Math.floor(this.y) + 10;
      while (y > this.y - 14 && w.getBlockW(bx, y, bz) === B.AIR) y--;
      const top = w.getBlockW(bx, y, bz);
      if (!PERCHES.has(top) || w.getBlockW(bx, y + 1, bz) !== B.AIR || w.getBlockW(bx, y + 2, bz) !== B.AIR) continue;
      return { x: bx + 0.5, y: y + (top === B.OAK_FENCE || top === B.BIRCH_FENCE || top === B.SPRUCE_FENCE ? 1.5 : 1), z: bz + 0.5 };   // (a fence post stands half a block proud)
    }
    return null;
  }

  think(dt, player, playerDist) {
    const night = dayLevel(this.world) < 0.35;
    // startled: off to another tree
    const close = !player.dead && playerDist < (night ? 5 : 3) && !player.sneaking && player.mode !== GAMEMODE_CREATIVE;
    if (this.perched) {
      this.moving = false;
      this.vx = this.vz = 0; this.targetVy = 0;
      // (the perch cut down under it)
      const under = this.world.getBlockW(Math.floor(this.x), Math.floor(this.y - 0.6), Math.floor(this.z));
      if (night) this.restless -= dt;
      if (!close && PERCHES.has(under) && this.restless > 0) return;
      this.perched = false;
      this.perch = this.findPerch(close ? 20 : 14);
      this.restless = 8 + Math.random() * 20;
      if (night || close) this.fx?.sound('owl', { vol: 0.6, pos: this });
      if (!this.perch) { this.state = 'wander'; this.stateTime = 2; }
    }
    this.moving = true;
    if (!this.perch) {
      // fly about a little, looking
      this.stateTime -= dt;
      // (about eight blocks up: not climbing for ever over open country)
      let g = Math.floor(this.y);
      while (g > 1 && g > this.y - 24 && this.world.getBlockW(Math.floor(this.x), g, Math.floor(this.z)) === B.AIR) g--;
      this.targetVy = clamp((g + 8 - this.y) * 0.5, -1.5, 1.5);
      if (this.stateTime <= 0) { this.perch = this.findPerch(18); this.stateTime = 2; this.targetYaw = this.yaw + (Math.random() - 0.5) * 2; }
      return;
    }
    // (one it can't get to, through the branches: try another)
    this.seeking = (this.seeking ?? 0) + dt;
    if (this.seeking > 12) { this.seeking = 0; this.perch = this.findPerch(18); return; }
    const dx = this.perch.x - this.x, dz = this.perch.z - this.z, d = Math.hypot(dx, dz);
    this.targetYaw = Math.atan2(-dx, -dz);
    // glide high, then drop on to it
    const wantY = d > 3 ? Math.max(this.perch.y + 1.5, this.y) : this.perch.y + 0.05;
    this.targetVy = clamp((wantY - this.y) * 2, -3, 3);
    this.hurry = d > 4;
    if (d < 0.5 && Math.abs(this.y - this.perch.y) < 0.4) {
      if (this.world.getBlockW(Math.floor(this.perch.x), Math.floor(this.perch.y), Math.floor(this.perch.z)) !== B.AIR) { this.perch = null; return; }
      this.x = this.perch.x; this.z = this.perch.z; this.y = this.perch.y;
      this.vx = this.vz = this.vy = 0;
      this.perched = true;
      this.moving = false;
      this.seeking = 0;
    } else if (this.lastHitWall) {
      this.targetVy = 3;   // (over the branch in the way)
    }
  }

  animate(dt) {
    const night = dayLevel(this.world) < 0.35;
    if (this.perched) {
      this.wings[0].rotation.z = 0; this.wings[1].rotation.z = 0;
      // and now and then turns its head right round
      this.lookT -= dt;
      if (this.lookT <= 0) { this.lookT = 1.5 + Math.random() * 4; this.look = (Math.random() - 0.5) * (night ? 4 : 1); }
      this.head.rotation.y += (this.look - this.head.rotation.y) * Math.min(1, dt * 5);
    } else {
      const flap = Math.sin(this.age * 14) * 1.1;
      this.wings[0].rotation.z = -0.4 - flap; this.wings[1].rotation.z = 0.4 + flap;
      this.head.rotation.y *= 0.9;
    }
    // asleep by day: eyes shut
    const asleep = this.perched && !night;
    for (const l of this.lids) l.visible = asleep;
    for (const e of this.eyes) e.visible = !asleep;
  }

  damage(amount, source) {
    const hit = super.damage(amount, source);
    if (hit && !this.dead) { this.perched = false; this.perch = this.findPerch(20); }
    return hit;
  }

  onDeath() {
    this.dropFn?.([{ id: I.FEATHER, count: 1 + ((Math.random() * 2) | 0) }]);
  }
}

// ---------- herons ----------

//   Heron  a tall grey wader of the rivers and swamps. It stands stock-still
//          in the shallows, and when a fish comes by, its neck shoots down
//          and the fish is gone. Startle it and it flaps off low over the
//          water to fish somewhere quieter. Feathers.
export class Heron extends Animal {
  constructor(scene, world, x, y, z) {
    super(scene, world, x, y, z);
    this.kind = 'heron';
    this.w = 0.5; this.h = 1.4; this.health = 6; this.speed = 1.0; this.fleeSpeed = 4.5;
    this.sinks = true;          // (it wades on the bottom; it doesn't bob up)
    this.likesWater = true;     // (it walks into the shallows: Mob.avoidHazards turns others back)
    this.hurtSound = 'heron'; this.ambientSound = null;
    this.strike = 0;            // the stab: 1 down to 0
    this.fishT = 2 + Math.random() * 4;
    this.flight = 0;            // seconds of flying left
    this.caught = 0;
  }

  buildModel() {
    const grey = 0x8a929a, pale = 0xd8dce0, dark = 0x2a2e34, beak = 0xd8a030;
    this.part(0.32, 0.3, 0.6, grey, 0, 0.92, 0.05);                 // body
    this.part(0.26, 0.12, 0.3, dark, 0, 0.98, 0.38);                // tail
    // the long neck and head: hinged at the shoulder, for the stab
    this.neck = this.part(0.1, 0.48, 0.1, pale, 0, 0, 0);
    this.neck.geometry = this.neck.geometry.clone();
    this.neck.geometry.translate(0, 0.24, 0);
    this.neck.position.set(0, 1.02, -0.2);
    const add = (w, h, d, c, x, y, z) => { const m = this.part(w, h, d, c, x, y, z); this.group.remove(m); this.neck.add(m); return m; };
    add(0.14, 0.13, 0.2, pale, 0, 0.5, -0.03);                      // head
    add(0.05, 0.05, 0.28, beak, 0, 0.48, -0.25);                    // dagger beak
    add(0.04, 0.04, 0.2, dark, 0, 0.56, 0.14);                      // the black crest
    add(0.03, 0.03, 0.02, 0x111111, -0.07, 0.52, -0.08);
    add(0.03, 0.03, 0.02, 0x111111, 0.07, 0.52, -0.08);
    this.wings = [-1, 1].map((s) => {
      const w = this.part(0.04, 0.26, 0.52, grey, s * 0.17, 0, 0.06);
      w.geometry = w.geometry.clone(); w.geometry.translate(0, -0.1, 0);
      w.position.set(s * 0.17, 1.04, 0.06);
      return w;
    });
    // stilt legs
    this.legs = [-1, 1].map((s) => {
      const l = this.part(0.05, 0.78, 0.05, 0x5a5040, s * 0.08, 0, 0.05);
      l.geometry = l.geometry.clone(); l.geometry.translate(0, -0.39, 0);
      l.position.set(s * 0.08, 0.78, 0.05);
      return l;
    });
  }

  think(dt, player, playerDist) {
    // in the air: off low over the water, then down again
    if (this.flight > 0) {
      this.flight -= dt;
      this.moving = true;
      this.state = 'flee';
      if (this.lastHitWall) this.targetYaw = this.yaw + Math.PI / 2;
      let g = Math.floor(this.y);
      while (g > 1 && g > this.y - 12 && this.world.getBlockW(Math.floor(this.x), g, Math.floor(this.z)) === B.AIR) g--;
      this.targetVy = this.flight > 1 ? clamp((g + 4 - this.y) * 1.2, -2, 3) : -1.5;
      if (this.flight <= 0 || (this.flight < 1 && this.onGround)) { this.flight = 0; this.flier = false; this.state = 'idle'; this.stateTime = 2; this.moving = false; }
      return;
    }
    // startled: up and away
    if (!player.dead && player.mode !== GAMEMODE_CREATIVE && playerDist < 7 && !player.sneaking) {
      this.takeOff(player);
      return;
    }
    // fishing: stock-still, then the stab
    this.fishT -= dt;
    if (this.fishT <= 0) {
      this.fishT = 3 + Math.random() * 5;
      const fish = this.nearest((m) => m.kind === 'fish' && Math.abs(m.y - this.y) < 1.5, 2.8);
      if (fish) {
        this.face(fish.x, fish.z);
        this.strike = 1;
        this.fx?.sound('splash', { vol: 0.4, pos: fish });
        fish.kill();
        this.caught++;
      }
    }
    const wading = this.inWater;
    // out of the water it walks back in (or about); in it, it barely moves
    if (wading && this.state !== 'flee') {
      this.stateTime -= dt;
      if (this.stateTime <= 0) {
        this.stateTime = 4 + Math.random() * 6;
        this.moving = Math.random() < 0.3;
        this.targetYaw = this.yaw + (Math.random() - 0.5) * 2;
      } else if (this.stateTime < 3.5) this.moving = false;
      return;
    }
    // on land: back to the shallows, if there are some near
    if (!wading && this.state !== 'flee') {
      this.lookT = (this.lookT ?? 0) - dt;
      if (this.lookT <= 0) {
        this.lookT = 3;
        this.water = this.findShallows();
      }
      if (this.water && Math.hypot(this.water.x - this.x, this.water.z - this.z) > 0.6) {
        this.face(this.water.x, this.water.z);
        this.moving = true;
        this.state = 'wander';
        this.stateTime = 1;
        return;
      }
    }
    super.think(dt, player, playerDist);
  }

  // water a block deep (to stand in) within ten blocks
  findShallows() {
    const w = this.world;
    for (let i = 0; i < 16; i++) {
      const bx = Math.floor(this.x + (Math.random() - 0.5) * 20), bz = Math.floor(this.z + (Math.random() - 0.5) * 20);
      for (let y = Math.floor(this.y) + 2; y >= Math.floor(this.y) - 3; y--) {
        if (w.getBlockW(bx, y, bz) !== B.WATER) continue;
        if (w.getBlockW(bx, y + 1, bz) === B.AIR && w.getBlockW(bx, y - 1, bz) !== B.WATER) return { x: bx + 0.5, z: bz + 0.5 };
        break;
      }
    }
    return null;
  }

  takeOff(from) {
    this.flier = true;
    this.flight = 4 + Math.random() * 2;
    this.face(from.x, from.z, true);
    this.vy = 4;
    this.fx?.sound('heron', { vol: 0.8, pos: this });
  }

  damage(amount, source) {
    const hit = super.damage(amount, source);
    if (hit && !this.dead && this.flight <= 0) this.takeOff(source ?? this);
    return hit;
  }

  animate(dt) {
    const flying = this.flight > 0;
    // legs tucked back in flight, a slow walk otherwise
    if (flying) { this.legs[0].rotation.x = this.legs[1].rotation.x = 1.3; }
    else { const sw = Math.sin(this.walkPhase) * (this.moving ? 0.5 : 0); this.legs[0].rotation.x = sw; this.legs[1].rotation.x = -sw; }
    const flap = flying ? Math.sin(this.age * 9) * 1.2 : 0;
    this.wings[0].rotation.z = flying ? -1.2 - flap : 0;
    this.wings[1].rotation.z = flying ? 1.2 + flap : 0;
    // the neck: drawn back in an S while it waits, a stab down at a fish, stretched out in flight
    this.strike = Math.max(0, this.strike - dt * 2.5);
    const want = flying ? -1.3 : this.strike > 0.5 ? -1.6 : -0.1 + Math.sin(this.age * 0.7) * 0.05;
    this.neck.rotation.x += (want - this.neck.rotation.x) * Math.min(1, dt * (this.strike > 0 ? 20 : 4));
  }

  onDeath() {
    this.dropFn?.([{ id: I.FEATHER, count: 1 + ((Math.random() * 2) | 0) }]);
  }
}
