// Block interaction: targeting, breaking with progress, placing, using.

import { findFrame, lightPortal } from '../world/portal.js';
import { REACH_DISTANCE, GAMEMODE_CREATIVE, CHUNK_Y } from '../core/constants.js';
import { raycastBlocks } from '../world/raycast.js';
import { hangPainting, removePainting } from '../world/paintings.js';
import { RAILS, shapeRail, railSupported } from '../world/rails.js';
import { B, BLOCKS, blockInfo, R_SHAPE, isSolid, isWater, FENCES, DOOR_TOP, DOOR_BOTTOM, DOOR_IDS } from '../blocks/blocks.js';
import { COLOURS } from '../items/dyes.js';
import { worldBoxes, shapeBoxes } from '../blocks/shapes.js';
import { itemInfo, isBlockItem } from '../items/items.js';
import { I } from '../items/itemIds.js';
import { growCrop, cropTime, cropFamily, CROP_FAMILIES, isRipe, saplingHasRoom, stemCanFruit } from '../world/saplings.js';
import { useComposter, useTrough, describeMachine } from '../world/farmtech.js';
import { campfireCookable, addToCampfire, campfireState } from '../items/campfire.js';
import { stallContents } from '../world/stall.js';
import { usePot, potContents } from '../items/cookingPot.js';
import { useProduce, nestContents, pressContents } from '../world/produce.js';
import { mulberry32 } from '../core/rng.js';

// Blocks that open a UI instead of being a normal placement target.
const USABLE = new Set([B.CRAFTING_TABLE, B.FURNACE, B.FURNACE_LIT, B.CHEST, B.BED]);
const SAPLINGS = new Set([B.OAK_SAPLING, B.BIRCH_SAPLING, B.SPRUCE_SAPLING, B.PALM_SAPLING]);
const SOIL = new Set([B.GRASS, B.DIRT, B.SNOWY_GRASS, B.ASH, B.ASHEN_GRASS, B.SMOULDERING_ASH]);   // (a hoe makes farmland of the Scorchlands' ash too)
const LANTERNS = new Set([B.LANTERN, B.EMBER_LANTERN, B.MOTH_JAR, B.FIREFLY_JAR]);
const WALL_SWITCHES = new Set([B.LEVER, B.BUTTON]);   // (on the floor or on a wall: meta bit 2)
const SAND_SOIL = new Set([B.SAND, B.GRASS, B.DIRT]);   // a palm takes root on sand (or ordinary ground)
const BUSH_GROUND = new Set([B.GRASS, B.DIRT, B.SNOWY_GRASS]);   // where a berry bush takes root
const BOW_DRAW_TIME = 1;     // seconds to full draw
const CROPS = new Set(CROP_FAMILIES.flatMap(([a, b]) => Array.from({ length: b - a + 1 }, (_, i) => a + i)));
// Cross plants require solid ground below.
const NEEDS_GROUND = new Set([...COLOURS.map((c) => c.carpet), B.CANDLE, B.CORNFLOWER, B.CAKE, B.FIRE, B.KELP, B.SEAGRASS, B.LILY_PAD, B.SNOW_LAYER, B.TALL_GRASS, B.DANDELION, B.POPPY, B.SUGAR_CANE, B.DEAD_BUSH, B.MUSHROOM_BROWN, B.MUSHROOM_RED, B.GLOWCAP, B.EMBERBLOOM, B.PRESSURE_PLATE, B.SIGNAL_WIRE, B.SIGNAL_WIRE_ON, B.SIGNAL_RELAY, B.SIGNAL_INVERTER, B.SIGNAL_GAUGE, B.STALAGMITE, B.CACTUS, B.TORCH, ...SAPLINGS, ...CROPS, B.CAMPFIRE, B.CAMPFIRE_OFF, B.RAIL, B.BOOST_RAIL]);
// the four horizontal edges, as in shapes.js: 0 = -z, 1 = +x, 2 = +z, 3 = -x
const EDGE_DIRS = [[0, -1], [1, 0], [0, 1], [-1, 0]];
const STACKING = new Set([B.KELP, B.SUGAR_CANE, B.CACTUS]);
const CAMPFIRES = new Set([B.CAMPFIRE, B.CAMPFIRE_OFF]);
const DOORS = new Set(DOOR_IDS);
const SLABS = new Set(BLOCKS.filter((b) => b?.shape === 'slab').map((b) => b.id));
const STAIRS = new Set(BLOCKS.filter((b) => b?.shape === 'stairs').map((b) => b.id));
// ladder meta from the face clicked: the wall is behind the ladder
const wallMeta = (nx, nz) => (nz === 1 ? 0 : nx === -1 ? 1 : nz === -1 ? 2 : 3);

// Water and lava meeting: lava turns to obsidian. Call after placing either.
export function fluidContact(world, x, y, z, onFizz) {
  const id = world.getBlockW(x, y, z);
  if (id !== B.WATER && id !== B.LAVA) return;
  let fizz = false;
  for (const [dx, dy, dz] of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]) {
    const n = world.getBlockW(x + dx, y + dy, z + dz);
    if (id === B.WATER && n === B.LAVA) { world.setBlock(x + dx, y + dy, z + dz, B.OBSIDIAN); fizz = true; }
    if (id === B.LAVA && (n === B.WATER || BLOCKS[n]?.waterlogged)) { world.setBlock(x, y, z, B.OBSIDIAN); fizz = true; break; }
  }
  if (fizz) onFizz?.();
}

// Water doesn't flow, so a cell opened up beside or under water fills from
// it: digging into the seabed or beside a lake leaves no air pocket or wall
// of water. (One cell: a cave broken into stays dry beyond the hole.)
const SIDES_AND_UP = [[1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1], [0, 1, 0]];
export function settleWater(world, x, y, z, onFizz) {
  if (world.getBlockW(x, y, z) !== B.AIR) return false;
  if (!SIDES_AND_UP.some(([dx, dy, dz]) => isWater(world.getBlockW(x + dx, y + dy, z + dz)))) return false;
  world.setBlock(x, y, z, B.WATER);
  fluidContact(world, x, y, z, onFizz);
  return true;
}

// blocks that can't go into water (they'd go out, or leave an air pocket)
const NOT_IN_WATER = new Set([B.TORCH, B.FIRE, B.CAMPFIRE]);

// item stacks stored in a block entity (furnace slots, chest slots)
export function entityContents(st) {
  if (!st) return [];
  if (st.kind === 'furnace') return [st.input, st.fuel, st.output].filter(Boolean);
  if (st.kind === 'chest') return st.slots.filter(Boolean);
  if (st.kind === 'campfire') return st.slots.filter(Boolean).map((s) => ({ id: s.id, count: 1 }));
  if (st.kind === 'trough') return st.slots.filter(Boolean);
  if (st.kind === 'pot') return potContents(st);
  if (st.kind === 'composter' && st.level >= 7) return [{ id: I.BONE_MEAL, count: 1 }];   // a full one's bone meal
  if (st.kind === 'nest') return nestContents(st);
  if (st.kind === 'shearer') return Number.isInteger(st.dur) && st.dur > 0 ? [{ id: I.SHEARS, count: 1, dur: Math.min(238, st.dur) }] : [];   // (its shears, as worn as they are)
  if (st.kind === 'churn') return Number.isInteger(st.milk) && st.milk > 0 ? [{ id: I.MILK_BUCKET, count: Math.min(4, st.milk) }] : [];   // (the milk not yet churned, back in buckets)
  if (st.kind === 'press') return pressContents(st);   // (the cheese that's ready)
  if (st.kind === 'stall') return stallContents(st);
  if (st.kind === 'frame') return st.item ? [st.item] : [];
  if (st.kind === 'stand') return [...(st.armor ?? []), st.held].filter(Boolean);   // (the shelf, the till, the empties)
  return [];
}

// what decides how a block breaks: the held tool's class, tier and speed
const toolKey = (stack) => {
  const t = stack ? itemInfo(stack.id)?.tool : null;
  return t ? `${t.class}:${t.tier}:${t.speed}` : '';
};

const PLACED_LEAVES = new Set([B.OAK_LEAVES, B.BIRCH_LEAVES, B.SPRUCE_LEAVES, B.PALM_LEAVES, B.CHARRED_LEAVES]);
const SHEARABLE = new Set([B.OAK_LEAVES, B.BIRCH_LEAVES, B.SPRUCE_LEAVES, B.PALM_LEAVES, B.TALL_GRASS, B.DEAD_BUSH]);

