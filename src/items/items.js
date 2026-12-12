// Item registry. IDs < 256 are placeable blocks (see blocks.js);
// IDs >= 256 are pure items defined here.

import { B, BLOCKS, blockInfo } from '../blocks/blocks.js';
import { I } from './itemIds.js';

export { I };


const TIER_STATS = {
  wood: { tier: 1, speed: 2, durability: 60, damage: 4 },
  stone: { tier: 2, speed: 4, durability: 132, damage: 5 },
  iron: { tier: 3, speed: 6, durability: 251, damage: 6 },
  gold: { tier: 2, speed: 12, durability: 96, damage: 4 },   // (fast and fragile: a quarrying pick)
  diamond: { tier: 4, speed: 8, durability: 1562, damage: 7 },
};

const ITEMS = new Map();

function item(id, name, display, opts = {}) {
  ITEMS.set(id, {
    id,
    name,
    display,
    texture: opts.texture ?? name,
    stack: opts.stack ?? 64,
    tool: opts.tool ?? null,   // {class, tier, speed, durability, damage}
    food: opts.food ?? 0,      // hunger points restored
    sat: opts.sat ?? (opts.food ?? 0) * 0.6,   // saturation it gives
    sickly: opts.sickly ?? 0,  // chance it upsets your stomach (rotten flesh, raw chicken)
    burnTime: opts.burnTime ?? 0, // furnace fuel, in seconds
    armor: opts.armor ?? null,  // {slot: 0 head .. 3 feet, points, durability}
    bow: opts.bow ?? null,      // {durability}
    places: opts.places ?? null, // block this item plants/places (seeds)
    returns: opts.returns ?? null, // item left behind after eating (bowl)
    heal: opts.heal ?? 0,          // health restored on eating (golden apple)
    eatTime: opts.eatTime ?? 1.6,  // seconds of holding use to eat/drink
    drink: opts.drink ?? false,    // milk: drinkable without being food
    warms: opts.warms ?? 0,        // seconds a hot meal keeps the cold out
    wards: opts.wards ?? 0,        // seconds it halves the harm from fire and lava (spicy stew)
    cures: opts.cures ?? false,    // settles a scorpion's venom
    poisons: opts.poisons ?? 0,    // seconds it makes you ill (a raw red mushroom)
  });
}

function toolItem(id, material, cls) {
  const s = TIER_STATS[material];
  const display = `${material[0].toUpperCase()}${material.slice(1)} ${cls[0].toUpperCase()}${cls.slice(1)}`;
  item(id, `${material}_${cls}`, display, {
    stack: 1,
    burnTime: material === 'wood' ? 10 : 0,
    tool: {
      class: cls,
      tier: s.tier,
      speed: s.speed,
      durability: s.durability,
      damage: cls === 'sword' ? s.damage
        : cls === 'axe' ? s.damage + 2        // hits hard but slowly (see WEAPON_STATS)
          : cls === 'spear' ? s.damage - 1    // longer reach, bigger knockback
            : Math.max(1, s.damage - 3),
    },
  });
}

