// Contextual survival tips shown as toasts the first time they become useful
// (first log -> craft planks -> crafting table -> tools ...). Which tips have
// been seen is remembered across worlds, since it's the player's knowledge.

import { B } from '../blocks/blocks.js';
import { I } from '../items/itemIds.js';
import { GAMEMODE_CREATIVE } from '../core/constants.js';
import { levelOf } from '../items/runes.js';
import { ALL_WOOL } from '../items/dyes.js';

const SEEN_KEY = 'blockverse-hints';
const LOGS = [B.OAK_LOG, B.BIRCH_LOG, B.SPRUCE_LOG, B.PALM_LOG];
const PLANKS = [B.OAK_PLANKS, B.BIRCH_PLANKS, B.SPRUCE_PLANKS];
const cap = (t) => t[0].toUpperCase() + t.slice(1);
const RAW_FOOD = [I.PORKCHOP_RAW, I.CINDER_PORK_RAW, I.VENISON_RAW, I.HARE_RAW, I.MUTTON_RAW, I.BEEF_RAW, I.CHICKEN_RAW, I.FISH_RAW];
const SAPLINGS = () => [B.OAK_SAPLING, B.BIRCH_SAPLING, B.SPRUCE_SAPLING, B.PALM_SAPLING];

function loadSeen() {
  try { return new Set(JSON.parse(localStorage.getItem(SEEN_KEY) ?? '[]')); } catch { return new Set(); }
}

export class Hints {
  constructor(game) {
    this.game = game;
    this.seen = loadSeen();
    this.playTime = 0;
    this.openedInventory = this.seen.has('opened-inventory');
  }

  save() {
    try { localStorage.setItem(SEEN_KEY, JSON.stringify([...this.seen])); } catch { /* storage unavailable */ }
  }

  markInventoryOpened() {
    if (this.openedInventory) return;
    this.openedInventory = true;
    this.seen.add('opened-inventory');
    this.save();
    this.game.hud.setInventoryHint(null);
  }

