// Hired hands: a villager who thinks well enough of you (a friend of their
// village) can be taken on to work at your place. They move into a spare bed
// near your own and do one job about it while you're around: a farmhand
// picks what's ripe and sows bare farmland from the seed in the chest by
// their bed; a shepherd shears every woolly sheep about the place into it.
// They're paid by the day, from that same chest: a loaf of bread or two
// coins each morning. Three days unpaid and they go home.
//
// The record: worldMeta.hands = [{name, duty, from, bed: {x, y, z}, hired,
// day, owed, skin}], at most MAX_HANDS. A hand's body is made when you come
// near their bed and put away when you go (like a village's people).

import { Mob } from './mob.js';
import { Villager } from './villagers.js';
import { B, DOOR_TOP } from '../blocks/blocks.js';
import { BED_TOP } from '../blocks/shapes.js';
import { I } from '../items/itemIds.js';
import { DAY_LENGTH_SECONDS } from '../core/constants.js';
import { worldClock } from '../core/clock.js';
import { CROP_FAMILIES, cropTime } from '../world/saplings.js';
import { reap, store, chestFull } from '../world/farmtech.js';
import { inVillage } from '../world/villages.js';

export const MAX_HANDS = 6;
export const WAGE = 2;            // coins a day (or a loaf of bread)
const QUIT = 3;                   // days unpaid before they go home
const REACH = 12;                 // how far from their bed they work
const NEAR = 64;                  // how near you must be for them to be about
export const DUTIES = { farmhand: 'Farmhand', shepherd: 'Shepherd' };
const LOOK = { farmhand: 'farmer', shepherd: 'shepherd' };   // (dressed for it)
const SOWN = CROP_FAMILIES.filter(([, , , fruit]) => !fruit).slice(0, 4);   // wheat, carrots, potatoes, beetroot: what goes in farmland
const DIRS = [[0, -1], [1, 0], [0, 1], [-1, 0]];

const LINES = {
  farmhand: ['Rows are coming on.', 'I’ll have that in by noon.', 'Good soil, this.', 'Seed in the chest, and I’ll sow it.'],
  shepherd: ['They know my voice now.', 'Fine fleeces this year.', 'Shorn and stacked.', 'Count them twice, I always say.'],
  unpaid: ['A day’s work, and nothing for it.', 'There’s nothing in the chest for me.', 'I’ll not work for nothing much longer.'],
};
const pick = (l) => l[(Math.random() * l.length) | 0];

// ---- the record ----

export function handsOf(game) {
  const meta = game.worldMeta;
  if (!Array.isArray(meta.hands)) meta.hands = [];
  if (!meta.handsChecked) {
    // (from a save: sensible fields, or dropped)
    const ok = (h) => h && typeof h.name === 'string' && DUTIES[h.duty] && h.bed && [h.bed.x, h.bed.y, h.bed.z].every(Number.isInteger);
    meta.hands = meta.hands.filter(ok).slice(0, MAX_HANDS).map((h) => ({
      name: h.name.slice(0, 24), duty: h.duty, from: typeof h.from === 'string' ? h.from.slice(0, 32) : '',
      bed: { x: h.bed.x, y: h.bed.y, z: h.bed.z },
      hired: Number.isFinite(h.hired) ? h.hired : worldClock.now,
      day: Number.isInteger(h.day) ? h.day : today(),
      owed: Number.isInteger(h.owed) ? Math.max(0, Math.min(QUIT, h.owed)) : 0,
      skin: Number.isInteger(h.skin) ? h.skin : 0,
    }));
    Object.defineProperty(meta, 'handsChecked', { value: true, enumerable: false });
  }
  return meta.hands;
}

const today = () => Math.floor(worldClock.now / DAY_LENGTH_SECONDS);

// A bed for a hand: one within ten blocks of your own (the one you sleep
// in), not yours, not a village's, and no other hand's. Null if there's none.
export function spareBed(game) {
  const p = game.player, b = p.bedPos, w = game.world;
  if (!b || game.dimension !== 'overworld') return null;
  const taken = new Set(handsOf(game).map((h) => `${h.bed.x},${h.bed.y},${h.bed.z}`));
  let best = null, bd = Infinity;
  for (let dx = -10; dx <= 10; dx++) for (let dz = -10; dz <= 10; dz++) for (let dy = -3; dy <= 3; dy++) {
    const x = b.x + dx, y = b.y + dy, z = b.z + dz;
    if ((!dx && !dy && !dz) || w.getBlockW(x, y, z) !== B.BED || taken.has(`${x},${y},${z}`)) continue;
    if (w.gen && inVillage(w.gen, x, z, 2)) continue;
    const d = Math.hypot(dx, dy, dz);
    if (d < bd) { bd = d; best = { x, y, z }; }
  }
  return best;
}