item(I.STICK, 'stick', 'Stick', { burnTime: 5 });
item(I.COAL, 'coal', 'Coal', { burnTime: 80 });
item(I.IRON_INGOT, 'iron_ingot', 'Iron Ingot');
item(I.GOLD_INGOT, 'gold_ingot', 'Gold Ingot');
item(I.DIAMOND, 'diamond', 'Diamond');
item(I.REDSTONE_DUST, 'redstone_dust', 'Redstone Dust');
item(I.PORKCHOP_RAW, 'porkchop_raw', 'Raw Porkchop', { food: 3, sat: 1.8 });
item(I.PORKCHOP_COOKED, 'porkchop_cooked', 'Cooked Porkchop', { food: 8, sat: 12.8 });
item(I.APPLE, 'apple', 'Apple', { food: 4, sat: 2.4 });
item(I.COCONUT, 'coconut', 'Coconut', { food: 5, sat: 3.6, eatTime: 1.4 });
item(I.ROTTEN_FLESH, 'rotten_flesh', 'Rotten Flesh', { food: 2, sat: 0.4, sickly: 0.8 });
item(I.MUTTON_RAW, 'mutton_raw', 'Raw Mutton', { food: 2, sat: 1.2 });
item(I.MUTTON_COOKED, 'mutton_cooked', 'Cooked Mutton', { food: 6, sat: 9.6 });
item(I.BRICK_ITEM, 'brick_item', 'Brick');
item(I.CLAY_BALL, 'clay_ball', 'Clay Ball');
item(I.WHEAT_SEEDS, 'wheat_seeds', 'Wheat Seeds', { places: B.WHEAT_0 });
item(I.WHEAT, 'wheat', 'Wheat');
item(I.BREAD, 'bread', 'Bread', { food: 5, sat: 6 });
// planted on farmland like seeds (aim at the farmland), eaten otherwise
item(I.CARROT, 'carrot', 'Carrot', { food: 3, sat: 3.6, places: B.CARROTS_0 });
item(I.POTATO, 'potato', 'Potato', { food: 1, sat: 0.6, places: B.POTATOES_0 });
item(I.BAKED_POTATO, 'baked_potato', 'Baked Potato', { food: 5, sat: 6 });
// rare: brings any farm animal into breeding, and grows a baby up at once
item(I.GOLDEN_CARROT, 'golden_carrot', 'Golden Carrot', { food: 6, sat: 14 });
item(I.BONE, 'bone', 'Bone');
item(I.BONE_MEAL, 'bone_meal', 'Bone Meal');
item(I.STRING, 'string', 'String');
item(I.GUNPOWDER, 'gunpowder', 'Gunpowder');
item(I.BOW, 'bow', 'Bow', { stack: 1, bow: { durability: 384 }, burnTime: 10 });
item(I.ARROW, 'arrow', 'Arrow');
item(I.FLINT, 'flint', 'Flint');
item(I.FEATHER, 'feather', 'Feather');
item(I.LEATHER, 'leather', 'Leather');
// put on a tamed horse or camel to ride it
item(I.SADDLE, 'saddle', 'Saddle', { stack: 1 });
// lead an animal home; use a fence post to tie it up
item(I.LEAD, 'lead', 'Lead');
// knocked off a charging goat that hits rock; blow it to call your horses and camels
item(I.GOAT_HORN, 'goat_horn', 'Goat Horn', { stack: 1 });
item(I.BEEF_RAW, 'beef_raw', 'Raw Beef', { food: 3, sat: 1.8 });
item(I.BEEF_COOKED, 'beef_cooked', 'Steak', { food: 8, sat: 12.8 });
item(I.CHICKEN_RAW, 'chicken_raw', 'Raw Chicken', { food: 2, sat: 1.2, sickly: 0.3 });
item(I.CHICKEN_COOKED, 'chicken_cooked', 'Cooked Chicken', { food: 6, sat: 7.2 });
item(I.DUCK_RAW, 'duck_raw', 'Raw Duck', { food: 2, sat: 1.2, sickly: 0.3 });
item(I.DUCK_COOKED, 'duck_cooked', 'Roast Duck', { food: 7, sat: 8 });
item(I.FISH_RAW, 'fish_raw', 'Raw Fish', { food: 2, sat: 0.4 });
item(I.FISH_COOKED, 'fish_cooked', 'Cooked Fish', { food: 5, sat: 6 });
item(I.BRUTE_EMBER, 'brute_ember', 'Brute\u2019s Ember');
item(I.ARCHER_EMBER, 'archer_ember', 'Archer\u2019s Ember');
item(I.BROOD_EMBER, 'brood_ember', 'Brood Ember');
item(I.EMBER_CORE, 'ember_core', 'Ember Core');
item(I.DRAGON_SCALE, 'dragon_scale', 'Dragon Scale');
item(I.DRAGON_FANG, 'dragon_fang', 'Dragon Fang');
item(I.DRAKE_EGG, 'drake_egg', 'Drake Egg', { stack: 16 });
item(I.NAME_TAG, 'name_tag', 'Name Tag', { stack: 16 });
item(I.BUTTER, 'butter', 'Butter');
item(I.CHEESE, 'cheese', 'Cheese', { food: 4, sat: 6 });
item(I.GOAT_MILK_BUCKET, 'goat_milk_bucket', 'Goat Milk', { stack: 1, drink: true, returns: I.BUCKET, heal: 4 });
item(I.DUCK_EGG, 'duck_egg', 'Duck Egg', { stack: 16 });
item(I.CHEESE_SANDWICH, 'cheese_sandwich', 'Cheese Sandwich', { food: 10, sat: 12 });
item(I.BUTTERED_POTATO, 'buttered_potato', 'Buttered Potato', { food: 7, sat: 8 });
item(I.PANCAKES, 'pancakes', 'Pancakes', { food: 6, sat: 7 });
item(I.WHISTLE, 'whistle', 'Shepherd\u2019s Whistle', { stack: 1 });
item(I.LEATHER_HORSE_ARMOR, 'leather_horse_armor', 'Leather Horse Armour', { stack: 1 });
item(I.IRON_HORSE_ARMOR, 'iron_horse_armor', 'Iron Horse Armour', { stack: 1 });
item(I.GOLD_HORSE_ARMOR, 'gold_horse_armor', 'Gold Horse Armour', { stack: 1 });
item(I.DIAMOND_HORSE_ARMOR, 'diamond_horse_armor', 'Diamond Horse Armour', { stack: 1 });
item(I.DRAGON_HORSE_ARMOR, 'dragon_horse_armor', 'Dragon Scale Horse Armour', { stack: 1 });
item(I.BEETROOT, 'beetroot', 'Beetroot', { food: 1, sat: 1.2 });
item(I.BEETROOT_SEEDS, 'beetroot_seeds', 'Beetroot Seeds', { places: B.BEETROOTS_0 });
item(I.PUMPKIN_SEEDS, 'pumpkin_seeds', 'Pumpkin Seeds', { places: B.PUMPKIN_STEM_0 });
item(I.EMBER_SHARD, 'ember_shard', 'Ember Shard', { burnTime: 120 });
item(I.CINDER_PORK_RAW, 'cinder_pork_raw', 'Raw Cinder Pork', { food: 3, sat: 1.8 });
item(I.GLASS_JAR, 'glass_jar', 'Glass Jar', {});
item(I.CINDER_PORK_ROAST, 'cinder_pork_roast', 'Cinder Pork Roast', { food: 9, sat: 14 });
item(I.VENISON_RAW, 'venison_raw', 'Raw Venison', { food: 3, sat: 1.8 });
item(I.VENISON_COOKED, 'venison_cooked', 'Venison Steak', { food: 8, sat: 12 });
item(I.DUSK_SHARD, 'dusk_shard', 'Dusk Shard', {});
item(I.HARE_RAW, 'hare_raw', 'Raw Hare', { food: 2, sat: 1.2 });
item(I.HARE_COOKED, 'hare_cooked', 'Roast Hare', { food: 5, sat: 6 });
item(I.COMPASS, 'compass', 'Compass', { stack: 1 });
item(I.MAP, 'map', 'Map', { stack: 1 });
item(I.BOAT, 'boat', 'Boat', { stack: 1 });
item(I.MINECART, 'minecart', 'Minecart', { stack: 1 });
item(I.CLOCK, 'clock', 'Clock', { stack: 1 });
item(I.SCORCH_PEPPER, 'scorch_pepper', 'Scorch Pepper', { food: 1, sat: 0.6, places: B.PEPPERS_0, warms: 30 });
item(I.HONEY_BOWL, 'honey_bowl', 'Bowl of Honey', { food: 6, sat: 2.4, stack: 1, returns: I.BOWL, cures: true });
item(I.HONEY_BREAD, 'honey_bread', 'Honey Bread', { food: 7, sat: 8 });
item(I.COIN, 'coin', 'Coin');
item(I.LEDGER, 'ledger', 'Ranch Ledger', { stack: 1 });
item(I.BERRIES, 'berries', 'Berries', { food: 2, sat: 1.2 });
item(I.RICE, 'rice', 'Rice', { places: B.RICE_0 });
item(I.BLUE_DYE, 'blue_dye', 'Blue Dye');
item(I.CYAN_DYE, 'cyan_dye', 'Cyan Dye');
item(I.PURPLE_DYE, 'purple_dye', 'Purple Dye');
item(I.BERRY_PIE, 'berry_pie', 'Berry Pie', { food: 9, sat: 10.8 });
item(I.HONEYCOMB, 'honeycomb', 'Honeycomb');
item(I.MELON_SLICE, 'melon_slice', 'Melon Slice', { food: 2, sat: 1.2 });
item(I.MELON_SEEDS, 'melon_seeds', 'Melon Seeds', { places: B.MELON_STEM_0 });
item(I.WATERING_CAN, 'watering_can', 'Watering Can', { stack: 1, tool: { class: 'watering', tier: 0, speed: 1, durability: 16, damage: 1 } });
item(I.RED_DYE, 'red_dye', 'Red Dye');
item(I.YELLOW_DYE, 'yellow_dye', 'Yellow Dye');
item(I.ORANGE_DYE, 'orange_dye', 'Orange Dye');
item(I.PINK_DYE, 'pink_dye', 'Pink Dye');
item(I.GREEN_DYE, 'green_dye', 'Green Dye');
item(I.BROWN_DYE, 'brown_dye', 'Brown Dye');
item(I.BLACK_DYE, 'black_dye', 'Black Dye');
item(I.GREY_DYE, 'grey_dye', 'Grey Dye');
item(I.CRAB_RAW, 'crab_raw', 'Raw Crab', { food: 2, sat: 1.2, sickly: 0.2 });
item(I.CRAB_COOKED, 'crab_cooked', 'Cooked Crab', { food: 6, sat: 7.2 });
item(I.CHARCOAL, 'charcoal', 'Charcoal', { burnTime: 80 });
item(I.PAPER, 'paper', 'Paper');
item(I.BOOK, 'book', 'Book');
item(I.BOWL, 'bowl', 'Bowl', { burnTime: 5 });
item(I.BUCKET, 'bucket', 'Bucket', { stack: 16 });
item(I.WATER_BUCKET, 'water_bucket', 'Water Bucket', { stack: 1 });
item(I.LAVA_BUCKET, 'lava_bucket', 'Lava Bucket', { stack: 1, burnTime: 1000 });   // fuel for 100 items; the bucket stays behind
item(I.MILK_BUCKET, 'milk_bucket', 'Milk Bucket', { stack: 1, drink: true, returns: I.BUCKET });
item(I.SNOWBALL, 'snowball', 'Snowball', { stack: 16 });
item(I.DRIED_KELP, 'dried_kelp', 'Dried Kelp', { food: 1, eatTime: 0.8 });
item(I.FLINT_AND_STEEL, 'flint_and_steel', 'Flint and Steel', { stack: 1, tool: { class: 'igniter', tier: 0, speed: 1, durability: 64, damage: 1 } });
item(I.EGG, 'egg', 'Egg', { stack: 16 });
item(I.SUGAR, 'sugar', 'Sugar');
item(I.PUMPKIN_PIE, 'pumpkin_pie', 'Pumpkin Pie', { food: 8, sat: 8 });
// rendered from whales: burns twice as long as coal, and lights lanterns and torches
item(I.WHALE_OIL, 'whale_oil', 'Whale Oil', { burnTime: 160 });
item(I.FISHING_ROD, 'fishing_rod', 'Fishing Rod', { stack: 1, tool: { class: 'rod', tier: 0, speed: 1, durability: 64, damage: 1 }, burnTime: 10 });
item(I.SHEARS, 'shears', 'Shears', { stack: 1, tool: { class: 'shears', tier: 0, speed: 6, durability: 238, damage: 1 } });
item(I.GOLDEN_APPLE, 'golden_apple', 'Golden Apple', { food: 4, sat: 9.6, heal: 12, cures: true });
item(I.MUSHROOM_STEW, 'mushroom_stew', 'Mushroom Stew', { food: 6, sat: 7.2, stack: 1, returns: I.BOWL, warms: 60 });
// cooking: quick bites from the furnace and the crafting table, and hot meals
// from the cooking pot (they come in a bowl, warm you through, and some do more)
item(I.FRIED_EGG, 'fried_egg', 'Fried Egg', { food: 4, sat: 4.8, eatTime: 1.1 });
item(I.SUSHI, 'sushi', 'Sushi Roll', { food: 3, sat: 4.2, eatTime: 0.9 });
item(I.APPLE_PIE, 'apple_pie', 'Apple Pie', { food: 10, sat: 12 });
item(I.COCONUT_MILK, 'coconut_milk', 'Coconut Milk', { food: 2, sat: 1.2, stack: 1, drink: true, returns: I.BOWL, cures: true, eatTime: 1.2 });
const meal = (id, name, display, food, sat, extra = {}) => item(id, name, display, { food, sat, stack: 1, returns: I.BOWL, warms: 300, eatTime: 1.8, ...extra });   // (a hot meal sees you through half a cold night)
meal(I.BEEF_STEW, 'beef_stew', 'Beef Stew', 10, 14);
meal(I.CHICKEN_SOUP, 'chicken_soup', 'Chicken Soup', 8, 9.6, { heal: 4 });
meal(I.FISH_CHOWDER, 'fish_chowder', 'Fish Chowder', 9, 11);
meal(I.VEGETABLE_SOUP, 'vegetable_soup', 'Vegetable Soup', 7, 8.4);
meal(I.PUMPKIN_SOUP, 'pumpkin_soup', 'Pumpkin Soup', 7, 8.4);
meal(I.COCONUT_CURRY, 'coconut_curry', 'Coconut Curry', 10, 12, { warms: 420 });
meal(I.BEETROOT_SOUP, 'beetroot_soup', 'Beetroot Soup', 6, 7.2);
meal(I.SPICY_STEW, 'spicy_stew', 'Spicy Stew', 8, 9.6, { warms: 600, wards: 180 });
meal(I.FRIED_RICE, 'fried_rice', 'Fried Rice', 9, 10.8);
meal(I.HEARTY_STEW, 'hearty_stew', 'Hearty Stew', 7, 8.4);
meal(I.MUSHROOM_SOUP, 'mushroom_soup', 'Creamy Mushroom Soup', 8, 9.6);
// off the fire, and quick things from the crafting table
item(I.ROASTED_MUSHROOM, 'roasted_mushroom', 'Roasted Mushroom', { food: 3, sat: 3.6, eatTime: 1 });
item(I.BAKED_APPLE, 'baked_apple', 'Baked Apple', { food: 5, sat: 6 });
item(I.ROASTED_BEETROOT, 'roasted_beetroot', 'Roasted Beetroot', { food: 4, sat: 4.8 });
item(I.ROASTED_SEEDS, 'roasted_seeds', 'Roasted Seeds', { food: 1, sat: 1.2, eatTime: 0.8 });
item(I.COOKIE, 'cookie', 'Cookie', { food: 2, sat: 0.6, eatTime: 0.8 });
item(I.TOFFEE_APPLE, 'toffee_apple', 'Toffee Apple', { food: 6, sat: 6 });
item(I.OMELETTE, 'omelette', 'Omelette', { food: 12, sat: 14.4 });
item(I.FISH_AND_CHIPS, 'fish_and_chips', 'Fish and Chips', { food: 11, sat: 13.2 });
item(I.RICE_BALL, 'rice_ball', 'Rice Ball', { food: 4, sat: 4.8, eatTime: 1.1 });

