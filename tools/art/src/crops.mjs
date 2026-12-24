/** The field and what grows on it, in four furrows. */
import * as T from 'three';
import { TILE, at, group, seeded } from './tile.mjs';
import { mesh, shadeOf, stance, swarm } from './shapes.mjs';
import { bladeShape, blades, leafShape, leafy } from './plants.mjs';
import { rough3 } from './blob.mjs';
import { clay, plain, surface } from './surfaces.mjs';

const ROWS = 4;
const SPAN = 1.88;
/** Height of the earth across the furrows, in units. */
const ridge = (y) => 3.4 + 2.8 * Math.cos((((y - 0.06) / SPAN) * ROWS + 0.5) * Math.PI * 2);
export const rowAt = (row) => 0.06 + (SPAN * (row + 0.5)) / ROWS;

function soil(tone, wet) {
  const steps = 150;
  const geometry = new T.PlaneGeometry(SPAN * TILE, SPAN * TILE, steps, steps).rotateX(-Math.PI / 2);
  const spots = geometry.attributes.position;
  for (let i = 0; i < spots.count; i++) {
    const [x, y] = [spots.getX(i) / TILE + 1, spots.getZ(i) / TILE + 1];
    const edge = Math.min(1, Math.max(0, (SPAN / 2 - Math.max(Math.abs(x - 1), Math.abs(y - 1)) + rough3(x * 5, y * 5, 1, 3) * 0.05) * 14));
    spots.setY(i, edge * (ridge(y) + 1 + rough3(x * 13, y * 13, 0, 7) * 2.6 + rough3(x * 40, y * 40, 0, 9, 2) * 1.2) - (1 - edge) * 1.5);
  }
  geometry.computeVertexNormals();
  const ground = mesh(geometry, surface('farm_soil', tone, { size: 70, depth: 0.8, hue: 0.5, bump: 1.6, rough: wet ? 0.55 : 1 }));
  ground.position.copy(at(1, 1));
  const rng = seeded(21);
  const clods = Array.from({ length: 170 }, () => {
    const [x, y] = [rng.range(0.12, 1.88), rng.range(0.12, 1.88)];
    return { matrix: stance(at(x, y, ridge(y) + 1), new T.Vector3(rng.range(-1, 1), 1, rng.range(-1, 1)), [rng.range(0.7, 2), rng.range(0.6, 1.4), rng.range(0.7, 2)]), color: shadeOf(rng, ['#ffffff'], 0.2) };
  });
  const rim = Array.from({ length: 330 }, () => {
    const t = rng.range(0.04, 1.96);
    const side = rng.pick([0.05, 1.95]) + rng.range(-0.035, 0.035);
    return rng() < 0.5 ? at(t, side) : at(side, t);
  });
  return group(ground, swarm(new T.IcosahedronGeometry(1, 1), surface('farm_soil', tone, { size: 40, depth: 0.7, hue: 0.4 }), clods), blades(rim, rng, { tall: 5.5, lean: 0.7 }));
}

/** Calls `plant` for every place along the furrows. */
export function along(perRow, seed, plant, { wobble = 0.1, row = 0.02 } = {}) {
  const rng = seeded(seed);
  const spots = [];
  for (let r = 0; r < ROWS; r++) for (let i = 0; i < perRow; i++) {
    const y = rowAt(r) + rng.range(-row, row);
    spots.push(plant(at(0.14 + ((i + 0.5 + rng.range(-wobble, wobble)) / perRow) * 1.72, y, ridge(y) + 1), rng, r, i));
  }
  return spots;
}

const stem = () => new T.CylinderGeometry(0.75, 1, 1, 5).translate(0, 0.5, 0);

function wheat() {
  const [stems, ears, beards, leaves] = [[], [], [], []];
  along(260, 9, (foot, rng) => {
    const lean = new T.Vector3(rng.range(-0.12, 0.26), 1, rng.range(-0.14, 0.14)).normalize();
    const tall = rng.range(17, 24);
    stems.push({ matrix: stance(foot, lean, [0.3, tall, 0.3]), color: shadeOf(rng, ['#cfab52', '#c29a45', '#b9a552'], 0.12) });
    const nod = lean.clone().add(new T.Vector3(rng.range(-0.1, 0.45), 0, rng.range(-0.1, 0.35))).normalize();
    const neck = foot.clone().addScaledVector(lean, tall);
    const color = shadeOf(rng, ['#e9bf5a', '#dfae48', '#f1cd72'], 0.1);
    for (let k = 0; k < 4; k++) ears.push({ matrix: stance(neck.clone().addScaledVector(nod, 0.6 + k * 1.75), nod, [1.25 - k * 0.12, 1.35, 1.05 - k * 0.1], k * 1.57), color });
    beards.push({ matrix: stance(neck.clone().addScaledVector(nod, 5), nod, [4, 6, 4], rng() * 6), color });
    if (rng() < 0.4) leaves.push(foot.clone().addScaledVector(lean, tall * 0.3));
  }, { wobble: 0.5, row: 0.12 });
  const rng = seeded(3);
  return group(swarm(stem(), leafy(), stems), swarm(new T.IcosahedronGeometry(1, 1), plain('#ffffff', { rough: 0.7 }), ears), swarm(bladeShape(0.18, 0.1), leafy(), beards), blades(leaves, rng, { tones: ['#c9b058', '#b5a24c', '#d6bb62'], tall: 10, lean: 0.9, bend: 0.8, wide: 0.12 }));
}

