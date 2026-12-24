/** Things a player can buy to make the village pretty. */
import * as T from 'three';
import { LIFT, TILE, at, group, put, seeded } from './tile.mjs';
import { ball, beam, block, drum, mesh, pole, roundedBox, shadeOf, stance, swarm, tube, turned } from './shapes.mjs';
import { STRAW, TILES, coneRoof, roof } from './roofs.mjs';
import { clumps, crown, flowers, leafy, trunk, tuft } from './plants.mjs';
import { LINDEN } from './nature.mjs';
import { opening } from './walls.mjs';
import { stone } from './props.mjs';
import { egg, joined, limb, skin } from './blob.mjs';
import { bark, chalk, cloth, dressed, iron, paint, plain, rubble, sacking, surface, timber } from './surfaces.mjs';

const MID = [0.5, 0.5];
const v = (x, y, z) => new T.Vector3(x, y, z);
const flag = (tone) => surface('rock_boulder_dry', tone, { size: 60, depth: 0.8, hue: 0.1, bump: 0.9 });
const water = () => plain('#4f94a3', { rough: 0.08, metal: 0.15, bare: true });

/** A ring of stones around a middle. */
function ringOf(x, y, radius, count, size, z, seed) {
  const rng = seeded(seed);
  return Array.from({ length: count }, (_, i) => {
    const a = (i / count) * 6.2832;
    const part = stone(size * rng.range(0.9, 1.15), seed * 9 + i, flag(rng.pick(['#cfc4ab', '#bdb39c', '#dcd2ba'])), { squash: 0.75, step: size / 6 });
    part.position.copy(at(x + Math.cos(a) * radius, y + Math.sin(a) * radius, z));
    return part;
  });
}

/** Water that falls from a rim in thin arcs. */
const jets = (middle, count, from, reach, high, low) => Array.from({ length: count }, (_, i) => {
  const a = (i / count) * 6.2832 + 0.3;
  const spot = (r, h) => middle.clone().add(v(Math.cos(a) * r, h, Math.sin(a) * r));
  return tube([spot(from, high), spot(from + reach * 0.4, high + 3.5), spot(from + reach * 0.8, (high + low) / 2 + 1), spot(from + reach, low)], 0.55, plain('#e6f4f5', { rough: 0.15, bare: true }));
});

