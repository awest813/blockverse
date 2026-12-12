// Block registry. IDs are part of the save format — never renumber, only append.

import { I } from '../items/itemIds.js';

export const B = {
  AIR: 0,
  STONE: 1,
  GRASS: 2,
  DIRT: 3,
  COBBLESTONE: 4,
  BEDROCK: 5,
  SAND: 6,
  SANDSTONE: 7,
  GRAVEL: 8,
  CLAY: 9,
  WATER: 10,
  ICE: 11,
  SNOW_BLOCK: 12,
  SNOWY_GRASS: 13,
  OAK_LOG: 14,
  OAK_LEAVES: 15,
  OAK_PLANKS: 16,
  BIRCH_LOG: 17,
  BIRCH_LEAVES: 18,
  BIRCH_PLANKS: 19,
  SPRUCE_LOG: 20,
  SPRUCE_LEAVES: 21,
  SPRUCE_PLANKS: 22,
  CACTUS: 23,
  TALL_GRASS: 24,
  DANDELION: 25,
  POPPY: 26,
  SUGAR_CANE: 27,
  DEAD_BUSH: 28,
  COAL_ORE: 29,
  IRON_ORE: 30,
  GOLD_ORE: 31,
  DIAMOND_ORE: 32,
  REDSTONE_ORE: 33,
  GLASS: 34,
  GLOWSTONE: 35,
  TORCH: 36,
  CRAFTING_TABLE: 37,
  FURNACE: 38,
  FURNACE_LIT: 39,
  BRICKS: 40,
  STONE_BRICKS: 41,
  MOSSY_COBBLE: 42,
  OBSIDIAN: 43,
  WOOL: 44,
  PUMPKIN: 45,
  MUSHROOM_BROWN: 46,
  MUSHROOM_RED: 47,
  OAK_SAPLING: 48,
  BIRCH_SAPLING: 49,
  SPRUCE_SAPLING: 50,
  CHEST: 51,
  BED: 52,
  FARMLAND: 53,
  WHEAT_0: 54,
  WHEAT_1: 55,
  WHEAT_2: 56,
  WHEAT_3: 57,
  TNT: 58,
  IRON_BLOCK: 59,
  GOLD_BLOCK: 60,
  DIAMOND_BLOCK: 61,
  COAL_BLOCK: 62,
  BOOKSHELF: 63,
  JACK_O_LANTERN: 64,
  CAMPFIRE: 65,
  CAMPFIRE_OFF: 66,
  SPAWNER: 67,
  CHISELED_SANDSTONE: 68,
  MOSSY_STONE_BRICKS: 69,
  LADDER: 70,
  OAK_DOOR: 71,          // lower half (the item)
  OAK_DOOR_TOP: 72,      // upper half
  OAK_FENCE: 73,
  OAK_SLAB: 74,
  COBBLE_SLAB: 75,
  STONE_BRICK_SLAB: 76,
  LAVA: 77,
  KELP: 78,
  SEAGRASS: 79,
  LILY_PAD: 80,
  SNOW_LAYER: 81,
  OAK_STAIRS: 82,
  COBBLE_STAIRS: 83,
  STONE_BRICK_STAIRS: 84,
  GLASS_PANE: 85,
  OAK_FENCE_GATE: 86,
  FIRE: 87,
  OAK_SIGN: 88,
  BONE_BLOCK: 89,
  LANTERN: 90,
  CARROTS_0: 91,
  CARROTS_1: 92,
  CARROTS_2: 93,
  CARROTS_3: 94,
  POTATOES_0: 95,
  POTATOES_1: 96,
  POTATOES_2: 97,
  POTATOES_3: 98,
  HAY_BALE: 99,
  COMPOSTER: 100,
  SPRINKLER: 101,
  HARVESTER: 102,
  COLLECTOR: 103,
  TROUGH: 104,
  PALM_LOG: 105,
  PALM_LEAVES: 106,
  PALM_SAPLING: 107,
  COCONUT: 108,          // hanging under a palm's fronds (drops the coconut item)
  COOKING_POT: 109,
  CAKE: 110,             // meta: slices eaten (0-6)
  // the Scorchlands
  SCORCHED_STONE: 111,
  ASH: 112,
  ASHEN_GRASS: 113,
  CHARRED_LOG: 114,
  CHARRED_PLANKS: 115,
  CHARRED_LEAVES: 116,
  SMOULDERING_STUMP: 117,
  CHARRED_STONE: 118,    // the portal frame block
  EMBER_PORTAL: 119,     // inside a lit frame; meta: 0 spans x, 1 spans z
  SCORCHED_BRICKS: 120,  // the ruined castles' walls
  RED_WOOL: 121,
  YELLOW_WOOL: 122,
  ORANGE_WOOL: 123,
  PINK_WOOL: 124,
  GREEN_WOOL: 125,
  BROWN_WOOL: 126,
  BLACK_WOOL: 127,
  GREY_WOOL: 128,
  WHITE_CARPET: 129,      // carpets: a sixteenth of a block, any colour
  RED_CARPET: 130,
  YELLOW_CARPET: 131,
  ORANGE_CARPET: 132,
  PINK_CARPET: 133,
  GREEN_CARPET: 134,
  BROWN_CARPET: 135,
  BLACK_CARPET: 136,
  GREY_CARPET: 137,
  NEST: 138,             // hens and ducks lay in it; meta: eggs showing (0-3)
  CHURN: 139,            // milk in, butter out; meta: the dasher down
  CHEESE_PRESS: 140,     // milk in, cheese out (in time); meta: a cheese in it
  BEETROOTS_0: 141, BEETROOTS_1: 142, BEETROOTS_2: 143, BEETROOTS_3: 144,
  PUMPKIN_STEM_0: 145, PUMPKIN_STEM_1: 146, PUMPKIN_STEM_2: 147, PUMPKIN_STEM_3: 148,   // a grown stem sets pumpkins beside it
  PEPPERS_0: 149, PEPPERS_1: 150, PEPPERS_2: 151, PEPPERS_3: 152,   // Scorch peppers: the Scorchlands only
  BEEHIVE: 153,          // bees move in by flowers; honey for a bowl
  MARKET_STALL: 154,     // sell what the ranch makes, buy what it needs
  CORNFLOWER: 155,       // (generator 11) blue flowers on the plains: blue dye
  BERRY_BUSH_0: 156, BERRY_BUSH_1: 157, BERRY_BUSH_2: 158, BERRY_BUSH_3: 159,   // a ripe one gives berries and grows them again
  RICE_0: 160, RICE_1: 161, RICE_2: 162, RICE_3: 163,   // grows on farmland right by water
  BLUE_WOOL: 164, CYAN_WOOL: 165, PURPLE_WOOL: 166,
  BLUE_CARPET: 167, CYAN_CARPET: 168, PURPLE_CARPET: 169,
  CANDLE: 170,           // beeswax: a small, warm light
  MELON: 171,
  MELON_STEM_0: 172, MELON_STEM_1: 173, MELON_STEM_2: 174, MELON_STEM_3: 175,   // a grown stem sets melons beside it
  SHEARER: 176,          // shears full fleeces nearby into a chest beside it. {kind: 'shearer', dur}
  MILKER: 177,           // fills empty buckets from a chest beside it with milk from cows and goats nearby. {kind: 'milker'}
  DIRT_PATH: 178,        // trodden earth: village roads (a shovel makes it from grass)
  STALACTITE: 179,       // (generator 13) a spike of stone hanging from a cave's ceiling
  STALAGMITE: 180,       // ... and one rising from its floor
  GLOWCAP: 181,          // (generator 13) a pale mushroom that glows, deep in caves
  EMBER_CRYSTAL: 182,    // (Scorchlands 3) glowing crystals on the floors of its caves: ember shards
  SCORCHED_GOLD_ORE: 183, // (Scorchlands 3) gold in scorched stone
  SMOULDERING_ASH: 184,  // (Scorchlands 3) ash with embers still alive underneath: patches on the wastes
  SLAG: 185,             // (Scorchlands 3) glassy black rock on vent rims; slag brutes are made of it
  SLAG_BRICKS: 186,      // slag, cut and laid
  EMBER_LANTERN: 187,    // a lantern burning an ember shard: needs no oil
  EMBERBLOOM: 188,       // (Scorchlands 4) a glowing flower of the burnt forest: orange dye, boars love it
  MOTH_JAR: 189,         // an ember moth caught in a glass jar: a little light
  SCORCHED_BRICK_SLAB: 190,   // slabs and stairs of the other building blocks
  SCORCHED_BRICK_STAIRS: 191,
  SLAG_BRICK_SLAB: 192,
  SLAG_BRICK_STAIRS: 193,
  BRICK_SLAB: 194,
  BRICK_STAIRS: 195,
  SANDSTONE_SLAB: 196,
  SANDSTONE_STAIRS: 197,
  LEVER: 198,            // signals (world/signals.js): meta bits 0-1 facing, 2 on a wall, 3 on
  BUTTON: 199,           // (on for a second)
  PRESSURE_PLATE: 200,   // (on while something stands on it)
  SIGNAL_WIRE: 201,      // carries a signal up to 15 blocks
  SIGNAL_WIRE_ON: 202,
  SIGNAL_LAMP: 203,      // lights while powered
  SIGNAL_LAMP_ON: 204,
  FIREFLY_JAR: 205,      // a firefly caught in a glass jar: a soft green-gold light
  DARK_GLASS: 206,
  SIGNAL_RELAY: 207,     // passes a signal on, one way, after a delay (meta: 0-1 facing, 2-3 delay, bit 4 on)
  SIGNAL_INVERTER: 208,
  PUSHER: 209,           // shoves the blocks in front of it along one, when it gets a signal (meta: 0-2 facing, 3 out)
  PUSHER_HEAD: 210,      // its plate, out in front while it's pushed out (meta: 0-2 facing, 3 a gripping one's)
  GRIP_PUSHER: 211,      // a pusher whose plate holds what it pushed, and pulls it back in
  SIGNAL_GAUGE: 213,     // reads how full the container behind it is (meta: 0-1 facing, 4-7 the strength it gives)
  SUN_SENSOR: 212,       // gives a signal in daylight (meta: bit 0 the other way round, in the dark; bit 3 on)
  // stained glass, one of each colour (items/dyes.js): see-through, tinted
  WHITE_GLASS: 214, RED_GLASS: 215, YELLOW_GLASS: 216, ORANGE_GLASS: 217, PINK_GLASS: 218, GREEN_GLASS: 219,
  BROWN_GLASS: 220, BLACK_GLASS: 221, GREY_GLASS: 222, BLUE_GLASS: 223, CYAN_GLASS: 224, PURPLE_GLASS: 225,
  OAK_TRAPDOOR: 226,     // meta: 0-1 the edge it hangs from, 2 open, 3 in the top half
  COBBLE_WALL: 227,
  BIRCH_STAIRS: 228, BIRCH_SLAB: 229, SPRUCE_STAIRS: 230, SPRUCE_SLAB: 231,
  BIRCH_FENCE: 232, SPRUCE_FENCE: 233,
  BIRCH_DOOR: 234, BIRCH_DOOR_TOP: 235, SPRUCE_DOOR: 236, SPRUCE_DOOR_TOP: 237,
  ITEM_FRAME: 238,       // meta bits 0-1 the wall's edge, 2-4 the item's turn (eighths)
  ARMOUR_STAND: 240,     // meta bits 0-1 the way it faces; its armour and held item in a block entity
  RAIL: 241,             // meta bits 0-3 its shape (world/rails.js)
  BOOST_RAIL: 242,       // ... and bit 4: powered
  ETCHING_TABLE: 243,    // spend experience on runes (items/runes.js, ui/etchPanel.js)
  PAINTING: 239,         // meta bits 0-1 the wall's edge; one per covered cell (world/paintings.js)
};