// armour: [material, durability multiplier, points head/chest/legs/feet]
export const ARMOR_SLOTS = ['helmet', 'chestplate', 'leggings', 'boots'];
const ARMOR_BASE_DURABILITY = [11, 16, 15, 13];
for (const [mat, mult, points, ids] of [
  ['leather', 5, [1, 3, 2, 1], [I.LEATHER_HELMET, I.LEATHER_CHESTPLATE, I.LEATHER_LEGGINGS, I.LEATHER_BOOTS]],
  ['iron', 15, [2, 6, 5, 2], [I.IRON_HELMET, I.IRON_CHESTPLATE, I.IRON_LEGGINGS, I.IRON_BOOTS]],
  ['gold', 7, [2, 5, 3, 1], [I.GOLD_HELMET, I.GOLD_CHESTPLATE, I.GOLD_LEGGINGS, I.GOLD_BOOTS]],
  ['diamond', 33, [3, 8, 6, 3], [I.DIAMOND_HELMET, I.DIAMOND_CHESTPLATE, I.DIAMOND_LEGGINGS, I.DIAMOND_BOOTS]],
  ['dragon', 40, [3, 8, 6, 3], [I.DRAGON_HELMET, I.DRAGON_CHESTPLATE, I.DRAGON_LEGGINGS, I.DRAGON_BOOTS]],   // (and it turns fire: Player.damage)
]) {
  ARMOR_SLOTS.forEach((piece, slot) => {
    const display = `${mat[0].toUpperCase()}${mat.slice(1)} ${piece[0].toUpperCase()}${piece.slice(1)}`;
    item(ids[slot], `${mat}_${piece}`, display, {
      stack: 1,
      armor: { slot, points: points[slot], durability: ARMOR_BASE_DURABILITY[slot] * mult, material: mat },
    });
  });
}

