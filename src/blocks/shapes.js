// Box shapes for R_SHAPE blocks. Each box is [x0, y0, z0, x1, y1, z1] in
// block-local units. The same boxes drive the mesher, collision and the
// block raycast, so what you see is what you bump into and click.

import { B, BLOCKS, FENCES } from './blocks.js';

const P = 1 / 16;
// a cooking pot's contents by meta (1 water, 2+ meals): the tile its surface shows
const POT_FILL = [null, 'pot_water', 'pot_stew', 'pot_soup', 'pot_chowder'];
// tiles shapes draw beyond their block's own textures (the atlas needs them)
export const SHAPE_TILES = ['rail_ew', 'rail_ne', 'rail_es', 'rail_sw', 'rail_wn', 'boost_ew', 'boost_ns_on', 'boost_ew_on', ...POT_FILL.filter(Boolean), 'cake_inner', 'nest_egg', 'cheese_round', 'red_wool', 'wool', 'candle_wick', 'pusher_rod', 'moon_sensor'];
// the four horizontal edges, indexed like placement meta: 0 = -z, 1 = +x, 2 = +z, 3 = -x
const EDGE_DIRS = [[0, -1], [1, 0], [0, 1], [-1, 0]];

// a thin slab of `t` against edge e (0..3), full height
function edgeBox(e, t, y0 = 0, y1 = 1) {
  switch (e & 3) {
    case 0: return [0, y0, 0, 1, y1, t];
    case 1: return [1 - t, y0, 0, 1, y1, 1];
    case 2: return [0, y0, 1 - t, 1, y1, 1];
    default: return [0, y0, 0, t, y1, 1];
  }
}

// does a fence at this cell reach toward a neighbour with this id?
function fenceConnects(id) {
  const b = BLOCKS[id];
  if (!b) return false;
  return FENCES.has(id) || id === B.OAK_FENCE_GATE || id === B.COBBLE_WALL || (b.solid && b.opacity >= 15);
}

// does a wall reach toward a neighbour with this id?
function wallConnects(id) {
  const b = BLOCKS[id];
  if (!b) return false;
  return id === B.COBBLE_WALL || id === B.OAK_FENCE_GATE || (b.solid && b.opacity >= 15);
}

function paneConnects(id) {
  const b = BLOCKS[id];
  if (!b) return false;
  return id === B.GLASS_PANE || id === B.GLASS || (b.solid && b.opacity >= 15);
}

// a wall sign is a little narrower than the wall it hangs on
function clipSides(b, wall) {
  return (wall & 1) ? [b[0], b[1], P, b[3], b[4], 1 - P] : [P, b[1], b[2], 1 - P, b[4], b[5]];
}

// swap x and z of a box (for things that can run either way)
const swapXZ = (b) => [b[2], b[1], b[0], b[5], b[4], b[3]];

// door meta: bits 0-1 edge, bit 2 open (an open door swings onto the next edge)
export function doorEdge(meta) {
  return (meta & 4) ? ((meta & 3) + 1) & 3 : meta & 3;
}

