// Paintings: each hung painting near the player drawn as one picture over
// its cells, in a thin frame, lit like the wall. The pictures are painted
// here in code, 16 pixels to the block (see world/paintings.js for sizes).

import * as THREE from 'three';
import { B } from '../blocks/blocks.js';
import { forEachBlockEntity } from '../items/campfire.js';
import { RIGHT } from '../world/paintings.js';

const RANGE = 48;
const OUT = 1 / 16 + 0.004;
const TOWARD = [[0, -1], [1, 0], [0, 1], [-1, 0]];
const FACE = [0, -Math.PI / 2, Math.PI, Math.PI / 2];   // turn so the picture faces out from the wall

// tiny seeded random, so a picture looks the same every time
function rand(seed) {
  let s = seed >>> 0 || 1;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 2 ** 32; };
}
const rgb = (c) => `rgb(${c[0]},${c[1]},${c[2]})`;
const mix = (a, b, k) => a.map((v, i) => Math.round(v + (b[i] - v) * k));

function sky(ctx, w, h, top, bottom) {
  for (let y = 0; y < h; y++) { ctx.fillStyle = rgb(mix(top, bottom, y / Math.max(1, h - 1))); ctx.fillRect(0, y, w, 1); }
}
function hills(ctx, w, h, base, col, amp, f, r, ph = 0) {
  ctx.fillStyle = rgb(col);
  for (let x = 0; x < w; x++) {
    const y = Math.round(base - amp * (0.6 * Math.sin(x * f + ph) + 0.4 * Math.sin(x * f * 2.3 + ph * 2)) - r() * 1.2);
    ctx.fillRect(x, y, 1, h - y);
  }
}
function disc(ctx, cx, cy, rad, col) {
  ctx.fillStyle = rgb(col);
  for (let y = -rad; y <= rad; y++) for (let x = -rad; x <= rad; x++) if (x * x + y * y <= rad * rad + rad * 0.5) ctx.fillRect(cx + x, cy + y, 1, 1);
}
function dots(ctx, w, h, n, col, r) { ctx.fillStyle = rgb(col); for (let i = 0; i < n; i++) ctx.fillRect((r() * w) | 0, (r() * h) | 0, 1, 1); }
function tree(ctx, x, y, col, trunk = [92, 64, 40]) {
  ctx.fillStyle = rgb(trunk); ctx.fillRect(x, y, 1, 3);
  disc(ctx, x, y - 2, 2, col);
}