// Tool classes
export const TOOL_NONE = null;
export const TOOL_PICKAXE = 'pickaxe';
export const TOOL_AXE = 'axe';
export const TOOL_SHOVEL = 'shovel';
export const TOOL_HOE = 'hoe';         // leaves and hay: a hoe cuts through them

// Render kinds
export const R_NONE = 0;   // air
export const R_SOLID = 1;  // full opaque cube
export const R_CUTOUT = 2; // full cube, alpha-tested texture (glass, leaves)
export const R_BLEND = 3;  // alpha-blended (water, ice)
export const R_CROSS = 4;  // two crossed quads (plants)
export const R_TORCH = 5;  // small torch model
export const R_SHAPE = 6;  // boxes from blocks/shapes.js (slabs, doors, fences, ladders, lily pads)

function def(id, name, display, opts = {}) {
  return {
    id,
    name,
    display,
    solid: opts.solid ?? true,               // has collision box
    render: opts.render ?? R_SOLID,
    opacity: opts.opacity ?? 15,             // light attenuation 0..15
    lightEmit: opts.lightEmit ?? 0,
    hardness: opts.hardness ?? 1,            // base break time in seconds; -1 unbreakable
    tool: opts.tool ?? TOOL_NONE,            // effective tool class
    minTier: opts.minTier ?? 0,              // tier needed to get drops (0 = hand)
    // drop: undefined => drops itself; null => nothing; number => that id;
    // function(rng) => array of {id, count}
    drop: opts.drop,
    textures: opts.textures ?? name,         // tile name or {top,bottom,side,front}
    replaceable: opts.replaceable ?? false,  // placement can overwrite it
    fluid: opts.fluid ?? false,
    climbable: opts.climbable ?? false,      // ladders
    shape: opts.shape ?? null,               // R_SHAPE: see shapes.js (slab, stairs, door, fence, gate, pane, ladder, sign, pad, layer, lantern, sprinkler, trough, pot, cake, coconut)
    waterlogged: opts.waterlogged ?? false,  // sits in a water cell (kelp, seagrass)
    icon: opts.icon ?? null,                 // flat inventory icon tile instead of a cube
    full: opts.full ?? null,                 // slabs: the full block two of them make
    sound: opts.sound ?? 'stone',            // sfx family: stone|dirt|wood|sand|leaf|glass|cloth
    stack: opts.stack,                       // as an item: stack size (default 64)
    noTarget: opts.noTarget ?? false,        // the crosshair looks straight through it (a portal)
    axis: opts.axis ?? false,                // logs: meta 0 upright, 1 along x, 2 along z (set by the face you place it on)
  };
}

export const BLOCKS = [];
function reg(block) { BLOCKS[block.id] = block; }

// leaves occasionally drop a sapling of their species, or a stick
function leafDrops(sapling) {
  return (rng) => {
    const drops = [];
    if (rng() < 0.08) drops.push({ id: sapling, count: 1 });
    if (rng() < 0.08) drops.push({ id: I.STICK, count: 1 });
    return drops;
  };
}

reg(def(B.AIR, 'air', 'Air', { solid: false, render: R_NONE, opacity: 0, hardness: -1, replaceable: true, drop: null }));
reg(def(B.STONE, 'stone', 'Stone', { hardness: 1.5, tool: TOOL_PICKAXE, minTier: 1, drop: B.COBBLESTONE }));
reg(def(B.GRASS, 'grass', 'Grass Block', {
  hardness: 0.6, tool: TOOL_SHOVEL, drop: B.DIRT, sound: 'dirt',
  textures: { top: 'grass_top', bottom: 'dirt', side: 'grass_side' },
}));
reg(def(B.DIRT, 'dirt', 'Dirt', { hardness: 0.5, tool: TOOL_SHOVEL, sound: 'dirt' }));
reg(def(B.COBBLESTONE, 'cobblestone', 'Cobblestone', { hardness: 2, tool: TOOL_PICKAXE, minTier: 1 }));
reg(def(B.BEDROCK, 'bedrock', 'Bedrock', { hardness: -1, drop: null }));
reg(def(B.SAND, 'sand', 'Sand', { hardness: 0.5, tool: TOOL_SHOVEL, sound: 'sand' }));
reg(def(B.SANDSTONE, 'sandstone', 'Sandstone', {
  hardness: 0.8, tool: TOOL_PICKAXE, minTier: 1,
  textures: { top: 'sandstone_top', bottom: 'sandstone_top', side: 'sandstone' },
}));
reg(def(B.GRAVEL, 'gravel', 'Gravel', {
  drop: (rng) => [{ id: rng() < 0.15 ? I.FLINT : B.GRAVEL, count: 1 }], hardness: 0.6, tool: TOOL_SHOVEL, sound: 'sand' }));
