// Crafting recipes (shaped + shapeless) and furnace smelting data.

import { B } from '../blocks/blocks.js';
import { I } from './itemIds.js';
import { COLOURS, ALL_WOOL } from './dyes.js';

const ANY_PLANKS = Object.assign([B.OAK_PLANKS, B.BIRCH_PLANKS, B.SPRUCE_PLANKS, B.CHARRED_PLANKS], { label: 'Any Planks' });
const ANY_LOG = Object.assign([B.OAK_LOG, B.BIRCH_LOG, B.SPRUCE_LOG, B.PALM_LOG, B.CHARRED_LOG], { label: 'Any Log' });

// Shaped: pattern rows with keys; '.' = empty. Matched anywhere in the grid,
// plus horizontally mirrored variants.
// Shapeless: exact multiset of ingredients.
export const RECIPES = [];

// ingredients that leave their container behind in the grid when used up
export const CRAFT_REMAINDER = new Map([[I.WATER_BUCKET, I.BUCKET], [I.LAVA_BUCKET, I.BUCKET], [I.MILK_BUCKET, I.BUCKET], [I.GOAT_MILK_BUCKET, I.BUCKET], [I.HONEY_BOWL, I.BOWL]]);
const MILK = Object.assign([I.MILK_BUCKET, I.GOAT_MILK_BUCKET], { label: 'Milk' });
const EGG = Object.assign([I.EGG, I.DUCK_EGG], { label: 'Egg' });

function shaped(result, count, pattern, keys) {
  RECIPES.push({ type: 'shaped', result, count, pattern, keys });
}

function shapeless(result, count, ingredients) {
  RECIPES.push({ type: 'shapeless', result, count, ingredients });
}

// wood processing (species preserved)
shapeless(B.OAK_PLANKS, 4, [[B.OAK_LOG]]);
shapeless(B.BIRCH_PLANKS, 4, [[B.BIRCH_LOG]]);
shapeless(B.SPRUCE_PLANKS, 4, [[B.SPRUCE_LOG]]);
shapeless(B.BIRCH_PLANKS, 4, [[B.PALM_LOG]]);   // pale palm wood planks up like birch
shapeless(B.CHARRED_PLANKS, 4, [[B.CHARRED_LOG]]);
shaped(I.STICK, 4, ['X', 'X'], { X: ANY_PLANKS });
shaped(B.CRAFTING_TABLE, 1, ['XX', 'XX'], { X: ANY_PLANKS });
shaped(B.FURNACE, 1, ['XXX', 'X.X', 'XXX'], { X: [B.COBBLESTONE] });
shaped(B.TORCH, 4, ['C', 'S'], { C: [I.COAL, I.CHARCOAL], S: [I.STICK] });
shaped(B.TORCH, 8, ['E', 'S'], { E: [I.EMBER_SHARD], S: [I.STICK] });
shaped(B.TORCH, 6, ['O', 'S'], { O: [I.WHALE_OIL], S: [I.STICK] });
shaped(B.LANTERN, 1, ['.I.', 'GOG', '.I.'], { I: [I.IRON_INGOT], G: [B.GLASS_PANE], O: [I.WHALE_OIL] });

// ---- farming & husbandry ----
shaped(B.HAY_BALE, 1, ['WWW', 'WWW', 'WWW'], { W: [I.WHEAT] });
shapeless(I.WHEAT, 9, [[B.HAY_BALE]]);
shaped(B.COMPOSTER, 1, ['P.P', 'P.P', 'PPP'], { P: ANY_PLANKS });
shaped(B.TROUGH, 1, ['P.P', 'PPP'], { P: ANY_PLANKS });
shaped(B.SPRINKLER, 1, ['.I.', 'IWI', '.I.'], { I: [I.IRON_INGOT], W: [I.WATER_BUCKET] });
shaped(B.HARVESTER, 1, ['III', 'IHI', 'ICI'], { I: [I.IRON_INGOT], H: [I.IRON_HOE], C: [B.CHEST] });
shaped(B.COLLECTOR, 1, ['I.I', 'ICI', '.I.'], { I: [I.IRON_INGOT], C: [B.CHEST] });
// (four ingots: eight, as for a golden apple, was a lot for a carrot that feeds one animal)
shaped(I.GOLDEN_CARROT, 1, ['.G.', 'GCG', '.G.'], { G: [I.GOLD_INGOT], C: [I.CARROT] });
shaped(I.SADDLE, 1, ['LLL', 'LIL'], { L: [I.LEATHER], I: [I.IRON_INGOT] });
shaped(I.LEAD, 2, ['SS.', 'SL.', '..S'], { S: [I.STRING], L: [I.LEATHER] });
shaped(B.CHEST, 1, ['XXX', 'X.X', 'XXX'], { X: ANY_PLANKS });
shaped(B.BED, 1, ['WWW', 'PPP'], { W: Object.assign([...ALL_WOOL], { label: 'Any Wool' }), P: ANY_PLANKS });

