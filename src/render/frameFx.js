// Item frames: the item each frame near the player holds, drawn flat on the
// frame's face, turned in eighths, and lit like the wall it hangs on.

import * as THREE from 'three';
import { B } from '../blocks/blocks.js';
import { forEachBlockEntity } from '../items/campfire.js';

const RANGE = 40;
const OUT = 1 / 16 + 0.004;   // just proud of the frame's backing
// edge (meta & 3) -> [x, z] of the item's centre in the cell, and the turn to face out
const PLACE = [[0.5, OUT, 0], [1 - OUT, 0.5, -Math.PI / 2], [0.5, 1 - OUT, Math.PI], [OUT, 0.5, Math.PI / 2]];

export class FrameFx {
  constructor(scene, world, atlas) {
    this.scene = scene;
    this.world = world;
    this.atlas = atlas;
    this.frames = new Map();   // "x,y,z" -> Mesh
    this.iconTex = new Map();
    this.geo = new THREE.PlaneGeometry(0.62, 0.62);
    this.scanTimer = 0;
  }

  iconTexture(id) {
    if (!this.iconTex.has(id)) {
      const img = new Image();
      const tex = new THREE.Texture(img);
      tex.magFilter = THREE.NearestFilter;
      tex.minFilter = THREE.NearestFilter;
      tex.colorSpace = THREE.SRGBColorSpace;
      img.onload = () => { tex.needsUpdate = true; };
      img.src = this.atlas.icon(id);
      this.iconTex.set(id, tex);
    }
    return this.iconTex.get(id);
  }

  update(dt, player) {
    this.scanTimer -= dt;
    if (this.scanTimer > 0) return;
    this.scanTimer = 0.2;
    const seen = new Set();
    forEachBlockEntity(this.world, 'frame', (x, y, z, st) => {
      if (!st.item || Math.abs(x - player.x) > RANGE || Math.abs(z - player.z) > RANGE) return;
      if (this.world.getBlockW(x, y, z) !== B.ITEM_FRAME) return;
      const key = `${x},${y},${z}`, meta = this.world.getMetaW(x, y, z);
      seen.add(key);
      let m = this.frames.get(key);
      if (m && m.userData.id !== st.item.id) { this.drop(key, m); m = null; }
      if (!m) {
        m = new THREE.Mesh(this.geo, new THREE.MeshBasicMaterial({ map: this.iconTexture(st.item.id), transparent: true, alphaTest: 0.4 }));
        m.rotation.order = 'YXZ';
        m.userData.id = st.item.id;
        this.scene.add(m);
        this.frames.set(key, m);
      }
      const [px, pz, ry] = PLACE[meta & 3];
      m.position.set(x + px, y + 0.5, z + pz);
      m.rotation.set(0, ry, -((meta >> 2) & 7) * (Math.PI / 4));
      const br = this.world.lightAt(x + 0.5, y + 0.5, z + 0.5);
      m.material.color.setRGB(br, br, br);
    });
    for (const [key, m] of this.frames) if (!seen.has(key)) this.drop(key, m);
  }

  drop(key, m) {
    this.scene.remove(m);
    m.material.dispose();
    this.frames.delete(key);
  }

  dispose() {
    for (const [key, m] of this.frames) this.drop(key, m);
    for (const t of this.iconTex.values()) t.dispose();
    this.geo.dispose();
  }
}