/** Seedlings: two round leaves on a short stem. */
function sprout() {
  const leaves = [];
  along(9, 5, (foot, rng) => {
    const a = rng() * 6.28;
    for (const side of [0, Math.PI]) {
      const way = new T.Vector3(Math.cos(a + side), 0.9, Math.sin(a + side));
      leaves.push({ matrix: stance(foot.clone().add(new T.Vector3(0, 1, 0)), way, rng.range(4.6, 6), rng.range(-0.3, 0.3)), color: shadeOf(rng, ['#8dbb4a', '#7fae42', '#9bc658'], 0.08) });
    }
  });
  return group(swarm(leafShape(0.55), leafy(), leaves));
}

export const field = { soil: () => soil('#8f6443'), soilWet: () => soil('#5f412e', true), sprout };


const v = (x, y, z) => new T.Vector3(x, y, z);
const UP = v(0, 1, 0);
const around = (a, lift = 0) => v(Math.cos(a), lift, Math.sin(a));

/** Collects leaves, stems and round things of a whole field, then makes one swarm of each. */
class Bed {
  constructor() { this.lists = new Map(); }

  add(kind, matrix, color) {
    if (!this.lists.has(kind)) this.lists.set(kind, []);
    this.lists.get(kind).push({ matrix, color });
  }

  /** A leaf from `foot` along `way`; `up` turns its upper side to the light. */
  leaf(foot, way, long, wide, color, kind = 'leaf', up = UP) {
    const tip = way.clone().normalize();
    const face = up.clone().addScaledVector(tip, -up.dot(tip)).normalize();
    this.add(kind, new T.Matrix4().makeBasis(new T.Vector3().crossVectors(tip, face).multiplyScalar(wide), tip.multiplyScalar(long), face.multiplyScalar(long)).setPosition(foot), color);
  }

  stem(foot, way, long, thick, color) { this.add('stem', stance(foot, way, [thick, long, thick]), color); }

  ball(middle, size, color, way = UP, kind = 'ball') { this.add(kind, stance(middle, way, size), color); }

  grown() {
    const shapes = { leaf: () => leafShape(1, 0.25), curl: () => cupped(), stem, ball: () => new T.IcosahedronGeometry(1, 2), drop: () => new T.SphereGeometry(1, 14, 10), rib: () => pumpkinShape(), tuber: () => new T.IcosahedronGeometry(1, 3), petal: () => leafShape(1, 0.05) };
    const skins = { ball: plain('#ffffff', { rough: 0.6 }), rib: plain('#ffffff', { rough: 0.45 }), tuber: clay('#ffffff'), drop: plain('#ffffff', { rough: 0.55 }) };
    return group([...this.lists].map(([kind, list]) => swarm(shapes[kind](), skins[kind] ?? leafy(), list)));
  }
}

/** A leaf that closes like a hand, for cabbages. */
function cupped() {
  const geometry = new T.SphereGeometry(1, 14, 10, 0, Math.PI * 0.95, 0.15, Math.PI * 0.62);
  const spots = geometry.attributes.position;
  for (let i = 0; i < spots.count; i++) {
    const wave = 1 + 0.07 * Math.sin(i * 2.7);
    spots.setXYZ(i, spots.getX(i) * wave, spots.getY(i) * wave, spots.getZ(i) * wave);
  }
  geometry.computeVertexNormals();
  return geometry;
}

export function pumpkinShape() {
  const geometry = new T.SphereGeometry(1, 48, 20);
  const spots = geometry.attributes.position;
  for (let i = 0; i < spots.count; i++) {
    const [x, y, z] = [spots.getX(i), spots.getY(i), spots.getZ(i)];
    const flat = Math.hypot(x, z);
    const k = 1 - 0.1 * Math.abs(Math.cos(Math.atan2(z, x) * 5)) ** 6 * flat;
    spots.setXYZ(i, x * k, y * 0.78 * (1 - 0.22 * (1 - flat) ** 2), z * k);
  }
  geometry.computeVertexNormals();
  return geometry;
}

