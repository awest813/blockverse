# BlockVerse gap list

Collected from audits of biomes, mobs, hostile mobs, crafting, survival
mechanics, swimming and the in-game + launcher UI. `[x]` = done,
`[ ]` = open. Roughly most important first within each section.

## UI / UX
- [x] **Touch: containers couldn't be closed** — every container window has a ✕ (44px on touch), and a tap outside closes on touch
- [x] Phones: HUD never shrinks below 85% on touch; thumb buttons are 44px+ (menus still use the auto GUI scale)
- [x] Settings panel no longer clipped on short screens
- [x] Debug overlay and chat no longer overlap in touch mode
- [x] Inventory / recipe-book hints follow key bindings and input type (touch, gamepad); loading tips use real bindings
- [x] Ctrl+W mid-game: the world saves and the browser asks before leaving (sprint stays on Ctrl)
- [x] Empty world list leads with a big Create New World button
- [x] Esc from in-game Settings returns to the pause menu
- [x] Chat and toasts fade behind menus and containers
- [x] Keybind conflicts say what they clash with, inline
- [x] Death screen: readable title, "Save & Quit to Title" like the pause menu
- [x] Focus rings for creative tabs, recipes, slots; reduced motion covers pulses and toasts
- [x] Furnace flame is a pixel icon (touch glyphs still ▦ / …)
- [x] Volume sliders for blocks / creatures / player & menus, brightness, view bobbing, F2 screenshots
- [x] Crosshair options (plus, big plus, dot, off)
- [x] World list search and sort, duplicate, export/import (.json), copy seed
- [x] Chat: Tab completes commands, items and mobs (with hints); /summon; a Send button on touch
- [x] Loading screen: Cancel button, and a note when it's taking a while

## Crafting & items
- [x] Shift-click craft output duplicated items when the inventory was nearly full
- [x] Shift-click furnace output lost/duplicated the remainder
- [x] Torches accept charcoal
- [x] Mossy cobblestone recipe used an unobtainable item (now cobble + seeds); clay block recipe
- [x] Recipe book counts mixed plank types (2 oak + 2 birch = table)
- [x] Smelting guide auto-fuel no longer burns coal blocks / chests / bookshelves
- [x] Ice can be collected with a pickaxe (broken any other way it melts to water)
- [x] Bone meal on grass grows tall grass and flowers
- [x] Obsidian (pour water onto lava, or lava next to water); snowballs from snow, snowy grass and snow layers → snow blocks
- [x] Shears: shear sheep (fleece regrows), snip leaves / tall grass / dead bushes whole
- [x] Buckets: scoop and pour water and lava, milk cows (milk puts out fire)
- [x] Flint and steel (fire that burns out; lights TNT and campfires), fishing rod (cast, wait for the bite, reel in)
- [x] Ladders (climbable), oak doors (two-high, open/close), fences (connect, 1.5 high), oak/cobblestone/stone-brick slabs (two make a block; walk up them)
- [x] Stairs (oak, cobblestone, stone brick; upside-down too), glass panes (connect), fence gates (open/close), signs (standing or on walls, editable text)
- [x] Sugar cane and cactus grow (up to 3 tall) near the player
- [x] Tool repair: two worn tools of a kind mend into one (+5% bonus)

## Mobs & animals
- [x] **Dolphins** (ocean pods, follow swimmers, leap, speed boost; feed fish to escort you)
- [x] **Manatees** (warm rivers/swamps/coasts, surface to breathe; feed wheat or sugar cane)
- [x] Fed farm animals are kept: stashed when far away, saved with the world
- [x] Breeding: wheat (cow, sheep), seeds (chicken), apple (pig) → babies that grow up
- [x] Land mobs climb out of water at banks instead of bobbing forever
- [x] Swimmers and birds turn away from walls
- [x] Melee hits pets only while sneaking
- [x] Passive animals make (quiet) sounds; dolphins click, whales sing
- [x] Birds roost on the ground at night
- [x] Whales drop whale oil (long-burning fuel, torches, hanging or standing lanterns) — no meat: they're not a food source
- [x] Mobs push each other apart, and the player shoves through them
- [x] Sheep shearing / wool regrowth
- [x] Milk
- [x] Eggs: hens lay them; throw them (sometimes a chick hatches), or bake pumpkin pie (pumpkin + sugar + egg); snowballs throw too

## Hostile mobs
- [x] No melee hits through block corners (line of sight required)
- [x] No spawning on tree canopies
- [x] A lit creeper fuse ignores creative players
- [x] Zombies/skeletons don't burn while standing in water
- [x] Skeletons lead moving targets
- [x] Hostile cap scales with difficulty (easy 5 / normal 8 / hard 12)
- [x] Burning mobs show flames; burning zombies set you alight
- [x] Undead burning in the sun head for shade
- [x] Husks (desert, sun-proof, hits make you hungry), drowned (swim after you, spawn in water at night, zombies drown into them), baby zombies (fast)
- [x] Rimewalkers (snowy biomes at night, hits chill you), bog toads (swamps at night, crouch-and-leap ambushers)
- [x] Arrows slow right down in water

## Survival mechanics
- [x] Starvation floor by difficulty (easy 5 hearts, normal ½, hard none)
- [x] Peaceful regenerates health and hunger
- [x] Respawn resets exhaustion / regen / air timers
- [x] No sprint hunger drain in shallow water
- [x] Burning state: lava sets you on fire, water/milk put it out, flames on screen
- [x] Eating and drinking take time (hold use; touch: one tap), and slow you down
- [x] Per-food saturation (cooked meat keeps you full longest); rotten flesh and raw chicken can upset your stomach
- [x] Mining is slower underwater and in mid-air