for (const [mat, ids] of [
  ['wood', [I.WOOD_PICKAXE, I.WOOD_AXE, I.WOOD_SHOVEL, I.WOOD_SWORD, I.WOOD_HOE, I.WOOD_SPEAR]],
  ['stone', [I.STONE_PICKAXE, I.STONE_AXE, I.STONE_SHOVEL, I.STONE_SWORD, I.STONE_HOE, I.STONE_SPEAR]],
  ['iron', [I.IRON_PICKAXE, I.IRON_AXE, I.IRON_SHOVEL, I.IRON_SWORD, I.IRON_HOE, I.IRON_SPEAR]],
  ['gold', [I.GOLD_PICKAXE, I.GOLD_AXE, I.GOLD_SHOVEL, I.GOLD_SWORD, I.GOLD_HOE, I.GOLD_SPEAR]],
  ['diamond', [I.DIAMOND_PICKAXE, I.DIAMOND_AXE, I.DIAMOND_SHOVEL, I.DIAMOND_SWORD, I.DIAMOND_HOE, I.DIAMOND_SPEAR]],
]) {
  const [pick, axe, shovel, sword, hoe, spear] = ids;
  toolItem(pick, mat, 'pickaxe');
  toolItem(axe, mat, 'axe');
  toolItem(shovel, mat, 'shovel');
  toolItem(sword, mat, 'sword');
  toolItem(hoe, mat, 'hoe');
  toolItem(spear, mat, 'spear');
}
// the Ancient Blade: found only in temples
item(I.ANCIENT_SWORD, 'ancient_sword', 'Ancient Blade', {
  stack: 1, tool: { class: 'sword', tier: 4, speed: 8, durability: 900, damage: 8 },
});
// the Ember Blade: a dragon's fang on a hilt of its scales; sets what it hits alight
item(I.EMBER_BLADE, 'ember_blade', 'Ember Blade', {
  stack: 1, tool: { class: 'sword', tier: 4, speed: 8, durability: 2000, damage: 9, ignites: 4 },
});