/** One plant of a kind at the origin, for the icons. */
export function plantOf(name, seed = 3) {
  const bed = new Bed();
  crops[`${name}_ripe`].plant(bed, new T.Vector3(), seeded(seed), 0, 0);
  return bed.grown();
}

const bedOf = (perRow, seed, plant, options) => Object.assign(() => {
  const bed = new Bed();
  along(perRow, seed, (foot, rng, row, i) => plant(bed, foot, rng, row, i), options);
  return bed.grown();
}, { plant });
const LEAF = ['#7da344', '#6c9239', '#8db250'];

/** Broad leaves in a rosette. */
function rosette(bed, foot, rng, { count, long, wide, lift = 0.7, tones = LEAF, from = 0.6, high = 0 }) {
  for (let i = 0; i < count; i++) {
    const a = i * 2.39996 + rng.range(-0.2, 0.2);
    const k = i / count;
    const way = around(a, lift * (0.5 + k));
    bed.leaf(foot.clone().addScaledVector(around(a), from).add(v(0, high * k, 0)), way, long * rng.range(0.8, 1.15) * (1 - k * 0.3), wide * (1 - k * 0.25), shadeOf(rng, tones, 0.1).multiplyScalar(0.82 + 0.3 * k));
  }
}

export const crops = {
  wheat_mid: () => {
    const rng = seeded(7);
    return blades(along(300, 8, (foot) => foot, { wobble: 0.5, row: 0.11 }), rng, { tones: ['#8db04a', '#7ea343', '#9cbc58'], tall: 13, lean: 0.35, bend: 0.5, wide: 0.13 });
  },
  wheat_ripe: wheat,

  potato_mid: bedOf(9, 3, (bed, foot, rng) => rosette(bed, foot, rng, { count: 13, long: 7, wide: 4, lift: 0.7, high: 3 })),
  potato_ripe: bedOf(8, 4, (bed, foot, rng) => {
    rosette(bed, foot, rng, { count: 34, long: 9.5, wide: 5.6, lift: 0.75, high: 9, from: 1.6 });
    for (let i = 0; i < 4; i++) {
      const a = rng() * 6.28;
      const top = foot.clone().add(v(Math.cos(a) * 4, 13 + rng.range(0, 3), Math.sin(a) * 4));
      bed.stem(foot, top.clone().sub(foot), top.distanceTo(foot), 0.35, new T.Color('#6c9239'));
      for (let p = 0; p < 5; p++) bed.leaf(top, around(p * 1.2566, 0.35), 2.7, 2.1, new T.Color('#fbf6ec'), 'petal');
      bed.ball(top.clone().add(v(0, 0.7, 0)), 0.75, new T.Color('#f0bd3c'));
    }
    for (let i = 0; i < 3; i++) { const a = rng.range(0.1, 1.5); bed.ball(foot.clone().add(v(Math.cos(a) * 8, 0.4, Math.sin(a) * 8)), [3.4, 2.5, 2.7], shadeOf(rng, ['#d5ab6e', '#c99b5d'], 0.08), v(1, 0.2, rng.range(-1, 1)), 'tuber'); }
  }),

  cabbage_mid: bedOf(7, 5, (bed, foot, rng) => {
    rosette(bed, foot, rng, { count: 9, long: 9, wide: 7, lift: 0.45, tones: ['#86ad68', '#789f5c', '#96bb76'] });
    bed.ball(foot.clone().add(v(0, 3, 0)), 3, new T.Color('#a8c985'));
  }),
  cabbage_ripe: bedOf(6, 6, (bed, foot, rng) => {
    rosette(bed, foot, rng, { count: 11, long: 15, wide: 12, lift: 0.42, from: 2, tones: ['#6f9b62', '#62905a', '#7dab6e'] });
    const middle = foot.clone().add(v(0, 7.4, 0));
    bed.ball(middle, 7, new T.Color('#a9cd86'));
    for (let i = 0; i < 7; i++) bed.add('curl', new T.Matrix4().compose(middle.clone().add(v(0, -0.6, 0)), new T.Quaternion().setFromEuler(new T.Euler(rng.range(-0.2, 0.2), i * 0.95, rng.range(-0.25, 0.25))), v(7.4, 7.6, 7.4).multiplyScalar(1 + i * 0.022)), shadeOf(rng, ['#a4ca80', '#b5d892', '#97c075'], 0.06));
  }),

  flax_mid: bedOf(120, 9, (bed, foot, rng) => {
    const way = v(rng.range(-0.15, 0.15), 1, rng.range(-0.15, 0.15));
    const long = rng.range(12, 17);
    bed.stem(foot, way, long, 0.32, shadeOf(rng, ['#8fb060', '#7fa254'], 0.1));
    for (let i = 0; i < 6; i++) bed.leaf(foot.clone().addScaledVector(way, long * (0.25 + i * 0.13)), around(i * 2.4, 0.9), 3.4, 0.9, shadeOf(rng, ['#93b565', '#82a758'], 0.1));
  }, { wobble: 0.5, row: 0.1 }),
  flax_ripe: bedOf(120, 9, (bed, foot, rng) => {
    const way = v(rng.range(-0.18, 0.18), 1, rng.range(-0.18, 0.18));
    const long = rng.range(17, 25);
    bed.stem(foot, way, long, 0.3, shadeOf(rng, ['#8fb060', '#7fa254'], 0.1));
    for (let i = 0; i < 5; i++) bed.leaf(foot.clone().addScaledVector(way, long * (0.2 + i * 0.14)), around(i * 2.4, 0.9), 3.2, 0.8, shadeOf(rng, ['#93b565', '#82a758'], 0.1));
    if (rng() < 0.72) {
      const top = foot.clone().addScaledVector(way, long);
      const tone = shadeOf(rng, ['#5f8fdc', '#7ba4e6', '#4f7fd0'], 0.06);
      for (let p = 0; p < 5; p++) bed.leaf(top, around(p * 1.2566 + long, 0.3).add(v(0.12, 0, 0.18)), 3.3, 2.7, tone, 'petal');
      bed.ball(top.clone().add(v(0.2, 0.7, 0.3)), 0.7, new T.Color('#fdf3c4'));
    }
  }, { wobble: 0.5, row: 0.1 }),

  sunflower_mid: bedOf(8, 5, (bed, foot, rng) => {
    bed.stem(foot, v(rng.range(-0.05, 0.05), 1, 0), 19, 0.85, new T.Color('#7a9c46'));
    for (let i = 0; i < 7; i++) bed.leaf(foot.clone().add(v(0, 4 + i * 2.3, 0)), around(i * 2.4 + rng(), 0.35), 9 - i * 0.6, 5.6, shadeOf(rng, LEAF, 0.1));
    bed.ball(foot.clone().add(v(0, 20, 0)), [2.6, 2.4, 2.6], new T.Color('#9dbd55'));
    for (let i = 0; i < 8; i++) bed.leaf(foot.clone().add(v(0, 19, 0)), around(i * 0.785, 1.4), 4.4, 1.9, new T.Color('#86aa48'));
  }),
  sunflower_ripe: bedOf(6, 6, (bed, foot, rng) => {
    const long = rng.range(27, 33);
    bed.stem(foot, v(rng.range(-0.05, 0.05), 1, rng.range(-0.05, 0.05)), long, 1, new T.Color('#6f9340'));
    for (let i = 0; i < 8; i++) bed.leaf(foot.clone().add(v(0, 5 + i * 2.6, 0)), around(i * 2.4 + rng(), 0.2), 11.5 - i * 0.6, 7.6, shadeOf(rng, LEAF, 0.1));
    const facing = v(0.5 + rng.range(-0.2, 0.2), 0.62, 0.72 + rng.range(-0.2, 0.2)).normalize();
    const heart = foot.clone().add(v(0, long, 0)).addScaledVector(facing, 1.6);
    const turn = new T.Quaternion().setFromUnitVectors(UP, facing);
    for (const [count, reach, lift, tone] of [[17, 8.6, 0.08, '#f2b62c'], [15, 7.6, 0.3, '#ffd04d']]) for (let p = 0; p < count; p++) {
      const way = around((p / count) * 6.2832 + lift, lift).applyQuaternion(turn);
      bed.leaf(heart.clone().addScaledVector(way, 2.6), way, reach, 3.2, shadeOf(rng, [tone], 0.05), 'petal', facing);
    }
    bed.ball(heart.clone().addScaledVector(facing, 0.6), [5, 1.9, 5], new T.Color('#6a4327'), facing);
    for (let i = 0; i < 46; i++) { const r = Math.sqrt(i / 46) * 4.5; const spot = around(i * 2.39996).multiplyScalar(r).add(v(0, 2.2 - r * 0.2, 0)).applyQuaternion(turn); bed.ball(heart.clone().add(spot), 0.52, new T.Color(r < 2.2 ? '#8f6236' : '#54341f')); }
  }),

  beet_mid: bedOf(10, 7, (bed, foot, rng) => rosette(bed, foot, rng, { count: 9, long: 9.5, wide: 3.6, lift: 1.5, tones: ['#7f9d48', '#8d5a55', '#91ad55'] })),
  beet_ripe: bedOf(8, 8, (bed, foot, rng) => {
    bed.ball(foot.clone().add(v(0, 3.4, 0)), [5.4, 5, 5.4], shadeOf(rng, ['#9b2d55', '#8b2549'], 0.06), UP, 'drop');
    for (let i = 0; i < 11; i++) {
      const a = i * 2.39996;
      const way = around(a, rng.range(1.3, 2.6)).normalize();
      const from = foot.clone().add(v(0, 7.4, 0)).addScaledVector(around(a), 0.9);
      bed.stem(from, way, 7, 0.55, new T.Color('#c23a63'));
      bed.leaf(from.clone().addScaledVector(way, 5), way.clone().add(around(a, -0.1).multiplyScalar(0.5)), 11, 5.4, shadeOf(rng, ['#6f9440', '#5f8437', '#80a54b'], 0.08));
      bed.stem(from.clone().addScaledVector(way, 5).add(v(0, 0.3, 0)), way.clone().add(around(a, -0.1).multiplyScalar(0.5)), 8.6, 0.32, new T.Color('#c23a63'));
    }
  }),

  pumpkin_mid: bedOf(6, 9, (bed, foot, rng) => {
    rosette(bed, foot, rng, { count: 11, long: 9, wide: 9, lift: 0.5, high: 3, from: 3 });
    const top = foot.clone().add(v(3, 7, 4));
    for (let p = 0; p < 5; p++) bed.leaf(top, around(p * 1.2566, 0.9), 4.6, 3, new T.Color('#f3b531'), 'petal');
  }),
  pumpkin_ripe: bedOf(4, 10, (bed, foot, rng, row, i) => {
    rosette(bed, foot, rng, { count: 13, long: 12, wide: 11, lift: 0.25, high: 2, from: 9, tones: ['#7a9b46', '#69893b', '#87a851'] });
    const size = rng.range(9.6, 11.6);
    const middle = foot.clone().add(v(0, size * 0.62, 0));
    bed.add('rib', new T.Matrix4().compose(middle, new T.Quaternion().setFromEuler(new T.Euler(rng.range(-0.12, 0.12), rng() * 6, rng.range(-0.12, 0.12))), v(size, size, size)), shadeOf(rng, ['#e8822c', '#dd7424', '#ef9438'], 0.05));
    bed.stem(middle.clone().add(v(0, size * 0.56, 0)), v(0.3, 1, 0.2), 5, 1.15, new T.Color('#7c8a46'));
    if ((row + i) % 2) bed.add('rib', new T.Matrix4().compose(foot.clone().add(v(12, 3.4, 5)), new T.Quaternion().setFromEuler(new T.Euler(0.2, rng() * 6, 0)), v(5.6, 5.6, 5.6)), shadeOf(rng, ['#e99a3a', '#d9b04a'], 0.05));
  }, { wobble: 0.04, row: 0.01 }),

  lavender_mid: bedOf(9, 11, (bed, foot, rng) => { for (let i = 0; i < 42; i++) { const a = i * 2.4; const way = around(a, rng.range(0.9, 3)); bed.leaf(foot.clone().addScaledVector(around(a), rng() * 2.4), way, rng.range(8, 12), 0.9, shadeOf(rng, ['#93a87e', '#83996f', '#a3b68d'], 0.1)); } }),
  lavender_ripe: bedOf(8, 11, (bed, foot, rng) => {
    for (let i = 0; i < 30; i++) { const a = i * 2.4; bed.leaf(foot.clone().addScaledVector(around(a), rng() * 2.4), around(a, rng.range(0.9, 2)), rng.range(7, 10), 0.9, shadeOf(rng, ['#93a87e', '#83996f'], 0.1)); }
    for (let i = 0; i < 34; i++) {
      const way = around(i * 2.39996, rng.range(1.2, 4)).normalize();
      const from = foot.clone().addScaledVector(around(i * 2.4), rng() * 2);
      const long = rng.range(11, 15);
      bed.stem(from, way, long, 0.26, new T.Color('#8fa678'));
      const tone = shadeOf(rng, ['#8a63c4', '#9c78d2', '#7a54b3'], 0.08);
      for (let k = 0; k < 6; k++) bed.ball(from.clone().addScaledVector(way, long + k * 1.35), [1.45 - k * 0.14, 0.95, 1.45 - k * 0.14], tone, way);
    }
  }),
};
