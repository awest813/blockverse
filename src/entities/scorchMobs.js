// The Scorchlands' own monsters.
//
//   Skeleton Knight  armoured bones with a sword and a shield. The shield
//                    turns blows and arrows from the front; it drops while
//                    the knight swings, and enough battering knocks it aside.
//   Slag Brute       a lumbering heap of cooled slag on the wastes. Slow,
//                    hard to hurt and hard to shift; it raises both fists
//                    and slams the ground, throwing you clear.
//   Ash Drake, Scorch Dragon, Cinder Wisp  (fliers: below)
//   Ember Moth       harmless glowing moths that flutter over lava and vents
//   Cinder Boar      the burnt forests' game: grazes, but hit one and the
//                    whole sounder charges you
//   Cinder Hound, Ember Whelp  (pets: at the end)

import { Mob } from './mob.js';
import { Zombie } from './mobs.js';
import { I } from '../items/itemIds.js';
import { B, isSolid } from '../blocks/blocks.js';
import { Animal, Dog, PET_CLASSES } from './animals.js';
import { makeStack } from '../items/items.js';
import { GAMEMODE_CREATIVE } from '../core/constants.js';

const GUARD_ARC = 0.45;     // cos of the half-angle the shield covers (about 63 degrees)
const GUARD_BREAK = 10;     // damage soaked before the shield is knocked aside
const SWING_TIME = 0.45;    // the wind-up of a sword stroke (the shield is down)

export class SkeletonKnight extends Zombie {
  constructor(scene, world, x, y, z) {
    super(scene, world, x, y, z);
    this.kind = 'knight';
    this.ambientSound = 'skeleton';
    this.health = 28;
    this.speed = 1.1;
    this.fleeSpeed = 2.5;
    this.meleeDamage = 4;
    this.swing = 0;        // >0: a stroke coming
    this.guardDown = 0;    // >0: shield knocked aside
    this.soaked = 0;
  }

  // blackened bones in battered iron, a red plume, a sword and a kite shield
  buildModel() {
    const bone = 0x8a8478, iron = 0x3c3c42, ironD = 0x2a2a30, red = 0x8a1e16;
    this.part(0.5, 0.72, 0.3, iron, 0, 1.12, 0);                    // breastplate
    this.part(0.34, 0.12, 0.24, ironD, 0, 0.8, 0);                  // belt
    this.part(0.4, 0.4, 0.4, bone, 0, 1.72, 0);                     // skull
    this.part(0.46, 0.24, 0.46, iron, 0, 1.88, 0);                  // helm
    this.part(0.46, 0.06, 0.04, ironD, 0, 1.74, -0.23);             // visor bar
    this.glowPart(0.08, 0.06, 0.02, 0xff6a1a, -0.1, 1.68, -0.215);  // ember eyes
    this.glowPart(0.08, 0.06, 0.02, 0xff6a1a, 0.1, 1.68, -0.215);
    this.part(0.08, 0.22, 0.34, red, 0, 2.08, 0.04);                // plume
    this.part(0.12, 0.12, 0.6, bone, 0.32, 1.36, -0.24);            // sword arm
    this.sword = this.part(0.06, 0.06, 0.95, 0xb8b8c0, 0.32, 1.36, -0.82);
    this.part(0.22, 0.05, 0.05, 0x6a4a2a, 0.32, 1.36, -0.5);       // crossguard
    this.part(0.12, 0.12, 0.4, bone, -0.32, 1.3, -0.14);            // shield arm
    this.shield = this.part(0.5, 0.72, 0.06, 0x4a2c20, -0.26, 1.22, -0.4);
    this.emblem = this.part(0.14, 0.14, 0.02, 0xd8641a, -0.26, 1.3, -0.44);   // an ember on its face
    this.legs = [this.legPart(bone, -0.12), this.legPart(bone, 0.12)];
  }

  legPart(color, x) {
    const leg = this.part(0.12, 0.76, 0.12, color, x, 0.76, 0);
    leg.geometry = leg.geometry.clone();
    leg.geometry.translate(0, -0.38, 0);
    leg.position.y = 0.76;
    return leg;
  }

  // the shield covers the front, unless it's down
  guards(source) {
    if (!source || source.kind === 'explosion' || this.guardDown > 0 || this.swing > 0) return false;
    if (this.dead || this.dying !== undefined) return false;
    const dx = source.x - this.x, dz = source.z - this.z, d = Math.hypot(dx, dz) || 1;
    return (dx * -Math.sin(this.yaw) + dz * -Math.cos(this.yaw)) / d > GUARD_ARC;
  }

  damage(amount, source) {
    if (this.hurtCooldown > 0 || !this.guards(source)) return super.damage(amount, source);
    // turned on the shield: a clang, a shove, and the arm tires
    this.hurtCooldown = 0.3;
    this.fx?.sound('clang', { pos: this });
    this.fx?.spark?.(this.x - Math.sin(this.yaw) * 0.5, this.y + 1.2, this.z - Math.cos(this.yaw) * 0.5, 0xffd890, 6);
    const dx = this.x - source.x, dz = this.z - source.z, d = Math.hypot(dx, dz) || 1;
    this.vx += (dx / d) * 2.5;
    this.vz += (dz / d) * 2.5;
    this.soaked += amount;
    if (this.soaked >= this.guardBreak()) {
      this.soaked = 0;
      this.guardDown = 2.5;
      this.fx?.sound('shieldbreak', { pos: this });
    }
    return true;   // (a blow on the shield still lands: the swing is spent)
  }

  guardBreak() { return GUARD_BREAK; }

  think(dt, player, playerDist) {
    this.guardDown = Math.max(0, this.guardDown - dt);
    if (this.swing > 0) {
      // the stroke: it plants its feet, and the blow falls at the end
      this.swing -= dt;
      this.moving = false;
      this.steer(player, 1);
      if (this.swing <= 0) {
        this.attackCooldown = 1.2;
        if (this.dist3(player) < 2 * (this.reach ?? 1)) this.meleeHit(player, this.meleeDamage, this.kind);
        this.fx?.sound('sweep', { pos: this });
      }
      return;
    }
    // (a zombie's chase, but a stroke instead of a grab)
    const close = this.state === 'chase' && this.dist3(player) < 1.8 * (this.reach ?? 1);
    if (close && this.attackCooldown <= 0 && this.canSee(player)) {
      this.swing = SWING_TIME;
      return;
    }
    const cd = this.attackCooldown;
    this.attackCooldown = Infinity;   // (keeps the zombie's own grab from firing)
    super.think(dt, player, playerDist);
    this.attackCooldown = Math.max(0, cd - dt);
  }

