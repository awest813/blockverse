// Chunk mesher: culled faces, per-vertex ambient occlusion, smooth lighting
// sampled from the voxel light grids, texture-array UVs.
//
// Far-off chunks are meshed at a lighter level of detail (lod 1): each cube
// face lit flat from the cell it looks into, with no ambient occlusion (so
// whole hillsides and walls come out alike and the greedy merge joins them
// into a few big quads), no grass and flowers, and no faces looking into
// sealed dark caves (sky and block light both nil: there's no seeing them
// from that far). Slabs, stairs, torches, water and lava are as up close.

import * as THREE from 'three';
import { CHUNK_X, CHUNK_Y, CHUNK_Z } from '../core/constants.js';
import { fluidOf, fluidHeight, SOURCE } from '../world/fluids.js';
import { BLOCKS, R_NONE, R_SOLID, R_BLEND, R_CROSS, R_TORCH, R_SHAPE, faceVisible, isWater, B } from '../blocks/blocks.js';
import { shapeBoxes } from '../blocks/shapes.js';
import { chunkKey } from '../world/chunk.js';
import { FACE_PX, FACE_NX, FACE_PY, FACE_NY, FACE_PZ, FACE_NZ } from './atlas.js';

export const SECTION = 16, SECTIONS = CHUNK_Y / SECTION;   // a chunk is culled in 16-high sections
export const POS_SCALE = 64;   // a chunk mesh's positions and uvs are stored in 64ths of a block (GeoBuilder.build)
// added to a corner's texture layer (stored whole in 16 bits; layers stay
// under 256): that corner sways in the wind (chunkMaterial's vertex shader)
export const SWAY_FLAG = 512;
const SWAYS = new Set([B.TALL_GRASS, B.DANDELION, B.POPPY, B.CORNFLOWER, B.OAK_SAPLING, B.BIRCH_SAPLING,
  B.SPRUCE_SAPLING, B.PALM_SAPLING, B.KELP, B.SEAGRASS]);
const OPACITY = new Uint8Array(BLOCKS.length);
for (const b of BLOCKS) if (b) OPACITY[b.id] = b.opacity;
// full opaque cubes: a face against one is never drawn (see faceVisible)
const SOLID_CUBE = new Uint8Array(BLOCKS.length);
for (const b of BLOCKS) if (b && b.render === R_SOLID) SOLID_CUBE[b.id] = 1;

// Face tables. corners are CCW seen from outside; uv matches corner order
// (u runs left to right as seen from outside, so no face is mirrored).
// ao tangent axes: for each face, the two axes spanning the face plane.
const FACES = [
  { face: FACE_PX, dir: [1, 0, 0], shade: 0.6, ta: 1, tb: 2, corners: [[1, 0, 0], [1, 1, 0], [1, 1, 1], [1, 0, 1]], uvs: [[1, 0], [1, 1], [0, 1], [0, 0]] },
  { face: FACE_NX, dir: [-1, 0, 0], shade: 0.6, ta: 1, tb: 2, corners: [[0, 0, 1], [0, 1, 1], [0, 1, 0], [0, 0, 0]], uvs: [[1, 0], [1, 1], [0, 1], [0, 0]] },
  { face: FACE_PY, dir: [0, 1, 0], shade: 1.0, ta: 0, tb: 2, corners: [[0, 1, 1], [1, 1, 1], [1, 1, 0], [0, 1, 0]], uvs: [[0, 1], [1, 1], [1, 0], [0, 0]] },
  { face: FACE_NY, dir: [0, -1, 0], shade: 0.5, ta: 0, tb: 2, corners: [[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]], uvs: [[0, 0], [1, 0], [1, 1], [0, 1]] },
  { face: FACE_PZ, dir: [0, 0, 1], shade: 0.8, ta: 0, tb: 1, corners: [[0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]], uvs: [[0, 0], [1, 0], [1, 1], [0, 1]] },
  { face: FACE_NZ, dir: [0, 0, -1], shade: 0.8, ta: 0, tb: 1, corners: [[1, 0, 0], [0, 0, 0], [0, 1, 0], [1, 1, 0]], uvs: [[0, 0], [1, 0], [1, 1], [0, 1]] },
];

// per face, per corner: the two in-plane offsets (A then B) used for AO and
// smooth light, precomputed so the hot loop allocates nothing
for (const f of FACES) {
  f.offs = f.corners.map((c) => {
    const a = [0, 0, 0], b = [0, 0, 0];
    a[f.ta] = c[f.ta] === 1 ? 1 : -1;
    b[f.tb] = c[f.tb] === 1 ? 1 : -1;
    return [...a, ...b];
  });
}

// how each face's uv follows its corners: for u and v, the in-plane axis it
// runs along and whether it runs against it (so a merged face of w x h
// cells can carry uvs running 0..w and 0..h, the texture repeating)
for (const f of FACES) {
  f.uvAxis = [0, 1].map((comp) => {
    for (const k of [f.ta, f.tb]) {
      if (f.corners.every((c, i) => f.uvs[i][comp] === c[k])) return [k, false];
      if (f.corners.every((c, i) => f.uvs[i][comp] === 1 - c[k])) return [k, true];
    }
    throw new Error('face uv map');
  });
  f.normalAxis = f.dir[0] ? 0 : f.dir[1] ? 1 : 2;
}

