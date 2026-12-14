# BlockVerse Architecture

A technical tour of how the engine works. Everything runs client-side; the
only dependencies are **three.js** (rendering) and **Vite** (bundling).

## 1. World representation

### Chunks

The world is an infinite grid of **chunks**, each `16 × 128 × 16` blocks
(`src/world/chunk.js`). A chunk stores:

| Field | Type | Purpose |
| --- | --- | --- |
| `blocks` | `Uint16Array(32768)` | block ids |
| `meta` | `Uint8Array` (lazy) | orientation for furnaces / pumpkins etc. |
| `skyLight`, `blockLight` | `Uint8Array` | 0–15 light per cell |
| `heightMap`, `biomeMap` | `Uint8Array(256)` | terrain queries, debug, mob spawning |
| `blockEntities` | `Map<cellIndex, state>` | per-block state: furnaces, chests, campfires, cooking pots, crops, saplings, spawners, signs, troughs and other machines |

The flat index is `(x * 16 + z) * 128 + y` — columns are contiguous in
memory, which makes vertical scans (skylight, surface queries) cache-friendly.

### Streaming

`World.update()` (`src/world/world.js`) runs every frame:

1. When the player crosses a chunk border, request all missing chunks within
   `renderDistance + 1` (sorted nearest-first) and evict chunks beyond
   `renderDistance + 3` (saving modified ones first).
2. Freshly generated chunks enter a **light-init queue**, processed with a
   per-frame time budget.
3. Chunks whose 8 neighbors are lit become meshable; dirty meshes rebuild
   nearest-first under a time budget (~9 ms/frame, more when the tab is
   hidden).

Block reads outside loaded chunks return bedrock — physics can never fall
through an unloaded chunk, and the player is frozen until their chunk loads.

## 2. Terrain generation

`src/world/worldgen.js` is a **pure module** (no DOM, no three.js) so the same
code runs on the main thread (for spawn/biome queries) and inside the worker
pool (`src/workers/genWorker.js`, `src/world/genPool.js`). Workers transfer
the finished `Uint16Array` back zero-copy.

The height function combines seeded gradient-noise fields (all from
`src/core/noise.js`, an original Perlin-style implementation):

- **continental** (1/700 scale) — landmass vs. ocean
- **erosion** (1/400) — smooth plains vs. rugged detail
- **mountain mask** (1/520) + **ridged peaks** (1/230) — regional mountain
  ranges with sharp crests
- **detail** (1/60) — small bumps, damped by erosion

Biomes come from independent **temperature** and **moisture** fields plus the
height (ocean/beach/mountain overrides). Swamps flatten terrain toward sea
level.

**Caves** subtract two kinds of space: spaghetti tunnels (the intersection of
two 3D noise bands, i.e. `|n1| < ε && |n2| < ε`) and cheese caverns below
y≈34. Depths below y=9 flood with water.

Generator 13 works out each column's caves once (`caveColumn`): a 2D
"thickness" noise scales the tunnel band ε, a "big" noise lowers the cavern
threshold and raises its ceiling (and leaves pillars where a fast 2D noise is
high), and ravines run along the zero line of a 2D noise wherever a slower
mask allows, their floor deepest in the middle (a 3D noise wobbles the walls)
and never below the waterline near open water. An aquifer noise floods some
caves: cave cells under a water table that's level for hundreds of blocks hold
water instead of air or lava, and a thin band at the aquifer's edge stays rock,
so lava and water never touch and no water stands beside a dry tunnel.
`decorateCaves13` then dresses each column's cave floors and ceilings
(stalactites, stalagmites, glowcaps, moss/ice/sand floors by biome, clay and
gravel lake beds) without reaching into neighbouring columns.

**Ores** are random-walk blobs seeded per chunk `(featureSeed, cx, cz, oreIndex)`
so they are deterministic.

Every per-chunk or per-block roll (bedrock, ores, trees and plants, cave
dressing, dungeons, structures, fossils) is a `coordRng(gen.featureSeed, a, b,
salt)`. `hashCoords` starts by xoring the seed into the first coordinate, so
with the raw seed, seeds `s1` and `s2` roll the same at `a` and `a ^ s1 ^ s2`:
on generators 1–13 `featureSeed` is the seed itself, and worlds 1 and 3 share
their bedrock, ore and dungeon layout two chunks apart. Generator 14 sets
`featureSeed` to the seed hashed with constants of its own (not the villages'
`mixedSeed`, which already stirs village plans and villagers on generator 13,
so a chunk's rolls never replay those of the village region with the same
number). Terrain noise (`new Noise(seed + k)`) never went through this.