// nb(dx, dz) -> id of the horizontal neighbour (fences only)
export function shapeBoxes(id, meta, nb, collision = false) {
  switch (BLOCKS[id]?.shape) {
    case 'slab': return [(meta & 1) ? [0, 0.5, 0, 1, 1, 1] : [0, 0, 0, 1, 0.5, 1]];
    // signals: on the floor, or on a wall (bit 2: its wall at edge meta & 3); bit 3 = on
    case 'lever': {
      const on = meta & 8;
      const boxes = (meta & 4)
        ? [[5 * P, 4 * P, 0, 11 * P, 12 * P, 2 * P], [7 * P, on ? 9 * P : 5 * P, 2 * P, 9 * P, on ? 11 * P : 7 * P, 9 * P, 'oak_planks']]
        : [[5 * P, 0, 4 * P, 11 * P, 2 * P, 12 * P], [7 * P, 2 * P, on ? 9 * P : 5 * P, 9 * P, 9 * P, on ? 11 * P : 7 * P, 'oak_planks']];
      return boxes.map((b) => turnBox(b, meta & 3));
    }
    case 'button': {
      const d = (meta & 8) ? P : 2 * P;
      return [turnBox((meta & 4) ? [5 * P, 6 * P, 0, 11 * P, 10 * P, d] : [5 * P, 0, 6 * P, 11 * P, d, 10 * P], meta & 3)];
    }
    case 'plate': return [[P, 0, P, 15 * P, (meta & 8) ? 0.5 * P : P, 15 * P]];
    case 'sensor': return [[0, 0, 0, 1, 6 * P, 1, meta & 1 ? 'moon_sensor' : 'sun_sensor']];
    case 'wire': return [[0, 0, 0, 1, P / 2, 1]];
    // a pusher, drawn facing -z: a body and its plate; pushed out, the plate is
    // in the next block (pusher_head) and a rod runs out to it
    case 'pusher': {
      const out = meta & 8, face = id === B.GRIP_PUSHER ? 'grip_face' : 'pusher_face';
      const boxes = out ? [[0, 0, 4 * P, 1, 1, 1, 'pusher_side'], [6 * P, 6 * P, 0, 10 * P, 10 * P, 4 * P, 'pusher_rod']]
        : [[0, 0, 4 * P, 1, 1, 1, 'pusher_side'], [0, 0, 0, 1, 1, 4 * P, face]];
      return boxes.map((b) => turnBox6(b, meta & 7));
    }
    case 'pusher_head':
      return [[0, 0, 0, 1, 1, 4 * P, meta & 8 ? 'grip_face' : 'pusher_face'], [6 * P, 6 * P, 4 * P, 10 * P, 10 * P, 1, 'pusher_rod']].map((b) => turnBox6(b, meta & 7));
    // a relay or inverter: a stone slab with a line from back to front (it gives
    // its signal at edge meta & 3). A relay shows its delay as pips down the
    // side; an inverter has a dark block across its line. Bit 4: giving a signal
    // a gauge: the same slab, a line to the front, and a dial of four pips
    // across its back that light as the container behind it fills (meta >> 4: 0-15)
    case 'gauge': {
      const n = meta >> 4, line = n ? 'signal_wire_on' : 'signal_wire', head = n ? 'signal_lamp_on' : 'signal_lamp';
      const boxes = [[0, 0, 0, 1, 2 * P, 1], [7 * P, 2 * P, 3 * P, 9 * P, 2.5 * P, 10 * P, line],
        [6 * P, 2 * P, P, 10 * P, 4 * P, 3 * P, head], [7 * P, 4 * P, P, 9 * P, 5 * P, 2 * P, head],
        [3 * P, 2 * P, 11 * P, 13 * P, 3 * P, 15 * P, 'obsidian']];
      for (let i = 0; i < 4; i++) boxes.push([(3.5 + i * 2.5) * P, 3 * P, 12 * P, (5 + i * 2.5) * P, 4 * P, 14 * P, n > i * 4 ? 'signal_lamp_on' : 'signal_lamp']);
      return boxes.map((b) => turnBox(b, meta & 3));
    }
    case 'signal_gate': {
      const on = meta & 16, line = on ? 'signal_wire_on' : 'signal_wire', head = on ? 'signal_lamp_on' : 'signal_lamp';
      const boxes = [[0, 0, 0, 1, 2 * P, 1], [7 * P, 2 * P, 3 * P, 9 * P, 2.5 * P, 15 * P, line],
        [6 * P, 2 * P, P, 10 * P, 4 * P, 3 * P, head], [7 * P, 4 * P, P, 9 * P, 5 * P, 2 * P, head]];   // the arrowhead at the front
      if (id === B.SIGNAL_INVERTER) boxes.push([5 * P, 2 * P, 7 * P, 11 * P, 5 * P, 10 * P, 'obsidian']);
      else for (let i = 0; i <= ((meta >> 2) & 3); i++) boxes.push([12 * P, 2 * P, (11 - i * 2.5) * P, 13.5 * P, 3 * P, (12.5 - i * 2.5) * P, line]);
      return boxes.map((b) => turnBox(b, meta & 3));
    }
    case 'ladder': return [edgeBox(meta, P)];
    case 'rail': {
      // flat, or (shapes 6-9) four thin steps rising toward N, E, S or W
      const shape = meta & 15, boost = BLOCKS[id].name === 'boost_rail', on = boost && meta & 16 ? '_on' : '';
      const tile = shape >= 2 && shape <= 5 ? ['rail_ne', 'rail_es', 'rail_sw', 'rail_wn'][shape - 2]
        : `${boost ? 'boost' : 'rail'}_${shape === 1 || shape === 7 || shape === 9 ? 'ew' : 'ns'}${on}`;
      if (shape < 6) return [[0, 0, 0, 1, P, 1, tile]];
      const up = shape - 6, out = [];
      for (let k = 0; k < 4; k++) {
        const h = (k + 1) / 4, a = k / 4, b = (k + 1) / 4;
        if (up === 0) out.push([0, h - P, 1 - b, 1, h, 1 - a, tile]);
        else if (up === 2) out.push([0, h - P, a, 1, h, b, tile]);
        else if (up === 1) out.push([a, h - P, 0, b, h, 1, tile]);
        else out.push([1 - b, h - P, 0, 1 - a, h, 1, tile]);
      }
      return out;
    }
    case 'stand': return [[P, 0, P, 15 * P, P, 15 * P]];   // (the base plate: the figure is drawn by render/standFx.js)
    case 'frame': return [edgeBox(meta, P, 2 * P, 14 * P)];
    case 'sign': {
      // the text faces edge (meta & 3); a wall sign sits against the opposite edge
      const f = meta & 3;
      if (meta & 4) {
        const wall = (f + 2) & 3;
        return [edgeBox(wall, 2 * P, 4 * P, 12 * P)].map((b) => clipSides(b, wall));
      }
      const board = (f & 1) ? [7 * P, 7 * P, 0, 9 * P, 1, 1] : [0, 7 * P, 7 * P, 1, 1, 9 * P];
      return [board, [7 * P, 0, 7 * P, 9 * P, 7 * P, 9 * P]];
    }
    case 'stairs': {
      const up = meta & 4;
      const base = up ? [0, 0.5, 0, 1, 1, 1] : [0, 0, 0, 1, 0.5, 1];
      const back = edgeBox(meta & 3, 0.5, up ? 0 : 0.5, up ? 0.5 : 1);
      return [base, back];
    }
    case 'pane': {
      const boxes = [[7 * P, 0, 7 * P, 9 * P, 1, 9 * P]];
      const arms = EDGE_DIRS.map(([dx, dz]) => !!nb && paneConnects(nb(dx, dz)));
      if (!arms.some(Boolean)) { arms[1] = arms[3] = true; }   // a lone pane stands as a flat sheet
      if (arms[0]) boxes.push([7 * P, 0, 0, 9 * P, 1, 7 * P]);
      if (arms[1]) boxes.push([9 * P, 0, 7 * P, 1, 1, 9 * P]);
      if (arms[2]) boxes.push([7 * P, 0, 9 * P, 9 * P, 1, 1]);
      if (arms[3]) boxes.push([0, 0, 7 * P, 7 * P, 1, 9 * P]);
      return boxes;
    }
    case 'gate': {
      const open = meta & 4;
      let boxes;
      if (collision) boxes = open ? [] : [[0, 0, 6 * P, 1, 1.5, 10 * P]];
      else if (open) {
        // posts, with the two halves swung back against them
        boxes = [[0, 5 * P, 7 * P, 2 * P, 1, 9 * P], [14 * P, 5 * P, 7 * P, 1, 1, 9 * P],
          [0, 6 * P, 9 * P, 2 * P, 15 * P, 15 * P], [14 * P, 6 * P, 9 * P, 1, 15 * P, 15 * P]];
      } else {
        boxes = [[0, 5 * P, 7 * P, 2 * P, 1, 9 * P], [14 * P, 5 * P, 7 * P, 1, 1, 9 * P],
          [2 * P, 6 * P, 7 * P, 14 * P, 9 * P, 9 * P], [2 * P, 12 * P, 7 * P, 14 * P, 15 * P, 9 * P],
          [7 * P, 9 * P, 7 * P, 9 * P, 12 * P, 9 * P]];
      }
      return (meta & 1) ? boxes.map(swapXZ) : boxes;
    }
    case 'door': return [edgeBox(doorEdge(meta), 3 * P)];
    // lily pads float on the (slightly lowered) water surface below them
    case 'pad': return [[P, -0.125, P, 1 - P, -0.1, 1 - P]];
    case 'layer': return [[0, 0, 0, 1, 2 * P, 1]];
    case 'carpet': return [[0, 0, 0, 1, P, 1]];
    // a stub of beeswax with its wick
    case 'candle': return collision ? [] : [[6 * P, 0, 6 * P, 10 * P, 7 * P, 10 * P], [7.5 * P, 7 * P, 7.5 * P, 8.5 * P, 9 * P, 8.5 * P, 'candle_wick']];
    // a ring of straw, and the eggs in it
    case 'nest': {
      const boxes = [[2 * P, 0, 2 * P, 14 * P, P, 14 * P], [P, 0, P, 15 * P, 3 * P, 3 * P], [P, 0, 13 * P, 15 * P, 3 * P, 15 * P],
        [P, 0, 3 * P, 3 * P, 3 * P, 13 * P], [13 * P, 0, 3 * P, 15 * P, 3 * P, 13 * P]];
      const eggs = [[5 * P, P, 5 * P, 8 * P, 4.5 * P, 8.5 * P, 'nest_egg'], [8.5 * P, P, 7.5 * P, 11.5 * P, 4.5 * P, 11 * P, 'nest_egg'], [5 * P, P, 9.5 * P, 8 * P, 4.5 * P, 13 * P, 'nest_egg']];
      return collision ? [] : boxes.concat(eggs.slice(0, Math.min(3, meta)));
    }
    // a wooden churn with its dasher (down while churning)
    case 'churn': {
      if (collision) return [[4 * P, 0, 4 * P, 12 * P, 13 * P, 12 * P]];
      const up = meta & 1 ? 0 : 2 * P;
      return [[4 * P, 0, 4 * P, 12 * P, 12 * P, 12 * P], [3.5 * P, 2 * P, 3.5 * P, 12.5 * P, 3 * P, 12.5 * P], [3.5 * P, 9 * P, 3.5 * P, 12.5 * P, 10 * P, 12.5 * P],
        [5 * P, 12 * P, 5 * P, 11 * P, 13 * P, 11 * P], [7.5 * P, 13 * P, 7.5 * P, 8.5 * P, 14 * P + up, 8.5 * P], [5.5 * P, 13 * P + up, 7.5 * P, 10.5 * P, 14 * P + up, 8.5 * P]];
    }
    // a counter under a striped awning on four posts
    case 'stall': {
      if (collision) return [[0, 0, 0, 1, 9 * P, 1]];
      return [[0, 0, 3 * P, 1, 8 * P, 1], [0, 8 * P, 2 * P, 1, 9 * P, 1],
        [0, 9 * P, 13 * P, P, 15 * P, 14 * P], [15 * P, 9 * P, 13 * P, 1, 15 * P, 14 * P], [0, 0, 0, P, 15 * P, P], [15 * P, 0, 0, 1, 15 * P, P],
        [0, 15 * P, 0, 4 * P, 1, 1, 'red_wool'], [4 * P, 15 * P, 0, 8 * P, 1, 1, 'wool'], [8 * P, 15 * P, 0, 12 * P, 1, 1, 'red_wool'], [12 * P, 15 * P, 0, 1, 1, 1, 'wool']];
    }
    // a frame with a screw and a follower plate; a cheese inside when there's one pressing
    case 'press': {
      if (collision) return [[P, 0, P, 15 * P, 1, 15 * P]];
      const boxes = [[P, 0, P, 15 * P, 2 * P, 15 * P], [P, 2 * P, 7 * P, 3 * P, 14 * P, 9 * P], [13 * P, 2 * P, 7 * P, 15 * P, 14 * P, 9 * P],
        [P, 14 * P, 6 * P, 15 * P, 16 * P, 10 * P], [7 * P, 9 * P, 7 * P, 9 * P, 14 * P, 9 * P], [4 * P, 8 * P, 4 * P, 12 * P, 9 * P, 12 * P]];
      if (meta & 1) boxes.push([5 * P, 2 * P, 5 * P, 11 * P, 8 * P, 11 * P, 'cheese_round']);
      return boxes;
    }
    // a little brass head on a pipe
    case 'sprinkler': return [[5 * P, 0, 5 * P, 11 * P, 2 * P, 11 * P], [7 * P, 2 * P, 7 * P, 9 * P, 8 * P, 9 * P], [4 * P, 8 * P, 4 * P, 12 * P, 10 * P, 12 * P]];
    // an open wooden box
    // (meta bit 0: full of water)
    case 'trough': {
      const boxes = [[0, 0, 0, 1, 3 * P, 1], [0, 3 * P, 0, 1, 10 * P, 2 * P], [0, 3 * P, 14 * P, 1, 10 * P, 1],
        [0, 3 * P, 2 * P, 2 * P, 10 * P, 14 * P], [14 * P, 3 * P, 2 * P, 1, 10 * P, 14 * P]];
      if ((meta & 1) && !collision) boxes.push([2 * P, 3 * P, 2 * P, 14 * P, 8.5 * P, 14 * P, 'pot_water']);
      return boxes;
    }
    // a clay pot on short legs (they reach down into a fire below it); the
    // seventh entry of a box names its own tile: the water or stew inside
    case 'pot': {
      if (collision) return [[2 * P, 0, 2 * P, 14 * P, 11 * P, 14 * P]];
      const boxes = [[3 * P, 0, 3 * P, 13 * P, 2 * P, 13 * P],
        [2 * P, 2 * P, 2 * P, 14 * P, 9 * P, 4 * P], [2 * P, 2 * P, 12 * P, 14 * P, 9 * P, 14 * P],
        [2 * P, 2 * P, 4 * P, 4 * P, 9 * P, 12 * P], [12 * P, 2 * P, 4 * P, 14 * P, 9 * P, 12 * P],
        // the rim, a little proud of the walls
        [P, 9 * P, P, 15 * P, 11 * P, 3 * P], [P, 9 * P, 13 * P, 15 * P, 11 * P, 15 * P],
        [P, 9 * P, 3 * P, 3 * P, 11 * P, 13 * P], [13 * P, 9 * P, 3 * P, 15 * P, 11 * P, 13 * P],
        // a tripod down into the fire (hidden inside a solid block below)
        [3 * P, -11 * P, 3 * P, 4.5 * P, 0, 4.5 * P], [11.5 * P, -11 * P, 3 * P, 13 * P, 0, 4.5 * P], [7.25 * P, -11 * P, 11.5 * P, 8.75 * P, 0, 13 * P]];
      const fill = POT_FILL[meta];
      if (fill) boxes.push([4 * P, 2 * P, 4 * P, 12 * P, (meta === 1 ? 8 : 8.5) * P, 12 * P, fill]);
      return boxes;
    }
    // seven slices; the cut face shows the sponge and the cream inside
    case 'cake': {
      const x0 = (1 + 2 * Math.min(6, meta)) * P;
      if (collision) return [[x0, 0, P, 15 * P, 8 * P, 15 * P]];
      const boxes = [[x0 + 0.002, 0, P, 15 * P, 8 * P, 15 * P]];
      if (meta) boxes.push([x0, 0, P, x0 + 0.002, 8 * P, 15 * P, 'cake_inner']);
      return boxes;
    }
    // a portal's shimmer: a thin sheet across its frame (nothing to bump into)
    case 'portal': {
      if (collision) return [];
      return [(meta & 1) ? [6 * P, 0, 0, 10 * P, 1, 1] : [0, 0, 6 * P, 1, 1, 10 * P]];
    }
    case 'coconut': return [[5 * P, 7 * P, 5 * P, 11 * P, 14 * P, 11 * P], [7 * P, 14 * P, 7 * P, 9 * P, 1, 9 * P]];   // a nut on a short stalk
    case 'lantern': {
      // body and cap (a hanging one dangles on a chain from the block above)
      const boxes = [[5 * P, 0, 5 * P, 11 * P, 7 * P, 11 * P], [6 * P, 7 * P, 6 * P, 10 * P, 9 * P, 10 * P]];
      if ((meta & 1) && !collision) boxes.push([7.5 * P, 9 * P, 7.5 * P, 8.5 * P, 1, 8.5 * P]);
      return boxes;
    }
    // a trapdoor: shut, a thin hatch at the bottom (or top) of the block; open,
    // stood up against the edge it hangs from
    case 'trapdoor': {
      const t = 3 * P;
      if (meta & 4) return [edgeBox(meta & 3, t)];
      return [(meta & 8) ? [0, 1 - t, 0, 1, 1, 1] : [0, 0, 0, 1, t, 1]];
    }
    // a wall: a post, and a lower wall out to whatever it joins
    case 'wall': {
      const top = collision ? 1.5 : 1, low = collision ? 1.5 : 13 * P;
      const boxes = [[4 * P, 0, 4 * P, 12 * P, top, 12 * P]];
      EDGE_DIRS.forEach(([dx, dz], e) => {
        if (!nb || !wallConnects(nb(dx, dz))) return;
        if (e === 0) boxes.push([5 * P, 0, 0, 11 * P, low, 4 * P]);
        else if (e === 1) boxes.push([12 * P, 0, 5 * P, 1, low, 11 * P]);
        else if (e === 2) boxes.push([5 * P, 0, 12 * P, 11 * P, low, 1]);
        else boxes.push([0, 0, 5 * P, 4 * P, low, 11 * P]);
      });
      return boxes;
    }
    case 'fence': {
      const top = collision ? 1.5 : 1;
      const boxes = [[6 * P, 0, 6 * P, 10 * P, top, 10 * P]];
      EDGE_DIRS.forEach(([dx, dz], e) => {
        if (!nb || !fenceConnects(nb(dx, dz))) return;
        // rails from the post out to the edge (one tall box for collision)
        const rails = collision ? [[0, top]] : [[6 * P, 9 * P], [12 * P, 15 * P]];
        for (const [y0, y1] of rails) {
          if (e === 0) boxes.push([7 * P, y0, 0, 9 * P, y1, 6 * P]);
          else if (e === 1) boxes.push([10 * P, y0, 7 * P, 1, y1, 9 * P]);
          else if (e === 2) boxes.push([7 * P, y0, 10 * P, 9 * P, y1, 1]);
          else boxes.push([0, y0, 7 * P, 6 * P, y1, 9 * P]);
        }
      });
      return boxes;
    }
    case 'bed': {
      // a low bed on legs, its foot toward edge (meta & 3) (toward whoever
      // set it down), its head (headboard and pillow) at the far edge
      if (collision) return [[0, 0, 0, 1, BED_TOP, 1]];
      return BED_BOXES.map((b) => turnBox(b, meta & 3));
    }
    default: return [[0, 0, 0, 1, 1, 1]];
  }
}