  animate(dt) {
    super.animate(dt);
    // the sword rises for the stroke; the shield swings wide when knocked aside
    const raise = this.swing > 0 ? 1 - this.swing / SWING_TIME : 0;
    this.sword.position.y = 1.36 + raise * 0.5;
    this.sword.rotation.x = raise * 0.9;
    const open = this.guardDown > 0 || this.swing > 0;
    this.shield.position.x = open ? -0.48 : -0.26;
    this.shield.rotation.y = open ? -0.9 : 0;
    this.emblem.position.x = this.shield.position.x;
    this.emblem.rotation.y = this.shield.rotation.y;
  }

  // bones, and now and then a bit of its kit
  onDeath() {
    const drops = [{ id: I.BONE, count: 1 + ((Math.random() * 2) | 0) }];
    const r = Math.random();
    if (r < 0.12) drops.push(makeStack(I.IRON_INGOT, 1));
    else if (r < 0.16) drops.push(makeStack(I.GOLD_INGOT, 1));
    if (Math.random() < 0.03) {
      const sword = makeStack(I.IRON_SWORD, 1);
      if (sword.dur !== undefined) sword.dur = Math.max(1, Math.floor(sword.dur * (0.2 + Math.random() * 0.5)));
      drops.push(sword);
    }
    this.dropFn?.(drops);
  }
}

const SLAM_TIME = 0.8;      // a slag brute's fists going up before they fall
const SLAM_REACH = 2.7;

export class SlagBrute extends Zombie {
  constructor(scene, world, x, y, z) {
    super(scene, world, x, y, z);
    this.kind = 'slagbrute';
    this.ambientSound = 'slagbrute';
    this.undead = false;
    this.fireproof = true;     // (it was lava once)
    this.w = 1.1; this.h = 2.2;
    this.health = 40;
    this.speed = 0.7;
    this.fleeSpeed = 1.7;      // (its chase: you can walk away from it)
    this.meleeDamage = 6;
    this.knockScale = 0.25;    // a blow barely rocks it
    this.safeFall = 6;
    this.slam = 0;             // >0: fists up, coming down
  }

  makeBaby() { return this; }   // (never small)

  // a hunched heap of black glass, cracks glowing where it's still hot inside
  buildModel() {
    const slag = 0x3a3440, slagL = 0x544c5c, hot = 0xff6a20;
    this.part(1.0, 0.9, 0.7, slag, 0, 1.3, 0.05);               // chest
    this.part(0.8, 0.5, 0.6, slagL, 0, 1.85, 0.12);             // hunched shoulders
    this.part(0.46, 0.4, 0.44, slag, 0, 1.9, -0.28);            // head, low between them
    this.glowPart(0.1, 0.06, 0.02, 0xffb040, -0.11, 1.92, -0.51, 1);   // eyes
    this.glowPart(0.1, 0.06, 0.02, 0xffb040, 0.11, 1.92, -0.51, 1);
    this.glowPart(0.04, 0.5, 0.02, hot, -0.2, 1.3, -0.36, 0.8);   // cracks, still hot inside
    this.glowPart(0.3, 0.04, 0.02, hot, 0.12, 1.45, -0.36, 0.8);
    this.glowPart(0.04, 0.3, 0.02, hot, 0.26, 1.18, -0.36, 0.8);
    this.glowPart(0.02, 0.4, 0.3, hot, -0.51, 1.35, 0.1, 0.8);
    this.part(0.7, 0.3, 0.5, slagL, 0, 0.82, 0.05);             // hips
    // long arms ending in great fists (pivot at the shoulder)
    this.arms = [-1, 1].map((side) => {
      const a = this.part(0.3, 1.1, 0.3, slag, side * 0.62, 1.85, 0);
      a.geometry = a.geometry.clone();
      a.geometry.translate(0, -0.55, 0);
      a.position.y = 1.95;
      const fist = this.part(0.42, 0.4, 0.42, slagL, 0, -1.2, 0);
      this.group.remove(fist); a.add(fist);
      return a;
    });
    this.legs = [this.legPart(slag, -0.24), this.legPart(slag, 0.24)];
  }

  legPart(color, x) {
    const leg = this.part(0.34, 0.68, 0.36, color, x, 0.68, 0.05);
    leg.geometry = leg.geometry.clone();
    leg.geometry.translate(0, -0.34, 0);
    leg.position.y = 0.68;
    return leg;
  }

  // slag turns a good part of every blow
  damage(amount, source) {
    return super.damage(source?.kind === 'explosion' ? amount : amount * 0.6, source);
  }

  think(dt, player, playerDist) {
    if (this.slam > 0) {
      this.slam -= dt;
      this.moving = false;
      this.steer(player, 1);
      if (this.slam <= 0) this.slamDown(player);
      return;
    }
    const close = this.state === 'chase' && this.dist3(player) < SLAM_REACH - 0.6;
    if (close && this.attackCooldown <= 0 && this.canSee(player)) {
      this.slam = SLAM_TIME;
      this.fx?.sound?.('slagbrute', { pos: this, pitch: 0.7 });
      return;
    }
    const cd = this.attackCooldown;
    this.attackCooldown = Infinity;   // (no zombie's grab: it slams)
    super.think(dt, player, playerDist);
    this.attackCooldown = Math.max(0, cd - dt);
  }

  // the fists come down: anyone close is thrown clear
  slamDown(player) {
    this.attackCooldown = 2.2;
    this.fx?.sound?.('hit', { pos: this });
    this.fx?.spark?.(this.x - Math.sin(this.yaw) * 1.1, this.y + 0.2, this.z - Math.cos(this.yaw) * 1.1, 0xff8a30, 10);
    if (this.dist3(player) >= SLAM_REACH || !this.meleeHit(player, this.meleeDamage, this.kind)) return;
    const dx = player.x - this.x, dz = player.z - this.z, d = Math.hypot(dx, dz) || 1;
    player.vx += (dx / d) * 4;   // (on top of the blow's own shove)
    player.vz += (dz / d) * 4;
    player.vy = Math.max(player.vy, 7);
  }

  animate(dt) {
    super.animate(dt);
    const up = this.slam > 0 ? 1 - this.slam / SLAM_TIME : 0;
    const swingA = this.moving ? Math.sin(this.age * 3) * 0.25 : 0;
    this.arms.forEach((a, i) => { a.rotation.x = up > 0 ? 2.6 * up : (i ? swingA : -swingA); });
  }

