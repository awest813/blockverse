// Fire. Block entity: {kind: 'fire', t: seconds left, s: seconds to its next spread}.
//
// A fire on its own (flint and steel on stone) burns a few seconds and goes
// out. Beside something that burns it keeps going, and with fire spread on
// (a setting, on by default) it catches: once a second each fire may
//   - burn away a flammable block beside it (often leaving fire in its place)
//   - light an empty spot near it, a little more often upward, that has
//     something flammable beside it
// Leaves, grass, wool, carpets and hay catch fastest, then planks and
// fences, then logs. TNT beside a fire is set off. Rain on open sky puts
// fires out fast and stops them spreading.

import { B, BLOCKS } from '../blocks/blocks.js';
import { CHUNK_Y } from '../core/constants.js';

// how readily each block catches and burns away, 0-1
const FLAMMABLE = new Float32Array(256);
const RATES = [
  [1, /_leaves$|^tall_grass$|^dead_bush$|wool$|_carpet$|^hay_bale$|^dandelion$|^poppy$|^cornflower$/],
  [0.6, /_planks$|^(oak|birch|spruce)_fence$|^oak_fence_gate$|^(oak|birch|spruce)_(stairs|slab)$|^oak_trapdoor$|^bookshelf$|^ladder$|^oak_sign$|^crafting_table$|^composter$|^nest$|^beehive$/],
  [0.3, /^(oak|birch|spruce|palm)_log$/],
];
for (const b of BLOCKS) {
  if (!b || b.id >= 256) continue;
  for (const [rate, re] of RATES) if (re.test(b.name)) { FLAMMABLE[b.id] = rate; break; }
}
FLAMMABLE[B.TNT] = 1;
export const flammability = (id) => (id < 256 ? FLAMMABLE[id] : 0);

const N6 = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
const MAX_FIRES = 300;   // past this many burning at once, no new ones start

function fuelBeside(world, x, y, z) {
  let f = 0;
  for (const [dx, dy, dz] of N6) f = Math.max(f, flammability(world.getBlockW(x + dx, y + dy, z + dz)));
  return f;
}

export function lightFire(world, x, y, z, t = 3 + Math.random() * 4) {
  world.setBlock(x, y, z, B.FIRE);
  world.setBlockEntity(x, y, z, { kind: 'fire', t, s: 0.5 + Math.random() });
}

// opts: { spread: fire spreads (the setting), primeTnt(x, y, z) }
export function tickFires(world, dt, opts = {}) {
  const fires = [];
  for (const chunk of world.chunks.values()) {
    if (!chunk.blockEntities.size) continue;
    for (const [idx, st] of chunk.blockEntities) {
      if (st.kind !== 'fire') continue;
      const y = idx % CHUNK_Y;
      const rest = (idx - y) / CHUNK_Y;
      const lz = rest % 16, lx = (rest - lz) / 16;
      const x = chunk.cx * 16 + lx, z = chunk.cz * 16 + lz;
      if (world.getBlockW(x, y, z) !== B.FIRE) { chunk.blockEntities.delete(idx); continue; }
      fires.push([x, y, z, st]);
    }
  }
  // (acted on after the scan: lighting and burning add and remove fires)
  let count = fires.length;
  for (const [x, y, z, st] of fires) {
    if (world.getBlockW(x, y, z) !== B.FIRE) continue;
    // rain on an open-air fire puts it out fast
    const rained = world.raining && world.getSkyW(x, y + 1, z) >= 15;
    const fuel = fuelBeside(world, x, y, z);
    st.t -= rained ? dt * 6 : dt;
    // something to burn keeps it going (until that's burned away)
    if (fuel > 0 && !rained && opts.spread) st.t = Math.max(st.t, 1.5);
    if (st.t <= 0) { world.setBlock(x, y, z, B.AIR); count--; continue; }   // (also clears the entity)
    if (!opts.spread || rained) continue;
    st.s = (st.s ?? 1) - dt;
    if (st.s > 0) continue;
    st.s = 0.8 + Math.random() * 0.4;
    // burn away what's beside it
    for (const [dx, dy, dz] of N6) {
      const bx = x + dx, by = y + dy, bz = z + dz;
      const id = world.getBlockW(bx, by, bz), f = flammability(id);
      if (!f || Math.random() > f * 0.3) continue;
      if (id === B.TNT) { world.setBlock(bx, by, bz, B.AIR); opts.primeTnt?.(bx + 0.5, by, bz + 0.5); continue; }
      if (Math.random() < 0.45 && count < MAX_FIRES) { lightFire(world, bx, by, bz); count++; } else world.setBlock(bx, by, bz, B.AIR);
    }
    // and catch somewhere near (upward more)
    for (let n = 0; n < 3 && count < MAX_FIRES; n++) {
      const cx = x + Math.floor(Math.random() * 3) - 1, cy = y + Math.floor(Math.random() * 4) - 1, cz = z + Math.floor(Math.random() * 3) - 1;
      if (cy < 1 || cy >= CHUNK_Y - 1 || !world.isLoaded(cx, cz) || world.getBlockW(cx, cy, cz) !== B.AIR) continue;
      const f = fuelBeside(world, cx, cy, cz);
      if (f && Math.random() < f * 0.4) { lightFire(world, cx, cy, cz); count++; }
    }
  }
}