reg(def(B.DIRT_PATH, 'dirt_path', 'Dirt Path', {
  hardness: 0.6, tool: TOOL_SHOVEL, drop: B.DIRT, sound: 'dirt',
  textures: { top: 'dirt_path_top', bottom: 'dirt', side: 'dirt_path_side' },
}));
reg(def(B.CLAY, 'clay', 'Clay', {
  hardness: 0.6, tool: TOOL_SHOVEL, sound: 'dirt',
  drop: () => [{ id: I.CLAY_BALL, count: 4 }],
}));
reg(def(B.WATER, 'water', 'Water', {
  // skylight fades a level per block of water, so the seabed of a deep sea
  // is dim rather than pitch black
  solid: false, render: R_BLEND, opacity: 1, hardness: -1, replaceable: true,
  drop: null, fluid: true,
}));
reg(def(B.ICE, 'ice', 'Ice', { render: R_BLEND, opacity: 2, hardness: 0.5, tool: TOOL_PICKAXE, sound: 'glass' }));
reg(def(B.SNOW_BLOCK, 'snow_block', 'Snow Block', { hardness: 0.2, tool: TOOL_SHOVEL, sound: 'cloth', drop: () => [{ id: I.SNOWBALL, count: 4 }] }));
reg(def(B.SNOWY_GRASS, 'snowy_grass', 'Snowy Grass', {
  hardness: 0.6, tool: TOOL_SHOVEL, drop: () => [{ id: B.DIRT, count: 1 }, { id: I.SNOWBALL, count: 1 }], sound: 'dirt',
  textures: { top: 'snow_block', bottom: 'dirt', side: 'snowy_grass_side' },
}));
reg(def(B.OAK_LOG, 'oak_log', 'Oak Log', {
  hardness: 2, tool: TOOL_AXE, sound: 'wood', axis: true,
  textures: { top: 'oak_log_top', bottom: 'oak_log_top', side: 'oak_log' },
}));
reg(def(B.OAK_LEAVES, 'oak_leaves', 'Oak Leaves', {
  render: R_CUTOUT, opacity: 1, hardness: 0.2, tool: TOOL_HOE, sound: 'leaf',
  drop: (rng) => {
    const drops = [];
    if (rng() < 0.05) drops.push({ id: I.APPLE, count: 1 });
    if (rng() < 0.1) drops.push({ id: I.STICK, count: 1 });
    if (rng() < 0.08) drops.push({ id: B.OAK_SAPLING, count: 1 });
    return drops;
  },
}));
reg(def(B.OAK_PLANKS, 'oak_planks', 'Oak Planks', { hardness: 2, tool: TOOL_AXE, sound: 'wood' }));
reg(def(B.BIRCH_LOG, 'birch_log', 'Birch Log', {
  hardness: 2, tool: TOOL_AXE, sound: 'wood', axis: true,
  textures: { top: 'birch_log_top', bottom: 'birch_log_top', side: 'birch_log' },
}));
reg(def(B.BIRCH_LEAVES, 'birch_leaves', 'Birch Leaves', { render: R_CUTOUT, opacity: 1, hardness: 0.2, tool: TOOL_HOE, sound: 'leaf', drop: leafDrops(B.BIRCH_SAPLING) }));
reg(def(B.BIRCH_PLANKS, 'birch_planks', 'Birch Planks', { hardness: 2, tool: TOOL_AXE, sound: 'wood' }));
reg(def(B.SPRUCE_LOG, 'spruce_log', 'Spruce Log', {
  hardness: 2, tool: TOOL_AXE, sound: 'wood', axis: true,
  textures: { top: 'spruce_log_top', bottom: 'spruce_log_top', side: 'spruce_log' },
}));
reg(def(B.SPRUCE_LEAVES, 'spruce_leaves', 'Spruce Leaves', { render: R_CUTOUT, opacity: 1, hardness: 0.2, tool: TOOL_HOE, sound: 'leaf', drop: leafDrops(B.SPRUCE_SAPLING) }));
reg(def(B.SPRUCE_PLANKS, 'spruce_planks', 'Spruce Planks', { hardness: 2, tool: TOOL_AXE, sound: 'wood' }));
// coconut palms on warm beaches: a ringed trunk, drooping fronds, coconuts
reg(def(B.PALM_LOG, 'palm_log', 'Palm Log', {
  hardness: 2, tool: TOOL_AXE, sound: 'wood', axis: true,
  textures: { top: 'palm_log_top', bottom: 'palm_log_top', side: 'palm_log' },
}));
reg(def(B.PALM_LEAVES, 'palm_leaves', 'Palm Fronds', {
  render: R_CUTOUT, opacity: 1, hardness: 0.2, tool: TOOL_HOE, sound: 'leaf',
  drop: (rng) => {
    const drops = [];
    if (rng() < 0.1) drops.push({ id: I.STICK, count: 1 });
    if (rng() < 0.08) drops.push({ id: B.PALM_SAPLING, count: 1 });
    return drops;
  },
}));
reg(def(B.COCONUT, 'coconut_hanging', 'Coconut', {
  solid: false, render: R_SHAPE, shape: 'coconut', opacity: 0, hardness: 0.3, sound: 'wood',
  textures: 'coconut_husk', icon: 'coconut', drop: () => [{ id: I.COCONUT, count: 1 }],
}));
reg(def(B.CACTUS, 'cactus', 'Cactus', {
  hardness: 0.4, sound: 'cloth',
  textures: { top: 'cactus_top', bottom: 'cactus_top', side: 'cactus' },
}));
reg(def(B.TALL_GRASS, 'tall_grass', 'Tall Grass', {
  solid: false, render: R_CROSS, opacity: 0, hardness: 0.05, replaceable: true, sound: 'leaf',
  // seeds, and now and then a wild carrot or potato: how farming starts
  drop: (rng) => { const r = rng(); return r < 0.125 ? [{ id: I.WHEAT_SEEDS, count: 1 }] : r < 0.135 ? [{ id: I.CARROT, count: 1 }] : r < 0.145 ? [{ id: I.POTATO, count: 1 }] : r < 0.17 ? [{ id: I.BEETROOT_SEEDS, count: 1 }] : []; },
}));
reg(def(B.DANDELION, 'dandelion', 'Dandelion', { solid: false, render: R_CROSS, opacity: 0, hardness: 0.05, sound: 'leaf' }));
reg(def(B.POPPY, 'poppy', 'Poppy', { solid: false, render: R_CROSS, opacity: 0, hardness: 0.05, sound: 'leaf' }));
reg(def(B.SUGAR_CANE, 'sugar_cane', 'Sugar Cane', { solid: false, render: R_CROSS, opacity: 0, hardness: 0.1, sound: 'leaf' }));
// 0-2 sticks: the only wood in a desert (shears take the bush whole)
reg(def(B.DEAD_BUSH, 'dead_bush', 'Dead Bush', { solid: false, render: R_CROSS, opacity: 0, hardness: 0.05, sound: 'leaf',
  drop: (rng) => { const n = (rng() * 3) | 0; return n ? [{ id: I.STICK, count: n }] : []; } }));
