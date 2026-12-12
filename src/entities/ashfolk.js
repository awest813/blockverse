// The ash-folk: a hardier people of the Scorchlands, three to an outpost
// (worldgen: scorchgen.js buildOutpost), one to each hut: a smith at the
// forge, a herder and a grower. They trade, like the Overworld's villagers,
// for coins, but they're wary of Overworlders: their standing with you
// starts low (Distrusted), so their prices start high, and it rises as you
// deal fairly with them (and gifts: sneak and use one holding what it likes).
//
// The record: worldMeta.outposts[id] = {name, folk: [{name, job}], standing,
// standingAt, ups, sold: {day, n: {key: count}}}. Bodies are made when you
// come near and put away when you go.

import { Mob } from './mob.js';
import { Villager } from './villagers.js';
import { B } from '../blocks/blocks.js';
import { I } from '../items/itemIds.js';
import { DAY_LENGTH_SECONDS } from '../core/constants.js';
import { worldClock } from '../core/clock.js';
import { coordRng } from '../core/rng.js';
import { OUTPOST_R, OUTPOST_HUTS } from '../world/scorchgen.js';
import { standing, shiftStanding, standingLabel, SHUNNED } from '../world/villageStanding.js';

const NEAR = 48;          // how near you come before they're about
const START = -25;        // where their regard for an Overworlder starts
const PER_DAY = 4;        // of each thing, each of them, each day
export const ASH_JOBS = { smith: 'forge-smith', herder: 'herder', grower: 'grower' };
const NAMES = ['Kael', 'Ondra', 'Vesk', 'Ruun', 'Taska', 'Brannoc', 'Ysolde', 'Hesk', 'Marro', 'Cindra', 'Dorr', 'Ilka', 'Sorn', 'Avet', 'Grath', 'Lune'];
const JOBS = ['smith', 'herder', 'grower'];

// What each sells and buys: [id, count, base price in coins] (and `min`:
// the standing it needs before they'll part with it)
export const ASH_TRADES = {
  smith: {
    sells: [[I.EMBER_SHARD, 2, 3], [B.SLAG_BRICKS, 8, 3], [B.EMBER_LANTERN, 1, 5], [I.DRAGON_BOOTS, 1, 40, 50], [I.DRAGON_HELMET, 1, 55, 50]],
    buys: [[I.IRON_INGOT, 1, 3], [I.COAL, 4, 2], [I.GOLD_INGOT, 1, 4]],
  },
  herder: {
    sells: [[I.GOAT_MILK_BUCKET, 1, 4], [I.CINDER_PORK_ROAST, 2, 3], [I.GOAT_HORN, 1, 8, 15]],
    buys: [[B.WOOL, 4, 2], [I.WHEAT, 8, 2], [I.BREAD, 2, 2], [B.HAY_BALE, 1, 3]],
  },
  grower: {
    sells: [[I.SCORCH_PEPPER, 4, 2], [I.EMBER_SHARD, 1, 2], [B.EMBERBLOOM, 2, 2]],
    buys: [[I.WHEAT_SEEDS, 8, 1], [I.APPLE, 4, 2], [I.CARROT, 6, 2], [I.POTATO, 6, 2], [I.BUCKET, 1, 3]],
  },
};
export const ASH_LIKES = { smith: [I.IRON_INGOT, I.GOLD_INGOT, I.DIAMOND], herder: [I.WHEAT, I.APPLE, B.HAY_BALE], grower: [I.APPLE, I.BREAD, I.CARROT] };

const LINES = {
  greet: ['Overworlder.', 'You smell of grass.', 'Mind the forge.', 'Ash and ember.', 'The heat suits us.'],
  warm: ['Back again, friend.', 'The forge is lit for you.', 'Our hearth is yours.'],
  cold: ['We have nothing for you.', 'Go back to your green world.'],
  thanks: ['A fair gift. We remember.', 'From the Overworld? Hm. Thank you.'],
};
const pick = (l) => l[(Math.random() * l.length) | 0];

