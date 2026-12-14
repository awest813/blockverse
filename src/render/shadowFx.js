// Soft round shadows on the ground under mobs, drops and (seen from
// behind) the player: one instanced quad each, a black disc blended over
// what's already drawn, so they darken the ground without a lighting pass. They
// fade as the thing rises off the ground, in the dark, and far away.

import * as THREE from 'three';
import { BLOCKS, isWater } from '../blocks/blocks.js';

const MAX = 160;          // shadows drawn at most (the nearest)
const RANGE = 40;         // blocks from the camera
const DROP = 8;           // looks this far down for the ground

const VERT = /* glsl */ `
attribute float aStrength;
varying vec2 vUv;
varying float vStrength;
void main() {
  vUv = uv;
  vStrength = aStrength;
  gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);
}
`;
const FRAG = /* glsl */ `
varying vec2 vUv;
varying float vStrength;
void main() {
  float r = length(vUv - 0.5) * 2.0;
  float s = vStrength * (1.0 - smoothstep(0.55, 1.0, r));
  if (s < 0.004) discard;
  gl_FragColor = vec4(0.0, 0.0, 0.0, s);   // (the ground times 1 - s)
}
`;

const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _s = new THREE.Vector3();
const FLAT = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -Math.PI / 2);

export class BlobShadows {
  constructor(scene, world) {
    this.world = world;
    const geo = new THREE.PlaneGeometry(1, 1);
    this.strength = new THREE.InstancedBufferAttribute(new Float32Array(MAX), 1);
    this.strength.setUsage(THREE.DynamicDrawUsage);
    geo.setAttribute('aStrength', this.strength);
    const mat = new THREE.ShaderMaterial({
      vertexShader: VERT,
      fragmentShader: FRAG,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });
    this.mesh = new THREE.InstancedMesh(geo, mat, MAX);
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 5;   // after the terrain, before water
    this.mesh.count = 0;
    scene.add(this.mesh);
    this.list = [];
  }

  // things: mobs, drops, the player (x, y at the feet, z, w across,
  // onGround; noShadow to go without)
  update(things, camera) {
    const cx = camera.position.x, cz = camera.position.z;
    const list = this.list;
    list.length = 0;
    for (const t of things) {
      if (t.noShadow || t.dead) continue;
      const d = Math.hypot(t.x - cx, t.z - cz);
      if (d < RANGE) list.push(t, d);
    }
    // nearest first, when there are more than can be drawn
    let order = null;
    if (list.length / 2 > MAX) {
      order = [];
      for (let i = 0; i < list.length; i += 2) order.push(i);
      order.sort((a, b) => list[a + 1] - list[b + 1]);
      order.length = MAX;
    }
    const n = order ? order.length : list.length / 2;
    let k = 0;
    for (let j = 0; j < n && k < MAX; j++) {
      const i = order ? order[j] : j * 2;
      const t = list[i], d = list[i + 1];
      const g = this.ground(t);
      if (g === null) continue;
      const lift = t.y - g;
      if (lift > DROP - 0.5 || lift < -0.3) continue;   // (high up, or under the water)
      const fade = Math.max(0, 1 - lift / 6) * Math.min(1, (RANGE - d) / 8);
      const light = this.world.lightAt(t.x, g + 0.5, t.z);
      const s = 0.55 * fade * Math.min(1, light * 2.5);
      if (s < 0.01) continue;
      const r = this.fit(t.x, g, t.z, ((t.w ?? 0.4) * 0.85 + 0.3) * (1 + lift * 0.08));
      _p.set(t.x, g + 0.02, t.z); _s.set(r * 2, r * 2, 1);
      this.mesh.setMatrixAt(k, _m.compose(_p, _q.copy(FLAT), _s));
      this.strength.array[k] = s;
      k++;
    }
    this.mesh.count = k;
    if (k) { this.mesh.instanceMatrix.needsUpdate = true; this.strength.needsUpdate = true; }
  }

  // a shadow no wider than the ground it lies on: where the block beside
  // drops away (or rises into a wall), it reaches only a little past the edge
  fit(x, g, z, r) {
    if (g !== Math.floor(g)) return r;   // (water, a slab: leave it be)
    const w = this.world, bx = Math.floor(x), bz = Math.floor(z);
    const holds = (cx, cz) => BLOCKS[w.getBlockW(cx, g - 1, cz)]?.solid && !BLOCKS[w.getBlockW(cx, g, cz)]?.solid;
    const fx = x - bx, fz = z - bz;
    if (!holds(bx + 1, bz)) r = Math.min(r, 1 - fx + 0.15);
    if (!holds(bx - 1, bz)) r = Math.min(r, fx + 0.15);
    if (!holds(bx, bz + 1)) r = Math.min(r, 1 - fz + 0.15);
    if (!holds(bx, bz - 1)) r = Math.min(r, fz + 0.15);
    return Math.max(r, 0.25);
  }

  // the top of the ground (or water) under a thing, or null if there's none near
  ground(t) {
    if (t.onGround) return t.y;
    const w = this.world, x = Math.floor(t.x), z = Math.floor(t.z);
    const y0 = Math.floor(t.y + 0.1);
    for (let y = y0; y > y0 - DROP && y >= 0; y--) {
      const id = w.getBlockW(x, y, z);
      if (isWater(id)) return y + 0.875;
      if (BLOCKS[id]?.solid) return y + 1;
    }
    return null;
  }

  dispose() {
    this.mesh.removeFromParent();
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
  }
}
