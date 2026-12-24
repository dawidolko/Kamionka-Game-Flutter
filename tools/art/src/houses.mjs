/** The three sizes of the player's house and the two of the barn. */
import { group, seeded } from './tile.mjs';
import { block } from './shapes.mjs';
import { roof, TILES } from './roofs.mjs';
import { chimney, door, frame, gate, opening, windowIn } from './walls.mjs';
import { barrel, crate, pile, sack, yard } from './props.mjs';
import { flowers } from './plants.mjs';
import { boards, dressed, paint, plaster, rubble, timber } from './surfaces.mjs';

const COBALT = '#4b74a8';
const OAK = '#7b5335';
const bed = (spots, y, seed) => {
  const rng = seeded(seed);
  return spots.map(([x, tone]) => flowers(x, y, rng, tone, { count: 5, radius: 4.5, tall: 8 }));
};

export const houses = {
  house1: () => {
    const [x0, y0, x1, y1] = [0.28, 0.38, 1.72, 1.56];
    const wall = plaster('#f7eeda');
    return group(
      yard(1), block(x0 - 0.03, y0 - 0.03, x1 + 0.03, y1 + 0.03, 0, 7, rubble(), 0.8), block(x0, y0, x1, y1, 6, 41, wall),
      roof(x0, y0, x1, y1, 40, 43, { kind: 'thatch', gable: boards('#a9784e'), over: 0.07, seed: 6 }),
      door('l', y1, 1, { tone: COBALT, tall: 22 }), windowIn('l', y1, 0.56, 11, { shutters: COBALT, tall: 12 }), windowIn('l', y1, 1.44, 11, { shutters: COBALT, tall: 12 }),
      windowIn('r', x1, 0.97, 13, { shutters: COBALT, tall: 12 }), windowIn('r', x1, 0.97, 50, { wide: 0.13, tall: 9 }),
      frame('r', x1, y0, y1, 7, 41, { material: timber(OAK), width: 3 }), chimney(0.6, 0.8, 64, 30),
      bed([[0.42, '#d9584c'], [0.66, '#f3c552'], [1.3, '#e88fae'], [1.56, '#fbf5e6']], y1 + 0.13, 3), barrel(1.9, 0.6),
    );
  },

  house2: () => {
    const [x0, y0, x1, y1] = [0.24, 0.34, 1.72, 1.58];
    const [X0, Y0, X1, Y1] = [x0 - 0.05, y0 - 0.05, x1 + 0.05, y1 + 0.05];
    const oak = timber(OAK);
    return group(
      yard(2), block(x0, y0, x1, y1, 0, 27, rubble(), 0.6), block(X0, Y0, X1, Y1, 26, 61, plaster('#f7eeda')),
      frame('l', Y1, X0, X1, 26, 61, { material: oak, posts: [0.66, 1.3], braces: [[[X0 + 0.04, 30], [0.42, 58]], [[X1 - 0.04, 30], [1.54, 58]], [[0.7, 30], [0.98, 58]], [[1.26, 30], [0.98, 58]]] }),
      frame('r', X1, Y0, Y1, 26, 61, { material: oak, posts: [0.72, 1.2], braces: [[[Y0 + 0.04, 30], [0.68, 58]], [[Y1 - 0.04, 30], [1.24, 58]]] }),
      roof(X0, Y0, X1, Y1, 60, 48, { kind: TILES.red, gable: boards('#a9784e'), over: 0.07, seed: 4 }),
      frame('r', X1, Y0, Y1, 61, 61.1, { material: oak }), windowIn('r', X1, 0.96, 70, { wide: 0.15, tall: 11 }),
      door('l', y1, 0.98, { tone: COBALT }), windowIn('l', y1, 0.53, 8, { tall: 12 }), windowIn('l', y1, 1.43, 8, { tall: 12 }),
      windowIn('l', Y1, 0.45, 34, { shutters: COBALT, tall: 13 }), windowIn('l', Y1, 1.5, 34, { shutters: COBALT, tall: 13 }), windowIn('l', Y1, 0.98, 34, { tall: 13, wide: 0.17 }),
      windowIn('r', x1, 0.68, 8, { tall: 12 }), windowIn('r', x1, 1.22, 8, { tall: 12 }), windowIn('r', X1, 0.96, 34, { tall: 13, shutters: COBALT }),
      chimney(0.52, 0.72, 84, 34, rubble('#c4b08c'), 0.22),
      bed([[0.38, '#d9584c'], [0.62, '#f3c552'], [1.26, '#e88fae'], [1.5, '#fbf5e6'], [1.68, '#d9584c']], y1 + 0.13, 5), barrel(1.9, 0.5), crate(1.9, 0.82, 0.2, 10, { turn: 0.3 }),
    );
  },

  house3: () => {
    const [x0, y0, x1, y1] = [0.14, 0.2, 1.78, 1.38];
    const oak = timber(OAK);
    const lime = dressed('#e0d3b4');
    return group(
      yard(3), block(x0, y0, x1, y1, 0, 32, rubble(), 0.6), block(x0 - 0.03, y0 - 0.03, x1 + 0.03, y1 + 0.03, 30, 34, lime, 0.8), block(x0, y0, x1, y1, 33, 68, plaster('#f7eeda')),
      frame('l', y1, x0, x1, 34, 68, { material: oak, posts: [0.42, 1.42], braces: [[[x0 + 0.04, 37], [0.38, 65]], [[x1 - 0.04, 37], [1.48, 65]]] }),
      frame('r', x1, y0, y1, 34, 68, { material: oak, posts: [0.56, 1.02], braces: [[[y0 + 0.04, 37], [0.52, 65]], [[y1 - 0.04, 37], [1.06, 65]]] }),
      roof(x0, y0, x1, y1, 67, 48, { kind: TILES.blue, gable: plaster('#f0e4c8'), over: 0.07, seed: 4 }), windowIn('r', x1, 0.79, 78, { wide: 0.15, tall: 12 }),
      block(0.68, 1.3, 1.24, 1.8, 0, 62, lime, 0.8), block(0.65, 1.27, 1.27, 1.83, 30, 33, lime, 0.8),
      roof(0.68, 1.12, 1.24, 1.8, 61, 32, { kind: TILES.blue, gable: plaster('#f0e4c8'), over: 0.06, seed: 8, turned: true, tile: { tile: 6, course: 6.6 } }),
      door('l', 1.8, 0.96, { tone: '#a5493a', tall: 24, wide: 0.24 }), windowIn('l', 1.8, 0.96, 40, { tall: 13, wide: 0.18, shutters: COBALT }), opening('l', 1.8, 0.96, 67, 0.12, 9, paint('#f3ecdc')),
      windowIn('r', 1.24, 1.6, 40, { tall: 12, wide: 0.15 }),
      windowIn('l', y1, 0.4, 10, { tall: 14 }), windowIn('l', y1, 1.5, 10, { tall: 14 }), windowIn('l', y1, 0.5, 42, { tall: 13, wide: 0.17, shutters: COBALT }), windowIn('l', y1, 1.44, 42, { tall: 13, wide: 0.17, shutters: COBALT }),
      windowIn('r', x1, 0.5, 10, { tall: 14 }), windowIn('r', x1, 1.05, 10, { tall: 14 }), windowIn('r', x1, 0.79, 42, { tall: 13, shutters: COBALT, wide: 0.17 }),
      chimney(0.46, 0.52, 92, 36, rubble('#c4b08c'), 0.22), chimney(1.5, 0.52, 92, 30, rubble('#c4b08c'), 0.18),
      bed([[0.24, '#d9584c'], [0.42, '#fbf5e6'], [0.58, '#f3c552'], [1.36, '#e88fae'], [1.54, '#f3c552'], [1.7, '#d9584c']], y1 + 0.14, 5),
    );
  },

  barn1: () => {
    const [x0, y0, x1, y1] = [0.28, 0.32, 1.7, 1.6];
    return group(
      yard(4), block(x0 - 0.03, y0 - 0.03, x1 + 0.03, y1 + 0.03, 0, 10, rubble(), 0.8), block(x0, y0, x1, y1, 9, 46, boards('#ab6547')),
      frame('l', y1, x0, x1, 10, 46, { material: timber('#8a4f38') }), frame('r', x1, y0, y1, 10, 46, { material: timber('#8a4f38'), posts: [0.96], braces: [[[y0 + 0.05, 12], [0.92, 44]], [[y1 - 0.05, 12], [1, 44]]] }),
      roof(x0, y0, x1, y1, 45, 46, { kind: 'thatch', gable: boards('#b97350'), over: 0.1, seed: 9, turned: true }),
      gate('l', y1 + 0.03, 0.99, 0.56, 33, '#8c4f38'), opening('l', y1, 0.99, 54, 0.2, 14, paint('#e9dcc0', 0.75)),
      sack(0.42, 1.78), sack(0.6, 1.84, { tone: '#d8c294', tall: 13, turn: 1 }), crate(1.52, 1.8, 0.24, 11, { filling: pile(seeded(3), { radius: 2.6, wide: 4.6, tones: ['#e0b04c', '#d39f3c'], z: 8 }) }),
    );
  },

  barn2: () => {
    const [x0, y0, x1, y1] = [0.16, 0.22, 1.8, 1.7];
    const red = boards('#ab5a42');
    const post = timber('#8a4a36');
    const light = paint('#e9dcc0', 0.75);
    return group(
      yard(5), block(x0 - 0.02, y0 - 0.02, x1 + 0.02, y1 + 0.02, 0, 26, rubble(), 0.8), block(x0, y0, x1, y1, 25, 62, red),
      frame('l', y1, x0, x1, 26, 62, { material: post }), frame('r', x1, y0, y1, 26, 62, { material: post, posts: [0.68, 1.24], braces: [[[0.72, 28], [1.2, 60]], [[1.2, 28], [0.72, 60]]] }),
      roof(x0, y0, x1, y1, 61, 50, { kind: TILES.moss, gable: boards('#b66a4c'), over: 0.08, seed: 9, turned: true }),
      gate('l', y1 + 0.02, 0.98, 0.62, 36, '#8c4a36'), opening('l', y1, 0.98, 72, 0.22, 16, light),
      windowIn('l', y1, 0.4, 37, { tall: 13, wide: 0.16, frameTone: '#e9dcc0' }), windowIn('l', y1, 1.56, 37, { tall: 13, wide: 0.16, frameTone: '#e9dcc0' }),
      windowIn('r', x1, 0.46, 37, { tall: 13, wide: 0.15, frameTone: '#e9dcc0' }), windowIn('r', x1, 1.46, 37, { tall: 13, wide: 0.15, frameTone: '#e9dcc0' }), windowIn('r', x1, 0.96, 6, { tall: 12, wide: 0.2, frameTone: '#e9dcc0' }),
      sack(0.32, 1.86), sack(0.5, 1.9, { tone: '#d8c294', tall: 13, turn: 1 }), crate(1.52, 1.87, 0.2, 11, { filling: pile(seeded(3), { radius: 2.4, wide: 3.8, tones: ['#c9563f', '#b84a36'], z: 8 }) }), barrel(1.92, 1.3),
    );
  },
};