// How each weapon class swings: seconds to a full-strength hit, extra reach
// in blocks, and extra knockback. Anything else (fists, blocks) uses `hand`.
export const WEAPON_STATS = {
  hand: { cooldown: 0.25, reach: 0, knockback: 0 },
  sword: { cooldown: 0.6, reach: 0, knockback: 0 },
  axe: { cooldown: 1.0, reach: 0, knockback: 1 },
  spear: { cooldown: 0.8, reach: 1.5, knockback: 5 },
  pickaxe: { cooldown: 0.8, reach: 0, knockback: 0 },
  shovel: { cooldown: 0.8, reach: 0, knockback: 0 },
  hoe: { cooldown: 0.5, reach: 0, knockback: 0 },
};
export function weaponStats(id) {
  return WEAPON_STATS[itemInfo(id)?.tool?.class] ?? WEAPON_STATS.hand;
}

// Burn times for block fuels
const BLOCK_BURN = new Map([
  [B.OAK_PLANKS, 15], [B.BIRCH_PLANKS, 15], [B.SPRUCE_PLANKS, 15],
  [B.OAK_LOG, 15], [B.BIRCH_LOG, 15], [B.SPRUCE_LOG, 15],
  [B.CRAFTING_TABLE, 15], [B.DEAD_BUSH, 5],
  [B.COAL_BLOCK, 800], [B.BOOKSHELF, 15], [B.CHEST, 15],
  [B.OAK_SAPLING, 5], [B.BIRCH_SAPLING, 5], [B.SPRUCE_SAPLING, 5], [B.PALM_SAPLING, 5], [B.PALM_LOG, 15], [B.CHARRED_LOG, 15], [B.CHARRED_PLANKS, 15],
  [B.HAY_BALE, 20], [B.COMPOSTER, 15], [B.TROUGH, 15], [B.PRESSURE_PLATE, 7.5],
  [B.OAK_SLAB, 7.5], [B.OAK_STAIRS, 15], [B.BIRCH_SLAB, 7.5], [B.BIRCH_STAIRS, 15], [B.SPRUCE_SLAB, 7.5], [B.SPRUCE_STAIRS, 15], [B.OAK_TRAPDOOR, 15], [B.OAK_FENCE, 15], [B.BIRCH_FENCE, 15], [B.SPRUCE_FENCE, 15], [B.OAK_FENCE_GATE, 15],
  [B.OAK_DOOR, 10], [B.BIRCH_DOOR, 10], [B.SPRUCE_DOOR, 10], [B.LADDER, 15], [B.ITEM_FRAME, 5], [B.PAINTING, 5], [B.ARMOUR_STAND, 5], [B.OAK_SIGN, 10], [B.BED, 15],
  [B.BEEHIVE, 15], [B.CHURN, 15], [B.CHEESE_PRESS, 15], [B.MARKET_STALL, 15], [B.NEST, 5],
]);

