// The player as others would see them, for the third-person views: a blocky
// figure in shirt and trousers (in whatever armour is worn), turning its
// head with the look, swinging its limbs as it walks, sitting astride a
// mount, crouching to sneak, and holding the held item in its right hand.

import * as THREE from 'three';
import { itemInfo } from '../items/items.js';

const FACE_SHADE = [0.78, 0.62, 1, 0.5, 0.88, 0.7];   // +x -x +y -y +z -z
const SKIN = 0xd9a37c, SHIRT = 0x3d8a9e, TROUSERS = 0x3b4a6b, SHOES = 0x3a3030, HAIR = 0x4a3020;
const ARMOUR = { leather: 0x8a5a34, iron: 0xc9ccd1, gold: 0xf0c648, diamond: 0x62d8e2, dragon: 0x962820 };

// a box whose faces are shaded by their vertex colours, so a flat material still reads as solid
function shadedGeometry(w, h, d) {
  const g = new THREE.BoxGeometry(w, h, d).toNonIndexed();
  const n = g.attributes.position.count, col = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { const s = FACE_SHADE[Math.floor(i / 6)]; col[i * 3] = col[i * 3 + 1] = col[i * 3 + 2] = s; }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return g;
}

export class PlayerModel {
  // stand: an armour stand's wooden figure instead (no face, no hair)
  constructor(scene, atlas, { stand = false } = {}) {
    const C = stand ? { skin: 0x9a7040, shirt: 0x86602f, trousers: 0x86602f, shoes: 0x6e4e26 } : { skin: SKIN, shirt: SHIRT, trousers: TROUSERS, shoes: SHOES };
    this.C = C;
    this.scene = scene;
    this.atlas = atlas;
    this.group = new THREE.Group();
    this.group.visible = false;
    scene.add(this.group);
    this.mats = [];
    this.geos = [];
    this.body = new THREE.Group();          // everything above the hips (leans when sneaking)
    this.body.position.y = 0.75;
    this.group.add(this.body);
    this.torso = this.box(stand ? 0.42 : 0.5, 0.72, stand ? 0.16 : 0.26, C.shirt, this.body, 0, 0.36, 0);
    this.head = new THREE.Group();
    this.head.position.y = 0.72;
    this.body.add(this.head);
    this.box(0.44, 0.44, 0.44, C.skin, this.head, 0, 0.22, 0);
    if (!stand) {
      this.hair = this.box(0.46, 0.14, 0.46, HAIR, this.head, 0, 0.4, 0.01);
      this.box(0.46, 0.3, 0.06, HAIR, this.head, 0, 0.27, 0.215);   // (down the back of the head)
      this.box(0.07, 0.07, 0.02, 0x1a1a1a, this.head, -0.1, 0.24, -0.225);
      this.box(0.07, 0.07, 0.02, 0x1a1a1a, this.head, 0.1, 0.24, -0.225);
    }
    this.helmet = this.box(0.5, 0.2, 0.5, 0xffffff, this.head, 0, 0.4, 0.01);   // (above the eyes)
    this.arms = [-1, 1].map((side) => {
      const a = new THREE.Group();
      a.position.set(side * 0.35, 0.66, 0);
      this.body.add(a);
      a.userData.sleeve = this.box(0.2, 0.3, 0.2, C.shirt, a, 0, -0.13, 0);
      this.box(0.18, 0.42, 0.18, C.skin, a, 0, -0.48, 0);
      return a;
    });
    this.legs = [-1, 1].map((side) => {
      const l = new THREE.Group();
      l.position.set(side * 0.13, 0.75, 0);
      this.group.add(l);
      l.userData.cloth = this.box(0.24, 0.6, 0.26, C.trousers, l, 0, -0.3, 0);
      l.userData.shoe = this.box(0.25, 0.16, 0.28, C.shoes, l, 0, -0.67, -0.01);
      return l;
    });
    // the held item: a sprite of its icon in the right hand
    this.itemGeo = new THREE.PlaneGeometry(0.5, 0.5);
    this.item = new THREE.Mesh(this.itemGeo, new THREE.MeshBasicMaterial({ transparent: true, alphaTest: 0.4, side: THREE.DoubleSide }));
    this.item.position.set(0, -0.68, -0.22);
    this.item.rotation.set(0, Math.PI / 2, 0);
    this.arms[1].add(this.item);
    // (and a second, crossed, so it shows from in front and behind too)
    this.item2 = new THREE.Mesh(this.itemGeo, this.item.material);
    this.item2.rotation.y = -Math.PI / 2;
    this.item.add(this.item2);
    this.itemTex = new Map();
    this.heldId = -1;
    this.armour = '';
    this.phase = 0;
    this.swing = 0;
  }

