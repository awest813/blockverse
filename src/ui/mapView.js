// The map: while one's held, a panel in the corner shows the land round you
// from above, a block to a pixel, north up: the colour of each column's top
// block, shaded by the lie of the land, water by its depth, and parchment
// where the world isn't loaded. Your arrow in the middle, your bed if it's
// in sight. A slice is redrawn each frame, so a scan of the whole takes a
// fraction of a second and costs little.

import { CHUNK_Y, blockIndex, SEA_LEVEL } from '../core/constants.js';
import { chunkKey } from '../world/chunk.js';
import { B, BLOCKS, R_NONE, R_CROSS, isWater } from '../blocks/blocks.js';
import { generateTile } from '../render/textures.js';

const SIZE = 128;
const ROWS_PER_FRAME = 8;
const PARCHMENT = [214, 196, 152];
const WATER = [52, 96, 170];

export class MapView {
  constructor(world) {
    this.world = world;
    this.el = document.createElement('div');
    this.el.id = 'map-panel';
    this.el.className = 'hidden';
    this.canvas = document.createElement('canvas');
    this.canvas.width = this.canvas.height = SIZE;
    this.el.appendChild(this.canvas);
    this.marks = document.createElement('canvas');   // the arrow and the bed, over the land
    this.marks.width = this.marks.height = SIZE * 2;
    this.el.appendChild(this.marks);
    this.label = document.createElement('div');
    this.label.className = 'map-label';
    this.el.appendChild(this.label);
    document.getElementById('hud')?.appendChild(this.el) ?? document.body.appendChild(this.el);
    this.ctx = this.canvas.getContext('2d');
    this.img = this.ctx.createImageData(SIZE, SIZE);
    this.row = 0;
    this.prevH = new Int16Array(SIZE);   // the row above's heights (for the shading)
    this.colours = new Map();   // block id -> [r, g, b] (its top tile's average)
    this.shown = false;
  }

  colour(id) {
    let c = this.colours.get(id);
    if (!c) {
      const b = BLOCKS[id], t = b?.textures;
      const tile = typeof t === 'string' ? t : t?.top ?? t?.side ?? b?.icon;
      c = [128, 128, 128];
      if (tile) {
        const d = generateTile(tile).getContext('2d').getImageData(0, 0, 16, 16).data;
        let r = 0, g = 0, bl = 0, n = 0;
        for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 128) { r += d[i]; g += d[i + 1]; bl += d[i + 2]; n++; }
        if (n) c = [r / n, g / n, bl / n];
      }
      this.colours.set(id, c);
    }
    return c;
  }

  // the top of a column: [the block's id, its height, water above it (blocks)]
  top(wx, wz, c = this.world.chunks.get(chunkKey(wx >> 4, wz >> 4))) {
    if (!c?.hasBlocks) return null;
    const base = blockIndex(wx & 15, 0, wz & 15), blocks = c.blocks;
    let water = 0;
    for (let y = CHUNK_Y - 1; y > 0; y--) {
      const id = blocks[base + y];
      if (id === B.AIR) continue;
      const r = BLOCKS[id]?.render;
      if (isWater(id)) { water++; continue; }
      if (r === R_NONE || (r === R_CROSS && !water)) continue;   // (flowers and grass: the ground under them)
      return [id, y, water];
    }
    return [B.BEDROCK, 0, water];
  }

  show(on) {
    if (on === this.shown) return;
    this.shown = on;
    this.el.classList.toggle('hidden', !on);
    if (on) this.row = 0;
  }

  // p: the player; bed: {x, y, z} or null; label: text under the map
  update(p, bed, label) {
    if (!this.shown) return;
    const cx = Math.floor(p.x), cz = Math.floor(p.z), half = SIZE >> 1;
    const data = this.img.data;
    for (let k = 0; k < ROWS_PER_FRAME; k++, this.row = (this.row + 1) % SIZE) {
      const z = cz - half + this.row;
      if (this.row === 0) for (let i = 0; i < SIZE; i++) this.prevH[i] = this.top(cx - half + i, z - 1)?.[1] ?? -1;
      let chunk = null, chunkX = NaN;
      for (let i = 0; i < SIZE; i++) {
        const x = cx - half + i, o = (this.row * SIZE + i) * 4;
        if (x >> 4 !== chunkX) { chunkX = x >> 4; chunk = this.world.chunks.get(chunkKey(chunkX, z >> 4)); }   // (once per 16 columns)
        const t = this.top(x, z, chunk);
        let r, g, b;
        if (!t) [r, g, b] = PARCHMENT;
        else if (t[2] > 0) {
          const k2 = 1.15 - Math.min(1, t[2] / 10) * 0.55;   // deeper is darker
          r = WATER[0] * k2; g = WATER[1] * k2; b = WATER[2] * k2;
        } else {
          const n = this.prevH[i] >= 0 ? this.prevH[i] : t[1];
          const k2 = (t[1] > n ? 1.14 : t[1] < n ? 0.82 : 1) * (t[1] < SEA_LEVEL - 8 ? 0.85 : 1);   // (lit from the north)
          const c = this.colour(t[0]);
          r = c[0] * k2; g = c[1] * k2; b = c[2] * k2;
        }
        data[o] = r; data[o + 1] = g; data[o + 2] = b; data[o + 3] = 255;
        this.prevH[i] = t ? t[1] : -1;
      }
    }
    this.ctx.putImageData(this.img, 0, 0);
    // marks, at twice the resolution
    const m = this.marks.getContext('2d');
    m.clearRect(0, 0, SIZE * 2, SIZE * 2);
    if (bed) {
      const bx = (bed.x - cx + half) * 2 + 1, bz = (bed.z - cz + half) * 2 + 1;
      if (bx > 2 && bx < SIZE * 2 - 2 && bz > 2 && bz < SIZE * 2 - 2) {
        m.fillStyle = '#c0392b'; m.fillRect(bx - 4, bz - 3, 8, 6);
        m.fillStyle = '#f4ece0'; m.fillRect(bx - 4, bz - 3, 3, 6);
      }
    }
    // your arrow: pointing the way you look (yaw 0 is north, up the map)
    m.save();
    m.translate(SIZE, SIZE);
    m.rotate(-p.yaw);
    m.beginPath(); m.moveTo(0, -8); m.lineTo(6, 6); m.lineTo(0, 3); m.lineTo(-6, 6); m.closePath();
    m.fillStyle = '#fff'; m.strokeStyle = '#222'; m.lineWidth = 2; m.stroke(); m.fill();
    m.restore();
    if (label !== this._label) { this._label = label; this.label.textContent = label; }
  }
}
