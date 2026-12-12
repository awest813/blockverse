// Non-block item IDs. Leaf module (no imports) so both blocks.js and items.js
// can reference these without circular dependencies.
// IDs are part of the save format — never renumber, only append.

export const I = {
  STICK: 256,
  COAL: 257,
  IRON_INGOT: 258,
  GOLD_INGOT: 259,
  DIAMOND: 260,
  REDSTONE_DUST: 261,
  PORKCHOP_RAW: 262,
  PORKCHOP_COOKED: 263,
  APPLE: 264,
  ROTTEN_FLESH: 265,
  MUTTON_RAW: 266,
  MUTTON_COOKED: 267,
  BRICK_ITEM: 268,
  CLAY_BALL: 269,

  WOOD_PICKAXE: 270,
  WOOD_AXE: 271,
  WOOD_SHOVEL: 272,
  WOOD_SWORD: 273,
  STONE_PICKAXE: 274,
  STONE_AXE: 275,
  STONE_SHOVEL: 276,
  STONE_SWORD: 277,
  IRON_PICKAXE: 278,
  IRON_AXE: 279,
  IRON_SHOVEL: 280,
  IRON_SWORD: 281,
  GOLD_PICKAXE: 282,
  GOLD_AXE: 283,
  GOLD_SHOVEL: 284,
  GOLD_SWORD: 285,
  DIAMOND_PICKAXE: 286,
  DIAMOND_AXE: 287,
  DIAMOND_SHOVEL: 288,
  DIAMOND_SWORD: 289,

  WHEAT_SEEDS: 290,
  WHEAT: 291,
  BREAD: 292,
  WOOD_HOE: 293,
  STONE_HOE: 294,
  IRON_HOE: 295,
  GOLD_HOE: 296,
  DIAMOND_HOE: 297,
  BONE: 298,
  BONE_MEAL: 299,
  STRING: 300,
  GUNPOWDER: 301,

  IRON_HELMET: 302,
  IRON_CHESTPLATE: 303,
  IRON_LEGGINGS: 304,
  IRON_BOOTS: 305,
  GOLD_HELMET: 306,
  GOLD_CHESTPLATE: 307,
  GOLD_LEGGINGS: 308,
  GOLD_BOOTS: 309,
  DIAMOND_HELMET: 310,
  DIAMOND_CHESTPLATE: 311,
  DIAMOND_LEGGINGS: 312,
  DIAMOND_BOOTS: 313,

  BOW: 314,
  ARROW: 315,
  FLINT: 316,
  FEATHER: 317,
  LEATHER: 318,
  BEEF_RAW: 319,
  BEEF_COOKED: 320,
  CHICKEN_RAW: 321,
  CHICKEN_COOKED: 322,
  FISH_RAW: 323,
  FISH_COOKED: 324,
  LEATHER_HELMET: 325,
  LEATHER_CHESTPLATE: 326,
  LEATHER_LEGGINGS: 327,
  LEATHER_BOOTS: 328,

  CHARCOAL: 329,
  PAPER: 330,
  BOOK: 331,
  BOWL: 332,
  MUSHROOM_STEW: 333,

  WOOD_SPEAR: 334,
  STONE_SPEAR: 335,
  IRON_SPEAR: 336,
  GOLD_SPEAR: 337,
  DIAMOND_SPEAR: 338,
  ANCIENT_SWORD: 339,
  GOLDEN_APPLE: 340,
  SHEARS: 341,
  BUCKET: 342,
  WATER_BUCKET: 343,
  LAVA_BUCKET: 344,
  MILK_BUCKET: 345,
  SNOWBALL: 346,
  DRIED_KELP: 347,
  FLINT_AND_STEEL: 348,
  EGG: 349,
  SUGAR: 350,
  PUMPKIN_PIE: 351,
  FISHING_ROD: 352,
  WHALE_OIL: 353,
  CARROT: 354,
  POTATO: 355,
  BAKED_POTATO: 356,
  GOLDEN_CARROT: 357,
  SADDLE: 358,
  DUCK_RAW: 359,
  DUCK_COOKED: 360,
  LEAD: 361,
  GOAT_HORN: 362,
  COCONUT: 363,
  COCONUT_MILK: 364,
  FRIED_EGG: 365,
  SUSHI: 366,
  APPLE_PIE: 367,
  BEEF_STEW: 368,
  CHICKEN_SOUP: 369,
  FISH_CHOWDER: 370,
  VEGETABLE_SOUP: 371,
  PUMPKIN_SOUP: 372,
  COCONUT_CURRY: 373,
  HEARTY_STEW: 374,
  CRAB_RAW: 375,
  CRAB_COOKED: 376,
  // the way to the Scorchlands: one shard from each kind of dungeon guardian
  BRUTE_EMBER: 377,
  ARCHER_EMBER: 378,
  BROOD_EMBER: 379,
  EMBER_CORE: 380,
  // the Scorch Dragon's (and the drakes') spoils
  DRAGON_SCALE: 381,
  DRAGON_FANG: 382,
  EMBER_BLADE: 383,
  DRAGON_HELMET: 384,
  DRAGON_CHESTPLATE: 385,
  DRAGON_LEGGINGS: 386,
  DRAGON_BOOTS: 387,
  DRAKE_EGG: 388,        // hatches an ember whelp
  NAME_TAG: 389,         // names an animal (it's yours from then on)
  RED_DYE: 390,          // dyes: wool, carpets and sheep (items/dyes.js)
  YELLOW_DYE: 391,
  ORANGE_DYE: 392,
  PINK_DYE: 393,
  GREEN_DYE: 394,
  BROWN_DYE: 395,
  BLACK_DYE: 396,
  GREY_DYE: 397,
  BUTTER: 398,           // from the churn
  CHEESE: 399,           // from the cheese press
  GOAT_MILK_BUCKET: 400,
  DUCK_EGG: 401,
  CHEESE_SANDWICH: 402,
  BUTTERED_POTATO: 403,
  PANCAKES: 404,
  WHISTLE: 405,          // calls your animals to you (sneak: sends them home)
  LEATHER_HORSE_ARMOR: 406,
  IRON_HORSE_ARMOR: 407,
  GOLD_HORSE_ARMOR: 408,
  DIAMOND_HORSE_ARMOR: 409,
  DRAGON_HORSE_ARMOR: 410,   // (fire and lava can't touch a horse in it)
  BEETROOT: 411,
  BEETROOT_SEEDS: 412,
  PUMPKIN_SEEDS: 413,
  SCORCH_PEPPER: 414,    // grows only in the Scorchlands
  BEETROOT_SOUP: 415,
  SPICY_STEW: 416,       // wards off fire for a while
  HONEY_BOWL: 417,
  HONEY_BREAD: 418,
  COIN: 419,             // the market's money
  LEDGER: 420,           // the ranch's book: every animal of yours, and what the ranch has made
  BERRIES: 421,          // from berry bushes (plant one to grow a bush)
  RICE: 422,             // plant it on farmland right by water
  BLUE_DYE: 423,
  CYAN_DYE: 424,
  PURPLE_DYE: 425,
  BERRY_PIE: 426,
  FRIED_RICE: 427,
  HONEYCOMB: 428,        // shears on a full hive; wax for candles
  MELON_SLICE: 429,
  MELON_SEEDS: 430,
  WATERING_CAN: 431,     // (its wear is the water left in it)
  ROASTED_MUSHROOM: 432,   // either kind, on the fire (cooking takes the red one's sting out)
  BAKED_APPLE: 433,
  ROASTED_BEETROOT: 434,
  ROASTED_SEEDS: 435,      // pumpkin or melon seeds
  COOKIE: 436,
  TOFFEE_APPLE: 437,
  OMELETTE: 438,
  FISH_AND_CHIPS: 439,
  RICE_BALL: 440,
  MUSHROOM_SOUP: 441,      // creamy: mushrooms with butter or cheese, in the pot
  EMBER_SHARD: 442,        // from ember crystals and cinder wisps: long-burning fuel, torches, glowstone
  CINDER_PORK_RAW: 443,    // from cinder boars
  CINDER_PORK_ROAST: 444,
  GLASS_JAR: 445,          // catches an ember moth (a moth jar) or a firefly (a firefly jar)
  VENISON_RAW: 446,        // from deer
  VENISON_COOKED: 447,
  DUSK_SHARD: 448,         // from shades: smokes glass dark
  HARE_RAW: 449,           // from hares
  HARE_COOKED: 450,
  COMPASS: 451,            // held: which way home is, and how far
  MINECART: 455,           // set on a rail, climb in and ride
  BOAT: 454,               // set on water, climb in and row
  MAP: 453,                // held: the land round you from above
  CLOCK: 452,              // held: the time of day, and how long till dusk or dawn
};