// tools: [material group, pickaxe, axe, shovel, sword, hoe, spear]
const TOOL_MATS = [
  [ANY_PLANKS, I.WOOD_PICKAXE, I.WOOD_AXE, I.WOOD_SHOVEL, I.WOOD_SWORD, I.WOOD_HOE, I.WOOD_SPEAR],
  [[B.COBBLESTONE], I.STONE_PICKAXE, I.STONE_AXE, I.STONE_SHOVEL, I.STONE_SWORD, I.STONE_HOE, I.STONE_SPEAR],
  [[I.IRON_INGOT], I.IRON_PICKAXE, I.IRON_AXE, I.IRON_SHOVEL, I.IRON_SWORD, I.IRON_HOE, I.IRON_SPEAR],
  [[I.GOLD_INGOT], I.GOLD_PICKAXE, I.GOLD_AXE, I.GOLD_SHOVEL, I.GOLD_SWORD, I.GOLD_HOE, I.GOLD_SPEAR],
  [[I.DIAMOND], I.DIAMOND_PICKAXE, I.DIAMOND_AXE, I.DIAMOND_SHOVEL, I.DIAMOND_SWORD, I.DIAMOND_HOE, I.DIAMOND_SPEAR],
];
for (const [mat, pick, axe, shovel, sword, hoe, spear] of TOOL_MATS) {
  const keys = { X: mat, S: [I.STICK] };
  shaped(pick, 1, ['XXX', '.S.', '.S.'], keys);
  shaped(axe, 1, ['XX', 'XS', '.S'], keys);
  shaped(shovel, 1, ['X', 'S', 'S'], keys);
  shaped(sword, 1, ['X', 'X', 'S'], keys);
  shaped(hoe, 1, ['XX', '.S', '.S'], keys);
  shaped(spear, 1, ['..X', '.S.', 'S..'], keys);
}

// armour
for (const [mat, helmet, chest, legs, boots] of [
  [I.LEATHER, I.LEATHER_HELMET, I.LEATHER_CHESTPLATE, I.LEATHER_LEGGINGS, I.LEATHER_BOOTS],
  [I.IRON_INGOT, I.IRON_HELMET, I.IRON_CHESTPLATE, I.IRON_LEGGINGS, I.IRON_BOOTS],
  [I.GOLD_INGOT, I.GOLD_HELMET, I.GOLD_CHESTPLATE, I.GOLD_LEGGINGS, I.GOLD_BOOTS],
  [I.DIAMOND, I.DIAMOND_HELMET, I.DIAMOND_CHESTPLATE, I.DIAMOND_LEGGINGS, I.DIAMOND_BOOTS],
  [I.DRAGON_SCALE, I.DRAGON_HELMET, I.DRAGON_CHESTPLATE, I.DRAGON_LEGGINGS, I.DRAGON_BOOTS],
]) {
  const keys = { X: [mat] };
  shaped(helmet, 1, ['XXX', 'X.X'], keys);
  shaped(chest, 1, ['X.X', 'XXX', 'XXX'], keys);
  shaped(legs, 1, ['XXX', 'X.X', 'X.X'], keys);
  shaped(boots, 1, ['X.X', 'X.X'], keys);
}

// farming and mob drops
shaped(I.BREAD, 1, ['WWW'], { W: [I.WHEAT] });

// storage blocks (and back)
for (const [item, block] of [[I.IRON_INGOT, B.IRON_BLOCK], [I.GOLD_INGOT, B.GOLD_BLOCK], [I.DIAMOND, B.DIAMOND_BLOCK], [I.COAL, B.COAL_BLOCK]]) {
  shaped(block, 1, ['XXX', 'XXX', 'XXX'], { X: [item] });
  shapeless(item, 9, [[block]]);
}

// books and decoration
shaped(I.PAPER, 3, ['SSS'], { S: [B.SUGAR_CANE] });
shapeless(I.BOOK, 1, [[I.PAPER], [I.PAPER], [I.PAPER], [I.LEATHER]]);
shaped(B.BOOKSHELF, 1, ['PPP', 'BBB', 'PPP'], { P: ANY_PLANKS, B: [I.BOOK] });
shapeless(B.JACK_O_LANTERN, 1, [[B.PUMPKIN], [B.TORCH]]);
shaped(B.CAMPFIRE, 1, ['.S.', 'SCS', 'LLL'], { S: [I.STICK], C: [I.COAL, I.CHARCOAL], L: ANY_LOG });

