// Sky system: sun, moon, stars, drifting clouds, day/night colors.
// All sprites and cloud shapes are generated procedurally.

import * as THREE from 'three';
import { generateTile } from './textures.js';
import { mulberry32 } from '../core/rng.js';

const GREY = new THREE.Color(0x868b92);
const RAIN_CLOUD = new THREE.Color(0x6e737a);
const OVERCAST = new THREE.Color();
const DAY_ZENITH = new THREE.Color(0x6f9fe8);
const DAY_HORIZON = new THREE.Color(0x9cc4f0);
const NIGHT = new THREE.Color(0x070b18);
const DUSK = new THREE.Color(0xe08a4e);
const DUSK_GLOW = new THREE.Color(0xff9a50);
// the Scorchlands: a smoky red-brown night under a low ember moon
const SCORCH_ZENITH = new THREE.Color(0x140808);
const SCORCH_HAZE = new THREE.Color(0x3a1810);
const SCORCH_GLOW = new THREE.Color(0xd04a1c);
const SCORCH_TINT = new THREE.Vector3(1.0, 0.66, 0.5);   // embers light the land, not the moon
const SCORCH_CLOUD = new THREE.Color(0x24140f);

function makeCloudTexture() {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size; c.height = size;
  const ctx = c.getContext('2d');
  const rng = mulberry32(0xC10D5);
  // blocky cloud blobs on a coarse grid (wraps at edges)
  const grid = 32, cell = size / grid;
  const map = new Uint8Array(grid * grid);
  for (let i = 0; i < 46; i++) {
    const cx = (rng() * grid) | 0;
    const cy = (rng() * grid) | 0;
    const w = 3 + ((rng() * 6) | 0);
    const h = 2 + ((rng() * 3) | 0);
    for (let dx = 0; dx < w; dx++) {
      for (let dy = 0; dy < h; dy++) {
        if (rng() < 0.12) continue;
        map[(((cy + dy) % grid) * grid) + ((cx + dx) % grid)] = 1;
      }
    }
  }
  ctx.clearRect(0, 0, size, size);
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  for (let y = 0; y < grid; y++) {
    for (let x = 0; x < grid; x++) {
      if (map[y * grid + x]) ctx.fillRect(x * cell, y * cell, cell, cell);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.magFilter = THREE.NearestFilter;
  return tex;
}

// radial falloff so the cloud plane thins out toward its edge instead of
// ending in a hard line
function makeCloudFade() {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(32, 32, 6, 32, 32, 32);
  g.addColorStop(0, '#fff');
  g.addColorStop(0.55, '#bbb');
  g.addColorStop(1, '#000');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}

const SKY_DAY = new THREE.Vector3(1, 1, 1);
const SKY_NIGHT = new THREE.Vector3(0.78, 0.86, 1.0);   // moonlight is cool
const SKY_DUSK = new THREE.Vector3(1.0, 0.86, 0.74);

const CLOUD_NIGHT = new THREE.Color(0x283044);
const CLOUD_DUSK = new THREE.Color(0xffb38a);
const WHITE = new THREE.Color(0xffffff);
const SUN_LOW = new THREE.Color(0xffc27a);   // the sun near the horizon, through all that air
const GLINT = new THREE.Color(), MOON_GLINT = new THREE.Color(0.32, 0.36, 0.45);

export class Sky {
  constructor(scene, worldUniforms) {
    this.scene = scene;
    this.uniforms = worldUniforms;
    this.group = new THREE.Group();
    scene.add(this.group);

    const spriteMat = (tile) => {
      const tex = new THREE.CanvasTexture(generateTile(tile));
      tex.magFilter = THREE.NearestFilter;
      tex.minFilter = THREE.NearestFilter;
      return new THREE.MeshBasicMaterial({
        map: tex, transparent: true, fog: false, depthWrite: false, side: THREE.DoubleSide,
      });
    };

    // the sky itself: a dome shading from the horizon (the fog colour, so
    // distant land melts into it) up to the zenith, with a warm glow on the
    // sun's side at dawn and dusk
    this.domeUniforms = {
      uZenith: { value: new THREE.Color() },   // holds sRGB components
      uHorizon: { value: new THREE.Color() },
      uGlow: { value: new THREE.Color() },
      uSunDir: { value: new THREE.Vector3(1, 0, 0) },
      uGlowAmt: { value: 0 },
    };
    this.dome = new THREE.Mesh(new THREE.SphereGeometry(380, 24, 12), new THREE.ShaderMaterial({
      uniforms: this.domeUniforms,
      vertexShader: /* glsl */ `
        varying vec3 vDir;
        void main() {
          vDir = position;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }`,
      fragmentShader: /* glsl */ `
        uniform vec3 uZenith, uHorizon, uGlow, uSunDir;
        uniform float uGlowAmt;
        varying vec3 vDir;
        void main() {
          vec3 d = normalize(vDir);
          vec3 col = mix(uHorizon, uZenith, pow(clamp(d.y, 0.0, 1.0), 0.5));
          float g = pow(max(dot(d, uSunDir), 0.0), 5.0) * uGlowAmt * (1.0 - clamp(abs(d.y) * 1.5, 0.0, 1.0));
          gl_FragColor = vec4(mix(col, uGlow, g), 1.0);
        }`,
      side: THREE.BackSide, depthWrite: false, depthTest: false, fog: false,
    }));
    this.dome.renderOrder = -1000;
    this.dome.frustumCulled = false;
    this.group.add(this.dome);

    this.sun = new THREE.Mesh(new THREE.PlaneGeometry(56, 56), spriteMat('sun'));
    this.moon = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), spriteMat('moon'));
    this.group.add(this.sun);
    this.group.add(this.moon);

    // stars: fixed dome of points
    const starRng = mulberry32(0x57A125);
    const starCount = 700;
    const pos = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      // random direction, upper hemisphere biased
      let x = starRng() * 2 - 1, y = starRng(), z = starRng() * 2 - 1;
      const l = Math.hypot(x, y, z) || 1;
      pos[i * 3] = (x / l) * 460;
      pos[i * 3 + 1] = (y / l) * 460;
      pos[i * 3 + 2] = (z / l) * 460;
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    this.starMat = new THREE.PointsMaterial({
      color: 0xffffff, size: 1.6, sizeAttenuation: false, transparent: true, opacity: 0, fog: false,
    });
    this.stars = new THREE.Points(starGeo, this.starMat);
    this.group.add(this.stars);

    // clouds: two large translucent planes drifting overhead
    this.cloudTex = makeCloudTexture();
    const cloudMat = new THREE.MeshBasicMaterial({
      map: this.cloudTex, alphaMap: makeCloudFade(), transparent: true, opacity: 0.85, depthWrite: false,
      side: THREE.DoubleSide, fog: false,
    });
    this.clouds = new THREE.Mesh(new THREE.PlaneGeometry(1400, 1400), cloudMat);
    this.clouds.rotation.x = -Math.PI / 2;
    this.clouds.position.y = 108;
    this.cloudTex.repeat.set(3, 3);
    scene.add(this.clouds);

    this._bg = new THREE.Color();
    this._fog = new THREE.Color();
  }

  // time: 0..1 (0 = sunrise), day: brightness factor, p: player
  // the Scorchlands' sky: no sun, no stars, a fixed red moon in the smoke
  setScorch(on) {
    this.scorch = on;
    if (on) this.moon.material.color.setRGB(0.95, 0.3, 0.16);
    this.moon.scale.setScalar(on ? 1.8 : 1);
  }

  // rain or snow: 0..1 of a grey, overcast sky
  setOvercast(v) { this.overcast = v; }

  update(time, day, p, underwater) {
    if (this.scorch) { this.updateScorch(p, underwater); return; }
    const oc = this.overcast ?? 0;
    const angle = time * Math.PI * 2; // 0 = sunrise east horizon
    const R = 420;

    this.group.position.set(p.x, p.y, p.z);
    const sx = Math.cos(angle) * R;
    const sy = Math.sin(angle) * R;
    this.sun.position.set(sx, sy, 0);
    this.sun.lookAt(p.x, p.y, p.z);
    // low in the sky it reddens and seems bigger
    const low = Math.max(0, Math.min(1, 1 - Math.sin(angle) * 4));
    this.sun.material.color.copy(WHITE).lerp(SUN_LOW, low);
    this.sun.scale.setScalar(1 + 0.2 * low);
    this.moon.position.set(-sx, -sy, 0);
    this.moon.lookAt(p.x, p.y, p.z);

    // the stars wheel overhead with the sun and moon
    // (offset so the star dome is overhead at midnight, not under the horizon at dusk)
    this.stars.rotation.z = angle + Math.PI / 2;
    // nothing of the sky shows through water
    this.group.visible = this.clouds.visible = !underwater;
    // skylight tint for the terrain: cool at night, warm at dawn and dusk
    const elev = Math.sin(angle);
    this.uniforms.uSkyTint.value.copy(SKY_NIGHT).lerp(SKY_DAY, Math.min(1, day * 1.3))
      .lerp(SKY_DUSK, Math.max(0, 1 - Math.abs(elev) * 4) * 0.6);

    const night = 1 - Math.min(1, day * 1.6);
    this.starMat.opacity = Math.max(0, night - 0.15);

    // clouds follow the player, drift with time via texture offset
    this.clouds.position.x = p.x;
    this.clouds.position.z = p.z;
    this.cloudTex.offset.set(
      (p.x / 466 + performance.now() * 0.0000045) % 1,
      (p.z / 466) % 1,
    );
    this.clouds.material.opacity = 0.3 + 0.55 * day;
    // clouds take the light of the hour: white by day, dark slate at night
    // (so they don't glow against the stars), warm at dawn and dusk
    const el = Math.sin(angle);
    this.clouds.material.color.copy(CLOUD_NIGHT).lerp(WHITE, Math.min(1, day * 1.15))
      .lerp(CLOUD_DUSK, Math.max(0, 1 - Math.abs(el) * 5) * 0.45);
    // bad weather: thick, grey cloud, and the sun and stars lost behind it
    if (oc > 0) {
      this.clouds.material.color.lerp(OVERCAST.copy(RAIN_CLOUD).multiplyScalar(0.3 + 0.7 * Math.min(1, day * 1.2)), oc * 0.8);
      this.clouds.material.opacity += (0.95 - this.clouds.material.opacity) * oc;
      this.starMat.opacity *= 1 - oc;
    }
    this.sun.visible = this.moon.visible = oc < 0.85;
    // the glint on water: the sun's, warm and low or white and high, else
    // the moon's, faint; none behind cloud
    const u = this.uniforms, clear = Math.max(0, 1 - oc * 1.4);
    if (elev > -0.02) {
      u.uSunDir.value.set(Math.cos(angle), Math.max(0.02, Math.sin(angle)), 0).normalize();
      GLINT.copy(WHITE).lerp(SUN_LOW, low).multiplyScalar(0.75 * clear * Math.min(1, (elev + 0.02) * 8));
    } else {
      u.uSunDir.value.set(-Math.cos(angle), -Math.sin(angle), 0).normalize();
      GLINT.copy(MOON_GLINT).multiplyScalar(clear * Math.min(1, -elev * 6));
    }
    u.uGlint.value.set(GLINT.r, GLINT.g, GLINT.b);

    if (!underwater) {
      // sky color: day <-> night with a warm band at dawn/dusk
      const el = Math.sin(angle); // sun elevation -1..1
      this._bg.copy(DAY_ZENITH).lerp(NIGHT, 1 - Math.max(0.04, Math.min(1, 0.5 + el * 2.2)));
      const duskAmount = Math.max(0, 1 - Math.abs(el) * 5) * 0.55;
      this._bg.lerp(DUSK, duskAmount * 0.4);   // the dome's glow does the rest
      this._fog.copy(DAY_HORIZON).lerp(NIGHT, 1 - Math.max(0.05, Math.min(1, 0.5 + el * 2.2)));
      this._fog.lerp(DUSK, duskAmount);
      if (oc > 0) {
        OVERCAST.copy(GREY).multiplyScalar(0.25 + 0.75 * Math.min(1, day * 1.2));
        this._bg.lerp(OVERCAST, oc * 0.9);
        this._fog.lerp(OVERCAST, oc * 0.85);
      }
      this.scene.background = this._bg;
      this.uniforms.uFogColor.value.copy(this._fog);
      const du = this.domeUniforms;
      // the dome's colours go straight to the screen, so hand it sRGB
      this._bg.getRGB(du.uZenith.value, THREE.SRGBColorSpace);
      this._fog.getRGB(du.uHorizon.value, THREE.SRGBColorSpace);
      DUSK_GLOW.getRGB(du.uGlow.value, THREE.SRGBColorSpace);
      du.uSunDir.value.set(Math.cos(angle), Math.sin(angle), 0).normalize();
      du.uGlowAmt.value = Math.max(0, 1 - Math.abs(el) * 4) * 0.85;
    }
  }

  updateScorch(p, underwater) {
    this.group.position.set(p.x, p.y, p.z);
    this.group.visible = this.clouds.visible = !underwater;
    this.sun.visible = false;
    this.starMat.opacity = 0;
    // the moon hangs low in the south-west and never moves
    const dir = new THREE.Vector3(-0.55, 0.42, 0.72).normalize();
    this.moon.position.copy(dir).multiplyScalar(420);
    this.moon.lookAt(p.x, p.y, p.z);
    this.uniforms.uSkyTint.value.copy(SCORCH_TINT);
    this.uniforms.uGlint.value.set(0, 0, 0);   // (no sun, and the moon is a smudge)
    // low ash clouds, drifting
    this.clouds.position.set(p.x, 96, p.z);
    this.cloudTex.offset.set((p.x / 466 + performance.now() * 0.000008) % 1, (p.z / 466) % 1);
    this.clouds.material.opacity = 0.75;
    this.clouds.material.color.copy(SCORCH_CLOUD);
    if (underwater) return;
    this._bg.copy(SCORCH_ZENITH);
    this._fog.copy(SCORCH_HAZE);
    this.scene.background = this._bg;
    this.uniforms.uFogColor.value.copy(this._fog);
    const du = this.domeUniforms;
    this._bg.getRGB(du.uZenith.value, THREE.SRGBColorSpace);
    this._fog.getRGB(du.uHorizon.value, THREE.SRGBColorSpace);
    SCORCH_GLOW.getRGB(du.uGlow.value, THREE.SRGBColorSpace);
    du.uSunDir.value.copy(dir);
    du.uGlowAmt.value = 0.7;   // the moon's red halo
  }

  dispose() {
    this.scene.remove(this.group, this.clouds);
    for (const o of [this.dome, this.sun, this.moon, this.stars, this.clouds]) {
      o.geometry.dispose();
      o.material.map?.dispose();
      o.material.alphaMap?.dispose();
      o.material.dispose();
    }
  }
}