  // lumps of slag, and the heat at its heart now and then
  onDeath() {
    const drops = [{ id: B.SLAG, count: 1 + ((Math.random() * 3) | 0) }];
    if (Math.random() < 0.35) drops.push(makeStack(I.EMBER_SHARD, 1));
    if (Math.random() < 0.08) drops.push(makeStack(I.GOLD_INGOT, 1));
    this.dropFn?.(drops);
  }
}

// ---------- fliers ----------

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

// a wing hinged at the body (its geometry shifted so it turns at the root)
function wing(mob, side, span, depth, color, x, y, z) {
  const w = mob.part(span, 0.05, depth, color, x, y, z);
  w.geometry = w.geometry.clone();
  w.geometry.translate(side * span / 2, 0, 0);
  w.position.x = x;
  return w;
}

class Flier extends Mob {
  constructor(scene, world, x, y, z) {
    super(scene, world, x, y, z);
    this.flier = true;
    this.hostile = true;
    this.fireproof = true;
    this.moving = true;
  }

  // head for a point in the air
  flyTo(tx, ty, tz, climb = 4) {
    this.targetYaw = Math.atan2(-(tx - this.x), -(tz - this.z));
    this.targetVy = clamp((ty - this.y) * 1.2, -climb, climb);
  }

  // spit a fireball at the player's chest (leading a moving target a little)
  spit(player, speed, dmg, spread = 0) {
    const fx = -Math.sin(this.yaw), fz = -Math.cos(this.yaw);
    const ox = this.x + fx * this.w * 0.7, oy = this.y + this.h * 0.6, oz = this.z + fz * this.w * 0.7;
    const t = Math.hypot(player.x - ox, player.z - oz) / speed;
    const dx = player.x + player.vx * t * 0.5 - ox, dy = player.y + 1.1 - oy, dz = player.z + player.vz * t * 0.5 - oz;
    const len = Math.hypot(dx, dy, dz) || 1;
    const c = Math.cos(spread), s = Math.sin(spread);
    const vx = (dx / len) * speed, vz = (dz / len) * speed;
    this.fx?.fireball?.(ox, oy, oz, vx * c - vz * s, (dy / len) * speed, vx * s + vz * c, dmg, this.fireCause);
  }

  // the ground (or lava) under it
  groundBelow() {
    const bx = Math.floor(this.x), bz = Math.floor(this.z);
    let y = Math.floor(this.y);
    while (y > 1 && y > this.y - 48 && this.world.getBlockW(bx, y, bz) === B.AIR) y--;
    return y;
  }
}

//   Ash Drake  a small, soot-black dragon. Circles overhead and spits
//              fireballs (they set you alight, and never harm a block).
export class AshDrake extends Flier {
  constructor(scene, world, x, y, z) {
    super(scene, world, x, y, z);
    this.kind = 'drake';
    this.fireCause = 'drake';
    this.w = 0.9; this.h = 0.7;
    this.hitPad = 0.4;   // (its wings and neck: arrows and blades land where they look to)
    this.health = 16;
    this.speed = 3.2;
    this.fleeSpeed = 6;
    this.ambientSound = 'drake';
    this.shootCooldown = 2 + Math.random() * 2;
    this.orbit = Math.random() * Math.PI * 2;
    this.orbitDir = Math.random() < 0.5 ? 1 : -1;
    for (const m of this.materials) m.glow = Math.max(m.glow ?? 0, 0.3);
  }

  buildModel() {
    const soot = 0x2e2a2c, sootL = 0x403a3a, ember = 0xd8501a;
    this.part(0.46, 0.38, 0.9, soot, 0, 0.36, 0);                       // body
    this.glowPart(0.3, 0.05, 0.6, ember, 0, 0.16, 0, 0.7);              // a smouldering belly
    this.part(0.22, 0.22, 0.34, soot, 0, 0.5, -0.56);                   // neck
    this.part(0.3, 0.26, 0.36, sootL, 0, 0.6, -0.84);                   // head
    this.part(0.22, 0.08, 0.22, soot, 0, 0.48, -0.92);                  // jaw
    this.glowPart(0.06, 0.05, 0.02, 0xffa030, -0.1, 0.66, -1.025);
    this.glowPart(0.06, 0.05, 0.02, 0xffa030, 0.1, 0.66, -1.025);
    this.part(0.05, 0.05, 0.22, 0x8a8478, -0.1, 0.76, -0.68);           // horns
    this.part(0.05, 0.05, 0.22, 0x8a8478, 0.1, 0.76, -0.68);
    this.part(0.14, 0.12, 0.8, soot, 0, 0.34, 0.82);                    // tail
    this.part(0.24, 0.04, 0.16, ember, 0, 0.36, 1.2);                   // its fiery tip
    this.wings = [wing(this, -1, 0.95, 0.55, sootL, -0.22, 0.48, 0.02), wing(this, 1, 0.95, 0.55, sootL, 0.22, 0.48, 0.02)];
  }

  think(dt, player, playerDist) {
    this.stateTime -= dt;
    this.shootCooldown -= dt;
    this.moving = true;
    if (this.senses(player, 28, dt)) {
      // wheel round above you, spitting fire
      this.state = 'chase';
      this.orbit += dt * 0.7 * this.orbitDir;
      this.flyTo(player.x + Math.cos(this.orbit) * 8, player.y + 5, player.z + Math.sin(this.orbit) * 8);
      if (this.shootCooldown <= 0 && playerDist < 22 && this.canSee(player, 0.4)) {
        this.shootCooldown = 4.5 + Math.random() * 2;
        this.spit(player, 14, 3);
      }
      return;
    }
    if (this.state === 'chase') this.state = 'wander';
    if (this.stateTime <= 0) {
      // drift about, high over the dead trees
      this.state = 'wander';
      this.stateTime = 2 + Math.random() * 3;
      this.targetYaw = this.yaw + (Math.random() - 0.5) * 2.5;
      const want = this.groundBelow() + 9 + Math.random() * 6;
      this.targetVy = clamp((want - this.y) * 0.5, -2.5, 2.5);
    }
  }

  animate() {
    const f = Math.sin(this.age * 11) * 0.7;
    this.wings[0].rotation.z = -f;
    this.wings[1].rotation.z = f;
  }

  // charcoal, and now and then a scale
  onDeath() {
    const drops = [{ id: I.CHARCOAL, count: (Math.random() * 3) | 0 }];
    if (Math.random() < 0.25) drops.push(makeStack(I.DRAGON_SCALE, 1));
    if (Math.random() < 0.04) drops.push(makeStack(I.DRAKE_EGG, 1));
    this.dropFn?.(drops);
  }
}