// a campfire cooks whatever the furnace turns into food (items/campfire.js)
// (four at once, so about 7.5 s an item: a little quicker than a furnace's
// 10, and free, but not twice as fast as it used to be)
export const CAMPFIRE_TIME = 30;   // seconds per item (furnace: SMELT_TIME, but needs fuel)

shaped(I.BOWL, 4, ['P.P', '.P.'], { P: ANY_PLANKS });
shapeless(I.MUSHROOM_STEW, 1, [[I.BOWL], [B.MUSHROOM_BROWN], [B.MUSHROOM_RED]]);
shapeless(I.BONE_MEAL, 3, [[I.BONE]]);
shaped(B.BONE_BLOCK, 1, ['XXX', 'XXX', 'XXX'], { X: [I.BONE_MEAL] });
shapeless(I.BONE_MEAL, 9, [[B.BONE_BLOCK]]);
shaped(I.BOW, 1, ['.SX', 'S.X', '.SX'], { S: [I.STICK], X: [I.STRING] });
shaped(I.ARROW, 6, ['F', 'S', 'E'], { F: [I.FLINT], S: [I.STICK], E: [I.FEATHER] });
shaped(B.WOOL, 1, ['SS', 'SS'], { S: [I.STRING] });
shapeless(I.STRING, 4, [ALL_WOOL]);   // (wool of any colour unpicks back to string)
// dyes, from flowers and the like (white is bone meal), and the ones mixed from them
shapeless(I.RED_DYE, 2, [[B.POPPY]]);
shapeless(I.YELLOW_DYE, 2, [[B.DANDELION]]);
shapeless(I.BROWN_DYE, 1, [[B.MUSHROOM_BROWN]]);
shapeless(I.BLACK_DYE, 1, [[I.COAL, I.CHARCOAL]]);
shapeless(I.ORANGE_DYE, 2, [[I.RED_DYE], [I.YELLOW_DYE]]);
shapeless(I.PINK_DYE, 2, [[I.RED_DYE], [I.BONE_MEAL]]);
shapeless(I.GREY_DYE, 2, [[I.BLACK_DYE], [I.BONE_MEAL]]);
shapeless(I.BLUE_DYE, 2, [[B.CORNFLOWER]]);
shapeless(I.CYAN_DYE, 2, [[I.BLUE_DYE], [I.GREEN_DYE]]);
shapeless(I.CYAN_DYE, 1, [[B.GLOWCAP]]);
shapeless(I.PURPLE_DYE, 2, [[I.RED_DYE], [I.BLUE_DYE]]);
// wool of one colour dyed another, and carpets of each
for (const c of COLOURS) {
  shapeless(c.wool, 1, [ALL_WOOL.filter((w) => w !== c.wool), [c.dye]]);
  shaped(c.carpet, 3, ['WW'], { W: [c.wool] });
  shaped(c.glass, 8, ['GGG', 'GDG', 'GGG'], { G: [B.GLASS], D: [c.dye] });
}
shaped(I.MINECART, 1, ['I.I', 'III'], { I: [I.IRON_INGOT] });
shaped(B.ETCHING_TABLE, 1, ['.K.', 'DOD', 'OOO'], { K: [I.BOOK], D: [I.DIAMOND], O: [B.OBSIDIAN] });
shaped(B.RAIL, 16, ['I.I', 'ISI', 'I.I'], { I: [I.IRON_INGOT], S: [I.STICK] });
shaped(B.BOOST_RAIL, 6, ['G.G', 'GSG', 'GRG'], { G: [I.GOLD_INGOT], S: [I.STICK], R: [I.REDSTONE_DUST] });
shaped(I.BOAT, 1, ['XSX', 'XXX'], { X: ANY_PLANKS, S: [I.STICK] });   // (the stick: an oar)
shaped(I.MAP, 1, ['PPP', 'PCP', 'PPP'], { P: [I.PAPER], C: [I.COMPASS] });
shaped(I.COMPASS, 1, ['.I.', 'IRI', '.I.'], { I: [I.IRON_INGOT], R: [I.REDSTONE_DUST] });
shaped(I.CLOCK, 1, ['.G.', 'GRG', '.G.'], { G: [I.GOLD_INGOT], R: [I.REDSTONE_DUST] });
shaped(B.TNT, 1, ['GSG', 'SGS', 'GSG'], { G: [I.GUNPOWDER], S: [B.SAND] });