## Swimming
- [x] Sprint-swimming in the look direction (dive/climb with pitch)
- [x] Sneak to dive faster; hop out at ledges
- [x] Sneak edge-guard no longer applies underwater
- [x] Dolphin's grace speed boost
- [x] Bubbles rise while underwater; water darkens with depth and at night
- [x] Sound muffles underwater, with a low hum

## Biomes & world generation
(new decoration needs a generator version bump so existing worlds don't seam)
- [x] (gen v4) Decoration per 8×8 quadrant with per-feature biome checks: trees and grass along rivers, no flowers on sand
- [x] (gen v5) Kelp forests and seagrass in oceans and rivers
- [x] (gen v6) Shipwrecks with cargo chests
- [x] (gen v6) Ocean ruins: broken stone-brick walls with a chest
- [x] (gen v4) Sugar cane grows wherever low ground touches water
- [x] (gen v4) Sparse spruce on the tundra, mossy boulders on mountains/tundra, more mountain spruce, more desert dead bushes
- [x] (gen v5) Shallow swamp pools with lily pads and seagrass
- [x] (gen v5) Lava floods the deepest caves; snow layers on the tundra, snowfields on high peaks
- [x] (gen v6) Desert wells
- [x] (gen v6) Fossils of bone blocks buried under deserts and swamps (bone blocks craft from bone meal)

## Rendering & audio
- [x] Fog colour converted to the screen's colour space (it was darker than the sky, near-black at night)
- [x] Mobs, drops, arrows, sign text and the hand lit with the terrain's light curve (they glowed at night)
- [x] Scene fog for mobs, items and particles; no sky, sun or clouds underwater
- [x] Gradient sky dome with a dusk glow on the sun's side; warm torchlight, cool moonlight; stars wheel; clouds tinted by time of day, fading at the edge
- [x] East/west block faces were mirrored
- [x] Transparent texels no longer darken leaf/flower/glass edges in the distance
- [x] Dirty-chunk queue drops unloaded chunks; light queue sorted once a frame; chunk work keeps a budget on slow frames
- [x] Audio: limiter, positional falloff and stereo panning, per-sound throttles, background-tab suspend, ambience (fire, lava, caves, crickets, heartbeat), door/chest/sizzle/burp sounds
- [x] Mesher reads the 3×3 neighbour chunks directly with precomputed offsets (same output, ~2× faster rebuilds)
- [x] Mob part boxes share geometry by size; the boxes a mob never moves or recolours merge into one vertex-coloured mesh (mob draw calls 234 → 96)
- [x] Greedy meshing (~25% fewer terrain triangles); chunk changes the world makes itself rebuild lazily, one a frame
- [x] Slabs, stairs and other shaped blocks get smooth per-corner light from the cells around them
- [x] Water drifts gently (animated texture)

## Beds
- [x] A low bed on legs (frame, blanket, sheet, pillow, head and foot boards), its foot toward whoever sets it down: the old full-block bed drew its pillow at the +z end whichever way it faced, with the foot texture on the pillow end three times in four; held and dropped beds are low too, and it has a tooltip
- [x] Sleeping: close by (within 3 blocks: setting the respawn point still works from further), not mounted, not in a bed a villager's in; "Respawn point set" only when it changes; you wake standing at the bed, and a rainy night clears by morning
- [x] Breaking your own bed says at once that you'll wake at the world spawn (it used to tell you after you died); no monsters spawn on beds
- [x] Village beds (generator 13) face into the room, heads to the back wall; villagers lie on them the way the bed lies, head on the pillow, feet over the foot

## Saving & stability
- [x] Furnace, chest and campfire changes mark their chunk for saving (taking items out could duplicate them after a reload)
- [x] Chunks and the world entry save in one transaction; a failed save is retried and reported
- [x] Saves when the tab is hidden (phones close background tabs without warning)
- [x] Items on the cursor or in the crafting grid are saved with the inventory
- [x] Items on the ground (your things after a death) are saved and come back
- [x] A world saved on the death screen loads with you respawned (it used to soft-lock)
- [x] One renderer for the page: quitting and loading worlds no longer leaks GPU textures; the block highlight and particles are freed
- [x] A hidden tab keeps furnaces, crops and the like going but stops drawing (the player, mobs and the clock wait)
- [x] Natural cane/cactus growth no longer makes untouched chunks save
- [x] Doors and gates won't shut on you; ladders, signs and torches fall with their support (and in explosions)
- [x] Only changed chunks (and ones with growing/burning/smelting things) are written each save — loaded saved chunks used to be rewritten every 20 s
- [x] Chunks unloaded before they were saved wait in memory and go out with the next save (it used to be a separate, unchecked write)
- [x] Save & Quit waits for the save ("Saving world…") and reports a failure; a "Saving…" note shows during autosaves
- [x] One tab per world (Web Locks); rename/delete refuse while it's open elsewhere
- [x] Damaged chunks regenerate, unknown or broken item stacks are dropped, a bad saved position falls back to the spawn point; imports are checked chunk by chunk; export errors are reported

## Chromebooks
- [x] Resolution setting (Auto / Full / 75% / 50%); Auto steps down under 75% of the target frame rate and back up with headroom; starts at 1× on low-end hardware
- [x] Frame rate limit (Off / 60 / 30)
- [x] First run on low-end hardware (≤4 cores or ≤4 GB) defaults to render distance 6
- [x] Touchpad scroll accumulates (~60px per hotbar step); sideways swipes ignored
- [x] Pick block key (R) for touchpads without a middle button; screenshot rebindable
- [x] Search/Meta keys can't be bound; top-row Back/Forward suppressed in game
- [x] ChromeOS hints: Search + top row for F-keys, two-finger click, Ctrl+Space layout switching


## Playthrough findings (newcomer, min-maxer, builder, chaos)
- [x] Dying with the inventory open left the window on the death screen and lost the cursor stack — it now closes first, so everything drops
- [x] Autosave counted game time (capped per frame), so a slow device saved every minute or more; it's wall-clock now (every 10 s, 3 s after a chunk unloads)
- [x] Saves also on `pagehide`
- [x] Thumb controls bled through the pause/settings/death screens (and sat under "Done"); hidden behind menus, restored on resume; hotbar and bars recede
- [x] "Inventory & crafting" hint ran off the screen at a large GUI scale on laptops (horizontal scroll); it moves above the hotbar when room is tight
- Checked, no problems: create → play → craft by clicking → die → respawn → reload; furnace/chest/cursor/bucket/drop/explosion item conservation; save mid-smelt; 961-block build identical after reload and after export → delete → import; resize, tab hide/show, key mashing, repeated quit/play

## Dungeon mini bosses
- [x] Zombie Brute / Bone Archer / Brood Mother guard zombie / skeleton / spider dungeons (buried cages only — not surface temples); woken at runtime, so every existing world gets them without a generator change
- [x] Boss health bar (name + bar, top centre; moves under the touch buttons on phones)
- [x] Special attacks: telegraphed ground slam, three-arrow volley + kick, spiderling waves at 75/50/25% health (spiderlings drop nothing)
- [x] Knockback resistance, difficulty-scaled health, leashed to their room, despawn past 64 blocks and return at full health; never in Peaceful or for creative players
- [x] The cage remembers 'awake' / 'defeated' (saved with the chunk); guaranteed loot; roar on waking, fanfare on defeat; death messages; /summon support

## Audio pass 2
- [x] Generative music (day / night / cave moods, fades for boss fights, Music slider; nothing while muted)
- [x] Cave echo (feedback-delay send, faded in when there's no sky above you)
- [x] Block sounds positioned at the targeted block (panning)
- [x] New sounds: ignite (flint and steel), shear, arrow thunk, bow draw, item drop, swim strokes, lava bucket gloop; lava meeting water sizzles instead of splashing
- [x] Muted volume builds no audio nodes


## Farming, automation and husbandry
- [x] Carrots and potatoes (4 growth stages each, replanted from the vegetable); baked potato; golden carrot; hay bale (9 wheat, reversible)
- [x] Sprinkler (crops within 4 blocks grow ~3.5× faster), harvester (reaps ripe crops, replants, fills an adjacent chest), collector (vacuums drops into an adjacent chest), composter (scraps → bone meal); all saved with the chunk
- [x] Trough: holds feed (a hay bale goes in as 9 wheat), grows babies and pairs up adults within 6 blocks
- [x] Pigs eat carrots/potatoes; a golden carrot breeds any farm animal or grows a baby up at once
- [x] Aiming a vegetable at farmland plants it instead of eating it, even when hungry
- [x] Rare loot: glinting drops plus a pickup chime and label; rare zombie (carrot, potato, iron) and skeleton (worn bow) drops; chests in newly generated worlds (generator v8) can hold carrots, potatoes and golden carrots. Older worlds' generation is unchanged
- [x] Audit: a hay bale only goes into a trough with room for all nine wheat (a nearly full trough used to take part of it for free)
- [x] Audit: picking your own thrown, dropped or death-pile diamonds back up isn't announced as a rare find (saved with the drop)
- [x] Audit: a new sprinkler hurries crops already growing, not just their next stage; a harvester with no chest leaves crops where they grew instead of inside the block above it
- [x] Audit: a trough stops pairing animals once 16 of a kind crowd round it; food a trough or composter won't take says why instead of doing nothing

## Playthroughs 2 (10 runs: 3 newcomer, 3 min-maxer, 2 builder, 2 chaos)
- [x] New farming tips: carrots & potatoes, hay & troughs, farm machines (the old Farming tip only mentioned seeds)
- [x] Offering an animal the wrong food says what it eats ("Pigs eat apple, carrot or potato") instead of doing nothing
- [x] A trough only feeds animals that can walk to it: it used to reach through a fence and make wild animals outside the pen "kept"
- [x] The crowding limit counts the whole pen and caps the pairs fed per round, so a pen holds at 16 of a kind (one round could pair 7 couples and overshoot to 21)
- Checked, no problems: item conservation through harvester (chest full), collector (chest full, worn tools), trough (break, explosion), composter (~10.7 wheat per bone meal); owned drops across reload; boss loot, rare-find announcement and "stays beaten" across reload; generator-8 chests (19 loaded: 9 carrot, 9 potato, 1 golden carrot stacks); pens cap at the crowding limit; a 192-crop farm identical after save & quit and export → delete → import, and still harvesting; a 13-animal ranch grew to 60 and every animal came back after unloading and reloading; every item used on every new block and 1200 random actions without an error or an inconsistent state; tab hide/show, four viewports, 200 random taps, 300 random keys, five quick quit/plays on a phone

## Goats, horses, ducks (and sheep)
- [x] Goat (mountains, snowy tundra; rocky ground): milkable, leaps about, ignores drops up to 9 blocks; hit one and it charges (telegraphed head-down wind-up, knockback, 2 damage), and now and then one charges anyway. Leather and mutton
- [x] Horse (plains, birch forest; herds of 2-3): six coats, its own top speed (7.5-11 m/s) and jump (1.5-2.6 blocks). Feeding calms it; climbing on with an empty hand gives it a chance to trust you (thrown off otherwise, calmer next time). Saddle (5 leather + iron ingot) to ride: it faces where you look, sprint to gallop, jump, sneak to get off; no squeezing under low roofs with a rider; your horse isn't a target from the saddle or without a sneak. Golden apples/carrots breed tamed horses; foals grow on wheat, apples and hay. Coat, gifts, owner and saddle saved
- [x] Duck (rivers, swamps, plains; flocks): float half-under the surface, walk into water instead of turning back; drakes and hens look different (saved); feathers and raw duck, roast duck from a furnace or campfire
- [x] Farm babies of every kind follow a grown-up of their kind
- [x] Sheep: a shorn sheep grazes (grass to dirt) and grows its wool back at once
- [x] Tips for wild horses and goats; quack, bleat, whinny and hoofbeat sounds; touch/gamepad sneak toggles are let go when you get off a horse

## Animals audit: mechanics and tools
- [x] Baby animals growing up against a fence were popped on top of it by the collision fix-up and walked out of the pen (1 animal in ~4 twenty-minute ranch runs); a grown-up now slides sideways into room, or waits a moment. 6/6 traced runs, no escapes
- [x] Feeding a horse a hay bale did nothing (wrong id); horses list what they eat when offered the wrong food
- [x] Every horse clears a fence (jump 1.8-2.7 blocks; older saves are raised); goat leaps (1.4) don't clear fences
- [x] A saddled horse of yours can be mounted with anything but food in hand; no climbing on without headroom (a rider's head would push the horse up through a low roof)
- [x] Luring: farm animals follow a player holding a food they like (within 10 blocks)
- [x] Lead (2 from 3 string + leather): lead a farm animal (not pets or monsters), tie it to a fence post, take the lead back from the post, snaps past 12 blocks or if the post goes; drawn as a rope; ties are saved; climbing onto a leashed horse gives the lead back
- [x] Goat horn: knocked off a goat charging into rock (the goat shows it, saved); blowing it calls your horses within 64 blocks
- [x] Audit: dungeon bosses had a `leash()` method (stay near the cage) that collided with the new lead code: every frame of a boss fight threw, which stalled the game loop (the music never faded). Renamed to `stayHome()`; a check now runs a boss beside the lead code
- [x] Audit: riding a horse off a cliff hurts the rider too; a lead doesn't snap when its fence post's chunk isn't loaded; ropes take the light around them (dark at night); only goats spawn on bare mountain stone; no placing a solid block inside an animal (it was squeezed out upward); a horse called by a horn keeps cantering until it reaches you
- [x] Audit: "every horse clears a fence" only held at a gallop; jump raised to 2.1-2.9 blocks so it holds at a trot too (older saves raised). A lead now pulls an animal along at the holder's pace (a sprint used to snap it: the tug was overwritten by the animal's own steering). A horse that comes when called waits for you for 20 seconds
- [x] Audit (horses and camels): a horse called with the horn and then ridden stayed at a 3 m/s canter (the call's hurry was never cleared), and kept its call speed when fleeing afterwards; climbing on now cancels a call, a whistle and a lead's pull. Dying in the saddle left the horse rider-tall and at riding pace. A ridden camel (3.1 high) couldn't fit a 3-high portal: ridden height is capped at 2.95. Bred camels got a horse's gallop and health limits. The horn counted tied-up horses as coming. Sneak-using a saddled horse with a block or tool in hand took its gear off
- [x] Audit (farm animals): a sheep taken from a village flock (led or lured out) could never breed (its flock's Infinity cooldown came with it, and saves kept it); a name tag on a flock sheep now makes it yours, rather than leaving it to vanish with the village; a flock sheep saved in the second after shearing or dyeing came back as a copy; shorn sheep regrow their wool while stashed; kept pelicans laid duck eggs; an unhappy animal ate a golden carrot for nothing; inspect cards say "Breeds with its flock" instead of "Infinity min"
- [x] Audit (pets and wild): a pet catching up to you could be dropped off a bridge into lava (now only onto solid ground with room); a polar bear on your lead, or one of yours, mauled you when its cub was near; foxes bit chickens through floors and ceilings; "Polarbears eat raw fish" now says polar bears; a tamed cinder hound herds to the whistle like a dog; herds and camel groups no longer spawn past the animal caps, and your own camels don't keep wild ones out of the desert

## UI/UX pass 3 (laptop, Chromebook 125%, 1024x600, phone)
- [x] Automatic tour of every screen on four devices with layout checks (sideways scroll, clipped text, off-screen controls, tap-target sizes): laptop, Chromebook and 1024x600 clean
- [x] Phones: Auto GUI scale shrank every menu to 60% to fit the inventory; menus that need less room (title, world list, pause, death, dialogs) now grow back toward full size (per-screen fit, re-fitted when content changes or the window resizes)
- [x] Touch screens: buttons at least ~36px, settings toggles/tabs ~30px with spaced rows, enlarged tap areas for recipe-book tabs and "copy seed" (coarse-pointer media query, so the title screen gets it too); taller chat box
- [x] "Saving…" covered the touch Pause button; it sits below the top buttons on touch
- [x] Tooltips (items and recipes) say what the less obvious things are for: lead, goat horn, saddle, golden carrot, bone meal, seeds, carrots, potatoes, shears, bucket, hay bale, trough, composter, sprinkler, harvester, collector

## Title screen
- [x] Play is the big green button, beside Create New World; the selected world's actions (Rename, Duplicate, Export, Delete) on their own row, then Import and Settings (seven small buttons used to wrap 3/3/1 on a phone)
- [x] Long world names are cut short with "…" (full name on hover) instead of running under the play button and out of the list; accents aren't clipped; world details wrap
- [x] Search box, sort menu and list line up (460px)
- [x] The footer sits under the buttons instead of pinned to the window's foot (it covered the list on 1024x600 and touched the buttons on a phone)
- [x] A rotating splash line under the title ("Now with horses!", "Mind the goat!"…), with a gentle pulse that respects reduced motion
- Checked: no worlds / one / eight with search and no-match; laptop, Chromebook, 1024x600, landscape and portrait phone; keyboard focus lands on Create (no worlds) or the selected world

## The Scorchlands: 100 scripted playthroughs
A bot played new worlds from the first tree to the dragon and home (95 runs: 91 complete, the rest stopped by the bot's own aim or the batch's time limit; no game errors)
- [x] Castle gates stood over 2-5 block drops (5 of 15 castles): a causeway now runs from the gate to the land, and rubble stays off the way to the keep
- [x] The roost's stair ended in mid-air: it now goes down the side where the land meets it
- [x] Burning was the second-biggest source of damage (no water to put it out there): fireballs burn for a second; knights, the Knight Captain and the dragon hit a little softer
- [x] Dying in the Scorchlands, or reloading on its death screen, wakes you at home by your bed; arrivals never land inside a castle, the roost or a build

## The Scorchlands: more to find (Scorchlands version 3)
An audit tour (burnt forest, wastes, lava lakes, a castle, the roost, the caves) found the caves pitch black and empty, the wastes a flat grey with little to break them up, and the monsters mostly the overworld's
- [x] Ember crystals glow on cave floors (some caves glitter, others have few) and break into ember shards; scorched gold ore veins the rock (about 13 a chunk)
- [x] Ember shards: furnace fuel (120 s, coal is 80), eight torches with a stick, four make glowstone
- [x] Cinder vents on the ash wastes: a cone of scorched stone flecked with charred stone round a throat of lava, sometimes with crystals at the foot
- [x] Cinder wisps, the Scorchlands' own monster (a quarter of its monster spawns, taken from the zombies, skeletons and spiders): circles at a distance, darts in to sear and set you alight (a 1.5 s burn, like a fireball's), retreats; frail; drops ember shards
- [x] The ground: the wastes get outcrops of bare rock and patches of smouldering ash (faint light 6, tills like ash); the forest floor bald patches of ash
- [x] Castle chests (version 3 castles only) can hold ember shards and scorched gold ore
- [x] Watchtowers between the castles (about one in 35 chunks): a 5x5 shaft of scorched brick 12-16 tall with arrow slits, a ladder up the inside, a platform with broken battlements, a lantern and a chest on top, and a skeleton cage at the foot (two archers at most, not a dungeon's four); trees, spires and vents keep clear, and arrivals never land in one
- [x] Hints for the first cinder wisp and the first ember shard
- [x] Slag rings each vent's throat (no roll of its own, so it changes nothing else); four slag make slag bricks
- [x] Ember lanterns (an ember shard for the whale oil, charred planks for the bottom bar: two at a time), stand or hang like lanterns
- [x] Slag brutes on the wastes (two at most, any light, not on peaceful): 40 health, blows do 60%, slow chase, a wound-up two-fisted slam for 6 that throws you clear; drop slag, an ember shard now and then
- [x] Cinder boars in the burnt forest (sounders of two or three, any difficulty): hit one and every boar within 10 blocks charges; cinder pork (roasts to 9 food, more than a porkchop; sells, cooks in pots); scorch peppers breed them; penned ones are kept
- [x] Ember moths over lava, slag and smouldering ash: harmless, glowing, gather round a torch, lantern, candle or glowstone in your hand
- [x] Hints for the first cinder boar and slag brute
- [x] Glass jars (3 glass make 2) catch ember moths: a moth jar, light 12, stands or hangs like a lantern; a hint for the first moth
- [x] (Scorchlands version 4) emberblooms (light 7) in drifts on the forest floor, from a noise and rolls of their own (version 3 checked unchanged block for block): orange dye, and they breed cinder boars
- [x] Audit: ember moths never spawned over lava (the spawn checks want solid ground): they get a pass of their own; a lured moth lingers five seconds after you swap the torch for a jar; a hanging moth jar hangs by a cord; a moth's own soft flutter when hit; the slag brute's slam no longer doubles its shove
- [x] Cinder boars, slag brutes and ember moths named properly in the ledger and when you feed one the wrong food
- [x] Overworld wildlife: deer in the forests (bolt unless you sneak or hold an apple; the herd runs together; apples breed them; venison), fireflies on warm dry nights (blink; catch in a glass jar for a firefly jar, light 10)
- [x] Shades: night hostiles of the open country that shun light (a held light drives them back, lamplight withers them, dawn unmakes them); dusk shards make dark glass (opacity 14: light stops, faces behind still drawn)
- [x] Hares (meadows, mountains, snowfields; white on snow; zig-zag flight; foxes hunt them; roast hare) and owls (perch on treetops, doze by day, hoot and glide between trees at night; feathers)
- [x] Herons in a block of water by rivers, lakes, beaches and swamps (not frozen): wait, then spear the fish that come near; take off when you come close or hit one, fly low and land again; feathers
- [x] Audit: `/summon <mob> [x y z]` takes a place (it only ever summoned in front of you), and `/tp` and `/summon` take ~ for where you are; a pusher shoves creatures only as far as there's room, then out to the side (never into a wall); herons walk back to the shallows when they're on land (they'd been turned back at the water's edge like every other animal), and a touch quicker
- [x] Audit: relays, inverters, levers and mid-press buttons and plates are looked at again when their chunk loads (a clock no longer stops on reload); a kept stag keeps its antlers (and they're one draw); fleeing deer and hares swerve round trees instead of pressing into them; an owl with nowhere to perch circles about eight blocks up rather than climbing for ever, gives up on a perch it can't reach, and sits a fence post at the right height; a farm machine switched off by a lever says so; hints for signals and gates
- [x] Older Scorchlands keep their land exactly (version 3's rolls all come from seeds of their own; checked block for block against version 2)

## Compared with other open-source voxel games (Luanti/Minetest Game, VoxeLibre, ClassiCube…)
- [x] Weather: showers come and go (rain, snow where it's cold, none over deserts); grey skies, closer fog, the sound of rain; rain puts out fires and burning players, stops the undead burning and keeps farmland wet; `/weather`
- [x] Sand and gravel fall when nothing holds them up (and stack when they land)
- [x] Leaves cut off from their trunk wither and drop saplings and apples (placed leaves stay)
- [x] Chips fly off blocks as you dig them, and a burst when one breaks
- [x] Farmland: jumping on it tramples it (and the crop); bare farmland with no water or sprinkler near dries back to dirt
- [x] Hay bales, wool and beds break a fall (80% less damage)
- [x] Sprinting widens the view a touch (off with view bobbing)
- [x] Dropped items blink for their last ten seconds before vanishing
- [x] Flowing water and lava (sources and flowing levels; waterfalls, irrigation, lava traps)
- [x] Experience and enchanting-like progression past diamond and dragon gear
- [x] Villages (generator 12): square, roads, houses, smithy, kitchen, library, fields, stable; no night spawns; a start in sight of one
- [x] Caves (generator 13): ravines, flooded caves and underground lakes, big pillared caverns, tunnels that swell and narrow, stalactites, stalagmites and glowcaps, cave floors by biome
- [x] Villagers and trading with them: residents by job with a daily round, doors, talk, trades that restock and level up (next: standing and requests, docs/VILLAGE_PLAN.md)
- [x] Trading audit: the market stall opens whatever you're holding (sneak to build on it); the trader tries every side of a stall (a tree in front used to keep it away for good), comes to a village's stall, and only starts a visit in the morning (one that started late was cut short by nightfall, and every one after it); "Sell all" shows what the lot fetches and the purse shows what's on account; the panel keeps your place and focus after a sale; trade buttons name their item for screen readers; "1 coin" / "0.5 coins"; creative fair prizes no longer count toward coins earned
- [x] Village standing and requests (docs/VILLAGE_PLAN.md phase 4): standing per village from trade, requests and monsters slain about it, lost by striking or killing villagers; prices follow it, greetings too, and a shunned village won't trade; two or three requests a village, from the jobs it lacks; gifts of what each job likes; taking from a village's chests in sight of its people is theft
- [x] Village danger and defence (docs/VILLAGE_PLAN.md phase 5, first part): a night watch on the square that fights monsters (and you, where you're shunned); zombies go after villagers caught outdoors (who run home at the sight of one) and, on hard, break doors to get at them; empty beds take newcomers after three days; night raids led by a raid captain, announced by a bell, paid for in standing, coins and experience when beaten off
- [x] Hired hands (docs/VILLAGE_PLAN.md phase 6): a friend of a village can take one of its people on as a farmhand (reaps and sows) or shepherd (shears), living in a spare bed by yours and paid a loaf or two coins a day from the chest beside it
- [x] Ash-folk outposts (Scorchlands generator 5): huts round a lava forge, no spawns in the yard, three ash-folk who trade Scorchlands goods for coins and Overworld goods, wary of you at first
- [x] Boats: set on water, row where you look, step out onto the bank; saved where you leave them
- [x] Minecarts and rails: self-shaping track (bends, slopes), booster rails driven by signals, carts that follow it exactly
- [x] Redstone-lite: levers, buttons, pressure plates, signal wire (fades over 15 blocks, steps up and down), signal lamps, powered doors and gates, and a lever pauses a farm machine
- [x] Signal logic: relays (delay 0.1-0.4 s, set by using one; restore full strength) and inverters (a loop makes a clock); a button or plate saved mid-press lets go when anything near it changes
- [x] Pusher: with a signal shoves up to 12 blocks along one (any of six ways, set by where you look), and creatures with them; fragile things in the way drop; bedrock, block-entity blocks, doors, beds and portals stay put; its plate broken off, it goes back in; taken away, its plate goes too
- [x] Signals through solid blocks (a switch on a block or a gate into it charges it strongly, for wire beyond; wire on or into it weakly, for what's beside it); a gripping pusher that pulls one block back; a daylight sensor (on by day, or turned round, by night)
- [x] Fire spreading to flammable blocks (with a switch): fire beside something that burns keeps going, burns it away (often leaving fire) and catches nearby air beside fuel; leaves, grass, wool, carpets and hay fastest, planks and fences next, logs slowest; TNT goes off; rain stops it; at most 300 fires at once; 'Fire spreads' setting
- [x] Dyes, coloured wool and carpets; flowers make dyes
- [x] Coloured glass: stained glass in all twelve dye colours (eight glass round a dye), tinted and half see-through, drawn with water and ice (which now leaves only water drifting)
- [x] Building set, part one: birch and spruce stairs and slabs; cobblestone walls; oak trapdoors (signals open them too); logs set on their side
- [x] Building set, part two: birch and spruce fences (they join, hold leads and pen animals like oak); wall torches
- [x] Building set: birch and spruce doors (each its own look; villages use their wood's)
- [x] Compass (distance and bearing to your bed or spawn) and clock (time, minutes to dusk or dawn), read out while held
- [x] Item frames: show an item on a wall, turn it in eighths; a gauge reads the turn
- [x] Third-person view (F5: behind, in front), with a player model that wears your armour, holds your item, walks, sneaks and rides
- [x] Paintings: fourteen original pictures, 1x1 to 4x2, the biggest that fits
- [x] Armour stands: dress them, give them something to hold, swap outfits in one go
- [x] Maps: held, a live top-down view of the land round you (north up, your arrow, your bed)
- [x] Crops, saplings, hives and kept animals catch up when a chunk loads (up to two days)
- [x] Furnaces catch up while away (up to two days, as crops do): fuel fed in as needed, stopping when fuel, input or output room runs out
- [x] Papercuts, part one: chest Sort and Stash (puts away what's already in it, not your hotbar); /setblock and /fill (hollow, outline, keep, replace; 32,768 blocks at most)
- [x] Papercuts, part two: a bed names the monsters keeping you up and where the nearest is; crops and saplings need light (sky or a torch) to grow; a corner coordinate readout (a setting)
- [x] Combat, mobs and chunks playtest: every mob summoned and fought (none stuck, lost or broken; every way to die has its message); the village watch's blows now scale with difficulty (and do nothing on peaceful) like any monster's; ash drakes and ember whelps are easier to hit with a sword or arrow (their bodies are bigger than their boxes were); flying 1,300+ blocks out and back left no holes, kept edits, and held chunk count and memory steady
- [x] Combat audit: knockback no longer depends on frame rate. A struck mob, or a struck player, is thrown back for a moment rather than walking the shove off in the next frame or two (on a slow machine a full sword blow barely moved a zombie: now about 0.9 blocks, a tap 0.3; a zombie's blow throws you about 0.4). A monster pressed right up against you shoves you the way it faces rather than at random
- [x] Audit sweep (every system's checks re-run; survival loop played through: falls, water landings, drowning, healing, starving, death and respawn): a raid under way when you quit to the title is no longer found, and paid out as beaten off, in the next world you load
- [x] Monsters find their way to you: zombies (and husks, the drowned, brutes and captains), scorpions, creepers and shades go straight at you while the way's clear and round by a path when it isn't (a tree trunk or a two-block step between used to hold one pressed against it, sidestepping at random); a mob on a path no longer sidesteps at random when it hops a step. Eight zombies set on you from 16-22 blocks in four kinds of country: about two-thirds reach you now, against under half before (the rest never saw you)
- [x] Gameplay audit: every block's dig time by hand and each tool, its drops, every food's worth and every village price checked (no block unminable, no cooked food worse than raw, no buy-here-sell-there loop between villagers); hearty stew (the pot's catch-all) no longer costs more than beef stew; eight new worlds' spawns checked (on grass, open sky, dry). New hints for what came later: villages and trading, gifts and making friends, the watch and raids, experience and the etching table, and the ash-folk
- [x] Mid-game playthroughs (eight worlds, from the stone kit: cave ore, the furnace, iron pickaxe and chestplate, shears, a village found and traded with, wool, a bed slept in): sheep now graze at forest and birch-wood edges too (half of all starts were in biomes with no sheep, so no early bed but by spiders or a shepherd); the bed hint counts any colour of wool and says string makes it
- [x] Late-game playthroughs (eight worlds, in iron: a diamond and redstone from cave walls, the three dungeon guardians and their embers and charred stone, an Ember Core at a table, a frame built by hand and lit, across to the Scorchlands, a trade at an ash-folk outpost, and home by the same portal): no game faults. Each guardian checked in a duel, in the open and in its own dungeon room: Zombie Brute about 8 s and 12 health, Brood Mother about 6 s and 10 (her spiderlings included), Bone Archer 20 to 30 s in its room (it keeps to bow range in the open); crossing either way about 5 s; the portal home still lit
- [x] Endgame check: the Scorch Dragon fought seven times from its roost (bow, then sword under its dives): seven wins in 57 to 81 s, no deaths, about 32 to 45 health lost in iron and 15 to 27 in diamond; its hoard (8 scales, the fang, diamonds) dropped on the roost. The Ember Blade and all four dragon pieces craft at a table (25 scales in all); the blade strikes for 9 and sets its target burning about 4 s; lava for 3 s costs about 20 health bare and 2 to 4 in the full dragon set (a fifth turned per piece, never all of it). No game faults; the dragon left untuned
- [x] Saving checked end to end: Save & Quit and back restores place, health, hunger, experience, inventory, worn armour and its wear, bed, blocks placed near and far, a chest's contents, difficulty and named pets (one sitting), in the overworld and in the Scorchlands (a beaten dragon stays beaten). A save made as the page reloaded (F5) never landed: the write waited on the page, which was gone first, so the last few seconds before a reload were lost. It now commits at once (and a closed tab, the autosave and quitting kept everything before and still do). Duplicate, and Export then Import, each give a world that plays the same: blocks in both dimensions, a chest's contents, item wear, experience
- [x] Death, tabs and settings checked: a death drops everything (worn armour too) where you fell, Respawn wakes you at your bed with half your experience, and walking back picks it all up; a death in the Scorchlands sends you home to your bed and leaves your things there (still lying where you fell when you come back). A world open in one tab is refused in another, with the reason; settings changed on the title screen (field of view, render distance) are kept over a reload and applied in the world. No faults
- [x] Phone check (a phone held sideways, by touch): title, new world and the game laid out to fit (stick, jump, sneak, drop, the corner buttons); the stick walks you, a drag on the right turns you, the jump button jumps; the inventory and its recipe book are scaled to the screen. No faults
- [x] Cave culling: terrain was a third more triangles than it needed, most of it cave walls under the ground being drawn from the fields (60% of every quad was stone, two thirds of it a dozen blocks or more below you). Chunks are now walked in 16-high sections through the open space joining them, within the view, and draw only what the walk reached: a third fewer triangles at the surface, half to three quarters fewer in a cave; a frame on a software renderer 89 ms to 68 ms. Checked against the same views with it off on three worlds and in the Scorchlands, and down a freshly dug shaft: no gaps
- [x] Opening a world: the world was drawn every frame behind the loading screen, which hides it all, so on a slow GPU the loading ran at the drawing's pace. It isn't drawn now until the screen lifts (the shaders are built and one frame drawn, still hidden, just before): a new world opens in about 2.5 to 3.5 s on a software renderer, from 6.5 to 7
- [x] Graphics: grass, flowers, saplings, kelp and seagrass sway (a setting turns it off; off at first when the system asks for less motion); the sun glints off open water; soft round shadows under mobs, drops and the player; chunk meshing about a quarter faster, its output byte for byte the same
- [x] Gameplay pass after the graphics work: the eight early-game playthroughs, survival (falls, drowning, regeneration, starving, death and respawn), 52 mob kinds, combat, saving and loading, and death all as before. New checks: a hoe tills grass by water, seeds plant, a night's sleep in a bed brings morning and grows the crop as staying up would, ripe wheat gives wheat and seeds; a fall of 10 blocks hurts 7 (onto hay 1), of 6 hurts 3, of 3.5 nothing; a cast line floats, a fish bites within 20 s and is landed; bread fills 5 hunger. No faults
- [x] Controls: sneak can be set to toggle (a press on, a press off; let go on getting off a horse and on dying); a mouse's middle and side buttons can be bound to any action, and its back button no longer leaves the page mid-game; raw mouse input (the system's acceleration skipped where the browser offers it); a single wild jump in mouse movement (most often the first after the pointer locks) is ignored, while a real fast flick comes through whole; a controller rumbles with a hurt, harder for a harder one (a setting turns it off)
- [x] Phones, tablets and Chromebooks: the screen no longer dims or sleeps while you play (a screen wake lock, let go on any menu or when the tab hides, taken back on return); Android phones buzz on a hurt, when a hold starts mining and when a block breaks (the Vibration setting covers this and the controller); a fullscreen button with the touch controls, which also turns a phone sideways where the browser allows; a phone held upright is told once that landscape is wider, and an iPhone (no fullscreen for pages) once how to add the game to the Home Screen; a stylus counts as touch (a Chromebook folded into a tablet); no pull-to-refresh, bounce or tap flash. Checked on Pixel 7 and iPhone 13, upright and sideways: wake lock held, dropped on pause and back on resume; buzzes as expected; fullscreen button gone once full screen; no overlapping controls
- [x] Installable app (PWA) for Chromebooks, phones and desktops: a service worker made by the build caches every file, so the game starts and plays offline; a new version waits instead of swapping files under a running game, and the title screen offers Update now; an Install app button where the browser offers it; the browser is asked to keep the worlds' storage (as a world is created); the installed app opens exported worlds from a Chromebook's Files app (a file opened mid-game is noted in chat, imported from the title screen), has a Continue shortcut into the last world, and focuses its open window rather than starting a second copy. Checked: install offer → prompt; offline reload, new world and play; file launch imports; ?continue; a changed worker shows Update now and reloads into it
- [x] Audit of the app and touch work: the offline cache served the game in place of every page under the site (licenses.md showed the game); the Continue shortcut did nothing when the app was already open (it arrives in the open window), now it opens the last world from the title screen, and a page's own launch isn't counted twice; the touch fullscreen button acted on touch-down, which a phone doesn't count as permission, so a first tap could be refused (now on release); Install app / Update now sit in the row with Import and Settings instead of a row of their own

## Launcher overhaul
- [x] Each world keeps a snapshot of the view (taken as it's saved, at most every two minutes, and on quitting; not while dead, loading, or deep in a dark cave; without the hand or the block outline) and the time played
- [x] The title menus sit over a blurred, slowly drifting picture of your last world (a bundled scene before the first; still with reduced motion; blurred once rather than by a filter every frame); the loading screen shows the world you're going into
- [x] Home: a Continue card (snapshot, name, mode, difficulty, day, time played, when) with a big Play; All Worlds and Create New World; Settings, Import, About and Install / Update; a welcome card before the first world
- [x] All Worlds: a grid of cards with pictures (a drawn stand-in before a world has one), Creative badge, day and seed; search, sort (now also by time played); Play, Rename, Duplicate, Export (says when it's done), Delete; arrows move through the grid by row and column; two cards to a row on an upright phone, with Play on its own row
- [x] Create New World: game mode as two cards, difficulty as four buttons (arrow keys move along them; difficulty dims in creative), a dice for a random seed, "When you die" under More options
- [x] About: version and build date, worlds and storage used (and whether the browser keeps it), offline readiness, source, problem reports and licences
- Checked: desktop 1280x720, Chromebook 1366x768 at 125%, 1024x600, phone sideways and upright (nothing past the edge); keyboard (N, Esc, arrows in grid and choice rows, Enter); a controller through home → All Worlds → a card → Play → back; creating with Hard + a dice seed gives that world; no errors
- [x] Launcher audit: Ctrl+N (the browser's new window) opened Create World on the home screen (now only N alone); Esc in the world search left the screen instead of clearing the search (now clears first, a second Esc goes back); a controller couldn't reach More options on Create or the links on About; a world made but never entered was offered as "Continue" (now "Ready to start"). Checked as well: 1080p, 1440p and 800x600 layouts; twelve worlds (the selected card scrolls into view); a snapshot is about 25 KB; deleting every world returns to the welcome card

## Crafting audit
A script checked every recipe: all ids known, every pattern's keys defined, no recipe hidden behind another (each one, with each of its ingredient variants, crafts what it says). What it found missing:
- [x] Stairs and slabs for bricks, sandstone, scorched bricks and slag bricks (6 slabs or 4 stairs, as for the others); placing them works like the old ones (slabs stack into the full block)
- [x] Worn iron and gold tools, armour and horse armour melt down to an ingot in a furnace (the guide lists them only for what you carry)
- [x] Wool of any colour unpicks back into four string
- [x] Fuel: beehives, churns, cheese presses, market stalls and nests burn like the other wooden things; the furnace's one-click loader also takes palm and charred logs and charred planks, and its hint names ember shards
- [x] Compost: cornflowers, glowcaps, emberblooms, melons, charred leaves, ash (wood ash feeds a garden) and rotten flesh, cookies, pumpkin pie and baked apples

