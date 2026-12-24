/** Small things around the houses: yards, barrels, crates, sacks, fences, logs, pots. */
import * as T from 'three';
import { LIFT, TILE, at, group, put, seeded } from './tile.mjs';
import { beam, mesh, pole, roundedBox, shadeOf, stance, swarm, tube, turned } from './shapes.mjs';
import { egg, joined, limb, orb, rough3, skin } from './blob.mjs';
import { blades } from './plants.mjs';
import { bark, chalk, clay, iron, patch, plain, sacking, surface, timber } from './surfaces.mjs';

const masks = new Map();
/** A soft, uneven spot as a texture, for ground that fades into the meadow. */
function maskOf(seed, soft = 0.24) {
  const key = `${seed}/${soft}`;
  if (!masks.has(key)) {
    const size = 128;
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = size;
    const pen = canvas.getContext('2d');
    const picture = pen.createImageData(size, size);
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
      const [u, v] = [(x / (size - 1)) * 2 - 1, (y / (size - 1)) * 2 - 1];
      const edge = (Math.abs(u) ** 3.2 + Math.abs(v) ** 3.2) ** (1 / 3.2);
      const wave = rough3(u * 2.2 + 9, v * 2.2 + 9, seed, seed, 3) * 0.3 + rough3(u * 11, v * 11, seed, seed + 5, 2) * 0.12;
      const alpha = Math.min(1, Math.max(0, (0.92 - soft / 2 + wave - edge) / soft + 0.5)) * Math.min(1, (1 - Math.max(Math.abs(u), Math.abs(v))) * 14);
      picture.data.set([alpha * 255, alpha * 255, alpha * 255, 255], (y * size + x) * 4);
    }
    pen.putImageData(picture, 0, 0);
    masks.set(key, new T.CanvasTexture(canvas));
  }
  return masks.get(key);
}

/** A patch of a road; many in a row make the road. */
export function patchOf(seed, x, y, size) {
  const ground = mesh(new T.PlaneGeometry(size * TILE, size * TILE).rotateX(-Math.PI / 2), patch('dirt_floor', '#cdb384', maskOf(seed % 5), { size: 120, depth: 0.7, hue: 0.4, bump: 0.8, patchSeed: seed % 5 }));
  ground.position.copy(at(x, y, 0.1 + (seed % 7) * 0.02));
  ground.castShadow = false;
  return ground;
}

/** Trodden earth under a building, with gravel on it and grass along its edge. */
export function yard(seed = 1, { tone = '#c9ac7c', x = 1, y = 1, size = 1.96, slug = 'dirt_floor', stones = 60, grass = 150 } = {}) {
  const rng = seeded(seed * 91);
  const mask = maskOf(seed);
  const ground = mesh(new T.PlaneGeometry(size * TILE, size * TILE).rotateX(-Math.PI / 2), patch(slug, tone, mask, { size: 90, depth: 0.7, hue: 0.4, bump: 0.8, patchSeed: seed }));
  ground.position.copy(at(x, y, 0.15));
  ground.castShadow = false;
  const gravel = Array.from({ length: stones }, () => ({
    matrix: stance(at(x + rng.range(-0.8, 0.8) * size / 2, y + rng.range(-0.8, 0.8) * size / 2, 0.2), new T.Vector3(rng.range(-0.4, 0.4), 1, 0), [rng.range(0.5, 1.5), rng.range(0.4, 0.8), rng.range(0.5, 1.3)], rng() * 6),
    color: shadeOf(rng, ['#d8c8a6', '#bfae90', '#a99a82'], 0.12),
  }));
  const rim = Array.from({ length: grass }, () => {
    const a = rng() * 6.2832;
    const s = Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a)));
    const r = (size / 2) * rng.range(0.8, 0.95);
    return at(x + (Math.cos(a) / s) * r, y + (Math.sin(a) / s) * r);
  });
  return [ground, swarm(new T.IcosahedronGeometry(1, 0), surface('rock_boulder_dry', '#ffffff', { size: 20, depth: 0.6, hue: 0 }), gravel), blades(rim, rng, { tall: 5.5, lean: 0.6 })];
}

const STAVES = ['#9a6a42', '#8c5e3a', '#a8764c'];
export function barrel(x, y, { z = 0, tall = 17, radius = 0.1, open = false } = {}) {
  const rng = seeded(Math.round(x * 97 + y * 31 + 5));
  const [r, h] = [radius * TILE, tall * LIFT];
  const parts = [];
  const staves = 14;
  for (let i = 0; i < staves; i++) {
    const a = (i / staves) * 6.2832;
    const profile = [[r * 0.84, 0], [r * 1.0, h * 0.3], [r * 1.04, h * 0.5], [r * 1.0, h * 0.7], [r * 0.84, h]];
    const stave = mesh(new T.LatheGeometry(new T.SplineCurve(profile.map(([p, q]) => new T.Vector2(p, q))).getPoints(10), 3, a + 0.02, 6.2832 / staves - 0.05), surface('oak_veneer_01', rng.pick(STAVES), { size: 40, depth: 1.8, hue: 0.6, both: true }));
    parts.push(stave);
  }
  parts.push(mesh(new T.CylinderGeometry(r * 0.8, r * 0.8, h * 0.92, 20).translate(0, h * 0.47, 0), open ? plain('#3a4c58', { rough: 0.2 }) : timber('#8a5f3e')));
  for (const [t, k] of [[0.1, 0.92], [0.3, 1.02], [0.7, 1.02], [0.9, 0.92]]) parts.push(mesh(new T.CylinderGeometry(r * k + 0.35, r * k + 0.35, h * 0.06, 28, 1, true).translate(0, h * t, 0), plain('#5b5f66', { rough: 0.45, metal: 0.5, both: true })));
  return put(group(parts), x, y, { z });
}

