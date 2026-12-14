# BlockVerse

**An open-source voxel sandbox game that runs entirely in your browser.**

Explore an infinite procedurally generated world. Mine blocks, craft tools, smelt ores, build anything, survive the night. No installs, no accounts, no servers — your worlds are saved locally in your browser.

> 🎮 **[Play it now →](https://awest813.github.io/blockverse/)**

BlockVerse is an original, from-scratch implementation of the classic voxel-sandbox genre, in the spirit of games like Minecraft. It is an unofficial fan project, **not affiliated with, endorsed by, or connected to Mojang or Microsoft** in any way. Every line of code is original, and every in-game texture and sound is **generated procedurally at runtime**: the game itself uses no image or audio files (the only pictures in the repository are the app icons, the link-preview image and the screenshots in this README).

![Plains biome](docs/screenshots/plains.jpg)

| Mining & drops | Mobs | Night |
| --- | --- | --- |
| ![Mining](docs/screenshots/mining.jpg) | ![Sheep](docs/screenshots/sheep.jpg) | ![Night](docs/screenshots/night.jpg) |

---

## Features

### 🌍 Infinite procedural world
- Seed-driven, fully deterministic terrain — the same seed always produces the same world
- **10 biomes**: plains, forest, birch forest, snowy tundra, snowy forest, desert, swamp, mountains, ocean and winding **rivers** (plus beaches), each typically several hundred blocks across with wavy, natural borders; grass, leaves and water take their colour from the climate (deep olive swamps, sun-bleached grass toward the deserts, cool blue-green near the snow); cold water freezes over and cold mountain ranges are snowbound
- Multi-octave gradient-noise terrain with rolling hills, regional mountain ranges with snow caps, erosion-controlled roughness, and flattened swamps
- **Cave systems**: winding spaghetti tunnels and large "cheese" caverns deep underground, with flooded lower depths, mushrooms and mossy patches; tunnels narrow near the surface so hillsides stay intact and never breach the seabed. Generator 13 makes them richer: tunnels that swell and narrow, huge caverns held up by pillars of rock, **ravines** cut deep from the surface (some with lava at the bottom), **flooded caves** with underground lakes over beds of clay and gravel, **stalactites and stalagmites** (crowded together in some caves), softly glowing **glowcaps** deep down (a dim light you can plant, and cyan dye), and floors that follow the land above: moss under woods and swamps, ice under the snow, sand under the desert
- **Dungeons**: rare mossy-cobblestone rooms where caves run into them, each with a **monster spawner** (zombies, skeletons or spiders that keep coming until you break the cage) and one or two chests of loot
- **Dungeon mini bosses**: the first time you walk into a dungeon, its guardian wakes, with a health bar across the top of the screen:
  - **Zombie Brute** (zombie cages): huge and slow, hits hard, and winds up a ground slam that throws you back. Drops iron, a golden apple and sometimes a diamond
  - **Bone Archer** (skeleton cages): looses three-arrow volleys and kicks you back out to bow range. Drops a bow, arrows and often a diamond
  - **Brood Mother** (spider cages): hunts in any light and calls spiderlings each time she loses a quarter of her health. Drops string and diamonds
  - Bosses shrug off most knockback, scale with difficulty, never wake in Peaceful or for creative players, and stay beaten once beaten (the cage remembers). Leave one alive and it's waiting when you come back; `/summon zombiebrute`, `bonearcher` or `broodmother` to practise
- **Desert temples**: sandstone pyramids with corner towers; dig through the chiseled square in the hall floor to find a sealed vault of four treasure chests
- **Forest temples**: overgrown, crumbling two-storey ruins in forests and swamps, often with a spider spawner below and a sanctum up on the terrace
- **Shrines**: small pillared pavilions dotted across the land with an offering chest, built from local materials (sandstone in the desert, spruce in the snow)
- **Villages** (generator 12): a square with a roofed well, lanterns and a market stall, two to four dirt-path roads out from it lit by lamp posts, and along them houses (beds, a chest, a table or furnace), bigger family houses, a smithy (furnaces, a block of coal at the forge, a chest of ingots and the odd tool or saddle), a kitchen (a cooking pot by a campfire, a churn), a library, fields of wheat, carrots, potatoes and beetroot round a water channel, and a stable paddock with hay and a trough. Built in the style of the biome (oak on the plains and in forests, birch in the birch woods, spruce in the snow, sandstone with flat roofs in the desert), each with its own name, shown as you walk in. A village is planned from the seed and each chunk builds its own slice, so it spans chunk borders without seams; about one turns up every 800–900 blocks. Monsters don't spawn in a village at night, and a new world with a village within a few hundred blocks starts you in sight of it. A shovel makes a dirt path from grass. **Villagers** live there, rolled from each village's beds and workplaces: farmers, smiths, cooks, librarians, stable hands, shepherds, butchers, beekeepers and fishers (each dressed for the job), and children who play on the square and grow up into a free job. They keep to the day: up at dawn, at work through the morning and afternoon (a farmer reaps and replants the fields), on the square at noon, home at dusk, under the nearest roof when it rains (the smith, cook, librarian and butcher work on indoors), and in bed at night, walking the village's roads round the well and opening and shutting doors as they go. Use one to hear what it has to say, and to **trade**: each job buys some of what the ranch and kitchen make and sells useful things (seeds and bread; iron tools, armour and saddles; soups, pies and cake; books, name tags and lanterns; leads, whistles and horse armour; dyed wool and beds; smoked meat and leather; honey, candles and hives; fish, rods and sushi). Offers come back over a day, a villager rises from Novice to Master as you deal with them and offers more, and what you sell sags in price in that village only. Villagers are only simulated while you're near; away, they're a record in the world, and you find them where the day says they'd be. A villager who's hit runs off; one who's killed is gone, and mourned
- **Standing and requests**: each village keeps its own opinion of you, shown in any villager's trade window, from Unwelcome through Stranger and Welcome to Friend and Hero. Trading there raises it a little (up to five points a day), and so does putting down monsters in and about it (up to ten); so do gifts (sneak and use a villager holding something they like: bread for a farmer, coal for a smith, a book for a librarian, a cookie for a child; a few a day count); emptying one of the village's own chests while one of its people can see you is theft (a few points, more for more), striking one of its people costs ten, killing one forty, and it drifts back toward nothing a point a day. Friends are charged up to a quarter less and paid up to 15% more; a village that thinks little of you greets you coldly, and at Unwelcome no one will trade with you at all. Each village also posts two or three **requests**, mostly for what it's short of (a village with no shepherd wants wool, one with no cook wants cheese and butter, one with no smith iron and coal) and now and then a call to clear the monsters about it; each pays coins, standing and experience, some a golden apple, diamond or other rare thing besides, and stands for a few days
- **The night watch**: after dark, a village of four or more grown-ups puts one of them out on the square (two in a village of eight or more), with a steel cap, a red tabard, a spear and a lantern. The watch walks round the well and goes for any monster that comes into the village, and runs you off too if the village has shunned you. Zombies with no one else to chase will go after a villager caught out of doors; a villager who sees a monster close by runs home, and on hard a zombie will beat down a shut door with villagers behind it. A villager who dies leaves an empty bed; after three days a newcomer moves in (one a day at most, and not while the village distrusts you). **Raids**: about one night in ten that you spend in a village, the bell rings and a band of the dead comes up a road behind a helmed raid captain, hunting the village's people and beating at their doors; drive most of them off before dawn (the watch helps) and the village pays in standing, coins and experience.
- **Hired hands**: once a village counts you a friend, any of its grown-ups can be asked (in their trade window) to come and work for you, as a farmhand or a shepherd. They need a spare bed within ten blocks of your own, and live there: a farmhand picks everything ripe within twelve blocks and sows bare farmland from the seed in the chest by their bed, a shepherd shears every sheep about into that chest, and both sleep at night. Each morning they take a loaf of bread or two coins from the chest; three days unpaid and they go home. Talk to one to see how they're doing; sneak and use one twice to let them go (up to six hands).
- **Ash-folk outposts** (Scorchlands): now and then on dry, level ground, three charred-brick huts round a lava forge, with a pepper patch, where no monsters come. The ash-folk who live there (a forge-smith, a herder and a grower) trade for coins: ember shards, slag bricks, ember lanterns, ash goat milk, cinder pork, scorch peppers and emberblooms, and to a friend dragon-scale boots and helms; they buy Overworld goods (iron, wool, wheat, bread, seeds, apples). They're wary of Overworlders at first (Distrusted), and their prices swing with what they think of you; dealing with them and gifts (sneak and use one holding iron or gold for the smith, wheat or apples for the herder, apples or bread for the grower) win them round. Worlds whose Scorchlands were first visited before this have none.
- Structures keep their distance from each other, and trees grow around them rather than through them
- Shipwrecks full of cargo and crumbling ocean ruins on the sea floor, wells in the desert, and fossils buried deep beneath deserts and swamps
- Kelp forests and seagrass under the sea, lily pads on shallow swamp pools, snow blankets on the tundra, and lava pooling in the deepest caves
- Decoration follows the biome under every tree and flower: river banks are wooded and grassy, sugar cane lines any water's edge, and mossy boulders dot mountains and tundra
- Worlds remember their generator version, so terrain improvements only apply to new worlds and old ones never develop seams. Generator 10 (new worlds) samples every noise channel off its lattice (rivers no longer meet in a grid, and spawns differ from world to world), drops the last single-column biome specks, runs ore veins across chunk borders, adds flower meadows and bushes, keeps desert temples and wells from being crowded out, and clears the ground in front of every temple and shrine door; a new world never starts you inside a tree or on a speck of an island. Generator 11 adds blue cornflowers to the plains, berry bushes to the snowy forests and wild rice along swamp and river banks, and leaves the rest of the land exactly as generator 10 made it. Generator 12 adds villages. Generator 13 reworks the caves (ravines, flooded caves, big pillared caverns, stalactites, glowcaps), gives villages four new buildings (a shepherd's pasture with the village's own flock, a butcher's smokehouse, a beekeeper's apiary of flowers and hives, a fisher's pond with a jetty and shed) and tidies them: roads stop at a drop instead of running out over it, every door step is within a block of the road, wells are lined so they never open on a cave, and smithies lose two stray window panes. Generator 14 stirs the seed before it's hashed with a chunk's position, so two worlds whose seeds differ only in their low bits (1 and 3, say) no longer get the same trees, ores, bedrock, dungeons, structures and fossils a few chunks apart; the terrain and villages are as on generator 13. The Scorchlands have their own version: their version 2 does the same for castles, dead trees, stumps and spires, and version 3 adds ember crystals and gold to the caves, cinder vents to the wastes and watchtowers, and version 4 emberblooms to the burnt forest (worlds that have already been there keep the Scorchlands they have)
- **Ores by depth**: coal, iron, gold, redstone, and diamond, each with its own distribution band
- Trees (oak, birch, spruce, and leaning **coconut palms** on warm beaches), cacti, sugar cane, flowers, tall grass, pumpkins, mushrooms — features generate seamlessly across chunk borders
- Chunks (16×128×16) stream in and out around the player; terrain generation runs in a **Web Worker pool** so the main thread never stutters

### 💡 Real voxel lighting
- Two-channel 0–15 light engine: **sky light** and **block light**, flood-filled with BFS across chunk borders
- Incremental relighting when any block is placed or broken — dig into a cave and darkness falls correctly
- Torches, glowstone, and lit furnaces cast light; the day/night cycle modulates sky light in the shader
- **Smooth lighting + per-vertex ambient occlusion** for that soft, grounded look

### ⛏️ Survival gameplay
- Break any block with correct per-block hardness, tool classes (pickaxe / axe / shovel / sword / spear) and five tool materials (wood, stone, iron, gold, diamond; gold digs fastest, at stone strength) with durability (worn by real digging, not by crops, flowers or torches)
- Item drops with physics that magnetize toward you and merge into your inventory
- **Crafting**: 2×2 personal grid and a 3×3 crafting table, with shaped (including mirrored) and shapeless recipes — tools, torches, chests, beds, building blocks and more
- **Recipe book** beside every crafting grid: search and categories, shape previews, ghost layouts for recipes you can't make yet, and one-click grid filling
- **Campfire** (sticks, coal/charcoal, logs): cooks up to four foods at once (raw meat and fish, potatoes, eggs, kelp) with no fuel, glows, smokes, and burns anyone standing in it; shovel to put out, torch to relight
- **Cooking pot** (7 bricks): set it over a campfire (or a fire, lava or a lit furnace), fill it with a water bucket and put in two to four foods. It steams and bubbles for half a minute, then you ladle out a helping more than went in with bowls: **beef stew**, **chicken soup** (heals too), **fish chowder**, **vegetable soup**, **pumpkin soup**, **coconut curry** and mushroom stew, or a **hearty stew** from anything else (a helping per thing that went in). Hot meals keep the cold out for five minutes or more (spicy stew ten), and can be eaten even when you're full if you're freezing (a note beside the hotbar counts down the warmth, and any venom), and an empty-handed look in the pot tells you what's cooking
- **Cake** (three milk buckets, two sugar, an egg and three wheat; the buckets come back): set it down to share and eat it a slice at a time, seven slices, when you're hungry
- **More food**: fry eggs, cook **crab**, roll **sushi** (raw fish and dried kelp), bake **apple pie**, and crack a coconut into a bowl for **coconut milk**, which settles scorpion venom like milk does
- **Mushrooms and quick bites**: eat a brown mushroom as it is; a red one fills you too but makes you ill for a few seconds unless you roast it first (aim at the ground to set one down instead). The campfire and furnace roast mushrooms, bake apples, roast beetroot and roast pumpkin or melon seeds. At the crafting table: **cookies** (wheat, sugar, wheat: three of them), a **toffee apple** (apple, sugar and a stick), an **omelette** (two fried eggs and roasted mushroom, cheese or a scorch pepper), **fish and chips** (cooked fish and a baked potato) and **rice balls** (two rice and dried kelp). Mushrooms with butter or cheese in the cooking pot make **creamy mushroom soup**. Food tooltips say what else a food does (makes you ill raw, can upset your stomach, settles venom, wards off fire)
- **Smelting guide** beside the furnace that loads ingredients and the right amount of fuel in one click
- Inventory comforts: drag to split stacks across slots, double-click to gather a stack, shift-click quick moves
- Storage blocks (iron, gold, diamond, coal), paper → books → bookshelves, jack o'lanterns, bowls and mushroom stew, charcoal
- First-time **survival tips** that guide you from punching a tree to your first pickaxe, furnace, chest and bed
- **Furnace** with fuel + smelt time, live progress bars, and a lit block state that emits light: smelt iron, gold, glass, stone, bricks, and cook food. Coal and charcoal smelt 8 items, an ember shard 12, whale oil 16, and a lava bucket 100 (you keep the bucket); worn iron and gold tools, armour and horse armour melt down to an ingot; the furnace's guide lists every recipe and loads the input and fuel for you
- Health, hunger, saturation & exhaustion, drowning with an air meter, fall damage, starvation — plus food to eat. Well fed (a full bar with saturation to spare), you heal fast
- **Cold**: swimming in icy water chills you fast, and a night out on the snow slowly. Frost creeps in at the edges of the screen; chilled through, you stiffen up, and frozen, it hurts. A fire, torch or lantern close by warms you, as does the day, and each piece of leather armour keeps a fifth of the chill out
- **Chests** (27 slots) for storage, with **Sort** (stacks up and orders what's inside) and **Stash** (puts away everything in your pack, not your hotbar, that the chest already holds); containers spill their contents when broken
- **Beds**: a low bed on legs, its foot toward you as you set it down. Use it to set where you wake after dying (breaking it says so at once); at night, close by, off your horse and with no monsters near (it says which, and where the nearest is), sleep through to morning: you wake standing at the bed, and the night's rain has cleared. Not in a bed a villager's sleeping in, and monsters never spawn on one
- **Saplings** drop from leaves and grow into new trees (palm saplings take to sand); coconuts hang under palm fronds, a filling snack; dead bushes give a stick or two (the desert's only wood), and grass creeps back over bare dirt beside it
- **Farming**: tall grass drops seeds; till grass with a hoe (hoes also cut through leaves and hay), plant wheat on farmland (faster near water), bake bread, and speed things up with bone meal (which also grows grass and flowers). Crops and saplings need light: the open sky, or a torch or lamp near them underground Sugar cane and cactus grow taller over time
- **Farm automation**: carrots and potatoes (rare from tall grass, zombies and chests) grow on farmland alongside wheat. Bake potatoes, and press nine wheat into a **hay bale**. A **sprinkler** (iron around a water bucket, which you get back empty) makes crops within 4 blocks grow about 3.5× faster. A **harvester** (iron, an iron hoe and a chest) reaps ripe crops within 4 blocks, replants them, and puts the harvest in a chest beside it (with no chest, the crops are left where they grew). A **collector** pulls dropped items within 4 blocks into a chest beside it, which suits egg and wool pens. A **composter** turns plants and food scraps into bone meal
- **Building shapes**: ladders you can climb, two-high doors (oak with two little windows, birch with a tall four-pane one, spruce iron-banded with a spy slit; birch and spruce villages hang their own) and fence gates that open and shut, fences (oak, birch and spruce, from their own planks) and glass panes that link up, stairs and slabs (oak, birch, spruce, cobblestone, stone brick, brick, sandstone, scorched brick and slag brick) you can walk up, and signs you can write on. **Logs** lie the way of the face you set them on (on their side against a wall). **Torches** stand on the floor or hang on a wall, leaning out (they drop if the wall goes). **Trapdoors** (six planks make two) hang from the block you set them against, in the half you aimed at, and swing up when used or given a signal. **Cobblestone walls** (six cobblestone) join up to each other and to blocks beside them, and like fences can't be jumped. **Item frames** (sticks round leather) hang on a wall and show off whatever you put in them, lit like the wall; use one again to turn the item an eighth, sneak and use it to take the item back. A signal gauge with its back to a frame reads how far it's turned, so a frame makes a dial or a combination lock. **Paintings** (sticks round wool) hang on a wall as the biggest picture that fits round the spot you click, from one block up to four by two, chosen at random from fourteen painted in the game's own pixel style (a meadow, a harbour at sunset, geese, a lighthouse, an orchard, a dragon against the sun, a valley, a night market and more); break any part and the whole picture comes down. **Armour stands** (sticks over a cobblestone slab) face you when set down; use one with armour to dress it, with anything else to give it that to hold, empty-handed to take things back, and sneak and use it to swap your whole outfit for its own in one go
- **Flint and steel** lights fires, TNT and campfires. **Fire spreads**: beside leaves, grass, wool, hay, planks or logs it keeps burning, eats them away and catches nearby (fastest in leaves and wool, slowest in logs), sets off TNT, and is put out by rain; on bare stone it goes out in a few seconds. 'Fire spreads' in the settings turns this off. Furnaces left lit go on smelting while you're away (up to two days), feeding in fuel as they need it; a **fishing rod** lands fish (and the odd treasure) when the bobber ducks under; snowballs and eggs can be thrown (an egg may hatch a chick); worn tools mend when two are crafted together
- **Whale oil**: burns twice as long as coal, makes 6 torches with a stick, and fuels **lanterns** (iron, glass panes and oil) that stand on a block or hang beneath one
- **Buckets**: scoop up and pour water and lava and milk cows. A bucket fills only from a source (the sea, a lake, a pour of your own), not from running water. Broken ice melts, dropped items float up, and TNT set off underwater breaks nothing
- **Flowing water and lava**: water poured out or dug into runs: it falls first, pouring off ledges and down holes as a waterfall, then spreads seven blocks across flat ground, its surface sloping away from its source. Take the source away and the rest dries up. Water between two sources becomes a source itself, so a 2×2 pool never runs dry. Lava runs three blocks, slowly (twice as far and faster in the Scorchlands). Running water washes flowers, crops, grass and torches away as drops (lava just burns them, and sets what burns beside it alight), and it carries you and dropped items along, so a channel can gather a farm's harvest. Where water meets lava, a lava source sets to obsidian and running lava to cobblestone. The sea and lakes stay still until something beside them changes
- **Fire**: lava sets you alight; jump in water (or drink milk) to put it out. Burning mobs show flames
- **Eating takes a moment**: hold use to eat or drink (you slow down while you do); dried kelp is a quick snack
- **Shears** (two iron ingots): shear sheep for 1–3 wool (the fleece grows back) and snip leaves, tall grass and dead bushes to collect them whole
- **Tools** show in their tooltip how fast they dig and, for pickaxes, which ores they can harvest: wood mines stone and coal, stone adds iron, iron adds gold, diamond and redstone, and only diamond takes obsidian. Gold is the fastest of all, stone-strength, and wears out quickly: a quarrying pick
- **Experience and runes**: you earn experience for what you do the hard way (monsters and game you bring down yourself, coal, redstone, diamonds and ember crystals you dig, what you take out of a furnace, animals you breed, trades with villagers), shown as a green bar under your hearts with your level over it; each level takes a little more than the last, and dying costs half. An **etching table** (a book over two diamonds and obsidian) spends levels on runes cut into whatever you hold: **Keen** (weapons hit harder), **Kindling** (swords and spears set what they hit alight), **Swift** (tools dig faster), **Bounty** (pickaxes now and then get one more from ore), **Sturdy** (anything wears more slowly), **Warding** (armour turns blows), **Lightstep** (boots soften falls) and **Power** (bows). It offers three for the item in your hand, the same until you etch one; bookshelves within two blocks let it cut stronger ones (four for level II, ten for level III). An item bears up to two runes, and keeps them when dropped or mended (mending two keeps the stronger of each); runed items shimmer and list their runes in their tooltip. `/xp 10L` gives levels
- **Weapons with weight**: every weapon recovers between swings (a meter under the crosshair shows it) and spamming only taps. Falling blows land **critical hits**, swords **sweep** mobs beside the target, axes hit hardest but slowest, and **spears** (all five materials) reach further and knock foes back
- **Ancient Blade**: a rare temple-only sword stronger than a diamond sword; **golden apples** (crafted from gold and an apple, or found in temples) restore hunger and six hearts and settle venom
- **Bow and arrows**: draw to charge (the bow bends through three pull frames with the arrow nocked, and comes up to an aiming pose), release to fire; arrows are crafted from flint (from gravel), sticks and feathers, six at a time, and can be picked back up
- **Armour**: leather, iron, gold and diamond helmets, chestplates, leggings and boots, with an armour bar, damage reduction and wear; a chestplate shows on your arm in first person
- **TNT** from gunpowder and sand, lit with a torch — chain reactions included
- Dying drops your inventory where you fell (or keep it — chosen per world); a day counter tracks how long you've survived
- **Creative mode**: flight (double-tap space), instant breaking, a searchable item palette with categories, no damage

### 🐷 Mobs
- **Farm animals** by biome: pigs, sheep, cows (leather, beef) and chickens (feathers, chicken) wander, flee when hit and drop food. Sheep wear a woolly fleece (white, cream or light grey), graze, and bleat when shorn; animals cry out in their own voices when hurt, and the young ones squeak
- **Breeding**: feed two animals their favourite food (wheat for cows and sheep, seeds for chickens, apples for pigs) and they'll have a baby that grows up in a few minutes; animals you've fed are kept and saved with your world instead of wandering off
- **Goats, horses and ducks**: goats live high in the mountains; milk them with a bucket, but hit one (or linger) and it lowers its head and charges, and long drops don't hurt them. Horses roam the plains in herds, each with its own coat, speed and jump. Feed one and climb on with an empty hand: it throws you off until it trusts you. Then a **saddle** (5 leather and an iron ingot) lets you ride it. It goes where you look, gallops when you sprint, jumps fences, and you sneak to get off. Ducks paddle on rivers and swamps with their ducklings in tow, and drop feathers and duck meat to roast. Shorn sheep graze to grow their wool back
- **Pandas, sloths, capybaras and polar bears**: lazy pandas lounge about the forests, sitting down, rolling over and sneezing, and love sugar cane. Sloths creep through forests and swamps at a snail's pace and climb tree trunks to the canopy (falls don't bother them); they like apples. Capybaras gather in groups on river banks and in swamps and float placidly in the water (wheat or sugar cane). Polar bears roam the snow, sometimes with a cub: leave them be and they leave you be, but hit one or get close to a cub and it rears up and swipes. They swim well and eat raw fish
- **Tortoises** plod over desert sand. Run at one or hit it and it pulls into its shell, where blows mostly glance off, until things quieten down
- **Camels, pelicans and seagulls**: camels wander the deserts. Feed one cactus or wheat and climb on until it trusts you, then saddle it: it carries you higher than a horse, slower but steadier, and the goat horn calls camels too. Pelicans stand about on warm beaches, float on the water and dip their pouched bills for fish (raw fish wins them over). Seagulls wheel over the sea, beaches and rivers in noisy flocks, gliding between wing beats. **Crabs** scuttle sideways over the beaches: they pinch back if you hit one, follow kelp, and cook up well (or go into a chowder or curry)
- **Herding**: farm animals follow you while you hold a food they like. A **lead** (string and leather) walks one home: use a fence post to tie it up, use the post again to take the lead back, and pull too hard and it snaps. A charging goat that slams into rock can knock off a **goat horn**, and blowing it brings your horses galloping
- **Animal husbandry**: pigs also eat carrots and potatoes. A **golden carrot** (four gold ingots around a carrot) puts any farm animal in love, or grows a baby up at once. Fill a **trough** with feed (a hay bale counts as nine wheat): it feeds babies that can reach it so they grow faster, and pairs up adults to breed on its own (until 16 of a kind crowd round it)
- **Your ranch**: a **name tag** (paper and string) names an animal: its name floats over it, it's yours for good, and you hear if it dies. Sneak and look at any animal for its card: who owns it, its age (and that it was bred on your ranch), health, whether it's ready to breed, and when its milk, wool or next egg is due. A cow or goat gives one bucket of milk every two minutes. The farm keeps time while you're away: crops and saplings in chunks you left carry on growing when you come back (up to about forty minutes' worth), and kept animals catch up too
- **Boats** (five planks round a stick): use one on water to set it down, use the boat to climb in, and it turns to where you look and rows with forward (about five blocks a second), drifting to a stop when you ease off (running water carries it downstream); it crawls over land, sneak to step out onto the bank, and two good blows break it back into a boat. A boat left behind stays where you left it
- **Rails and minecarts**: **rails** (six iron ingots round a stick make sixteen) lay themselves: each bends to join the rails beside it and slopes up to one a block higher. A **minecart** (five iron ingots) set on a rail and climbed into follows the track round bends and up and down slopes, slowing as it climbs and gathering speed going down; lean forward to push it along. A **booster rail** (gold, a stick and redstone) with a signal (a lever beside it, say) speeds a passing cart on and sets a still one off away from a wall; without a signal it brakes, so a booster at each end of a line makes a station. A cart bumps back off a wall at the end of a line and runs off an open end; two blows break it
- **Finding your way**: hold a **compass** (iron round redstone) and it tells you how far your bed is, or the world spawn if you have none, which way, and whether it's ahead, behind or to which side; in the Scorchlands the needle spins. Hold a **clock** (gold round redstone) for the time of day and the minutes to dusk or dawn. Hold a **map** (paper round a compass) and the land round you shows in the corner from above, 128 blocks across with north up: each column's top block, shaded by the lie of the land, water darker as it deepens, your arrow in the middle pointing the way you look and your bed if it's near; it's drawn live from the loaded world (parchment beyond), so it's always up to date
- **Pens and happiness**: fence animals in (gates, troughs, walls and doors count, up to 33 blocks across) and the pen is their home: they're kept for good, and their card shows the pen and their mood. Animals are happy with room to roam (about ten blocks each), food (a stocked trough, grass to graze or a recent meal), water (a pond, or a trough you've poured a bucket of water into) and a roof over them at night or in the rain; monsters prowling nearby frighten them. A happy pen gives wool, eggs and milk half as fast again and its young grow up sooner; a cramped, hungry or thirsty one won't breed at all
- **Breeding for traits**: every farm animal has its own gifts, shown on its card: a cow's or goat's milk (how soon it's ready again), a hen's laying, a sheep's fleece (how much wool a shearing gives), a pig's litters (twins) and a goat's temper. Young take after one parent or land between the two, now and then better than either, so a herd improves as you breed the best. Watch for a rare black sheep or golden hen
- **Dyes and coloured wool**: poppies make red dye, dandelions yellow, brown mushrooms brown, coal or charcoal black, a cactus in the furnace green and bone meal white; mix red and yellow for orange, red and white for pink, black and white for grey. Dye wool, or dye a sheep and shear it for coloured wool. Lambs take after their parents' fleece (a red ewe and a white ram have pink lambs). Two wool of a colour make three carpets, and eight glass round a dye make eight **stained glass** of that colour (tinted and see-through; like clear glass it breaks to nothing)
- **The henhouse and the dairy**: a **nest** (five wheat) gathers the eggs: hens lay in one within a few blocks they can walk to, and so do your ducks, which lay duck eggs (they cook and bake like hens' eggs). Use the nest to collect them, or set a collector by it. Goats give **goat milk**, which heals as well as cures. A **butter churn** takes milk and, churned by hand, gives butter; a **cheese press** turns a bucket of milk into cheese in five minutes (it ripens while you're away too). Make **cheese sandwiches**, **buttered potatoes** and **pancakes**
- **Herding**: animals find their way round fences and through open gates to the food in your hand, the goat horn or the **shepherd's whistle** (an iron ingot and a stick). Blow the whistle and your animals in earshot come to you; sneak and blow it to send them home to their pens (leave the gate open). A dog of yours runs out to round up the stragglers. Put a lead on one animal and the rest of its herd follows it, and grazing herds stay together
- **Horse gear**: **horse armour** of leather, iron, gold, diamond or dragon scale (seven of the material round a wool) turns some of the harm a horse takes, and dragon scale keeps it safe from fire and lava. Strap a chest onto a horse or camel for **saddlebags**: sneak and use it with an empty hand to open them, and shears cut them off. Sneaking with an empty hand on a horse without bags takes off its armour, then its saddle. Animals on your lead and the horse you're riding come through a portal with you
- **Bees and new crops**: set a **beehive** (planks and wheat) by flowers and bees move in. They buzz between the flowers, make honey over time (even while you're away) for you to take with a bowl, and help crops nearby grow. Bowls of honey settle venom, and with bread make honey bread. Tall grass now and then gives **beetroot seeds** (beetroot makes soup and red dye). A pumpkin breaks into **pumpkin seeds**, whose grown stem sets pumpkins beside it (a harvester picks them). **Scorch peppers**, found in the charred trees, grow only in the Scorchlands, where a hoe turns ash into farmland. A pepper with meat or potatoes in the pot makes **spicy stew**, which halves the harm from fire and lava for three minutes
- **Berries, rice and blue**: pick a ripe berry bush with an empty hand and it grows more; set berries on grass for a bush of your own, and bake berry pie. Rice grows on farmland right next to water: a pot of rice with an egg, meat or vegetables makes fried rice, and rice rolls into sushi. Cornflowers make blue dye, and with it cyan (blue and green) and purple (red and blue) wool and carpets. In a world made before these grew wild, the market stall sells rice, berries and cornflowers
- **Melons, honeycomb and candles**: melon seeds (from the market, or a melon slice) grow a stem that sets melons, like pumpkins. Shears take the comb from a full beehive, and honeycomb and string make candles, a small steady light. Now and then a foal is born **piebald** or **skewbald**, and patterned horses pass their coat on
- **The travelling trader and the fair**: every couple of days a trader comes by for a while by day, walking up the road to your market stall if you've one nearby, or to the stall on the square of a village you're in or near (or else it turns up wherever you are). Visits start in the morning, so each one has its day. It brings a few things the stall doesn't sell, and pays twice the going rate for the goods it wants this visit. Lead an animal of your own up to it to enter it in the fair (three entries a visit): it's judged on its breeding (and its mood and rarity) for a prize in coins and a blue, red or yellow ribbon that shows on its card
- **Ranch machines**: an **auto-shearer** (iron round a chest), fitted with a pair of shears, shears sheep in full fleece within three blocks into a chest beside it. When its shears wear out, fit a new pair (breaking it gives the pair back). A **milking machine** fills empty buckets from a chest beside it with milk from the cows and goats around it. A chest beside a trough keeps it topped up with feed. A **watering can** (iron round a bucket), filled at any water, hurries along the stage a 3×3 patch of crops is at
- **The market and the ledger**: a **market stall** (wool over two sticks and planks) buys what the ranch makes (eggs, milk, butter, cheese, wool, honey, meat, crops and cooked food) for **coins**, and sells name tags, leads, saddles, whistles, golden carrots, horse armour, seeds, rice, berries, cornflowers, bone meal, hives, nests and dyes. Sell a lot of one thing and its price drops, recovering over time, so a varied ranch earns more (wool of every colour counts as one thing); "Sell all" says what the lot will fetch, and the odd part of a coin is kept on account for your next sale. A village's stall works like your own. **Customers**: shelve goods on the stall and by day a cook, a farmhand, a tailor or a neighbour walks up now and then, looks over the shelf, buys what they're after at a quarter over the market's price and leaves the coins in the stall's till (and any empty buckets or bowls). A few come each day while you're away too; collect the till at the stall. A **ranch ledger** (a book and a feather) lists every animal that's yours, in either world, and what your ranch has made
- **Rare finds**: diamonds, golden apples, golden carrots, the ancient sword and diamond gear glint with gold sparkles when dropped, and picking one up plays a chime and shows "Rare find!". Zombies sometimes drop a carrot, potato or iron ingot, and skeletons sometimes drop a worn bow
- Mobs jostle each other and get shoved aside instead of stacking up inside one another
- **Dolphins** play in the open ocean in pods: they swim over to you, leap from the waves and give swimmers near them a burst of speed (feed one a fish and it escorts you). Gentle **manatees** graze in warm rivers, swamps and shallow coasts, drifting up to breathe
- **Wildlife**: foxes (wary of people, hunt chickens), birds that flit between the treetops, fish in any water (they flop and suffocate on land) and whales in the deep ocean (they yield whale oil)
- **Deer** graze the forests in twos and threes (stags carry antlers) and bolt the moment you come near, the whole herd with them, unless you sneak up or hold out an apple. Fed apples they settle and breed like farm animals; they give **venison**, which cooks into a steak
- **Hares** nibble about the meadows, mountains and snowfields (white in the snow) and go everywhere in hops; come near without sneaking and they're off in long zig-zag bounds, too quick for a fox most of the time. Roast hare is a small meal
- **Owls** doze on the treetops by day and wake at night to hoot, turn their heads right round and glide from tree to tree; come close and one's off to another perch. They drop feathers
- **Herons** wade the shallows of rivers, lakes and swamps, standing stock-still until a fish comes by, then stab it up. Come near without sneaking and one flaps off low over the water to fish somewhere quieter. Feathers
- **Fireflies** blink over grass, swamps and riverbanks on warm, dry nights and are gone by morning. Catch one with a glass jar for a **firefly jar**, a soft green-gold light that stands or hangs
- **Pets**: tame dogs with bones and cats with raw fish. Pets follow you, sit on command, are saved with your world, and catch up if you leave them behind. Dogs fight monsters near you; creepers flee from cats
- **Zombies** spawn in darkness, chase you, hit hard, and burn in the morning sun
- **Skeletons** keep their distance and shoot arrows (and burn in daylight); they drop bones
- **Spiders** are fast and climb walls; they only hunt in the dark unless provoked, and drop string
- **Scorpions** scuttle over desert sand by day and night. They leave you alone unless you come close or hit one, then pinch and sting: the venom turns your hearts green and takes one every second and a half (it won't finish you off) and stops you healing until it wears off or you drink milk
- **Husks** stalk the desert unburnt by the sun, **drowned** rise from the water at night, and the odd fast **baby zombie** turns up
- **Rimewalkers** haunt the snowfields at night: frost-crusted dead whose touch chills you through (stiff and slow, then freezing; leather keeps some of it out). They drop rotten flesh and snowballs
- **Bog toads** lurk in swamps after dark: one sits still, then crouches and springs at you in a long arc. Watch for the crouch and step aside. In the water they paddle after you; by day they only bother you up close
- **Shades** walk the dark open country at night: thin hooded shadows that drift after you. They can't abide light: hold up a torch (or any light) and they back away, lamplight withers them, and dawn unmakes them. A shade leaves a **dusk shard**; four glass round one make four **dark glass**, which you see through but light doesn't pass
- **Creepers** sneak up, hiss and explode, blasting holes in the terrain; they drop gunpowder
- Monsters need to see you (they remember you for a few seconds round a corner), ignore creative players, knock you back when they hit, work their way around walls, haunt dark caves at any hour, and groan, rattle or hiss as they approach
- **Difficulty** per world — Peaceful, Easy, Normal or Hard — changeable any time with `/difficulty`
- Original box-model creatures with walk animations, knockback, fall damage, and voxel-light-aware shading

### 🔥 The Scorchlands
A second dimension, under a night that never ends: a burnt forest of charred trees and smouldering stumps on rolling ash hills, open ash wastes with lava lakes and spires of charred stone, embers drifting up and ash sifting down under a huge red moon.
- **Getting there**: each kind of dungeon guardian (Zombie Brute, Bone Archer, Brood Mother) drops its own ember and some **charred stone**. The three embers, a diamond and redstone make an **Ember Core**. Build a ring of charred stone 4 wide and 5 tall (the corners are optional) and use the core on it: the opening fills with a glowing portal. Stand in it for a couple of seconds to cross
- **8:1**: a block in the Scorchlands is eight at home. Going through comes out at the portal on the other side nearest the matching point, or builds one there (on a platform if you'd land over lava or water). Break any part of a frame and its portal goes out. Pets following close by come with you
- Its rules: no beds, water boils away, and dying there sends you home to your spawn point
- **Skeleton knights** carry a sword and a shield that turns blows and arrows from the front; it drops while they swing, and enough battering knocks it aside
- **Watchtowers**: ruined towers of scorched brick stand here and there across the forest and wastes, a lantern burning on top. A cage of skeletons at the foot shoots at you as you climb the ladder inside; up top is the lookout's chest (arrows, ember shards, ingots, food, now and then a bow or a golden apple)
- **Ruined castles**: a broken curtain wall with a gate and corner towers round a keep, holding a knight cage, two chests of loot and the **Knight Captain**, a boss that charges across the room
- **Ash drakes** circle overhead and spit fireballs that set you alight (fire there never harms a block)
- **Cinder wisps**, knots of live embers, drift through the burnt forest and out of the caves. One hangs a few blocks off, then darts in to sear you and set you alight, and drifts back out of reach; two or three blows put it out, and it leaves an **ember shard**
- **Slag brutes**, hunched heaps of cooled slag, lumber over the wastes. Slow (you can walk away) and very hard to hurt, they raise both fists and slam the ground, throwing you clear; they leave lumps of **slag** and sometimes an ember shard
- **Cinder boars** root about the burnt forest in sounders of two or three, a smouldering ridge down their backs. Left be, they're harmless; hit one and the whole sounder charges. They give **cinder pork**, which roasts into the best meat there is; scorch peppers breed them, and penned ones are kept like any farm animal
- **Ember moths** flutter over lava, slag and live ash, harmless; carry a torch or lantern and they gather round your head, lingering a few seconds after you put it away. Catch one with a **glass jar** (three glass make two) for a **moth jar**, a small light that stands or hangs
- **Emberblooms** glow in drifts across the burnt forest floor: they make orange dye, and cinder boars come to them as to peppers
- **Underground**: **ember crystals** glow on the floors of the caves (thick in some, scarce in others) and break into ember shards; veins of **scorched gold ore** run through the rock, richer than at home. Ember shards burn half as long again as coal, make eight torches with a stick, and four make glowstone. Four slag make **slag bricks**, a dark building stone; an ember shard, an iron ingot, two glass panes and charred planks make two **ember lanterns**, which need no oil
- **Cinder vents**: squat cones of scorched stone round a glowing throat of lava stand out on the ash wastes, now and then with a crystal or two at their foot. A ring of black **slag** rims each throat. The wastes are broken up by bare rock and patches of **smouldering ash** that glow faintly in the dark; the burnt forest has bald patches of ash. Castle chests can hold ember shards and scorched gold ore
- **The Scorch Dragon** roosts on a mesa crowned with smouldering spires (your first arrival says which way). It wheels round its roost loosing fire and dives at you; hurt to half, it calls its drakes and comes down low to breathe fire. It's back the next time you come
- **Spoils**: dragon scales (from the dragon, and now and then a drake) make **dragon scale armour**, as strong as diamond and turning a fifth of fire and lava damage per piece; the dragon's fang, a scale and a stick make the **Ember Blade**, which sets what it strikes alight. Castles and spires give **scorched bricks** and charred stone to build with
- **Pets of the Scorchlands**: **cinder hounds** roam the burnt forest in ones and twos. Tame one with bones: fire and lava can't hurt it, it guards you like a dog, and its bite sets monsters alight. The dragon (and, rarely, an ash drake) leaves a **drake egg**: set it down and an **ember whelp** hatches, a little drake that flies at your shoulder and spits fire at monsters. Both follow you through portals
- `/dimension scorchlands` (and `overworld`) to go straight there

### ⚡ Signals
- **Levers** (a stick over cobblestone) stay on or off; **buttons** (one stone) give a one-second pulse; **pressure plates** (two planks) are on while you or a mob stands on them. Levers and buttons go on a wall or a floor. A **daylight sensor** (three glass over planks and redstone) is on while daylight falls on it (not under a roof); use it to turn it round, and it's on in the dark: lamps that light at dusk
- **Signal wire** (redstone dust makes eight) carries a switch's signal along the ground and up or down a step, fading by one a block: 15 blocks from the switch it's spent. Live wire glows
- **Gates** take a signal at their back and give one out of their front, one way only. A **relay** (two wire and redstone over three stone) passes it on after a moment (use it to set the delay, 0.1 to 0.4 s), fresh: the wire after it runs another 15 blocks. An **inverter** (a torch in place of the redstone) gives a signal while it has none; feed its output round to its back and it ticks on and off, a clock. A **gauge** (glass in place of the redstone) reads the chest, furnace, trough or composter at its back and gives a signal as strong as it's full: wire from it runs 1 block for a single item, 15 for a full chest
- A **pusher** (a plank over iron, cobblestone and redstone) shoves the row of blocks in front of it along one when it gets a signal, up to 12, and anyone standing there with them: a hidden door, a lift, a crop-cutter. It pushes the way you look as you set it, up and down too. Torches, flowers and wire in the way break off; bedrock, chests and doors won't budge. It doesn't pull back, but a **gripping pusher** (a pusher and a honeycomb) does: when its signal goes, the block in front of its plate comes back with it
- **Through blocks**: a lever or button set on a plain full block (stone, planks, dirt; not glass, lamps or machines), a plate or sensor on top of one or a gate facing into one charges it (a lever on the floor charges the floor, not the wall beside it), and the wire on its far side carries the signal on at full strength. Live wire on top of a block, or ending against one, charges it more weakly: it still lights the lamp, opens the door or works the pusher beside it, but wire there doesn't take it up again
- A signal lights a **signal lamp** (redstone round a torch), opens **doors** (both halves) and **fence gates**, and a lever by a harvester, collector, auto-shearer or auto-milker pauses it. A powered door still works by hand; it swings when the signal changes

### 🌗 Living environment
- **Weather**: showers come and go: rain (snow where it's cold, nothing over the desert) greys the sky, closes in the fog and drums on the roof; it puts out fires and anyone burning out in the open, keeps the undead from burning and the farmland wet. `/weather clear|rain`
- Sand and gravel fall when nothing holds them up; leaves cut off from their trunk wither (dropping saplings and apples); chips fly off blocks as you dig; hay, wool and beds break a fall
- Full **day/night cycle** (20 min): a gradient sky dome that glows on the sun's side at sunrise and sunset, a sun and a moon, drifting blocky clouds with depth (shaded tops, sides and undersides; they hide the sun and stars behind them) that take the colour of the hour, and a starfield that wheels overhead at night
- Torchlight is warm and moonlight cool; mobs, dropped items, arrows, sign lettering and your hand are all lit by the voxel light where they stand, so nothing glows in a dark cave
- Distance fog that follows your render-distance setting and blends terrain, mobs and items into the horizon; underwater the sky disappears, the view tints blue, darkens with depth and at night, and bubbles rise from you

### 🖥️ Complete game shell
- **Title screen** over a slowly drifting, blurred picture of the world you played last: a **Continue** card with its snapshot, day, time played and a big Play button; **All Worlds** shows every world as a card with its own picture (taken as you play), mode, day and seed, with search and sorting (last played, name, newest, most played); **Create New World** picks the mode from two cards and the difficulty from four buttons, with a dice for a random seed; **About** shows the version, how much storage your worlds use (and whether the browser keeps it safe) and whether the game is ready to play offline. Keyboard (arrows, Enter, Esc; N for a new world, W for all worlds), controller and touch all work throughout
- **Saving is automatic** (IndexedDB) every 10 seconds, when the tab is hidden and on quit: changed chunks, chests, furnaces, campfires and cooking pots, growing crops, player state and inventory (even what's on the cursor), pets and kept animals, items on the ground, and the time of day. Each save is a single transaction, so a crash can't leave a chest and your inventory out of step; a failed save is retried and reported
- A world can only be open in one tab at a time (two copies would save over each other); damaged chunks are regenerated rather than crashing the world, and the browser is asked to keep the saves even when space runs low
- Pause menu with a controls cheat sheet, settings (render distance, FOV, resolution (Auto lowers it while frames are slow and restores it when there's headroom), frame rate limit, brightness, master + per-category volume, view bobbing, crosshair style, GUI scale, FPS counter, coordinates (where you are and which way you face, in the corner), fullscreen, mouse sensitivity, invert Y, sneak held or toggled, raw mouse input (no system acceleration, where the browser offers it; a stray jump in mouse movement is ignored either way), vibration when hurt (a controller, or an Android phone), rebindable keys, a mouse's middle and side buttons bindable too (and the back button can't leave the page mid-game) — applied live), death screen, loading screen
- Worlds can be renamed, duplicated, deleted, exported and imported (a .json file you can back up or share) and copy-seed; chat with Tab completion and `/summon`
- **Gamepad** and **touch** controls, both covering gameplay, menus and inventories; inventories also work from the keyboard alone, with named slots for screen readers
- HUD: hotbar with icons & durability bars, pixel-art hearts / hunger / air bubbles, crosshair, block-break cracks and selection outline, damage and low-health vignette
- First-person held item (or a bare, sleeved arm) with walk bob, swing and equip animations, lit by the surrounding light; flat items have a pixel of depth, food comes up to your mouth with a bite in step with each chew (and crumbs), and drinks tip up
- **F3 debug overlay**: FPS, position, chunk, biome, light levels, draw calls, triangle count
- **Chat & command console**: `/tp`, `/time set`, `/give`, `/setblock`, `/fill`, `/gamemode`, `/seed`, `/heal`, `/rd`, and more

### 🎨 100% procedural assets
- Every block, item, and tool texture is **pixel art drawn by code** into a texture array at startup (mipmap-safe, no bleeding)
- Inventory icons are rendered as tiny isometric cubes from the same tiles
- All sound effects — digging, footsteps per material, hurt (by cause), eating, doors, chests, splashes, UI clicks — are **synthesized live with WebAudio**. The game loads no image or sound files at all.
- Sounds are positional: they fade with distance and pan left/right; a limiter keeps a burst of explosions from clipping, and repeated sounds are throttled. Ambience: fires crackle, lava pops, caves drone, crickets sing on clear nights, and your heart pounds at low health. Audio pauses in a background tab.
- **Music**: now and then a short generative piece drifts in — a soft pad and a wandering pentatonic melody through a long echo; brighter by day, darker at night, low and sparse in caves, and it fades out for boss fights (own volume slider)
- Caves echo; your own block sounds (breaking, placing, doors, buckets) come from the block you're working on; flint and steel, shears, arrows landing, drawing a bow, dropping items, swimming strokes and lava buckets all have their own sounds

---

## Controls

| Input | Action |
| --- | --- |
| **W A S D** | Move |
| **Mouse** | Look |
| **Left click** | Mine block / attack |
| **Right click** | Place block / use (crafting table, furnace) / eat |
| **Space** | Jump / swim up (double-tap in creative: toggle flight) |
| **Ctrl** (either side) / double-tap **W** | Sprint (underwater: swim fast where you look) |
| **Shift** (either side) | Sneak (you won't fall off edges) / fly down / dive |
| **1–9 / mouse wheel** | Select hotbar slot |
| **E** | Inventory (creative: item palette) |
| **Q** | Drop held item (Ctrl+Q: whole stack) |
| **Middle click** / **R** | Pick block |
| **T** or **/** | Chat / command console |
| **F1** | Hide HUD |
| **F2** | Save a screenshot |
| **F3** | Debug overlay |
| **F5** | Change view: first person, from behind, from in front (you in your armour, holding what you hold) |
| **Esc** | Pause |

All keys can be rebound in **Settings → Controls**. **Gamepads** and **touch screens** are supported too (menus and inventories included). Full details in [docs/CONTROLS.md](docs/CONTROLS.md).

## Commands

```
/help                       list commands
/tp <x> <y> <z>             teleport (~ is where you are: /tp ~ ~20 ~)
/time set <day|noon|sunset|night|midnight|0..1>
/give <item> [count]        e.g. /give diamond_pickaxe
/summon <mob> [x y z]       e.g. /summon camel, /summon owl ~ ~5 ~
/setblock <x y z> <block> [meta]
/fill <x1 y1 z1> <x2 y2 z2> <block> [hollow|outline|keep|replace <block>]   (up to 32,768 blocks; water and lava too)
/gamemode <survival|creative>
/difficulty <peaceful|easy|normal|hard>
/seed  /spawn  /kill  /heal  /clear
/rd <2-16>                  render distance
/weather <clear|rain> [s]   start or stop a shower
/dimension <overworld|scorchlands>
```

---

## Browser support

BlockVerse runs in any current desktop or mobile browser with **WebGL 2**: Chrome, Edge, Firefox and Safari (15.4+), including on Chromebooks, Android phones, iPhones and iPads. If the page says WebGL 2 is missing, turn on hardware acceleration in the browser's settings. Worlds are kept in the browser's IndexedDB storage, so private/incognito windows may not be able to save; use **Export** on the world list to back a world up to a file.

On phones and tablets you can use the browser's **Add to Home Screen** to launch BlockVerse full screen like an app; in the browser, the ⛶ button goes full screen (and turns an Android phone sideways). On iPhones, where pages can't go full screen, the game says once how to add it to the Home Screen.

BlockVerse is an installable app (PWA): Chrome and Edge on Chromebooks, Windows, Mac and Android offer **Install app** on the title screen. After the first visit it **plays offline** too. The installed app opens world files (`.json` exports) from a Chromebook's Files app via *Open with*, has a **Continue** shortcut (right-click or long-press its icon) that goes straight back into your last world, and brings its window forward instead of opening a second copy. When a new version is out, the title screen offers **Update now**; a game in progress is never swapped out from under you.

> **Back up worlds you care about.** Browsers can clear a site's storage: Safari (on iPhone, iPad and Mac) deletes it for sites you haven't opened in about a week, and a home-screen app on iOS keeps its worlds separately from the same site in a Safari tab. **Export** a world now and then (it downloads one small file) and **Import** it to bring it back.

## Running locally

Requirements: Node.js 20.19+ or 22.12+.

```bash
git clone https://github.com/awest813/blockverse.git
cd blockverse
npm install
npm run dev       # dev server at http://localhost:5173
npm run build     # production build into dist/
npm run preview   # serve the production build
```

## Deploying to GitHub Pages

The `main` branch auto-deploys to GitHub Pages via [GitHub Actions](.github/workflows/deploy.yml); pull requests get a build check without deploying.

To host your own copy from a fork:

1. Fork the repository.
2. In the fork, open **Settings → Pages** and set **Source** to **GitHub Actions**.
3. Push to `main` (or run the workflow from the **Actions** tab). The game is published at `https://<your-user>.github.io/<repo-name>/`.

The build uses relative paths, so it works under any repository name or a custom domain without changes. The only hard-coded addresses are the link-preview tags (`og:url`, `og:image`) in `index.html`; point them at your own site if you want link previews to use it.

## Architecture

```
src/
├── main.js            app shell: menus <-> game lifecycle
├── game.js            Game: loop, camera, day cycle, input wiring, saving
├── core/              constants, seeded RNG, gradient noise, input, AABB physics
├── blocks/            block registry (hardness, tools, drops, light, render kind)
├── items/             item registry, crafting recipes, smelting, furnace logic
├── world/             chunks, streaming world, worker pool, worldgen (and the
│                      Scorchlands' scorchgen), dimensions, portals, lighting, raycast
├── workers/           terrain-generation web worker
├── render/            procedural textures, texture-array atlas, chunk mesher (AO +
│                      smooth light), GLSL3 chunk materials, sky, block highlight
├── player/            player physics/stats/inventory, block interaction
├── entities/          item drops, animals, monsters, bosses, projectiles, AI, spawners
├── ui/                HUD, container screens, chat/commands, menu screens
├── audio/             WebAudio sound synthesis
└── save/              IndexedDB world/chunk/player persistence, settings, one-tab world lock
```

Key design points (full write-up in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)):

- **Chunks** store blocks as flat `Uint16Array`s with column-contiguous layout; meshes rebuild incrementally with a per-frame time budget, nearest-first and favouring the chunks you're looking towards (the budget triples behind the loading screen).
- **Terrain workers**: a pool of Web Workers generates raw chunk data off-thread and transfers it back zero-copy. Decorations that cross chunk borders (trees) are re-derived deterministically by every chunk they touch, so there are no seams.
- **Lighting** is the classic two-queue BFS: light removal enqueues re-fill sources; skylight propagates downward loss-free at level 15. All updates cross chunk borders.
- **Meshing** emits per-vertex sky/block light with ambient-occlusion, flipping quad diagonals to avoid AO anisotropy; leaves/glass render alpha-tested in the opaque pass, water alpha-blends with a lowered surface.
- **Textures** live in a `DataArrayTexture` (one layer per tile), which makes mipmapping safe — no atlas bleeding at distance.
- **Saves**: only chunks you actually modified are written; everything else regenerates from the seed.

## Performance notes

- Render distance is configurable (2–16 chunks). The default 8 gives ~300–600 draw calls and a few hundred thousand triangles depending on terrain.
- Heavy work (generation) is off-thread; lighting and meshing are time-sliced on the main thread with a per-frame budget. The mesher works from a padded copy of the chunk and its borders (about 3 ms a chunk), reads only up to each column's highest block, skips buried blocks, and reuses its typed-array buffers; light init only scans up to the chunk's tallest block. Faces lit and tinted alike at every corner merge with matching neighbours into larger quads (greedy meshing: about a quarter fewer terrain triangles, looking the same). Cave culling leaves out the sections the camera can't see into (a walk through 16-high sections, joined only where open space links their sides): about a third fewer triangles from the surface, half or more underground. A mob's boxes that never move are merged into one mesh, so a herd costs a few draw calls an animal rather than a dozen. Chunks changed by the world itself (grass spreading, crops and saplings growing, farm machines) are rebuilt after a short wait and one a frame, so they never stack up into a hitch.
- If the tab is hidden, a worker-driven ticker keeps furnaces smelting and crops growing (browsers throttle hidden-tab timers); you, the mobs and the clock wait, so nothing can happen to you behind the pause menu.

## Roadmap

Ideas that would fit the engine as it stands:

- Flowing water & lava simulation
- Comparators and signal strength read from chests
- More structures (strongholds) via the deterministic feature system; villagers, trading and the rest of docs/VILLAGE_PLAN.md
- Multiplayer over WebRTC
- Height-4096 worlds with cubic chunks

Contributions are welcome — the codebase is dependency-light (three.js + Vite only) and every module is documented.

## License & IP

- Code: [MIT](LICENSE).
- All textures, models, and sounds are procedurally generated originals created for this project, and are covered by the same MIT license.
- BlockVerse is an original work inspired by the voxel-sandbox genre. It is **not** affiliated with, endorsed by, or connected to Mojang, Microsoft, or *Minecraft*. No assets, code, or other material from *Minecraft* are used.

## Chromebooks and low-end laptops

- **Auto resolution** starts at 1× on machines with few cores or little memory and adapts to the frame rate; a 30 FPS limit saves battery
- First run on such a machine uses a render distance of 6
- Two-finger touchpad scrolling steps the hotbar smoothly (a mouse wheel notch is still one slot)
- **Pick block** has a key (R) as well as middle click; screenshot, debug and hide-HUD are rebindable, since F-keys need Search + the top row
- The top-row Back / Forward keys don't navigate away mid-game; the Search key can't be bound (it opens the launcher)
- Install it from the title screen (**Install app**): it gets its own window and shelf icon, plays offline, opens exported worlds from the Files app, and has a *Continue* shortcut on its icon
- The screen stays awake while you play (and may sleep again on a menu); folded into a tablet, a touch or stylus tap brings up the touch controls, and a touchpad click puts them away