// What hiring villager m would need: '' if it can be done, else why not.
export function hireBlock(game, m) {
  if (m.res.kid) return 'Too young to work for you';
  if (handsOf(game).length >= MAX_HANDS) return `You have ${MAX_HANDS} hands already`;
  if (!game.player.bedPos) return 'Sleep in a bed of your own first (they’ll live near it)';
  if (!spareBed(game)) return 'Needs a spare bed within ten blocks of yours';
  return '';
}

// Take villager m on: gone from the village (its bed's empty, and fills in
// time), into the spare bed by yours.
export function hire(game, m, duty) {
  const bed = spareBed(game);
  if (!bed || !DUTIES[duty] || hireBlock(game, m)) return false;
  const r = m.res;
  handsOf(game).push({ name: r.name, duty, from: m.village.name, bed, hired: worldClock.now, day: today(), owed: 0, skin: (r.id * 7 + r.name.length) });
  r.alive = false;
  r.diedAt = worldClock.now;
  r.left = true;
  m.say(`I’ll fetch my things. See you there!`);
  setTimeout(() => m.kill(), 1500);
  game.hud.showLabel(`${r.name} is coming to work for you, as your ${DUTIES[duty].toLowerCase()}: a loaf of bread or ${WAGE} coins a day, in the chest by their bed`, true);
  return true;
}

// the chest by a hand's bed (within three blocks), made a chest's state if new
function chestBy(w, bed) {
  let best = null, bd = Infinity;
  for (let dx = -3; dx <= 3; dx++) for (let dz = -3; dz <= 3; dz++) for (let dy = -1; dy <= 1; dy++) {
    const x = bed.x + dx, y = bed.y + dy, z = bed.z + dz;
    if (w.getBlockW(x, y, z) !== B.CHEST) continue;
    const d = Math.abs(dx) + Math.abs(dz) + Math.abs(dy);
    if (d < bd) { bd = d; best = { x, y, z }; }
  }
  if (!best) return null;
  let st = w.blockEntityAt(best.x, best.y, best.z);
  if (!st || st.kind !== 'chest') { st = { kind: 'chest', slots: new Array(27).fill(null) }; w.setBlockEntity(best.x, best.y, best.z, st); }
  return { st, ...best };
}

// take n of item id from a chest (all or none)
function takeFrom(w, chest, id, n) {
  const have = chest.st.slots.reduce((a, s) => a + (s?.id === id ? s.count : 0), 0);
  if (have < n) return false;
  for (let i = 0; i < chest.st.slots.length && n > 0; i++) {
    const s = chest.st.slots[i];
    if (s?.id !== id) continue;
    const k = Math.min(n, s.count);
    s.count -= k; n -= k;
    if (s.count <= 0) chest.st.slots[i] = null;
  }
  w.markModified(chest.x, chest.z);
  return true;
}

// ---- the hand ----

export class Hand extends Mob {
  constructor(scene, world, x, y, z, rec) {
    Villager.next = { id: rec.skin, name: rec.name, job: LOOK[rec.duty], kid: false };
    super(scene, world, x, y, z);
    this.rec = rec;
    this.kind = 'hand';
    this.label = DUTIES[rec.duty].toLowerCase();
    this.resident = true;   // (made and put away by tickHands, never despawned)
    this.w = 0.6; this.h = 1.9; this.health = this.maxHealth = 20;
    this.speed = 1.8; this.fleeSpeed = 3.4;
    this.countsForCap = false;
    this.noLoot = true;
    this.size = 1;
    this.group.rotation.order = 'YXZ';
    this.setName(rec.name);
    this.job = null;      // what it's walking to: {x, y, z, kind}
    this.lookT = 0;
    this.opensDoors = true;   // (paths go through doors and gates: it opens them, and shuts them behind)
    this.opened = [];
  }

  buildModel() { Villager.prototype.buildModel.call(this); }