/** A crate of slats; `filling` is a list of parts already placed on its top. */
export function crate(x, y, size, tall, { z = 0, tone = '#b98753', turn = 0, filling } = {}) {
  const s = (size * TILE) / 2;
  const h = tall * LIFT;
  const wood = timber(tone);
  const parts = [];
  const rows = Math.max(2, Math.round(h / 5));
  for (let i = 0; i < rows; i++) {
    const v = (i + 0.5) * (h / rows);
    for (const side of [-1, 1]) {
      const long = mesh(roundedBox(s * 2, h / rows - 0.9, 1.2, 0.3), wood);
      long.position.set(0, v, side * (s - 0.6));
      const wide = mesh(roundedBox(1.2, h / rows - 0.9, s * 2 - 2, 0.3), wood);
      wide.position.set(side * (s - 0.6), v, 0);
      parts.push(long, wide);
    }
  }
  for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    const post = mesh(roundedBox(2.2, h + 0.8, 2.2, 0.3), wood);
    post.position.set(a * (s - 0.8), h / 2, b * (s - 0.8));
    parts.push(post);
  }
  const inside = mesh(new T.BoxGeometry(s * 2 - 2, h * (filling ? 0.75 : 0.98), s * 2 - 2), filling ? plain('#4c3524', { rough: 1 }) : wood);
  inside.position.y = h * (filling ? 0.375 : 0.49);
  parts.push(inside);
  if (filling) parts.push(filling);
  return put(group(parts), x, y, { z, turn });
}

/** Round things heaped in a crate or on the ground. */
export function pile(rng, { radius, wide, layers = 2, tones, z = 0, material, shape, squash = 1 }) {
  const list = [];
  for (let layer = 0; layer < layers; layer++) {
    const reach = wide - layer * radius * 0.9;
    const step = radius * 1.7;
    for (let a = -reach; a <= reach + 0.01; a += step) for (let b = -reach; b <= reach + 0.01; b += step) {
      list.push({ matrix: stance(new T.Vector3(a + rng.range(-0.3, 0.3) * radius, z + layer * radius * 1.3 + radius * 0.6, b + rng.range(-0.3, 0.3) * radius), new T.Vector3(rng.range(-0.5, 0.5), 1, rng.range(-0.5, 0.5)), [radius, radius * squash, radius].map((v) => v * rng.range(0.88, 1.1)), rng() * 6), color: shadeOf(rng, tones, 0.1) });
    }
  }
  return swarm(shape ?? new T.IcosahedronGeometry(1, 2), material ?? plain('#ffffff', { rough: 0.6 }), list);
}

/** A tied sack that leans a little. */
export function sack(x, y, { tone = '#cdb281', tall = 15, turn = 0, z = 0 } = {}) {
  const h = tall * LIFT;
  const w = h * 0.42;
  const body = joined([egg(0, h * 0.34, 0, w, h * 0.38, w * 0.86), orb(w * 0.4, h * 0.2, w * 0.2, w * 0.55), orb(-w * 0.45, h * 0.2, 0, w * 0.55), limb([0, h * 0.6, 0], [0, h * 0.8, 0], w * 0.42, w * 0.2), limb([0, h * 0.84, 0], [0.5, h, 0], w * 0.2, w * 0.42)], w * 0.35);
  const creased = (px, py, pz) => Math.max(body(px, py, pz) + rough3(px * 0.28, py * 0.16, pz * 0.28, 4, 2) * 0.9 + Math.sin(Math.atan2(pz, px) * 9) * 0.28 * Math.max(0, py / h - 0.5), 0.1 - py);
  const bag = skin(creased, [-w * 1.6, -1, -w * 1.5], [w * 1.6, h * 1.1, w * 1.5], h / 24, sacking(tone));
  const rope = mesh(new T.TorusGeometry(w * 0.25, 0.7, 6, 18).rotateX(Math.PI / 2), plain('#8a5a34'));
  rope.position.y = h * 0.82;
  return put(group(bag, rope), x, y, { turn, z });
}