// ---- merging (greedy meshing) ----
// A cube face lit and tinted the same at all four corners looks just like
// its neighbour in the same plane if that's the same block face, light and
// tint: such runs are merged into one quad (most of the ground, walls and
// cave rock), cutting the triangles drawn by a fifth to a quarter. Each
// cell holds its face's look: texture layer (-1: nothing to merge there),
// sky and block light, and tint (r, g, b packed).
const VOLUME = CHUNK_X * CHUNK_Y * CHUNK_Z;
const DIMS = [CHUNK_X, CHUNK_Y, CHUNK_Z];
const mLayer = new Int16Array(6 * VOLUME).fill(-1);
const mSky = new Float32Array(6 * VOLUME), mBlk = new Float32Array(6 * VOLUME);
const mTint = new Int32Array(6 * VOLUME);
const mergeSlices = new Uint16Array(6 * CHUNK_Y);   // faces waiting per (face, slice along its normal)
const sameLook = (i, j) => mLayer[j] === mLayer[i] && mSky[j] === mSky[i] && mBlk[j] === mBlk[i] && mTint[j] === mTint[i];

const AO_LEVELS = [0.45, 0.62, 0.8, 1.0];

// ---- biome colours ----
// Grass, oak leaves and water take a tint from the climate where they grow:
// lush and dark in swamps, sun-bleached toward the deserts, cool and blue-
// green in the cold. (Spruce and birch keep their own colours.) Multipliers
// on the textures' green, near 1 in temperate country.
const sstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const mix3 = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
function climateTints(t, m) {
  // temperature: cold blue-green -> temperate -> warm yellow-green
  let grass = t < 0.45 ? mix3([0.74, 0.9, 1.0], [1, 1, 1], sstep(0.1, 0.45, t)) : mix3([1, 1, 1], [1.12, 1.05, 0.74], sstep(0.55, 0.9, t));
  // dry and warm: straw yellow; wet (and not frozen): deep swampy olive
  grass = mix3(grass, [1.2, 1.04, 0.55], sstep(0.48, 0.28, m) * sstep(0.5, 0.75, t));
  grass = mix3(grass, [0.6, 0.72, 0.42], sstep(0.58, 0.78, m) * sstep(0.3, 0.45, t));
  const foliage = mix3([1, 1, 1], grass, 0.8);
  // water: murky green in the wet lowlands, steely blue in the cold
  let water = mix3([1, 1, 1], [0.62, 0.82, 0.6], sstep(0.6, 0.8, m) * sstep(0.3, 0.45, t));
  water = mix3(water, [0.86, 0.93, 1.06], sstep(0.4, 0.15, t));
  return [grass, foliage, water];
}
// per chunk, 3 tints (grass, foliage, water) x rgb per column; climate only
// depends on (x, z), so this is worked out once per chunk
function chunkTints(world, chunk) {
  if (chunk.tints) return chunk.tints;
  const out = new Float32Array(CHUNK_X * CHUNK_Z * 9);
  const gen = world.gen;
  for (let x = 0; x < CHUNK_X; x++) {
    for (let z = 0; z < CHUNK_Z; z++) {
      const c = gen?.climateAt ? gen.climateAt(chunk.cx * CHUNK_X + x, chunk.cz * CHUNK_Z + z) : { t: 0.5, m: 0.5 };
      const k = (x * CHUNK_Z + z) * 9;
      let i = 0;
      for (const rgb of climateTints(c.t, c.m)) for (const v of rgb) out[k + i++] = v;
    }
  }
  chunk.tints = out;
  return out;
}
const TINTED = new Map();   // block id -> which tint (0 grass, 1 foliage, 2 water)
const NO_TINT = new Float32Array(12).fill(1);

// texture coords from a point on each face (FACES order), so part-block
// boxes show the matching part of the tile
const FACE_UV = [
  (p) => [1 - p[2], p[1]], (p) => [p[2], p[1]],
  (p) => [p[0], p[2]], (p) => [p[0], p[2]],
  (p) => [p[0], p[1]], (p) => [1 - p[0], p[1]],
];

// Vertex data in typed arrays that grow as needed and are reused from chunk
// to chunk (meshing is one at a time), so building a mesh makes no garbage
// beyond the arrays it hands to the GPU.
class GeoBuilder {
  constructor() {
    this.cap = 0;
    this.reserve(8192);
    this.vcount = 0;
    this.icount = 0;
  }

  reserve(n) {
    if (n <= this.cap) return;
    let cap = Math.max(this.cap * 2, n);
    this.qsec = ((old) => { const a = new Uint8Array(cap / 4 + 1); if (old) a.set(old); return a; })(this.qsec);
    const grow = (old, per, T) => { const a = new T(cap * per); if (old) a.set(old); return a; };
    this.pos = grow(this.pos, 3, Float32Array);
    this.uvw = grow(this.uvw, 3, Float32Array);
    this.light = grow(this.light, 2, Float32Array);
    this.tint = grow(this.tint, 3, Uint8Array);
    this.index = grow(this.index, 1.5, Uint32Array);
    this.cap = cap;
  }