reg(def(B.COAL_ORE, 'coal_ore', 'Coal Ore', {
  hardness: 3, tool: TOOL_PICKAXE, minTier: 1, drop: () => [{ id: I.COAL, count: 1 }],
}));
reg(def(B.IRON_ORE, 'iron_ore', 'Iron Ore', { hardness: 3, tool: TOOL_PICKAXE, minTier: 2 }));
reg(def(B.GOLD_ORE, 'gold_ore', 'Gold Ore', { hardness: 3, tool: TOOL_PICKAXE, minTier: 3 }));
reg(def(B.DIAMOND_ORE, 'diamond_ore', 'Diamond Ore', {
  hardness: 3, tool: TOOL_PICKAXE, minTier: 3, drop: () => [{ id: I.DIAMOND, count: 1 }],
}));
reg(def(B.REDSTONE_ORE, 'redstone_ore', 'Redstone Ore', {
  hardness: 3, tool: TOOL_PICKAXE, minTier: 3,
  drop: (rng) => [{ id: I.REDSTONE_DUST, count: 1 + ((rng() * 2) | 0) }],
}));
reg(def(B.GLASS, 'glass', 'Glass', { render: R_CUTOUT, opacity: 0, hardness: 0.3, drop: null, sound: 'glass' }));
reg(def(B.GLOWSTONE, 'glowstone', 'Glowstone', { lightEmit: 15, hardness: 0.3, sound: 'glass' }));
reg(def(B.TORCH, 'torch', 'Torch', {
  solid: false, render: R_TORCH, opacity: 0, lightEmit: 14, hardness: 0.05, sound: 'wood',
}));
reg(def(B.CRAFTING_TABLE, 'crafting_table', 'Crafting Table', {
  hardness: 2.5, tool: TOOL_AXE, sound: 'wood',
  textures: { top: 'crafting_table_top', bottom: 'oak_planks', side: 'crafting_table_side', front: 'crafting_table_front' },
}));
reg(def(B.FURNACE, 'furnace', 'Furnace', {
  hardness: 3.5, tool: TOOL_PICKAXE, minTier: 1,
  textures: { top: 'furnace_top', bottom: 'furnace_top', side: 'furnace_side', front: 'furnace_front' },
}));
reg(def(B.FURNACE_LIT, 'furnace_lit', 'Furnace', {
  hardness: 3.5, tool: TOOL_PICKAXE, minTier: 1, lightEmit: 13, drop: B.FURNACE,
  textures: { top: 'furnace_top', bottom: 'furnace_top', side: 'furnace_side', front: 'furnace_front_lit' },
}));
reg(def(B.BRICKS, 'bricks', 'Bricks', { hardness: 2, tool: TOOL_PICKAXE, minTier: 1 }));
reg(def(B.STONE_BRICKS, 'stone_bricks', 'Stone Bricks', { hardness: 1.5, tool: TOOL_PICKAXE, minTier: 1 }));
reg(def(B.MOSSY_COBBLE, 'mossy_cobble', 'Mossy Cobblestone', { hardness: 2, tool: TOOL_PICKAXE, minTier: 1 }));
reg(def(B.OBSIDIAN, 'obsidian', 'Obsidian', { hardness: 30, tool: TOOL_PICKAXE, minTier: 4 }));
reg(def(B.WOOL, 'wool', 'Wool', { hardness: 0.8, sound: 'cloth' }));
// dyed wool, and carpets of every colour (see items/dyes.js)
for (const c of ['red', 'yellow', 'orange', 'pink', 'green', 'brown', 'black', 'grey', 'blue', 'cyan', 'purple']) {
  const Name = c[0].toUpperCase() + c.slice(1);
  reg(def(B[`${c.toUpperCase()}_WOOL`], `${c}_wool`, `${Name} Wool`, { hardness: 0.8, sound: 'cloth' }));
}
for (const c of ['white', 'red', 'yellow', 'orange', 'pink', 'green', 'brown', 'black', 'grey', 'blue', 'cyan', 'purple']) {
  const Name = c[0].toUpperCase() + c.slice(1);
  reg(def(B[`${c.toUpperCase()}_CARPET`], `${c}_carpet`, `${Name} Carpet`, {
    solid: false, render: R_SHAPE, shape: 'carpet', opacity: 0, hardness: 0.1, sound: 'cloth', textures: c === 'white' ? 'wool' : `${c}_wool`,
  }));
}
// stained glass: tinted, half see-through (drawn with water and ice); light
// passes as through clear glass
for (const c of ['white', 'red', 'yellow', 'orange', 'pink', 'green', 'brown', 'black', 'grey', 'blue', 'cyan', 'purple']) {
  const Name = c[0].toUpperCase() + c.slice(1);
  reg(def(B[`${c.toUpperCase()}_GLASS`], `${c}_glass`, `${Name} Stained Glass`, { render: R_BLEND, opacity: 0, hardness: 0.3, drop: null, sound: 'glass' }));
}
reg(def(B.PUMPKIN, 'pumpkin', 'Pumpkin', {
  hardness: 1, tool: TOOL_AXE, sound: 'wood',
  textures: { top: 'pumpkin_top', bottom: 'pumpkin_top', side: 'pumpkin_side', front: 'pumpkin_face' },
}));
reg(def(B.MUSHROOM_BROWN, 'mushroom_brown', 'Brown Mushroom', { solid: false, render: R_CROSS, opacity: 0, hardness: 0.05, sound: 'leaf' }));
reg(def(B.MUSHROOM_RED, 'mushroom_red', 'Red Mushroom', { solid: false, render: R_CROSS, opacity: 0, hardness: 0.05, sound: 'leaf' }));
reg(def(B.GLOWCAP, 'glowcap', 'Glowcap', { solid: false, render: R_CROSS, opacity: 0, lightEmit: 9, hardness: 0.05, sound: 'leaf' }));
// cave spikes: a stalactite hangs from a block, a stalagmite stands on one
reg(def(B.STALACTITE, 'stalactite', 'Stalactite', { solid: false, render: R_CROSS, opacity: 0, hardness: 0.6, tool: TOOL_PICKAXE }));
reg(def(B.STALAGMITE, 'stalagmite', 'Stalagmite', { solid: false, render: R_CROSS, opacity: 0, hardness: 0.6, tool: TOOL_PICKAXE }));
const plant = { solid: false, render: R_CROSS, opacity: 0, hardness: 0.05, sound: 'leaf' };
reg(def(B.OAK_SAPLING, 'oak_sapling', 'Oak Sapling', plant));
reg(def(B.BIRCH_SAPLING, 'birch_sapling', 'Birch Sapling', plant));
reg(def(B.SPRUCE_SAPLING, 'spruce_sapling', 'Spruce Sapling', plant));
reg(def(B.PALM_SAPLING, 'palm_sapling', 'Palm Sapling', plant));
reg(def(B.CHEST, 'chest', 'Chest', {
  hardness: 2.5, tool: TOOL_AXE, sound: 'wood',
  textures: { top: 'chest_top', bottom: 'chest_top', side: 'chest_side', front: 'chest_front' },
}));
// (a low bed on legs, turned to put its foot toward whoever sets it down:
// its boxes in shapes.js; the tiles here are for its icon)
reg(def(B.BED, 'bed', 'Bed', {
  render: R_SHAPE, shape: 'bed', opacity: 0, hardness: 0.3, sound: 'cloth',
  textures: { top: 'bed_top', bottom: 'oak_planks', side: 'bed_side', front: 'bed_foot' },
}));
reg(def(B.FARMLAND, 'farmland', 'Farmland', {
  hardness: 0.6, tool: TOOL_SHOVEL, sound: 'dirt', drop: B.DIRT,
  textures: { top: 'farmland_top', bottom: 'dirt', side: 'dirt' },
}));
// wheat: four growth stages; only the ripe stage gives wheat
for (let stage = 0; stage < 4; stage++) {
  reg(def(B.WHEAT_0 + stage, `wheat_${stage}`, 'Wheat Crops', {
    ...plant, hardness: 0, textures: `wheat_stage_${stage}`,
    drop: stage < 3
      ? () => [{ id: I.WHEAT_SEEDS, count: 1 }]
      : (rng) => [{ id: I.WHEAT, count: rng() < 0.5 ? 2 : 1 }, { id: I.WHEAT_SEEDS, count: 1 + ((rng() * 3) | 0) }],
  }));
}
// carrots and potatoes: planted from the vegetable itself; ripe ones give 2-4
for (const [first, name, display, item] of [[B.CARROTS_0, 'carrots', 'Carrots', I.CARROT], [B.POTATOES_0, 'potatoes', 'Potatoes', I.POTATO]]) {
  for (let stage = 0; stage < 4; stage++) {
    reg(def(first + stage, `${name}_${stage}`, display, {
      ...plant, hardness: 0, textures: `${name}_stage_${stage}`,
      drop: stage < 3 ? () => [{ id: item, count: 1 }] : (rng) => [{ id: item, count: 2 + ((rng() * 3) | 0) }],
    }));
  }
}
// beetroot (from seeds), Scorch peppers (planted from the pepper) and pumpkin stems
for (let stage = 0; stage < 4; stage++) {
  reg(def(B.BEETROOTS_0 + stage, `beetroots_${stage}`, 'Beetroots', {
    ...plant, hardness: 0, textures: `beetroots_stage_${stage}`,
    drop: stage < 3 ? () => [{ id: I.BEETROOT_SEEDS, count: 1 }] : (rng) => [{ id: I.BEETROOT, count: 1 }, { id: I.BEETROOT_SEEDS, count: 1 + ((rng() * 3) | 0) }],
  }));
  reg(def(B.PEPPERS_0 + stage, `peppers_${stage}`, 'Scorch Peppers', {
    ...plant, hardness: 0, textures: `peppers_stage_${stage}`,
    drop: stage < 3 ? () => [{ id: I.SCORCH_PEPPER, count: 1 }] : (rng) => [{ id: I.SCORCH_PEPPER, count: 2 + ((rng() * 2) | 0) }],
  }));
  reg(def(B.PUMPKIN_STEM_0 + stage, `pumpkin_stem_${stage}`, 'Pumpkin Stem', {
    ...plant, hardness: 0, textures: `pumpkin_stem_stage_${stage}`, drop: () => [{ id: I.PUMPKIN_SEEDS, count: 1 }],
  }));
}
reg(def(B.BEEHIVE, 'beehive', 'Beehive', {
  hardness: 0.6, tool: TOOL_AXE, sound: 'wood', textures: { top: 'beehive_top', bottom: 'beehive_top', side: 'beehive_side', front: 'beehive_front' },
}));
reg(def(B.CORNFLOWER, 'cornflower', 'Cornflower', { solid: false, render: R_CROSS, opacity: 0, hardness: 0.05, sound: 'leaf' }));
reg(def(B.EMBERBLOOM, 'emberbloom', 'Emberbloom', { solid: false, render: R_CROSS, opacity: 0, lightEmit: 7, hardness: 0.05, sound: 'leaf' }));
for (let stage = 0; stage < 4; stage++) {
  // a berry bush: picked, not cut down (breaking a ripe one gives its berries too)
  reg(def(B.BERRY_BUSH_0 + stage, `berry_bush_${stage}`, 'Berry Bush', {
    ...plant, hardness: 0.1, textures: `berry_bush_stage_${stage}`,
    drop: stage < 3 ? () => [{ id: I.BERRIES, count: 1 }] : (rng) => [{ id: I.BERRIES, count: 2 + ((rng() * 2) | 0) }],
  }));
  reg(def(B.RICE_0 + stage, `rice_${stage}`, 'Rice', {
    ...plant, hardness: 0, textures: `rice_stage_${stage}`,
    drop: stage < 3 ? () => [{ id: I.RICE, count: 1 }] : (rng) => [{ id: I.RICE, count: 2 + ((rng() * 3) | 0) }],
  }));
}
reg(def(B.CANDLE, 'candle', 'Candle', {
  solid: false, render: R_SHAPE, shape: 'candle', opacity: 0, lightEmit: 12, hardness: 0.1, sound: 'cloth', textures: 'candle_wax', icon: 'candle',
}));
reg(def(B.MELON, 'melon', 'Melon', {
  hardness: 1, tool: TOOL_AXE, sound: 'wood', textures: { top: 'melon_top', bottom: 'melon_top', side: 'melon_side' },
  drop: (rng) => [{ id: I.MELON_SLICE, count: 3 + ((rng() * 5) | 0) }],
}));
for (let stage = 0; stage < 4; stage++) {
  reg(def(B.MELON_STEM_0 + stage, `melon_stem_${stage}`, 'Melon Stem', {
    ...plant, hardness: 0, textures: `pumpkin_stem_stage_${stage}`, drop: () => [{ id: I.MELON_SEEDS, count: 1 }],
  }));
}
reg(def(B.MARKET_STALL, 'market_stall', 'Market Stall', {
  render: R_SHAPE, shape: 'stall', opacity: 0, hardness: 1, tool: TOOL_AXE, sound: 'wood', textures: 'oak_planks', icon: 'market_stall',
}));
reg(def(B.TNT, 'tnt', 'TNT', {
  hardness: 0, sound: 'leaf',
  textures: { top: 'tnt_top', bottom: 'tnt_bottom', side: 'tnt_side' },
}));
reg(def(B.IRON_BLOCK, 'iron_block', 'Block of Iron', { hardness: 5, tool: TOOL_PICKAXE, minTier: 2 }));
reg(def(B.GOLD_BLOCK, 'gold_block', 'Block of Gold', { hardness: 3, tool: TOOL_PICKAXE, minTier: 3 }));
reg(def(B.DIAMOND_BLOCK, 'diamond_block', 'Block of Diamond', { hardness: 5, tool: TOOL_PICKAXE, minTier: 3 }));
reg(def(B.COAL_BLOCK, 'coal_block', 'Block of Coal', { hardness: 5, tool: TOOL_PICKAXE, minTier: 1 }));
reg(def(B.BOOKSHELF, 'bookshelf', 'Bookshelf', {
  hardness: 1.5, tool: TOOL_AXE, sound: 'wood',
  textures: { top: 'oak_planks', bottom: 'oak_planks', side: 'bookshelf' },
  drop: () => [{ id: I.BOOK, count: 3 }],
}));
reg(def(B.JACK_O_LANTERN, 'jack_o_lantern', "Jack o'Lantern", {
  hardness: 1, tool: TOOL_AXE, sound: 'wood', lightEmit: 15,
  textures: { top: 'pumpkin_top', bottom: 'pumpkin_top', side: 'pumpkin_side', front: 'pumpkin_face_lit' },
}));
// campfire: walk-through like a plant, lit variant glows; both drop a campfire
const campfire = { solid: false, render: R_CROSS, opacity: 0, hardness: 1, tool: TOOL_AXE, sound: 'wood', drop: B.CAMPFIRE };
reg(def(B.CAMPFIRE, 'campfire', 'Campfire', { ...campfire, lightEmit: 15 }));
reg(def(B.CAMPFIRE_OFF, 'campfire_off', 'Campfire (unlit)', campfire));
// dungeon spawner: a see-through cage; breaking it (no drop) stops the monsters
reg(def(B.SPAWNER, 'spawner', 'Monster Spawner', {
  render: R_CUTOUT, opacity: 0, hardness: 5, tool: TOOL_PICKAXE, minTier: 1, drop: null, lightEmit: 3,
}));
reg(def(B.CHISELED_SANDSTONE, 'chiseled_sandstone', 'Chiseled Sandstone', {
  hardness: 0.8, tool: TOOL_PICKAXE, minTier: 1,
  textures: { top: 'sandstone_top', bottom: 'sandstone_top', side: 'chiseled_sandstone' },
}));
reg(def(B.ITEM_FRAME, 'item_frame', 'Item Frame', {
  solid: false, render: R_SHAPE, shape: 'frame', opacity: 0, hardness: 0.3, tool: TOOL_AXE, sound: 'wood', textures: 'item_frame', icon: 'item_frame',
}));
reg(def(B.RAIL, 'rail', 'Rail', {
  solid: false, render: R_SHAPE, shape: 'rail', opacity: 0, hardness: 0.7, tool: TOOL_PICKAXE, sound: 'stone', textures: 'rail_ns', icon: 'rail_ns',
}));
reg(def(B.BOOST_RAIL, 'boost_rail', 'Booster Rail', {
  solid: false, render: R_SHAPE, shape: 'rail', opacity: 0, hardness: 0.7, tool: TOOL_PICKAXE, sound: 'stone', textures: 'boost_ns', icon: 'boost_ns_on',
}));
reg(def(B.ETCHING_TABLE, 'etching_table', 'Etching Table', {
  hardness: 5, tool: TOOL_PICKAXE, minTier: 1, lightEmit: 5, sound: 'stone',
  textures: { top: 'etching_table_top', bottom: 'obsidian', side: 'etching_table_side' },
}));
reg(def(B.ARMOUR_STAND, 'armour_stand', 'Armour Stand', {
  solid: false, render: R_SHAPE, shape: 'stand', opacity: 0, hardness: 0.5, tool: TOOL_AXE, sound: 'wood', textures: 'oak_planks', icon: 'armour_stand',
}));
reg(def(B.PAINTING, 'painting', 'Painting', {
  solid: false, render: R_SHAPE, shape: 'ladder', opacity: 0, hardness: 0.2, sound: 'wood', textures: 'oak_planks', icon: 'painting',
}));
reg(def(B.LADDER, 'ladder', 'Ladder', {
  solid: false, render: R_SHAPE, shape: 'ladder', opacity: 0, hardness: 0.4, tool: TOOL_AXE, sound: 'wood', climbable: true, icon: 'ladder',
}));
// doors: two blocks; meta bits 0-1 = which edge the panel sits on, bit 2 = open
const door = { render: R_SHAPE, shape: 'door', opacity: 0, hardness: 3, tool: TOOL_AXE, sound: 'wood', icon: 'oak_door_item' };
reg(def(B.OAK_DOOR, 'oak_door', 'Oak Door', { ...door, textures: { top: 'oak_planks', bottom: 'oak_planks', side: 'oak_door_lower' } }));
reg(def(B.OAK_DOOR_TOP, 'oak_door_top', 'Oak Door', { ...door, drop: null, textures: { top: 'oak_planks', bottom: 'oak_planks', side: 'oak_door_upper' } }));
for (const wood of ['birch', 'spruce']) {
  const W = wood.toUpperCase(), name = wood[0].toUpperCase() + wood.slice(1) + ' Door', pl = `${wood}_planks`;
  reg(def(B[`${W}_DOOR`], `${wood}_door`, name, { ...door, icon: `${wood}_door_item`, textures: { top: pl, bottom: pl, side: `${wood}_door_lower` } }));
  reg(def(B[`${W}_DOOR_TOP`], `${wood}_door_top`, name, { ...door, drop: null, icon: `${wood}_door_item`, textures: { top: pl, bottom: pl, side: `${wood}_door_upper` } }));
}
reg(def(B.OAK_FENCE, 'oak_fence', 'Oak Fence', {
  render: R_SHAPE, shape: 'fence', opacity: 0, hardness: 2, tool: TOOL_AXE, sound: 'wood', textures: 'oak_planks', icon: 'oak_fence_item',
}));
reg(def(B.BIRCH_FENCE, 'birch_fence', 'Birch Fence', {
  render: R_SHAPE, shape: 'fence', opacity: 0, hardness: 2, tool: TOOL_AXE, sound: 'wood', textures: 'birch_planks', icon: 'birch_fence_item',
}));
reg(def(B.SPRUCE_FENCE, 'spruce_fence', 'Spruce Fence', {
  render: R_SHAPE, shape: 'fence', opacity: 0, hardness: 2, tool: TOOL_AXE, sound: 'wood', textures: 'spruce_planks', icon: 'spruce_fence_item',
}));
// slabs: meta bit 0 = top half; two make the full block. Opacity 1: they
// still render lit, but a slab or stair roof breaks direct skylight (shade)
reg(def(B.OAK_SLAB, 'oak_slab', 'Oak Slab', { render: R_SHAPE, shape: 'slab', opacity: 1, hardness: 2, tool: TOOL_AXE, sound: 'wood', textures: 'oak_planks', full: B.OAK_PLANKS }));
reg(def(B.COBBLE_SLAB, 'cobble_slab', 'Cobblestone Slab', { render: R_SHAPE, shape: 'slab', opacity: 1, hardness: 2, tool: TOOL_PICKAXE, minTier: 1, textures: 'cobblestone', full: B.COBBLESTONE }));
reg(def(B.STONE_BRICK_SLAB, 'stone_brick_slab', 'Stone Brick Slab', { render: R_SHAPE, shape: 'slab', opacity: 1, hardness: 1.5, tool: TOOL_PICKAXE, minTier: 1, textures: 'stone_bricks', full: B.STONE_BRICKS }));
reg(def(B.BIRCH_SLAB, 'birch_slab', 'Birch Slab', { render: R_SHAPE, shape: 'slab', opacity: 1, hardness: 2, tool: TOOL_AXE, sound: 'wood', textures: 'birch_planks', full: B.BIRCH_PLANKS }));
reg(def(B.SPRUCE_SLAB, 'spruce_slab', 'Spruce Slab', { render: R_SHAPE, shape: 'slab', opacity: 1, hardness: 2, tool: TOOL_AXE, sound: 'wood', textures: 'spruce_planks', full: B.SPRUCE_PLANKS }));
reg(def(B.LAVA, 'lava', 'Lava', {
  solid: false, render: R_BLEND, opacity: 2, lightEmit: 15, hardness: -1, replaceable: true, drop: null, fluid: true,
}));
// underwater plants share their cell with water
reg(def(B.KELP, 'kelp', 'Kelp', { solid: false, render: R_CROSS, opacity: 1, hardness: 0, sound: 'leaf', waterlogged: true }));
reg(def(B.SEAGRASS, 'seagrass', 'Seagrass', { solid: false, render: R_CROSS, opacity: 1, hardness: 0, sound: 'leaf', waterlogged: true, replaceable: true, drop: null }));
// ---- farming & husbandry ----
reg(def(B.HAY_BALE, 'hay_bale', 'Hay Bale', {
  hardness: 0.5, tool: TOOL_HOE, sound: 'leaf', textures: { top: 'hay_bale_top', bottom: 'hay_bale_top', side: 'hay_bale_side' },
}));
// feed it plant scraps; when it's full, out comes bone meal. Block entity {kind: 'composter', level 0..7}
reg(def(B.COMPOSTER, 'composter', 'Composter', {
  hardness: 0.6, tool: TOOL_AXE, sound: 'wood', textures: { top: 'composter_top', bottom: 'oak_planks', side: 'composter_side' },
}));
// the ranch's dairy and henhouse (see world/produce.js)
reg(def(B.NEST, 'nest', 'Nest', { solid: false, render: R_SHAPE, shape: 'nest', opacity: 0, hardness: 0.3, sound: 'leaf', textures: 'hay_bale_top', icon: 'nest' }));
reg(def(B.CHURN, 'churn', 'Butter Churn', { render: R_SHAPE, shape: 'churn', opacity: 0, hardness: 1, tool: TOOL_AXE, sound: 'wood', textures: 'oak_planks', icon: 'churn' }));
reg(def(B.CHEESE_PRESS, 'cheese_press', 'Cheese Press', { render: R_SHAPE, shape: 'press', opacity: 0, hardness: 1, tool: TOOL_AXE, sound: 'wood', textures: 'oak_planks', icon: 'cheese_press' }));
// waters and speeds up crops within 4 blocks. Block entity {kind: 'sprinkler'}
reg(def(B.SPRINKLER, 'sprinkler', 'Sprinkler', {
  solid: false, render: R_SHAPE, shape: 'sprinkler', opacity: 0, hardness: 1, tool: TOOL_PICKAXE, sound: 'stone', icon: 'sprinkler',
}));
// reaps ripe crops within 4 blocks, replants them, and fills a chest beside it. {kind: 'harvester', t}
reg(def(B.HARVESTER, 'harvester', 'Harvester', {
  hardness: 2, tool: TOOL_PICKAXE, sound: 'stone', textures: { top: 'harvester_top', bottom: 'harvester_top', side: 'harvester_side' },
}));
// draws in items lying nearby and puts them in a chest beside it. {kind: 'collector'}
reg(def(B.COLLECTOR, 'collector', 'Collector', {
  hardness: 2, tool: TOOL_PICKAXE, sound: 'stone', textures: { top: 'collector_top', bottom: 'collector_top', side: 'collector_side' },
}));
reg(def(B.SHEARER, 'shearer', 'Auto-Shearer', {
  hardness: 2, tool: TOOL_PICKAXE, sound: 'stone', textures: { top: 'shearer_top', bottom: 'shearer_top', side: 'shearer_side' },
}));
reg(def(B.MILKER, 'milker', 'Milking Machine', {
  hardness: 2, tool: TOOL_PICKAXE, sound: 'stone', textures: { top: 'milker_top', bottom: 'milker_top', side: 'milker_side' },
}));
// holds animal feed; animals nearby help themselves (and breed). {kind: 'trough', slots: [3]}
reg(def(B.TROUGH, 'trough', 'Feeding Trough', {
  render: R_SHAPE, shape: 'trough', opacity: 0, hardness: 0.8, tool: TOOL_AXE, sound: 'wood', textures: 'oak_planks', icon: 'trough',
}));
// a clay pot for stews: set it over a fire, fill it with water, put food in and
// ladle the meal out with bowls. Block entity {kind: 'pot'} (items/cookingPot.js);
// meta says what's in it for the look: 0 nothing, 1 water, 2+ a meal's colour
reg(def(B.COOKING_POT, 'cooking_pot', 'Cooking Pot', {
  render: R_SHAPE, shape: 'pot', opacity: 0, hardness: 1, tool: TOOL_PICKAXE, sound: 'stone',
  textures: { top: 'pot_rim', bottom: 'pot_side', side: 'pot_side' }, icon: 'cooking_pot',
}));
// ---- the Scorchlands: a burnt forest under a night that never ends ----
reg(def(B.SCORCHED_STONE, 'scorched_stone', 'Scorched Stone', { hardness: 1.5, tool: TOOL_PICKAXE, minTier: 1 }));
reg(def(B.ASH, 'ash', 'Ash', { hardness: 0.5, tool: TOOL_SHOVEL, sound: 'sand' }));
// ash with embers still alive underneath: a faint red glow through the cracks
reg(def(B.SMOULDERING_ASH, 'smouldering_ash', 'Smouldering Ash', { hardness: 0.5, tool: TOOL_SHOVEL, sound: 'sand', lightEmit: 6 }));
reg(def(B.ASHEN_GRASS, 'ashen_grass', 'Ashen Grass', {
  hardness: 0.6, tool: TOOL_SHOVEL, sound: 'dirt', drop: B.ASH,
  textures: { top: 'ashen_grass_top', bottom: 'ash', side: 'ashen_grass_side' },
}));
reg(def(B.CHARRED_LOG, 'charred_log', 'Charred Log', {
  hardness: 2, tool: TOOL_AXE, sound: 'wood', axis: true,
  textures: { top: 'charred_log_top', bottom: 'charred_log_top', side: 'charred_log' },
}));
reg(def(B.CHARRED_PLANKS, 'charred_planks', 'Charred Planks', { hardness: 2, tool: TOOL_AXE, sound: 'wood' }));
// a few black, shrivelled leaves still clinging on (sticks, now and then)
reg(def(B.CHARRED_LEAVES, 'charred_leaves', 'Charred Leaves', {
  render: R_CUTOUT, opacity: 1, hardness: 0.2, tool: TOOL_HOE, sound: 'leaf',
  drop: (rng) => { const r = rng(); return r < 0.12 ? [{ id: I.STICK, count: 1 }] : r < 0.17 ? [{ id: I.SCORCH_PEPPER, count: 1 }] : []; },   // (a wild pepper, now and then)
}));
// a burnt-out stump still glowing at its heart: charcoal when broken
reg(def(B.SMOULDERING_STUMP, 'smouldering_stump', 'Smouldering Stump', {
  hardness: 1.5, tool: TOOL_AXE, sound: 'wood', lightEmit: 9,
  textures: { top: 'smouldering_stump_top', bottom: 'charred_log_top', side: 'smouldering_stump' },
  drop: (rng) => [{ id: I.CHARCOAL, count: 1 + ((rng() * 2) | 0) }],
}));
// hard black rock with embers in its veins: a portal's frame is built from it
reg(def(B.CHARRED_STONE, 'charred_stone', 'Charred Stone', { hardness: 4, tool: TOOL_PICKAXE, minTier: 2 }));
// the dark red brick of the Scorchlands' ruined castles
reg(def(B.SCORCHED_BRICKS, 'scorched_bricks', 'Scorched Bricks', { hardness: 2, tool: TOOL_PICKAXE, minTier: 1 }));
// down in the Scorchlands' caves: crystals of ember light (they break into
// shards), and gold, richer there than at home
reg(def(B.EMBER_CRYSTAL, 'ember_crystal', 'Ember Crystal', {
  solid: false, render: R_CROSS, opacity: 0, lightEmit: 11, hardness: 0.8, tool: TOOL_PICKAXE, minTier: 1, sound: 'glass',
  drop: (rng) => [{ id: I.EMBER_SHARD, count: 1 + ((rng() * 2.2) | 0) }],
}));
reg(def(B.SCORCHED_GOLD_ORE, 'scorched_gold_ore', 'Scorched Gold Ore', { hardness: 3, tool: TOOL_PICKAXE, minTier: 3 }));
reg(def(B.SLAG, 'slag', 'Slag', { hardness: 2.5, tool: TOOL_PICKAXE, minTier: 1, sound: 'glass' }));
reg(def(B.SLAG_BRICKS, 'slag_bricks', 'Slag Bricks', { hardness: 3, tool: TOOL_PICKAXE, minTier: 1 }));
// the shimmer inside a lit portal frame: walk in and wait to be taken across
reg(def(B.EMBER_PORTAL, 'ember_portal', 'Ember Portal', {
  solid: false, render: R_SHAPE, shape: 'portal', opacity: 0, lightEmit: 11, hardness: -1, drop: null, noTarget: true, sound: 'glass',
}));
// a cake to share: set it down and eat it a slice at a time (seven slices).
// Broken, it's gone, crumbs and all.
reg(def(B.CAKE, 'cake', 'Cake', {
  render: R_SHAPE, shape: 'cake', opacity: 0, hardness: 0.5, sound: 'cloth', stack: 1, drop: null,
  textures: { top: 'cake_top', bottom: 'cake_bottom', side: 'cake_side' }, icon: 'cake',
}));
// an iron lantern burning whale oil: stands on a block, or hangs under one (meta 1)
reg(def(B.LANTERN, 'lantern', 'Lantern', {
  solid: false, render: R_SHAPE, shape: 'lantern', opacity: 0, lightEmit: 15, hardness: 0.5, tool: TOOL_PICKAXE, sound: 'glass', icon: 'lantern',
}));
// the same lantern with an ember shard for a wick: an orange glow
reg(def(B.EMBER_LANTERN, 'ember_lantern', 'Ember Lantern', {
  solid: false, render: R_SHAPE, shape: 'lantern', opacity: 0, lightEmit: 15, hardness: 0.5, tool: TOOL_PICKAXE, sound: 'glass',
  textures: 'ember_lantern', icon: 'ember_lantern',
}));
// a glass jar with an ember moth fluttering inside: stands or hangs like a lantern
reg(def(B.MOTH_JAR, 'moth_jar', 'Moth Jar', {
  solid: false, render: R_SHAPE, shape: 'lantern', opacity: 0, lightEmit: 12, hardness: 0.3, sound: 'glass',
  textures: 'moth_jar', icon: 'moth_jar',
}));
reg(def(B.LILY_PAD, 'lily_pad', 'Lily Pad', { solid: false, render: R_SHAPE, shape: 'pad', opacity: 0, hardness: 0, sound: 'leaf', icon: 'lily_pad' }));
reg(def(B.SNOW_LAYER, 'snow_layer', 'Snow', {
  solid: false, render: R_SHAPE, shape: 'layer', opacity: 0, hardness: 0.1, tool: TOOL_SHOVEL, sound: 'cloth', replaceable: true,
  textures: 'snow_block', drop: () => [{ id: I.SNOWBALL, count: 1 }],
}));
// stairs: meta bits 0-1 = the high (back) edge, bit 2 = upside down
reg(def(B.BIRCH_STAIRS, 'birch_stairs', 'Birch Stairs', { render: R_SHAPE, shape: 'stairs', opacity: 1, hardness: 2, tool: TOOL_AXE, sound: 'wood', textures: 'birch_planks' }));
reg(def(B.SPRUCE_STAIRS, 'spruce_stairs', 'Spruce Stairs', { render: R_SHAPE, shape: 'stairs', opacity: 1, hardness: 2, tool: TOOL_AXE, sound: 'wood', textures: 'spruce_planks' }));
// a trapdoor: a hatch of planks that swings up against the edge it hangs from
reg(def(B.OAK_TRAPDOOR, 'oak_trapdoor', 'Oak Trapdoor', { render: R_SHAPE, shape: 'trapdoor', opacity: 0, hardness: 2, tool: TOOL_AXE, sound: 'wood', textures: 'oak_trapdoor' }));
// a wall: a post, joined by a lower wall to the walls and blocks beside it
reg(def(B.COBBLE_WALL, 'cobble_wall', 'Cobblestone Wall', { render: R_SHAPE, shape: 'wall', opacity: 0, hardness: 2, tool: TOOL_PICKAXE, minTier: 1, textures: 'cobblestone', icon: 'cobble_wall_item' }));
reg(def(B.OAK_STAIRS, 'oak_stairs', 'Oak Stairs', { render: R_SHAPE, shape: 'stairs', opacity: 1, hardness: 2, tool: TOOL_AXE, sound: 'wood', textures: 'oak_planks' }));
reg(def(B.COBBLE_STAIRS, 'cobble_stairs', 'Cobblestone Stairs', { render: R_SHAPE, shape: 'stairs', opacity: 1, hardness: 2, tool: TOOL_PICKAXE, minTier: 1, textures: 'cobblestone' }));
reg(def(B.STONE_BRICK_STAIRS, 'stone_brick_stairs', 'Stone Brick Stairs', { render: R_SHAPE, shape: 'stairs', opacity: 1, hardness: 1.5, tool: TOOL_PICKAXE, minTier: 1, textures: 'stone_bricks' }));
// signals: switches, wire and lamps (world/signals.js)
reg(def(B.LEVER, 'lever', 'Lever', { solid: false, render: R_SHAPE, shape: 'lever', opacity: 0, hardness: 0.5, sound: 'stone', textures: 'cobblestone', icon: 'lever' }));
reg(def(B.BUTTON, 'button', 'Button', { solid: false, render: R_SHAPE, shape: 'button', opacity: 0, hardness: 0.5, sound: 'stone', textures: 'stone', icon: 'button' }));
reg(def(B.PRESSURE_PLATE, 'pressure_plate', 'Pressure Plate', { solid: false, render: R_SHAPE, shape: 'plate', opacity: 0, hardness: 0.5, tool: TOOL_AXE, sound: 'wood', textures: 'oak_planks' }));
reg(def(B.SIGNAL_WIRE, 'signal_wire', 'Signal Wire', { solid: false, render: R_SHAPE, shape: 'wire', opacity: 0, hardness: 0, sound: 'stone', icon: 'signal_wire_item' }));
reg(def(B.SIGNAL_WIRE_ON, 'signal_wire_on', 'Signal Wire', { solid: false, render: R_SHAPE, shape: 'wire', opacity: 0, hardness: 0, sound: 'stone', lightEmit: 3, drop: B.SIGNAL_WIRE }));
reg(def(B.SIGNAL_LAMP, 'signal_lamp', 'Signal Lamp', { hardness: 0.3, sound: 'glass' }));
reg(def(B.SIGNAL_LAMP_ON, 'signal_lamp_on', 'Signal Lamp', { hardness: 0.3, sound: 'glass', lightEmit: 15, drop: B.SIGNAL_LAMP }));
// signal gates: a stone slab that takes a signal at its back and gives one at its front
reg(def(B.SIGNAL_RELAY, 'signal_relay', 'Signal Relay', { solid: false, render: R_SHAPE, shape: 'signal_gate', opacity: 0, hardness: 0.3, sound: 'stone', textures: 'signal_gate', icon: 'signal_relay' }));
reg(def(B.SIGNAL_GAUGE, 'signal_gauge', 'Signal Gauge', { solid: false, render: R_SHAPE, shape: 'gauge', opacity: 0, hardness: 0.3, sound: 'stone', textures: 'signal_gate', icon: 'signal_gauge' }));
reg(def(B.SIGNAL_INVERTER, 'signal_inverter', 'Signal Inverter', { solid: false, render: R_SHAPE, shape: 'signal_gate', opacity: 0, hardness: 0.3, sound: 'stone', textures: 'signal_gate', icon: 'signal_inverter' }));
// the pusher: facing 0-3 like a door's edges, 4 up, 5 down
reg(def(B.PUSHER, 'pusher', 'Pusher', { render: R_SHAPE, shape: 'pusher', opacity: 0, hardness: 1.5, tool: TOOL_PICKAXE, sound: 'stone',
  textures: { top: 'pusher_face', side: 'pusher_side', bottom: 'pusher_side' } }));
