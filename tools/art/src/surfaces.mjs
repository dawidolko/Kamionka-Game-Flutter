/**
 * Materials. A surface takes its grain from a CC0 photograph and its colour from
 * us: the photograph is divided by its own mean and multiplied by the tone that
 * the caller asks for. It is projected along the three axes, so no shape needs
 * texture coordinates. Winter lays snow on everything that looks up. Things that
 * are `thin`, such as leaves, are lit alike from both sides.
 */
import * as T from 'three';

const photos = new Map();
const made = new Map();
const winter = { value: 0 };

/** Covers what is drawn from now on with snow, or takes it away. */
export const setWinter = (on) => { winter.value = on ? 1 : 0; };

const linear = (v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);

function meanOf(image) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 32;
  const pen = canvas.getContext('2d', { willReadFrequently: true });
  pen.drawImage(image, 0, 0, 32, 32);
  const { data } = pen.getImageData(0, 0, 32, 32);
  const sum = [0, 0, 0];
  for (let i = 0; i < data.length; i += 4) for (let c = 0; c < 3; c++) sum[c] += linear(data[i + c] / 255);
  return new T.Vector3(...sum.map((v) => v / 1024));
}

export async function loadSurfaces(slugs, folder) {
  const loader = new T.TextureLoader();
  await Promise.all(slugs.map(async (slug) => {
    const [d, n] = await Promise.all(['d', 'n'].map((kind) => loader.loadAsync(`${folder}${slug}_${kind}.jpg`)));
    for (const map of [d, n]) {
      map.wrapS = map.wrapT = T.RepeatWrapping;
      map.anisotropy = 8;
    }
    d.colorSpace = T.SRGBColorSpace;
    photos.set(slug, { d, n, mean: meanOf(d.image) });
  }));
}

const HEAD = `
uniform mat3 normalMatrix; uniform sampler2D uPhoto; uniform sampler2D uRelief; uniform vec3 uMean;
uniform float uSize; uniform float uDepth; uniform float uHue; uniform float uBump; uniform float uTurned; uniform float uWinter;
varying vec3 vSpot; varying vec3 vFace; varying float vUp;
vec2 axis(vec2 p) { return uTurned > .5 ? p.yx : p; }
`;
const VERTEX = `
vec4 spot = vec4(position, 1.); vec3 face = normal;
#ifdef USE_INSTANCING
  spot = instanceMatrix * spot; face = mat3(instanceMatrix) * face;
#endif
vSpot = spot.xyz + modelMatrix[3].xyz * .37; vFace = face; vUp = normalize(mat3(modelMatrix) * face).y;
`;
const GRAIN = `
vec3 side = pow(abs(normalize(vFace)), vec3(6.)); side /= side.x + side.y + side.z;
vec2 px = axis(vSpot.zy) / uSize; vec2 py = axis(vSpot.xz) / uSize; vec2 pz = axis(vSpot.xy) / uSize;
vec3 grain = (texture2D(uPhoto, px).rgb * side.x + texture2D(uPhoto, py).rgb * side.y + texture2D(uPhoto, pz).rgb * side.z) / uMean;
float grey = dot(grain, vec3(.3, .6, .1));
grain = pow(max(mix(vec3(grey), grain, uHue), vec3(.002)), vec3(uDepth));
diffuseColor.rgb *= grain;
`;
const RELIEF = `
vec3 rx = texture2D(uRelief, px).xyz * 2. - 1.; vec3 ry = texture2D(uRelief, py).xyz * 2. - 1.; vec3 rz = texture2D(uRelief, pz).xyz * 2. - 1.;
if (uTurned > .5) { rx.xy = rx.yx; ry.xy = ry.yx; rz.xy = rz.yx; }
vec3 rough3 = vec3(0., rx.y, rx.x) * side.x + vec3(ry.x, 0., ry.y) * side.y + vec3(rz.xy, 0.) * side.z;
normal = normalize(normalMatrix * normalize(normalize(vFace) + rough3 * uBump)) * faceDirection;
`;
const snow = (noise) => `
#include <color_fragment>
{ float lies = smoothstep(.38, .72, vUp + (${noise} - 1.) * .18) * uWinter; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.86, .9, .95), lies); }
`;

