/** The covered wagon of the caravan, resting by the road with its goods out. */
import * as T from 'three';
import { at, group, seeded } from './tile.mjs';
import { beam, block, mesh, pole, roundedBox, shadeOf, stance, swarm, tube } from './shapes.mjs';
import { tuft } from './plants.mjs';
import { crate, sack, stone } from './props.mjs';
import { boards, chalk, iron, surface, timber } from './surfaces.mjs';

const WOOD = '#8a5a3a';

/** A spoked wheel with an iron tyre; its axle runs along y. */
function wheel(x, y, radius) {
  const wood = timber('#9c6a42');
  const parts = [mesh(new T.TorusGeometry(radius, 1.9, 8, 40), wood), mesh(new T.CylinderGeometry(radius + 2.3, radius + 2.3, 3, 40, 1, true).rotateX(Math.PI / 2), surface('oak_veneer_01', '#5b5f66', { size: 50, depth: 0.4, hue: 0, rough: 0.5, metal: 0.5, both: true })), mesh(new T.CylinderGeometry(3.6, 3.6, 7, 16).rotateX(Math.PI / 2), wood), mesh(new T.CylinderGeometry(1.7, 1.7, 9, 12).rotateX(Math.PI / 2), iron())];
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * 6.2832 + 0.2;
    parts.push(pole(new T.Vector3(), new T.Vector3(Math.cos(a) * radius, Math.sin(a) * radius, 0), 1.15, wood, 0.9, 8));
  }
  const all = group(parts);
  all.position.copy(at(x, y)).add(new T.Vector3(0, radius + 1.5, 0));
  return all;
}

/** Cloth over hoops: it sags between them and is striped in cream and blue. */
function cover(x0, x1, y0, y1, low, rise) {
  const [along, over, hoops] = [84, 40, 4];
  const [spots, tones, faces] = [[], [], []];
  const [cream, blue] = [new T.Color('#f3e8d0'), new T.Color('#41669f')];
  for (let i = 0; i <= along; i++) for (let j = 0; j <= over; j++) {
    const u = i / along;
    const a = (j / over) * Math.PI;
    const sag = 1 - 0.045 * Math.sin(u * hoops * Math.PI) ** 2;
    const flare = 1 + 0.05 * Math.max(0, Math.abs(u - 0.5) - 0.44) / 0.06;
    const spot = at(x0 + (x1 - x0) * u, (y0 + y1) / 2 + (Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** 0.75 * (y1 - y0) * sag * flare) / 2, low + Math.sin(a) ** 0.8 * rise * sag * flare);
    spots.push(...spot.toArray());
    tones.push(...(Math.floor(u * 9 + 0.02) % 2 ? blue : cream).toArray());
    if (i < along && j < over) {
      const k = i * (over + 1) + j;
      faces.push(k, k + over + 1, k + 1, k + 1, k + over + 1, k + over + 2);
    }
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position', new T.Float32BufferAttribute(spots, 3));
  geometry.setAttribute('color', new T.Float32BufferAttribute(tones, 3));
  geometry.setIndex(faces);
  geometry.computeVertexNormals();
  const bow = (x) => tube(Array.from({ length: 13 }, (_, j) => { const a = (j / 12) * Math.PI; return at(x, (y0 + y1) / 2 + (Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** 0.75 * (y1 - y0)) / 2, low + Math.sin(a) ** 0.8 * rise); }), 1.2, timber('#a97b4e'));
  return [mesh(geometry, surface('rough_linen', '#ffffff', { size: 26, depth: 0.9, hue: 0, bump: 0.7, both: true, colors: true })), bow(x1 - 0.01), bow(x0 + 0.01)];
}

export function wagon() {
  const rng = seeded(12);
  const wood = timber(WOOD);
  const bricks = Array.from({ length: 12 }, (_, i) => ({ matrix: stance(new T.Vector3(((i % 3) - 1) * 6.6, 12 + Math.floor(i / 6) * 4, (Math.floor((i % 6) / 3) - 0.5) * 9), new T.Vector3(rng.range(-0.05, 0.05), 1, 0), [1, 1, 1], rng.range(-0.12, 0.12)), color: shadeOf(rng, ['#c0603f', '#b4553a', '#cb7150'], 0.08) }));
  const block1 = stone(12, 6, chalk('#e2d6b8'), { squash: 0.8 });
  block1.position.copy(at(0.18, 1.25, 7));
  return group(
    block(-0.05, 0.24, 1.42, 0.82, 15, 19, wood, 0.6),
    block(-0.05, 0.8, 1.42, 0.85, 17, 33, boards('#a86f45'), 0.5), block(-0.05, 0.21, 1.42, 0.26, 17, 33, boards('#a86f45'), 0.5),
    block(1.38, 0.24, 1.43, 0.82, 17, 33, boards('#a86f45'), 0.5), block(-0.07, 0.24, -0.02, 0.82, 17, 33, boards('#a86f45'), 0.5),
    [0.02, 0.5, 0.95, 1.38].map((x) => block(x - 0.025, 0.85, x + 0.025, 0.88, 14, 35, wood, 0.4)),
    cover(-0.05, 1.14, 0.2, 0.86, 31, 48),
    block(1.17, 0.3, 1.34, 0.76, 35, 38, timber('#b07c50'), 0.6),
    pole(at(0.2, 0.06, 15), at(0.2, 1, 15), 1.8, wood), pole(at(1.14, 0.06, 13), at(1.14, 1, 13), 1.8, wood),
    wheel(0.2, 0.96, 18), wheel(1.14, 0.96, 15), wheel(0.2, 0.1, 18), wheel(1.14, 0.1, 15),
    beam(at(1.36, 0.53, 14), at(2.16, 0.5, 2), 2.8, 2.8, wood),
    beam(at(2.1, 0.38, 3), at(2.12, 0.64, 3), 2, 2, wood),
    crate(1.68, 1.08, 0.36, 12, { filling: group(swarm(roundedBox(5.6, 3.6, 8, 0.4), surface('red_brick', '#ffffff', { size: 90, depth: 0.5, hue: 0, bump: 0.4 }), bricks)) }),
    sack(0.62, 1.22, { tone: '#d9c08c', tall: 17, turn: 0.4 }), sack(0.92, 1.3, { tone: '#cbb07c', tall: 15, turn: 1.8 }),
    block1,
    tuft(0.3, 0.98, seeded(3), { count: 14, tall: 5 }), tuft(1.95, 0.8, seeded(4), { count: 12, tall: 5 }), tuft(1.3, 1.3, seeded(5), { count: 14, tall: 5 }),
  );
}