  reset() { this.vcount = 0; this.icount = 0; return this; }

  // tints: 4 x rgb per corner (biome colour), or all ones
  // sway: the corners up top move with the wind (chunkMaterial: the layer
  // carries SWAY_FLAG there)
  quad(px, py, pz, corners, uvs, layer, lights, flip, tints = NO_TINT, sway = false) {
    const vi = this.vcount;
    if (vi + 4 > this.cap) this.reserve(vi + 4);
    const { pos, uvw, light, tint, index } = this;
    this.qsec[vi >> 2] = py < 0 ? 0 : py >= CHUNK_Y ? SECTIONS - 1 : py >> 4;   // (the block's own section, whatever its corners)
    for (let i = 0; i < 4; i++) {
      const c = corners[i], v = vi + i;
      pos[v * 3] = px + c[0]; pos[v * 3 + 1] = py + c[1]; pos[v * 3 + 2] = pz + c[2];
      uvw[v * 3] = uvs[i][0]; uvw[v * 3 + 1] = uvs[i][1]; uvw[v * 3 + 2] = sway && c[1] > 0.5 ? layer + SWAY_FLAG : layer;
      light[v * 2] = lights[i * 2]; light[v * 2 + 1] = lights[i * 2 + 1];
      // biome tint, 0..2 in a byte each (most are 1: stored as 128)
      for (let j = 0; j < 3; j++) tint[v * 3 + j] = Math.max(0, Math.min(255, Math.round(tints[i * 3 + j] * 128)));
    }
    let k = this.icount;
    if (flip) { index[k++] = vi + 1; index[k++] = vi + 2; index[k++] = vi + 3; index[k++] = vi + 1; index[k++] = vi + 3; index[k++] = vi; }
    else { index[k++] = vi; index[k++] = vi + 1; index[k++] = vi + 2; index[k++] = vi; index[k++] = vi + 2; index[k++] = vi + 3; }
    this.icount = k;
    this.vcount += 4;
  }

  build() {
    const n = this.vcount;
    if (n === 0) return null;
    const g = new THREE.BufferGeometry();
    // packed small for the GPU (17 bytes a corner, not 35): position and uv
    // in 64ths of a block in 16 bits (the chunk is 16 x 128, a merged face's
    // uv at most 16), the texture layer whole beside the uv, and the light in
    // a byte a channel; chunkMaterial's vertex shader unpacks them
    const pos = new Uint16Array(n * 3), uvw = new Uint16Array(n * 3), light = new Uint8Array(n * 2);
    for (let i = 0; i < n * 3; i++) pos[i] = Math.round(this.pos[i] * POS_SCALE);
    for (let i = 0; i < n * 3; i += 3) {
      uvw[i] = Math.round(this.uvw[i] * POS_SCALE); uvw[i + 1] = Math.round(this.uvw[i + 1] * POS_SCALE); uvw[i + 2] = this.uvw[i + 2];
    }
    for (let i = 0; i < n * 2; i++) light[i] = Math.round(this.light[i] * 255);
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('aUvw', new THREE.BufferAttribute(uvw, 3));
    g.setAttribute('aLight', new THREE.BufferAttribute(light, 2, true));
    g.setAttribute('aTint', new THREE.BufferAttribute(this.tint.slice(0, n * 3), 3, true));
    // the triangles in order of section, bottom up, so that a run of
    // sections is one draw range (cave culling: World.updateCulling);
    // secStart[s] is where section s starts in the index, secStart[8] the end
    const quads = n >> 2, counts = new Uint32Array(SECTIONS + 1);
    for (let q = 0; q < quads; q++) counts[this.qsec[q] + 1]++;
    for (let i = 1; i <= SECTIONS; i++) counts[i] += counts[i - 1];
    const secStart = Uint32Array.from(counts, (c) => c * 6);
    const idx = n < 65536 ? new Uint16Array(this.icount) : new Uint32Array(this.icount);
    const src = this.index;
    for (let q = 0; q < quads; q++) {
      const o = counts[this.qsec[q]]++ * 6, i = q * 6;
      for (let k = 0; k < 6; k++) idx[o + k] = src[i + k];
    }
    g.setIndex(new THREE.BufferAttribute(idx, 1));
    g.userData.secStart = secStart;
    return g;
  }
}
const opaqueBuilder = new GeoBuilder(), waterBuilder = new GeoBuilder();