reg(def(B.GRIP_PUSHER, 'grip_pusher', 'Gripping Pusher', { render: R_SHAPE, shape: 'pusher', opacity: 0, hardness: 1.5, tool: TOOL_PICKAXE, sound: 'stone',
  textures: { top: 'grip_face', side: 'pusher_side', bottom: 'pusher_side' } }));
reg(def(B.SUN_SENSOR, 'sun_sensor', 'Daylight Sensor', { render: R_SHAPE, shape: 'sensor', opacity: 0, hardness: 0.3, tool: TOOL_AXE, sound: 'wood',
  textures: { top: 'sun_sensor', side: 'oak_planks', bottom: 'oak_planks' } }));
reg(def(B.PUSHER_HEAD, 'pusher_head', 'Pusher', { render: R_SHAPE, shape: 'pusher_head', opacity: 0, hardness: 1.5, tool: TOOL_PICKAXE, sound: 'stone', textures: 'pusher_face', drop: null }));
// a firefly in a jar: a softer light than a moth's
reg(def(B.FIREFLY_JAR, 'firefly_jar', 'Firefly Jar', {
  solid: false, render: R_SHAPE, shape: 'lantern', opacity: 0, lightEmit: 10, hardness: 0.3, sound: 'glass',
  textures: 'firefly_jar', icon: 'firefly_jar',
}));
// dark glass: you see through it, the light doesn't (14: dims light to nothing
// in a block, but isn't 15, so the faces behind it are still drawn)
reg(def(B.DARK_GLASS, 'dark_glass', 'Dark Glass', { render: R_CUTOUT, opacity: 14, hardness: 0.3, drop: null, sound: 'glass' }));
// slabs and stairs of the other building blocks (each as hard as the block it's cut from)
const SANDSTONE_TEX = { top: 'sandstone_top', bottom: 'sandstone_top', side: 'sandstone' };
for (const [slab, stairs, full, key, name, tex, hardness] of [
  [B.SCORCHED_BRICK_SLAB, B.SCORCHED_BRICK_STAIRS, B.SCORCHED_BRICKS, 'scorched_brick', 'Scorched Brick', 'scorched_bricks', 2],
  [B.SLAG_BRICK_SLAB, B.SLAG_BRICK_STAIRS, B.SLAG_BRICKS, 'slag_brick', 'Slag Brick', 'slag_bricks', 3],
  [B.BRICK_SLAB, B.BRICK_STAIRS, B.BRICKS, 'brick', 'Brick', 'bricks', 2],
  [B.SANDSTONE_SLAB, B.SANDSTONE_STAIRS, B.SANDSTONE, 'sandstone', 'Sandstone', SANDSTONE_TEX, 0.8],
]) {
  const opts = { render: R_SHAPE, opacity: 1, hardness, tool: TOOL_PICKAXE, minTier: 1, textures: tex };
  reg(def(slab, `${key}_slab`, `${name} Slab`, { ...opts, shape: 'slab', full }));
  reg(def(stairs, `${key}_stairs`, `${name} Stairs`, { ...opts, shape: 'stairs' }));
}
reg(def(B.GLASS_PANE, 'glass_pane', 'Glass Pane', { render: R_SHAPE, shape: 'pane', opacity: 0, hardness: 0.3, drop: null, sound: 'glass', textures: 'glass', icon: 'glass' }));
// fence gates: meta bit 0 = runs along z (else x), bit 2 = open
reg(def(B.OAK_FENCE_GATE, 'oak_fence_gate', 'Oak Fence Gate', {
  render: R_SHAPE, shape: 'gate', opacity: 0, hardness: 2, tool: TOOL_AXE, sound: 'wood', textures: 'oak_planks', icon: 'oak_gate_item',
}));
// fire from flint and steel: burns out after a few seconds, hurts to stand in
reg(def(B.FIRE, 'fire', 'Fire', { solid: false, render: R_CROSS, opacity: 0, lightEmit: 15, hardness: 0, replaceable: true, drop: null, sound: 'leaf' }));
// signs: meta bits 0-1 = which way the text faces, bit 2 = hung on a wall
reg(def(B.OAK_SIGN, 'oak_sign', 'Oak Sign', {
  solid: false, render: R_SHAPE, shape: 'sign', opacity: 0, hardness: 1, tool: TOOL_AXE, sound: 'wood', textures: 'oak_planks', icon: 'oak_sign_item',
}));
reg(def(B.BONE_BLOCK, 'bone_block', 'Bone Block', {
  hardness: 2, tool: TOOL_PICKAXE, minTier: 1, textures: { top: 'bone_block_top', bottom: 'bone_block_top', side: 'bone_block' },
}));
reg(def(B.MOSSY_STONE_BRICKS, 'mossy_stone_bricks', 'Mossy Stone Bricks', { hardness: 1.5, tool: TOOL_PICKAXE, minTier: 1 }));