// ---- the record ----

export function outpostRecord(game, o) {
  const meta = game.worldMeta;
  if (!meta.outposts || typeof meta.outposts !== 'object' || Array.isArray(meta.outposts)) meta.outposts = {};
  let rec = meta.outposts[o.id];
  // (a record from a save: kept if it has three folk with names and jobs)
  if (rec && !(Array.isArray(rec.folk) && rec.folk.length === 3 && rec.folk.every((f) => typeof f?.name === 'string' && JOBS.includes(f.job)))) rec = null;
  if (!rec) {
    const [cx, cz] = o.id.split(',').map(Number), rng = coordRng(game.world.gen.featureSeed ?? 1, cx, cz, 4343);
    const names = [...NAMES];
    rec = meta.outposts[o.id] = { name: o.name, standing: START, standingAt: worldClock.now, folk: JOBS.map((job) => ({ name: names.splice((rng() * names.length) | 0, 1)[0], job })) };
  }
  if (typeof rec.name !== 'string') rec.name = o.name;
  return rec;
}

const today = () => Math.floor(worldClock.now / DAY_LENGTH_SECONDS);
function soldToday(rec, key) {
  if (!rec.sold || typeof rec.sold !== 'object' || rec.sold.day !== today()) rec.sold = { day: today(), n: {} };
  return rec.sold.n[key] ?? 0;
}

// what folk f (of the outpost with record rec) offers today: {sells, buys},
// each [{id, count, price, left, locked}]
export function ashOffers(rec, f) {
  const T = ASH_TRADES[f.job], st = standing(rec);
  // (warier than the Overworld's people: their prices swing further with what they think of you)
  const charge = (base) => Math.max(1, Math.round(base * (1 - 0.6 * st / 100))), pay = (base) => Math.max(1, Math.floor(base * (1 + 0.4 * st / 100)));
  const sells = T.sells.map(([id, count, base, min = -100]) => ({ id, count, price: charge(base), left: PER_DAY - soldToday(rec, `${f.name}:s:${id}`), locked: st < min, min }));
  const buys = T.buys.map(([id, count, base]) => ({ id, count, price: pay(base), left: PER_DAY - soldToday(rec, `${f.name}:b:${id}`) }));
  return { sells, buys };
}
export function ashDeal(game, rec, f, kind, id) {
  const key = `${f.name}:${kind}:${id}`;
  soldToday(rec, key);
  rec.sold.n[key] = (rec.sold.n[key] ?? 0) + 1;
  shiftStanding(game, { name: rec.name }, rec, 2, 'trade');   // (dealing fairly: they warm to you)
}

// ---- the folk ----

export class AshFolk extends Mob {
  constructor(scene, world, x, y, z, outpost, rec, i) {
    AshFolk.next = rec.folk[i];
    super(scene, world, x, y, z);
    this.outpost = outpost;
    this.rec = rec;
    this.i = i;
    this.folk = rec.folk[i];
    this.kind = 'ashfolk';
    this.label = ASH_JOBS[this.folk.job];
    this.resident = true;
    this.fireproof = true;       // (they live by the lava)
    this.fireproofSun = true;
    this.w = 0.6; this.h = 2.0; this.health = this.maxHealth = 30;
    this.speed = 1.4; this.fleeSpeed = 3.2;
    this.countsForCap = false;
    this.noLoot = true;
    this.setName(this.folk.name);
    this.stateTime = Math.random() * 3;
  }

