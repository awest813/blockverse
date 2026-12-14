// Shared shader materials for chunk meshes (GLSL3, texture arrays).

import * as THREE from 'three';

const VERT = /* glsl */ `
precision highp float;
in vec3 position;
in vec3 aUvw;
in vec2 aLight;
in vec3 aTint;
uniform mat4 modelMatrix;
uniform mat4 modelViewMatrix;
uniform mat4 projectionMatrix;
uniform float uTime;
out vec3 vUvw;
out vec2 vLight;
out vec3 vTint;
out float vFogDepth;
void main() {
  // (stored in 64ths of a block: mesher's GeoBuilder.build)
  vec3 p = position * (1.0 / 64.0);
  float layer = aUvw.z;
  if (layer > 511.5) {
    // a plant's top corner (mesher: SWAY_FLAG): bend with the wind, each
    // place a little out of step with the next; the rates are whole turns
    // in uTime's 1000 s, so its wrap doesn't jolt
    layer -= 512.0;
    vec3 w = (modelMatrix * vec4(p, 1.0)).xyz;
    float t = uTime * 0.0062832;   // (2 pi / 1000)
    float ph = w.x * 0.45 + w.z * 0.3;
    p.x += sin(t * 270.0 + ph) * 0.07 + sin(t * 490.0 + w.z * 1.3) * 0.025;
    p.z += sin(t * 210.0 + ph * 0.8 + 1.7) * 0.05;
  }
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  vUvw = vec3(aUvw.xy * (1.0 / 64.0), layer);
  vLight = aLight;
  vTint = aTint * 2.0;   // stored halved (0..2 in a byte)
  vFogDepth = length(mv.xyz);
}
`;

function frag(water) {
  return /* glsl */ `
precision highp float;
precision highp sampler2DArray;
uniform sampler2DArray uAtlas;
uniform float uDay;
uniform float uBrightness;
uniform vec3 uSkyTint;
uniform vec3 uFogSrgb;   // the fog colour as the atlas has it (World: from uFogColor, once a frame)
uniform float uFogNear;
uniform float uFogFar;
uniform float uTime;
uniform float uWaterLayer;
in vec3 vUvw;
in vec2 vLight;
in vec3 vTint;
in float vFogDepth;
out vec4 outColor;
void main() {
  ${water
    // water drifts slowly; wrap within the tile, with gradients from the
    // unwrapped coords so the mip level doesn't jump at the wrap
    // (ice and stained glass share the pass but stay put)
    ? `vec2 wuv = vUvw.xy + (abs(vUvw.z - uWaterLayer) < 0.5 ? vec2(uTime * 0.045, sin(uTime * 0.6) * 0.06 + uTime * 0.02) : vec2(0.0));
  vec4 tex = textureGrad(uAtlas, vec3(fract(wuv), vUvw.z), dFdx(vUvw.xy), dFdy(vUvw.xy));`
    // (a merged face's uvs run past 1: the texture repeats, with gradients
    // from the unwrapped coords so the mip level doesn't jump at the seams)
    : 'vec4 tex = textureGrad(uAtlas, vec3(fract(vUvw.xy), vUvw.z), dFdx(vUvw.xy), dFdy(vUvw.xy));'}
  ${water ? '' : 'if (tex.a < 0.5) discard;'}
  // torchlight is a touch warm; skylight takes the tint of the hour
  vec3 br = clamp(max(vLight.y * vec3(1.0, 0.93, 0.82), vLight.x * uDay * uSkyTint) + 0.04, 0.0, 1.0);
  // brightness setting: lift the darks (gamma), never blow out the brights
  br = pow(br, vec3(1.0 / (1.0 + uBrightness * 1.2)));
  vec3 col = tex.rgb * vTint * br;   // biome colour (grass, leaves, water)
  vec3 fogC = uFogSrgb;
  float fogF = smoothstep(uFogNear, uFogFar, vFogDepth);
  ${water
    ? 'outColor = vec4(mix(col, fogC, fogF), tex.a * 0.82);'
    : 'outColor = vec4(mix(col, fogC, fogF), 1.0);'}
}
`;
}

export function createChunkMaterials(atlas) {
  const uniforms = {
    uAtlas: { value: atlas.texture },
    uDay: { value: 1.0 },
    uBrightness: { value: 0.0 },   // 0 moody .. 1 bright (settings)
    uSkyTint: { value: new THREE.Vector3(1, 1, 1) },   // set by the sky
    uFogColor: { value: new THREE.Color(0x8fbcec) },
    uFogSrgb: { value: new THREE.Vector3() },   // (syncFogSrgb)
    uFogNear: { value: 80 },
    uFogFar: { value: 140 },
    uTime: { value: 0 },   // seconds, wraps (water drift)
    uWaterLayer: { value: atlas.layerOfName.get('water') ?? -1 },
  };

  syncFogSrgb(uniforms);

  const opaque = new THREE.RawShaderMaterial({
    glslVersion: THREE.GLSL3,
    uniforms,
    vertexShader: VERT,
    fragmentShader: frag(false),
  });

  const water = new THREE.RawShaderMaterial({
    glslVersion: THREE.GLSL3,
    uniforms,
    vertexShader: VERT,
    fragmentShader: frag(true),
    transparent: true,
    depthWrite: true,
    // the surface is seen from underneath too (looking up while swimming)
    side: THREE.DoubleSide,
  });

  return { opaque, water, uniforms };
}

// The atlas is sampled as-is (sRGB) and written straight out, while
// THREE.Color uniforms are linear: the shader takes the fog converted, so
// it matches the sky (once a frame here, not for every pixel).
const toSrgb = (c) => (c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055);
export function syncFogSrgb(uniforms) {
  const c = uniforms.uFogColor.value;
  uniforms.uFogSrgb.value.set(toSrgb(c.r), toSrgb(c.g), toSrgb(c.b));
}