// building blocks
shaped(B.STONE_BRICKS, 4, ['XX', 'XX'], { X: [B.STONE] });
shaped(B.SCORCHED_BRICKS, 4, ['XX', 'XX'], { X: [B.SCORCHED_STONE] });
shaped(B.SANDSTONE, 1, ['XX', 'XX'], { X: [B.SAND] });
shaped(B.CHISELED_SANDSTONE, 1, ['X', 'X'], { X: [B.SANDSTONE] });
shapeless(B.MOSSY_STONE_BRICKS, 2, [[B.STONE_BRICKS], [B.MOSSY_COBBLE]]);
shaped(I.SHEARS, 1, ['.X', 'X.'], { X: [I.IRON_INGOT] });
shaped(I.BUCKET, 1, ['X.X', '.X.'], { X: [I.IRON_INGOT] });
shaped(B.ARMOUR_STAND, 1, ['SSS', '.S.', 'SCS'], { S: [I.STICK], C: [B.COBBLE_SLAB] });
shaped(B.PAINTING, 1, ['SSS', 'SWS', 'SSS'], { S: [I.STICK], W: ALL_WOOL });
shaped(B.ITEM_FRAME, 1, ['SSS', 'SLS', 'SSS'], { S: [I.STICK], L: [I.LEATHER] });
shaped(B.LADDER, 3, ['S.S', 'SSS', 'S.S'], { S: [I.STICK] });
shaped(B.OAK_DOOR, 3, ['XX', 'XX', 'XX'], { X: [B.OAK_PLANKS, B.CHARRED_PLANKS] });
shaped(B.BIRCH_DOOR, 3, ['XX', 'XX', 'XX'], { X: [B.BIRCH_PLANKS] });
shaped(B.SPRUCE_DOOR, 3, ['XX', 'XX', 'XX'], { X: [B.SPRUCE_PLANKS] });
shaped(B.BIRCH_FENCE, 3, ['XSX', 'XSX'], { X: [B.BIRCH_PLANKS], S: [I.STICK] });
shaped(B.SPRUCE_FENCE, 3, ['XSX', 'XSX'], { X: [B.SPRUCE_PLANKS], S: [I.STICK] });
shaped(B.OAK_FENCE, 3, ['XSX', 'XSX'], { X: [B.OAK_PLANKS, B.CHARRED_PLANKS], S: [I.STICK] });
shaped(B.BIRCH_SLAB, 6, ['XXX'], { X: [B.BIRCH_PLANKS] });
shaped(B.SPRUCE_SLAB, 6, ['XXX'], { X: [B.SPRUCE_PLANKS] });
shaped(B.OAK_SLAB, 6, ['XXX'], { X: [B.OAK_PLANKS, B.CHARRED_PLANKS] });
shaped(B.OAK_TRAPDOOR, 2, ['XXX', 'XXX'], { X: ANY_PLANKS });
shaped(B.COBBLE_WALL, 6, ['CCC', 'CCC'], { C: [B.COBBLESTONE] });
shaped(B.COBBLE_SLAB, 6, ['XXX'], { X: [B.COBBLESTONE] });
shaped(B.STONE_BRICK_SLAB, 6, ['XXX'], { X: [B.STONE_BRICKS] });
shaped(B.SNOW_BLOCK, 1, ['XX', 'XX'], { X: [I.SNOWBALL] });
shaped(B.OAK_SIGN, 3, ['XXX', 'XXX', '.S.'], { X: ANY_PLANKS, S: [I.STICK] });
shaped(B.BIRCH_STAIRS, 4, ['X..', 'XX.', 'XXX'], { X: [B.BIRCH_PLANKS] });
shaped(B.SPRUCE_STAIRS, 4, ['X..', 'XX.', 'XXX'], { X: [B.SPRUCE_PLANKS] });
shaped(B.OAK_STAIRS, 4, ['X..', 'XX.', 'XXX'], { X: [B.OAK_PLANKS, B.CHARRED_PLANKS] });
shaped(B.COBBLE_STAIRS, 4, ['X..', 'XX.', 'XXX'], { X: [B.COBBLESTONE] });
shaped(B.STONE_BRICK_STAIRS, 4, ['X..', 'XX.', 'XXX'], { X: [B.STONE_BRICKS] });
for (const [full, slab, stairs] of [[B.SCORCHED_BRICKS, B.SCORCHED_BRICK_SLAB, B.SCORCHED_BRICK_STAIRS], [B.SLAG_BRICKS, B.SLAG_BRICK_SLAB, B.SLAG_BRICK_STAIRS],
  [B.BRICKS, B.BRICK_SLAB, B.BRICK_STAIRS], [B.SANDSTONE, B.SANDSTONE_SLAB, B.SANDSTONE_STAIRS]]) {
  shaped(slab, 6, ['XXX'], { X: [full] });
  shaped(stairs, 4, ['X..', 'XX.', 'XXX'], { X: [full] });
}
shaped(B.GLASS_PANE, 16, ['XXX', 'XXX'], { X: [B.GLASS] });
shaped(B.OAK_FENCE_GATE, 1, ['SXS', 'SXS'], { X: ANY_PLANKS, S: [I.STICK] });
shaped(I.FISHING_ROD, 1, ['..S', '.SX', 'S.X'], { S: [I.STICK], X: [I.STRING] });
shapeless(I.FLINT_AND_STEEL, 1, [[I.IRON_INGOT], [I.FLINT]]);
shapeless(I.SUGAR, 1, [[B.SUGAR_CANE]]);
shapeless(I.PUMPKIN_PIE, 1, [[B.PUMPKIN], [I.SUGAR], EGG]);
shaped(B.CAKE, 1, ['MMM', 'SES', 'WWW'], { M: MILK, S: [I.SUGAR], E: EGG, W: [I.WHEAT] });   // (the buckets come back)
shapeless(I.APPLE_PIE, 1, [[I.APPLE], [I.WHEAT], [I.SUGAR], EGG]);
shaped(I.COOKIE, 3, ['WSW'], { W: [I.WHEAT], S: [I.SUGAR] });
shapeless(I.TOFFEE_APPLE, 1, [[I.APPLE], [I.SUGAR], [I.STICK]]);
shapeless(I.OMELETTE, 1, [[I.FRIED_EGG], [I.FRIED_EGG], [I.ROASTED_MUSHROOM, I.CHEESE, I.SCORCH_PEPPER]]);
shapeless(I.FISH_AND_CHIPS, 1, [[I.FISH_COOKED], [I.BAKED_POTATO]]);
shapeless(I.RICE_BALL, 2, [[I.RICE], [I.RICE], [I.DRIED_KELP]]);
// the dairy and the henhouse
shaped(B.NEST, 1, ['W.W', 'WWW'], { W: [I.WHEAT] });
shaped(B.CHURN, 1, ['.S.', 'P.P', 'PPP'], { S: [I.STICK], P: ANY_PLANKS });
shaped(B.CHEESE_PRESS, 1, ['PPP', 'SIS', 'PPP'], { P: ANY_PLANKS, S: [I.STICK], I: [I.IRON_INGOT] });
shapeless(I.CHEESE_SANDWICH, 1, [[I.BREAD], [I.CHEESE]]);
shapeless(I.BUTTERED_POTATO, 1, [[I.BAKED_POTATO], [I.BUTTER]]);
shapeless(I.PANCAKES, 2, [EGG, [I.WHEAT], MILK, [I.BUTTER]]);   // (the bucket comes back)
shaped(I.WHISTLE, 1, ['I.', '.S'], { I: [I.IRON_INGOT], S: [I.STICK] });
// bees, beetroot and pumpkins
shaped(B.BEEHIVE, 1, ['PPP', 'WWW', 'PPP'], { P: ANY_PLANKS, W: [I.WHEAT] });
shapeless(I.PUMPKIN_SEEDS, 4, [[B.PUMPKIN]]);
shapeless(I.RED_DYE, 1, [[I.BEETROOT]]);
shapeless(I.HONEY_BREAD, 2, [[I.BREAD], [I.HONEY_BOWL]]);   // (the bowl comes back)
shapeless(I.BERRY_PIE, 1, [[I.BERRIES], [I.BERRIES], [I.WHEAT], [I.SUGAR], EGG]);
shapeless(I.SUSHI, 3, [[I.FISH_RAW], [I.DRIED_KELP], [I.RICE]]);
shaped(B.CANDLE, 2, ['S', 'H'], { S: [I.STRING], H: [I.HONEYCOMB] });
shapeless(I.MELON_SEEDS, 1, [[I.MELON_SLICE]]);
shaped(B.SHEARER, 1, ['I.I', 'IRI', 'III'], { I: [I.IRON_INGOT], R: [B.CHEST] });   // (fit it with shears: use a pair on it)
shaped(B.MILKER, 1, ['I.I', 'IBI', 'PRP'], { I: [I.IRON_INGOT], B: [I.BUCKET], P: ANY_PLANKS, R: [B.CHEST] });
shaped(I.WATERING_CAN, 1, ['I..', 'IBI', '.I.'], { I: [I.IRON_INGOT], B: [I.BUCKET] });
shaped(B.MELON, 1, ['MMM', 'MMM', 'MMM'], { M: [I.MELON_SLICE] });
// the market and the ledger
shaped(B.MARKET_STALL, 1, ['WWW', 'S.S', 'PPP'], { W: Object.assign([...ALL_WOOL], { label: 'Any Wool' }), S: [I.STICK], P: ANY_PLANKS });
shapeless(I.LEDGER, 1, [[I.BOOK], [I.FEATHER]]);
// horse armour: a padded blanket under each
for (const [mat, armour] of [[I.LEATHER, I.LEATHER_HORSE_ARMOR], [I.IRON_INGOT, I.IRON_HORSE_ARMOR], [I.GOLD_INGOT, I.GOLD_HORSE_ARMOR], [I.DIAMOND, I.DIAMOND_HORSE_ARMOR], [I.DRAGON_SCALE, I.DRAGON_HORSE_ARMOR]]) {
  shaped(armour, 1, ['X.X', 'XWX', 'XXX'], { X: [mat], W: Object.assign([...ALL_WOOL], { label: 'Any Wool' }) });
}
shapeless(I.SUSHI, 2, [[I.FISH_RAW], [I.DRIED_KELP]]);
shapeless(I.COCONUT_MILK, 1, [[I.COCONUT], [I.BOWL]]);
shaped(B.COOKING_POT, 1, ['B.B', 'B.B', 'BBB'], { B: [I.BRICK_ITEM] });
// the key to the Scorchlands: an ember from each kind of dungeon guardian
shapeless(I.EMBER_CORE, 1, [[I.BRUTE_EMBER], [I.ARCHER_EMBER], [I.BROOD_EMBER], [I.DIAMOND], [I.REDSTONE_DUST]]);
shapeless(I.NAME_TAG, 1, [[I.PAPER], [I.STRING]]);
shaped(I.EMBER_BLADE, 1, ['F', 'D', 'S'], { F: [I.DRAGON_FANG], D: [I.DRAGON_SCALE], S: [I.STICK] });
shaped(I.GOLDEN_APPLE, 1, ['GGG', 'GAG', 'GGG'], { G: [I.GOLD_INGOT], A: [I.APPLE] });
shaped(B.BRICKS, 1, ['XX', 'XX'], { X: [I.BRICK_ITEM] });
shaped(B.GLOWSTONE, 1, ['XX', 'XX'], { X: [I.REDSTONE_DUST] });
shaped(B.GLOWSTONE, 1, ['XX', 'XX'], { X: [I.EMBER_SHARD] });
// signals (world/signals.js)
shaped(B.LEVER, 1, ['S', 'C'], { S: [I.STICK], C: [B.COBBLESTONE] });
shapeless(B.BUTTON, 1, [[B.STONE]]);
shaped(B.PRESSURE_PLATE, 1, ['PP'], { P: ANY_PLANKS });
shapeless(B.SIGNAL_WIRE, 8, [[I.REDSTONE_DUST]]);
shaped(B.SIGNAL_RELAY, 1, ['WRW', 'SSS'], { W: [B.SIGNAL_WIRE], R: [I.REDSTONE_DUST], S: [B.STONE] });
shaped(B.SIGNAL_GAUGE, 1, ['WQW', 'SSS'], { W: [B.SIGNAL_WIRE], Q: [B.GLASS], S: [B.STONE] });
shaped(B.SIGNAL_INVERTER, 1, ['WTW', 'SSS'], { W: [B.SIGNAL_WIRE], T: [B.TORCH], S: [B.STONE] });
shapeless(B.GRIP_PUSHER, 1, [[B.PUSHER], [I.HONEYCOMB]]);
shaped(B.PUSHER, 1, ['.P.', 'CIC', 'CRC'], { P: ANY_PLANKS, I: [I.IRON_INGOT], C: [B.COBBLESTONE], R: [I.REDSTONE_DUST] });
shaped(B.SUN_SENSOR, 1, ['GGG', 'PRP'], { G: [B.GLASS], P: ANY_PLANKS, R: [I.REDSTONE_DUST] });
shaped(B.SIGNAL_LAMP, 1, ['.R.', 'RTR', '.R.'], { R: [I.REDSTONE_DUST], T: [B.TORCH] });
shaped(I.GLASS_JAR, 2, ['G.G', '.G.'], { G: [B.GLASS] });
shaped(B.DARK_GLASS, 4, ['.G.', 'GDG', '.G.'], { G: [B.GLASS], D: [I.DUSK_SHARD] });
shapeless(I.ORANGE_DYE, 2, [[B.EMBERBLOOM]]);
shaped(B.SLAG_BRICKS, 4, ['XX', 'XX'], { X: [B.SLAG] });
shaped(B.EMBER_LANTERN, 2, ['.I.', 'GEG', '.C.'], { I: [I.IRON_INGOT], G: [B.GLASS_PANE], E: [I.EMBER_SHARD], C: [B.CHARRED_PLANKS] });
shapeless(B.MOSSY_COBBLE, 1, [[B.COBBLESTONE], [I.WHEAT_SEEDS]]);
shaped(B.CLAY, 1, ['XX', 'XX'], { X: [I.CLAY_BALL] });