// The chunk with a one-block border, y from -1 to CHUNK_Y: blocks, sky
// light and block light (reused between chunks: meshing is one at a time).
// Same rules as the world accessors: unloaded = solid and sky-lit, below
// the world = bedrock and dark, above it = air in full sky.
const PAD_X = CHUNK_X + 2, PAD_Z = CHUNK_Z + 2, PAD_Y = CHUNK_Y + 2;
const padBlocks = new Uint16Array(PAD_X * PAD_Z * PAD_Y);
// the same offsets as steps in the padded arrays: per face, the normal's
// step, then per corner A's and B's (x moves PAD_Z*PAD_Y, z PAD_Y, y 1)
const padStep = (dx, dy, dz) => (dx * PAD_Z + dz) * PAD_Y + dy;
for (const f of FACES) {
  f.pd = padStep(f.dir[0], f.dir[1], f.dir[2]);
  f.pOffs = new Int32Array(8);
  f.offs.forEach((o, i) => { f.pOffs[i * 2] = padStep(o[0], o[1], o[2]); f.pOffs[i * 2 + 1] = padStep(o[3], o[4], o[5]); });
}
const padSky = new Uint8Array(PAD_X * PAD_Z * PAD_Y);
const padLight = new Uint8Array(PAD_X * PAD_Z * PAD_Y);
function fillPadded(chunk, chunkAt, baseX, baseZ) {
  for (let px = 0; px < PAD_X; px++) {
    for (let pz = 0; pz < PAD_Z; pz++) {
      const wx = baseX + px - 1, wz = baseZ + pz - 1;
      const c = chunkAt(wx, wz);
      const col = (px * PAD_Z + pz) * PAD_Y;
      padBlocks[col] = B.BEDROCK; padSky[col] = 0; padLight[col] = 0;                    // y = -1
      padBlocks[col + PAD_Y - 1] = B.AIR; padSky[col + PAD_Y - 1] = 15; padLight[col + PAD_Y - 1] = 0;   // y = CHUNK_Y
      const src = ((wx & 15) * CHUNK_Z + (wz & 15)) * CHUNK_Y;
      if (c && c.hasBlocks) padBlocks.set(c.blocks.subarray(src, src + CHUNK_Y), col + 1);
      else padBlocks.fill(B.BEDROCK, col + 1, col + 1 + CHUNK_Y);
      if (c && c.hasLight) { padSky.set(c.skyLight.subarray(src, src + CHUNK_Y), col + 1); padLight.set(c.blockLight.subarray(src, src + CHUNK_Y), col + 1); }
      else { padSky.fill(15, col + 1, col + 1 + CHUNK_Y); padLight.fill(0, col + 1, col + 1 + CHUNK_Y); }
    }
  }
}

// Build geometries for one chunk. `world` provides cross-chunk access.
// (if a build throws partway, faces it set aside mustn't turn up in the next chunk)
function clearMerge() {
  for (let i = 0; i < mergeSlices.length; i++) if (mergeSlices[i]) mergeSlices[i] = 0;
  mLayer.fill(-1);
}

export function buildChunkGeometry(world, chunk, atlas, lod = 0) {
  try {
    return buildChunkGeometryInner(world, chunk, atlas, lod);
  } catch (err) {
    clearMerge();
    throw err;
  }
}