// Unified item info for any id (block or item).
// One line on what a thing is for, shown in its tooltip (the less obvious ones)
const USES = new Map([
  [I.LEAD, 'Use on a farm animal to lead it; use a fence post to tie it up'],
  [I.GOAT_HORN, 'Blow it to call your horses and camels'],
  [I.SADDLE, 'Put it on a horse or camel that trusts you, then ride it'],
  [I.BOWL, 'Ladles a meal out of a cooking pot; holds stew and coconut milk'],
  [I.CHICKEN_SOUP, 'Good for what ails you'],
  [I.COCONUT_MILK, 'Settles scorpion venom'],
  [I.COCONUT, 'Eat it, or crack it into a bowl for coconut milk'],
  [I.CRAB_RAW, 'Cook it, or put it in a fish chowder or a curry'],
  [I.BRUTE_EMBER, 'From a Zombie Brute: one of the three embers an Ember Core needs'],
  [I.ARCHER_EMBER, 'From a Bone Archer: one of the three embers an Ember Core needs'],
  [I.BROOD_EMBER, 'From a Brood Mother: one of the three embers an Ember Core needs'],
  [I.EMBER_CORE, 'Use it on a ring of charred stone (4 wide, 5 tall) to open a portal to the Scorchlands'],
  [B.CHARRED_STONE, 'A portal\u2019s frame: a ring 4 wide and 5 tall (corners optional), lit with an Ember Core'],
  [I.DRAGON_SCALE, 'From the Scorch Dragon (and now and then an ash drake): armour that turns fire'],
  [I.DRAGON_FANG, 'The Scorch Dragon\u2019s: with a scale and a stick, an Ember Blade'],
  [I.EMBER_BLADE, 'Sets what it strikes alight'],
  [I.NAME_TAG, 'Use it on an animal to name it: a named animal is yours, and never wanders off for good'],
  [B.NEST, 'Hens and ducks nearby lay their eggs in it: use it to collect them (or set a collector by it)'],
  [B.CHURN, 'Pour in milk, then churn it (use it with an empty hand): two butter a bucket'],
  [B.CHEESE_PRESS, 'Put in a bucket of milk: five minutes later, a cheese (it ripens while you\u2019re away too)'],
  [I.BUTTER, 'Churned from milk: for buttered potatoes and pancakes'],
  [I.GOAT_MILK_BUCKET, 'Puts out flames, settles venom and heals two hearts; churns and presses like milk'],
  [I.DUCK_EGG, 'Cooks and bakes like a hen\u2019s egg'],
  [I.LEATHER_HORSE_ARMOR, 'Use it on your horse: it turns an eighth of the harm (sneak with an empty hand to take it off)'],
  [I.IRON_HORSE_ARMOR, 'Use it on your horse: it turns a fifth of the harm (sneak with an empty hand to take it off)'],
  [I.GOLD_HORSE_ARMOR, 'Use it on your horse: it turns over a quarter of the harm (sneak with an empty hand to take it off)'],
  [I.DIAMOND_HORSE_ARMOR, 'Use it on your horse: it turns nearly half the harm (sneak with an empty hand to take it off)'],
  [I.DRAGON_HORSE_ARMOR, 'Use it on your horse: it turns nearly half the harm, and fire and lava can\u2019t touch it'],
  [B.BEEHIVE, 'Set it by flowers and bees move in: they make honey (take it with a bowl) and help crops nearby grow'],
  [I.BEETROOT_SEEDS, 'Plant on farmland: beetroot, for soup and red dye'],
  [I.PUMPKIN_SEEDS, 'Plant on farmland: a grown stem sets pumpkins on the ground beside it'],
  [I.SCORCH_PEPPER, 'Grows only in the Scorchlands\u2019 heat (plant it on farmland there). In a pot with meat or potatoes: spicy stew'],
  [I.SPICY_STEW, 'Warms you through and halves the harm from fire and lava for three minutes'],
  [I.HONEY_BOWL, 'Sweet, and settles venom'],
  [B.MARKET_STALL, 'Use it to sell eggs, milk, butter, cheese, wool, honey and more for coins (prices drop when you sell a lot of one thing), and buy what a ranch needs; shelve goods and by day customers buy them for a quarter more, leaving coins in the till'],
  [I.COIN, 'Spend them at a market stall'],
  [I.LEDGER, 'Read it: every animal that\u2019s yours, wherever it is, and what your ranch has made'],
  [I.BERRIES, 'Pick them from berry bushes in the snowy forests (use a ripe bush); set one on grass to grow a bush of your own'],
  [I.RICE, 'Plant it on farmland right next to water. In a pot with an egg, meat or vegetables: fried rice; with raw fish and dried kelp: sushi'],
  [B.CORNFLOWER, 'Makes blue dye'],
  [B.BED, 'Use it to set where you wake after dying; at night, close by and with no monsters about, sleep till morning. Breaks a fall'],
  [I.EMBER_SHARD, 'From ember crystals in the Scorchlands\u2019 caves, and cinder wisps. Burns half as long again as coal; with a stick makes eight torches; four make glowstone; one lights an ember lantern'],
  [I.CINDER_PORK_RAW, 'From cinder boars in the Scorchlands\u2019 burnt forests. Better roasted'],
  [I.CINDER_PORK_ROAST, 'Smoky and filling: more than a porkchop'],
  [B.SLAG, 'Glassy black rock round the rims of cinder vents; slag brutes are made of it. Four make slag bricks'],
  [B.SLAG_BRICKS, 'A dark building stone'],
  [B.LEVER, 'Use it to switch a signal on or off. Stands on a block or on a wall; whatever is beside it is powered while it\u2019s on'],
  [B.BUTTON, 'Press it for a second\u2019s signal: opens a door beside it, or sends a pulse down wire. On a block or a wall'],
  [B.PRESSURE_PLATE, 'Gives a signal while a player or an animal stands on it: a door that opens as you walk up'],
  [B.SIGNAL_WIRE, 'Lay it on the ground from a lever, button or plate to what it should work: it carries a signal 15 blocks, and steps up and down a block'],
  [B.SIGNAL_LAMP, 'Lights while it has a signal'],
  [B.SUN_SENSOR, 'Gives a signal while daylight falls on it. Use it to turn it round: then it gives one in the dark'],
  [B.SIGNAL_RELAY, 'Takes a signal at its back and passes it on out of its front, fresh, after a moment: wire runs on 15 more blocks. Set it down facing the way the signal should go; use it to lengthen the delay'],
  [B.PUSHER, 'With a signal it shoves up to 12 blocks in front of it along one, and anyone standing there. It pushes the way you look as you set it down; it doesn\u2019t pull back'],
  [B.GRIP_PUSHER, 'A pusher with a waxed plate: it pushes the same, and when its signal goes it pulls the block in front of its plate back in with it'],
  [B.ARMOUR_STAND, 'Use it with armour to dress it, or with anything else to give it that to hold; use it empty-handed to take things back. Sneak and use it to swap everything you\u2019re wearing for what it wears'],
  [B.PAINTING, 'Hang it on a wall: it takes the biggest picture that fits round the spot, from one block up to four by two, at random. Fourteen to find'],
  [B.ITEM_FRAME, 'Hangs on a wall. Use it with an item to show it off; use it again to turn the item, sneak and use it to take it back. A gauge with its back to it reads how far it\u2019s turned'],
  [B.SIGNAL_GAUGE, 'Reads how full the chest, furnace, trough or composter at its back is, and gives a signal that strong out of its front: wire from it runs as far as the container is full (15 blocks when it\u2019s full). Set down beside one, it turns its back to it'],
  [B.SIGNAL_INVERTER, 'Gives a signal out of its front while there\u2019s none at its back. Feed its own output round to its back for a clock'],
  [B.EMBERBLOOM, 'Glows faintly in the Scorchlands\u2019 burnt forest. Makes orange dye; cinder boars love it'],
  [I.GLASS_JAR, 'Use it on an ember moth or a firefly to catch it'],
  [B.FIREFLY_JAR, 'A firefly in a jar: a soft light that stands on a block or hangs under one.'],
  [I.VENISON_RAW, 'From deer, who bolt unless you creep up on them. Better cooked'],
  [I.VENISON_COOKED, 'Lean and rich'],
  [I.MINECART, 'Use it on a rail to set it down, then use it to climb in. It follows the track round bends and up and down slopes; lean forward to push it, and booster rails with a signal send it flying. Sneak to get out'],
  [B.RAIL, 'Lay it on the ground: it bends and slopes to join the rails beside it (a block up or down makes a slope)'],
  [B.BOOST_RAIL, 'Given a signal (a lever beside it, a torch-lit block under it), it speeds a passing minecart on, or starts a still one off away from a wall; without one it brakes'],
  [I.BOAT, 'Use it on water to set it down, then use the boat to climb in. It turns to where you look and rows with forward; sneak to get out. Two good blows break it back into a boat'],
  [I.MAP, 'Held, it shows the land round you from above, 128 blocks across with north up: you in the middle, your bed if it\u2019s near'],
  [I.COMPASS, 'Held, it points home (your bed, or where you first woke) and says how far. Its needle spins in the Scorchlands'],
  [I.CLOCK, 'Held, it tells the time, and how long till dusk or dawn'],
  [I.HARE_RAW, 'From hares, if you can catch one: creep up, or use a bow. Better roasted'],
  [I.DUSK_SHARD, 'What\u2019s left of a shade. With four glass makes four dark glass'],
  [B.DARK_GLASS, 'See out through it; light doesn\u2019t pass. Shades keep to the dark it makes'],
  [B.MOTH_JAR, 'An ember moth in a jar: a small light that stands on a block or hangs under one.'],
  [B.EMBER_LANTERN, 'Burns an ember shard instead of oil: stands on a block or hangs under one'],
  [B.SMOULDERING_ASH, 'Ash with embers still alive underneath, out on the Scorchlands\u2019 wastes: it glows faintly'],
  [B.EMBER_CRYSTAL, 'Glows on the floors of the Scorchlands\u2019 caves. Breaks into ember shards'],
  [B.SCORCHED_GOLD_ORE, 'Gold in the Scorchlands\u2019 rock, richer than at home. Smelts into gold ingots'],
  [B.GLOWCAP, 'Grows deep in caves and glows softly; plant it on any block for a dim light. Makes cyan dye'],
  [B.STALACTITE, 'Hangs from the underside of a block'],
  [B.STALAGMITE, 'Stands on any block'],
  [I.HONEYCOMB, 'Shears take it from a full beehive. With string: a candle'],
  [B.CANDLE, 'A small, steady light that stands on any block'],
  [I.WATERING_CAN, 'Fill it at water; use it on crops to hurry along the stage they\u2019re at (a 3\u00d73 patch a go)'],
  [B.SHEARER, 'Use a pair of shears on it to fit them; then it shears sheep in full fleece within 3 blocks into a chest beside it, until the shears wear out'],
  [B.MILKER, 'Fills empty buckets from a chest beside it with milk from cows and goats within 3 blocks'],
  [I.MELON_SEEDS, 'Plant on farmland: a grown stem sets melons beside it (a harvester picks them)'],
  ...[I.BLUE_DYE, I.CYAN_DYE, I.PURPLE_DYE].map((id) => [id, 'Use it on a sheep to dye its fleece, or craft it with wool']),
  [I.WHISTLE, 'Blow it and your animals come to you (a dog of yours rounds them up); sneak and blow it to send them home to their pens'],
  [I.RED_DYE, 'Use it on a sheep to dye its fleece, or craft it with wool'],
  [I.YELLOW_DYE, 'Use it on a sheep to dye its fleece, or craft it with wool'],
  [I.ORANGE_DYE, 'Use it on a sheep to dye its fleece, or craft it with wool'],
  [I.PINK_DYE, 'Use it on a sheep to dye its fleece, or craft it with wool'],
  [I.GREEN_DYE, 'Use it on a sheep to dye its fleece, or craft it with wool'],
  [I.BROWN_DYE, 'Use it on a sheep to dye its fleece, or craft it with wool'],
  [I.BLACK_DYE, 'Use it on a sheep to dye its fleece, or craft it with wool'],
  [I.GREY_DYE, 'Use it on a sheep to dye its fleece, or craft it with wool'],
  [I.DRAKE_EGG, 'Set it down and it hatches an ember whelp: a little drake that follows you and spits fire at monsters'],
  [I.DRAGON_HELMET, 'Each piece of dragon scale turns a fifth of the harm from fire and lava'],
  [I.DRAGON_CHESTPLATE, 'Each piece of dragon scale turns a fifth of the harm from fire and lava'],
  [I.DRAGON_LEGGINGS, 'Each piece of dragon scale turns a fifth of the harm from fire and lava'],
  [I.DRAGON_BOOTS, 'Each piece of dragon scale turns a fifth of the harm from fire and lava'],
  [B.CAKE, 'Set it down and eat it a slice at a time (when you\u2019re hungry); seven slices'],
  [B.COOKING_POT, 'Set it over a fire, fill it with water, add 2-4 foods and ladle the meal out with bowls'],
  [I.GOLDEN_CARROT, 'Any farm animal will breed for one; grows a baby up at once'],
  [I.BONE_MEAL, 'Use on crops, saplings or grass to make them grow; it\u2019s white dye too'],
  [I.WHEAT_SEEDS, 'Plant on farmland (till grass with a hoe)'],
  [I.CARROT, 'Plant on farmland, or eat; pigs love them'],
  [I.POTATO, 'Plant on farmland, or bake in a furnace'],
  [I.SHEARS, 'Shear sheep for wool'],
  ...[I.WOOD_HOE, I.STONE_HOE, I.IRON_HOE, I.GOLD_HOE, I.DIAMOND_HOE].map((id) => [id, 'Till grass or dirt into farmland']),
  [I.BUCKET, 'Scoops water and lava; milks cows and goats'],
  [I.MILK_BUCKET, 'Puts out flames and settles venom'],
  [I.LAVA_BUCKET, 'Pour it out, or burn it in a furnace: it smelts 100 items, and you keep the bucket'],
  [B.HAY_BALE, 'Nine wheat; feeds a trough or calms a horse'],
  [B.TROUGH, 'Fill with feed: animals nearby eat, grow and breed. Or pour in a bucket of water: a pen with water keeps its animals happy. A chest beside it keeps it topped up with feed'],
  [B.COMPOSTER, 'Plant scraps in, bone meal out'],
  [B.SPRINKLER, 'Crops within 4 blocks grow much faster'],
  [B.HARVESTER, 'Reaps and replants ripe crops within 4 blocks into a chest beside it'],
  [B.COLLECTOR, 'Gathers items within 4 blocks into a chest beside it'],
]);
export const itemUse = (id) => USES.get(id) ?? null;

