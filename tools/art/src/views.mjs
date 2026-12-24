/** Whole scenes: the valley behind the title and in the README, and the sign of the app. */
import * as T from 'three';
import { TILE, at, group, put, seeded } from './tile.mjs';
import { mesh, shadeOf, stance, swarm } from './shapes.mjs';
import { bladeShape, flowers, leafy } from './plants.mjs';
import { noise3 } from './blob.mjs';
import { decor } from './decor.mjs';
import { houses } from './houses.mjs';
import { millSails, workshops } from './workshops.mjs';
import { crops, field } from './crops.mjs';
import { herd } from './animals.mjs';
import { nature } from './nature.mjs';
import { quarry } from './quarry.mjs';
import { wagon } from './wagon.mjs';
import { fence, heap, patchOf } from './props.mjs';
import { chalk, surface } from './surfaces.mjs';

const GRASS = ['#8fae4e', '#83a446', '#9bb857', '#779840', '#a7c062'];

/** Things of the farm: drawing, tile x and y, size. */
const FARM = [
  [houses.house3, 9.2, 8.6], [workshops.mill, 13.2, 6], [houses.barn2, 13.4, 10], [workshops.coop, 9.4, 12], [workshops.bakery, 6, 13.6], [workshops.apiary, 16.6, 8.4],
  [decor.well, 12, 9.6], [decor.linden, 11.6, 7.4], [decor.apple, 15.8, 7.2], [decor.apple, 8, 11.6], [decor.scarecrow, 13.4, 15.9], [decor.hay, 16, 11], [decor.hay, 16.4, 12.1], [decor.lantern, 11.4, 11.6], [decor.bench, 12, 11.6],
  ...[['wheat', 11, 13], ['sunflower', 13, 13], ['lavender', 9, 15], ['cabbage', 11, 15], ['wheat', 15, 13], ['pumpkin', 15, 15.1], ['flax', 13, 17], ['wheat', 7, 16]].flatMap(([crop, x, y]) => [[field.soil, x, y], [crops[`${crop}_ripe`], x, y]]),
  [herd.hen, 9.6, 14.4], [herd.henBrown, 10.4, 14.3], [herd.sheep, 17.4, 10.6], [herd.sheep, 18, 11.5], [herd.goat, 8.4, 13.2],
];

function wildTrees(rng) {
  const makes = ['oak', 'pine', 'birch', 'oak2', 'pine2', 'birch2', 'bush'].map((name) => nature[name]());
  const places = [];
  for (let i = 0; i < 400 && places.length < 54; i++) {
    const [x, y] = [rng.range(-5, 25), rng.range(-5, 25)];
    if ((x > -1 && y > -1 && x < 8.6 && y < 8.6) || (x > 5 && y > 5 && x < 18.6 && y < 19.4) || x + y > 32 || places.some(([a, b]) => Math.hypot(a - x, b - y) < 1.15)) continue;
    places.push([x, y]);
  }
  return places.map(([x, y]) => put(makes[Math.floor(rng() * makes.length)].clone(), x, y, { turn: rng() * 6, size: rng.range(0.85, 1.25) }));
}

/** Round far hills with specks of wood on them. */
function hills(rng) {
  const parts = [];
  const woods = [];
  for (const [x, y, wide, high, tone] of [[-40, 4, 26, 240, '#8fae5a'], [-30, -30, 30, 300, '#86a75a'], [6, -42, 28, 240, '#93b160'], [-62, -22, 34, 460, '#86a65f'], [-22, -66, 38, 500, '#8aa964'], [30, -60, 30, 330, '#93b166'], [-68, 26, 30, 300, '#90af66']]) {
    const hill = mesh(new T.SphereGeometry(1, 48, 24, 0, 6.2832, 0, 1.6), surface('forrest_ground_01', tone, { size: 900, depth: 0.4, hue: 0 }));
    hill.scale.set(wide * TILE, high, wide * TILE);
    hill.position.copy(at(x, y, -40));
    parts.push(hill);
    for (let i = 0; i < 2600; i++) {
      const [a, r] = [rng() * 6.2832, Math.sqrt(rng()) * 0.95];
      const [u, w] = [Math.cos(a) * r, Math.sin(a) * r];
      if (noise3(u * 4 + x, w * 4, y, 5) < 0.1 + rng() * 0.2) continue;
      const size = rng.range(12, 24);
      woods.push({ matrix: stance(new T.Vector3(u * wide * TILE, Math.sqrt(1 - r * r) * high + size * 0.4, w * wide * TILE).add(at(x, y, -40)), undefined, [size, size * rng.range(1, 1.5), size], rng() * 6), color: shadeOf(rng, ['#6d8f45', '#5f8240', '#7c9c4c', '#8aa851'], 0.1) });
    }
  }
  return [parts, swarm(new T.IcosahedronGeometry(1, 1), leafy(), woods)];
}