//   Cinder Wisp  a knot of live embers that drifts through the burnt forest
//                and the caves. It hangs about at a distance, then darts in
//                to sear you (setting you alight) and drifts back out of
//                reach. Frail: two or three blows put it out, and it leaves
//                an ember shard.
export class CinderWisp extends Flier {
  constructor(scene, world, x, y, z) {
    super(scene, world, x, y, z);
    this.kind = 'wisp';
    this.w = 0.5; this.h = 0.55;
    this.health = 6;
    this.speed = 1.4;
    this.fleeSpeed = 5.5;
    this.knockScale = 1.6;     // (light as ash: a blow sends it tumbling)
    this.ambientSound = 'wisp';
    this.dartCooldown = 1.5 + Math.random() * 2;
    this.circle = Math.random() * Math.PI * 2;
  }

  buildModel() {
    this.glowPart(0.3, 0.3, 0.3, 0xffb040, 0, 0.28, 0, 1);              // the white-hot heart
    this.glowPart(0.42, 0.18, 0.42, 0xe0581c, 0, 0.26, 0, 0.8);          // a skirt of flame round it
    this.glowPart(0.18, 0.16, 0.18, 0xfff0b0, 0, 0.46, 0, 1);            // its flickering crown
    this.part(0.06, 0.06, 0.02, 0x2a1008, -0.07, 0.32, -0.155);         // two dark eyes
    this.part(0.06, 0.06, 0.02, 0x2a1008, 0.07, 0.32, -0.155);
    // motes of ember wheeling round it
    this.motes = [0, 1, 2].map((i) => this.glowPart(0.07, 0.07, 0.07, i === 1 ? 0xffd070 : 0xf07028, 0, 0.3, 0, 1));
  }

  think(dt, player, playerDist) {
    this.dartCooldown -= dt;
    this.stateTime -= dt;
    this.moving = true;
    if (this.state === 'dart') {
      // straight in at your chest; a touch sears and sets you alight
      this.dashSpeed = 7;
      this.flyTo(player.x, player.y + 1, player.z, 6);
      if (this.dist3(player) < 1.2 + this.w && this.meleeHit(player, this.meleeDamage ?? 2, this.kind)) {
        // (a short burn, like a fireball's: there's no water here to put it out)
        if (player.mode !== GAMEMODE_CREATIVE) player.fireTime = Math.max(player.fireTime ?? 0, 1.5);
        this.endDart();
      } else if (this.stateTime <= 0) this.endDart();
      return;
    }
    this.dashSpeed = 0;
    if (this.state === 'retreat' && this.stateTime > 0) {
      // drift back out of reach, and up
      this.targetYaw = Math.atan2(this.x - player.x, this.z - player.z);
      this.targetVy = 1.5;
      return;
    }
    if (this.senses(player, 18, dt)) {
      // hang about a few blocks off, weaving, then dart
      this.state = 'chase';
      this.circle += dt * 0.9;
      const r = 4.5;
      this.flyTo(player.x + Math.cos(this.circle) * r, player.y + 1.6 + Math.sin(this.age * 2.3) * 0.6, player.z + Math.sin(this.circle) * r, 3);
      if (Math.hypot(this.x - player.x, this.z - player.z) < 2.5) this.targetYaw = Math.atan2(this.x - player.x, this.z - player.z);
      if (this.dartCooldown <= 0 && playerDist < 9 && this.canSee(player, 0.3)) {
        this.state = 'dart';
        this.stateTime = 1.4;
        this.fx?.sound?.('wisp', { pos: this, pitch: 1.5 });
      }
      return;
    }
    if (this.state !== 'wander') this.state = 'wander';
    if (this.stateTime <= 0) {
      // drift about low over the ash, now and then turning
      this.stateTime = 1.5 + Math.random() * 3;
      this.targetYaw = this.yaw + (Math.random() - 0.5) * 3;
      const want = this.groundBelow() + 2 + Math.random() * 2.5;
      this.targetVy = clamp((want - this.y) * 0.6, -1.5, 1.5);
    }
  }

  endDart() {
    this.state = 'retreat';
    this.stateTime = 1.2 + Math.random() * 0.6;
    this.dartCooldown = 2.5 + Math.random() * 2;
    this.dashSpeed = 0;
  }

  // a blow knocks it out of its dart
  damage(amount, source) {
    const hit = super.damage(amount, source);
    if (this.state === 'dart' && !this.dead) this.endDart();
    return hit;
  }

  animate(dt) {
    // the motes wheeling round it
    const a = this.age * 4;
    this.motes.forEach((m, i) => {
      const t = a + (i * Math.PI * 2) / 3;
      m.position.set(Math.cos(t) * 0.32, 0.3 + Math.sin(t * 1.7 + i) * 0.14, Math.sin(t) * 0.32);
    });
  }

  // an ember shard (sometimes two)
  onDeath() {
    const n = (Math.random() < 0.75 ? 1 : 0) + (Math.random() < 0.25 ? 1 : 0);
    if (n) this.dropFn?.([makeStack(I.EMBER_SHARD, n)]);
  }
}

//   Ember Moth  harmless: a glowing moth that flutters over lava and vents
//               (and round any light you carry). Shows where the heat is.
const LIGHTS = new Set([B.TORCH, B.LANTERN, B.EMBER_LANTERN, B.MOTH_JAR, B.FIREFLY_JAR, B.JACK_O_LANTERN, B.GLOWSTONE, B.CANDLE]);

export class EmberMoth extends Flier {
  constructor(scene, world, x, y, z) {
    super(scene, world, x, y, z);
    this.kind = 'embermoth'; this.label = 'ember moth';
    this.hostile = false;
    this.w = 0.4; this.h = 0.3;
    this.health = 2;
    this.speed = 1.6;
    this.fleeSpeed = 4;
    this.knockScale = 2;
    this.hurtSound = 'moth';
    this.home = { x, y, z };
    this.lured = 0;            // seconds it'll keep circling you after the light's put away (time to get a jar out)
    this.flutter = Math.random() * 10;
  }

  buildModel() {
    this.part(0.08, 0.08, 0.3, 0x5a2a14, 0, 0.16, 0);                // body
    this.glowPart(0.06, 0.06, 0.1, 0xffc060, 0, 0.16, 0.16, 1);      // glowing tail
    this.wings = [-1, 1].map((side) => wing(this, side, 0.26, 0.24, 0xe8742a, side * 0.04, 0.18, -0.02));
    this.spots = [-1, 1].map((side) => {
      const sp = this.glowPart(0.08, 0.02, 0.08, 0xffd890, side * 0.17, 0.19, -0.02, 1);
      this.group.remove(sp); this.wings[side < 0 ? 0 : 1].add(sp);
      sp.position.set(side * 0.13, 0.01, 0);
      return sp;
    });
  }

