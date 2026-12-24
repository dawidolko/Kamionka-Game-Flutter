/** Goods as small models that lie in the hand: what the fields, the animals and the workshops give. */
import * as T from 'three';
import { group, put, seeded } from './tile.mjs';
import { ball, mesh, pole, roundedBox, shadeOf, stance, swarm, tube, turned } from './shapes.mjs';
import { egg, joined, limb, noise3, orb, rough3, skin, without } from './blob.mjs';
import { leafy } from './plants.mjs';
import { plantOf, pumpkinShape } from './crops.mjs';
import { rocks } from './rocks.mjs';
import { clay, cloth, plain, surface, timber } from './surfaces.mjs';

export const v = (x, y, z) => new T.Vector3(x, y, z);
export const lay = (part, x, y, z, turn = [0, 0, 0], size = 1) => { part.position.set(x, y, z); part.rotation.set(...turn); part.scale.multiplyScalar(size); return part; };
export const painted = (options) => plain('#ffffff', { rough: 0.8, colors: true, ...options });
/** Something turned a little, so that two of its sides are seen. */
export const angled = (turn, ...parts) => { const all = group(parts); all.rotation.y = turn; return all; };

const bar = (tone, metal) => {
  const outline = new T.Shape([[-8, 0], [8, 0], [5.4, 8.4], [-5.4, 8.4]].map(([x, y]) => new T.Vector2(x, y)));
  const geometry = new T.ExtrudeGeometry(outline, { depth: 34, bevelEnabled: true, bevelSize: 0.8, bevelThickness: 1.4, bevelSegments: 2 }).translate(0, 0.8, -17);
  return mesh(geometry, plain(tone, { rough: metal, metal: 0.45 }));
};
const bars = (tone, metal) => angled(0.95, lay(bar(tone, metal), -9.6, 0, 0), lay(bar(tone, metal), 9.6, 0, 0), lay(bar(tone, metal), 0, 10, 0, [0, 0.12, 0]));

const ribbon = (radius, high, tone = '#c23b34') => {
  const band = mesh(new T.TorusGeometry(radius, 1.5, 8, 28).rotateX(Math.PI / 2).scale(1, 1.6, 1), plain(tone, { rough: 0.6 }));
  band.position.y = high;
  const bow = [-1, 1].map((side) => lay(mesh(new T.TorusGeometry(2.8, 1, 8, 20).scale(1.3, 0.8, 1), plain(tone, { rough: 0.6 })), side * 3.6, high + 0.6, radius + 1.2, [0, 0, side * 0.4]));
  const ends = [-1, 1].map((side) => pole(v(side * 0.8, high, radius + 1.4), v(side * 4, high - 7.6, radius + 2.6), 1, plain(tone, { rough: 0.6 }), 1.5));
  return [band, bow, ends];
};

function sheaf() {
  const rng = seeded(6);
  const [stems, grains, beards] = [[], [], []];
  for (let i = 0; i < 34; i++) {
    const a = i * 2.39996;
    const out = Math.sqrt((i + 0.5) / 34);
    const foot = v(Math.cos(a) * out * 9, 0, Math.sin(a) * out * 6);
    const waist = v(Math.cos(a + 0.3) * out * 4, 17, Math.sin(a + 0.3) * out * 3);
    const neck = v(Math.cos(a) * out * 14, 33 - out * out * 6 + rng.range(-1.5, 1.5), Math.sin(a) * out * 10);
    for (const [from, to] of [[foot, waist], [waist, neck]]) stems.push({ matrix: stance(from, to.clone().sub(from), [0.75, from.distanceTo(to), 0.75]), color: shadeOf(rng, ['#d9b356', '#c9a045', '#e2c06a'], 0.1) });
    const way = neck.clone().sub(waist).normalize().add(v(Math.cos(a) * 0.15, 0, 0.1)).normalize();
    const tone = shadeOf(rng, ['#eec159', '#e4b148', '#f4cf74'], 0.07);
    const side = v(0, 1, 0).cross(way).normalize();
    for (let k = 0; k < 6; k++) for (const s of [-1, 1]) grains.push({ matrix: stance(neck.clone().addScaledVector(way, k * 2.1).addScaledVector(side, s * 1.05), way.clone().addScaledVector(side, s * 0.5), [1.15, 1.9, 1.1]), color: tone });
    for (const s of [-0.35, 0, 0.35]) beards.push({ matrix: stance(neck.clone().addScaledVector(way, 11), way.clone().addScaledVector(side, s), [0.22, 7, 0.22]), color: tone });
  }
  const straw = () => new T.CylinderGeometry(0.8, 1, 1, 6).translate(0, 0.5, 0);
  return group(swarm(straw(), leafy(), stems), swarm(new T.IcosahedronGeometry(1, 2), plain('#ffffff', { rough: 0.6 }), grains), swarm(straw(), leafy(), beards), ribbon(6.4, 17));
}