  // [id, condition, icon item, title, text]; checked in order, one toast at a time
  tips() {
    const g = this.game, p = g.player;
    const has = (ids, n = 1) => ids.reduce((sum, id) => sum + p.countOf(id), 0) >= n;
    const near = (kinds, r) => g.entities.mobs.some((m) => kinds.includes(m.kind) && !m.dead && Math.hypot(m.x - p.x, m.z - p.z) < r);
    const k = (what) => g.controlLabel(what);
    return [
      ['punch-tree', () => this.playTime > 25 && !has(LOGS) && !has(PLANKS), B.OAK_LOG,
        'Gather wood', `Find a tree and ${k('mine')} its trunk to collect logs.`],
      ['craft-planks', () => has(LOGS) && !has(PLANKS), B.OAK_PLANKS,
        'Make planks', `${k('inventory')} opens your inventory — pick Planks in the recipe book.`],
      ['craft-table', () => has(PLANKS, 4) && !has([B.CRAFTING_TABLE]) && !this.seen.has('place-table'), B.CRAFTING_TABLE,
        'Crafting Table', '4 planks make a Crafting Table. It unlocks tools and bigger recipes.'],
      ['place-table', () => has([B.CRAFTING_TABLE]), B.CRAFTING_TABLE,
        'Use your table', `Place the Crafting Table, then ${k('use')} it to craft a Wooden Pickaxe.`],
      ['furnace', () => has([B.COBBLESTONE], 8), B.FURNACE,
        'Furnace', '8 cobblestone make a Furnace: smelt ores and cook raw meat.'],
      ['night', () => g.time > 0.43 && g.time < 0.5, B.TORCH,
        'Night is coming', 'Zombies, skeletons, spiders and creepers come out in the dark. Build a shelter, light it with torches, or sleep in a Bed.'],
      ['hungry', () => p.hunger <= 12, I.APPLE,
        'Hungry', `Hold food and ${k('use')} to eat. Cooked meat fills you up the most.`],
      ['sapling', () => has(SAPLINGS()), B.OAK_SAPLING,
        'Saplings', 'Plant saplings on grass or dirt — they grow into new trees.'],
      ['storage', () => p.inventory.filter(Boolean).length >= 28, B.CHEST,
        'Running out of space?', '8 planks make a Chest with 27 slots of storage.'],
      ['seeds', () => has([I.WHEAT_SEEDS]), I.WHEAT_SEEDS,
        'Farming', `Craft a hoe and ${k('use')} grass to till it, then plant seeds. Crops grow twice as fast near water.`],
      ['roots', () => has([I.CARROT, I.POTATO]), I.CARROT,
        'Carrots & potatoes', `Aim one at farmland and ${k('use')} to plant it. Pigs love them, and a furnace bakes potatoes.`],
      ['hay', () => has([I.WHEAT], 9), B.HAY_BALE,
        'Hay & troughs', '9 wheat make a Hay Bale. Fill a Feeding Trough with hay or crops and animals nearby feed and breed on their own.'],
      ['wheat', () => has([I.WHEAT], 3), I.BREAD,
        'Bread', '3 wheat in a row make Bread — a filling, renewable food.'],
      ['breed', () => has([I.WHEAT, I.WHEAT_SEEDS, I.APPLE, I.CARROT]) && near(['cow', 'sheep', 'pig', 'chicken'], 8), I.WHEAT,
        'Breeding', `Feed two animals of a kind their favourite food (${k('use')} them): wheat for cows and sheep, seeds for chickens, apples or roots for pigs. A baby follows, and grows up in a few minutes. Animals you feed, milk or pen in with a fence are yours to keep.`],
      ['shear', () => has([I.SHEARS]) && near(['sheep'], 8), I.SHEARS,
        'Shearing', `${cap(k('use'))} a sheep with shears for wool; its fleece grows back.`],
      ['milk', () => has([I.BUCKET]) && near(['cow', 'goat'], 8), I.MILK_BUCKET,
        'Milk', `${cap(k('use'))} a cow or goat with a bucket. Milk settles venom and puts out fire.`],
      ['signals', () => has([B.LEVER, B.BUTTON, B.PRESSURE_PLATE, B.SIGNAL_WIRE]), B.SIGNAL_WIRE,
        'Signals', `Lay signal wire on the ground from a lever, button or plate: it carries the signal 15 blocks, and lights lamps, opens doors and gates, and switches farm machines off. ${cap(k('use'))} a lever to throw it.`],
      ['gauge', () => has([B.SIGNAL_GAUGE]), B.SIGNAL_GAUGE,
        'Signal gauge', 'Set it down beside a chest, furnace, trough or composter (it turns its back to it): the fuller it is, the stronger the signal out of the front, and the further it runs along wire. A full chest lights a lamp 15 blocks off; a few items, one beside it.'],
      ['gates', () => has([B.SIGNAL_RELAY, B.SIGNAL_INVERTER]), B.SIGNAL_RELAY,
        'Relays & inverters', `Set one down facing the way the signal should go: it reads at its back and gives at its front. A relay passes the signal on fresh (${k('use')} it for a longer delay); an inverter gives one while it gets none.`],
      ['pusher', () => has([B.PUSHER, B.GRIP_PUSHER]), B.PUSHER,
        'Pusher', 'It pushes the way you\u2019re looking as you set it down (up and down too). Give it a signal and it shoves up to 12 blocks along one. A gripping pusher (a pusher and a honeycomb) pulls the first one back when the signal goes.'],
      ['sensor', () => has([B.SUN_SENSOR]), B.SUN_SENSOR,
        'Daylight sensor', `It gives a signal while daylight falls on it: lamps that light at dawn, doors that open with the sun. ${cap(k('use'))} it to turn it round, to work in the dark instead.`],
      ['deer', () => near(['deer'], 16), I.VENISON_RAW,
        'Deer', `Shy: they bolt when you come near. Sneak (${k('sneak')}) up on them, or hold out an apple: fed apples they settle, and breed.`],
      ['firefly', () => near(['firefly'], 10), I.GLASS_JAR,
        'Fireflies', `${cap(k('use'))} a glass jar (2 glass over 1) on one to catch it: a firefly jar is a soft light to set down or hang.`],
      ['shade', () => near(['shade'], 18), B.TORCH,
        'Shade', 'It can\u2019t abide light: hold up a torch and it backs away; lamplight withers it, and dawn unmakes it. Its dusk shard darkens glass.'],
      ['eggs', () => has([I.EGG]), I.EGG,
        'Eggs', `Throw one (${k('use')}) and now and then a chick hatches, or fry them on a campfire.`],
      ['bone', () => has([I.BONE]), I.BONE_MEAL,
        'Bone meal', `Craft bones into bone meal, then ${k('use')} it on crops or saplings to make them grow.`],
      ['armor', () => has([I.IRON_INGOT], 5) || has([I.DIAMOND], 5), I.IRON_CHESTPLATE,
        'Armour', 'Ingots or diamonds make helmets, chestplates, leggings and boots. Wear them to take less damage.'],
      ['machines', () => this.seen.has('seeds') && has([I.IRON_INGOT], 6), B.HARVESTER,
        'Farm machines', 'Iron makes a Sprinkler (crops grow faster), a Harvester (reaps and replants into a chest) and a Collector (gathers drops into a chest).'],
      ['horse', () => g.entities.mobs.some((m) => m.kind === 'horse' && !m.owned && !m.baby && Math.hypot(m.x - p.x, m.z - p.z) < 12), I.SADDLE,
        'Wild horses', `Feed one, then ${k('use')} it with an empty hand to climb on — it throws you off until it trusts you. A Saddle (5 leather + an iron ingot) lets you ride; ${k('sneak')} to get off.`],
      ['goat', () => g.entities.mobs.some((m) => m.kind === 'goat' && Math.hypot(m.x - p.x, m.z - p.z) < 10), I.MILK_BUCKET,
        'Goats', 'Milk them with a bucket. Mind your step: hit a goat and it charges, and some charge anyway — a goat that charges into rock can knock off a horn.'],
      ['lead', () => has([I.LEAD]), I.LEAD,
        'Leads', `${cap(k('use'))} a farm animal to lead it home, and a fence post to tie it up. Animals also follow you while you hold a food they like.`],
      ['creeper', () => g.entities.mobs.some((m) => m.kind === 'creeper' && Math.hypot(m.x - p.x, m.z - p.z) < 14), I.GUNPOWDER,
        'Creeper!', 'It hisses before it explodes — back away fast, or hit it first.'],
      ['bow', () => has([I.STRING], 3), I.BOW,
        'Bow', '3 sticks + 3 string make a Bow. Arrows need flint (from gravel), a stick and a feather (from chickens).'],
      ['cinderhound', () => g.entities.mobs.some((m) => m.kind === 'cinderhound' && !m.tamed && Math.hypot(m.x - p.x, m.z - p.z) < 14), I.BONE,
        'Cinder hounds', `Tame one with bones (${k('use')} it): fire can't hurt it, it guards you, and its bite sets monsters alight. Hit one and it bites back.`],
      ['wisp', () => g.entities.mobs.some((m) => m.kind === 'wisp' && !m.dead && Math.hypot(m.x - p.x, m.z - p.z) < 14), I.EMBER_SHARD,
        'Cinder wisp', 'It hangs back, then darts in to sear you and set you alight. Strike it as it comes: it\u2019s frail, and leaves an ember shard.'],
      ['ember-shard', () => has([I.EMBER_SHARD]), I.EMBER_SHARD,
        'Ember shards', 'From ember crystals in the caves here (and cinder wisps). They burn half as long again as coal; with a stick they make 8 torches; 4 make glowstone.'],
      ['cinderboar', () => g.entities.mobs.some((m) => m.kind === 'cinderboar' && !m.dead && Math.hypot(m.x - p.x, m.z - p.z) < 14), I.CINDER_PORK_RAW,
        'Cinder boars', 'Good eating, roasted. But hit one and the whole sounder charges you. Scorch peppers breed them.'],
      ['embermoth', () => g.entities.mobs.some((m) => m.kind === 'embermoth' && !m.dead && Math.hypot(m.x - p.x, m.z - p.z) < 10), I.GLASS_JAR,
        'Ember moths', `Harmless, and drawn to a torch in your hand. ${cap(k('use'))} a glass jar on one to catch it: a moth jar is a little light to set down or hang.`],
      ['slagbrute', () => g.entities.mobs.some((m) => m.kind === 'slagbrute' && !m.dead && Math.hypot(m.x - p.x, m.z - p.z) < 16), B.SLAG,
        'Slag brute', 'Slow and very hard to hurt. When its fists go up, step back: the slam throws you clear. You can walk away from it.'],
      ['drake-egg', () => has([I.DRAKE_EGG]), I.DRAKE_EGG,
        'Drake egg', `${cap(k('use'))} it on the ground to hatch an ember whelp: a little drake that flies at your shoulder and spits fire at monsters.`],
      ['tame', () => g.entities.mobs.some((m) => (m.kind === 'dog' || m.kind === 'cat') && !m.tamed && Math.hypot(m.x - p.x, m.z - p.z) < 12), I.BONE,
        'A wild animal', `Tame dogs with bones and cats with raw fish (${k('use')} them). Dogs guard you; creepers fear cats.`],
      ['leather', () => has([I.LEATHER], 3), I.LEATHER_CHESTPLATE,
        'Leather armour', 'Cow leather makes light armour — a good start before iron.'],
      ['campfire', () => RAW_FOOD.some((id) => has([id])), B.CAMPFIRE,
        'Cook on a campfire', `3 sticks, coal or charcoal and 3 logs make a Campfire. ${cap(k('use'))} it with raw meat or fish to cook — no fuel needed.`],
      ['mushrooms', () => has([B.MUSHROOM_RED]), B.MUSHROOM_RED,
        'Mushrooms', `Brown mushrooms are fine to eat raw; red ones make you ill until they're roasted on a campfire. Aim at the ground and ${k('use')} one to set it down instead.`],
      ['pot', () => this.seen.has('campfire') && (has([I.BRICK_ITEM], 3) || has([I.BOWL]) || has([B.COOKING_POT])), B.COOKING_POT,
        'Cooking pot', `7 bricks make a Cooking Pot. Set it on a campfire, fill it with water, ${k('use')} it with 2\u20134 foods (meat, fish, carrots, potatoes, mushrooms, pumpkin, coconut…) and ladle the meal out with bowls. Hot meals keep the cold out.`],
      ['camel', () => g.entities.mobs.some((m) => m.kind === 'camel' && !m.owned && !m.baby && Math.hypot(m.x - p.x, m.z - p.z) < 12), I.SADDLE,
        'Camels', `Tame one like a horse: feed it cactus or wheat and ${k('use')} it with an empty hand until it trusts you, then saddle it.`],
      ['ember', () => has([I.BRUTE_EMBER, I.ARCHER_EMBER, I.BROOD_EMBER]), I.EMBER_CORE,
        'A guardian\u2019s ember', 'Each kind of dungeon guardian (Zombie Brute, Bone Archer, Brood Mother) keeps an ember. All three, a diamond and redstone make an Ember Core.'],
      ['ember-core', () => has([I.EMBER_CORE]), B.CHARRED_STONE,
        'Ember Core', `Build a ring of charred stone 4 wide and 5 tall (corners optional) and ${k('use')} the core on it. The portal leads to the Scorchlands: stand in it to cross.`],
      ['dragon-scale', () => has([I.DRAGON_SCALE]), I.DRAGON_SCALE,
        'Dragon scale', 'Scales make armour like diamond\u2019s that also turns fire and lava. The Scorch Dragon\u2019s fang, a scale and a stick make the Ember Blade.'],
      ['village', () => near(['villager'], 12), I.COIN,
        'A village', `${cap(k('use'))} a villager to trade: each buys what their trade needs and sells its goods, for coins. Their village keeps an ask or two, and remembers how you treat it: help it and its prices soften; steal from its chests or strike its folk and it turns against you.`],
      ['gifts', () => this.seen.has('village') && has([I.COIN], 10), I.COIN,
        'Making friends', `${cap(k('sneak'))} and ${k('use')} a villager with something their trade likes for a gift: a few a day win their village round. A friend of a village can take one of its folk on to work at your place.`],
      ['watch', () => near(['watch'], 16), B.LANTERN,
        'The watch', 'A village of four or more grown-ups keeps a guard out at night: they fight what comes near, but go for anyone the village has turned against. Now and then the dead come up the road in a raid: stand with the watch and the village won’t forget it.'],
      ['levels', () => levelOf(p.xp).level >= 5 && !has([B.ETCHING_TABLE]), B.ETCHING_TABLE,
        'Experience', 'Mining ore, slaying monsters and trading give experience. Spend the levels at an Etching Table (a book, two diamonds and obsidian) to etch runes into tools, weapons and armour.'],
      ['ashfolk', () => near(['ashfolk'], 14), I.IRON_INGOT,
        'The ash-folk', `They keep outposts in the Scorchlands and are wary of you at first. Trade with them, or ${k('sneak')} and ${k('use')} one with a gift (iron for a smith, wheat or apples for a herder, bread or carrots for a grower), and they warm to you; their prices with them.`],
      ['bed', () => has(ALL_WOOL, 3) || has([I.STRING], 4), B.BED,
        'Bed', '3 wool (any colours) + 3 planks make a Bed; 4 string make a wool, if there are no sheep about. Sleep to skip the night and set your respawn point.'],
    ];
  }

  update(dt) {
    const g = this.game;
    if (g.player.mode === GAMEMODE_CREATIVE || g.player.dead || g.uiOpen) return;
    this.playTime += dt;
    if (!this.openedInventory && this.playTime > 4) g.hud.setInventoryHint(g.controlLabel('inventory'));
    if (g.hud.toastBusy()) return;
    for (const [id, cond, icon, title, text] of this.tips()) {
      if (this.seen.has(id) || !cond()) continue;
      this.seen.add(id);
      this.save();
      g.hud.toast(title, text, icon);
      break;
    }
  }
}