  think(dt, player, playerDist) {
    const g = this.fx?.game;
    if (!g) return;
    this.doors();
    if (this.state === 'flee') { this.moving = true; this.stateTime -= dt; if (this.stateTime <= 0) this.state = 'idle'; return; }
    if (this.talkT > 0) { this.talkT -= dt; this.moving = false; this.targetYaw = Math.atan2(-(player.x - this.x), -(player.z - this.z)); return; }
    const bed = this.rec.bed;
    // nights in bed
    if (g.isNight()) {
      if (this.sleeping) return;
      if (this.goTo(dt, bed.x + 0.5, bed.y, bed.z + 0.5, 1.4)) this.lieDown();
      return;
    }
    if (this.sleeping) this.wake();
    // the day's work: the nearest thing to do, looked for now and then
    this.lookT -= dt;
    if (!this.job && this.lookT <= 0) { this.lookT = 2 + Math.random(); this.job = this.findWork(g); }
    const J = this.job;
    if (J) {
      J.t = (J.t ?? 0) + dt;
      if (J.t > 20) { this.job = null; return; }   // (can't get there: something else)
      if (this.goTo(dt, J.x + 0.5, J.y, J.z + 0.5, J.kind === 'sheep' ? 1.8 : 1.6)) { this.moving = false; this.doWork(g, J); this.job = null; this.lookT = 0.6; }
      return;
    }
    // nothing to do: potter about near the bed
    this.stateTime -= dt;
    if (this.stateTime <= 0) {
      this.stateTime = 2 + Math.random() * 4;
      const a = Math.random() * Math.PI * 2, d = 2 + Math.random() * 4;
      this.wanderTo = { x: bed.x + 0.5 + Math.cos(a) * d, z: bed.z + 0.5 + Math.sin(a) * d };
    }
    if (this.wanderTo && this.goTo(dt, this.wanderTo.x, this.y, this.wanderTo.z, 1)) this.wanderTo = null;
  }

  // a shut door or gate just ahead (walking into it): open it; ones it's
  // through and clear of: shut again
  doors() {
    const w = this.world;
    if (this.moving && !this.sleeping) {
      const ax = Math.floor(this.x - Math.sin(this.yaw) * 0.7), az = Math.floor(this.z - Math.cos(this.yaw) * 0.7), ay = Math.floor(this.y + 0.2);
      const id = w.getBlockW(ax, ay, az);
      if ((DOOR_TOP[id] !== undefined || id === B.OAK_FENCE_GATE) && !(w.getMetaW(ax, ay, az) & 4) && !this.opened.some((c) => c.x === ax && c.y === ay && c.z === az)) {
        const c = { x: ax, y: ay, z: az };
        if (Villager.prototype.door.call(this, c, true)) this.opened.push(c);
      }
    }
    this.opened = this.opened.filter((c) => Math.hypot(c.x + 0.5 - this.x, c.z + 0.5 - this.z) < 1.6 || !Villager.prototype.door.call(this, c, false));
  }

  findWork(g) {
    const w = this.world, bed = this.rec.bed, chest = chestBy(w, bed);
    if (chest && chestFull(chest)) return null;   // (nowhere to put it: it waits)
    if (this.rec.duty === 'shepherd') {
      let best = null, bd = REACH;
      for (const m of g.entities.mobs) {
        if (m.kind !== 'sheep' || m.dead || m.dying !== undefined || m.sheared || m.baby || m.flock) continue;   // (not a village's flock)
        const d = Math.hypot(m.x - bed.x, m.z - bed.z);
        if (d < bd && Math.abs(m.y - bed.y) < 4) { bd = d; best = m; }
      }
      return best && { x: Math.floor(best.x), y: Math.floor(best.y), z: Math.floor(best.z), kind: 'sheep', mob: best };
    }
    // a farmhand: something ripe, else bare farmland and seed to sow it
    const seeds = chest ? SOWN.filter((f) => chest.st.slots.some((s) => s?.id === f[2])) : [];
    let ripe = null, bare = null, rd = Infinity, bd = Infinity;
    for (let dx = -REACH; dx <= REACH; dx++) for (let dz = -REACH; dz <= REACH; dz++) for (let dy = -2; dy <= 2; dy++) {
      const x = bed.x + dx, y = bed.y + dy, z = bed.z + dz, id = w.getBlockW(x, y, z);
      const d = Math.abs(x + 0.5 - this.x) + Math.abs(z + 0.5 - this.z);
      if (id === B.FARMLAND) { if (seeds.length && d < bd && !w.getBlockW(x, y + 1, z)) { bd = d; bare = { x, y: y + 1, z, kind: 'sow' }; } continue; }
      if (d < rd && isReapable(w, x, y, z, id)) { rd = d; ripe = { x, y, z, kind: 'reap' }; }
    }
    return ripe ?? bare;
  }