function buildChunkGeometryInner(world, chunk, atlas, lod) {
  const opaque = opaqueBuilder.reset();
  const water = waterBuilder.reset();

  const baseX = chunk.cx * CHUNK_X;
  const baseZ = chunk.cz * CHUNK_Z;

  // Hot path: look the 3×3 neighbourhood of chunks up once and read their
  // arrays directly (same rules as the world accessors: unloaded = solid
  // and sky-lit, above the world = air)
  const near = [];
  for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) near.push(world.chunks.get(chunkKey(chunk.cx + dx, chunk.cz + dz)));
  const chunkAt = (wx, wz) => {
    const dx = (wx >> 4) - chunk.cx, dz = (wz >> 4) - chunk.cz;
    if (dx < -1 || dx > 1 || dz < -1 || dz > 1) return world.chunks.get(chunkKey(wx >> 4, wz >> 4));
    return near[(dx + 1) * 3 + dz + 1];
  };
  // Every lookup the faces make stays within a block of the chunk, so copy
  // the chunk and a one-block border of its neighbours (and a layer below
  // and above the world) into flat arrays once, and read those: far cheaper
  // than finding the chunk on every one of the ~60 lookups a face makes
  fillPadded(chunk, chunkAt, baseX, baseZ);
  const PB = padBlocks, PS = padSky, PL = padLight;
  const pidx = (wx, wy, wz) => ((wx - baseX + 1) * PAD_Z + (wz - baseZ + 1)) * PAD_Y + wy + 1;
  const getBlock = (wx, wy, wz) => PB[pidx(wx, wy, wz)];
  const getSky = (wx, wy, wz) => PS[pidx(wx, wy, wz)];
  const getBlockLight = (wx, wy, wz) => PL[pidx(wx, wy, wz)];
  const metaAt = (wx, wy, wz) => { const c = chunkAt(wx, wz); return c ? c.getMeta(wx & 15, wy, wz & 15) : 0; };
  const cornerH = [0, 0, 0, 0];   // a fluid cell's surface height at its four top corners (x + 2z)
  const aoVals = [0, 0, 0, 0];
  const off = [0, 0, 0];

  const lights = new Float32Array(8);
  if (!TINTED.size) {
    TINTED.set(B.GRASS, 0).set(B.TALL_GRASS, 0).set(B.OAK_LEAVES, 1).set(B.WATER, 2);
  }
  const colTints = chunkTints(world, chunk);
  const tints = new Float32Array(12);
  // fill `tints` for a block in column (x, z); `side` fades a grass block's
  // side from tinted (its grassy lip) to plain (the dirt) down the face
  const tintFor = (which, x, z, corners = null) => {
    const k = (x * CHUNK_Z + z) * 9 + which * 3;
    for (let i = 0; i < 4; i++) {
      const s = corners ? corners[i][1] : 1;   // 1 at the top edge, 0 at the bottom
      for (let j = 0; j < 3; j++) tints[i * 3 + j] = 1 + (colTints[k + j] - 1) * s;
    }
    return tints;
  };

  const blocks = chunk.blocks, AIR = B.AIR;
  for (let x = 0; x < CHUNK_X; x++) {
    for (let z = 0; z < CHUNK_Z; z++) {
      // only up to the column's highest block (the air above is half the chunk)
      const col = (x * CHUNK_Z + z) * CHUNK_Y;
      let top = CHUNK_Y - 1;
      while (top >= 0 && blocks[col + top] === AIR) top--;
      for (let y = 0; y <= top; y++) {
        const id = blocks[col + y];
        if (id === AIR) continue;
        const info = BLOCKS[id];
        const render = info.render;
        if (render === R_NONE) continue;

        const wx = baseX + x, wz = baseZ + z;

        if (render === R_CROSS || render === R_TORCH) {
          // (far off, grass and flowers are left out: kelp still has its water)
          if (lod && render === R_CROSS) { if (!info.waterlogged) continue; }
          else {
          // two crossed quads, double-sided, lit from own cell
          const sky = getSky(wx, y, wz) / 15;
          const bl = getBlockLight(wx, y, wz) / 15;
          for (let i = 0; i < 4; i++) { lights[i * 2] = sky; lights[i * 2 + 1] = bl; }
          const layer = atlas.faceLayer(id, FACE_PX);
          const a = 0.146, b = 0.854;
          let quads = [
            [[a, 0, a], [b, 0, b], [b, 1, b], [a, 1, a]],
            [[a, 0, b], [b, 0, a], [b, 1, a], [a, 1, b]],
          ];
          // a torch on a wall: its foot against the wall (edge meta & 3), raised,
          // and leaning out into the room
          if (render === R_TORCH) {
            const m = chunk.getMeta(x, y, z);
            if (m & 4) {
              const [ex, ez] = [[0, -1], [1, 0], [0, 1], [-1, 0]][m & 3];
              quads = quads.map((q) => q.map(([vx, vy, vz]) => {
                const k = vy === 0 ? 0.36 : 0.06;
                return [vx + ex * k, vy + 0.2, vz + ez * k];
              }));
            }
          }
          const uv = [[0, 0], [1, 0], [1, 1], [0, 1]];
          const ct = TINTED.has(id) ? tintFor(TINTED.get(id), x, z) : NO_TINT;
          // grass, flowers and saplings bend in the wind; kelp and seagrass
          // with the current (a column of kelp only at its tip)
          const sway = SWAYS.has(id) && getBlock(wx, y + 1, wz) !== id;
          for (const q of quads) {
            opaque.quad(x, y, z, q, uv, layer, lights, false, ct, sway);
            const rev = [q[3], q[2], q[1], q[0]];
            const uvRev = [[0, 1], [1, 1], [1, 0], [0, 0]];
            opaque.quad(x, y, z, rev, uvRev, layer, lights, false, ct, sway);
          }
          }
          // kelp and seagrass stand in water: draw the water around them too
          if (!info.waterlogged) continue;
        }

        if (render === R_SHAPE) {
          // slabs, stairs, doors, fences...: smooth light per corner, from the
          // cell the face looks into and its neighbours along the cell edges
          const ownSky = getSky(wx, y, wz), ownBl = getBlockLight(wx, y, wz);
          const boxes = shapeBoxes(id, chunk.getMeta(x, y, z), (dx, dz) => getBlock(wx + dx, y, wz + dz));
          for (const bx of boxes) {
            for (let fi = 0; fi < 6; fi++) {
              const f = FACES[fi];
              const d = f.dir;
              // faces flush with the cell edge hide against opaque neighbours
              const flush = (d[0] === 1 && bx[3] === 1) || (d[0] === -1 && bx[0] === 0) ||
                (d[1] === 1 && bx[4] === 1) || (d[1] === -1 && bx[1] === 0) ||
                (d[2] === 1 && bx[5] === 1) || (d[2] === -1 && bx[2] === 0);
              if (flush && OPACITY[getBlock(wx + d[0], y + d[1], wz + d[2])] >= 15) continue;
              const corners = f.corners.map((c) => [c[0] ? bx[3] : bx[0], c[1] ? bx[4] : bx[1], c[2] ? bx[5] : bx[2]]);
              const uvs = corners.map(FACE_UV[fi]);
              // a box reaching below its cell (a pot's legs): sample the tile's
              // bottom rows rather than smearing its edge
              if (bx[1] < 0) for (const uv of uvs) if (fi !== 2 && fi !== 3) uv[1] += 1;
              const ox = wx + (flush ? d[0] : 0), oy = y + (flush ? d[1] : 0), oz = wz + (flush ? d[2] : 0);
              for (let i = 0; i < 4; i++) {
                const c = corners[i];
                // neighbours only where the corner sits on the cell's edge
                const ea = c[f.ta] === 0 ? -1 : c[f.ta] === 1 ? 1 : 0;
                const eb = c[f.tb] === 0 ? -1 : c[f.tb] === 1 ? 1 : 0;
                let skyAcc = 0, blAcc = 0, cnt = 0;
                for (let a = 0; a <= (ea ? 1 : 0); a++) {
                  for (let b = 0; b <= (eb ? 1 : 0); b++) {
                    off[0] = off[1] = off[2] = 0;
                    off[f.ta] += a * ea; off[f.tb] += b * eb;
                    const gx = ox + off[0], gy = oy + off[1], gz = oz + off[2];
                    if (OPACITY[getBlock(gx, gy, gz)] >= 15) continue;
                    skyAcc += getSky(gx, gy, gz); blAcc += getBlockLight(gx, gy, gz); cnt++;
                  }
                }
                if (!cnt) { skyAcc = ownSky; blAcc = ownBl; cnt = 1; }
                lights[i * 2] = (skyAcc / cnt / 15) * f.shade;
                lights[i * 2 + 1] = (blAcc / cnt / 15) * f.shade;
              }
              opaque.quad(x, y, z, corners, uvs, bx[6] ? atlas.layer(bx[6]) : atlas.faceLayer(id, f.face), lights, false);
            }
          }
          continue;
        }

        // buried: every neighbour a full opaque cube, so not a face to draw
        // (most of a chunk; one look at six array cells instead of six faces)
        const pi = pidx(wx, y, wz);
        if (SOLID_CUBE[PB[pi + 1]] && SOLID_CUBE[PB[pi - 1]] && SOLID_CUBE[PB[pi + PAD_Y]] && SOLID_CUBE[PB[pi - PAD_Y]]
          && SOLID_CUBE[PB[pi + PAD_Z * PAD_Y]] && SOLID_CUBE[PB[pi - PAD_Z * PAD_Y]]) continue;

        // waterlogged plants render their cell as water from here on
        const rid = info.waterlogged ? B.WATER : id;
        const isFluid = rid === B.WATER || rid === B.LAVA;
        // lava is opaque and glows; water is see-through
        const target = render === R_BLEND && rid !== B.LAVA || info.waterlogged ? water : opaque;
        const orient = chunk.getMeta(x, y, z);
        // a fluid's surface drops when there is no more of it above
        const above = getBlock(wx, y + 1, wz);
        // water under ice fills its cell (no gap below the ice)
        const fluidAbove = (a) => (rid === B.WATER ? isWater(a) || a === B.ICE : a === rid);
        const topY = isFluid && !fluidAbove(above) ? 0.875 : 1;
        // a fluid's surface slopes with its level: each top corner the mean
        // of the cells of the same fluid that share it (so neighbours meet)
        if (topY !== 1) {
          for (let k = 0; k < 4; k++) {
            const ox = k & 1, oz = k >> 1;
            let sum = 0, n = 0;
            for (let c = 0; c < 4 && n >= 0; c++) {
              const ax = wx + ox - 1 + (c & 1), az = wz + oz - 1 + (c >> 1);
              const a = getBlock(ax, y, az);
              if (fluidOf(a) !== rid) continue;
              if (fluidAbove(getBlock(ax, y + 1, az))) { n = -1; break; }   // (a fall beside: full height)
              sum += fluidHeight(a === rid ? metaAt(ax, y, az) : SOURCE);
              n++;
            }
            cornerH[k] = n < 0 ? 1 : sum / n;
          }
        }

        for (let fi = 0; fi < 6; fi++) {
          const f = FACES[fi];
          const ni = pi + f.pd;   // the cell this face looks into
          const nId = PB[ni];
          if (!faceVisible(rid, nId)) continue;

          const layer = atlas.faceLayer(rid, f.face, orient);

          if (lod) {
            // far off: flat light from the cell it faces, no AO; and a face
            // into a sealed cave (no light of either kind) isn't drawn
            const ns = PS[ni], nb = PL[ni];
            if (ns === 0 && nb === 0 && target === opaque) continue;
            const sky = (ns / 15) * f.shade, bl = (nb / 15) * f.shade;
            for (let vi = 0; vi < 4; vi++) { lights[vi * 2] = sky; lights[vi * 2 + 1] = bl; aoVals[vi] = 3; }
          } else
          // Per-vertex AO + smooth light, from the cells in the plane one
          // step along the normal: the one faced, its two edge neighbours
          // toward this corner (a, q) and the diagonal (c)
          for (let vi = 0; vi < 4; vi++) {
            const ai = ni + f.pOffs[vi * 2], qi = ni + f.pOffs[vi * 2 + 1], ci = ai + f.pOffs[vi * 2 + 1];
            const oa = OPACITY[PB[ai]] >= 15, oq = OPACITY[PB[qi]] >= 15, oc = OPACITY[PB[ci]] >= 15;
            const ao = oa && oq ? 0 : 3 - ((oa ? 1 : 0) + (oq ? 1 : 0) + (oc ? 1 : 0));
            aoVals[vi] = ao;

            // smooth light: average the open ones of the 4 cells around this vertex
            let skyAcc = 0, blAcc = 0, cnt = 0;
            if (OPACITY[PB[ni]] < 15) { skyAcc += PS[ni]; blAcc += PL[ni]; cnt++; }
            if (!oa) { skyAcc += PS[ai]; blAcc += PL[ai]; cnt++; }
            if (!oq) { skyAcc += PS[qi]; blAcc += PL[qi]; cnt++; }
            if (!oc) { skyAcc += PS[ci]; blAcc += PL[ci]; cnt++; }
            if (cnt === 0) { skyAcc = PS[ni]; blAcc = PL[ni]; cnt = 1; }
            const mod = AO_LEVELS[ao] * f.shade;
            lights[vi * 2] = (skyAcc / cnt / 15) * mod;
            lights[vi * 2 + 1] = (blAcc / cnt / 15) * mod;
          }

          // flip quad diagonal to avoid AO anisotropy
          const flip = aoVals[0] + aoVals[2] < aoVals[1] + aoVals[3];

          let corners = f.corners;
          if ((isFluid && topY !== 1) || (id === B.CACTUS)) {
            // clone and shrink: fluid top drop / cactus inset sides
            corners = f.corners.map((c) => [...c]);
            if (isFluid) for (const c of corners) { if (c[1] === 1) c[1] = cornerH[c[0] + c[2] * 2]; }
            if (id === B.CACTUS && f.dir[1] === 0) {
              for (const c of corners) {
                if (f.dir[0] === 1) c[0] = 0.9375; else if (f.dir[0] === -1) c[0] = 0.0625;
                if (f.dir[2] === 1) c[2] = 0.9375; else if (f.dir[2] === -1) c[2] = 0.0625;
              }
            }
          }

          // biome colour: grass tops and leaves whole, a grass block's sides
          // fading out down to the dirt, water by the climate
          let ft = NO_TINT;
          const tw = TINTED.get(rid);
          if (tw !== undefined && !(rid === B.GRASS && f.dir[1] === -1)) ft = tintFor(tw, x, z, rid === B.GRASS && f.dir[1] === 0 ? corners : null);
          // the same all over: set it aside to merge with its neighbours
          if (target === opaque && corners === f.corners && lights[0] === lights[2] && lights[0] === lights[4] && lights[0] === lights[6]
            && lights[1] === lights[3] && lights[1] === lights[5] && lights[1] === lights[7]) {
            const r = Math.round(ft[0] * 128), g = Math.round(ft[1] * 128), bl = Math.round(ft[2] * 128);
            let sameTint = true;   // (every corner's every channel: a grass side's tinted lip differs top to bottom)
            for (let q = 3; q < 12 && sameTint; q += 3) sameTint = Math.round(ft[q] * 128) === r && Math.round(ft[q + 1] * 128) === g && Math.round(ft[q + 2] * 128) === bl;
            if (sameTint) {
              const ci = fi * VOLUME + (x * CHUNK_Z + z) * CHUNK_Y + y;
              mLayer[ci] = layer; mSky[ci] = lights[0]; mBlk[ci] = lights[1]; mTint[ci] = (r << 16) | (g << 8) | bl;
              mergeSlices[fi * CHUNK_Y + (f.normalAxis === 0 ? x : f.normalAxis === 1 ? y : z)]++;
              continue;
            }
          }
          target.quad(x, y, z, corners, f.uvs, layer, lights, flip, ft);
        }
      }
    }
  }

  emitMerged(opaque);
  return { opaqueGeo: opaque.build(), waterGeo: water.build(), vis: sectionLinks(chunk) };
}

