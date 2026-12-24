/** Seamless pieces of ground, seen from the game's view: the meadow and the road. */
import * as T from 'three';
import { TILE, at, group, seeded } from './tile.mjs';
import { mesh, shadeOf, stance, swarm } from './shapes.mjs';
import { bladeShape, leafy } from './plants.mjs';
import { noise3 } from './blob.mjs';
import { surface } from './surfaces.mjs';

/** Noise that repeats after `period` tiles in both directions. */
const repeating = (x, y, period, scale, seed) => {
  const [a, b] = [(x / period) * 2 * Math.PI, (y / period) * 2 * Math.PI];
  const r = (scale * period) / (2 * Math.PI);
  return noise3(Math.cos(a) * r + 50, Math.sin(a) * r + Math.cos(b) * r + 50, Math.sin(b) * r + 50, seed);
};

/**
 * A meadow that repeats every `period` tiles; on the screen that is a picture of
 * 96 x 48 units a tile, half of it, which tiles as a rectangle.
 */
export function meadow(period = 6, { perTile = 900, tones = ['#8fae4e', '#83a446', '#9bb857', '#779840', '#a7c062'], tall = 3.4 } = {}) {
  const rng = seeded(12);
  const border = 1.2;
  const list = [];
  for (let i = 0; i < period * period * perTile; i++) {
    const [x, y] = [rng() * period, rng() * period];
    const patchy = repeating(x, y, period, 0.9, 3);
    const fine = repeating(x, y, period, 3.1, 8);
    const a = rng() * 6.2832;
    const lean = rng.range(0.15, 0.75);
    const way = new T.Vector3(Math.cos(a) * lean, 1, Math.sin(a) * lean);
    const size = tall * rng.range(0.7, 1.25) * (1 + fine * 0.3);
    const color = shadeOf(rng, tones, 0.08).multiplyScalar(1 + patchy * 0.1);
    const spin = rng() * 6.28;
    for (const dx of [-period, 0, period]) for (const dy of [-period, 0, period]) {
      const [px, py] = [x + dx, y + dy];
      const [across, down] = [px - py, px + py];
      if (Math.abs(across) > period + border || down < -border || down > period * 2 + border) continue;
      list.push({ matrix: stance(at(px, py, -0.6), way, size, spin), color });
    }
  }
  const earth = mesh(new T.PlaneGeometry(period * 3 * TILE, period * 3 * TILE).rotateX(-Math.PI / 2), surface('forrest_ground_01', '#76923f', { size: (period * TILE) / 4, depth: 0.5, hue: 0.4, bump: 0.6 }));
  earth.position.copy(at(period / 2, period / 2, -0.8));
  return group(earth, swarm(bladeShape(0.3, 0.5), leafy(), list));
}