  doWork(g, J) {
    const w = this.world, chest = chestBy(w, this.rec.bed);
    this.targetYaw = Math.atan2(-(J.x + 0.5 - this.x), -(J.z + 0.5 - this.z));
    if (J.kind === 'sheep') {
      const m = J.mob;
      if (m.dead || m.sheared || Math.hypot(m.x - this.x, m.z - this.z) > 2.5) return;
      const wool = m.shear();
      const left = chest ? store(w, chest, wool) : wool.count;
      if (left > 0) g.entities.spawnDrops(m.x, m.y + 0.6, m.z, [{ ...wool, count: left }]);
      g.sfx?.play('shear', { pos: m });
    } else if (J.kind === 'reap') {
      if (reap(g, J.x, J.y, J.z, chest)) g.sfx?.play('break', { block: 'leaf', pos: { x: J.x + 0.5, y: J.y + 0.5, z: J.z + 0.5 }, vol: 0.5 });
    } else if (J.kind === 'sow') {
      if (!chest || w.getBlockW(J.x, J.y - 1, J.z) !== B.FARMLAND || w.getBlockW(J.x, J.y, J.z)) return;
      const f = SOWN.find((f) => chest.st.slots.some((s) => s?.id === f[2]));
      if (!f || !takeFrom(w, chest, f[2], 1)) return;
      w.setBlock(J.x, J.y, J.z, f[0]);
      w.setBlockEntity(J.x, J.y, J.z, { kind: 'crop', grow: cropTime(w, J.x, J.y, J.z, Math.random) });
      g.sfx?.play('place', { block: 'dirt', pos: { x: J.x + 0.5, y: J.y, z: J.z + 0.5 }, vol: 0.5 });
    }
    this.swing = 0.3;
  }

  lieDown() {
    const b = this.rec.bed;
    if (this.world.getBlockW(b.x, b.y, b.z) !== B.BED) return;
    this.sleeping = true;
    this.moving = false;
    this.vx = this.vy = this.vz = 0;
    this.h = 0.5;
    const s = 0.7, len = 1.9 * s;
    const [fx, fz] = DIRS[this.world.getMetaW(b.x, b.y, b.z) & 3], hx = -fx, hz = -fz;
    this.yaw = Math.atan2(hx, hz);
    this.x = b.x + 0.5 + hx * (0.42 - len); this.z = b.z + 0.5 + hz * (0.42 - len); this.y = b.y + BED_TOP + 0.02;
    this.group.scale.setScalar(s);
    this.group.rotation.x = Math.PI / 2;
  }

  wake() {
    this.sleeping = false;
    this.h = 1.9;
    this.group.scale.setScalar(1);
    this.group.rotation.x = 0;
    const b = this.rec.bed;
    this.x = b.x + 0.5; this.y = b.y + 0.6; this.z = b.z + 0.5;
  }

  update(dt, player) {
    if (!this.sleeping || this.dead || this.dying !== undefined) { super.update(dt, player); return; }
    this.think(dt, player, 0);
    if (!this.sleeping) return;
    this.group.position.set(this.x, this.y, this.z);
    this.group.rotation.y = this.yaw;
    if (this.nameSprite) this.nameSprite.visible = false;
    const light = this.world.lightAt(this.x, this.y + 0.3, this.z);
    for (const e of this.materials) e.mat.color.copy(e.base).multiplyScalar(light);
  }

