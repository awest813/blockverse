// Paintings: hung on a wall, 1x1 up to 4x2 blocks. Each covered cell holds
// a thin PAINTING block (so it can be hit and broken anywhere) whose block
// entity points at the anchor, the bottom-left cell as you face it; the
// anchor's says which picture and how big. render/paintingFx.js draws them.

import { B, isSolid, blockInfo } from '../blocks/blocks.js';

// the wall's edge (meta & 3) -> the way "right" runs along it as you face it
export const RIGHT = [[1, 0], [0, 1], [-1, 0], [0, -1]];

// the pictures, by size: [name, width, height]
export const ART = [
  ['meadow', 1, 1], ['moon', 1, 1], ['pear', 1, 1], ['flame', 1, 1],
  ['harbour', 2, 1], ['geese', 2, 1], ['ridge', 2, 1],
  ['lighthouse', 1, 2], ['pine', 1, 2],
  ['orchard', 2, 2], ['dragon', 2, 2], ['quilt', 2, 2],
  ['valley', 4, 2], ['night_market', 4, 2],
];

const cells = (x, y, z, edge, w, h) => {
  const [rx, rz] = RIGHT[edge], out = [];
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) out.push([x + rx * i, y + j, z + rz * i]);
  return out;
};

// can a w x h painting hang with its bottom-left at (x, y, z) on the wall at `edge`?
function fits(world, x, y, z, edge, w, h) {
  const [bx, bz] = [[0, -1], [1, 0], [0, 1], [-1, 0]][edge];   // (toward the wall)
  return cells(x, y, z, edge, w, h).every(([cx, cy, cz]) => {
    const here = world.getBlockW(cx, cy, cz), wall = world.getBlockW(cx + bx, cy, cz + bz);
    return blockInfo(here).replaceable && !blockInfo(here).waterlogged && here !== B.WATER && here !== B.LAVA
      && isSolid(wall) && blockInfo(wall).opacity >= 15;
  });
}

// Hang a painting in front of the clicked wall cell: the biggest that fits
// around the spot, a random picture of that size. Returns its name or null.
export function hangPainting(world, x, y, z, edge, rng = Math.random) {
  const [rx, rz] = RIGHT[edge];
  const sizes = [...new Set(ART.map(([, w, h]) => `${w}x${h}`))].map((s) => s.split('x').map(Number))
    .sort((a, b) => b[0] * b[1] - a[0] * a[1] || rng() - 0.5);
  for (const [w, h] of sizes) {
    // centred on the spot as near as it'll go
    for (const [di, dj] of [[-((w - 1) >> 1), -((h - 1) >> 1)], [0, 0], [-(w - 1), 0], [0, -(h - 1)], [-(w - 1), -(h - 1)]]) {
      const ax = x + rx * di, ay = y + dj, az = z + rz * di;
      if (!fits(world, ax, ay, az, edge, w, h)) continue;
      const pick = ART.filter((a) => a[1] === w && a[2] === h);
      const art = pick[Math.floor(rng() * pick.length)][0];
      for (const [cx, cy, cz] of cells(ax, ay, az, edge, w, h)) {
        world.setBlock(cx, cy, cz, B.PAINTING, edge);
        world.setBlockEntity(cx, cy, cz, cx === ax && cy === ay && cz === az ? { kind: 'painting', art, w, h } : { kind: 'painting', ax, ay, az });
      }
      return art;
    }
  }
  return null;
}

// Take down the whole painting a cell belongs to (its other cells go without drops).
export function removePainting(world, x, y, z) {
  const st = world.blockEntityAt(x, y, z), edge = world.getMetaW(x, y, z) & 3;
  const [ax, ay, az] = st && st.ax !== undefined ? [st.ax, st.ay, st.az] : [x, y, z];
  const a = world.blockEntityAt(ax, ay, az);
  if (!a?.art) { if (world.getBlockW(x, y, z) === B.PAINTING) world.setBlock(x, y, z, B.AIR); return; }
  for (const [cx, cy, cz] of cells(ax, ay, az, edge, a.w, a.h)) if (world.getBlockW(cx, cy, cz) === B.PAINTING) world.setBlock(cx, cy, cz, B.AIR);
}
