/** Workshops and public places: each shows its craft and has an outline of its own.
   onRound: Hangs a flat thing on a round wall at the angle `turn`; 0 looks to the lower left.
   millSails: The sails of the mill, upright and seen from the front, so that the game can turn them. */
import * as T from 'three';
import { TILE, at, group, put, seeded } from './tile.mjs';
import { ball, beam, block, drum, mesh, pole, roundedBox, sheetOf, stance, swarm } from './shapes.mjs';
import { coneRoof, roof, STRAW, TILES } from './roofs.mjs';
import { awning, board, chimney, door, frame, opening, windowIn } from './walls.mjs';
import { barrel, crate, fence, heap, log, milkCan, pile, pot, sack, yard } from './props.mjs';
import { flowers, leafy } from './plants.mjs';
import { herd, animalAt } from './animals.mjs';
import { boards, brick, chalk, cloth, dressed, glass, iron, paint, plain, plaster, rubble, surface, timber } from './surfaces.mjs';

const COBALT = '#4b74a8';
const OAK = '#7b5335';
const v = (x, y, z) => new T.Vector3(x, y, z);

function onRound(part, x, y, radius, z, turn, lean = 0) {
  const holder = group(part);
  holder.position.copy(at(x, y, z)).add(v(Math.sin(turn) * radius * TILE, 0, Math.cos(turn) * radius * TILE));
  holder.rotation.set(-lean, turn, 0, 'YXZ');
  return holder;
}

function flatWindow(wide = 9, tall = 12) {
  const white = paint('#f3ecdc', 0.65);
  const pane = mesh(new T.BoxGeometry(wide, tall, 4), glass());
  const bars = [[0, tall / 2, wide + 3, 2], [0, -tall / 2, wide + 5, 2.6], [-wide / 2, 0, 1.8, tall], [wide / 2, 0, 1.8, tall], [0, 0, 1.2, tall], [0, 0, wide, 1.2]].map(([px, py, w, h]) => {
    const bar = mesh(roundedBox(w, h, 6, 0.3), white);
    bar.position.set(px, py, 0.6);
    return bar;
  });
  return group(pane, bars);
}

const flame = (size = 1) => [['#e8641f', 1], ['#ffb02e', 0.66], ['#fff0a8', 0.34]].map(([tone, k], i) => {
  const part = mesh(new T.SphereGeometry(3.4 * k * size, 14, 12).scale(1, 1.6, 0.8), plain(tone, { rough: 1, glow: tone, bare: true }));
  part.position.set(0, 4.5 * k * size, i * 0.9 * size);
  part.material = part.material.clone();
  part.material.emissive = new T.Color(tone);
  part.material.emissiveIntensity = 0.9;
  return part;
});
const fire = (x, y, z, size) => put(group(flame(size), [-1, 0, 1].map((i) => pole(v(-5 * size, 1 + i * 0.4, i * 1.6), v(5 * size, 1.4, -i * 1.6), 1.2 * size, timber('#5d4030')))), x, y, { z, turn: 0.5 });

function anvil(x, y) {
  const steel = iron('#666d78');
  const parts = [drum(0, 0, 0, 11, 0.12, 0.11, surface('bark_brown_02', '#8a6a4a', { size: 30, depth: 0.7, hue: 0.2 }), 20), drum(0, 0, 11, 11.4, 0.1, 0.1, timber('#cfa574'), 20)];
  for (const [w, h, d, py] of [[11, 2.4, 7, 14], [6, 3, 4.4, 16.6], [15, 4, 6.4, 20]]) { const part = mesh(roundedBox(w, h, d, 0.5), steel); part.position.y = py; parts.push(part); }
  const horn = mesh(new T.ConeGeometry(2.2, 9, 14).rotateZ(Math.PI / 2), steel);
  horn.position.set(-11.5, 20.4, 0);
  const hammer = group(pole(v(-2, 23, 0), v(9, 25, 4), 0.7, timber('#a5794f')), mesh(roundedBox(6, 3.2, 3.2, 0.4).translate(-2, 23.6, 0), iron('#8a919c')));
  return put(group(parts, horn, hammer), x, y, { turn: 0.5 });
}