const PAINT = {
  meadow(ctx, w, h, r) {
    sky(ctx, w, h, [120, 180, 230], [200, 226, 240]);
    disc(ctx, 11, 4, 2, [255, 236, 150]);
    hills(ctx, w, h, 11, [96, 160, 72], 1.5, 0.5, r);
    dots(ctx, w, 5, 6, [240, 220, 80], r);
    for (let i = 0; i < 5; i++) { ctx.fillStyle = rgb(i % 2 ? [230, 80, 70] : [250, 240, 230]); ctx.fillRect((r() * w) | 0, 12 + ((r() * 4) | 0), 1, 1); }
  },
  moon(ctx, w, h, r) {
    sky(ctx, w, h, [16, 20, 48], [40, 48, 92]);
    dots(ctx, w, h - 5, 10, [220, 220, 255], r);
    disc(ctx, 8, 6, 3, [236, 232, 200]); disc(ctx, 9, 5, 3, [24, 30, 64]);
    hills(ctx, w, h, 14, [20, 28, 40], 1, 0.6, r);
  },
  pear(ctx, w, h) {
    sky(ctx, w, h, [70, 52, 40], [110, 82, 58]);
    ctx.fillStyle = rgb([150, 110, 70]); ctx.fillRect(0, 12, w, 4);
    disc(ctx, 8, 9, 3, [190, 196, 70]); disc(ctx, 8, 6, 2, [176, 186, 64]);
    ctx.fillStyle = rgb([90, 60, 30]); ctx.fillRect(8, 2, 1, 2);
    ctx.fillStyle = rgb([230, 236, 140]); ctx.fillRect(6, 8, 1, 2);
  },
  flame(ctx, w, h, r) {
    sky(ctx, w, h, [30, 16, 14], [60, 24, 18]);
    for (let y = 3; y < 15; y++) {
      const k = (y - 3) / 12, half = Math.round(1 + k * 4 + Math.sin(y * 1.7) * 0.8);
      ctx.fillStyle = rgb(mix([255, 236, 140], [220, 70, 30], 1 - k)); ctx.fillRect(8 - half, y, half * 2, 1);
    }
    disc(ctx, 8, 12, 1, [255, 250, 210]); dots(ctx, w, 4, 3, [255, 180, 80], r);
  },
  harbour(ctx, w, h, r) {
    sky(ctx, w, h, [250, 190, 140], [130, 160, 200]);
    disc(ctx, 22, 6, 3, [255, 220, 160]);
    ctx.fillStyle = rgb([50, 90, 140]); ctx.fillRect(0, 10, w, 6);
    for (let i = 0; i < 12; i++) { ctx.fillStyle = rgb([120, 160, 200]); ctx.fillRect((r() * w) | 0, 11 + ((r() * 5) | 0), 2, 1); }
    ctx.fillStyle = rgb([120, 76, 44]); ctx.fillRect(6, 9, 7, 2); ctx.fillStyle = rgb([240, 236, 220]); ctx.fillRect(9, 3, 1, 6); ctx.fillRect(10, 4, 3, 4);
    ctx.fillStyle = rgb([90, 80, 70]); ctx.fillRect(26, 6, 6, 4);
  },
  geese(ctx, w, h, r) {
    sky(ctx, w, h, [150, 190, 220], [230, 220, 200]);
    hills(ctx, w, h, 14, [130, 140, 110], 1, 0.3, r);
    ctx.fillStyle = rgb([40, 40, 46]);
    for (const [x, y] of [[8, 4], [11, 6], [14, 8], [5, 6], [2, 8], [20, 5], [23, 7]]) { ctx.fillRect(x - 1, y, 1, 1); ctx.fillRect(x, y - 1, 1, 1); ctx.fillRect(x + 1, y, 1, 1); }
  },
  ridge(ctx, w, h, r) {
    sky(ctx, w, h, [190, 210, 236], [236, 236, 240]);
    hills(ctx, w, h, 9, [130, 140, 170], 4, 0.35, r, 1);
    hills(ctx, w, h, 12, [90, 110, 90], 2, 0.5, r, 3);
    hills(ctx, w, h, 15, [60, 90, 56], 1, 0.8, r);
    ctx.fillStyle = rgb([250, 250, 255]);
    for (let x = 0; x < w; x++) if (Math.sin(x * 0.35 + 1) > 0.75) ctx.fillRect(x, 5 + ((r() * 2) | 0), 1, 1);
  },
  lighthouse(ctx, w, h, r) {
    sky(ctx, w, h, [26, 30, 70], [230, 150, 110]);
    dots(ctx, w, 10, 5, [230, 230, 255], r);
    ctx.fillStyle = rgb([40, 70, 110]); ctx.fillRect(0, 24, w, 8);
    ctx.fillStyle = rgb([70, 64, 60]); ctx.fillRect(2, 22, 12, 3);
    for (let y = 8; y < 22; y++) { ctx.fillStyle = rgb(Math.floor(y / 3) % 2 ? [220, 60, 50] : [240, 236, 226]); ctx.fillRect(6, y, 4, 1); }
    ctx.fillStyle = rgb([255, 236, 140]); ctx.fillRect(6, 5, 4, 3); ctx.fillStyle = rgb([40, 40, 40]); ctx.fillRect(5, 4, 6, 1);
    ctx.fillStyle = 'rgba(255,236,160,0.5)'; ctx.fillRect(10, 6, 6, 1);
  },
  pine(ctx, w, h, r) {
    sky(ctx, w, h, [190, 214, 236], [240, 244, 250]);
    ctx.fillStyle = rgb([244, 246, 250]); ctx.fillRect(0, 26, w, 6);
    for (let y = 4; y < 25; y++) { const half = Math.round(((y - 4) % 7) * 0.6 + (y - 4) / 5); ctx.fillStyle = rgb([40, 84, 52]); ctx.fillRect(8 - half, y, half * 2 + 1, 1); }
    ctx.fillStyle = rgb([90, 60, 36]); ctx.fillRect(7, 25, 2, 2);
    dots(ctx, w, 26, 10, [255, 255, 255], r);
  },
  orchard(ctx, w, h, r) {
    sky(ctx, w, h, [130, 190, 236], [210, 230, 240]);
    hills(ctx, w, h, 20, [110, 170, 80], 1.5, 0.2, r);
    for (const [x, y] of [[5, 17], [13, 19], [21, 17], [28, 19], [9, 24], [18, 25], [26, 24]]) {
      tree(ctx, x, y, [70, 130, 60]);
      ctx.fillStyle = rgb([220, 50, 40]); ctx.fillRect(x - 1, y - 3, 1, 1); ctx.fillRect(x + 1, y - 2, 1, 1);
    }
    ctx.fillStyle = rgb([200, 170, 110]); ctx.fillRect(0, 29, w, 3);
  },
  dragon(ctx, w, h, r) {
    sky(ctx, w, h, [60, 20, 20], [180, 80, 40]);
    hills(ctx, w, h, 26, [40, 24, 24], 3, 0.4, r);
    disc(ctx, 24, 8, 4, [255, 200, 120]);
    ctx.fillStyle = rgb([20, 10, 12]);
    // a winged silhouette over the sun
    ctx.fillRect(12, 13, 9, 2); ctx.fillRect(20, 12, 3, 2); ctx.fillRect(23, 11, 2, 1);
    for (let i = 0; i < 6; i++) { ctx.fillRect(13 + i, 12 - i, 1, 1 + i); ctx.fillRect(14 + i, 15, 1, 1 + ((i * 0.6) | 0)); }
    ctx.fillRect(7, 14, 5, 1); ctx.fillRect(5, 15, 3, 1);
  },
  quilt(ctx, w, h, r) {
    const cols = [[200, 70, 60], [240, 200, 80], [70, 130, 180], [90, 160, 90], [240, 236, 220], [150, 90, 150]];
    for (let y = 0; y < h; y += 4) for (let x = 0; x < w; x += 4) {
      const a = cols[(r() * cols.length) | 0], b = cols[(r() * cols.length) | 0];
      ctx.fillStyle = rgb(a); ctx.fillRect(x, y, 4, 4);
      ctx.fillStyle = rgb(b); for (let i = 0; i < 4; i++) ctx.fillRect(x + i, y + (r() < 0.5 ? i : 3 - i), 1, 1);
    }
  },
  valley(ctx, w, h, r) {
    sky(ctx, w, h, [110, 170, 230], [236, 220, 190]);
    disc(ctx, 50, 7, 3, [255, 240, 180]);
    hills(ctx, w, h, 13, [150, 160, 190], 5, 0.12, r, 2);
    hills(ctx, w, h, 20, [100, 150, 90], 3, 0.18, r, 4);
    ctx.fillStyle = rgb([90, 150, 210]);
    for (let y = 21; y < h; y++) { const c = 30 + Math.round(Math.sin(y * 0.6) * 4); ctx.fillRect(c - (y - 20), y, 2 * (y - 20) / 2 + 2, 1); }
    for (let i = 0; i < 9; i++) tree(ctx, 4 + ((r() * 56) | 0), 24 + ((r() * 6) | 0), [56, 110, 56]);
    ctx.fillStyle = rgb([200, 90, 60]); ctx.fillRect(12, 18, 3, 2); ctx.fillStyle = rgb([240, 230, 210]); ctx.fillRect(12, 20, 3, 2);
  },
  night_market(ctx, w, h, r) {
    sky(ctx, w, h, [14, 16, 40], [50, 40, 80]);
    dots(ctx, w, 12, 18, [230, 230, 255], r);
    ctx.fillStyle = rgb([40, 34, 40]); ctx.fillRect(0, 24, w, 8);
    const awn = [[200, 60, 60], [240, 200, 80], [70, 130, 190], [110, 170, 90], [190, 110, 170]];
    for (let i = 0; i < 6; i++) {
      const x = 2 + i * 10;
      ctx.fillStyle = rgb([70, 50, 40]); ctx.fillRect(x, 16, 1, 9); ctx.fillRect(x + 7, 16, 1, 9);
      for (let k = 0; k < 8; k++) { ctx.fillStyle = rgb(k % 2 ? [240, 236, 226] : awn[i % awn.length]); ctx.fillRect(x + k, 14, 1, 3); }
      ctx.fillStyle = rgb([255, 210, 120]); ctx.fillRect(x + 3, 18, 2, 2);
      ctx.fillStyle = rgb([120, 80, 50]); ctx.fillRect(x + 1, 22, 6, 2);
    }
    for (let x = 0; x < w; x += 3) { ctx.fillStyle = rgb(x % 2 ? [255, 220, 120] : [255, 150, 90]); ctx.fillRect(x, 10 + Math.round(Math.sin(x * 0.3) * 1.5), 1, 1); }
  },
};

