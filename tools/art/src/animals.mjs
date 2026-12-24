/** Hens, goats and sheep, made like toys of clay and wool. They look to the lower right; the game mirrors them. */
import * as T from 'three';
import { group, put, seeded } from './tile.mjs';
import { ball, mesh, pole, stance, swarm } from './shapes.mjs';
import { egg, joined, limb, orb, rough3, skin } from './blob.mjs';
import { leafShape, leafy } from './plants.mjs';
import { plain, wool } from './surfaces.mjs';

const v = (x, y, z) => new T.Vector3(x, y, z);
const tinted = () => plain('#ffffff', { rough: 0.75, colors: true });
const tone = (hex) => new T.Color(hex);

/** Two eyes with a spark of light. */
function eyes([x, y, z], size, way = 1) {
  return [-1, 1].map((side) => {
    const eye = ball(size, plain('#241c1a', { rough: 0.15, bare: true }), 2);
    eye.position.set(x, y, z * side);
    const spark = ball(size * 0.35, plain('#ffffff', { rough: 0.2, bare: true }), 1);
    spark.position.set(x + size * 0.45 * way, y + size * 0.55, z * side + size * 0.6 * side);
    return [eye, spark];
  });
}

export function hen(color = '#f6ecd9', dark = '#e2d3b8') {
  const [light, shade] = [tone(color), tone(dark)];
  const body = joined([egg(-0.5, 10, 0, 7.6, 6, 5.6), egg(-6, 13.4, 0, 3.4, 4.6, 2.4), limb([3.6, 12, 0], [5.6, 18.4, 0], 3.7, 3.1), orb(5.8, 19.4, 0, 3.3)], 4);
  const rng = seeded(3);
  const feathers = [];
  for (const side of [-1, 1]) for (let i = 0; i < 46; i++) {
    const t = i / 46;
    const [x, y] = [2.6 - t * 9 + rng.range(-0.8, 0.8), 11.6 - Math.sin(t * 3) * 1.4 + rng.range(-2, 2)];
    feathers.push({ matrix: new T.Matrix4().makeBasis(v(0, side, 0.2).normalize().multiplyScalar(2.6), v(-1, -0.16, 0).normalize().multiplyScalar(4.4), v(0, 0.25, side).normalize().multiplyScalar(2)).setPosition(x, y, side * (5.4 - Math.abs(x + 1.4) * 0.16)), color: shade.clone().multiplyScalar(rng.range(0.88, 1.08)) });
  }
  const tail = Array.from({ length: 13 }, (_, i) => {
    const a = (i / 12 - 0.5) * 1.5;
    return { matrix: stance(v(-5.6, 13, a * 2), v(-0.75 - Math.cos(a) * 0.3, 1, a * 0.7), [3, 8.5 - Math.abs(a) * 2, 2], Math.PI / 2), color: shade.clone().multiplyScalar(rng.range(0.85, 1.05)) };
  });
  const comb = skin(joined([orb(7.4, 22.6, 0, 1.4), orb(5.6, 23.6, 0, 1.6), orb(3.7, 22.8, 0, 1.4), orb(9.3, 16.4, 0, 1.1), orb(9, 15.4, 0, 1.2)], 1.6), [1, 13, -2.4], [11.5, 26, 2.4], 0.35, plain('#cf3a2f', { rough: 0.5 }));
  const bill = mesh(new T.ConeGeometry(1.3, 3.4, 10).rotateZ(-Math.PI / 2 - 0.15), plain('#e8a13a', { rough: 0.5 }));
  bill.position.set(10, 18.9, 0);
  const legs = [-2, 2].map((z) => [pole(v(0, 5, z), v(0.4, 0, z), 0.65, plain('#dd9434')), [-0.7, 0, 0.7].map((a) => pole(v(0.4, 0.4, z), v(0.4 + Math.cos(a) * 2.8, 0.2, z + Math.sin(a) * 2.8), 0.5, plain('#dd9434'), 0.3))]);
  return group(skin(body, [-12, 2, -8], [11, 25, 8], 0.55, tinted(), (x, y) => light.clone().lerp(shade, Math.min(1, Math.max(0, (9 - y) / 9)))), swarm(leafShape(0.9, 0.1), leafy(), [...feathers, ...tail]), comb, bill, legs, eyes([7.6, 20.4, 3.1], 0.85));
}

const legsOf = (spots, tall, thick, coat, hoof) => spots.map(([x, z]) => [pole(v(x, 0, z), v(x, tall, z), thick * 0.8, coat, thick), pole(v(x, -0.1, z), v(x, 2.2, z), thick * 0.98, hoof, thick * 0.9)]);

