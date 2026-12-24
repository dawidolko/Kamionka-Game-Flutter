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

/** Trodden earth with pebbles, on the same rectangle as the meadow. */
export function road(period = 6) {
  const rng = seeded(9);
  const pebbles = [];
  for (let i = 0; i < 900; i++) {
    const [x, y] = [rng() * period, rng() * period];
    const size = rng.range(0.7, 2.6) * (rng() < 0.06 ? 1.8 : 1);
    const [way, spin, color] = [new T.Vector3(rng.range(-0.3, 0.3), 1, rng.range(-0.3, 0.3)), rng() * 6, shadeOf(rng, ['#d9c8a2', '#c2b08c', '#a8987c', '#e2d6b8'], 0.1)];
    for (const dx of [-period, 0, period]) for (const dy of [-period, 0, period]) pebbles.push({ matrix: stance(at(x + dx, y + dy, 0), way, [size, size * 0.5, size * 0.8], spin), color });
  }
  const earth = mesh(new T.PlaneGeometry(period * 3 * TILE, period * 3 * TILE).rotateX(-Math.PI / 2).translate((period / 2) * TILE, 0, (period / 2) * TILE), surface('dirt_floor', '#b99d70', { size: (period * TILE) / 4, depth: 0.7, hue: 0.4, bump: 0.8 }));
  return group(earth, swarm(new T.IcosahedronGeometry(1, 1), surface('rock_boulder_dry', '#ffffff', { size: (period * TILE) / 16, depth: 0.5, hue: 0 }), pebbles));
}