### Cross-chunk features

Trees and plants may straddle chunk borders. Instead of a post-pass, every
chunk applies the feature lists of its **3×3 chunk neighborhood**. Feature
lists are derived only from `(featureSeed, cx, cz)`, so every chunk that overlaps a
tree computes the exact same blocks for it — no seams, no ordering issues.

### Dimensions

A world has two dimensions, the overworld and **the Scorchlands**
(`src/world/dimensions.js`); one is open at a time. The Scorchlands have
their own generator, `src/world/scorchgen.js` (`ScorchGen`), with its own
version number (`meta.scorchVersion`, set the first time a world travels
there), so changes there never touch the overworld's terrain versions.
Version 2 rolls castles, trees, stumps, spires and bedrock from a stirred
`featureSeed`, as overworld generator 14 does (its seed is the world's xored
with a constant, which keeps the low-bit difference between two seeds).
Its castles and the dragon's roost are larger
than a chunk but use the same trick as trees: each is rooted in one chunk,
every chunk in its 3×3 neighbourhood replays the whole build with the same
random rolls, and a clipping `put` writes only what falls in that chunk.

Travelling (`Game.travel` → `travelTo` in `main.js`) saves and closes the
running `Game`, swaps the per-dimension parts of the world entry
(`swapDimension`: kept animals, items on the ground, pets left behind and
where you stood go into `meta.dims[from]`; pets following you come along),
and opens the world again in the other dimension. A block there is eight
at home (`arrivalPoint`).

**Ember portals** (`src/world/portal.js`): a ring of charred stone around a
2×3 opening, lit with an Ember Core. The world entry lists every lit
portal (`meta.portals`, with its dimension); going through looks for the
listed portal on the far side nearest the scaled point (128 blocks at
home, 16 in the Scorchlands) and otherwise builds one where you land
(`Game.finishArrival`, once the chunks there have loaded). `World.setBlock`
queues any change to a frame or sheet block (`portalChecks`), and
`Game.updatePortals` puts out a portal whose frame is no longer whole.

## 3. Lighting

`src/world/light.js` implements the classic two-channel voxel light model:

- **Sky light**: level 15 falls straight down until it hits an opaque block,
  attenuating through leaves (1) and water (2). Lateral spread uses BFS with
  loss 1 per step. The special rule: level-15 light propagating **downward**
  through air stays 15.
- **Block light**: emitters (torch 14, glowstone 15, lit furnace 13) BFS
  outward with loss 1 (+opacity).

On block change (`lightBlockChange`):

1. If the cell became darker (more opaque / emitter removed), a **removal
   BFS** zeroes everything lit *by* that cell; any neighbor that is equally or
   brighter lit is enqueued as a re-fill source.
2. If the cell became more transparent, its neighbors are enqueued directly.
3. A propagation BFS then re-floods from all queued sources.

Both passes freely cross chunk borders (the `Access` helper caches the last
chunk touched). Chunks whose light changed — including border neighbors — are
marked for remesh.

When a new chunk initializes, it exchanges **border seeds** with already-lit
neighbors in both directions, so light flows into and out of the new chunk.

## 4. Meshing & rendering

`src/render/mesher.js` builds two geometries per chunk:

- **Opaque + cutout**: full cubes with per-face culling; leaves/glass use
  alpha-test in the same pass. Cross-shaped plants (flowers, grass, torches)
  emit two double-sided quads.
- **Water**: alpha-blended, drawn after opaque, with the surface lowered to
  14/16 when there is no water above.
  Seen from above, the surface catches the sun (by night, faintly, the moon):
  a specular glint off a rippled normal made up in the fragment shader, and a
  little of the sky's colour at a glancing look (`uSunDir` and `uGlint`, set
  by the sky; none under heavy cloud or in the Scorchlands).