function paintCanvas(name, w, h) {
  const W = w * 16, H = h * 16, c = document.createElement('canvas');
  c.width = W; c.height = H;
  const ctx = c.getContext('2d');
  let seed = 0;
  for (const ch of name) seed = (seed * 31 + ch.charCodeAt(0)) >>> 0;
  (PAINT[name] ?? PAINT.meadow)(ctx, W, H, rand(seed));
  // a thin wooden frame
  ctx.fillStyle = rgb([110, 78, 46]); ctx.fillRect(0, 0, W, 1); ctx.fillRect(0, H - 1, W, 1); ctx.fillRect(0, 0, 1, H); ctx.fillRect(W - 1, 0, 1, H);
  ctx.fillStyle = rgb([150, 110, 66]); ctx.fillRect(1, 1, W - 2, 1); ctx.fillRect(1, 1, 1, H - 2);
  return c;
}

export class PaintingFx {
  constructor(scene, world) {
    this.scene = scene;
    this.world = world;
    this.hung = new Map();   // "x,y,z" -> Mesh
    this.tex = new Map();    // art -> texture
    this.geo = new Map();    // "wxh" -> geometry
    this.scanTimer = 0;
  }

  texture(art, w, h) {
    if (!this.tex.has(art)) {
      const t = new THREE.CanvasTexture(paintCanvas(art, w, h));
      t.magFilter = t.minFilter = THREE.NearestFilter;
      t.colorSpace = THREE.SRGBColorSpace;
      this.tex.set(art, t);
    }
    return this.tex.get(art);
  }