const tuber = (x, y, z, size, seed, turn) => {
  const body = joined([egg(0, 0, 0, 1.35, 0.95, 1), orb(0.7, 0.2, 0.1, 0.6)], 0.5);
  const bumpy = (a, b, c) => body(a, b, c) + rough3(a * 1.6, b * 1.6, c * 1.6, seed, 2) * 0.12;
  const eyes = seeded(seed);
  const marks = Array.from({ length: 7 }, () => { const a = eyes.range(0, 6.28); const up = eyes.range(-0.4, 0.8); return [Math.cos(a) * 1.2, up * 0.85, Math.sin(a) * 0.95]; });
  const tint = (a, b, c) => new T.Color('#d9b077').multiplyScalar(marks.some(([p, q, r]) => Math.hypot(a - p, b - q, c - r) < 0.2) ? 0.62 : 1 + rough3(a * 3, b * 3, c * 3, seed, 2) * 0.12);
  const part = skin(bumpy, [-1.7, -1.3, -1.4], [1.7, 1.3, 1.4], 0.07, surface('clay_plaster', '#ffffff', { size: 3, depth: 0.7, hue: 0.1, bump: 0.3, colors: true, sort: 'tuber' }), tint);
  return lay(part, x, y, z, turn, size);
};

const shell = (x, y, z, tone, turn) => lay(mesh(new T.SphereGeometry(1, 36, 24).scale(9.4, 12.4, 9.4), plain(tone, { rough: 0.5 })), x, y, z, turn);
const straws = (seed, count, wide, tones, high = 5) => {
  const rng = seeded(seed);
  return swarm(new T.CylinderGeometry(0.5, 0.5, 1, 5), plain('#ffffff', { rough: 0.9 }), Array.from({ length: count }, () => {
    const a = rng() * 6.2832;
    const r = wide * rng.range(0.72, 1);
    return { matrix: stance(v(Math.cos(a) * r, rng.range(0.6, high), Math.sin(a) * r * 0.8), v(-Math.sin(a) + rng.range(-0.3, 0.3), rng.range(-0.25, 0.3), Math.cos(a) + rng.range(-0.3, 0.3)), [1, rng.range(10, 17), 1]), color: shadeOf(rng, tones, 0.1) };
  }));
};