export class Interaction {
  constructor(world, player, callbacks) {
    this.world = world;
    this.player = player;
    this.cb = callbacks; // { spawnDrops(x,y,z,drops), openUI(kind, pos), playSound(name, opts), attackRay(origin, dir) }

    this.target = null;         // current raycast hit
    this.breakTarget = null;    // block being broken
    this.breakProgress = 0;     // 0..1
    this.breakTime = 0;         // seconds needed
    this.placeCooldown = 0;
    this.breakCooldown = 0;
    this.useCooldown = 0;
    this.dropRng = mulberry32((Math.random() * 2 ** 31) | 0);
    this.bowCharge = 0;         // 0..1 while drawing a bow
    this.eating = null;         // {id, slot, t, need, auto} while eating or drinking
  }

  update(input, dt, uiOpen) {
    const p = this.player;
    this.placeCooldown = Math.max(0, this.placeCooldown - dt);
    this.breakCooldown = Math.max(0, this.breakCooldown - dt);
    this.useCooldown = Math.max(0, this.useCooldown - dt);

    if (uiOpen || p.dead) {
      this.target = null;
      this.bowCharge = 0;   // menus/pauses cancel a draw instead of firing on resume
      this.eating = null;
      p.usingItem = false;
      this.resetBreaking();
      return;
    }

    const origin = { x: p.x, y: p.eyeY, z: p.z };
    const dir = p.lookDir();
    this.target = raycastBlocks(this.world, origin, dir, REACH_DISTANCE);

    // ---- breaking (left mouse) ----   (not while eating or drawing a bow)
    if (input.mouseDown(0) && this.target && !p.usingItem && this.bowCharge === 0) {
      const t = this.target;
      // a different block, or a different tool in hand (switching to a bare
      // fist mid-dig used to keep the pickaxe's speed and drops, wear-free);
      // a picked-up block landing in an empty hand changes nothing
      if (!this.breakTarget || this.breakTarget.x !== t.x || this.breakTarget.y !== t.y || this.breakTarget.z !== t.z
        || toolKey(p.heldStack()) !== this.breakTool) {
        this.startBreaking(t);
      }
      if (this.breakTarget) {
        const info = blockInfo(this.breakTarget.id);
        if (info.hardness < 0) {
          // unbreakable
        } else if (p.mode === GAMEMODE_CREATIVE) {
          if (this.breakCooldown <= 0) {
            this.finishBreak(true);
            this.breakCooldown = 0.22;
          }
        } else {
          // digging underwater or while airborne is slow going
          const slow = (p.headInWater ? 5 : 1) * (!p.onGround && !p.flying && !p.onLadder ? 5 : 1);
          this.breakProgress += dt / (this.breakTime * slow);
          if (this.breakProgress >= 1) this.finishBreak(false);
          else if (Math.random() < dt * 6) {
            this.cb.playSound('hit', { block: info.sound });
            this.cb.blockBits?.(this.breakTarget.x, this.breakTarget.y, this.breakTarget.z, this.breakTarget.id, 3);
          }
        }
      }
    } else {
      this.resetBreaking();
    }

    // ---- eating: hold use (touch: one tap) until the food is gone ----
    const held = p.heldStack();
    this.inputMode = input.altInput;
    if (this.eating) {
      const e = this.eating;
      if (!held || held.id !== e.id || p.selected !== e.slot || (!e.auto && !input.mouseDown(2))) {
        this.eating = null;   // let go, or switched items: stop
      } else {
        e.t += dt;
        if (Math.floor(e.t / 0.27) !== Math.floor((e.t - dt) / 0.27)) {
          this.cb.playSound('eat', {});
          if (!itemInfo(e.id)?.drink) this.cb.crumbs?.(e.id);
        }
        if (e.t >= e.need) {
          this.finishEating(held);
          this.eating = null;
          this.useCooldown = 0.35;
        }
        p.usingItem = !!this.eating;
        return;
      }
    }
    p.usingItem = false;

    // ---- bow: hold right mouse to draw, release to shoot ----
    // a bow still opens chests, tables, furnaces and beds (unless already drawing)
    const aimingAtUsable = this.target && USABLE.has(this.target.id) && !p.sneaking && this.bowCharge === 0;
    if (held && itemInfo(held.id)?.bow && !aimingAtUsable) {
      const hasArrows = p.mode === GAMEMODE_CREATIVE || p.countOf(I.ARROW) > 0;
      if (input.mouseDown(2) && hasArrows) {
        if (this.bowCharge === 0) this.cb.playSound('bowdraw', {});
        this.bowCharge = Math.min(1, this.bowCharge + dt / BOW_DRAW_TIME);
      } else if (this.bowCharge > 0) {
        this.cb.fireBow?.(this.bowCharge);
        this.bowCharge = 0;
      }
      return;
    }
    this.bowCharge = 0;

    // ---- using / placing (right mouse, button 2) ----
    if (!input.mouseDown(2)) this.heldUse = null;   // (some uses want a fresh press)
    if (input.mouseDown(2) && this.placeCooldown <= 0 && this.useCooldown <= 0) {
      this.useOrPlace();
      this.placeCooldown = 0.24;
    }
  }

  startBreaking(t) {
    const p = this.player;
    const info = blockInfo(t.id);
    this.breakTarget = { x: t.x, y: t.y, z: t.z, id: t.id };
    this.breakProgress = 0;
    this.breakTool = toolKey(p.heldStack());

    // Break time: hardness * 1.5 when properly tooled (or no tool needed),
    // *5 when the right tool class is missing or tier too low.
    const held = p.heldStack();
    const tool = held ? itemInfo(held.id)?.tool : null;
    let mult = 1;
    if (info.tool && tool && tool.class === info.tool) mult = tool.speed;
    const canHarvest = info.minTier === 0 || (tool && tool.class === info.tool && tool.tier >= info.minTier);
    this.breakCanHarvest = canHarvest;
    const base = info.hardness * (canHarvest || !info.tool ? 1.5 : 5);
    this.breakTime = Math.max(0.05, base / mult);
  }

  resetBreaking() {
    this.breakTarget = null;
    this.breakProgress = 0;
  }

  finishBreak(creative) {
    const t = this.breakTarget;
    if (!t) return;
    const p = this.player;
    const info = blockInfo(t.id);

    // a painting comes down whole (one painting drops, from this cell)
    if (t.id === B.PAINTING) removePainting(this.world, t.x, t.y, t.z);
    // spill a container's contents before setBlock clears its block entity
    const contents = entityContents(this.world.blockEntityAt(t.x, t.y, t.z));
    if (contents.length) this.cb.spawnDrops(t.x + 0.5, t.y + 0.5, t.z + 0.5, contents.map((s) => ({ ...s })));

    // ice cut out with a pickaxe comes away whole; broken any other way, ice
    // over water (or on the ground) melts back to water, with nothing to pick up
    const below = this.world.getBlockW(t.x, t.y - 1, t.z);
    const lifted = t.id === B.ICE && itemInfo(p.heldStack()?.id)?.tool?.class === 'pickaxe';
    const melts = t.id === B.ICE && !lifted && (isWater(below) || isSolid(below));
    this.world.setBlock(t.x, t.y, t.z, info.waterlogged || melts ? B.WATER : B.AIR);
    this.cb.playSound('break', { block: info.sound });
    this.cb.blockBits?.(t.x, t.y, t.z, t.id, 14);
    // the bed you'd wake at: say so now, not after you die
    const bed = p.bedPos;
    if (t.id === B.BED && bed && bed.x === t.x && bed.y === t.y && bed.z === t.z) {
      p.bedPos = null;
      this.cb.notify?.('Your bed is gone: you\u2019ll wake at the world spawn until you sleep in another');
    }
    // a door's other half goes with it
    if (DOOR_TOP[t.id] !== undefined && this.world.getBlockW(t.x, t.y + 1, t.z) === DOOR_TOP[t.id]) this.world.setBlock(t.x, t.y + 1, t.z, B.AIR);
    if (DOOR_BOTTOM[t.id] !== undefined && this.world.getBlockW(t.x, t.y - 1, t.z) === DOOR_BOTTOM[t.id]) {
      this.world.setBlock(t.x, t.y - 1, t.z, B.AIR);
      if (!creative) this.cb.spawnDrops(t.x + 0.5, t.y - 0.7, t.z + 0.5, [{ id: DOOR_BOTTOM[t.id], count: 1 }]);
    }

    settleWater(this.world, t.x, t.y, t.z, () => this.cb.playSound('sizzle', {}));
    this.dropUnsupported(t.x, t.y, t.z, !creative);

    if (!creative) {
      // shears snip leaves, grass and bushes off whole
      const shearing = p.heldStack()?.id === I.SHEARS && SHEARABLE.has(t.id);
      if (shearing) this.cb.spawnDrops(t.x + 0.5, t.y + 0.3, t.z + 0.5, [{ id: t.id, count: 1 }]);
      else if (t.id === B.ICE && !lifted) { /* melted */ }
      else if (this.breakCanHarvest) this.spawnBlockDrops(t.x, t.y, t.z, info, true);
      // tools wear on real digging (and shears on what they cut), not on
      // crops, flowers, grass or torches that break at a touch
      if (shearing || info.hardness > 0.05) p.damageHeldTool(1);
      p.addExhaustion(0.03);
    }
    this.resetBreaking();
  }