  update(dt, player) {
    this.scanTimer -= dt;
    if (this.scanTimer > 0) return;
    this.scanTimer = 0.25;
    const seen = new Set();
    forEachBlockEntity(this.world, 'painting', (x, y, z, st) => {
      if (!st.art || Math.abs(x - player.x) > RANGE || Math.abs(z - player.z) > RANGE) return;
      if (this.world.getBlockW(x, y, z) !== B.PAINTING) return;
      const key = `${x},${y},${z}`, edge = this.world.getMetaW(x, y, z) & 3;
      seen.add(key);
      let m = this.hung.get(key);
      if (m && m.userData.art !== st.art) { this.drop(key, m); m = null; }
      if (!m) {
        const gk = `${st.w}x${st.h}`;
        if (!this.geo.has(gk)) this.geo.set(gk, new THREE.PlaneGeometry(st.w - 0.02, st.h - 0.02));
        m = new THREE.Mesh(this.geo.get(gk), new THREE.MeshBasicMaterial({ map: this.texture(st.art, st.w, st.h) }));
        m.userData.art = st.art;
        this.scene.add(m);
        this.hung.set(key, m);
      }
      const [rx, rz] = RIGHT[edge], [tx, tz] = TOWARD[edge];
      const cx = x + 0.5 + rx * (st.w - 1) / 2 + tx * (0.5 - OUT), cz = z + 0.5 + rz * (st.w - 1) / 2 + tz * (0.5 - OUT);
      m.position.set(cx, y + st.h / 2, cz);
      m.rotation.set(0, FACE[edge], 0);
      const br = this.world.lightAt(cx - tx * 0.3, y + 0.5, cz - tz * 0.3);
      m.material.color.setRGB(br, br, br);
    });
    for (const [key, m] of this.hung) if (!seen.has(key)) this.drop(key, m);
  }

  drop(key, m) {
    this.scene.remove(m);
    m.material.dispose();
    this.hung.delete(key);
  }

  dispose() {
    for (const [key, m] of this.hung) this.drop(key, m);
    for (const t of this.tex.values()) t.dispose();
    for (const g of this.geo.values()) g.dispose();
  }
}