  // drawn to a light in your hand
  drawnTo(player, playerDist) {
    if (playerDist > 10 || player.dead) return false;
    return LIGHTS.has(player.heldStack?.()?.id);
  }

  think(dt, player, playerDist) {
    this.stateTime -= dt;
    this.moving = true;
    if (this.state === 'flee' && this.stateTime > 0) { this.targetVy = 2.5; return; }
    this.hurry = false;
    if (this.drawnTo(player, playerDist)) this.lured = 5;
    else this.lured = playerDist > 10 || player.dead ? 0 : Math.max(0, this.lured - dt);
    if (this.lured > 0) {
      // a lazy orbit round your head (hurrying in from further off; it stays where you leave it)
      this.hurry = playerDist > 3;
      this.home = { x: this.x, y: this.y, z: this.z };
      this.flutter += dt * 1.6;
      this.flyTo(player.x + Math.cos(this.flutter) * 1.6, player.y + 1.9 + Math.sin(this.flutter * 2.3) * 0.3, player.z + Math.sin(this.flutter) * 1.6, 2);
      this.state = 'wander';
      return;
    }
    if (this.stateTime <= 0) {
      // loops about home, never far: a few blocks over the ground
      this.stateTime = 0.6 + Math.random() * 1.6;
      const hx = this.home.x - this.x, hz = this.home.z - this.z;
      this.targetYaw = Math.hypot(hx, hz) > 6 ? Math.atan2(-hx, -hz) : this.yaw + (Math.random() - 0.5) * 3;
      const want = this.groundBelow() + 1.5 + Math.random() * 3;
      this.targetVy = clamp((want - this.y) * 0.8, -1.5, 1.5);
    }
  }

  // a glass jar catches it: a moth jar, a light to take home
  interact(player, held) {
    if (held?.id !== I.GLASS_JAR) return false;
    if (player.mode !== GAMEMODE_CREATIVE) player.consumeHeld(1);
    if (player.give(B.MOTH_JAR, 1) > 0) this.dropFn?.([{ id: B.MOTH_JAR, count: 1 }]);
    player.events?.dispatchEvent(new CustomEvent('inventory'));
    this.fx?.sound?.('pickup', { pos: this });
    this.kill();
    return true;
  }

  damage(amount, source) {
    const hit = super.damage(amount, source);
    if (hit && !this.dead) { this.state = 'flee'; this.stateTime = 2; }
    return hit;
  }

  animate() {
    const flap = Math.sin(this.age * 26) * 0.9;
    this.wings[0].rotation.z = flap;
    this.wings[1].rotation.z = -flap;
  }

  // (nothing to show for it, but now and then a mote of ember)
  onDeath() {
    if (Math.random() < 0.15) this.dropFn?.([makeStack(I.EMBER_SHARD, 1)]);
  }
}

//   Scorch Dragon  the Scorchlands' master, roosting on its crown of spires.
//                  It wheels overhead loosing fire, and dives at you; hurt
//                  to half, it calls its drakes, and comes down low to
//                  breathe fire. Beaten, it's back the next time you come.
const DRAGON_HEALTH = [1, 0.8, 1, 1.3];   // by difficulty
const CIRCLE_R = 18, CIRCLE_UP = 18;

export class ScorchDragon extends Flier {
  constructor(scene, world, x, y, z) {
    super(scene, world, x, y, z);
    this.kind = 'dragon';
    this.fireCause = 'dragonfire';
    this.boss = { name: 'Scorch Dragon' };
    this.w = 3; this.h = 1.8;
    this.baseHealth = 220;
    this.maxHealth = this.health = 220;
    this.speed = 6;
    this.fleeSpeed = 7.5;
    this.countsForCap = false;
    this.ambientSound = null;
    this.roost = { x, y: y - CIRCLE_UP, z };
    this.mode = 'circle';
    this.modeT = 0;
    this.attackT = 6;
    this.volleyT = 3;
    this.orbit = 0;
    this.beatT = 0;
    // its own embers light it a little: never lost against the night sky
    for (const m of this.materials) m.glow = Math.max(m.glow ?? 0, 0.4);
  }

  setDifficulty(d) {
    this.maxHealth = this.health = Math.round(this.baseHealth * (DRAGON_HEALTH[d] ?? 1));
    return this;
  }

  buildModel() {
    const hide = 0x5a2418, hideL = 0x7a3020, belly = 0xd8501c, horn = 0xd8ccb0;
    this.part(1.5, 1.1, 3.2, hide, 0, 0.9, 0);                        // body
    this.glowPart(1.0, 0.1, 2.4, belly, 0, 0.32, 0, 0.6);             // a glowing belly
    for (let i = 0; i < 5; i++) this.part(0.14, 0.34, 0.3, horn, 0, 1.6, -1.2 + i * 0.6);   // spines
    this.part(0.7, 0.7, 1.4, hide, 0, 1.3, -2.1);                     // neck
    this.part(0.9, 0.7, 1.2, hideL, 0, 1.6, -3.1);                    // head
    this.part(0.7, 0.24, 0.9, hide, 0, 1.18, -3.2);                   // jaw
    this.glowPart(0.14, 0.12, 0.04, 0xffc040, -0.3, 1.78, -3.71);     // eyes
    this.glowPart(0.14, 0.12, 0.04, 0xffc040, 0.3, 1.78, -3.71);
    this.part(0.14, 0.14, 0.8, horn, -0.3, 2.1, -2.7);                // horns
    this.part(0.14, 0.14, 0.8, horn, 0.3, 2.1, -2.7);
    this.part(0.6, 0.5, 2.4, hide, 0, 0.9, 2.7);                      // tail
    this.part(0.3, 0.3, 1.6, hide, 0, 0.9, 4.6);
    this.glowPart(0.8, 0.1, 0.5, belly, 0, 0.9, 5.4, 0.7);            // its blade of a tip
    this.legs = [this.part(0.4, 0.8, 0.4, hide, -0.6, 0.2, -0.9), this.part(0.4, 0.8, 0.4, hide, 0.6, 0.2, -0.9),
      this.part(0.4, 0.8, 0.4, hide, -0.6, 0.2, 1.0), this.part(0.4, 0.8, 0.4, hide, 0.6, 0.2, 1.0)];
    this.wings = [wing(this, -1, 4.2, 2.4, hideL, -0.7, 1.3, -0.2), wing(this, 1, 4.2, 2.4, hideL, 0.7, 1.3, -0.2)];
  }