const roadAt = (t) => [19.2 + Math.sin(t * 5) * 0.4, t];
function ground(rng) {
  const base = mesh(new T.PlaneGeometry(260 * TILE, 260 * TILE).rotateX(-Math.PI / 2), surface('forrest_ground_01', '#8aa84c', { size: 300, depth: 0.4, hue: 0.2 }));
  base.position.copy(at(0, 0, -0.6));
  base.castShadow = false;
  const list = [];
  for (let i = 0; i < 430000; i++) {
    const [x, y] = [rng.range(-4, 30), rng.range(-4, 30)];
    if (x + y > 47 || (x < 7.6 && y < 7.6) || Math.abs(x - roadAt(y)[0]) < 0.62 + noise3(x * 2, y * 2, 1, 2) * 0.16) continue;
    const a = rng() * 6.2832;
    const lean = rng.range(0.15, 0.75);
    list.push({ matrix: stance(at(x, y, -0.4), new T.Vector3(Math.cos(a) * lean, 1, Math.sin(a) * lean), rng.range(4, 8.5), rng() * 6.28), color: shadeOf(rng, GRASS, 0.1).multiplyScalar(1 + noise3(x * 0.6, y * 0.6, 2, 3) * 0.16) });
  }
  const road = Array.from({ length: 16 }, (_, i) => patchOf(i, ...roadAt(-3 + i * 2), 2.7));
  return [base, road, swarm(bladeShape(0.3, 0.5), leafy(), list)];
}

/** The valley with the quarry on its hill and the farm below it. */
export function valley() {
  const rng = seeded(21);
  const sails = millSails();
  sails.rotation.z = 0.35;
  const meadowFlowers = Array.from({ length: 46 }, () => { const [x, y] = [rng.range(8, 21), rng.range(8, 21)]; return x + y > 24 && Math.abs(x - 19.2) > 1 && !(x < 18 && y < 19) ? flowers(x, y, rng, rng.pick(['#fbf6ea', '#f0c04a', '#e98fb0', '#9a7cc0', '#d9483b']), { count: 6, radius: 9 }) : null; }).flat();
  return group(
    hills(rng), ground(rng), quarry(3), wildTrees(rng), meadowFlowers.filter(Boolean),
    FARM.map(([make, x, y, size = 1]) => put(make(), x, y, { size })),
    sailsOn(sails, 13.2, 6), put(wagon(), 18.6, 15.4, { turn: 1.57 }),
    fence([[8.8, 19.4], [12.8, 19.4], [16.6, 19.4]]), fence([[18, 7.6], [18, 12.6]]),
  );
}

/** The sails stand before the tower, facing the viewer of the map. */
function sailsOn(sails, x, y) {
  const holder = new T.Group();
  holder.add(sails);
  holder.rotation.set(-0.12, Math.PI / 4, 0, 'YXZ');
  holder.position.copy(at(x + 1.56, y + 1.56, 106));
  return holder;
}

/** The sign of the app: a house by the rock it was built from, and its field. */
export function emblem() {
  return group(put(houses.house2(), 0, 0), put(nature.pine(), -0.75, 0.55, { size: 0.95 }), put(nature.oak(), 0.7, -0.75, { size: 0.9 }), heap(0.5, 2.15, { count: 26, wide: 0.55, radius: 11, material: chalk('#e6dabd'), seed: 5 }), put(crops.sunflower_ripe(), 1.75, 1.35, { size: 0.55 }));
}

/** Cameras of the valley: where they look, from how far, how high. */
const looks = {
  wide: { target: [8.2, 11, 95], far: 1560, rise: 0.235, wide: 36, size: [1920, 1080] },
  tall: { target: [13.6, 13.6, 0], far: 1700, rise: 0.3, wide: 54, size: [1080, 1920] },
  card: { target: [9.4, 10.4, 90], far: 1500, rise: 0.235, wide: 32, size: [1200, 630] },
};
export function lookOf(name) {
  const { target, far, rise, wide, size } = looks[name];
  const camera = new T.PerspectiveCamera(wide, size[0] / size[1], 60, 9000);
  const middle = at(...target);
  camera.position.set(Math.SQRT1_2 * Math.cos(rise), Math.sin(rise), Math.SQRT1_2 * Math.cos(rise)).multiplyScalar(far).add(middle);
  camera.lookAt(middle);
  return { camera, size };
}