  box(w, h, d, color, parent, x, y, z) {
    const geo = shadedGeometry(w, h, d), mat = new THREE.MeshBasicMaterial({ color, vertexColors: true });
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.userData.base = new THREE.Color(color);
    parent.add(m);
    this.mats.push(m);
    this.geos.push(geo);
    return m;
  }

  setColour(mesh, hex) { mesh.userData.base.setHex(hex); }

  iconTexture(id) {
    if (!this.itemTex.has(id)) {
      const img = new Image(), tex = new THREE.Texture(img);
      tex.magFilter = tex.minFilter = THREE.NearestFilter;
      tex.colorSpace = THREE.SRGBColorSpace;
      img.onload = () => { tex.needsUpdate = true; };
      img.src = this.atlas.icon(id);
      this.itemTex.set(id, tex);
    }
    return this.itemTex.get(id);
  }

  // dress for the armour worn: [helmet, chestplate, leggings, boots] stacks
  dress(armor) {
    const mat = armor.map((s) => (s && itemInfo(s.id)?.armor?.material) || '');
    const key = mat.join(',');
    if (key === this.armour) return;
    this.armour = key;
    this.helmet.visible = !!mat[0];
    if (mat[0]) this.setColour(this.helmet, ARMOUR[mat[0]] ?? 0xaaaaaa);
    const chest = ARMOUR[mat[1]] ?? this.C.shirt;
    this.setColour(this.torso, chest);
    for (const a of this.arms) this.setColour(a.userData.sleeve, chest);
    for (const l of this.legs) {
      this.setColour(l.userData.cloth, ARMOUR[mat[2]] ?? this.C.trousers);
      this.setColour(l.userData.shoe, ARMOUR[mat[3]] ?? this.C.shoes);
    }
  }

  // p: the player; swinging: mining or just struck; light: 0..1
  update(dt, p, { visible, swinging = false, light = 1 }) {
    this.group.visible = visible;
    if (!visible) return;
    this.dress(p.armor);
    const held = p.heldStack()?.id ?? 0;
    if (held !== this.heldId) {
      this.heldId = held;
      this.item.visible = !!held;
      if (held) { this.item.material.map = this.iconTexture(held); this.item.material.needsUpdate = true; }
    }
    this.group.position.set(p.x, p.y, p.z);
    this.group.rotation.y = p.yaw;
    this.head.rotation.x = p.pitch;
    // walking: legs and arms swing opposite, faster and wider with speed
    const speed = p.mount ? 0 : Math.hypot(p.vx, p.vz);
    const amp = Math.min(1, speed / 4.3) * 0.75;
    this.phase += dt * (4 + speed * 1.6) * (amp > 0.02 ? 1 : 0);
    const s = Math.sin(this.phase) * amp;
    const sitting = !!p.mount;
    this.legs[0].rotation.x = sitting ? 1.35 : s;
    this.legs[1].rotation.x = sitting ? 1.35 : -s;
    this.legs[0].rotation.z = sitting ? -0.25 : 0;
    this.legs[1].rotation.z = sitting ? 0.25 : 0;
    this.swing = swinging ? (this.swing + dt * 9) % (Math.PI * 2) : Math.max(0, this.swing - dt * 9) % (Math.PI * 2);
    this.arms[0].rotation.x = -s;
    this.arms[1].rotation.x = swinging ? 1.2 + Math.sin(this.swing) * 0.7 : held ? s * 0.5 + 0.3 : s;
    // sneaking: hunch over, knees bent
    const sneak = p.sneaking && !p.flying && !sitting;
    this.body.rotation.x = sneak ? -0.45 : 0;
    this.body.position.set(0, sneak ? 0.62 : 0.75, sneak ? 0.08 : 0);
    this.head.rotation.x = p.pitch - this.body.rotation.x;
    for (const l of this.legs) { l.position.y = sneak ? 0.62 : 0.75; l.position.z = sneak ? 0.12 : 0; }
    for (const m of this.mats) m.material.color.copy(m.userData.base).multiplyScalar(light);
    this.item.material.color.setScalar(light);
  }

  dispose() {
    this.scene.remove(this.group);
    for (const m of this.mats) m.material.dispose();
    for (const g of this.geos) g.dispose();
    this.item.material.dispose();
    this.itemGeo.dispose();
    for (const t of this.itemTex.values()) t.dispose();
  }
}