// ---- matching ----

function idMatches(cellId, group) {
  return group.includes(cellId);
}

// grid: array of item ids (0 = empty) with given width/height (2x2 or 3x3).
// Returns {id, count} or null.
export function matchRecipe(grid, w, h) {
  // bounding box of non-empty cells
  let minX = w, minY = h, maxX = -1, maxY = -1;
  const items = [];
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const id = grid[y * w + x];
      if (id) {
        minX = Math.min(minX, x); maxX = Math.max(maxX, x);
        minY = Math.min(minY, y); maxY = Math.max(maxY, y);
        items.push(id);
      }
    }
  }
  if (maxX < 0) return null;
  const bw = maxX - minX + 1, bh = maxY - minY + 1;

  outer:
  for (const r of RECIPES) {
    if (r.type === 'shapeless') {
      if (items.length !== r.ingredients.length) continue;
      const pool = [...r.ingredients];
      for (const id of items) {
        const idx = pool.findIndex((group) => idMatches(id, group));
        if (idx === -1) continue outer;
        pool.splice(idx, 1);
      }
      return { id: r.result, count: r.count };
    }

    const rows = r.pattern;
    const pw = rows[0].length, ph = rows.length;
    if (pw !== bw || ph !== bh) continue;
    for (const mirror of [false, true]) {
      let ok = true;
      for (let y = 0; y < ph && ok; y++) {
        for (let x = 0; x < pw && ok; x++) {
          const ch = rows[y][mirror ? pw - 1 - x : x];
          const cell = grid[(minY + y) * w + (minX + x)];
          if (ch === '.') {
            if (cell) ok = false;
          } else {
            const group = r.keys[ch];
            if (!cell || !group || !idMatches(cell, group)) ok = false;
          }
        }
      }
      if (ok) return { id: r.result, count: r.count };
    }
  }
  return null;
}