/** One broad leaf from its foot along y, bent backwards, with waves along its rim and a pale rib. */
function broadLeaf(long, wide, { bend = 0.5, curl = 0.25, waves = 5, tone = '#6f9440', rib = '#c9d9a0', cup = 0 } = {}) {
  const [rows, across] = [18, 12];
  const [spots, tones, faces] = [[], [], []];
  const [green, pale] = [new T.Color(tone), new T.Color(rib)];
  for (let i = 0; i <= rows; i++) for (let j = 0; j <= across; j++) {
    const t = i / rows;
    const s = (j / across) * 2 - 1;
    const half = wide * Math.sin(Math.min(1, t * 0.94 + 0.06) * Math.PI) ** 0.7 * (1.15 - t * 0.35);
    const a = t * bend * 2;
    const wave = Math.sin(t * waves * 6.28 + s) * curl * Math.abs(s) ** 2.5 * wide * 0.4;
    spots.push(s * half, (Math.sin(a) / (bend * 2)) * long, -((1 - Math.cos(a)) / (bend * 2)) * long + wave + (Math.abs(s) ** 2) * half * cup);
    const vein = Math.max(1 - Math.abs(s) * 9 * (0.5 + t), 0.5 - Math.abs(((t * 6 - Math.abs(s) * 1.6) % 1 + 1) % 1 - 0.5) * 5, 0);
    tones.push(...green.clone().lerp(pale, Math.min(1, vein)).multiplyScalar(0.9 + 0.2 * t).toArray());
    if (i < rows && j < across) { const k = i * (across + 1) + j; faces.push(k, k + 1, k + across + 1, k + 1, k + across + 2, k + across + 1); }
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position', new T.Float32BufferAttribute(spots, 3));
  geometry.setAttribute('color', new T.Float32BufferAttribute(tones, 3));
  geometry.setIndex(faces);
  geometry.computeVertexNormals();
  return mesh(geometry, plain('#ffffff', { rough: 0.6, both: true, colors: true }));
}
/** Leaves around a middle; each leans out by `lean`. */
const whorl = (count, radius, high, lean, make, from = 0) => Array.from({ length: count }, (_, i) => {
  const holder = new T.Group();
  const leaf = make(i);
  leaf.position.set(0, high, radius);
  leaf.rotation.x = lean;
  holder.add(leaf);
  holder.rotation.y = from + (i / count) * 6.2832;
  return holder;
});

function cabbage() {
  const veined = (x, y, z) => { const a = Math.atan2(z, x); return Math.abs(Math.sin(a * 3 + Math.sin(y * 0.2 + a) * 0.6)) ** 0.5; };
  const tint = (x, y, z) => new T.Color('#eef6cf').lerp(new T.Color('#a9cf80'), Math.min(1, veined(x, y, z) * 1.15)).multiplyScalar(0.94 + y * 0.004);
  return group(
    skin((x, y, z) => egg(0, 15, 0, 15.5, 14.5, 15.5)(x, y, z) + (1 - veined(x, y, z)) * -0.5, [-18, -1, -18], [18, 32, 18], 0.6, painted({ rough: 0.55 }), tint),
    whorl(5, 9, 1, 0.75, () => broadLeaf(29, 13, { bend: 0.62, curl: 0.2, waves: 2, cup: -0.25, tone: '#8dbb68', rib: '#e2efc0' }), 0.3),
    whorl(6, 7, 1, 1.2, () => broadLeaf(31, 14, { bend: 0.42, curl: 0.28, waves: 2, cup: -0.2, tone: '#5f9150', rib: '#cfe3ae' }), 0.05),
  );
}

function beet() {
  const root = skin(joined([orb(0, 15, 0, 13), limb([0, 6, 0], [1, -5, 0], 4, 0.6)], 7), [-16, -7, -16], [16, 30, 16], 0.6, painted({ rough: 0.45 }), (x, y) => new T.Color('#9c2a55').multiplyScalar(0.92 + 0.14 * Math.sin(y * 1.3) ** 4));
  const stalks = whorl(7, 1.8, 26, 0.42, (i) => group(pole(v(0, 0, 0), v(0, 12, 0), 1.5, plain('#c8325f', { rough: 0.5 }), 1.1), lay(broadLeaf(24 - (i % 2) * 3, 7.2, { bend: -0.45, curl: 0.25, waves: 2, tone: '#5f9140', rib: '#d0446c' }), 0, 9, 0)), 0.25);
  return lay(group(root, stalks), 0, 6, 0);
}

const glassy = (tone) => plain(tone, { rough: 0.12 });
const lidOf = (tone, radius, high, thick = 4) => lay(mesh(new T.CylinderGeometry(radius, radius, thick, 32), plain(tone, { rough: 0.55 })), 0, high, 0);

function openSack(filling, mark, tone = '#d8bf8e') {
  const all = group(skin((x, y, z) => Math.max(joined([egg(0, 15, 0, 17, 17, 13), limb([0, 26, 0], [0, 33, 0], 10, 12)], 6)(x, y, z) + rough3(x * 0.12, y * 0.09, z * 0.12, 4, 2) * 2.4, -y, y - 34 - noise3(x / 4, 2, z / 4, 3) * 1.2), [-22, -1, -18], [22, 37, 18], 0.7, surface('hessian_230', tone, { size: 14, depth: 0.7, hue: 0.4, bump: 1 })));
  all.add(skin((x, y, z) => egg(0, 33, 0, 10.8, 7, 10)(x, y, z) + rough3(x / 5, y / 5, z / 5, 6, 3) * 1.2, [-13, 25, -12], [13, 43, 12], 0.6, plain(filling, { rough: 1 })));
  all.add(lay(mesh(new T.TorusGeometry(11.4, 1.8, 8, 32).rotateX(Math.PI / 2), surface('hessian_230', tone, { size: 14, depth: 0.7, hue: 0.4 })), 0, 33.6, 0));
  if (mark) all.add(...mark);
  return all;
}

const earMark = () => {
  const list = [];
  for (let k = 0; k < 5; k++) for (const s of [-1, 1]) list.push({ matrix: stance(v(s * 1.6, 10 + k * 2.6, 14.2), v(s * 0.6, 1, 0), [1.15, 2, 0.7]), color: new T.Color('#b9772c') });
  return [swarm(new T.IcosahedronGeometry(1, 2), plain('#ffffff', { rough: 0.8 }), list), pole(v(0, 4, 14.2), v(0, 24, 14.2), 0.7, plain('#b9772c'))];
};

function loaf() {
  const cuts = [-13, -4.5, 4.5, 13];
  const body = egg(0, 9, 0, 25, 12.5, 13.5);
  const slit = (x, z) => { let d = 9; for (const c of cuts) d = Math.min(d, Math.abs(x - c + z * 0.45)); return d; };
  const open = (x, y, z) => Math.max(0, 1 - slit(x, z) / 2.6) * (y > 12 && Math.abs(z) < 9 ? 1 : 0);
  const tint = (x, y, z, n) => new T.Color('#b8692c').lerp(new T.Color('#e0a054'), Math.max(0, 0.75 - n.y)).lerp(new T.Color('#f7dca4'), open(x, y, z) * 0.95).multiplyScalar(1 + rough3(x / 3, y / 3, z / 3, 6, 2) * 0.14);
  return angled(0.35, skin((x, y, z) => Math.max(body(x, y, z) + open(x, y, z) * 1.5 + rough3(x / 6, y / 6, z / 6, 2, 2) * 0.7, -y), [-28, -1, -16], [28, 24, 16], 0.6, painted({ rough: 0.6 }), tint));
}

function pie() {
  const dish = turned([[15, 0], [16, 0.6], [21, 9], [22.6, 9.6], [22.8, 10.6]], clay('#c98a5c'), 44, 3);
  const crust = (tone) => plain(tone, { rough: 0.6 });
  const parts = [dish, lay(mesh(new T.CylinderGeometry(20, 19, 4, 40), plain('#7d2447', { rough: 0.25 })), 0, 8.4, 0)];
  for (let i = -2; i <= 2; i++) for (const way of [0, 1]) {
    const reach = Math.sqrt(20 ** 2 - (i * 7.4) ** 2);
    const strip = mesh(roundedBox(4.2, 1.8, reach * 2, 0.7), crust(way ? '#e7ad60' : '#dfa053'));
    parts.push(way ? lay(strip, 0, 11.7, i * 7.4, [0, Math.PI / 2, 0]) : lay(strip, i * 7.4, 11.1, 0));
  }
  const rim = Array.from({ length: 30 }, (_, i) => { const a = (i / 30) * 6.2832; return { matrix: stance(v(Math.cos(a) * 20.8, 11.4, Math.sin(a) * 20.8), v(0, 1, 0), [2.7, 1.9, 2.7]), color: new T.Color(i % 2 ? '#e3a657' : '#d99a4c') }; });
  return group(parts, swarm(new T.IcosahedronGeometry(1, 2), crust('#ffffff'), rim));
}

function cheese() {
  const holes = [[4, 9, 14.6, 4], [15, 14, 12, 3], [-8, 14, 9.6, 3.2], [14, 5, 13, 2.4], [-14, 6, 6, 2.6], [0, 19.6, 3, 3], [11, 20, -2, 2.4]];
  const wedge = (x, y, z) => { const [a, b] = [x * 0.42 + z * 0.91 - 11.6, -x * 0.42 * 0 + (-z) * 0.98 + x * 0.2 - 8]; return Math.max(a, b, x - 24 + (z * z) * 0.02, -y, y - 19) - 0.4; };
  const body = holes.reduce((d, [x, y, z, r]) => without(d, orb(x, y, z, r), 0.4), wedge);
  const tint = (x, y, z) => new T.Color(x > 21.6 - z * z * 0.02 ? '#cf5b34' : '#f4c750');
  return angled(-0.2, skin(body, [-30, -1, -16], [27, 21, 28], 0.55, painted({ rough: 0.5 }), tint));
}

function linen() {
  const roll = (radius) => { const list = []; for (let i = 0; i <= 90; i++) { const a = (i / 90) * 6.2832 * 3.4; const r = 3 + (radius - 3) * (i / 90); list.push(new T.Vector2(Math.cos(a) * r, Math.sin(a) * r)); } return list; };
  const coil = roll(11.5);
  const shape = new T.Shape([...coil, ...coil.map((p) => p.clone().multiplyScalar(0.94)).reverse()]);
  const cream = cloth('#efe4cb');
  const bolt = mesh(new T.ExtrudeGeometry(shape, { depth: 40, bevelEnabled: false }).translate(0, 0, -20), cream);
  const tail = mesh(roundedBox(20, 1.2, 40, 0.5), cream);
  const core = mesh(new T.CylinderGeometry(11, 11, 39.4, 40).rotateX(Math.PI / 2), cloth('#d9caa8'));
  const trims = [-15, 15].map((z) => lay(mesh(new T.CylinderGeometry(11.75, 11.75, 1.8, 40, 1, true).rotateX(Math.PI / 2), plain('#41669f', { both: true })), 0, 11.6, z));
  return angled(0.85, lay(bolt, 0, 11.6, 0), lay(core, 0, 11.6, 0), lay(tail, 12, 0.7, 0, [0, 0, 0]), trims, [-15, 15].map((z) => lay(mesh(new T.BoxGeometry(20, 0.3, 1.8), plain('#41669f')), 12, 1.4, z)));
}

function blanket() {
  const fold = (y, w, d, tone) => lay(mesh(roundedBox(w, 7.4, d, 3.2, 5), cloth(tone)), 0, y, 0);
  const stripes = (y, w, d) => [[-13, '#f3e6c6'], [-9.4, '#41669f'], [9.4, '#41669f'], [13, '#f3e6c6']].map(([x, tone]) => lay(mesh(roundedBox(3.4, 7.9, d + 0.6, 1.4, 4), cloth(tone)), (x * w) / 42, y, 0));
  const rng = seeded(3);
  const fringe = Array.from({ length: 90 }, () => { const layer = Math.floor(rng() * 3); return { matrix: stance(v(-20.5, 3.6 + layer * 7.2 + rng.range(-1.6, 1.6), rng.range(-13, 13)), v(-1, rng.range(-0.7, 0), rng.range(-0.2, 0.2)), [0.5, 5, 0.5]), color: shadeOf(rng, ['#f3e6c6', '#e2d2aa'], 0.06) }; });
  return angled(0.6, [0, 1, 2].map((i) => [fold(3.8 + i * 7.2, 42, 30, '#c0443c'), stripes(3.8 + i * 7.2, 42, 30)]), swarm(new T.CylinderGeometry(1, 0.8, 1, 5).translate(0, 0.5, 0), leafy(), fringe));
}

function wool() {
  const rng = seeded(4);
  const curls = [[0, 11, 0, 12], [-11, 9, 2, 9], [11, 9, 1, 10], [2, 19, -2, 10], [-6, 17, 2, 8.4], [9, 17, 2, 7.6]];
  const locks = [];
  for (const [x, y, z, r] of curls) for (let i = 0; i < 46; i++) { const up = 1 - (2 * (i + 0.5)) / 46; const a = i * 2.4; const f = Math.sqrt(1 - up * up); locks.push({ matrix: stance(v(x + Math.cos(a) * f * r, Math.max(1.6, y + up * r), z + Math.sin(a) * f * r), v(rng.range(-1, 1), rng.range(-1, 1), rng.range(-1, 1)), rng.range(2.2, 3.4)), color: shadeOf(rng, ['#f7efe0', '#ece1cc', '#fffaf0'], 0.04) }); }
  return group(swarm(new T.TorusKnotGeometry(0.7, 0.42, 32, 6, 2, 3), surface('curly_teddy_natural', '#ffffff', { size: 12, depth: 0.8, hue: 0.2 }), locks), curls.map(([x, y, z, r]) => lay(ball(r, plain('#d8cbb2')), x, Math.max(y, r * 0.9), z)));
}

const goods = {
  block: () => angled(0.62, lay(mesh(roundedBox(36, 26, 28, 1.4), surface('rock_boulder_dry', '#e6dabb', { size: 70, depth: 0.9, hue: 0.2, bump: 1 })), 0, 13, 0), [-11, -5.5, 0, 5.5, 11].map((x) => lay(mesh(new T.BoxGeometry(0.9, 18, 0.7), plain('#b5a582')), x, 13, 14.1, [0, 0, 0.22]))),
  brick: () => { const one = () => mesh(roundedBox(30, 9, 14, 0.9), clay('#bf5b3c')); return angled(0.55, lay(one(), -1, 4.5, -8.4), lay(one(), 1, 4.5, 8), lay(one(), 0, 14.2, 0, [0, 0.5, 0])); },
  lime: () => openSack('#ffffff', [0, Math.PI / 2].map((a) => lay(mesh(roundedBox(12, 3.6, 2.4, 0.8), plain('#3f659f')), 0, 14, 14, [0, 0, a])), '#b4bcc0'),
  ironBar: () => bars('#a9b2bf', 0.35),
  copperBar: () => bars('#e08a52', 0.3),
  stoneware: () => {
    const jug = turned([[9, 0], [10.4, 1], [16, 12], [15.4, 22], [9, 31], [7.6, 36], [9.4, 40], [8.6, 40.4]], clay('#d9d3c4'));
    const rings = [[15.9, 15], [16.1, 18.2]].map(([r, y]) => lay(mesh(new T.TorusGeometry(r, 0.8, 8, 40).rotateX(Math.PI / 2), plain('#3f659f', { rough: 0.4 })), 0, y, 0));
    const petals = Array.from({ length: 6 }, (_, i) => { const a = (i / 6) * 6.2832; return { matrix: stance(v(Math.cos(a) * 2.6, 8.6 + Math.sin(a) * 2.6, 14.2 + Math.sin(a) * 1.3), v(Math.cos(a), Math.sin(a), 0), [1.1, 2, 0.8]), color: new T.Color('#3f659f') }; });
    return angled(0, jug, rings, swarm(new T.IcosahedronGeometry(1, 2), plain('#ffffff', { rough: 0.4 }), petals), tube([v(8, 36, 0), v(16, 37, 0), v(20, 29, 0), v(15.4, 20, 0)], 2, clay('#d9d3c4')), lay(mesh(new T.CircleGeometry(7.6, 24).rotateX(-Math.PI / 2), plain('#54483c')), 0, 39.2, 0));
  },
  wheat: sheaf,
  potato: () => group(tuber(-10, 9.4, -3, 10.4, 3, [0, 0.4, 0.15]), tuber(12, 8.6, 1, 9.4, 5, [0.1, -0.7, -0.1]), tuber(1, 7, 13, 7.6, 8, [0, 0.2, 0])),
  cabbage,
  flax: () => bunch(['#5f8fdc', '#7ba4e6', '#4f7fd0'], 5, 2.6),
  sunflower: () => put(plantOf('sunflower', 6), 0, 0, { turn: -0.62 }),
  beet,
  pumpkin: () => group(lay(mesh(pumpkinShape(), plain('#e8822c', { rough: 0.42 })), 0, 13.4, 0, [0.1, 0.3, 0], 18), pole(v(0, 24, 0), v(3, 33, 2), 2.6, plain('#7c8a46'), 1.9), lay(broadLeaf(16, 7.4, { bend: 0.6, curl: 0.3, waves: 3, tone: '#6d9a3e' }), 2, 26, 2, [0.5, 0.9, -1.1])),
  lavender: () => {
    const rng = seeded(4);
    const [stems, buds] = [[], []];
    for (let i = 0; i < 26; i++) {
      const [a, out] = [i * 2.39996, Math.sqrt((i + 0.5) / 26)];
      const [foot, waist] = [v(Math.cos(a) * out * 8, 0, Math.sin(a) * out * 6), v(Math.cos(a) * out * 3.4, 12, Math.sin(a) * out * 3)];
      const neck = v(Math.cos(a) * out * 15, 24 - out * 3 + rng.range(-1, 2), Math.sin(a) * out * 9);
      for (const [from, to] of [[foot, waist], [waist, neck]]) stems.push({ matrix: stance(from, to.clone().sub(from), [0.7, from.distanceTo(to), 0.7]), color: shadeOf(rng, ['#86a06a', '#97b07a'], 0.1) });
      const way = neck.clone().sub(waist).normalize();
      const tone = shadeOf(rng, ['#8f68c9', '#a583d8', '#7c56b6'], 0.06);
      for (let k = 0; k < 7; k++) for (let p = 0; p < 3; p++) { const b = p * 2.09 + k; buds.push({ matrix: stance(neck.clone().addScaledVector(way, k * 2).add(v(Math.cos(b), 0, Math.sin(b)).multiplyScalar(1.3 - k * 0.12)), way, [1.35 - k * 0.1, 1.5, 1.35 - k * 0.1]), color: tone }); }
    }
    return group(swarm(new T.CylinderGeometry(0.8, 1, 1, 6).translate(0, 0.5, 0), leafy(), stems), swarm(new T.IcosahedronGeometry(1, 1), plain('#ffffff', { rough: 0.7 }), buds), ribbon(5.4, 12, '#f0e2c0'));
  },
  egg: () => group(straws(5, 330, 20, ['#e3c06a', '#d2aa52', '#efd38a'], 9), turned([[12, 0], [17, 1], [18.4, 6], [16, 8.4], [10, 5], [0.1, 4]], plain('#a9843f')), shell(-9, 14, -2, '#e3b48a', [0, 0, 0.25]), shell(9, 14, -2, '#f8ecd8', [0, 0, -0.2]), shell(0, 12, 8, '#efd0ae', [0.35, 0, 0])),
  milk: () => group(turned([[9.6, 0], [11, 1.4], [11.4, 20], [6.4, 29], [5.8, 36], [7, 37.4], [6.8, 40]], glassy('#f7f7f2')), lidOf('#3f659f', 7.4, 41, 4.4), lay(mesh(new T.CylinderGeometry(12.3, 12.3, 9, 40, 1, true), plain('#5d86bd', { both: true, rough: 0.4 })), 0, 11, 0), lay(ball(2.5, plain('#fbf6ec')), 0, 11, 11.8), lay(turned([[6, 0], [8.4, 0.6], [8.8, 13], [8, 13.4]], glassy('#eef3f2')), 18, 0, 6), lay(mesh(new T.CylinderGeometry(8, 7.6, 0.6, 30), plain('#ffffff')), 18, 11.4, 6)),
  wool,
  honey: () => {
    const jar = turned([[13, 0], [15.6, 1.6], [16.4, 13], [15, 24], [12.4, 27], [12.4, 30]], glassy('#eb9a1c'));
    const cap = turned([[17, 27.6], [15.6, 30], [13.4, 32], [13, 35.6], [0.1, 36.4]], cloth('#f3e6c6'), 40, 4);
    const dipper = [pole(v(19, 1, 8), v(26, 34, -2), 1.3, timber('#c08a52')), ...[0, 1, 2, 3].map((i) => lay(mesh(new T.CylinderGeometry(4.6 - Math.abs(i - 1.5) * 0.8, 4.6 - Math.abs(i - 1.5) * 0.8, 1.8, 20), timber('#c08a52')), 19.6 + i * 0.55, 3 + i * 2.7, 7.4 - i * 0.8, [0.28, 0, -0.2]))];
    const hexes = [[-3.7, 15.6], [3.7, 15.6], [0, 9.2]].map(([x, y]) => lay(mesh(new T.CylinderGeometry(3.6, 3.6, 1.4, 6).rotateX(Math.PI / 2), plain('#fff2cf', { rough: 0.5 })), x, y, 16.3));
    return group(jar, cap, lay(mesh(new T.TorusGeometry(13.2, 1, 8, 36).rotateX(Math.PI / 2), plain('#c23b34')), 0, 31, 0), hexes, dipper);
  },
  flour: () => openSack('#fbf5e6', earMark()),
  oil: () => {
    const bottle = turned([[8.6, 0], [10.4, 1.4], [11, 19], [5, 30], [4, 39], [5, 40.6]], glassy('#dba51f'));
    const label = lay(mesh(new T.CylinderGeometry(11.8, 11.8, 11, 36, 1, true, -1, 2), plain('#f6ecd2', { both: true })), 0, 12, 0);
    const petals = Array.from({ length: 11 }, (_, i) => { const a = (i / 11) * 6.2832; return { matrix: stance(v(Math.cos(a) * 2.2, 12 + Math.sin(a) * 2.2, 11.9), v(Math.cos(a), Math.sin(a), 0), [0.8, 1.7, 0.5]), color: new T.Color('#e0a01e') }; });
    return group(bottle, label, swarm(new T.IcosahedronGeometry(1, 1), plain('#ffffff'), petals), lay(ball(1.7, plain('#6a4327')), 0, 12, 11.9), lay(mesh(new T.CylinderGeometry(3.6, 3.2, 6, 16), timber('#c79560')), 0, 42, 0), lay(plantOf('sunflower', 6), 17, 0, 0, [0, -0.62, 0], 0.72));
  },
  bread: loaf,
  pie,
  cheese,
  linen,
  blanket,
};

/** A bound bunch of small open flowers. */
function bunch(tones, petals, size) {
  const rng = seeded(9);
  const [stems, cups, hearts] = [[], [], []];
  for (let i = 0; i < 30; i++) {
    const [a, out] = [i * 2.39996, Math.sqrt((i + 0.5) / 30)];
    const [foot, waist] = [v(Math.cos(a) * out * 8, 0, Math.sin(a) * out * 6), v(Math.cos(a) * out * 3.4, 13, Math.sin(a) * out * 3)];
    const neck = v(Math.cos(a) * out * 17, 36 - out * out * 9 + rng.range(-2, 2), Math.sin(a) * out * 11);
    for (const [from, to] of [[foot, waist], [waist, neck]]) stems.push({ matrix: stance(from, to.clone().sub(from), [0.6, from.distanceTo(to), 0.6]), color: shadeOf(rng, ['#8fb060', '#7fa254'], 0.1) });
    const facing = v(Math.cos(a) * out * 0.7, 0.75, 0.7 + Math.sin(a) * out * 0.4).normalize();
    const turn = new T.Quaternion().setFromUnitVectors(v(0, 1, 0), facing);
    const tone = shadeOf(rng, tones, 0.05);
    for (let p = 0; p < petals; p++) { const b = (p / petals) * 6.2832 + i; const way = v(Math.cos(b), 0.3, Math.sin(b)).applyQuaternion(turn); cups.push({ matrix: stance(neck.clone().addScaledVector(way, size * 0.8), way, [size * 0.62, size, size * 0.3], 0), color: tone }); }
    hearts.push({ matrix: stance(neck.clone().addScaledVector(facing, 0.9), facing, 1), color: new T.Color('#fdf0b4') });
  }
  return group(swarm(new T.CylinderGeometry(0.8, 1, 1, 6).translate(0, 0.5, 0), leafy(), stems), swarm(new T.IcosahedronGeometry(1, 2), plain('#ffffff', { rough: 0.7 }), cups), swarm(new T.IcosahedronGeometry(1, 1), plain('#ffffff'), hearts), ribbon(5.6, 13, '#f0e2c0'));
}

const raw = Object.fromEntries(['rubble', 'gravel', 'clay', 'flint', 'limestone', 'ironOre', 'copperOre', 'agate', 'amethyst'].map((id) => [id, rocks[id]]));
export const items = { ...raw, ...goods };