  // a boss isn't bounced about by a sword
  damage(amount, source) {
    const before = [this.vx, this.vy, this.vz];
    const hit = super.damage(amount, source);
    if (hit) { this.vx = before[0]; this.vy = before[1]; this.vz = before[2]; }
    return hit;
  }

  die() {
    if (this.dying !== undefined) return;
    super.die();
    this.fx?.sound('dragon', { pos: this, vol: 1.2 });
    this.fx?.bossDown?.(this);
  }

  think(dt, player) {
    const r = this.roost;
    this.moving = true;
    this.dashSpeed = 0;
    const engaged = !player.dead && player.mode !== GAMEMODE_CREATIVE && Math.hypot(player.x - r.x, player.z - r.z) < 60;
    // wingbeats
    if ((this.beatT -= dt) <= 0) { this.beatT = this.mode === 'dive' ? 0.6 : 1.1; this.fx?.sound('wingbeat', { pos: this }); }
    // hurt to half: it calls its drakes and fights on enraged
    if (!this.enraged && this.health <= this.maxHealth / 2) {
      this.enraged = true;
      this.fx?.sound('dragon', { pos: this });
      this.fx?.notify?.('The Scorch Dragon calls its drakes!');
      for (let i = 0; i < 2; i++) {
        const d = new AshDrake(this.scene, this.world, this.x + (i ? 3 : -3), this.y, this.z);
        d.noLoot = true;   // (summoned: they drop nothing)
        this.fx?.spawn?.(d);
      }
      this.attackT = Math.min(this.attackT, 2);
    }
    if (!engaged && this.mode !== 'circle') this.mode = 'climb';
    switch (this.mode) {
      case 'dive': {
        // straight at you; a raking blow if it connects, then back up
        // (a straight line down at you: the descent keeps pace with the run in)
        const dx = player.x - this.x, dy = player.y + 0.8 - this.y, dz = player.z - this.z, len = Math.hypot(dx, dy, dz) || 1;
        const speed = this.enraged ? 15 : 13;
        this.targetYaw = Math.atan2(-dx, -dz);
        this.dashSpeed = Math.max(2, (speed * Math.hypot(dx, dz)) / len);
        this.targetVy = (speed * dy) / len;
        if (this.dist3(player) < 3.2 && this.meleeHit(player, 7, 'dragon')) {
          const dx = player.x - this.x, dz = player.z - this.z, d = Math.hypot(dx, dz) || 1;
          player.vx += (dx / d) * 10;
          player.vz += (dz / d) * 10;
          player.vy = Math.max(player.vy, 8);
          this.mode = 'climb';
        }
        if ((this.modeT -= dt) <= 0) this.mode = 'climb';
        break;
      }
      case 'breathe': {
        // down low beside you, a long stream of fire
        const dx = this.x - player.x, dz = this.z - player.z, d = Math.hypot(dx, dz) || 1;
        const hx = player.x + (dx / d) * 4.5, hz = player.z + (dz / d) * 4.5, hy = player.y + 2.4;
        const far = Math.hypot(hx - this.x, hz - this.z) > 1.5;
        this.flyTo(hx, hy, hz, 6);
        this.moving = far;
        if (!far) {
          this.steer(player, 1);
          this.breathe(dt, player);
        }
        if ((this.modeT -= dt) <= 0) this.mode = 'climb';
        break;
      }
      case 'climb':
        this.orbit = Math.atan2(this.z - r.z, this.x - r.x);
        this.flyTo(r.x + Math.cos(this.orbit) * CIRCLE_R, r.y + CIRCLE_UP, r.z + Math.sin(this.orbit) * CIRCLE_R, 6);
        if (this.y > r.y + CIRCLE_UP - 5) this.mode = 'circle';
        break;
      default: {
        // wheel round the roost, loosing fire at you
        this.orbit += dt * 0.38;
        this.flyTo(r.x + Math.cos(this.orbit) * CIRCLE_R, r.y + CIRCLE_UP, r.z + Math.sin(this.orbit) * CIRCLE_R);
        if (!engaged) break;
        if ((this.volleyT -= dt) <= 0) {
          this.volleyT = this.enraged ? 3.5 : 5;
          if (this.dist3(player) < 40 && this.canSee(player, 1.2)) for (const s of [-0.12, 0, 0.12]) this.spit(player, 16, 3, s);
        }
        if ((this.attackT -= dt) <= 0) {
          this.attackT = this.enraged ? 7 : 10;
          if (this.enraged && Math.random() < 0.5) { this.mode = 'breathe'; this.modeT = 5; this.fx?.sound('dragon', { pos: this, vol: 0.7 }); }
          else { this.mode = 'dive'; this.modeT = 3.5; this.fx?.sound('dragon', { pos: this, vol: 0.8 }); }
        }
      }
    }
  }

  // fire from the jaws: flames along its gaze, and a burn for whoever's in them
  breathe(dt, player) {
    const fx = -Math.sin(this.yaw), fz = -Math.cos(this.yaw);
    const mx = this.x + fx * 3.8, my = this.y + 1.3, mz = this.z + fz * 3.8;
    this.flameT = (this.flameT ?? 0) - dt;
    if (this.flameT > 0) return;
    this.flameT = 0.08;
    const dx = player.x - mx, dy = player.y + 0.9 - my, dz = player.z - mz, len = Math.hypot(dx, dy, dz) || 1;
    for (let i = 0; i < 3; i++) {
      const s = 7 + Math.random() * 3;
      this.fx?.flame?.(mx, my, mz, (fx * 0.6 + (dx / len) * 0.4) * s + (Math.random() - 0.5) * 2, (dy / len) * s * 0.6 + (Math.random() - 0.5) * 1.5, (fz * 0.6 + (dz / len) * 0.4) * s + (Math.random() - 0.5) * 2);
    }
    if ((this.roarT = (this.roarT ?? 0) - 0.08) <= 0) { this.roarT = 1.1; this.fx?.sound('breath', { pos: this }); }
    // in the cone, close enough, nothing in the way: it burns
    const toward = ((dx / len) * fx + (dz / len) * fz) / (Math.hypot(dx / len, dz / len) || 1);
    if (len < 9 && toward > 0.7 && this.canSee(player, 1.3)) {
      player.damage(2, 'dragonfire');
      player.fireTime = Math.max(player.fireTime ?? 0, 2);
    }
  }