// ---- recipe book helpers ----

// Grid footprint of a recipe: {w, h}. Shapeless recipes are laid out in a row-major block.
export function recipeSize(r) {
  if (r.type === 'shaped') return { w: Math.max(...r.pattern.map((row) => row.length)), h: r.pattern.length };
  const n = r.ingredients.length;
  return n <= 2 ? { w: n, h: 1 } : n <= 4 ? { w: 2, h: 2 } : { w: 3, h: Math.ceil(n / 3) };
}

// Cells as [{x, y, group}] in the recipe's own coordinates.
export function recipeCells(r) {
  const cells = [];
  if (r.type === 'shaped') {
    r.pattern.forEach((row, y) => [...row].forEach((ch, x) => {
      if (ch !== '.') cells.push({ x, y, group: r.keys[ch] });
    }));
  } else {
    const { w } = recipeSize(r);
    r.ingredients.forEach((group, i) => cells.push({ x: i % w, y: Math.floor(i / w), group }));
  }
  return cells;
}

// What a recipe needs, merged per ingredient group: [{group, count}]
// (grouped by contents: a book's three separate [paper] cells need 3 paper)
export function recipeNeeds(r) {
  const needs = new Map();
  for (const { group } of recipeCells(r)) {
    const key = group.join(',');
    const n = needs.get(key) ?? { group, count: 0, groups: new Set() };
    n.count++;
    n.groups.add(group);
    needs.set(key, n);
  }
  return [...needs.values()].map(({ group, count, groups }) => ({ group, count, groups: [...groups] }));
}