// Rare finds: they glint where they lie, and picking one up is announced.
const RARE = new Set([I.DRAKE_EGG, I.DRAGON_SCALE, I.DRAGON_FANG, I.EMBER_BLADE, I.BRUTE_EMBER, I.ARCHER_EMBER, I.BROOD_EMBER, I.EMBER_CORE, I.DIAMOND, I.GOLDEN_APPLE, I.GOLDEN_CARROT, I.ANCIENT_SWORD, I.DIAMOND_SWORD, I.DIAMOND_PICKAXE,
  I.DIAMOND_AXE, I.DIAMOND_SPEAR, I.DIAMOND_HOE, I.DIAMOND_SHOVEL, B.DIAMOND_BLOCK]);
export const isRare = (id) => RARE.has(id);

// blocks you can eat as they are: mushrooms (a red one's hard on the stomach)
const BLOCK_FOOD = new Map([
  [B.MUSHROOM_BROWN, { food: 1, sat: 0.6, eatTime: 1 }],
  [B.MUSHROOM_RED, { food: 1, sat: 0.6, eatTime: 1, poisons: 6 }],
]);

const blockItems = new Map();
// an id this build knows as something you can hold (a saved stack from a
// newer build, or a damaged one, may not be)
export const isKnownItem = (id) => Number.isInteger(id) && id > 0 && (id < 256 ? !!BLOCKS[id] : !!itemInfo(id));