  animate() {
    const slow = this.mode === 'dive' ? 0.15 : 1;
    const f = Math.sin(this.age * 4.2) * 0.55 * slow + (this.mode === 'dive' ? 0.35 : 0);
    this.wings[0].rotation.z = -f;
    this.wings[1].rotation.z = f;
  }

  onDeath() {
    const roll = (lo, hi) => lo + ((Math.random() * (hi - lo + 1)) | 0);
    this.dropFn?.([makeStack(I.DRAGON_SCALE, roll(8, 12)), makeStack(I.DRAGON_FANG, 1), makeStack(I.DIAMOND, roll(2, 4)),
      makeStack(I.GOLD_INGOT, roll(4, 8)), makeStack(I.GOLDEN_APPLE, 1), makeStack(I.DRAKE_EGG, 1)]);
  }
}

// ---------- the Scorchlands' game ----------

//   Cinder Boar  bristly, soot-black hogs with a smouldering ridge down the
//                back, rooting about the burnt forest in sounders of two or
//                three. Left be, they're harmless; hit one and every boar
//                near it lowers its tusks and charges. Scorch peppers and
//                emberblooms breed them.
const BOAR_HEALTH = 14;

export class CinderBoar extends Animal {
  constructor(scene, world, x, y, z) {
    super(scene, world, x, y, z);
    this.kind = 'cinderboar'; this.label = 'cinder boar';
    this.w = 0.9; this.h = 0.95;
    this.health = BOAR_HEALTH;
    this.speed = 1.3;
    this.fleeSpeed = 3.2;
    this.fireproof = true;
    this.ambientSound = 'boar';
    this.hurtSound = 'boar';
    this.breedItem = I.SCORCH_PEPPER;
    this.breedAlso = [B.EMBERBLOOM];
    this.charge = null;    // {phase: 'aim' | 'run', t, dir}
    this.grudge = 0;       // seconds left wanting to charge whoever hit it (or one of its sounder)
  }

  buildModel() {
    const hide = 0x2e2624, hideD = 0x1e1816, snout = 0x4a3430, tusk = 0xe8dcc0, ember = 0xff7a26;
    this.part(0.68, 0.6, 1.05, hide, 0, 0.66, 0.05);                 // body
    this.part(0.5, 0.24, 0.6, hideD, 0, 1.0, -0.12);                 // bristly hump
    this.glowPart(0.1, 0.06, 0.8, ember, 0, 1.14, 0.0, 0.9);         // the smouldering ridge
    this.head = this.part(0.46, 0.44, 0.42, hide, 0, 0.72, -0.62);
    this.part(0.26, 0.2, 0.12, snout, 0, 0.62, -0.88);              // snout
    this.part(0.05, 0.16, 0.05, tusk, -0.15, 0.66, -0.86);           // tusks
    this.part(0.05, 0.16, 0.05, tusk, 0.15, 0.66, -0.86);
    this.glowPart(0.06, 0.06, 0.02, 0xffa040, -0.13, 0.82, -0.84, 0.9);   // ember eyes
    this.glowPart(0.06, 0.06, 0.02, 0xffa040, 0.13, 0.82, -0.84, 0.9);
    this.quadLegs(hideD, 0.16, 0.38, 0.2, 0.32, 0.38);
  }

  damage(amount, source) {
    const hit = super.damage(amount, source);
    if (hit && source && !source.kind && this.health > 0) {
      // the whole sounder takes it up
      this.grudge = 10; this.state = 'idle';
      for (const m of this.fx?.mobs() ?? []) {
        if (m.kind === this.kind && m !== this && !m.baby && !m.dead && this.dist(m) < 10) { m.grudge = 10; if (m.state === 'flee') m.state = 'idle'; }
      }
    }
    return hit;
  }

  think(dt, player, playerDist) {
    this.grudge = Math.max(0, this.grudge - dt);
    if (this.charge) return this.chargeTick(dt, player);
    const target = !this.baby && this.grudge > 0 && !player.dead && player.mode !== GAMEMODE_CREATIVE && playerDist < 12 && this.canSee(player);
    if (target && playerDist < 9 && Math.random() < dt * 2) {
      this.charge = { phase: 'aim', t: 0.7 };
      this.moving = false;
      this.fx?.sound('boar', { vol: 1, pos: this, pitch: 0.7 });
      return;
    }
    if (target) {
      // close in to charging range
      this.state = 'flee';
      this.face(player.x, player.z);
      this.moving = playerDist > 6;
      return;
    }
    super.think(dt, player, playerDist);
  }

  chargeTick(dt, player) {
    const c = this.charge;
    c.t -= dt;
    if (c.phase === 'aim') {
      this.steer(player, 1);
      this.moving = false;
      this.head.rotation.x = Math.min(0.4, this.head.rotation.x + dt * 2);
      if (c.t <= 0) {
        const dx = player.x - this.x, dz = player.z - this.z, d = Math.hypot(dx, dz) || 1;
        Object.assign(c, { phase: 'run', t: 1.5, dir: [dx / d, dz / d] });
        this.yaw = this.targetYaw;
      }
      return;
    }
    this.moving = true;
    this.state = 'flee';   // (moves at fleeSpeed)
    this.fleeSpeed = 6.5;
    const hitPlayer = !player.dead && Math.hypot(player.x - this.x, player.z - this.z) < (this.w + 0.6) / 2 + 0.35 && Math.abs(player.y - this.y) < 1.2
      && this.clearTo(player);
    if (hitPlayer) {
      if (player.hurtCooldown <= 0 && player.mode !== GAMEMODE_CREATIVE) player.damage(3, 'cinderboar');
      player.vx += c.dir[0] * 8; player.vz += c.dir[1] * 8; player.vy = Math.max(player.vy, 5);
      this.fx?.sound('hit', { pos: this });
    }
    if (hitPlayer || c.t <= 0 || this.lastHitWall) {
      this.charge = null;
      this.fleeSpeed = 3.2;
      this.state = 'idle'; this.stateTime = 1.2; this.moving = false;
      this.head.rotation.x = 0;
    }
  }

  onDeath() {
    this.dropFn?.([{ id: I.CINDER_PORK_RAW, count: this.baby ? 0 : 1 + ((Math.random() * 2.4) | 0) }]);
  }
}

// ---------- the Scorchlands' pets ----------