// For each ingredient group, the item id to use given the player's counts
// (the variant they have most of), and how many crafts the whole group affords.
// Returns {ok, pick: Map<group, id>, times: crafts affordable}.
export function recipeAvailability(r, countOf) {
  const pick = new Map();
  let times = Infinity;
  for (const { group, count, groups } of recipeNeeds(r)) {
    // variants in a group mix freely (2 oak + 2 birch planks make a table),
    // but each grid cell holds one variant: n crafts need `count` cells that
    // each hold n of a single variant (5 oak + 3 birch is one table, not two)
    let best = group[0], bestN = -1, total = 0;
    const counts = group.map((id) => {
      const n = countOf(id);
      total += n;
      if (n > bestN) { best = id; bestN = n; }
      return n;
    });
    for (const g of groups) pick.set(g, best);
    let n = Math.floor(total / count);
    while (n > 0 && counts.reduce((cells, c) => cells + Math.floor(c / n), 0) < count) n--;
    times = Math.min(times, n);
  }
  return { ok: times > 0, pick, times };
}

// ---- smelting ----

// worn-out iron and gold gear melts down to an ingot (whatever its wear)
const MELT_DOWN_PAIRS = [
  [I.IRON_INGOT, [I.IRON_PICKAXE, I.IRON_AXE, I.IRON_SHOVEL, I.IRON_SWORD, I.IRON_HOE, I.IRON_SPEAR,
    I.IRON_HELMET, I.IRON_CHESTPLATE, I.IRON_LEGGINGS, I.IRON_BOOTS, I.IRON_HORSE_ARMOR]],
  [I.GOLD_INGOT, [I.GOLD_PICKAXE, I.GOLD_AXE, I.GOLD_SHOVEL, I.GOLD_SWORD, I.GOLD_HOE, I.GOLD_SPEAR,
    I.GOLD_HELMET, I.GOLD_CHESTPLATE, I.GOLD_LEGGINGS, I.GOLD_BOOTS, I.GOLD_HORSE_ARMOR]],
].flatMap(([ingot, gear]) => gear.map((id) => [id, { id: ingot, count: 1 }]));
export const MELT_DOWN = new Set(MELT_DOWN_PAIRS.map(([id]) => id));