function hive(x, y, tone, seed) {
  const [a, r] = [seeded(seed), 0.17];
  const wood = boards(tone);
  return [
    ...[[-0.12, -0.12], [0.12, -0.12], [-0.12, 0.12], [0.12, 0.12]].map(([dx, dy]) => pole(at(x + dx, y + dy, 0), at(x + dx, y + dy, 6), 1.3, timber('#8a6242'))),
    block(x - r, y - r, x + r, y + r, 5, 19, wood, 0.6), block(x - r - 0.012, y - r - 0.012, x + r + 0.012, y + r + 0.012, 18, 20, paint('#f3ecdc'), 0.5), block(x - r, y - r, x + r, y + r, 20, 31, wood, 0.6),
    block(x - r - 0.04, y - r - 0.04, x + r + 0.04, y + r + 0.04, 31, 34.5, paint('#efe5cf'), 0.8),
    board('l', y + r, x - 0.09, x + 0.09, 6, 8, 5, timber('#a5794f')), opening('l', y + r, x, 8, 0.11, 2.6, wood, { round: false }),
    ...Array.from({ length: 5 }, () => { const bee = ball(0.95, plain('#e9b22e', { rough: 0.6 }), 1); bee.position.copy(at(x + a.range(-0.2, 0.2), y + r + a.range(0.04, 0.2), a.range(8, 26))); return bee; }),
  ];
}

function loom(x0, x1, y) {
  const wood = timber('#8a6242');
  const rugs = [['#cf5145', '#f6e8c8'], ['#f0dfb4', '#c98a3c'], ['#5b84b4', '#f6e8c8'], ['#dfab45', '#a5493a']];
  const wide = (x1 - x0 - 0.12) / rugs.length;
  return [
    pole(at(x0, y, 0), at(x0, y, 36), 2, wood), pole(at(x1, y, 0), at(x1, y, 36), 2, wood), pole(at(x0 - 0.05, y, 34), at(x1 + 0.05, y, 34), 1.3, wood),
    ...rugs.map(([tone, band], i) => {
      const [a, b, low] = [x0 + 0.08 + i * wide, x0 + 0.02 + (i + 1) * wide, 6 + (i % 2) * 4];
      return [board('l', y, a, b, low, 35.6, 1.2, cloth(tone), 0.6, 0.4), board('l', y, a, b, 32, 35.6, 1.2, cloth(tone), -1.8, 0.4), [low + 3, low + 6, 29].map((z) => board('l', y, a + 0.004, b - 0.004, z, z + 1.8, 0.4, cloth(band), 1.7, 0)), swarm(new T.CylinderGeometry(0.4, 0.5, 3.4, 4), cloth(band), Array.from({ length: 7 }, (_, k) => ({ matrix: stance(at(a + ((b - a) * (k + 0.5)) / 7, y + 0.016, low - 1.4)) })))];
    }),
  ];
}

const paper = (u, z, wall, tone, seal) => [board('l', wall, u - 0.13, u + 0.13, z, z + 21, 0.4, plain(tone, { rough: 0.9 }), 0, 0), [4, 7.5, 11].map((dz) => board('l', wall, u - 0.09, u + (dz === 4 ? 0.03 : 0.09), z + dz, z + dz + 1.1, 0.3, plain('#8c7a62'), 0.4, 0)), board('l', wall, u - 0.02, u + 0.02, z + 18.6, z + 20, 1, plain(seal), 0.4, 0.2), board('l', wall, u - 0.05, u + 0.05, z + 13.5, z + 17, 0.3, plain(seal), 0.4, 0)];