export function blockInfo(id) {
  return BLOCKS[id] ?? BLOCKS[B.AIR];
}

export function isSolid(id) {
  const b = BLOCKS[id];
  return b ? b.solid : false;
}

// Blocks a face of `id` adjacent to `neighborId` need to be drawn?
// water, or a plant standing in water
// technical states that are never handed out as items (lit furnace, fluids,
// growing wheat, a door's top half, fire)
export function isTechnicalBlock(id) {
  return id === B.FURNACE_LIT || id === B.WATER || id === B.LAVA || (id >= B.WHEAT_0 && id <= B.WHEAT_3) ||
    (id >= B.CARROTS_0 && id <= B.POTATOES_3) || (id >= B.BEETROOTS_0 && id <= B.PEPPERS_3) || (id >= B.BERRY_BUSH_0 && id <= B.RICE_3 && id !== B.BERRY_BUSH_3) || (id >= B.MELON_STEM_0 && id <= B.MELON_STEM_3) ||
    id === B.CAMPFIRE_OFF || id === B.SIGNAL_WIRE_ON || id === B.SIGNAL_LAMP_ON || id === B.PUSHER_HEAD || DOOR_BOTTOM[id] !== undefined || id === B.FIRE || id === B.COCONUT || id === B.EMBER_PORTAL;
}