export const SMELTING = new Map([
  [B.IRON_ORE, { id: I.IRON_INGOT, count: 1 }],
  [B.GOLD_ORE, { id: I.GOLD_INGOT, count: 1 }],
  [B.SCORCHED_GOLD_ORE, { id: I.GOLD_INGOT, count: 1 }],
  [B.SAND, { id: B.GLASS, count: 1 }],
  [B.KELP, { id: I.DRIED_KELP, count: 1 }],
  [B.COBBLESTONE, { id: B.STONE, count: 1 }],
  [I.CLAY_BALL, { id: I.BRICK_ITEM, count: 1 }],
  [I.PORKCHOP_RAW, { id: I.PORKCHOP_COOKED, count: 1 }],
  [I.MUTTON_RAW, { id: I.MUTTON_COOKED, count: 1 }],
  [I.CINDER_PORK_RAW, { id: I.CINDER_PORK_ROAST, count: 1 }],
  [I.VENISON_RAW, { id: I.VENISON_COOKED, count: 1 }],
  [I.HARE_RAW, { id: I.HARE_COOKED, count: 1 }],
  [I.BEEF_RAW, { id: I.BEEF_COOKED, count: 1 }],
  [I.CHICKEN_RAW, { id: I.CHICKEN_COOKED, count: 1 }],
  [I.FISH_RAW, { id: I.FISH_COOKED, count: 1 }],
  [I.POTATO, { id: I.BAKED_POTATO, count: 1 }],
  [I.DUCK_RAW, { id: I.DUCK_COOKED, count: 1 }],
  [I.EGG, { id: I.FRIED_EGG, count: 1 }],
  [I.DUCK_EGG, { id: I.FRIED_EGG, count: 1 }],
  [I.CRAB_RAW, { id: I.CRAB_COOKED, count: 1 }],
  [B.OAK_LOG, { id: I.CHARCOAL, count: 1 }],
  [B.BIRCH_LOG, { id: I.CHARCOAL, count: 1 }],
  [B.SPRUCE_LOG, { id: I.CHARCOAL, count: 1 }],
  [B.PALM_LOG, { id: I.CHARCOAL, count: 1 }],
  [B.CHARRED_LOG, { id: I.CHARCOAL, count: 1 }],
  [B.CACTUS, { id: I.GREEN_DYE, count: 1 }],
  [B.MUSHROOM_BROWN, { id: I.ROASTED_MUSHROOM, count: 1 }],
  [B.MUSHROOM_RED, { id: I.ROASTED_MUSHROOM, count: 1 }],
  [I.APPLE, { id: I.BAKED_APPLE, count: 1 }],
  [I.BEETROOT, { id: I.ROASTED_BEETROOT, count: 1 }],
  [I.PUMPKIN_SEEDS, { id: I.ROASTED_SEEDS, count: 1 }],
  [I.MELON_SEEDS, { id: I.ROASTED_SEEDS, count: 1 }],
  ...MELT_DOWN_PAIRS,
]);

export const SMELT_TIME = 10; // seconds per item