// Which of a section's six sides can be seen from which others, through
// the cells in it that don't hide what's behind them (anything but a full
// opaque cube): links[s * 6 + f] is a bit for each side reachable from side
// f (sides: +x -x +y -y +z -z). Cave culling walks these (World.updateCulling).
const secSeen = new Uint8Array(SECTION * SECTION * SECTION);
const secStack = new Int16Array(SECTION * SECTION * SECTION);
function sectionLinks(chunk) {
  const links = new Uint8Array(SECTIONS * 6);
  const blocks = chunk.blocks, S = SECTION;
  for (let sec = 0; sec < SECTIONS; sec++) {
    const y0 = sec * S;
    // all open or all shut: no need to walk it
    let open = 0;
    for (let x = 0; x < S; x++) for (let z = 0; z < S; z++) {
      const col = (x * CHUNK_Z + z) * CHUNK_Y + y0;
      for (let y = 0; y < S; y++) if (!SOLID_CUBE[blocks[col + y]]) open++;
    }
    if (open === 0) continue;
    if (open === S * S * S) { links.fill(63, sec * 6, sec * 6 + 6); continue; }
    secSeen.fill(0);
    for (let start = 0; start < S * S * S; start++) {
      if (secSeen[start]) continue;
      const sx = start >> 8, sz = (start >> 4) & 15, sy = start & 15;
      if (SOLID_CUBE[blocks[(sx * CHUNK_Z + sz) * CHUNK_Y + y0 + sy]]) { secSeen[start] = 1; continue; }
      // one pocket of open cells: which sides does it touch?
      let sides = 0, top = 0;
      secStack[top++] = start; secSeen[start] = 1;
      while (top) {
        const c = secStack[--top], x = c >> 8, z = (c >> 4) & 15, y = c & 15;
        if (x === S - 1) sides |= 1; if (x === 0) sides |= 2;
        if (y === S - 1) sides |= 4; if (y === 0) sides |= 8;
        if (z === S - 1) sides |= 16; if (z === 0) sides |= 32;
        // (x, z, y) neighbours inside the section
        if (x < S - 1) top = secPush(c + 256, blocks, x + 1, z, y0 + y, top);
        if (x > 0) top = secPush(c - 256, blocks, x - 1, z, y0 + y, top);
        if (z < S - 1) top = secPush(c + 16, blocks, x, z + 1, y0 + y, top);
        if (z > 0) top = secPush(c - 16, blocks, x, z - 1, y0 + y, top);
        if (y < S - 1) top = secPush(c + 1, blocks, x, z, y0 + y + 1, top);
        if (y > 0) top = secPush(c - 1, blocks, x, z, y0 + y - 1, top);
      }
      for (let f = 0; f < 6; f++) if (sides & (1 << f)) links[sec * 6 + f] |= sides;
    }
  }
  return links;
}
function secPush(c, blocks, x, z, y, top) {
  if (secSeen[c]) return top;
  secSeen[c] = 1;
  if (SOLID_CUBE[blocks[(x * CHUNK_Z + z) * CHUNK_Y + y]]) return top;
  secStack[top] = c;
  return top + 1;
}

