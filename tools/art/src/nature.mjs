/** Trees, bushes, stones and grass that grow wild around the farm. */
import * as T from 'three';
import { at, group, seeded } from './tile.mjs';
import { mesh } from './shapes.mjs';
import { clumps, crown, fir, flowers, trunk, tuft } from './plants.mjs';
import { fence, stone } from './props.mjs';
import { bark, surface, timber } from './surfaces.mjs';

const MID = [0.5, 0.5];
const foot = () => at(...MID);

function leafTree(seed, { tall, radius, tones, shape, wood = bark(), size = 3.1, density = 1, fruit, limbs = 4 }) {
  const rng = seeded(seed);
  return group(trunk(foot(), tall, radius, wood, rng, limbs), crown(foot(), clumps(rng, shape), rng, { tones, size, density, fruit }), tuft(0.5, 0.5, rng, { count: 34, radius: radius * 3.2, tall: 5 }));
}

export const OAK = ['#7d9a42', '#6e8c3a', '#8ba84c', '#648033', '#99b458'];
export const BIRCH = ['#a3b94e', '#93ab45', '#b5c661', '#849d3d', '#c2d070'];
export const LINDEN = ['#93b04a', '#84a243', '#a3bd58', '#759339', '#b2c867'];

const birchBark = () => surface('plastered_wall_02', '#eeeae0', { size: 40, depth: 1.2, hue: 0.2 });

function birch(seed, wide, tall) {
  const rng = seeded(seed);
  const marks = Array.from({ length: 11 }, (_, i) => {
    const a = rng.range(-0.4, 2);
    const mark = mesh(new T.BoxGeometry(rng.range(1.6, 3.4), 0.7, 0.8), bark('#3d3430'));
    const r = 2.5 - i * 0.07;
    mark.position.copy(foot()).add(new T.Vector3(Math.sin(a) * r, 5 + i * 3.4, Math.cos(a) * r));
    mark.rotation.y = a;
    return mark;
  });
  return group(leafTree(seed, { tall: 46, radius: 2.6, tones: BIRCH, wood: birchBark(), size: 2.7, density: 0.85, limbs: 5, shape: { height: 68, wide, tall, size: 8, count: 22 } }), marks);
}

export const nature = {
  oak: () => leafTree(4, { tall: 30, radius: 4.4, tones: OAK, shape: { height: 56, wide: 35, tall: 28, size: 12, count: 20 } }),
  oak2: () => leafTree(14, { tall: 34, radius: 4, tones: ['#8aa84a', '#7a9a41', '#99b858', '#6e8c39', '#a8c566'], shape: { height: 62, wide: 30, tall: 34, size: 11, count: 22 } }),
  birch: () => birch(5, 21, 33),
  birch2: () => birch(15, 25, 28),
  pine: () => group(fir(foot(), 88, 27, seeded(6)), tuft(...MID, seeded(8), { count: 24, radius: 9, tall: 5 })),
  pine2: () => group(fir(foot(), 72, 29, seeded(16), ['#64864a', '#577a3f', '#719556', '#4d6e38', '#7f9f5e']), tuft(...MID, seeded(18), { count: 24, radius: 9, tall: 5 })),
  bush: () => group(crown(foot(), [[-9, 8, 2, 9], [8, 8, 5, 9], [0, 12, -3, 10], [-1, 6, 10, 8]], seeded(6), { tones: ['#86a84a', '#779941', '#97b659', '#6a8c3a'], size: 2.9 }), tuft(...MID, seeded(9), { count: 30, radius: 13, tall: 5 })),
  berryBush: () => group(crown(foot(), [[-9, 8, 2, 9], [8, 8, 5, 9], [0, 12, -3, 10], [-1, 6, 10, 8]], seeded(7), { tones: ['#6f9240', '#648639', '#7fa045', '#587a33'], size: 2.9, fruit: { share: 0.045, size: 1.7, tone: '#c8402f' } }), tuft(...MID, seeded(9), { count: 30, radius: 13, tall: 5 })),
  stump: () => {
    const top = mesh(new T.CylinderGeometry(7.4, 7.6, 1, 28), surface('oak_veneer_01', '#d9b07a', { size: 30, depth: 1.8, hue: 0.5 }));
    top.position.copy(foot()).add(new T.Vector3(0, 13, 0));
    const rings = [2, 3.8, 5.6].map((r) => { const ring = mesh(new T.TorusGeometry(r, 0.25, 4, 30).rotateX(Math.PI / 2), timber('#a77b4c')); ring.position.copy(foot()).add(new T.Vector3(0, 13.5, 0)); return ring; });
    return group(trunk(foot(), 13, 9.5, bark(), seeded(2), 0), top, rings, tuft(0.36, 0.62, seeded(3)), tuft(0.66, 0.62, seeded(4)), tuft(0.64, 0.34, seeded(5)));
  },
  pebbles: () => group([[-12, 0, 6], [2, 6, 5], [11, -4, 6.5], [-1, -7, 3.6], [8, 9, 3]].map(([x, y, r], i) => {
    const part = stone(r, 20 + i, surface('rock_boulder_dry', ['#c2baa8', '#aaa396', '#cdc3ac'][i % 3], { size: 40, depth: 0.9, hue: 0.4, bump: 1 }), { squash: 0.6 });
    part.position.copy(foot()).add(new T.Vector3(x + y, r * 0.25, y - x));
    return part;
  }), tuft(0.5, 0.52, seeded(6), { count: 12, tall: 5 })),
  fenceX: () => group(fence([[0, 0], [2, 0]])),
  fenceY: () => group(fence([[0, 0], [0, 2]])),
  boulder: () => {
    const rock = surface('rock_boulder_dry', '#b9b2a4', { size: 60, depth: 1, hue: 0.4, bump: 1.2 });
    const [big, small] = [stone(17, 3, rock, { squash: 0.74, step: 1.2 }), stone(8, 5, rock)];
    big.position.copy(foot()).add(new T.Vector3(0, 7, 0));
    small.position.copy(foot()).add(new T.Vector3(13, 3, 9));
    return group(big, small, tuft(0.3, 0.72, seeded(3)), tuft(0.72, 0.8, seeded(4)), tuft(0.85, 0.45, seeded(5), { count: 14 }));
  },
  grassA: () => { const rng = seeded(31); return group(tuft(0.4, 0.5, rng, { tall: 9 }), tuft(0.62, 0.52, rng, { count: 16, tall: 7 })); },
  grassB: () => group(tuft(...MID, seeded(33), { count: 34, tall: 11, radius: 4 })),
  meadow: () => { const rng = seeded(35); return group(tuft(0.42, 0.55, rng, { count: 30, radius: 8 }), flowers(0.35, 0.48, rng, '#fbf6ea', { count: 4, radius: 5 }), flowers(0.62, 0.45, rng, '#f0c04a', { count: 3, radius: 4, tall: 10 }), flowers(0.5, 0.64, rng, '#9a7cc0', { count: 3, radius: 4, tall: 8 })); },
};
