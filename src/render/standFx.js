// Armour stands: a wooden figure on each stand near the player, wearing
// what's been hung on it and holding what's been put in its hand (the same
// figure the third-person view draws the player with).

import { B } from '../blocks/blocks.js';
import { forEachBlockEntity } from '../items/campfire.js';
import { PlayerModel } from './playerModel.js';

const RANGE = 40;
const MAX = 32;
const YAW = [0, -Math.PI / 2, Math.PI, Math.PI / 2];   // meta & 3: which way it faces (-z, +x, +z, -x)

export class StandFx {
  constructor(scene, world, atlas) {
    this.scene = scene;
    this.world = world;
    this.atlas = atlas;
    this.stands = new Map();   // "x,y,z" -> {model, pose}
    this.scanTimer = 0;
  }

  update(dt, player) {
    this.scanTimer -= dt;
    if (this.scanTimer > 0) return;
    this.scanTimer = 0.25;
    const seen = new Set();
    forEachBlockEntity(this.world, 'stand', (x, y, z, st) => {
      if (seen.size >= MAX || Math.abs(x - player.x) > RANGE || Math.abs(z - player.z) > RANGE) return;
      if (this.world.getBlockW(x, y, z) !== B.ARMOUR_STAND) return;
      const key = `${x},${y},${z}`;
      seen.add(key);
      let s = this.stands.get(key);
      if (!s) {
        s = { model: new PlayerModel(this.scene, this.atlas, { stand: true }) };
        this.stands.set(key, s);
      }
      // a still figure, posed as a player standing would be
      const pose = {
        x: x + 0.5, y: y + 1 / 16, z: z + 0.5, yaw: YAW[this.world.getMetaW(x, y, z) & 3], pitch: 0, vx: 0, vz: 0,
        armor: st.armor ?? [null, null, null, null], heldStack: () => st.held ?? null, sneaking: false, mount: null,
      };
      s.model.update(0, pose, { visible: true, light: this.world.lightAt(x + 0.5, y + 1, z + 0.5) || 0 });
    });
    for (const [key, s] of this.stands) if (!seen.has(key)) { s.model.dispose(); this.stands.delete(key); }
  }

  dispose() {
    for (const s of this.stands.values()) s.model.dispose();
    this.stands.clear();
  }
}