  // a boat goes on the first open water you look at (or on top of the block aimed at)
  placeBoat(t) {
    const p = this.player, d = p.lookDir(), w = this.world;
    let spot = null;
    for (let s = 0.3; s <= 5 && !spot; s += 0.1) {
      const x = p.x + d.x * s, y = p.eyeY + d.y * s, z = p.z + d.z * s;
      const bx = Math.floor(x), by = Math.floor(y), bz = Math.floor(z), id = w.getBlockW(bx, by, bz);
      if (isWater(id) && !isWater(w.getBlockW(bx, by + 1, bz)) && !isSolid(w.getBlockW(bx, by + 1, bz))) spot = [bx + 0.5, by + 1 - 0.1, bz + 0.5];
      else if (isSolid(id)) break;
    }
    if (!spot && t && t.ny === 1 && isSolid(t.id)) spot = [t.x + 0.5, t.y + 1, t.z + 0.5];
    if (!spot) return false;
    this.cb.placeVehicle?.('boat', spot[0], spot[1], spot[2], p.yaw);
    if (p.mode !== GAMEMODE_CREATIVE) { p.consumeHeld(1); p.events.dispatchEvent(new CustomEvent('inventory')); }
    this.cb.playSound('place', { block: 'wood' });
    this.useCooldown = 0.4;
    return true;
  }

  useStand(t, held) {
    const p = this.player, w = this.world;
    const st = w.blockEntityAt(t.x, t.y, t.z) ?? { kind: 'stand', armor: [null, null, null, null], held: null };
    st.armor ??= [null, null, null, null];
    const done = () => {
      w.setBlockEntity(t.x, t.y, t.z, st);
      w.markModified(t.x, t.z);
      p.events.dispatchEvent(new CustomEvent('inventory'));
      this.cb.playSound('equip', {});
      return true;
    };
    if (p.sneaking) {
      // a quick change: everything worn for everything it wears
      if (!st.armor.some(Boolean) && !p.armor.some(Boolean)) return false;
      [st.armor, p.armor] = [[...p.armor], [...st.armor]];
      return done();
    }
    const slot = held ? itemInfo(held.id)?.armor?.slot : undefined;
    if (held && slot !== undefined) {
      p.inventory[p.selected] = st.armor[slot];
      st.armor[slot] = held;
      return done();
    }
    if (held) {
      p.inventory[p.selected] = st.held ?? null;
      st.held = held;
      return done();
    }
    // empty-handed: what it holds first, then its armour from the top
    if (st.held) { p.inventory[p.selected] = st.held; st.held = null; return done(); }
    const i = st.armor.findIndex(Boolean);
    if (i < 0) return false;
    p.inventory[p.selected] = st.armor[i];
    st.armor[i] = null;
    return done();
  }

  useFrame(t, held) {
    const p = this.player, w = this.world;
    const st = w.blockEntityAt(t.x, t.y, t.z) ?? { kind: 'frame', item: null };
    const meta = w.getMetaW(t.x, t.y, t.z);
    if (st.item && p.sneaking) {
      if (p.giveStack({ ...st.item }) > 0) this.cb.spawnDrops(t.x + 0.5, t.y + 0.5, t.z + 0.5, [{ ...st.item }], true);
      st.item = null;
      w.setBlock(t.x, t.y, t.z, B.ITEM_FRAME, meta & 3);   // (set first: setBlock clears block entities)
      w.setBlockEntity(t.x, t.y, t.z, st);
      p.events.dispatchEvent(new CustomEvent('inventory'));
      this.cb.playSound('pickup', {});
      return true;
    }
    if (st.item) {
      w.setBlock(t.x, t.y, t.z, B.ITEM_FRAME, (meta & 3) | ((((meta >> 2) + 1) & 7) << 2));
      w.setBlockEntity(t.x, t.y, t.z, st);
      this.cb.playSound('click', {});
      return true;
    }
    if (!held || p.sneaking) return false;
    st.item = { ...held, count: 1 };   // (one of the stack, with its wear and name)
    w.setBlock(t.x, t.y, t.z, B.ITEM_FRAME, meta & 3);
    w.setBlockEntity(t.x, t.y, t.z, st);
    if (p.mode !== GAMEMODE_CREATIVE) { p.consumeHeld(1); p.events.dispatchEvent(new CustomEvent('inventory')); }
    this.cb.playSound('equip', {});
    return true;
  }

  // A block at (x, y, z) has just gone: break whatever depended on it —
  // plants, torches, doors and standing signs on top (a whole kelp stalk),
  // ladders and wall signs hung on its sides.
  dropUnsupported(x, y, z, drops = true) {
    const w = this.world;
    for (let yy = y + 1; yy < y + 32; yy++) {
      const above = w.getBlockW(x, yy, z);
      const standing = (above === B.OAK_SIGN && !(w.getMetaW(x, yy, z) & 4)) || (LANTERNS.has(above) && !(w.getMetaW(x, yy, z) & 1)) || (WALL_SWITCHES.has(above) && !(w.getMetaW(x, yy, z) & 4));
      const hung = above === B.TORCH && (w.getMetaW(x, yy, z) & 4);   // (a wall torch doesn't need the block under it)
      if ((!NEEDS_GROUND.has(above) || hung) && DOOR_TOP[above] === undefined && !standing) break;
      const ainfo = blockInfo(above);
      if (DOOR_TOP[above] !== undefined) w.setBlock(x, yy + 1, z, B.AIR);
      // a campfire's food spills before setBlock clears it
      const contents = entityContents(w.blockEntityAt(x, yy, z));
      if (contents.length) this.cb.spawnDrops(x + 0.5, yy + 0.5, z + 0.5, contents.map((s) => ({ ...s })));
      w.setBlock(x, yy, z, ainfo.waterlogged ? B.WATER : B.AIR);
      if (drops) this.spawnBlockDrops(x, yy, z, ainfo, true);
      if (!STACKING.has(above)) break;   // whole stalks: kelp, cane, cactus
    }
    const hung = w.getBlockW(x, y - 1, z);
    if (LANTERNS.has(hung) && (w.getMetaW(x, y - 1, z) & 1)) {   // a hanging lantern
      w.setBlock(x, y - 1, z, B.AIR);
      if (drops) this.spawnBlockDrops(x, y - 1, z, blockInfo(hung), true);
    }
    if (w.getBlockW(x, y - 1, z) === B.STALACTITE) {   // (and one hung from it)
      w.setBlock(x, y - 1, z, B.AIR);
      if (drops) this.spawnBlockDrops(x, y - 1, z, blockInfo(B.STALACTITE), true);
    }
    for (let e = 0; e < 4; e++) {
      const [dx, dz] = EDGE_DIRS[e];
      const nx = x - dx, nz = z - dz;   // a neighbour hanging on its edge e would face us
      const id = w.getBlockW(nx, y, nz);
      if (id === B.PAINTING && (w.getMetaW(nx, y, nz) & 3) === e) {
        removePainting(w, nx, y, nz);
        if (drops) this.cb.spawnDrops(nx + 0.5, y + 0.5, nz + 0.5, [{ id: B.PAINTING, count: 1 }]);
        continue;
      }
      if (id !== B.LADDER && id !== B.ITEM_FRAME && id !== B.OAK_SIGN && id !== B.TORCH && !WALL_SWITCHES.has(id)) continue;
      const meta = w.getMetaW(nx, y, nz);
      const edge = id === B.LADDER || id === B.ITEM_FRAME ? meta & 3 : WALL_SWITCHES.has(id) || id === B.TORCH ? ((meta & 4) ? meta & 3 : -1) : (meta & 4) ? ((meta & 3) + 2) & 3 : -1;
      if (edge !== e) continue;
      const held = entityContents(w.blockEntityAt(nx, y, nz));   // (a frame's item falls with it)
      if (held.length && drops) this.cb.spawnDrops(nx + 0.5, y + 0.5, nz + 0.5, held.map((s) => ({ ...s })));
      w.setBlock(nx, y, nz, B.AIR);
      if (drops) this.spawnBlockDrops(nx, y, nz, blockInfo(id), true);
    }
  }

