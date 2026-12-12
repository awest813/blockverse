// Rails: track that lays itself. Each rail's meta (bits 0-3) is its shape,
// worked out from the rails beside it (a level neighbour, or one a block up
// or down) when it's laid, and its neighbours' when they've a free end:
//   0 north-south, 1 east-west, 2-5 curves (N-E, E-S, S-W, W-N),
//   6-9 sloping up toward N, E, S, W.
// A booster rail (bit 4: powered, kept by world/signals.js) is straight or
// sloped only. Directions are indexed 0 N (-z), 1 E (+x), 2 S (+z), 3 W (-x).

import { B, isSolid } from '../blocks/blocks.js';

export const DIRS = [[0, -1], [1, 0], [0, 1], [-1, 0]];
export const EXITS = [[0, 2], [1, 3], [0, 1], [1, 2], [2, 3], [3, 0], [0, 2], [1, 3], [0, 2], [1, 3]];
export const RAILS = new Set([B.RAIL, B.BOOST_RAIL]);
export const isRail = (id) => RAILS.has(id);
export const slopeDir = (shape) => (shape >= 6 && shape <= 9 ? shape - 6 : -1);
export const opposite = (d) => (d + 2) & 3;

const CURVE = { '0,1': 2, '1,2': 3, '2,3': 4, '0,3': 5 };

// the rail a neighbour in direction d offers: [x, y, z] of a rail level, a block up or a block down, or null
function railToward(world, x, y, z, d) {
  const [dx, dz] = DIRS[d];
  for (const dy of [0, 1, -1]) if (isRail(world.getBlockW(x + dx, y + dy, z + dz))) return [x + dx, y + dy, z + dz];
  return null;
}

// does the rail at (x, y, z) lead out on its d side to a rail that leads back?
function linked(world, x, y, z, d) {
  const n = railToward(world, x, y, z, d);
  if (!n) return false;
  const mine = world.getMetaW(x, y, z) & 15, theirs = world.getMetaW(n[0], n[1], n[2]) & 15;
  if (!EXITS[theirs].includes(opposite(d))) return false;
  // the heights have to meet: up to it only on a slope rising toward it, down only onto one rising toward us
  const dy = n[1] - y;
  if (dy === 1) return slopeDir(mine) === d;
  if (dy === -1) return slopeDir(theirs) === opposite(d);
  return slopeDir(mine) !== d && slopeDir(theirs) !== opposite(d);
}

// the shape a rail here takes, given the rails round it (and the way it was laid, for a lone rail)
function shapeFor(world, x, y, z, id, facing = 0) {
  const near = [0, 1, 2, 3].filter((d) => railToward(world, x, y, z, d));
  const straight = (d) => {
    const [dx, dz] = DIRS[d];
    if (isRail(world.getBlockW(x + dx, y + 1, z + dz))) return 6 + d;   // up toward it
    const o = opposite(d), [ox, oz] = DIRS[o];
    if (isRail(world.getBlockW(x + ox, y + 1, z + oz))) return 6 + o;
    return d & 1 ? 1 : 0;
  };
  if (!near.length) return facing & 1 ? 1 : 0;
  if (near.length === 1) return straight(near[0]);
  // a straight run beats a bend; then the first bend there's track for
  if (near.includes(0) && near.includes(2)) return straight(0);
  if (near.includes(1) && near.includes(3)) return straight(1);
  if (id === B.BOOST_RAIL) return straight(near[0]);   // (boosters don't bend)
  const [a, b] = near.slice(0, 2).sort();
  return CURVE[`${a},${b}`] ?? straight(a);
}

// Lay out a new rail, and bend its neighbours toward it where they've an end free.
export function shapeRail(world, x, y, z, facing = 0) {
  const id = world.getBlockW(x, y, z);
  if (!isRail(id)) return;
  const set = (rx, ry, rz, shape) => {
    const rid = world.getBlockW(rx, ry, rz), meta = world.getMetaW(rx, ry, rz);
    if ((meta & 15) !== shape) world.setBlock(rx, ry, rz, rid, (meta & ~15) | shape);
  };
  set(x, y, z, shapeFor(world, x, y, z, id, facing));
  for (let d = 0; d < 4; d++) {
    const n = railToward(world, x, y, z, d);
    if (!n) continue;
    const [nx, ny, nz] = n, shape = world.getMetaW(nx, ny, nz) & 15;
    // a neighbour joined up at both ends already stays as it is
    const free = EXITS[shape].filter((e) => !linked(world, nx, ny, nz, e));
    if (!free.length) continue;
    set(nx, ny, nz, shapeFor(world, nx, ny, nz, world.getBlockW(nx, ny, nz)));
  }
  // and this one again, now its neighbours may face it
  set(x, y, z, shapeFor(world, x, y, z, id, facing));
}

// can a rail sit here? (on something solid)
export const railSupported = (world, x, y, z) => isSolid(world.getBlockW(x, y - 1, z));