// Greedy-merge the faces set aside in buildChunkGeometry and emit them
// (clearing the cells for the next chunk as it goes).
const mLights = new Float32Array(8), mTints = new Float32Array(12);
const mCorners = [[0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0]], mUvs = [[0, 0], [0, 0], [0, 0], [0, 0]];
function emitMerged(out) {
  const STRIDE = [CHUNK_Z * CHUNK_Y, 1, CHUNK_Y];   // cell index steps along x, y, z
  const p = [0, 0, 0];
  for (let fi = 0; fi < 6; fi++) {
    const f = FACES[fi], n = f.normalAxis, a = f.ta, b = f.tb, A = DIMS[a], Bd = DIMS[b];
    const sa = STRIDE[a], sb = STRIDE[b];
    for (let s = 0; s < DIMS[n]; s++) {
      if (!mergeSlices[fi * CHUNK_Y + s]) continue;
      mergeSlices[fi * CHUNK_Y + s] = 0;
      const base = fi * VOLUME + s * STRIDE[n];
      for (let j = 0; j < Bd; j++) {
        for (let i = 0; i < A; i++) {
          const c0 = base + i * sa + j * sb;
          if (mLayer[c0] < 0) continue;
          // as wide as it goes along a, then as tall as whole rows allow along b
          let w = 1;
          while (i + w < A && (a !== 1 || (i + w) % SECTION) && sameLook(c0, c0 + w * sa)) w++;
          let h = 1;
          grow: for (; j + h < Bd && (b !== 1 || (j + h) % SECTION); h++) {
            const row = c0 + h * sb;
            for (let k = 0; k < w; k++) if (!sameLook(c0, row + k * sa)) break grow;
          }
          const layer = mLayer[c0], sky = mSky[c0], blk = mBlk[c0], tint = mTint[c0];
          for (let jj = 0; jj < h; jj++) for (let k = 0; k < w; k++) mLayer[c0 + jj * sb + k * sa] = -1;
          // the quad: corners stretched over w x h, uvs running 0..w and 0..h
          const size = [1, 1, 1];
          size[a] = w; size[b] = h;
          for (let c = 0; c < 4; c++) {
            const fc = f.corners[c];
            mCorners[c][0] = fc[0] * size[0]; mCorners[c][1] = fc[1] * size[1]; mCorners[c][2] = fc[2] * size[2];
            for (let comp = 0; comp < 2; comp++) {
              const [k, rev] = f.uvAxis[comp];
              mUvs[c][comp] = rev ? (1 - fc[k]) * size[k] : fc[k] * size[k];
            }
          }
          const r = (tint >> 16) & 255, g = (tint >> 8) & 255, bl = tint & 255;
          for (let c = 0; c < 4; c++) { mLights[c * 2] = sky; mLights[c * 2 + 1] = blk; mTints[c * 3] = r / 128; mTints[c * 3 + 1] = g / 128; mTints[c * 3 + 2] = bl / 128; }
          p[n] = s; p[a] = i; p[b] = j;
          out.quad(p[0], p[1], p[2], mCorners, mUvs, layer, mLights, false, mTints);
        }
      }
    }
  }
}