  buildModel() {
    const f = AshFolk.next, trim = { smith: 0xd8602a, herder: 0xb89a6a, grower: 0xc8a030 }[f.job];
    const skin = 0x8a7a72, coat = 0x2e2826;
    this.part(0.52, 0.78, 0.32, coat, 0, 1.12, 0);              // a long charcoal coat
    this.part(0.54, 0.1, 0.34, trim, 0, 0.78, 0);               // its sash
    this.part(0.42, 0.44, 0.42, skin, 0, 1.74, 0);              // ashen grey head
    this.glowPart(0.08, 0.06, 0.02, 0xffa040, -0.1, 1.8, -0.22, 1);   // ember-bright eyes
    this.glowPart(0.08, 0.06, 0.02, 0xffa040, 0.1, 1.8, -0.22, 1);
    this.part(0.5, 0.22, 0.5, coat, 0, 2.02, 0.02);             // a hood
    this.part(0.5, 0.4, 0.06, coat, 0, 1.78, 0.24);
    if (f.job === 'smith') { this.part(0.46, 0.6, 0.04, 0x5a4030, 0, 1.06, -0.18); this.part(0.1, 0.34, 0.1, 0x4a4a52, 0.42, 0.9, -0.1); this.part(0.22, 0.12, 0.14, 0x4a4a52, 0.42, 1.08, -0.1); }   // apron and hammer
    if (f.job === 'herder') this.part(0.06, 1.8, 0.06, 0x3a2a1a, 0.44, 1.0, -0.1);   // a staff
    if (f.job === 'grower') this.part(0.3, 0.2, 0.3, 0x6a4a2a, -0.42, 0.9, -0.08);   // a basket
    this.part(0.14, 0.6, 0.16, coat, -0.33, 1.12, 0);
    this.part(0.14, 0.6, 0.16, coat, 0.33, 1.12, 0);
    const leg = (x) => {
      const l = this.part(0.18, 0.7, 0.2, 0x1e1a18, x, 0.7, 0);
      l.geometry = l.geometry.clone(); l.geometry.translate(0, -0.35, 0); l.position.y = 0.7;
      return l;
    };
    this.legs = [leg(-0.13), leg(0.13)];
  }

  think(dt, player) {
    if (this.state === 'flee') { this.moving = true; this.stateTime -= dt; if (this.stateTime <= 0) this.state = 'idle'; return; }
    if (this.talkT > 0) { this.talkT -= dt; this.moving = false; this.targetYaw = Math.atan2(-(player.x - this.x), -(player.z - this.z)); return; }
    // about the yard: its hut, the forge, the pepper patch, and back
    this.stateTime -= dt;
    if (this.stateTime <= 0 || !this.to) {
      this.stateTime = 6 + Math.random() * 8;
      const o = this.outpost, r = Math.random(), [hx, hz, ddx, ddz] = OUTPOST_HUTS[this.i];
      const spots = [
        [hx, hz],                                     // home
        [hx + ddx * 4, hz + ddz * 4],                 // its doorstep
        [(Math.random() - 0.5) * 7, 3.5],             // by the forge
        [(Math.random() - 0.5) * 4, 7.5],             // the peppers
      ];
      const [dx, dz] = spots[r < 0.3 ? 0 : r < 0.55 ? 1 : r < 0.85 ? 2 : 3];
      this.to = { x: o.wx + 0.5 + dx, z: o.wz + 0.5 + dz };
    }
    if (this.goTo(dt, this.to.x, this.y, this.to.z, 0.8)) { this.moving = false; this.state = 'idle'; }
    else this.state = 'wander';
  }

  interact(player, held) {
    const g = this.fx?.game;
    if (!g || this.dying !== undefined) return false;
    const st = standing(this.rec);
    // a gift: sneak and use one with something it likes
    if (player.sneaking && held && ASH_LIKES[this.folk.job].includes(held.id)) {
      const got = shiftStanding(g, { name: this.rec.name }, this.rec, 3, 'gift');
      if (got > 0) {
        player.take?.(held.id, 1);
        player.events?.dispatchEvent(new CustomEvent('inventory'));
        this.say(pick(LINES.thanks));
        this.fx.hearts?.(this.x, this.y + 2.1, this.z);
      } else this.say('Enough. Keep it.');
      this.talkT = 2;
      return true;
    }
    if (st <= SHUNNED) { this.say(pick(LINES.cold)); this.talkT = 2; return true; }
    this.talkT = 1.5;
    g.ranchPanel.openAshFolk(this, pick(st >= 50 ? LINES.warm : LINES.greet));
    return true;
  }

