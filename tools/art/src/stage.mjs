/**
 * Takes the picture of a scene. The scene is lit many times, from points of the
 * sun's disc and of the sky, and the pictures are added up, so soft shadows and
 * dark corners come out by themselves. Gives the object without its shadow, the
 * shadow it throws on the ground, and what shines in it at night.
 */
import * as T from 'three';
import { at } from './tile.mjs';

let renderer;
const TARGET = { type: T.HalfFloatType };
const SUM = { type: T.FloatType, depthBuffer: false };

/** From where the light comes: over the left shoulder of the viewer. */
export const SUN = new T.Vector3(-0.6, 1.02, 0.78).normalize();
/** The same light, a little higher, for things that lie in the hand. */
export const LAMP = new T.Vector3(-0.42, 1.1, 0.72).normalize();
/** And from the front, for faces under a hat. */
export const FRONT = new T.Vector3(-0.42, 0.62, 1).normalize();

function rendererOf(width, height) {
  renderer ??= new T.WebGLRenderer({ alpha: true, antialias: false, premultipliedAlpha: false, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1);
  renderer.setSize(width, height);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  renderer.toneMapping = T.NoToneMapping;
  renderer.setClearColor(0, 0);
  renderer.autoClear = false;
  return renderer;
}

function filter(fragment, uniforms, options = { blending: T.NoBlending }) {
  const material = new T.ShaderMaterial({
    uniforms: Object.fromEntries(Object.entries(uniforms).map(([key, value]) => [key, { value }])),
    vertexShader: 'varying vec2 v; void main() { v = uv; gl_Position = vec4(position.xy, 0., 1.); }',
    fragmentShader: `varying vec2 v;\n${fragment}`,
    depthTest: false, depthWrite: false, ...options,
  });
  const scene = new T.Scene();
  const sheet = new T.Mesh(new T.PlaneGeometry(2, 2), material);
  sheet.frustumCulled = false;
  scene.add(sheet);
  return { scene, set: (key, value) => { material.uniforms[key].value = value; } };
}

const GRADE = `
uniform sampler2D sum; uniform float exposure; uniform float warmth;
vec3 film(vec3 x) { return 1. - exp(-x * 1.5); }
vec3 coded(vec3 c) { return mix(c * 12.92, 1.055 * pow(max(c, vec3(0.)), vec3(1. / 2.4)) - .055, step(.0031308, c)); }
void main() {
  vec4 o = texture2D(sum, v);
  vec3 c = o.a > 0. ? o.rgb / o.a : vec3(0.);
  c = coded(film(c * exposure));
  float grey = dot(c, vec3(.3, .6, .1));
  c = mix(vec3(grey), c, warmth);
  gl_FragColor = vec4(c, o.a);
}`;
const SHADE = `
uniform sampler2D floor0; uniform float open; uniform float depth;
void main() { float s = clamp(1. - texture2D(floor0, v).g / open, 0., 1.); gl_FragColor = vec4(.05, .08, .1, s * depth); }`;

/** The game's view, or any other one for things that lie in the hand. */
export function isoCamera([x, y, width, height], rise = Math.PI / 6, turn = Math.PI / 4) {
  const camera = new T.OrthographicCamera(x, x + width, -y, -(y + height), -3000, 6000);
  camera.position.set(Math.sin(turn) * Math.cos(rise), Math.sin(rise), Math.cos(turn) * Math.cos(rise)).multiplyScalar(1200);
  camera.lookAt(0, 0, 0);
  return camera;
}

/** A camera in front of a small thing, set so that the thing fills a square, or on the given box. */
export function handCamera(root, { rise = 0.42, turn = 0, share = 0.92, box } = {}) {
  if (box) return { camera: isoCamera(box, rise, turn), side: box[2] };
  const camera = isoCamera([0, 0, 1, 1], rise, turn);
  camera.updateMatrixWorld();
  root.updateMatrixWorld(true);
  const seen = new T.Box2();
  const spot = new T.Vector3();
  const own = new T.Matrix4();
  root.traverse((part) => {
    if (!part.isMesh) return;
    const spots = part.geometry.attributes.position;
    for (let copy = 0; copy < (part.count ?? 1); copy++) {
      if (part.isInstancedMesh) part.getMatrixAt(copy, own);
      else own.identity();
      own.premultiply(part.matrixWorld);
      for (let i = 0; i < spots.count; i++) seen.expandByPoint(spot.fromBufferAttribute(spots, i).applyMatrix4(own).applyMatrix4(camera.matrixWorldInverse));
    }
  });
  const middle = seen.getCenter(new T.Vector2());
  const side = Math.max(seen.max.x - seen.min.x, seen.max.y - seen.min.y) / share;
  return { camera: isoCamera([middle.x - side / 2, -middle.y - side / 2, side, side], rise, turn), side };
}

const url = (canvas) => canvas.toDataURL('image/png');

/**
 * `reach` is how far the shadow map looks around `focus`, both in world units.
 * `wants` lists the pictures to give back: color, shadow, glow.
 */
export function shoot(root, {
  box, scale = 2, camera = isoCamera(box), samples = 96, sun = 3.1, sky = 2.5, fill = 0.75, reach = 190, focus = at(1, 1, 20), map = 2048,
  exposure = 1.08, warmth = 1.16, depth = 0.62, ground = '#a9a36a', sunTone = '#ffe6bd', skyTone = '#cfe0fb', size, from = SUN, fog, wants = ['color', 'shadow', 'glow'],
}) {
  const [width, height] = size ?? [Math.round(box[2] * scale), Math.round(box[3] * scale)];
  const r = rendererOf(width, height);
  const scene = new T.Scene();
  scene.add(root);
  if (fog) scene.fog = new T.Fog(...fog);
  const light = new T.DirectionalLight('#fff', 1);
  light.castShadow = true;
  light.shadow.mapSize.set(map, map);
  Object.assign(light.shadow.camera, { left: -reach, right: reach, top: reach, bottom: -reach, near: 1800 - reach * 2.5, far: 1800 + reach * 2.5 });
  light.shadow.bias = -Math.min(1.2, reach * 0.007) / (reach * 5);
  light.shadow.normalBias = reach / 320;
  light.target.position.copy(focus);
  scene.add(light, light.target, new T.HemisphereLight(skyTone, ground, fill));
  const floor = new T.Mesh(new T.PlaneGeometry(6000, 6000).rotateX(-Math.PI / 2), new T.MeshLambertMaterial({ color: '#fff' }));
  floor.receiveShadow = true;

  const [one, seen, shaded] = [new T.WebGLRenderTarget(width, height, { ...TARGET, samples: 4 }), new T.WebGLRenderTarget(width, height, SUM), new T.WebGLRenderTarget(width, height, SUM)];
  const add = filter('uniform sampler2D one; uniform float share; void main() { gl_FragColor = texture2D(one, v) * share; }', { one: one.texture, share: 1 / samples },
    { blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneFactor, blendSrcAlpha: T.OneFactor, blendDstAlpha: T.OneFactor });
  for (const target of [seen, shaded]) { r.setRenderTarget(target); r.clear(); }
  const fading = new Set();
  root.traverse((part) => [part.material].flat().forEach((m) => m?.userData.fades && fading.add(m)));

  const take = (what, sum) => {
    r.setRenderTarget(one);
    r.clear();
    r.render(what, camera);
    r.setRenderTarget(sum);
    r.render(add.scene, camera);
  };
  const suns = Math.round(samples * 0.45);
  for (let i = 0; i < samples; i++) {
    const [u, v, w] = [0.61803398875, 0.7548776662, 0.56984029].map((step) => (i * step + 0.5) % 1);
    const way = new T.Vector3();
    if (i < suns) {
      const spread = Math.sqrt((i + 0.5) / suns) * 0.11;
      way.copy(from).add(new T.Vector3(Math.cos(u * 6.2832) * spread, 0, Math.sin(u * 6.2832) * spread)).normalize();
      light.color.set(sunTone);
      light.intensity = (sun * samples) / suns;
    } else {
      const up = Math.sqrt(1 - ((i - suns + 0.5) / (samples - suns)) * 0.95);
      const flat = Math.sqrt(1 - up * up);
      way.set(Math.cos(u * 6.2832) * flat, up, Math.sin(u * 6.2832) * flat);
      light.color.set(skyTone);
      light.intensity = (sky * samples) / (samples - suns) / Math.max(up, 0.4);
    }
    light.position.copy(focus).addScaledVector(way, 1800);
    camera.setViewOffset(width, height, v - 0.5, w - 0.5, width, height);
    for (const m of fading) m.alphaTest = 0.02 + 0.96 * ((i * 0.38196601 + 0.25) % 1);
    r.shadowMap.needsUpdate = true;
    take(scene, seen);
    if (wants.includes('shadow')) {
      root.visible = false;
      scene.add(floor);
      take(scene, shaded);
      scene.remove(floor);
      root.visible = true;
    }
  }

  const pictures = {};
  const develop = (what) => {
    r.setRenderTarget(null);
    r.setClearColor(0, 0);
    r.clear();
    r.render(what, camera);
    return url(r.domElement);
  };
  pictures.color = develop(filter(GRADE, { sum: seen.texture, exposure, warmth }).scene);
  if (wants.includes('shadow')) {
    const pixel = new Float32Array(4);
    r.readRenderTargetPixels(shaded, 2, height - 3, 1, 1, pixel);
    pictures.shadow = develop(filter(SHADE, { floor0: shaded.texture, open: pixel[1], depth }).scene);
  }
  if (wants.includes('glow')) {
    const kept = new Map();
    const dark = new T.MeshBasicMaterial({ color: '#000' });
    let shines = false;
    root.traverse((part) => {
      if (!part.isMesh) return;
      kept.set(part, part.material);
      const tone = [part.material].flat()[0].userData.glow;
      shines ||= Boolean(tone);
      part.material = tone ? new T.MeshBasicMaterial({ color: tone }) : dark;
    });
    if (shines) pictures.glow = develop(scene);
    kept.forEach((material, part) => { part.material = material; });
  }
  for (const target of [one, seen, shaded]) target.dispose();
  scene.remove(root);
  root.traverse((part) => part.isMesh && !part.geometry.userData.shared && part.geometry.dispose());
  return pictures;
}