export const decor = {
  flowers: () => {
    const rng = seeded(3);
    const spots = [[0.28, 0.34, '#d9584c'], [0.52, 0.24, '#f3c552'], [0.74, 0.36, '#e88fae'], [0.22, 0.6, '#fbf5e6'], [0.5, 0.5, '#9a7cc0'], [0.74, 0.62, '#d9584c'], [0.42, 0.76, '#f3c552'], [0.64, 0.82, '#e88fae']];
    return group(ringOf(0.5, 0.5, 0.4, 17, 4.2, 1.4, 4), drum(0.5, 0.5, 0, 2.4, 0.38, 0.37, surface('farm_soil', '#7a5539', { size: 40, depth: 0.7, hue: 0.4 })), spots.map(([x, y, tone]) => flowers(x, y, rng, tone, { count: 7, radius: 5, tall: 10, size: 2.5, z: 2 })));
  },
  path: () => group([[0.25, 0.25, 0.21], [0.7, 0.22, 0.2], [0.22, 0.7, 0.2], [0.7, 0.7, 0.23], [0.47, 0.47, 0.12], [0.93, 0.47, 0.1], [0.47, 0.93, 0.1], [0.04, 0.48, 0.08], [0.48, 0.03, 0.08]].map(([x, y, r], i) => {
    const slab = stone(r * TILE, 50 + i, flag(['#d3c8ae', '#c0b59d', '#ddd3bb', '#b3a993'][i % 4]), { squash: 0.2, facets: 7, rough: 0.05, step: Math.max(0.8, r * TILE * 0.085) });
    slab.position.copy(at(x, y, 0.4));
    slab.rotation.y = i * 1.3;
    return slab;
  }), Array.from({ length: 9 }, (_, i) => tuft([0.46, 0.92, 0.04, 0.95, 0.47, 0.7, 0.24, 0.93, 0.48][i], [0.24, 0.7, 0.28, 0.93, 0.68, 0.46, 0.48, 0.25, 0.04][i], seeded(i + 60), { count: 9, radius: 3, tall: 4 }))),
  linden: () => {
    const rng = seeded(8);
    return group(trunk(at(...MID), 26, 3.4, bark(), rng), crown(at(...MID), clumps(rng, { height: 48, wide: 27, tall: 25, size: 10, count: 18 }), rng, { tones: LINDEN, size: 2.9, fruit: { share: 0.02, size: 1.3, tone: '#f4e79a' } }), tuft(...MID, rng, { count: 30, radius: 10, tall: 5 }));
  },
  apple: () => {
    const rng = seeded(9);
    return group(trunk(at(...MID), 22, 3.4, bark(), rng), crown(at(...MID), clumps(rng, { height: 41, wide: 26, tall: 20, size: 10, count: 15 }), rng, { tones: ['#7fa045', '#6f9240', '#8dad50', '#648639'], size: 2.9, fruit: { share: 0.007, size: 2.6, tone: '#cf3b2c' } }), tuft(...MID, rng, { count: 30, radius: 10, tall: 5 }));
  },
  wall: () => {
    const rng = seeded(61);
    const caps = Array.from({ length: 7 }, (_, i) => { const cap = mesh(roundedBox(9.3, 4 * rng.range(0.9, 1.2), 23, 1), flag(rng.pick(['#d3c8ae', '#c0b59d', '#ddd3bb']))); cap.position.copy(at((i + 0.5) / 7, 0.5, 17.6)); return cap; });
    return group(block(0, 0.35, 1, 0.65, 0, 17, rubble('#cdbf9f')), caps, tuft(0.16, 0.74, seeded(5), { count: 14, tall: 6 }), tuft(0.82, 0.72, seeded(6), { count: 14, tall: 6 }), tuft(0.52, 0.76, seeded(7), { count: 9, tall: 5 }));
  },
  bench: () => {
    const wood = timber('#b98455');
    const steel = iron('#4b5058');
    return group([0.2, 0.8].map((x) => [block(x - 0.035, 0.42, x + 0.035, 0.68, 0, 10, dressed(), 0.7), pole(at(x, 0.43, 9), at(x, 0.36, 26), 1.2, steel)]), [0.44, 0.52, 0.6, 0.68].map((y) => beam(at(0.08, y, 11), at(0.92, y, 11), 4.4, 1.8, wood, { side: v(0, 1, 0) })), [16, 21, 26].map((z, i) => beam(at(0.08, 0.41 - i * 0.02, z), at(0.92, 0.41 - i * 0.02, z), 1.6, 3.8, wood, { side: v(0, 1, 0) })), tuft(0.1, 0.72, seeded(2), { count: 10, tall: 5 }), tuft(0.9, 0.44, seeded(4), { count: 10, tall: 5 }));
  },
  hay: () => {
    const rng = seeded(5);
    const straws = [];
    const profile = (h) => (h < 14 ? 20 + h * 0.35 : 25 * Math.sqrt(Math.max(0, 1 - ((h - 14) / 36.6) ** 2)));
    for (let i = 0; i < 6400; i++) {
      const h = 50.5 * rng() ** 0.72;
      const a = rng() * 6.2832;
      const r = profile(h) + rng.range(-0.6, 1.2);
      const out = v(Math.cos(a), 0, Math.sin(a));
      const fall = h < 14 ? -1 : -Math.max(0.35, 1 - (h - 14) / 38);
      const way = out.clone().multiplyScalar(h < 14 ? 0.1 : 0.75).add(v(rng.range(-0.25, 0.25), fall, rng.range(-0.25, 0.25)));
      straws.push({ matrix: stance(at(...MID).add(out.multiplyScalar(r)).add(v(0, h + 3, 0)), way, [0.42, 8, 0.42], 0), color: shadeOf(rng, STRAW, 0.16) });
    }
    const core = turned([[19, 0], [23, 12], [21, 26], [13, 40], [2, 47]], plain('#8f6e34', { rough: 1 }), 30);
    core.position.copy(at(...MID));
    return group(core, swarm(new T.CylinderGeometry(1, 1, 1, 4).translate(0, 0.5, 0), leafy(), straws), pole(at(...MID, 36), at(...MID, 58), 1.2, timber('#8a6242')), tuft(0.2, 0.7, seeded(3), { count: 12, tall: 5 }), tuft(0.76, 0.72, seeded(8), { count: 12, tall: 5 }));
  },
  scarecrow: () => {
    const foot = at(...MID);
    const p = (x, h, d = 0) => foot.clone().add(v(x * Math.SQRT1_2 + d * Math.SQRT1_2, h, -x * Math.SQRT1_2 + d * Math.SQRT1_2));
    const wood = timber('#8a6242');
    const rng = seeded(4);
    const straw = [[-21, 40], [21, 38]].flatMap(([x, h]) => Array.from({ length: 26 }, () => ({ matrix: stance(p(x, h), v(Math.sign(x) * rng.range(0.4, 1), rng.range(-0.7, 0.4), rng.range(-0.6, 0.2) * Math.sign(x)), [0.4, rng.range(5, 8), 0.4]), color: shadeOf(rng, STRAW) })));
    const shirt = skin(joined([limb([0, 41, 0], [0, 24, 0], 6, 8), limb([-17, 40, 0], [17, 39, 0], 3.7, 3.7)], 6), [-24, 14, -10], [24, 50, 10], 0.8, cloth('#c4483c'));
    const head = skin(joined([egg(0, 53.5, 0, 6.4, 7, 6), limb([0, 46, 0], [0, 50, 0], 3, 4)], 3), [-9, 42, -9], [9, 63, 9], 0.6, sacking('#dcc08c'));
    const face = [[-2.4, 54.6], [2.4, 54.6]].map(([x, h]) => { const eye = ball(0.95, plain('#2d2320', { bare: true }), 1); eye.position.set(x, h, 5.6); return eye; });
    const mouth = tube([v(-2.6, 50.8, 5.2), v(0, 49.8, 5.8), v(2.6, 50.8, 5.2)], 0.4, plain('#5a3a28', { bare: true }));
    const hat = group(turned([[13, 0], [12.6, 0.9], [7, 1.3], [6.4, 3], [5, 9], [1, 11]], surface('hessian_230', '#d9ab55', { size: 14, depth: 0.8, hue: 0.2 }), 30, 3), mesh(new T.CylinderGeometry(6.4, 6.9, 2.4, 28).translate(0, 2.8, 0), cloth('#4b74a8')));
    hat.position.set(0, 58, 0);
    hat.rotation.set(-0.08, 0, 0.12);
    const patches = [[3, 30, '#4b74a8'], [-3.6, 25, '#e8bd55']].map(([x, h, tone]) => { const bit = mesh(roundedBox(5, 5, 1, 0.3), cloth(tone)); bit.position.set(x, h, 7.3); bit.rotation.z = 0.2; return bit; });
    const figure = put(group(shirt, head, face, mouth, hat, patches), ...MID, { turn: Math.PI / 4 });
    return group(pole(p(0, -1), p(0, 50), 1.7, wood), pole(p(-22, 40), p(22, 38.6), 1.4, wood), swarm(new T.CylinderGeometry(1, 1, 1, 4).translate(0, 0.5, 0), leafy(), straw), figure, tuft(...MID, seeded(4), { count: 22, radius: 6, tall: 6 }));
  },
  lantern: () => {
    const steel = iron('#3f4650');
    const panes = mesh(new T.CylinderGeometry(5.6, 4.2, 14, 4), plain('#ffe2a0', { rough: 0.3, glow: '#ffd27a', bare: true }));
    panes.position.copy(at(...MID, 53));
    const bars = [0, 1, 2, 3].map((i) => { const a = (i / 4) * 6.2832; const spot = (r, z) => at(...MID, z).add(v(Math.sin(a) * r, 0, Math.cos(a) * r)); return pole(spot(4.4, 46), spot(5.9, 60), 0.6, steel); });
    const cap = mesh(new T.ConeGeometry(8.6, 7, 4), steel);
    cap.position.copy(at(...MID, 63));
    const knob = ball(1.3, steel, 2);
    knob.position.copy(at(...MID, 67));
    return group(block(0.39, 0.39, 0.61, 0.61, 0, 5, dressed(), 1), drum(...MID, 5, 9, 0.07, 0.045, steel, 20), pole(at(...MID, 8), at(...MID, 46), 1.5, steel, 1.2), drum(...MID, 44, 46.4, 0.075, 0.075, steel, 16), panes, bars, cap, knob, tuft(0.34, 0.66, seeded(4), { count: 10, tall: 5 }), tuft(0.66, 0.68, seeded(7), { count: 10, tall: 5 }));
  },
  well: () => {
    const post = timber('#8a6242');
    return group(drum(...MID, 0, 18, 0.35, 0.335, rubble(), 48), ringOf(...MID, 0.31, 15, 4.3, 19, 7), drum(...MID, 18, 18.4, 0.27, 0.27, plain('#2c4a55', { rough: 0.05, bare: true }), 32),
      [[0.2, 0.5], [0.8, 0.5]].map(([x, y]) => beam(at(x, y, 6), at(x, y, 54), 3.2, 3.2, post)), pole(at(0.14, 0.5, 38), at(0.9, 0.5, 38), 1.5, timber('#b0855a')), Array.from({ length: 6 }, (_, i) => { const coil = mesh(new T.TorusGeometry(2, 0.6, 6, 16).rotateY(Math.PI / 2), sacking('#d6bf90')); coil.position.copy(at(0.44 + i * 0.02, 0.5, 38)); return coil; }), pole(at(0.5, 0.5, 38), at(0.5, 0.5, 28), 0.5, sacking('#d6bf90')),
      tube([at(0.9, 0.5, 38), at(0.93, 0.5, 38), at(0.93, 0.5, 32), at(0.97, 0.5, 32)], 0.8, iron('#4b5058')), put(group(turned([[2.6, 0], [3.5, 6.4], [3.1, 6.4], [2.4, 0.6], [0, 0.6]], timber('#b0855a'), 20, 0), mesh(new T.TorusGeometry(3.3, 0.35, 6, 20).rotateX(Math.PI / 2).translate(0, 5, 0), iron('#4b5058'))), ...MID, { z: 22 }),
      roof(0.12, 0.2, 0.88, 0.8, 50, 18, { kind: TILES.red, over: 0.05, seed: 5, gable: timber('#a5794f'), tile: { tile: 6, course: 6 } }), tuft(0.18, 0.78, seeded(4), { count: 12, tall: 5 }), tuft(0.84, 0.76, seeded(5), { count: 12, tall: 5 }));
  },
  dovecote: () => {
    const wall = surface('weathered_planks', '#efe2c6', { size: 34, depth: 0.5, hue: 0.2, bump: 1.4 });
    const holes = [[0.35, 42, 0], [1.2, 42, 0], [0.78, 52, 0]].map(([a, z]) => { const hole = group(opening('l', 0, 0, 0, 0.075, 6.4, paint('#c4483c'))); hole.position.copy(at(...MID, z)).add(v(Math.sin(a) * 0.205 * TILE, 0, Math.cos(a) * 0.205 * TILE)); hole.rotation.y = a; const perch = pole(v(0, -1.4, 0), v(0, -1.4, 5), 0.5, timber('#8a6242')); hole.add(perch); return hole; });
    const dove = (x, h, y, turn) => { const bird = group(skin(joined([egg(0, 3, 0, 3.6, 2.4, 2.2), limb([2.6, 4, 0], [3.8, 6, 0], 1.5, 1.4), limb([-3, 3, 0], [-7, 2.4, 0], 1.6, 0.9)], 1.6), [-9, 0, -4], [7, 9, 4], 0.45, paint('#f7f4ec', 0.7)), mesh(new T.ConeGeometry(0.55, 1.6, 8).rotateZ(-Math.PI / 2).translate(5.6, 6, 0), paint('#e0953c'))); bird.position.copy(at(x, y, h)); bird.rotation.y = turn; return bird; };
    return group(pole(at(...MID, -1), at(...MID, 32), 2.8, timber('#8a6242'), 2.4), [0, 1, 2, 3].map((i) => { const a = (i / 4) * 6.28 + 0.78; return pole(at(...MID, 22), at(0.5 + Math.cos(a) * 0.17, 0.5 + Math.sin(a) * 0.17, 32), 1, timber('#8a6242')); }), drum(...MID, 31, 33.4, 0.27, 0.27, timber('#a5794f'), 8), drum(...MID, 33, 62, 0.21, 0.21, wall, 24), coneRoof(...MID, 0.29, 61, 24, TILES.slate, 5), holes, dove(0.7, 33.6, 0.6, -0.4), dove(0.5, 85, 0.5, 0.6), tuft(...MID, seeded(3), { count: 26, radius: 6, tall: 6 }));
  },
  fountain: () => {
    const lime = dressed('#e3d9c1');
    const middle = at(1, 1);
    const basin = turned([[46, 0], [48, 3], [45, 5], [45, 13], [49, 15], [49, 18], [42, 18], [41, 8], [0, 8]], lime, 64, 0);
    basin.position.copy(middle);
    const bowl = turned([[5, 0], [6, 2], [5, 14], [5, 22], [8, 26], [20, 31], [22, 34], [20.5, 34.5], [17, 32], [0, 31]], lime, 48, 0);
    bowl.position.copy(at(1, 1, 7));
    const top = turned([[4, 0], [3, 8], [3.4, 12], [9, 16], [10, 18.4], [8.6, 18.4], [0, 16]], lime, 32, 0);
    top.position.copy(at(1, 1, 36));
    const rings = [[34, 10.2], [26, 8.4]].map(([r]) => { const ring = mesh(new T.TorusGeometry(r, 0.35, 5, 60).rotateX(Math.PI / 2), plain('#a9d3d6', { rough: 0.1, bare: true })); ring.position.copy(at(1, 1, 13.2)); return ring; });
    return group(drum(1, 1, -0.5, 1.4, 0.93, 0.92, flag('#cfc4ab'), 56), basin, drum(1, 1, 12, 13, 0.61, 0.61, water(), 56), rings, bowl, drum(1, 1, 34.4, 35, 0.29, 0.29, water(), 40), top, jets(middle, 10, 21 * 1, 9, 40, 16), jets(middle, 7, 9, 7, 62, 41), pole(at(1, 1, 50), at(1, 1, 64), 1.2, plain('#e6f4f5', { rough: 0.1, bare: true }), 0.5), ball(2, plain('#e6f4f5', { rough: 0.1, bare: true }), 2).translateX(middle.x).translateY(64 * LIFT).translateZ(middle.z),
      Array.from({ length: 14 }, (_, i) => { const a = i * 0.4488 + 0.2; return tuft(1 + Math.cos(a) * 0.94, 1 + Math.sin(a) * 0.94, seeded(80 + i), { count: 7, radius: 3, tall: 5 }); }));
  },
  statue: () => {
    const marble = chalk('#ddd4c0');
    const quarryman = skin(joined([limb([-2.6, 0, 0], [-1.9, 12, 0], 2.6, 2.6), limb([2.9, 0, 1], [1.9, 12, 0], 2.6, 2.6), limb([0, 12, 0], [0, 21, 0], 4.2, 5), egg(0, 29.5, 0.4, 3.6, 4.1, 3.7), limb([-4.6, 22, 0], [-8, 15.5, 2.4], 1.9, 1.6), limb([-8, 15.5, 2.4], [-5, 12.4, 5.2], 1.6, 1.6), limb([4.6, 22, 0], [9.4, 20, 2], 1.9, 1.6), limb([9.4, 20, 2], [9.6, 27, 4], 1.6, 1.7), limb([0, 32, 0.4], [0, 33.2, 0.4], 4.6, 3.2)], 2.4), [-13, -2, -8], [14, 39, 10], 0.55, marble);
    const bronze = plain('#a9713f', { rough: 0.35, metal: 0.6 });
    const pick = group(pole(v(9.6, 14, 4), v(9.6, 38, 4), 0.8, bronze), tube([v(2.6, 34.8, 4), v(9.6, 38, 4), v(16.6, 34.8, 4)], 1.1, bronze));
    return group(block(0.22, 0.22, 0.78, 0.78, 0, 7, dressed(), 1), block(0.29, 0.29, 0.71, 0.71, 7, 24, chalk('#e4dbc6'), 1), block(0.26, 0.26, 0.74, 0.74, 24, 27, dressed(), 0.8), block(0.36, 0.7, 0.64, 0.725, 12, 19, bronze, 0.5), put(group(quarryman, pick), ...MID, { z: 27, turn: 0.6, size: 1.02 }), tuft(0.2, 0.84, seeded(4), { count: 12, tall: 5 }), tuft(0.84, 0.82, seeded(9), { count: 12, tall: 5 }));
  },
};