// a bed's boxes drawn with its foot at -z (edge 0) and its head at +z
export const BED_TOP = 9 * P;   // (the mattress's top: what you stand and land on)
const BED_BOXES = [
  [P, 0, P, 3 * P, 3 * P, 3 * P, 'oak_planks'], [13 * P, 0, P, 15 * P, 3 * P, 3 * P, 'oak_planks'],   // legs
  [P, 0, 13 * P, 3 * P, 3 * P, 15 * P, 'oak_planks'], [13 * P, 0, 13 * P, 15 * P, 3 * P, 15 * P, 'oak_planks'],
  [0, 3 * P, 0, 1, 6 * P, 1, 'oak_planks'],                    // the frame
  [0, 3 * P, 0, 1, BED_TOP, P, 'oak_planks'],                  // footboard (flush with the mattress: a sleeper's feet go over it)
  [0, 3 * P, 15 * P, 1, 13 * P, 1, 'oak_planks'],              // headboard
  [0, 6 * P, P, 1, BED_TOP, 11 * P, 'red_wool'],               // the blanket
  [0, 6 * P, 11 * P, 1, BED_TOP, 15 * P, 'wool'],              // the sheet at the head
  [2 * P, BED_TOP, 11.5 * P, 14 * P, 11 * P, 14.5 * P, 'wool'], // the pillow
];
// turn a box drawn foot-to--z so its foot is toward edge e (0 -z, 1 +x, 2 +z, 3 -x)
// as turnBox, and for 4 (facing up) and 5 (down) too
function turnBox6(b, e) {
  const [x0, y0, z0, x1, y1, z1, t] = b;
  if (e === 4) return [x0, 1 - z1, y0, x1, 1 - z0, y1, t];
  if (e === 5) return [x0, z0, 1 - y1, x1, z1, 1 - y0, t];
  return turnBox(b, e);
}

function turnBox(b, e) {
  const [x0, y0, z0, x1, y1, z1, t] = b;
  switch (e) {
    case 1: return [1 - z1, y0, x0, 1 - z0, y1, x1, t];
    case 2: return [1 - x1, y0, 1 - z1, 1 - x0, y1, 1 - z0, t];
    case 3: return [z0, y0, 1 - x1, z1, y1, 1 - x0, t];
    default: return [x0, y0, z0, x1, y1, z1, t];
  }
}

// boxes for a block in the world (world needs getBlockW and getMetaW)
// (a cooking pot is picked and outlined by its plain body, not its legs and rim)
export function worldBoxes(world, x, y, z, id, collision = false) {
  return shapeBoxes(id, world.getMetaW(x, y, z), (dx, dz) => world.getBlockW(x + dx, y, z + dz), collision || id === B.COOKING_POT);
}