//   Cinder Hound  a soot-black hound with embers for eyes, roaming the burnt
//                 forest in ones and twos. Like a dog: it bites back if
//                 hit, tames with bones, and guards you. Fire can't hurt it,
//                 and its bite sets monsters alight.
export class CinderHound extends Dog {
  constructor(scene, world, x, y, z) {
    super(scene, world, x, y, z);
    this.kind = 'cinderhound';
    this.petName = 'cinder hound';
    this.health = 12;
    this.maxTamedHealth = 30;
    this.biteDamage = 5;
    this.speed = 1.6; this.fleeSpeed = 4;
    this.fireproof = true;
    this.ambientSound = 'dog';
  }

  buildModel() {
    const fur = 0x2e2828, dark = 0x1a1616, ember = 0xe8641a;
    this.part(0.46, 0.42, 0.84, fur, 0, 0.62, 0.05);                       // body
    this.glowPart(0.3, 0.05, 0.5, ember, 0, 0.84, 0.05, 0.6);              // embers along the back
    this.part(0.42, 0.38, 0.38, fur, 0, 0.84, -0.52);                      // head
    this.part(0.22, 0.16, 0.22, dark, 0, 0.74, -0.78);                     // muzzle
    this.part(0.07, 0.06, 0.03, 0x0a0a0a, 0, 0.79, -0.9);
    this.part(0.1, 0.18, 0.06, dark, -0.14, 1.08, -0.52);                  // ears
    this.part(0.1, 0.18, 0.06, dark, 0.14, 1.08, -0.52);
    this.glowPart(0.06, 0.05, 0.02, 0xffa030, -0.1, 0.9, -0.715);          // ember eyes
    this.glowPart(0.06, 0.05, 0.02, 0xffa030, 0.1, 0.9, -0.715);
    this.collar = this.part(0.46, 0.08, 0.12, fur, 0, 0.74, -0.36);
    this.tail = this.part(0.1, 0.1, 0.44, fur, 0, 0.74, 0.62);
    this.glowPart(0.11, 0.11, 0.1, ember, 0, 0.74, 0.86, 0.7);             // a smouldering tail tip
    this.quadLegs(fur, 0.14, 0.44, 0.15, 0.3, 0.44);
  }

  // its bite sets monsters alight (not the fireproof ones)
  onBite(target) {
    if (target.hostile && !target.fireproof) target.fireTime = Math.max(target.fireTime ?? 0, 3);
  }
}

//   Ember Whelp  a drake hatched from a Drake Egg: yours from the shell. It
//                flies at your shoulder and spits fire at monsters that come
//                near; right-click to have it perch (or follow again).
export class EmberWhelp extends AshDrake {
  constructor(scene, world, x, y, z) {
    super(scene, world, x, y, z);
    this.kind = 'whelp';
    this.petName = 'ember whelp';
    this.hostile = false;
    this.tamed = false;
    this.sitting = false;
    this.health = 20;
    this.maxTamedHealth = 20;
    this.w = 0.55; this.h = 0.45;
    this.hitPad = 0.24;
    this.group.scale.setScalar(0.6);
    this.speed = 4; this.fleeSpeed = 7;
    this.ambientSound = null;
    this.orbit = Math.random() * Math.PI * 2;
    this.spitT = 1;
  }

  onTamed() {}

  interact(player) {
    if (!this.tamed) return false;
    this.sitting = !this.sitting;
    this.fx?.notify(this.sitting ? 'Your ember whelp perches' : 'Your ember whelp follows you');
    return true;
  }

  update(dt, player) {
    if (this.tamed && !this.dead && this.health < this.maxTamedHealth) this.health = Math.min(this.maxTamedHealth, this.health + dt * 0.25);
    super.update(dt, player);
  }

  think(dt, player, playerDist) {
    this.spitT -= dt;
    this.moving = true;
    if (!this.tamed) {
      // (only ever summoned wild: it drifts about, harmless)
      this.stateTime -= dt;
      if (this.stateTime <= 0) {
        this.stateTime = 2 + Math.random() * 3;
        this.targetYaw = this.yaw + (Math.random() - 0.5) * 2.5;
        this.targetVy = clamp((this.groundBelow() + 4 - this.y) * 0.5, -2, 2);
      }
      return;
    }
    if (this.sitting) {
      // perch: settle on the ground and fold up
      this.moving = false;
      this.targetVy = this.onGround ? 0 : -2;
      return;
    }
    // a monster near you: spit fire at it
    const foe = this.nearestFoe(player);
    if (foe && this.spitT <= 0 && this.canSeeMob(foe)) {
      this.spitT = 1.6 + Math.random() * 0.8;
      const ox = this.x, oy = this.y + 0.3, oz = this.z;
      const dx = foe.x - ox, dy = foe.y + foe.h * 0.5 - oy, dz = foe.z - oz, len = Math.hypot(dx, dy, dz) || 1;
      this.targetYaw = Math.atan2(-dx, -dz);
      this.fx?.petFireball?.(ox, oy, oz, (dx / len) * 16, (dy / len) * 16, (dz / len) * 16, 4);
    }
    // keep at your shoulder, wheeling slowly
    this.orbit += dt * 0.9;
    const tx = player.x + Math.cos(this.orbit) * 1.6, tz = player.z + Math.sin(this.orbit) * 1.6;
    const far = Math.hypot(tx - this.x, tz - this.z);
    this.flyTo(tx, player.y + 2.1, tz);
    this.moving = far > 0.6;
    this.dashSpeed = playerDist > 8 ? 9 : 0;
  }

  nearestFoe(player) {
    let best = null, bd = 12;
    for (const m of this.fx?.mobs?.() ?? []) {
      if (!m.hostile || m.dead || m.dying !== undefined || m.kind === 'creeper') continue;   // (a creeper is best left alone)
      const d = Math.hypot(m.x - player.x, m.y - player.y, m.z - player.z);
      if (d < bd) { best = m; bd = d; }
    }
    return best;
  }

  // a clear line from its mouth to the monster's middle
  canSeeMob(m) {
    const ox = this.x, oy = this.y + 0.3, oz = this.z;
    const dx = m.x - ox, dy = m.y + m.h * 0.5 - oy, dz = m.z - oz;
    const steps = Math.ceil(Math.hypot(dx, dy, dz) / 0.3);
    for (let i = 1; i < steps; i++) {
      const t = i / steps;
      if (isSolid(this.world.getBlockW(Math.floor(ox + dx * t), Math.floor(oy + dy * t), Math.floor(oz + dz * t)))) return false;
    }
    return true;
  }

  onDeath() {}   // (a pet leaves nothing behind)
}

Object.assign(PET_CLASSES, { cinderhound: CinderHound, whelp: EmberWhelp });