export const workshops = {
  cutter: () => {
    const [x0, y0, x1, y1] = [0.16, 0.2, 1.18, 1.08];
    const pale = dressed('#e6dcc3');
    return group(
      yard(6, { tone: '#d6cbb0', slug: 'gravel_floor', stones: 130 }), block(x0, y0, x1, y1, 0, 35, rubble('#c6bba4'), 0.6), roof(x0, y0, x1, y1, 34, 32, { kind: TILES.slate, gable: rubble('#c6bba4'), over: 0.08, seed: 4 }),
      door('l', y1, 0.72, { tone: '#80603f', tall: 23 }), windowIn('l', y1, 0.36, 12, { tall: 11, wide: 0.16 }), windowIn('r', x1, 0.64, 13, { tall: 12 }),
      block(1.3, 0.24, 1.8, 0.74, 0, 22, pale, 1.2), block(1.38, 0.3, 1.74, 0.66, 22, 40, dressed('#eee6d2'), 1.2), block(1.4, 0.86, 1.8, 1.16, 0, 16, dressed('#dccfae'), 1.2),
      block(0.26, 1.36, 0.8, 1.76, 0, 15, pale, 1.2),
      pole(at(0.52, 1.56, 15), at(0.66, 1.42, 34), 1.1, timber('#a5794f')), put(mesh(roundedBox(11, 4.6, 4.6, 0.6), iron('#7a818c')), 0.66, 1.42, { z: 34, turn: 0.4 }), pole(at(0.34, 1.6, 15.6), at(0.46, 1.68, 15.6), 0.8, iron('#8a919c')),
      [[1.12, 1.3], [1.72, 1.3], [1.12, 1.72], [1.72, 1.72]].map(([x, y]) => pole(at(x, y, 0), at(x, y, 12), 1.6, timber('#8a6242'))), block(1.06, 1.24, 1.78, 1.78, 11, 13.5, timber('#b0855a'), 0.6),
      put(mesh(new T.CylinderGeometry(15, 15, 2, 40).rotateX(Math.PI / 2), iron('#a9b0b9')), 1.42, 1.5, { z: 16 }), put(mesh(new T.CylinderGeometry(2.6, 2.6, 4, 16).rotateX(Math.PI / 2), iron('#5b6068')), 1.42, 1.5, { z: 18 }),
      heap(0.98, 1.62, { count: 6, wide: 0.12, radius: 4, material: chalk('#e2d8c0'), seed: 3 }),
    );
  },

  coop: () => {
    const [x0, y0, x1, y1] = [0.24, 0.24, 1.34, 1.14];
    const wood = boards('#cf8a5e');
    return group(
      yard(7, { tone: '#d2b684' }), [[0.3, 0.3], [1.28, 0.3], [0.3, 1.08], [1.28, 1.08]].map(([x, y]) => pole(at(x, y, 0), at(x, y, 14), 2.2, timber('#8a6242'))),
      block(x0, y0, x1, y1, 12, 42, wood), frame('l', y1, x0, x1, 12, 42, { material: timber('#f0e2c4'), width: 2.6 }), frame('r', x1, y0, y1, 12, 42, { material: timber('#f0e2c4'), width: 2.6 }),
      roof(x0, y0, x1, y1, 41, 31, { kind: TILES.teal, gable: wood, over: 0.09, seed: 4 }), opening('l', y1, 0.79, 14, 0.22, 15, paint('#f3e8cf')), windowIn('l', y1, 0.44, 22, { tall: 10, wide: 0.15 }), windowIn('l', y1, 1.14, 22, { tall: 10, wide: 0.15 }), windowIn('r', x1, 0.69, 22, { tall: 10 }),
      beam(at(0.79, 1.14, 13), at(0.79, 1.66, 0.6), 11, 1.4, timber('#b0855a'), { side: v(1, 0, 0) }), Array.from({ length: 6 }, (_, i) => beam(at(0.72, 1.2 + i * 0.075, 12.6 - i * 1.85), at(0.86, 1.2 + i * 0.075, 12.6 - i * 1.85), 1.2, 1.2, timber('#8a6242'))),
      fence([[0.08, 1.93], [1.93, 1.93], [1.93, 0.08]]), animalAt(herd.hen, 1.42, 1.42, -0.3, 0.85), animalAt(herd.henBrown, 1.16, 1.7, 2.6, 0.85), animalAt(herd.hen, 0.4, 1.6, 0.6, 0.85),
      block(1.5, 0.5, 1.74, 0.9, 0, 6, timber('#a5794f'), 0.6), Array.from({ length: 24 }, (_, i) => { const g = ball(0.7, plain('#e6b94e'), 1); g.position.copy(at(1.4 + ((i * 0.37) % 0.4), 1.2 + ((i * 0.61) % 0.4), 0.8)); return g; }),
    );
  },

  kiln: () => {
    const clay = brick('#bb6a4b');
    const rings = [[0.46, 0.45, 0, 30], [0.44, 0.34, 30, 58], [0.34, 0.2, 58, 88]].map(([a, b, z0, z1]) => drum(0.85, 0.85, z0, z1, a, b, clay, 48));
    const mouth = Math.PI * 0.2;
    return group(
      yard(8, { tone: '#c99c70' }), rings, drum(0.85, 0.85, 28, 31, 0.475, 0.475, dressed('#d2bf9c'), 48), drum(0.85, 0.85, 57, 59.5, 0.365, 0.355, iron('#5b6068'), 48), drum(0.85, 0.85, 86, 94, 0.215, 0.225, dressed('#d2bf9c'), 32), drum(0.85, 0.85, 94, 94.3, 0.17, 0.17, plain('#2a201d', { bare: true }), 24),
      onRound(opening('l', 0, 0, 0, 0.34, 19, brick('#d98f6b')), 0.85, 0.85, 0.44, 0, mouth), fire(0.85 + Math.sin(mouth) * 0.52, 0.85 + Math.cos(mouth) * 0.52, 0, 1.7),
      block(1.44, 0.24, 1.86, 0.62, 0, 16, brick('#c4694a'), 0.5), block(1.52, 0.78, 1.86, 1.02, 0, 11, brick('#b85c40'), 0.5),
      log(0.18, 1.6, 0.76, 1.6, 4), log(0.18, 1.74, 0.76, 1.74, 4), log(0.18, 1.88, 0.76, 1.88, 4), log(0.2, 1.67, 0.74, 1.67, 9.6), log(0.2, 1.81, 0.74, 1.81, 9.6),
      pot(1.5, 1.34, { size: 1.15 }), pot(1.76, 1.5, { tone: '#c98a5a' }), pot(1.46, 1.68, { size: 0.85, tone: '#5b7fae' }), pot(1.2, 1.8, { size: 0.75, tone: '#d9b27c', band: '#a5493a' }),
    );
  },

  mill: () => {
    const wall = (z) => 0.49 - ((z - 15) / 81) * 0.13;
    const lean = Math.atan((0.13 * TILE) / (81 * 1.1547));
    const out = v(Math.SQRT1_2, 0, Math.SQRT1_2);
    const shaft = at(1, 1, 100);
    return group(
      yard(9), drum(1, 1, 0, 16, 0.53, 0.51, rubble(), 48), drum(1, 1, 14, 17, 0.53, 0.52, dressed(), 48), drum(1, 1, 15, 96, 0.49, 0.36, plaster('#faf1dd'), 64), drum(1, 1, 92, 97, 0.385, 0.4, timber(OAK), 48),
      coneRoof(1, 1, 0.47, 96, 42, TILES.red, 8), onRound(door('l', 0, 0, { tone: COBALT, tall: 25, wide: 0.24 }), 1, 1, 0.5, 0, 0.45),
      onRound(flatWindow(), 1, 1, wall(44), 44, 0.05, lean), onRound(flatWindow(), 1, 1, wall(50), 50, 1.3, lean), onRound(flatWindow(8, 10), 1, 1, wall(74), 74, 0.72, lean),
      pole(shaft.clone(), shaft.clone().addScaledVector(out, 0.5 * TILE), 3.2, timber('#6d4a33'), 2.6),
      sack(0.36, 1.66), sack(0.56, 1.76, { tone: '#d8c294', tall: 13, turn: 1 }), sack(0.46, 1.88, { tone: '#c0a26e', tall: 12, turn: 2 }), sack(1.72, 1.36, { tall: 13, turn: 3 }),
    );
  },

  bakery: () => {
    const [x0, y0, x1, y1] = [0.2, 0.28, 1.72, 1.36];
    const oak = timber(OAK);
    const loaves = pile(seeded(5), { radius: 2.7, wide: 4, layers: 1, squash: 0.65, tones: ['#c98744', '#d99a52', '#b87436'] });
    return group(
      yard(10), block(x0, y0, x1, y1, 0, 45, plaster('#f7e6c4')), block(x0 - 0.02, y0 - 0.02, x1 + 0.02, y1 + 0.02, 0, 7, rubble(), 0.6), frame('l', y1, x0, x1, 7, 45, { material: oak, posts: [0.68] }), frame('r', x1, y0, y1, 7, 45, { material: oak, posts: [0.82] }),
      roof(x0, y0, x1, y1, 44, 41, { kind: TILES.copper, gable: boards('#a9784e'), over: 0.08, seed: 4 }), chimney(1.38, 0.5, 62, 38, brick('#b5654a'), 0.26),
      door('l', y1, 0.44, { tone: '#6f8f4a', tall: 25 }), board('l', y1, 0.8, 1.6, 12, 30, 0.6, glass(), 0, 0), [0.8, 1.06, 1.33, 1.58].map((u) => board('l', y1, u - 0.012, u + 0.012, 11, 31, 2, paint('#f3ecdc'))), board('l', y1, 0.76, 1.64, 9.5, 12, 8, timber('#a5794f')), board('l', y1, 0.76, 1.64, 30, 32, 2.4, paint('#f3ecdc')),
      [0.92, 1.19, 1.46].map((u) => put(mesh(new T.SphereGeometry(4.4, 16, 12).scale(1.35, 0.8, 0.9), surface('clay_plaster', '#c98744', { size: 20, depth: 0.8, hue: 0 })), u, y1 + 0.07, { z: 14.5 })),
      awning(0.74, 1.66, y1 + 0.02, 36, 0.27, 9, ['#c4483c', '#fbf3df']), windowIn('r', x1, 0.55, 15, { tall: 12, wide: 0.17 }), windowIn('r', x1, 1.1, 15, { tall: 12, wide: 0.17 }), windowIn('r', x1, 0.82, 54, { wide: 0.13, tall: 10 }),
      sack(1.88, 0.92), sack(1.9, 1.12, { tone: '#d8c294', tall: 13, turn: 1 }), crate(1.42, 1.8, 0.24, 9, { filling: put(loaves, 0, 0, { z: 6 }) }),
      pole(at(0.16, 1.72), at(0.16, 1.72, 48), 1.8, oak), pole(at(0.16, 1.72, 45), at(0.5, 1.72, 45), 1.2, oak), board('l', 1.7, 0.24, 0.48, 26, 42, 2, paint('#fbf3df', 0.8)), put(mesh(new T.SphereGeometry(4.6, 16, 12).scale(1.4, 0.85, 0.5), surface('clay_plaster', '#c98744', { size: 20, depth: 0.8, hue: 0 })), 0.36, 1.74, { z: 34 }),
    );
  },

  goats: () => {
    const [x0, y0, x1, y1] = [0.16, 0.2, 1.28, 1.04];
    const wood = boards('#93714e');
    return group(
      yard(11, { tone: '#bfa878', grass: 260 }), block(x0, y0, x1, y1, 0, 35, wood), frame('l', y1, x0, x1, 0, 35, { material: timber('#6d4a33'), posts: [0.44, 1.0] }), frame('r', x1, y0, y1, 0, 35, { material: timber('#6d4a33'), braces: [[[y0 + 0.05, 3], [y1 - 0.05, 32]]] }),
      opening('l', y1, 0.72, 0, 0.44, 25, timber('#e3cfa6'), { round: false }), roof(x0, y0, x1, y1, 34, 32, { kind: 'thatch', gable: wood, over: 0.1, seed: 9 }),
      hayRack(1.56, 0.62), animalAt(herd.goat, 0.6, 1.5, 0.35, 0.9), animalAt(() => herd.goat(), 1.42, 1.34, 2.9, 0.78), fence([[0.08, 1.93], [1.93, 1.93], [1.93, 0.08]], { tall: 18 }),
    );
  },

  weaver: () => {
    const [x0, y0, x1, y1] = [0.24, 0.26, 1.66, 1.26];
    const plum = '#85566a';
    return group(
      yard(12), block(x0, y0, x1, y1, 0, 42, plaster('#efd9dc')), block(x0 - 0.02, y0 - 0.02, x1 + 0.02, y1 + 0.02, 0, 7, rubble(), 0.6), frame('r', x1, y0, y1, 7, 42, { material: timber('#8a6242') }),
      roof(x0, y0, x1, y1, 41, 42, { kind: TILES.plum, gable: boards('#b68c5e'), over: 0.08, seed: 4 }), chimney(0.5, 0.5, 60, 30),
      door('l', y1, 0.48, { tone: plum, tall: 25 }), windowIn('l', y1, 0.96, 15, { tall: 14, wide: 0.22, shutters: plum }), windowIn('l', y1, 1.42, 15, { tall: 14, wide: 0.16 }), windowIn('r', x1, 0.76, 15, { tall: 14, shutters: plum }), windowIn('r', x1, 0.76, 52, { wide: 0.13, tall: 10 }),
      loom(0.22, 1.8, 1.76), crate(1.86, 1.3, 0.22, 10, { filling: pile(seeded(8), { radius: 3, wide: 4, layers: 2, tones: ['#cf5145', '#5b84b4', '#dfab45', '#f6e8c8'], z: 6, material: surface('curly_teddy_natural', '#ffffff', { size: 14, depth: 1, hue: 0 }) }) }),
    );
  },

  smithy: () => {
    const [x0, y0, x1, y1] = [0.16, 0.2, 1.68, 1.14];
    const wall = rubble('#a9a49c');
    return group(
      yard(13, { tone: '#a3937d', slug: 'gravel_floor', stones: 120 }), block(x0, y0, x1, y1, 0, 40, wall, 0.6), roof(x0, y0, x1, y1, 39, 38, { kind: ['#5f6470', '#555a66', '#6b707b', '#4c515c'], gable: wall, over: 0.09, seed: 4 }), chimney(0.52, 0.55, 58, 40, rubble('#96918a'), 0.3),
      opening('l', y1, 0.76, 0, 0.5, 29, dressed('#c8c0b0')), fire(0.68, y1 + 0.03, 1, 1.5), windowIn('l', y1, 1.38, 14, { tall: 13, wide: 0.19 }), windowIn('r', x1, 0.67, 14, { tall: 13, wide: 0.19 }),
      anvil(0.86, 1.62), barrel(1.5, 1.42, { open: true }), block(1.16, 1.68, 1.56, 1.86, 0, 9, timber('#8a6242'), 0.6), [0, 1, 2].map((i) => pole(at(1.2, 1.72 + i * 0.05, 10.4), at(1.52, 1.72 + i * 0.05, 10.4), 1.1, iron('#a9b0b9'))),
      heap(0.28, 1.5, { count: 9, wide: 0.13, radius: 3.4, material: surface('dark_rock', '#474a50', { size: 40, depth: 0.7, hue: 0 }), seed: 6 }), put(mesh(new T.TorusGeometry(9, 1.2, 8, 30), iron('#7a818c')), 1.76, 1.22, { z: 9, turn: Math.PI / 2 }),
    );
  },

  dairy: () => {
    const [x0, y0, x1, y1] = [0.24, 0.26, 1.7, 1.32];
    const blue = '#4f8aa6';
    const cheese = (x, y, z, r = 0.12) => [drum(x, y, z, z + 7, r, r, surface('clay_plaster', '#efc256', { size: 20, depth: 0.6, hue: 0 }), 32), drum(x, y, z + 1.4, z + 5.4, r + 0.004, r + 0.004, paint('#d9903a'), 32)];
    return group(
      yard(14), block(x0, y0, x1, y1, 0, 40, plaster('#fbf4e4')), board('l', y1, x0 - 0.01, x1 + 0.02, 0, 12, 1.2, plaster('#86b2c6')), board('r', x1, y0, y1 + 0.02, 0, 12, 1.2, plaster('#86b2c6')),
      roof(x0, y0, x1, y1, 39, 40, { kind: TILES.sky, gable: plaster('#f3e9d2'), over: 0.08, seed: 4 }), chimney(0.52, 0.55, 58, 28),
      door('l', y1, 0.96, { tone: blue, tall: 25, wide: 0.26 }), windowIn('l', y1, 0.52, 16, { tall: 13, shutters: blue }), windowIn('l', y1, 1.42, 16, { tall: 13, shutters: blue }), windowIn('r', x1, 0.79, 16, { tall: 13, shutters: blue }), windowIn('r', x1, 0.79, 50, { wide: 0.13, tall: 10 }),
      milkCan(0.34, 1.56), milkCan(0.52, 1.66), milkCan(0.3, 1.78, { size: 0.9 }), block(1.24, 1.58, 1.78, 1.84, 0, 9, timber('#a5794f'), 0.7), cheese(1.38, 1.71, 9), cheese(1.64, 1.71, 9), cheese(1.38, 1.71, 16), barrel(1.9, 0.7),
    );
  },

  fold: () => {
    const [x0, y0, x1, y1] = [0.16, 0.18, 1.32, 0.94];
    return group(
      yard(15, { tone: '#b3a673', grass: 300 }), block(x0, y0, x1, y1, 0, 27, rubble(), 0.6), roof(x0, y0, x1, y1, 26, 34, { kind: 'thatch', gable: boards('#a07a50'), over: 0.1, seed: 9 }), opening('l', y1, 0.74, 0, 0.5, 20, timber('#e3cfa6'), { round: false }),
      animalAt(herd.sheep, 0.44, 1.36, 0.4, 0.95), animalAt(herd.sheep, 1.08, 1.62, 2.7, 0.95), animalAt(herd.sheep, 1.54, 1.04, -0.6, 0.85), fence([[0.08, 1.93], [1.93, 1.93], [1.93, 0.08]], { tall: 17 }),
    );
  },

  apiary: () => {
    const rng = seeded(16);
    return group(
      yard(16, { tone: '#a9a267', grass: 420 }), [[0.4, 0.42, '#e6b850'], [1.05, 0.36, '#86b2c6'], [1.62, 0.56, '#d98a5a'], [0.42, 1.12, '#b3c26a'], [1.14, 1.08, '#e6b850']].map(([x, y, tone], i) => hive(x, y, tone, i + 1)),
      [[0.18, 1.55, '#9a7cc0'], [0.46, 1.68, '#e88fae'], [0.8, 1.56, '#f3c552'], [1.16, 1.7, '#9a7cc0'], [1.52, 1.5, '#d9584c'], [1.8, 1.24, '#fbf5e6'], [1.74, 1.74, '#9a7cc0'], [0.74, 0.78, '#e88fae'], [1.46, 0.96, '#f3c552'], [1.84, 0.88, '#e88fae']].map(([x, y, tone]) => flowers(x, y, rng, tone, { count: 7, radius: 6, tall: 10 })),
    );
  },

  board: () => {
    const wood = boards('#c08a56');
    return group(
      yard(17), pole(at(0.36, 1), at(0.36, 1, 66), 3, timber('#7a5236'), 2.6), pole(at(1.64, 1), at(1.64, 1, 66), 3, timber('#7a5236'), 2.6),
      block(0.36, 0.98, 1.64, 1.02, 14, 54, wood, 0.6), board('l', 1.02, 0.34, 1.66, 52, 55, 2.6, timber('#7a5236')), board('l', 1.02, 0.34, 1.66, 13, 16, 2.6, timber('#7a5236')),
      paper(0.62, 24, 1.02, '#fbf4e0', '#c4483c'), paper(1, 22, 1.02, '#f6e6ba', '#4b74a8'), paper(1.38, 25, 1.02, '#fbf4e0', '#6f8f4a'),
      roof(0.32, 0.86, 1.68, 1.14, 63, 13, { kind: TILES.red, gable: boards('#a9784e'), over: 0.1, seed: 4, tile: { tile: 6.4, course: 6 } }),
      crate(0.6, 1.5, 0.28, 11, { filling: pile(seeded(3), { radius: 2.7, wide: 5.4, tones: ['#cf4a3a', '#d9604a'], z: 7 }) }), crate(1.0, 1.58, 0.26, 11, { turn: 0.2, filling: pile(seeded(4), { radius: 2.7, wide: 4.8, tones: ['#a9c25c', '#97b04c'], z: 7 }) }), barrel(1.5, 1.46), sack(1.74, 1.6, { tall: 13 }),
    );
  },

  site: () => {
    const post = timber('#c39a66');
    const rail = timber('#d2ab78');
    return group(
      yard(18), block(0.28, 0.28, 1.72, 1.72, 0, 13, rubble(), 0.8), block(0.36, 0.36, 1.64, 1.64, 12, 13.6, surface('dirt_floor', '#bfa274', { size: 60, depth: 0.7, hue: 0.4 })),
      [[0.32, 0.32], [1.68, 0.32], [0.32, 1.68], [1.68, 1.68], [1, 1.68], [1.68, 1], [1, 0.32], [0.32, 1]].map(([x, y]) => beam(at(x, y, 10), at(x, y, 64), 3.6, 3.6, post)),
      [36, 63].map((z) => [beam(at(0.26, 1.68, z), at(1.74, 1.68, z), 3.2, 3, rail), beam(at(1.68, 0.26, z), at(1.68, 1.74, z), 3.2, 3, rail), beam(at(0.26, 0.32, z), at(1.74, 0.32, z), 3.2, 3, rail), beam(at(0.32, 0.26, z), at(0.32, 1.74, z), 3.2, 3, rail)]),
      beam(at(0.34, 1.7, 14), at(0.96, 1.7, 35), 2.4, 2, rail), beam(at(1.7, 0.96, 14), at(1.7, 0.36, 35), 2.4, 2, rail), Array.from({ length: 5 }, (_, i) => beam(at(0.3, 1.4 + i * 0.06, 38), at(1.7, 1.4 + i * 0.06, 38), 3.6, 1.2, timber(['#d9b784', '#cfa975'][i % 2]))),
      [[0.2, 1.84, 3], [0.2, 1.9, 3], [0.2, 1.87, 6]].map(([x, y, z]) => beam(at(x, y, z), at(1.1, y, z), 2.4, 2.4, rail)),
      put(brickStack(), 0.8, 0.86, { z: 13.6 }), ladder(at(1.34, 1.86, 0), at(1.34, 1.66, 46)), sack(1.84, 1.8, { tone: '#d9d2c2' }), sack(1.9, 1.62, { tone: '#cfc6b2', tall: 13, turn: 2 }),
    );
  },
};