  spawnBlockDrops(x, y, z, info, harvest) {
    if (!harvest) return;
    let drops = [];
    if (info.drop === null) drops = [];
    else if (info.drop === undefined) drops = [{ id: info.id, count: 1 }];
    else if (typeof info.drop === 'number') drops = [{ id: info.drop, count: 1 }];
    else if (typeof info.drop === 'function') drops = info.drop(this.dropRng) ?? [];
    if (drops.length) this.cb.spawnDrops(x + 0.5, y + 0.3, z + 0.5, drops);
  }

  useOrPlace() {
    const p = this.player;
    const t = this.target;
    const held = p.heldStack();

    // the composter takes plant scraps; the trough takes animal feed; the
    // machines say what they're up to
    if (t && t.id === B.COMPOSTER && !p.sneaking && useComposter(this, t, held)) { this.useCooldown = 0.2; return; }
    // a fence post: tie up the animals you're leading (or take back the ones tied there)
    if (t && FENCES.has(t.id) && !p.sneaking && this.cb.tieLeashes?.(t)) { this.useCooldown = 0.3; return; }
    // a goat horn calls your horses and camels
    if (held?.id === I.GOAT_HORN) { this.cb.blowHorn?.(); this.useCooldown = 3; return; }
    // the shepherd's whistle: come here (sneak: go home)
    if (held?.id === I.WHISTLE) { this.cb.whistle?.(p.sneaking); this.useCooldown = 1.5; return; }
    // the ranch's ledger, and the market stall
    if (held?.id === I.LEDGER) { this.cb.openLedger?.(); this.useCooldown = 0.5; return; }
    // (whatever's in your hand, as a chest opens: it's often the very thing
    // you came to sell; sneak to set a block on it)
    if (t && t.id === B.MARKET_STALL && !p.sneaking) { this.cb.openMarket?.(t); this.useCooldown = 0.5; return; }
    if (t && t.id === B.TROUGH && !p.sneaking && useTrough(this, t, held)) { this.useCooldown = 0.25; return; }
    // a ripe berry bush: pick it (it grows them again)
    if (t && t.id === B.BERRY_BUSH_3 && !p.sneaking && !(held && isBlockItem(held.id)) && held?.id !== I.BONE_MEAL) { this.pickBerries(t); this.useCooldown = 0.3; return; }
    // the nest, the churn and the cheese press
    if (t && (t.id === B.NEST || t.id === B.CHURN || t.id === B.CHEESE_PRESS || t.id === B.BEEHIVE) && !p.sneaking && useProduce(this, t, held)) { this.useCooldown = 0.25; return; }
    // a cake: a slice at a time
    if (t && t.id === B.CAKE && !p.sneaking && this.eatCake(t)) { this.useCooldown = 0.45; return; }
    // the cooking pot: water, food, then bowls
    if (t && t.id === B.COOKING_POT && !p.sneaking
      && usePot(this, t, held, { creative: p.mode === GAMEMODE_CREATIVE, itemName: (id) => itemInfo(id)?.display ?? '?' })) { this.useCooldown = Math.max(this.useCooldown, 0.25); return; }
    // new shears for the auto-shearer
    if (t && t.id === B.SHEARER && held?.id === I.SHEARS && !p.sneaking) {
      const st = this.world.blockEntityAt(t.x, t.y, t.z) ?? { kind: 'shearer', dur: 0 };
      const old = Number.isInteger(st.dur) && st.dur > 0 ? st.dur : 0;
      st.dur = held.dur ?? 238;
      this.world.setBlockEntity(t.x, t.y, t.z, st);
      if (p.mode !== GAMEMODE_CREATIVE) {
        p.consumeHeld(1);
        // the pair it had comes back out
        if (old) { if (!p.inventory[p.selected]) p.inventory[p.selected] = { id: I.SHEARS, count: 1, dur: old }; else this.cb.spawnDrops(p.x, p.y + 1, p.z, [{ id: I.SHEARS, count: 1, dur: old }], true); }
        p.events.dispatchEvent(new CustomEvent('inventory'));
      }
      this.cb.playSound('equip', {});
      this.cb.notify?.(`Shears fitted: good for ${st.dur} fleeces`);
      this.useCooldown = 0.3;
      return;
    }
    if (t && (t.id === B.HARVESTER || t.id === B.COLLECTOR || t.id === B.SPRINKLER || t.id === B.SHEARER || t.id === B.MILKER) && !p.sneaking && !(held && isBlockItem(held.id))) {
      // (a lever beside it has it switched off: world/signals.js)
      const off = t.id !== B.SPRINKLER && this.cb.signalled?.(t.x, t.y, t.z);
      this.cb.notify?.(off ? `${describeMachine(this.world, t).split(':')[0]}: switched off by a signal` : describeMachine(this.world, t));
      this.useCooldown = 0.3;
      return;
    }

    // throw a lever, press a button, set a relay's delay (world/signals.js)
    if (t && (t.id === B.LEVER || t.id === B.BUTTON || t.id === B.SIGNAL_RELAY || t.id === B.SUN_SENSOR) && !p.sneaking) {
      this.cb.useSwitch?.(t.x, t.y, t.z);
      this.useCooldown = 0.25;
      return;
    }

    // an item frame: put the held item in, turn it, or (sneaking) take it back
    if (t && t.id === B.ITEM_FRAME && this.useFrame(t, held)) { this.useCooldown = 0.25; return; }
    // an armour stand: dress it, give it something to hold, take things back, or swap outfits
    if (t && t.id === B.ARMOUR_STAND && this.useStand(t, held)) { this.useCooldown = 0.3; return; }

    // right-click a sign to change what it says
    if (t && t.id === B.OAK_SIGN && !p.sneaking) {
      this.cb.editSign?.(t.x, t.y, t.z);
      this.useCooldown = 0.3;
      return;
    }

    // fence gates and trapdoors swing open and shut
    if (t && (t.id === B.OAK_FENCE_GATE || t.id === B.OAK_TRAPDOOR) && !p.sneaking) {
      const meta = this.world.getMetaW(t.x, t.y, t.z) ^ 4;
      if (this.shapeHitsPlayer(t.x, t.y, t.z, t.id, meta)) return;   // don't shut it on yourself
      this.world.setBlock(t.x, t.y, t.z, t.id, meta);
      this.cb.playSound('door', { open: !!(meta & 4) });
      this.useCooldown = 0.25;
      return;
    }

    // doors open and shut (both halves)
    if (t && DOORS.has(t.id) && !p.sneaking) {
      const base = DOOR_BOTTOM[t.id] ?? t.id, top = DOOR_TOP[base];
      const lowerY = t.id === top ? t.y - 1 : t.y;
      if (this.world.getBlockW(t.x, lowerY, t.z) !== base) return;   // a stray top half (blown off its base)
      const meta = this.world.getMetaW(t.x, lowerY, t.z) ^ 4;
      if (this.shapeHitsPlayer(t.x, lowerY, t.z, base, meta) || this.shapeHitsPlayer(t.x, lowerY + 1, t.z, base, meta)) return;
      this.world.setBlock(t.x, lowerY, t.z, base, meta);
      if (this.world.getBlockW(t.x, lowerY + 1, t.z) === top) this.world.setBlock(t.x, lowerY + 1, t.z, top, meta);
      this.cb.playSound('door', { open: !!(meta & 4) });
      this.useCooldown = 0.25;
      return;
    }

    // 1) use a block (crafting table, furnace) — unless sneaking
    if (t && USABLE.has(t.id) && !p.sneaking) {
      const kind = { [B.CRAFTING_TABLE]: 'crafting', [B.CHEST]: 'chest', [B.BED]: 'bed' }[t.id] ?? 'furnace';
      if (kind === 'chest') this.cb.playSound('chest', {});
      this.cb.openUI(kind, t);
      return;
    }

    // 2) start eating (or drinking) — it takes a moment
    if (held) {
      const info = itemInfo(held.id);
      // (full up, you'd still take a cure for venom or something hot in the cold)
      const wantsIt = info?.drink || p.hunger < 20 || (info?.heal && p.health < p.maxHealth) || (info?.cures && p.poisonTime > 0) || (info?.warms && p.freeze > 0.3 && !(p.warmTime > 0));
      const cooking = t && CAMPFIRES.has(t.id) && campfireCookable(held.id);   // raw food goes on the fire
      const planting = (info?.places && t?.id === B.FARMLAND && t.ny === 1)     // a carrot aimed at farmland is planted
        || (held.id === I.BERRIES && t && BUSH_GROUND.has(t.id) && t.ny === 1)   // (and berries on the grass)
        || (info?.block && t?.ny === 1 && this.canSetDown(t));                   // (and a mushroom set on the ground)
      const feeding = t && (t.id === B.TROUGH || t.id === B.COMPOSTER);          // or goes in the trough / composter
      if ((info?.food || info?.drink) && wantsIt && !cooking && !planting && !feeding && p.mode !== GAMEMODE_CREATIVE) {
        this.eating = { id: held.id, slot: p.selected, t: 0, need: info.eatTime, auto: this.inputMode === 'touch' };
        this.cb.playSound('eat', {});
        return;
      }
    }

    // 3) item actions: equip armour, till, plant, fertilise, light TNT
    if (held && this.useItem(held, t)) return;
    if (held?.id === B.LILY_PAD) return;   // only ever floats on water (handled above)

    // 4) place a block
    if (!t || !held || !isBlockItem(held.id)) return;
    const info = blockInfo(held.id);

    // a painting hangs on the wall clicked, as big as will fit there
    if (info.id === B.PAINTING) {
      if (t.ny !== 0 || !isSolid(t.id) || blockInfo(t.id).replaceable) return;
      if (!hangPainting(this.world, t.x + t.nx, t.y, t.z + t.nz, wallMeta(t.nx, t.nz), () => this.dropRng())) return;
      this.cb.playSound('place', { block: 'wood' });
      if (p.mode !== GAMEMODE_CREATIVE) p.consumeHeld(1);
      this.placeCooldown = 0.25;
      return;
    }

    // a slab on its matching half-slab completes the full block
    if (SLABS.has(info.id) && t.id === info.id) {
      const top = this.world.getMetaW(t.x, t.y, t.z) & 1;
      if (((t.ny === 1 && !top) || (t.ny === -1 && top)) && !this.intersectsPlayer(t.x, t.y, t.z)) {
        this.world.setBlock(t.x, t.y, t.z, info.full);
        this.cb.playSound('place', { block: info.sound });
        if (p.mode !== GAMEMODE_CREATIVE) p.consumeHeld(1);
        return;
      }
    }

    // target position: replaceable blocks are overwritten in place
    let px = t.x, py = t.y, pz = t.z;
    const targetInfo = blockInfo(t.id);
    if (!targetInfo.replaceable) {
      px += t.nx; py += t.ny; pz += t.nz;
    }
    const existing = this.world.getBlockW(px, py, pz);
    // ...or into the empty half of a slab of the same kind
    if (SLABS.has(info.id) && existing === info.id) {
      if (this.intersectsPlayer(px, py, pz)) return;
      this.world.setBlock(px, py, pz, info.full);
      this.cb.playSound('place', { block: info.sound });
      if (p.mode !== GAMEMODE_CREATIVE) p.consumeHeld(1);
      return;
    }
    if (!blockInfo(existing).replaceable) return;
    // underwater plants need water; nothing else floats on it
    if (info.waterlogged && existing !== B.WATER) return;
    if (existing === B.WATER && NOT_IN_WATER.has(info.id)) return;
    if ((info.id === B.LADDER || info.id === B.ITEM_FRAME) && (t.ny !== 0 || !isSolid(t.id))) return;

    // lanterns hang under a block (clicked from below) or stand on one
    let hang = false;
    if (LANTERNS.has(info.id)) {
      hang = t.ny === -1 && isSolid(this.world.getBlockW(px, py + 1, pz));
      if (!hang && !this.supportsTop(px, py - 1, pz)) return;
    }

    // a stalactite hangs from the underside of a block
    if (info.id === B.STALACTITE && !isSolid(this.world.getBlockW(px, py + 1, pz))) return;

    // a torch set against the side of a block hangs on it
    const wallTorch = info.id === B.TORCH && t.ny === 0 && isSolid(t.id) && blockInfo(t.id).opacity >= 15;
    // support requirement for plants/torches
    if (NEEDS_GROUND.has(info.id) && !wallTorch) {
      const below = this.world.getBlockW(px, py - 1, pz);
      if (!this.supportsTop(px, py - 1, pz) && !(info.id === B.KELP && below === B.KELP)) return;
      if (SAPLINGS.has(info.id) && !(info.id === B.PALM_SAPLING ? SAND_SOIL : SOIL).has(below)) return;
    }

    // don't place a solid block inside the player
    if (info.solid && this.intersectsPlayer(px, py, pz)) return;
    if (info.solid && this.cb.mobInBlock?.(px, py, pz)) return;   // not on top of an animal (it would be squeezed out upward)

    // orientation for blocks with a "front" face: face the player
    let meta = 0;
    const tex = info.textures;
    if (typeof tex === 'object' && tex.front) {
      // yaw quadrant: which way the player looks; block front faces back at them
      const yaw = ((p.yaw % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
      const quad = Math.round(yaw / (Math.PI / 2)) % 4;
      // player looks -z at yaw 0 -> front should face +z... map: quad 0 (-z look) => front=+z(2)
      meta = [2, 1, 0, 3][quad];
    }

    if (info.id === B.LADDER || info.id === B.ITEM_FRAME) meta = wallMeta(t.nx, t.nz);
    if (LANTERNS.has(info.id)) meta = hang ? 1 : 0;
    if (PLACED_LEAVES.has(info.id)) meta = 1;   // (a player's leaves never wither: blockUpdates.js)
    const yawQuad = Math.round((((p.yaw % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2)) / (Math.PI / 2)) % 4;
    if (info.id === B.ARMOUR_STAND) meta = [2, 1, 0, 3][yawQuad];   // facing you
    if (STAIRS.has(info.id)) {
      // climb away from the player; upside down against a ceiling or a block's upper half
      const fy = (t.point?.y ?? py) - Math.floor(t.point?.y ?? py);
      meta = [0, 3, 2, 1][yawQuad] | (t.ny === -1 || (t.ny === 0 && fy > 0.5) ? 4 : 0);
    }
    if (info.id === B.OAK_FENCE_GATE) meta = yawQuad & 1 ? 1 : 0;
    if (wallTorch) meta = wallMeta(t.nx, t.nz) | 4;   // (bit 2: on a wall, leaning out from edge meta & 3)
    if (info.axis) meta = t.ny !== 0 ? 0 : t.nx !== 0 ? 1 : 2;   // a log lies the way of the face it's set on
    if (info.id === B.OAK_TRAPDOOR) {
      // on a block's side: hung from it, in the half you aimed at; else from the edge nearest you
      const fy = (t.point?.y ?? py) - Math.floor(t.point?.y ?? py);
      if (t.ny === 0) meta = wallMeta(t.nx, t.nz) | (fy > 0.5 ? 8 : 0);
      else meta = [2, 1, 0, 3][yawQuad] | (t.ny === -1 ? 8 : 0);
    }
    if (info.id === B.SIGNAL_RELAY || info.id === B.SIGNAL_INVERTER || info.id === B.SIGNAL_GAUGE) meta = [0, 3, 2, 1][yawQuad];   // its signal goes the way you face
    if (info.id === B.SIGNAL_GAUGE) {
      // its back to the container beside it (the one behind it as you face
      // first, else any), so it reads that whichever way you set it down
      const READ = new Set([B.CHEST, B.FURNACE, B.FURNACE_LIT, B.TROUGH, B.COMPOSTER, B.ITEM_FRAME]);
      const order = [meta, ...[0, 1, 2, 3].filter((e) => e !== meta)];
      const e = order.find((f) => READ.has(this.world.getBlockW(px - EDGE_DIRS[f][0], py, pz - EDGE_DIRS[f][1])));
      if (e !== undefined) meta = e;
    }
    if (info.id === B.PUSHER || info.id === B.GRIP_PUSHER) meta = p.pitch > 0.8 ? 4 : p.pitch < -0.8 ? 5 : [0, 3, 2, 1][yawQuad];   // it pushes the way you look
    if (WALL_SWITCHES.has(info.id)) {
      if (t.ny === 0) {
        if (!isSolid(t.id)) return;
        meta = wallMeta(t.nx, t.nz) | 4;   // on the wall clicked
      } else {
        if (t.ny !== 1 || !this.supportsTop(px, py - 1, pz)) return;
        meta = [0, 3, 2, 1][yawQuad];      // on the floor, the lever's throw toward you
      }
    }
    if (info.id === B.OAK_SIGN) {
      if (t.ny === 0) {
        // on a wall: text faces out, away from it
        if (!isSolid(t.id)) return;
        meta = (t.nz === -1 ? 0 : t.nx === 1 ? 1 : t.nz === 1 ? 2 : 3) | 4;
      } else {
        if (t.ny !== 1 || !this.supportsTop(px, py - 1, pz)) return;
        meta = [2, 1, 0, 3][yawQuad];   // standing: text faces the player
      }
    }
    if (SLABS.has(info.id)) {
      // top half when placed against a ceiling or the upper half of a side
      const fy = (t.point?.y ?? py) - Math.floor(t.point?.y ?? py);
      meta = t.ny === -1 || (t.ny === 0 && fy > 0.5) ? 1 : 0;
    }
    if (DOOR_TOP[info.id] !== undefined) {
      // two blocks tall, standing on something, panel on the far edge
      if (!this.supportsTop(px, py - 1, pz)) return;
      if (py + 1 >= CHUNK_Y) return;   // no room for the top half
      if (!blockInfo(this.world.getBlockW(px, py + 1, pz)).replaceable) return;
      if (this.intersectsPlayer(px, py, pz) || this.intersectsPlayer(px, py + 1, pz)) return;
      const yaw = ((p.yaw % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
      meta = [0, 3, 2, 1][Math.round(yaw / (Math.PI / 2)) % 4];
      this.world.setBlock(px, py + 1, pz, DOOR_TOP[info.id], meta);
    }

    if (RAILS.has(info.id) && !railSupported(this.world, px, py, pz)) return;   // (rails lie on the ground)
    const old = this.world.setBlock(px, py, pz, info.id, meta);
    if (old === -1) return;
    if (RAILS.has(info.id)) shapeRail(this.world, px, py, pz, [0, 1, 0, 1][yawQuad]);
    if (info.id === B.FURNACE) this.world.setBlockEntity(px, py, pz, null);
    // saplings remember when to grow (seconds of loaded time)
    if (SAPLINGS.has(info.id)) this.world.setBlockEntity(px, py, pz, { kind: 'sapling', grow: 60 + this.dropRng() * 120 });
    if (info.id === B.FIRE) this.world.setBlockEntity(px, py, pz, { kind: 'fire', t: 8 });   // fire always burns out
    // farm machines keep a little state of their own
    const machine = { [B.SPRINKLER]: { kind: 'sprinkler' }, [B.HARVESTER]: { kind: 'harvester', t: 2 }, [B.COLLECTOR]: { kind: 'collector' },
      [B.TROUGH]: { kind: 'trough', slots: [null, null, null] }, [B.COMPOSTER]: { kind: 'composter', level: 0 },
      [B.NEST]: { kind: 'nest', eggs: 0, duck: 0 }, [B.SHEARER]: { kind: 'shearer', dur: 0 }, [B.MILKER]: { kind: 'milker' }, [B.BEEHIVE]: { kind: 'hive', bees: 0, honey: 0 }, [B.CHURN]: { kind: 'churn', milk: 0, work: 0 }, [B.CHEESE_PRESS]: { kind: 'press', batches: [] }, [B.ARMOUR_STAND]: { kind: 'stand', armor: [null, null, null, null], held: null } }[info.id];
    if (machine) this.world.setBlockEntity(px, py, pz, machine);
    // a new sprinkler hurries along crops already growing nearby, not just their next stage
    if (info.id === B.SPRINKLER) {
      for (let dy = -2; dy <= 1; dy++) for (let dx = -4; dx <= 4; dx++) for (let dz = -4; dz <= 4; dz++) {
        const st = this.world.blockEntityAt(px + dx, py + dy, pz + dz);
        if (st?.kind === 'crop') st.grow = Math.min(st.grow, cropTime(this.world, px + dx, py + dy, pz + dz, this.dropRng));
      }
    }
    if (info.id === B.OAK_SIGN) {
      this.world.setBlockEntity(px, py, pz, { kind: 'sign', lines: ['', '', '', ''], rev: 0 });
      this.cb.editSign?.(px, py, pz);
    }
    this.cb.playSound('place', { block: info.sound });
    if (p.mode !== GAMEMODE_CREATIVE) p.consumeHeld(1);
  }

  // a slice of cake, if you're hungry (and not in creative)
  eatCake(t) {
    const p = this.player;
    if (p.mode === GAMEMODE_CREATIVE) return false;
    if (p.hunger >= 20) { this.cb.notify?.('You\u2019re not hungry'); return true; }
    const eaten = this.world.getMetaW(t.x, t.y, t.z) + 1;
    p.eat(3, 2.4);
    this.cb.playSound('eat', {});
    this.cb.crumbs?.(B.CAKE);
    if (eaten >= 7) {
      this.world.setBlock(t.x, t.y, t.z, B.AIR);
      this.cb.playSound('burp', {});
    } else this.world.setBlock(t.x, t.y, t.z, B.CAKE, eaten);
    return true;
  }

  // the watering can: filled at water; poured on a 3×3 patch of crops, it
  // hurries each along the stage it's at (once a stage)
  useWateringCan(held, t) {
    const p = this.player, w = this.world;
    this.useCooldown = 0.4;
    const ft = raycastBlocks(w, { x: p.x, y: p.eyeY, z: p.z }, p.lookDir(), REACH_DISTANCE, true);
    if (ft && isWater(ft.id) && (!t || ft.dist <= t.dist + 0.01)) {
      held.dur = itemInfo(I.WATERING_CAN).tool.durability;
      p.events.dispatchEvent(new CustomEvent('inventory'));
      this.cb.playSound('splash', {});
      return true;
    }
    if (!t) return false;
    if (!(held.dur > 0) && p.mode !== GAMEMODE_CREATIVE) { this.cb.notify?.('The can\u2019s empty: fill it at some water'); return true; }
    const cy = cropFamily(w.getBlockW(t.x, t.y, t.z)) ? t.y : t.y + 1;   // (aimed at a crop, or the farmland under it)
    let watered = 0;
    for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) {
      const st = w.blockEntityAt(t.x + dx, cy, t.z + dz);
      if (st?.kind !== 'crop' || st.watered) continue;
      st.grow *= 0.5;
      st.watered = true;
      watered++;
      this.cb.sparkle?.(t.x + dx + 0.5, cy + 0.4, t.z + dz + 0.5);
    }
    if (!watered) return false;
    w.markModified(t.x, t.z);
    if (p.mode !== GAMEMODE_CREATIVE) { held.dur--; p.events.dispatchEvent(new CustomEvent('inventory')); }
    this.cb.playSound('splash', { vol: 0.5 });
    return true;
  }

  pickBerries(t) {
    const n = 2 + ((this.dropRng() * 2) | 0);
    this.cb.spawnDrops(t.x + 0.5, t.y + 0.6, t.z + 0.5, [{ id: I.BERRIES, count: n }]);
    this.world.setBlock(t.x, t.y, t.z, B.BERRY_BUSH_1);
    this.world.setBlockEntity(t.x, t.y, t.z, { kind: 'crop', grow: cropTime(this.world, t.x, t.y, t.z, this.dropRng) * 1.5 });
    this.cb.playSound('break', { block: 'leaf' });
  }

  finishEating(held) {
    const p = this.player;
    const info = itemInfo(held.id);
    if (info.food) p.eat(info.food, info.sat);
    // some food doesn't sit well: you get hungry again fast
    if (info.sickly && this.dropRng() < info.sickly) { p.addExhaustion(10); this.cb.notify?.('That didn\'t agree with you…'); }
    if (info.heal) p.health = Math.min(p.maxHealth, p.health + info.heal);
    if (held.id === I.MILK_BUCKET || held.id === I.GOAT_MILK_BUCKET) { p.fireTime = 0; p.poisonTime = 0; }   // cools you down and settles venom
    if (info.cures) p.poisonTime = 0;
    // a raw red mushroom makes you ill for a bit (milk or honey settle it)
    if (info.poisons) {
      if (!(p.poisonTime > 0)) this.cb.notify?.('That red mushroom didn\u2019t agree with you. Cook them first');
      p.poisonTime = Math.max(p.poisonTime ?? 0, info.poisons);
    }
    // a spicy stew wards off fire
    if (info.wards) {
      if (!(p.fireWard > 0)) this.cb.notify?.('A fire in your belly: flames and lava hurt you half as much for a while');
      p.fireWard = Math.max(p.fireWard ?? 0, info.wards);
    }
    // a hot meal warms you through and keeps the cold out for a while
    if (info.warms) {
      if (p.freeze > 0.15) this.cb.notify?.('That warms you right through');
      p.warmTime = Math.max(p.warmTime ?? 0, info.warms);
    }
    p.consumeHeld(1);
    // stew and milk leave their container behind
    if (info.returns) {
      if (!p.inventory[p.selected]) p.inventory[p.selected] = { id: info.returns, count: 1 };
      else if (p.give(info.returns, 1) > 0) this.cb.spawnDrops(p.x, p.y + 1, p.z, [{ id: info.returns, count: 1 }]);   // no room: drop it
    }
    p.events.dispatchEvent(new CustomEvent('inventory'));
    this.cb.playSound(info.drink ? 'pickup' : 'burp', {});
  }

  // Would a plant aimed at the top of this block go down there? (a mushroom
  // that can't, on a slab or a crop or a pot, gets eaten instead)
  canSetDown(t) {
    let x = t.x, y = t.y, z = t.z;
    if (!blockInfo(t.id).replaceable) y += 1;
    const existing = this.world.getBlockW(x, y, z);
    return blockInfo(existing).replaceable && existing !== B.WATER && this.supportsTop(x, y - 1, z);
  }

  // Can something sit on top of this block? Solid, and (for part-blocks)
  // with a box reaching the top: a top slab yes, a bottom slab no.
  supportsTop(x, y, z) {
    const id = this.world.getBlockW(x, y, z);
    if (!isSolid(id)) return false;
    if (BLOCKS[id].render !== R_SHAPE) return true;
    return worldBoxes(this.world, x, y, z, id).some((b) => b[4] >= 1 && b[0] <= 0.25 && b[3] >= 0.75 && b[2] <= 0.25 && b[5] >= 0.75);
  }

  // Buckets scoop and pour water and lava; lily pads go on a water surface.
  useFluidItem(held) {
    const p = this.player;
    const creative = p.mode === GAMEMODE_CREATIVE;
    const ft = raycastBlocks(this.world, { x: p.x, y: p.eyeY, z: p.z }, p.lookDir(), REACH_DISTANCE, true);
    if (!ft) return false;
    const swapHeld = (id) => {
      if (creative) return;
      if (held.count > 1) {
        p.consumeHeld(1);
        // no room: drop the filled bucket rather than lose it
        if (p.give(id, 1) > 0) this.cb.spawnDrops(p.x, p.y + 1, p.z, [{ id, count: 1 }]);
      } else p.inventory[p.selected] = { id, count: 1 };
      p.events.dispatchEvent(new CustomEvent('inventory'));
    };
    this.useCooldown = 0.3;
    if (held.id === B.LILY_PAD) {
      if (ft.id !== B.WATER || this.world.getBlockW(ft.x, ft.y + 1, ft.z) !== B.AIR) return false;
      this.world.setBlock(ft.x, ft.y + 1, ft.z, B.LILY_PAD);
      if (!creative) p.consumeHeld(1);
      this.cb.playSound('place', { block: 'leaf' });
      return true;
    }
    if (held.id === I.BUCKET) {
      if (ft.id !== B.WATER && ft.id !== B.LAVA) return false;
      this.world.setBlock(ft.x, ft.y, ft.z, B.AIR);
      // a lake or the sea fills the gap straight back in (like an endless source)
      settleWater(this.world, ft.x, ft.y, ft.z);
      // a lily pad has nothing left to float on
      if (this.world.getBlockW(ft.x, ft.y + 1, ft.z) === B.LILY_PAD) {
        this.world.setBlock(ft.x, ft.y + 1, ft.z, B.AIR);
        if (!creative) this.spawnBlockDrops(ft.x, ft.y + 1, ft.z, blockInfo(B.LILY_PAD), true);
      }
      swapHeld(ft.id === B.WATER ? I.WATER_BUCKET : I.LAVA_BUCKET);
      this.cb.playSound(ft.id === B.LAVA ? 'gloop' : 'splash', {});
      return true;
    }
    // pour: into the fluid cell itself, or the cell in front of the face we hit
    let x = ft.x, y = ft.y, z = ft.z;
    if (!blockInfo(ft.id).replaceable) { x += ft.nx; y += ft.ny; z += ft.nz; }
    const here = this.world.getBlockW(x, y, z);
    if (!blockInfo(here).replaceable) return false;
    const fluid = held.id === I.WATER_BUCKET ? B.WATER : B.LAVA;
    if (fluid === B.WATER && isWater(here)) return false;   // already water: keep the bucket
    // the Scorchlands are too hot to hold water: it hisses away to steam
    if (fluid === B.WATER && this.world.dimension === 'scorch') {
      swapHeld(I.BUCKET);
      this.cb.playSound('sizzle', {});
      this.cb.steam?.(x + 0.5, y + 0.3, z + 0.5);
      return true;
    }
    // lava poured into water sets solid; not around the player's own head
    if (fluid === B.LAVA && isWater(here)) {
      if (this.intersectsPlayer(x, y, z)) return false;
      this.world.setBlock(x, y, z, B.OBSIDIAN);
      swapHeld(I.BUCKET);
      this.cb.playSound('sizzle', {});
      return true;
    }
    // water poured straight onto lava sets it to obsidian
    if (fluid === B.WATER && here === B.LAVA) {
      this.world.setBlock(x, y, z, B.OBSIDIAN);
      swapHeld(I.BUCKET);
      this.cb.playSound('sizzle', {});
      return true;
    }
    this.world.setBlock(x, y, z, fluid);
    fluidContact(this.world, x, y, z, () => this.cb.playSound('sizzle', {}));   // lava meeting water
    swapHeld(I.BUCKET);
    this.cb.playSound(fluid === B.LAVA ? 'gloop' : 'splash', {});
    return true;
  }

  // Returns true if the held item did something special.
  useItem(held, t) {
    const p = this.player;
    const info = itemInfo(held.id);
    const creative = p.mode === GAMEMODE_CREATIVE;

    // armour: put it on (swapping with what's worn)
    if (info?.armor) {
      const slot = info.armor.slot;
      const worn = p.armor[slot];
      p.armor[slot] = held;
      p.inventory[p.selected] = worn;
      p.events.dispatchEvent(new CustomEvent('inventory'));
      this.cb.playSound('equip', {});
      this.useCooldown = 0.3;
      return true;
    }
    if (held.id === I.WATERING_CAN) return this.useWateringCan(held, t);
    if (held.id === I.BOAT) return this.placeBoat(t);
    if (held.id === I.MINECART) {
      if (!t || !RAILS.has(t.id)) return false;
      this.cb.placeVehicle?.('minecart', t.x + 0.5, t.y + 0.1, t.z + 0.5, p.yaw);
      if (p.mode !== GAMEMODE_CREATIVE) { p.consumeHeld(1); p.events.dispatchEvent(new CustomEvent('inventory')); }
      this.cb.playSound('place', { block: 'stone' });
      this.useCooldown = 0.4;
      return true;
    }
    if (held.id === I.BUCKET || held.id === I.WATER_BUCKET || held.id === I.LAVA_BUCKET || held.id === B.LILY_PAD) {
      return this.useFluidItem(held);
    }
    // snowballs and eggs are for throwing (an egg aimed at a campfire goes on to fry)
    if (held.id === I.SNOWBALL || (held.id === I.EGG && !(t && CAMPFIRES.has(t.id)))) {
      this.cb.throwItem?.(held.id === I.EGG ? 'egg' : 'snowball');
      if (!creative) p.consumeHeld(1);
      this.useCooldown = 0.25;
      return true;
    }
    if (held.id === I.FISHING_ROD) {
      this.cb.castRod?.();
      this.useCooldown = 0.35;
      return true;
    }
    if (!t) return false;

    // a drake egg set down hatches an ember whelp, yours from the shell
    if (held.id === I.DRAKE_EGG) {
      const x = t.x + t.nx, y = t.y + t.ny, z = t.z + t.nz;
      if (isSolid(this.world.getBlockW(x, y, z)) || isSolid(this.world.getBlockW(x, y + 1, z))) return false;
      if (!creative) p.consumeHeld(1);
      this.cb.hatch?.('whelp', x + 0.5, y, z + 0.5);
      this.useCooldown = 0.5;
      return true;
    }
    // an Ember Core on a finished charred-stone frame lights a portal
    if (held.id === I.EMBER_CORE) {
      if (t.id !== B.CHARRED_STONE) return false;
      const f = findFrame(this.world, t);
      if (!f) {
        this.cb.notify?.('The core needs a complete ring of charred stone: 4 wide and 5 tall, with a 2×3 opening.');
        this.useCooldown = 0.5;
        return true;
      }
      lightPortal(this.world, f);
      if (!creative) p.consumeHeld(1);
      this.cb.portalLit?.(f);
      this.useCooldown = 0.5;
      return true;
    }

    // flint and steel: light TNT and campfires, or start a small fire
    if (held.id === I.FLINT_AND_STEEL) {
      if (t.id === B.TNT) {
        this.world.setBlock(t.x, t.y, t.z, B.AIR);
        this.cb.primeTnt?.(t.x + 0.5, t.y, t.z + 0.5);
      } else if (t.id === B.CAMPFIRE_OFF) {
        const st = campfireState(this.world, t.x, t.y, t.z);
        this.world.setBlock(t.x, t.y, t.z, B.CAMPFIRE);
        this.world.setBlockEntity(t.x, t.y, t.z, st);
      } else {
        const fx = t.x + t.nx, fy = t.y + t.ny, fz = t.z + t.nz;
        if (this.world.getBlockW(fx, fy, fz) !== B.AIR || !this.supportsTop(fx, fy - 1, fz)) return false;
        this.world.setBlock(fx, fy, fz, B.FIRE);
        this.world.setBlockEntity(fx, fy, fz, { kind: 'fire', t: 5 + this.dropRng() * 5 });
      }
      this.cb.playSound('ignite', {});
      if (!creative) p.damageHeldTool(1);
      this.useCooldown = 0.3;
      return true;
    }

    // campfires: cook food on them, put them out with a shovel, relight with a torch
    if (CAMPFIRES.has(t.id)) {
      if (campfireCookable(held.id)) {
        if (addToCampfire(this.world, t.x, t.y, t.z, held.id)) {
          if (!creative) p.consumeHeld(1);
          this.cb.playSound('place', { block: 'wood' });
        } else {
          this.cb.notify?.('The campfire is full — wait for something to finish cooking.');
        }
        this.useCooldown = 0.25;
        return true;
      }
      const lit = t.id === B.CAMPFIRE;
      if ((lit && info?.tool?.class === 'shovel') || (!lit && held.id === B.TORCH)) {
        const st = campfireState(this.world, t.x, t.y, t.z);
        this.world.setBlock(t.x, t.y, t.z, lit ? B.CAMPFIRE_OFF : B.CAMPFIRE);
        this.world.setBlockEntity(t.x, t.y, t.z, st);   // setBlock cleared it; keep the food
        this.cb.playSound(lit ? 'sizzle' : 'place', { block: 'wood' });
        if (lit && !creative) p.damageHeldTool(1);
        return true;
      }
    }
    const above = this.world.getBlockW(t.x, t.y + 1, t.z);
    const aboveFree = above === B.AIR || blockInfo(above).replaceable;

    // shovel: grass -> a trodden path
    if (info?.tool?.class === 'shovel' && (t.id === B.GRASS || t.id === B.SNOWY_GRASS) && t.ny === 1 && aboveFree) {
      if (above !== B.AIR) this.world.setBlock(t.x, t.y + 1, t.z, B.AIR);
      this.world.setBlock(t.x, t.y, t.z, B.DIRT_PATH);
      this.cb.playSound('place', { block: 'dirt' });
      if (!creative) p.damageHeldTool(1);
      return true;
    }

    // hoe: grass / dirt -> farmland
    if (info?.tool?.class === 'hoe') {
      if (!SOIL.has(t.id) || !aboveFree || t.ny < 0) return false;
      if (above !== B.AIR) this.world.setBlock(t.x, t.y + 1, t.z, B.AIR);
      this.world.setBlock(t.x, t.y, t.z, B.FARMLAND);
      this.cb.playSound('place', { block: 'dirt' });
      if (!creative) p.damageHeldTool(1);
      return true;
    }

    // berries: a bush of your own, on the grass
    if (held.id === I.BERRIES && t && BUSH_GROUND.has(t.id) && t.ny === 1) {
      if (above !== B.AIR) return true;
      this.world.setBlock(t.x, t.y + 1, t.z, B.BERRY_BUSH_0);
      this.world.setBlockEntity(t.x, t.y + 1, t.z, { kind: 'crop', grow: cropTime(this.world, t.x, t.y + 1, t.z, this.dropRng) * 1.5 });
      this.cb.playSound('place', { block: 'leaf' });
      if (!creative) p.consumeHeld(1);
      return true;
    }

    // seeds: plant on top of farmland
    if (info?.places) {
      if (t.id !== B.FARMLAND || t.ny !== 1 || above !== B.AIR) return true;
      // rice wants its feet wet: water right beside the farmland
      if (info.places === B.RICE_0 && ![[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]].some(([dx, dz]) => isWater(this.world.getBlockW(t.x + dx, t.y, t.z + dz)))) {
        this.cb.notify?.('Rice grows only in farmland right next to water'); return true;
      }
      // Scorch peppers want the Scorchlands' heat
      if (info.places === B.PEPPERS_0 && this.world.dimension !== 'scorch') { this.cb.notify?.('Scorch peppers only grow in the Scorchlands\u2019 heat'); return true; }
      this.world.setBlock(t.x, t.y + 1, t.z, info.places);
      this.world.setBlockEntity(t.x, t.y + 1, t.z, { kind: 'crop', grow: cropTime(this.world, t.x, t.y + 1, t.z, this.dropRng) });
      this.cb.playSound('place', { block: 'leaf' });
      if (!creative) p.consumeHeld(1);
      return true;
    }

    // bone meal: ripen a crop, or make a sapling grow right away
    if (held.id === I.BONE_MEAL) {
      if (CROPS.has(t.id) && isRipe(t.id)) {
        this.cb.notify?.('It\u2019s ripe already: harvest it');
        return true;
      } else if (SAPLINGS.has(t.id) && !saplingHasRoom(this.world, t.x, t.y, t.z)) {
        this.cb.notify?.('No room for a tree to grow here: clear the space above it');
        return true;
      } else if (CROPS.has(t.id) && cropFamily(t.id)?.[3] && t.id === cropFamily(t.id)[1] && !stemCanFruit(this.world, t.x, t.y, t.z, cropFamily(t.id)[3])) {
        // a grown stem with a fruit beside it already, or nowhere to set one
        this.cb.notify?.('This stem has a fruit already, or no open ground beside it for one');
        return true;
      } else if (CROPS.has(t.id)) {
        growCrop(this.world, t.x, t.y, t.z, 2, this.dropRng);
      } else if (SAPLINGS.has(t.id)) {
        const st = this.world.blockEntityAt(t.x, t.y, t.z);
        if (st) { st.grow = 0; st.boned = true; }
        else this.world.setBlockEntity(t.x, t.y, t.z, { kind: 'sapling', grow: 0, boned: true });
      } else if (t.id === B.GRASS || t.id === B.SNOWY_GRASS) {
        // scatter tall grass and the odd flower on open grass nearby (tundra too)
        let grew = 0;
        for (let i = 0; i < 24; i++) {
          const x = t.x + Math.round((this.dropRng() - 0.5) * 6), z = t.z + Math.round((this.dropRng() - 0.5) * 6);
          for (let y = t.y + 2; y >= t.y - 2; y--) {
            const g = this.world.getBlockW(x, y, z);
            if (g !== B.GRASS && g !== B.SNOWY_GRASS) continue;
            if (this.world.getBlockW(x, y + 1, z) !== B.AIR) break;
            const r = this.dropRng();
            this.world.setBlock(x, y + 1, z, r < 0.1 ? B.DANDELION : r < 0.2 ? B.POPPY : B.TALL_GRASS);
            grew++;
            break;
          }
        }
        if (!grew) return false;
      } else {
        return false;
      }
      this.cb.playSound('place', { block: 'leaf' });
      this.cb.sparkle?.(t.x + 0.5, t.y + 0.5, t.z + 0.5);
      if (!creative) p.consumeHeld(1);
      return true;
    }

    // torch on TNT: light the fuse
    if (held.id === B.TORCH && t.id === B.TNT) {
      this.world.setBlock(t.x, t.y, t.z, B.AIR);
      this.cb.primeTnt?.(t.x + 0.5, t.y, t.z + 0.5);
      return true;
    }
    return false;
  }

  // would a shaped block (with this meta) overlap the player?
  shapeHitsPlayer(bx, by, bz, id, meta) {
    const p = this.player, hw = p.w / 2;
    const boxes = shapeBoxes(id, meta, (dx, dz) => this.world.getBlockW(bx + dx, by, bz + dz), true);
    return boxes.some((b) => bx + b[3] > p.x - hw && bx + b[0] < p.x + hw &&
      by + b[4] > p.y && by + b[1] < p.y + p.h &&
      bz + b[5] > p.z - hw && bz + b[2] < p.z + hw);
  }

  intersectsPlayer(bx, by, bz) {
    const p = this.player;
    const hw = p.w / 2;
    return bx + 1 > p.x - hw && bx < p.x + hw &&
      by + 1 > p.y && by < p.y + p.h &&
      bz + 1 > p.z - hw && bz < p.z + hw;
  }
}