/** Posts and two rails along a line of tile spots. */
export function fence(points, { tall = 16, tone = '#a9825a' } = {}) {
  const rng = seeded(points.length * 13 + 1);
  const wood = timber(tone);
  const parts = [];
  points.slice(1).forEach(([bx, by], i) => {
    const [ax, ay] = points[i];
    const steps = Math.max(1, Math.round(Math.hypot(bx - ax, by - ay) / 0.42));
    const spot = (t, z) => at(ax + (bx - ax) * t, ay + (by - ay) * t, z);
    for (let s = 0; s <= steps; s++) {
      if (s === steps && i < points.length - 2) continue;
      const top = tall * rng.range(0.94, 1.08);
      parts.push(pole(spot(s / steps, -1), spot(s / steps, top).add(new T.Vector3(rng.range(-0.6, 0.6), 0, rng.range(-0.6, 0.6))), 1.7, wood, 1.35, 8));
    }
    for (const z of [tall * 0.36, tall * 0.74]) for (let s = 0; s < steps; s++) {
      const side = new T.Vector3(by === ay ? 0 : 1.3, 0, by === ay ? 1.3 : 0);
      parts.push(beam(spot((s - 0.06) / steps, z + rng.range(-0.8, 0.8)).add(side), spot((s + 1.06) / steps, z + rng.range(-0.8, 0.8)).add(side), 1.2, 2.6, wood, { side: new T.Vector3(by === ay ? 0 : 1, 0, by === ay ? 1 : 0) }));
    }
  });
  return parts;
}

export const log = (x0, y0, x1, y1, z, radius = 3.4) => {
  const [a, b] = [at(x0, y0, z), at(x1, y1, z)];
  return [pole(a, b, radius, bark('#86684c'), radius, 14), pole(a.clone().lerp(b, -0.004), b.clone().lerp(a, -0.004), radius * 0.86, timber('#d9b27c'), radius * 0.86, 14)];
};

export function pot(x, y, { size = 1, tone = '#b9714a', band = '#efe0c0', z = 0 } = {}) {
  const jar = turned([[3.2, 0], [5.6, 3.4], [6, 7.5], [4.4, 11.6], [3.6, 13], [4.6, 14.6], [4.2, 15]], clay(tone));
  jar.material = clay(tone);
  const ring = mesh(new T.TorusGeometry(5.95, 0.42, 6, 30).rotateX(Math.PI / 2), plain(band));
  ring.position.y = 7;
  const hole = mesh(new T.CircleGeometry(4, 20).rotateX(-Math.PI / 2), plain('#2f211b', { bare: true }));
  hole.position.y = 14.6;
  return put(group(jar, ring, hole), x, y, { z, size });
}

export function milkCan(x, y, { size = 1 } = {}) {
  const metal = iron('#b9c2c8');
  const can = turned([[5, 0], [5.4, 1], [5.4, 13], [3, 17], [3, 20], [3.6, 20.6]], metal, 28, 3);
  const lid = mesh(new T.CylinderGeometry(3.9, 3.7, 1.8, 24), metal);
  lid.position.y = 21.4;
  const grips = [-1, 1].map((side) => tube([new T.Vector3(side * 5, 11, 0), new T.Vector3(side * 7.6, 13, 0), new T.Vector3(side * 6.4, 16, 0), new T.Vector3(side * 3.4, 16.6, 0)], 0.55, metal));
  return put(group(can, lid, grips), x, y, { size, turn: 0.7 });
}

/** A stone with facets and a rough skin. */
export function stone(radius, seed, material, { squash = 0.7, facets = 9, rough = 0.09, step = radius / 11 } = {}) {
  const rng = seeded(seed * 57 + 3);
  const planes = Array.from({ length: facets }, () => {
    const a = rng() * 6.2832;
    const v = rng.range(-0.6, 1);
    const flat = Math.sqrt(1 - v * v);
    return [Math.cos(a) * flat, v, Math.sin(a) * flat, radius * rng.range(0.66, 0.88)];
  });
  const body = (x, y, z) => {
    let d = Math.sqrt(x * x + (y / squash) * (y / squash) + z * z) - radius;
    for (const [a, b, c, r] of planes) d = Math.max(d, x * a + (y / squash) * b + z * c - r);
    return d * squash + rough3((x / radius) * 2.2, (y / radius) * 2.2, (z / radius) * 2.2, seed, 3) * radius * rough;
  };
  return skin(body, [-radius * 1.15, -radius * squash * 1.1, -radius * 1.15], [radius * 1.15, radius * squash * 1.15, radius * 1.15], step, material);
}

/** A heap of stones, big ones below. */
export function heap(x, y, { count = 14, wide = 0.45, radius = 5, material = chalk(), seed = 1 } = {}) {
  const rng = seeded(seed * 71);
  const parts = [];
  for (let i = 0; i < count; i++) {
    const t = i / count;
    const r = radius * rng.range(0.7, 1.15) * (1 - t * 0.35);
    const a = i * 2.4;
    const flat = (1 - t) ** 0.75 * wide * TILE * rng.range(0.75, 1);
    const part = stone(r, seed * 40 + i, material, { step: r / 7 });
    part.position.copy(at(x, y)).add(new T.Vector3(Math.cos(a) * flat, r * 0.4 + t * wide * TILE * 0.5, Math.sin(a) * flat));
    part.rotation.set(0, rng() * 6, 0);
    parts.push(part);
  }
  return parts;
}