function hayRack(x, y) {
  const wood = timber('#8a6242');
  const rng = seeded(4);
  const straw = Array.from({ length: 420 }, () => ({ matrix: stance(at(x + rng.range(-0.13, 0.13), y + rng.range(-0.32, 0.32), rng.range(4, 14)), v(rng.range(-1, 1), rng.range(0, 0.9), rng.range(-1, 1)), [0.4, 8, 0.4]), color: new T.Color(rng.pick(STRAW)) }));
  return [block(x - 0.15, y - 0.34, x + 0.15, y + 0.34, 3, 10, wood, 0.5), [[-0.14, -0.33], [0.14, -0.33], [-0.14, 0.33], [0.14, 0.33]].map(([a, b]) => pole(at(x + a, y + b), at(x + a, y + b, 13), 1.5, wood)), swarm(new T.CylinderGeometry(1, 1, 1, 4), leafy(), straw)];
}

function brickStack() {
  const list = [];
  const rng = seeded(6);
  for (let z = 0; z < 4; z++) for (let a = 0; a < 4; a++) for (let b = 0; b < 2; b++) list.push({ matrix: new T.Matrix4().compose(z % 2 ? v(a * 5.4 - 8, z * 4.4 + 2.2, b * 10.8 - 5.4) : v(b * 10.8 - 5.4, z * 4.4 + 2.2, a * 5.4 - 8), new T.Quaternion().setFromAxisAngle(v(0, 1, 0), z % 2 ? Math.PI / 2 : 0), v(1, 1, 1)), color: new T.Color(rng.pick(['#b85c40', '#c4694a', '#a9523a', '#cc7655'])) });
  return swarm(roundedBox(10.2, 4, 5, 0.4), surface('clay_plaster', '#ffffff', { size: 20, depth: 0.8, hue: 0 }), list);
}