  // talked to: how it's going (and, sneaking, a second time: let go)
  interact(player) {
    const g = this.fx?.game;
    if (!g || this.dying !== undefined) return false;
    if (this.sleeping) { this.say('Zzz…'); return true; }
    const R = this.rec;
    if (player.sneaking) {
      if (this.dismissAsk && worldClock.now - this.dismissAsk < 4) {
        const all = handsOf(g), i = all.indexOf(R);
        if (i >= 0) all.splice(i, 1);
        this.say('Fair enough. Back to ' + (R.from || 'the village') + ' for me.');
        g.hud.showLabel(`${R.name} has gone home to ${R.from || 'their village'}`);
        setTimeout(() => this.kill(), 1500);
        return true;
      }
      this.dismissAsk = worldClock.now;
      g.hud.showLabel(`Sneak and use ${R.name} again to let them go`);
      return true;
    }
    this.say(R.owed ? pick(LINES.unpaid) : pick(LINES[R.duty]));
    this.talkT = 3;
    g.hud.showLabel(`${R.name}, your ${DUTIES[R.duty].toLowerCase()}, from ${R.from}: ${R.owed ? `owed ${R.owed} day(s)'s pay` : 'paid up'} (${WAGE} coins or a loaf a day, in the chest by their bed)`);
    return true;
  }

  damage(amount, source) {
    if (this.sleeping) this.wake();
    return super.damage(amount, source);
  }

  die() {
    if (this.dying !== undefined) return;
    const g = this.fx?.game;
    if (g) {
      const all = handsOf(g), i = all.indexOf(this.rec);
      if (i >= 0) all.splice(i, 1);
      g.hud.showLabel(`${this.rec.name}, your ${DUTIES[this.rec.duty].toLowerCase()}, has died`, true);
    }
    const name = this.name;
    this.name = null;
    this.unsay();
    super.die();
    this.name = name;
  }

  kill() {
    for (const c of this.opened) Villager.prototype.door.call(this, c, false, true);   // (put away: the doors it left open, shut)
    this.opened = [];
    this.unsay();
    super.kill();
  }
}
Hand.prototype.say = Villager.prototype.say;
Hand.prototype.unsay = Villager.prototype.unsay;
Hand.prototype.animate = function (dt) {
  Mob.prototype.animate.call(this, dt);
  if (this.bubble) {
    this.bubble.t -= dt;
    this.bubble.sprite.position.set(this.x, this.y + this.h + 0.9, this.z);
    if (this.bubble.t <= 0) this.unsay();
  }
};

// (a ripe crop, or a pumpkin or melon a stem has set)
function isReapable(w, x, y, z, id) {
  if (id === B.PUMPKIN || id === B.MELON) {
    const stem = id === B.PUMPKIN ? B.PUMPKIN_STEM_3 : B.MELON_STEM_3;
    return [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([sx, sz]) => w.getBlockW(x + sx, y, z + sz) === stem);
  }
  return CROP_FAMILIES.some(([, ripe, , fruit]) => id === ripe && !fruit);
}

// ---- every second ----

// pay day: each morning a hand's about, it takes its wage from the chest
function payDay(game, h, body) {
  const d = today();
  if (h.day >= d) return;
  h.day = d;
  const chest = chestBy(game.world, h.bed);
  const paid = chest && (takeFrom(game.world, chest, I.BREAD, 1) || takeFrom(game.world, chest, I.COIN, WAGE));
  if (paid) { h.owed = 0; return; }
  h.owed++;
  if (h.owed >= QUIT) {
    const all = handsOf(game), i = all.indexOf(h);
    if (i >= 0) all.splice(i, 1);
    game.hud.showLabel(`${h.name} has gone home to ${h.from || 'their village'}: ${QUIT} days without pay`, true);
    body?.kill();
    return;
  }
  body?.say(pick(LINES.unpaid));
  game.hud.showLabel(`${h.name} found no pay in the chest by their bed (${h.owed} day${h.owed > 1 ? 's' : ''} owed)`);
}

let timer = 0;
export function tickHands(game, dt) {
  timer -= dt;
  if (timer > 0) return;
  timer = 1;
  const p = game.player, mobs = game.entities.mobs;
  const bodies = mobs.filter((m) => m.kind === 'hand' && !m.dead);
  const hands = handsOf(game);
  const away = game.dimension !== 'overworld';
  for (const m of bodies) if (away || !hands.includes(m.rec) || Math.hypot(m.rec.bed.x - p.x, m.rec.bed.z - p.z) > NEAR + 8) m.kill();
  if (away) return;
  for (const h of hands) {
    if (Math.hypot(h.bed.x - p.x, h.bed.z - p.z) > NEAR || !game.world.isLoaded(h.bed.x, h.bed.z)) continue;
    let body = bodies.find((m) => m.rec === h && !m.dead && m.dying === undefined);
    if (!body) {
      // (its bed's gone: it stands where it was, and sleeps on the floor)
      body = new Hand(game.scene, game.world, h.bed.x + 0.5, h.bed.y + 0.6, h.bed.z + 0.5, h);
      game.entities.addMob(body);
    }
    if (!game.isNight()) payDay(game, h, body);
  }
}