- **Clouds** (`render/sky.js`): a 32 × 32 cloud map extruded into slabs 12
  blocks a cell and 4 high (tops and bottoms merged along rows, sides only
  where a cloud ends, a shade per face), laid out 3 × 3 around a copy of the
  repeating pattern nearest the player and faded out by distance before its
  edge. Drawn twice, single-sided: once into depth only, then in colour where
  nearest, so each cloud is one even translucent shape; the sun, moon and
  stars draw after them and so hide behind them (a cloud's faded fringe
  writes no depth, so it doesn't).
- **Shadows** (`render/shadowFx.js`): mobs, drops and the player seen from
  outside each get a soft round shadow on the ground beneath them, one
  instanced quad drawn after the terrain (a black disc, alpha-blended). It
  fades as the thing rises (gone 8 blocks up), in the dark and far off, is
  clamped to the block it lies on so it doesn't hang over a ledge, and only
  the nearest 160 within 40 blocks are drawn.

Per **vertex** the mesher emits:

- `aUvw` — tile-local UV plus the **texture-array layer** (plus 512 on the
  top corners of grass, flowers, saplings, kelp and seagrass: the vertex
  shader takes that off and sways the corner with the wind, by world position
  and `uTime`, at rates that loop cleanly when `uTime` wraps)
- `aLight` — sky and block light, each pre-multiplied by ambient occlusion
  and a per-face directional shade (top 1.0, z 0.8, x 0.6, bottom 0.5)
- `aTint` — the biome colour (grass, leaves, water), halved into a byte

They're packed small for the GPU, 17 bytes a corner rather than 35: the
position and the uv in 16-bit integers counting 64ths of a block (the layer
whole beside the uv), the light in a normalized byte a channel; the vertex
shader scales them back. A plant's cross or a water surface moves by at most
a 128th of a block; a world's terrain takes about half the memory.

AO uses the standard 3-neighbor rule (`side1 && side2 ? 0 : 3 - sum`), and the
quad diagonal flips when needed to avoid the classic AO anisotropy artifact.
Smooth lighting averages the four light cells adjacent to each vertex.

**Greedy merging**: a full-cube face whose four corners agree on light, AO
and tint is set aside instead of emitted, and at the end of the chunk the
set-aside faces of each layer are merged into the largest rectangles of the
same tile. The shader tiles the texture across a merged quad with
`fract()` and explicit gradients (`textureGrad`), so mipmaps don't seam.
Faces with any lighting gradient stay as single quads, so the image is
unchanged.

**Level of detail**: chunks at or beyond `world.lodStart` (about 0.6× the
render distance, where the fog begins, and never closer than 4 chunks) are
meshed at a far level: flat per-face light with no AO or smoothing (so the
greedy merge fuses whole hillsides), no grass or flowers, and no faces looking
into sealed dark pockets (unlit caves you can't see into from there). That
cuts their triangles by about a third and their mesh time by about 40%, and
inside the fog it's hard to tell apart. `world.update` remeshes chunks that
cross the line when you change chunk, with a chunk's grace on the line itself
so pacing back and forth doesn't churn. **Settings → Video → Distant terrain**
(`farDetail`) can turn it off.

**Cave culling**: each chunk is treated as eight 16-high sections. When a
chunk is meshed, `sectionLinks` (mesher) floods the open cells of each section
(anything but a full opaque cube) and records which of its six sides see into
which others; the mesher also sorts the chunk's triangles by section, bottom
up, and stops greedy faces at section boundaries. Each frame
`world.updateCulling(camera)` walks out from the camera's section through
those links, only into sections inside a widened view cone (25° more around
the screen) and never back against a direction already taken. Each chunk then
draws one range: from the lowest section the walk reached to the highest
(its bounds shrink to match, for three.js's frustum test). It walks again when
the camera enters another section, turns about 10°, or (at most five times a
second) when chunks have been meshed; about 0.5 ms at 6 chunks' distance and
1.5 ms at 12. From the fields it leaves out a third of the terrain's
triangles (the caves underneath); in a cave, half to three quarters (the
hills above). Screenshots taken with it on and off match.

**Lazy rebuilds**: an edit the player makes remeshes at once, but changes the
world makes on its own (crops growing, saplings, farm machines) go through
`world.deferred()` and wait (about a second for nearby chunks, a few seconds
for far ones), one rebuild per frame, so a field ripening doesn't stall a
frame.

The fragment shader computes
`brightness = max(blockLight, skyLight * uDay)`, so night dims sunlight but
never torches. Fog is distance-based with colors driven by the sky system.

### Textures

`src/render/textures.js` draws every 16×16 tile procedurally (seeded per tile
name, so they're stable). `src/render/atlas.js` packs them into a
`THREE.DataArrayTexture` — one layer per tile. Because tiles are separate
layers, mipmaps can be generated without atlas bleeding. The same tiles render
the inventory icons (blocks become small isometric cubes drawn with canvas
transforms).

## 5. Entities

`src/core/physics.js` provides axis-separated AABB collision against the
voxel grid, shared by the player, item drops, and mobs.

- **Player** (`src/player/player.js`): walking/sprinting/sneaking (with edge
  guard), swimming, creative flight, fall damage, hunger/saturation/
  exhaustion, drowning, and a 36-slot inventory.
- **Interaction** (`src/player/interaction.js`): DDA voxel raycast
  (Amanatides–Woo, `src/world/raycast.js`), hold-to-break with per-block time
  (hardness × tool speed × tier gates), placement with orientation metadata,
  usable blocks, eating.
- **Item drops** (`src/entities/itemDrop.js`): mini-cube/sprite entities with
  gravity that magnetize to the player.
- **Mobs** (`src/entities/mob.js`, `mobs.js`): box-model creatures with
  vertex-shaded faces, wander/flee/chase state machines, 1-block hop,
  knockback, and voxel-light-aware tinting. On its first update a mob merges
  the parts that never move on their own into one vertex-coloured mesh per
  parent (glowing parts with others of the same glow), which cuts its draw
  calls; hurt and death flashes tint the merged mesh through a shader uniform
  (`tintPart`). `EntityManager.update` updates a mob every frame within 24
  blocks, or in view within 48; further off (15 times a second in view, 10
  behind you) it saves up the time and spends it in one step of at most
  0.1 s, so it keeps pace (`updateEvery`: ridden, leashed, tamed, boss,
  just-hurt, falling blocks and lit TNT are always updated). The spawner
  keeps population caps around the player and requires darkness for zombies.

## 6. Persistence

`src/save/store.js` uses IndexedDB with two object stores:

- `worlds`: metadata — name, seed, mode, time of day, serialized player
  (position, stats, inventory, spawn point)
- `chunks`: key `"<worldId>:<cx>,<cz>"` → `{blocks, meta, blockEntities}`
  (the Scorchlands' chunks: `"<worldId>:s:<cx>,<cz>"`)

Only **modified** chunks are stored; everything else regenerates from the
seed. Saves happen on an autosave timer, on chunk eviction, and on quit.
Settings live in `localStorage`. A world's entry also keeps `thumb`, a
small JPEG of the view (Game.captureThumb), and `playTime`, which the title
screen and world list show (src/ui/screens.js; the blurred backdrop behind
the menus is src/ui/backdrop.js).

### Offline and installing (PWA)

A production build writes `dist/sw.js` (vite.config.js, from
`src/sw-template.js`): a service worker that caches every file of the build
on install and serves from that cache, so the game starts and plays with no
connection. Its version is a hash of the files, so each deploy is a new
worker; it **waits** rather than taking over a page already running (a
terrain worker or texture loaded later must come from the same build), and
the title screen offers *Update now*, which tells it to take over and
reloads. `src/core/pwa.js` holds the rest: the browser's install offer
(an *Install app* button on the title screen), `navigator.storage.persist()`
asked as a world is created, world files opened with the installed app
(manifest `file_handlers`, read through `launchQueue`), and the *Continue*
shortcut (`?continue` opens the last world played). `launch_handler`
`focus-existing` brings a running window forward instead of opening a
second copy. The dev server has no service worker.

## 7. The frame

```
Game.loop()
├── advance time of day → uDay uniform, sky colors, sun/moon/stars/clouds
├── player.update()        input → physics → survival stats
├── interaction.update()   raycast, breaking progress, placement
├── entities.update()      drops + mobs
├── mobSpawner.update()
├── tickFurnaces()
├── highlight.update()     selection box + crack overlay
├── world.update()         streaming, light init, mesh rebuilds (budgeted)
└── renderer.render()
```

A hidden-tab worker ticker keeps this loop running (at reduced fidelity) when
the browser throttles page timers. In a hidden tab only block entities tick
(furnaces, crops, saplings, cooking pots); the player, mobs and the clock wait.