// every fence (they join each other, hold leads and pen animals)
export const FENCES = new Set([B.OAK_FENCE, B.BIRCH_FENCE, B.SPRUCE_FENCE]);
// doors: each lower half (the item) and its top half
export const DOOR_TOP = { [B.OAK_DOOR]: B.OAK_DOOR_TOP, [B.BIRCH_DOOR]: B.BIRCH_DOOR_TOP, [B.SPRUCE_DOOR]: B.SPRUCE_DOOR_TOP };
export const DOOR_BOTTOM = Object.fromEntries(Object.entries(DOOR_TOP).map(([b, t]) => [t, +b]));
export const DOOR_IDS = [...Object.keys(DOOR_TOP), ...Object.keys(DOOR_BOTTOM)].map(Number);
export const isDoor = (id) => DOOR_TOP[id] !== undefined || DOOR_BOTTOM[id] !== undefined;

export function isWater(id) {
  return id === B.WATER || (BLOCKS[id]?.waterlogged ?? false);
}

export function faceVisible(id, neighborId) {
  const nb = BLOCKS[neighborId];
  if (!nb || nb.render === R_NONE) return true;
  if (id === B.WATER && isWater(neighborId)) return false;   // no water faces against kelp
  // ice and water share their faces' plane (both draw in the water pass)
  if ((id === B.ICE && isWater(neighborId)) || (id === B.WATER && neighborId === B.ICE)) return false;
  if (nb.render === R_SOLID) return false;
  // Same transparent block type: hide inner faces (water-water, glass-glass, leaves keep faces for depth)
  if (id === neighborId) {
    const b = BLOCKS[id];
    return b.render === R_CUTOUT && (id === B.OAK_LEAVES || id === B.BIRCH_LEAVES || id === B.SPRUCE_LEAVES || id === B.PALM_LEAVES || id === B.CHARRED_LEAVES);
  }
  return true;
}