export function itemInfo(id) {
  if (id < 256) {
    if (blockItems.has(id)) return blockItems.get(id);
    const b = blockInfo(id);
    const food = BLOCK_FOOD.get(id);
    const info = {
      id,
      name: b.name,
      display: b.display,
      texture: null,        // block items render from their block textures
      block: b,
      stack: b.stack ?? 64,
      tool: null,
      food: 0,
      burnTime: BLOCK_BURN.get(id) ?? 0,
      ...(food && { sat: 0, sickly: 0, heal: 0, eatTime: 1.6, poisons: 0, ...food }),
    };
    if (b) blockItems.set(id, info);
    return info;
  }
  return ITEMS.get(id) ?? null;
}

export function isBlockItem(id) {
  return id > 0 && id < 256 && !!BLOCKS[id];
}

export function maxStack(id) {
  const info = itemInfo(id);
  return info ? info.stack : 64;
}

// ---- Inventory stack helpers ----
// A stack is {id, count, dur?} or null.

export function makeStack(id, count = 1) {
  const info = itemInfo(id);
  const s = { id, count };
  if (info?.tool) s.dur = info.tool.durability;
  else if (info?.armor) s.dur = info.armor.durability;
  else if (info?.bow) s.dur = info.bow.durability;
  return s;
}