export function goat(color = '#f3eada', dark = '#cdb796') {
  const [light, shade] = [tone(color), tone(dark)];
  const body = joined([egg(-1, 17, 0, 12, 7.4, 6.6), limb([8, 20, 0], [13, 29, 0], 4.6, 3.6), egg(15.4, 30.6, 0, 5.2, 3.7, 3.4), limb([17.5, 29.4, 0], [20, 28, 0], 2.5, 2.1), limb([-12, 20, 0], [-15.6, 24.4, 0], 1.6, 1)], 4);
  const horn = plain('#8a7a66', { rough: 0.5 });
  const horns = [-1, 1].map((s) => mesh(new T.TubeGeometry(new T.CatmullRomCurve3([v(13.4, 33, 1.5 * s), v(12.4, 37, 2 * s), v(9.4, 39.4, 2.7 * s), v(6.6, 38.6, 3.2 * s)]), 14, 0.85, 7), horn));
  const ears = [-1, 1].map((s) => { const ear = ball(1, plain(dark, { rough: 0.8 }), 2); ear.scale.set(1.2, 1.1, 3.4); ear.position.set(12.6, 31.6, 4.8 * s); ear.rotation.x = 0.35 * s; return ear; });
  const beard = mesh(new T.ConeGeometry(1.5, 5.4, 10).rotateX(Math.PI), plain(dark, { rough: 1 }));
  beard.position.set(17.8, 24.6, 0);
  const nose = ball(1.1, plain('#5b463c', { rough: 0.6 }), 2);
  nose.position.set(21.8, 28.6, 0);
  return group(skin(body, [-19, 7, -9], [24, 37, 9], 0.8, tinted(), (x, y) => light.clone().lerp(shade, Math.min(1, Math.max(0, x < -9 ? 0.8 : (14 - y) / 8)))), legsOf([[-8.5, -3.6], [-8.5, 3.6], [6, -3.6], [6, 3.6]], 13, 1.9, plain(dark, { rough: 0.85 }), plain('#4d3d35')), horns, ears, beard, nose, eyes([16.8, 32, 3], 0.85));
}

export function sheep() {
  const rng = seeded(11);
  const fleece = joined([egg(-1, 15.5, 0, 12, 8.6, 8), orb(8, 21, 0, 5)], 5);
  const curls = [];
  for (let i = 0; i < 260; i++) {
    const z = rng.range(-1, 1);
    const a = i * 2.39996;
    const r = Math.sqrt(1 - z * z);
    const way = v(Math.cos(a) * r, z, Math.sin(a) * r);
    if (way.y < -0.75) continue;
    curls.push({ matrix: stance(v(-1 + way.x * 12, 15.5 + way.y * 8.6, way.z * 8), way, rng.range(1.7, 2.6), rng() * 6), color: tone('#ffffff').multiplyScalar(rng.range(0.93, 1.03)) });
  }
  for (let i = 0; i < 34; i++) {
    const a = i * 2.39996;
    const t = i / 34;
    curls.push({ matrix: stance(v(10 + Math.cos(a) * 3.4 * t, 26 + rng.range(-0.8, 0.4) - t * 1.6, Math.sin(a) * 3.4 * t), v(0, 1, 0), rng.range(1.5, 2.1)), color: tone('#ffffff') });
  }
  const face = joined([egg(13.6, 21.4, 0, 4.8, 4.4, 3.6), limb([15, 20, 0], [18, 18, 0], 2.9, 2.3)], 2.5);
  const coat = plain('#4b3f3d', { rough: 0.7 });
  const ears = [-1, 1].map((s) => { const ear = ball(1, coat, 2); ear.scale.set(1.2, 1, 3); ear.position.set(11.6, 22.4, 5.2 * s); ear.rotation.x = 0.5 * s; return ear; });
  const tail = ball(3, wool(), 2);
  tail.position.set(-13.4, 17, 0);
  const lumpy = (x, y, z) => fleece(x, y, z) + rough3(x * 0.3, y * 0.3, z * 0.3, 2, 2);
  return group(skin(lumpy, [-15, 4, -11], [15, 29, 11], 0.9, wool('#efe5d2')), swarm(new T.IcosahedronGeometry(1, 2), wool('#f5ecdc'), curls), skin(face, [8, 14, -6], [22, 28, 6], 0.5, coat), ears, tail, legsOf([[-7.5, -3.8], [-7.5, 3.8], [5.5, -3.8], [5.5, 3.8]], 10, 1.9, coat, plain('#2f2726')), eyes([16.4, 22.6, 2.9], 0.9));
}

export const herd = { hen: () => hen(), henBrown: () => hen('#c97f48', '#94512c'), goat: () => goat(), sheep: () => sheep() };
/** An animal on a tile spot, turned by an angle: 0 looks to the lower right. */
export const animalAt = (make, x, y, turn = 0, size = 1) => put(make(), x, y, { turn, size });