  damage(amount, source) {
    const hit = super.damage(amount, source);
    const g = this.fx?.game;
    if (hit && g && (source?.inventory || source?.byPlayer) && this.dying === undefined) { shiftStanding(g, { name: this.rec.name }, this.rec, -15); this.say('You dare?'); }
    return hit;
  }

  die() {
    if (this.dying !== undefined) return;
    const g = this.fx?.game;
    if (g && this.playerHurt) shiftStanding(g, { name: this.rec.name }, this.rec, -60);
    if (g) g.hud.showLabel(`${this.folk.name} the ${this.label}, of ${this.rec.name}, has died`, true);
    const name = this.name;
    this.name = null;
    this.unsay();
    super.die();
    this.name = name;
    this.folk.gone = worldClock.now;   // (another comes to the hut in three days)
  }

  kill() { this.unsay(); super.kill(); }
}
AshFolk.prototype.say = Villager.prototype.say;
AshFolk.prototype.unsay = Villager.prototype.unsay;
AshFolk.prototype.animate = function (dt) {
  Mob.prototype.animate.call(this, dt);
  if (this.bubble) {
    this.bubble.t -= dt;
    this.bubble.sprite.position.set(this.x, this.y + this.h + 0.9, this.z);
    if (this.bubble.t <= 0) this.unsay();
  }
};

// ---- every second ----

// the outposts near (x, z) (rooted within a few chunks)
function outpostsNear(gen, x, z) {
  const out = [], cx = Math.floor(x / 16), cz = Math.floor(z / 16);
  for (let i = cx - 4; i <= cx + 4; i++) for (let j = cz - 4; j <= cz + 4; j++) { const o = gen.outpostIn(i, j); if (o) out.push(o); }
  return out;
}

let timer = 0;
export function tickAshFolk(game, dt) {
  timer -= dt;
  if (timer > 0) return;
  timer = 1;
  const p = game.player, gen = game.world.gen;
  const bodies = game.entities.mobs.filter((m) => m.kind === 'ashfolk' && !m.dead);
  if (game.dimension !== 'scorch' || !gen?.outpostIn) { for (const m of bodies) m.kill(); return; }
  for (const m of bodies) if (Math.hypot(m.outpost.wx - p.x, m.outpost.wz - p.z) > NEAR + 16) m.kill();
  for (const o of outpostsNear(gen, p.x, p.z)) {
    if (Math.hypot(o.wx - p.x, o.wz - p.z) > NEAR) continue;
    const rec = outpostRecord(game, o);
    // the "Entering" word, once a visit
    if (Math.hypot(o.wx - p.x, o.wz - p.z) < OUTPOST_R + 2 && game._outpost !== o.id) {
      game._outpost = o.id;
      game.hud.showLabel(`${rec.name}, an ash-folk outpost · ${standingLabel(standing(rec))}`);
    } else if (Math.hypot(o.wx - p.x, o.wz - p.z) > OUTPOST_R + 8 && game._outpost === o.id) game._outpost = null;
    rec.folk.forEach((f, i) => {
      // one of them dead: another comes to the hut, three days on
      if (f.gone) { if (worldClock.now - f.gone < 3 * DAY_LENGTH_SECONDS) return; f.name = NAMES.filter((n) => !rec.folk.some((o2) => o2.name === n))[(Math.random() * 10) | 0] ?? 'Kael'; delete f.gone; }
      if (bodies.some((m) => m.outpost.id === o.id && m.i === i && m.dying === undefined)) return;
      const [hx, hz] = OUTPOST_HUTS[i], x = o.wx + hx, z = o.wz + hz;
      if (!game.world.isLoaded(x, z) || game.world.getBlockW(x, o.wy, z) !== B.AIR) return;
      game.entities.addMob(new AshFolk(game.scene, game.world, x + 0.5, o.wy + 0.05, z + 0.5, o, rec, i));
    });
  }
}