export function ladder(foot, top, wide = 9, material = timber('#c39a66')) {
  const side = v(wide / 2, 0, 0);
  const steps = Math.round(foot.distanceTo(top) / 6.5);
  return [pole(foot.clone().sub(side), top.clone().sub(side), 0.9, material), pole(foot.clone().add(side), top.clone().add(side), 0.9, material), Array.from({ length: steps }, (_, i) => { const p = foot.clone().lerp(top, (i + 0.7) / steps); return pole(p.clone().sub(side), p.clone().add(side), 0.65, material); })];
}

export function millSails() {
  const wood = timber('#8a6040');
  const sails = Array.from({ length: 4 }, (_, i) => {
    const sail = group(
      beam(v(0, 0, 0), v(0, 57, 0), 3, 2.6, wood), [1.5, 8.5, 15.5].map((x) => beam(v(x, 15, 1), v(x, 56, 1), 1.3, 1.2, wood)), [15, 25, 35.5, 46, 56].map((y) => beam(v(0, y, 1), v(16, y, 1), 1.3, 1.2, wood)),
      sheetOf([v(1.5, 15.5, 0.2), v(15.5, 15.5, 0.2), v(15.5, 55.5, 0.2), v(1.5, 55.5, 0.2)], cloth('#f6ecd6')),
    );
    sail.rotation.z = (i * Math.PI) / 2 + 0.35;
    return sail;
  });
  const cap = ball(2.6, iron(), 2);
  cap.position.z = 4;
  return group(sails, mesh(new T.CylinderGeometry(5, 5.6, 6, 20).rotateX(Math.PI / 2), wood), cap);
}