function dress(material, photo, { size = 60, depth = 1, hue = 0.6, bump = 1, turned = false, bare = false, thin = false }) {
  const uniforms = {
    uWinter: bare ? { value: 0 } : winter,
    uSize: { value: size }, uDepth: { value: depth }, uHue: { value: hue }, uBump: { value: bump }, uTurned: { value: turned ? 1 : 0 },
    uPhoto: { value: photo?.d ?? null }, uRelief: { value: photo?.n ?? null }, uMean: { value: photo?.mean ?? new T.Vector3(1, 1, 1) },
  };
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader.replace('void main() {', 'varying vec3 vSpot; varying vec3 vFace; varying float vUp;\nvoid main() {').replace('#include <begin_vertex>', `#include <begin_vertex>\n${VERTEX}`);
    shader.fragmentShader = HEAD + shader.fragmentShader.replace('#include <color_fragment>', snow(photo ? 'grey' : '1.'));
    if (thin) shader.fragmentShader = shader.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal *= faceDirection;');
    if (photo) shader.fragmentShader = shader.fragmentShader.replace('#include <map_fragment>', GRAIN).replace('#include <normal_fragment_maps>', RELIEF);
  };
  material.customProgramCacheKey = () => `${photo ? 'photo' : 'plain'}${thin}`;
  return material;
}

const remember = (key, make) => {
  if (!made.has(key)) made.set(key, make());
  return made.get(key);
};

/** A photographed surface in a tone of ours. */
export function surface(slug, tone, options = {}) {
  return remember(`${slug}${tone}${JSON.stringify(options)}`, () => {
    const { rough = 0.92, metal = 0, colors = false, both = false } = options;
    const material = new T.MeshStandardMaterial({ color: tone, roughness: rough, metalness: metal, vertexColors: colors, side: both ? T.DoubleSide : T.FrontSide });
    return dress(material, photos.get(slug), options);
  });
}

/** A smooth material: paint, glass, glaze, leaves. */
export function plain(tone, options = {}) {
  return remember(`${tone}${JSON.stringify(options)}`, () => {
    const { rough = 0.8, metal = 0, colors = false, both = false, glow, ...rest } = options;
    const material = new T.MeshStandardMaterial({ color: tone, roughness: rough, metalness: metal, vertexColors: colors, side: both ? T.DoubleSide : T.FrontSide });
    if (glow) material.userData.glow = glow;
    return dress(material, null, rest);
  });
}

/** A patch of ground whose edge fades into the meadow; `mask` is a texture. */
export function patch(slug, tone, mask, options = {}) {
  const material = surface(slug, tone, { ...options, patch: mask.uuid });
  material.alphaMap = mask;
  material.alphaTest = 0.5;
  material.userData.fades = true;
  return material;
}

/* The materials of the village. */
export const rubble = (tone = '#c9b795') => surface('old_stone_wall', tone, { size: 52, depth: 0.85, hue: 0.7, bump: 1.5 });
export const dressed = (tone = '#d8c9a6') => surface('large_sandstone_blocks_01', tone, { size: 74, depth: 0.6, hue: 0.1, bump: 1.3 });
export const chalk = (tone = '#e4d9bf') => surface('marble_rock_01', tone, { size: 90, depth: 0.5, hue: 0.1, bump: 0.8 });
export const plaster = (tone = '#f4ead4') => surface('plastered_wall_02', tone, { size: 90, depth: 1.3, hue: 0.4, bump: 1.4 });
export const boards = (tone = '#a06a44') => surface('weathered_planks', tone, { size: 48, depth: 0.7, hue: 0.4, bump: 1.6 });
export const lightBoards = (tone = '#c99a62') => surface('raw_plank_wall', tone, { size: 60, depth: 0.7, hue: 0.4, bump: 1.4, turned: true });
export const timber = (tone = '#7a5236') => surface('oak_veneer_01', tone, { size: 46, depth: 1.8, hue: 0.7, bump: 1 });
export const brick = (tone = '#b5654a') => surface('red_brick', tone, { size: 42, depth: 0.8, hue: 0.8, bump: 1.5 });
export const bark = (tone = '#8b7052') => surface('pine_bark', tone, { size: 40, depth: 0.75, hue: 0, bump: 1.6 });
export const cloth = (tone) => surface('rough_linen', tone, { size: 26, depth: 1, hue: 0, bump: 0.8, both: true });
export const sacking = (tone = '#cbae7c') => surface('hessian_230', tone, { size: 16, depth: 0.7, hue: 0.4, bump: 1 });
export const wool = (tone = '#f1e8d8') => surface('curly_teddy_natural', tone, { size: 22, depth: 1.1, hue: 0.4, bump: 1.6 });
export const clay = (tone = '#b9714a') => surface('clay_plaster', tone, { size: 60, depth: 0.8, hue: 0.3, bump: 0.6, rough: 0.75 });
export const iron = (tone = '#6d737c') => plain(tone, { rough: 0.45, metal: 0.55 });
export const glass = () => plain('#3a4b5c', { rough: 0.12, metal: 0.1, glow: '#ffcf7a', bare: true });
export const paint = (tone, rough = 0.6) => plain(tone, { rough });
