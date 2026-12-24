/**
 * The quarry: a hillside on 8 x 8 tiles, cut into terraces, with a pond, a crane
 * and a track. The rock is one solid with broken faces; its beds take their
 * colours from the depth below the turf, in the order the game digs them.
 */
import * as T from 'three';
import { LIFT, TILE, at, group, put, seeded } from './tile.mjs';
import { beam, block, mesh, pole, shadeOf, stance, swarm, tube } from './shapes.mjs';
import { noise3, rough3, skin } from './blob.mjs';
import { blades, tuft } from './plants.mjs';
import { barrel, crate, heap, stone, yard } from './props.mjs';
import { nature } from './nature.mjs';
import { chalk, iron, plain, surface, timber } from './surfaces.mjs';

const SUMMIT = 176;
/** Beds by depth below the turf: where they end, and their tone. */
const BEDS = [[7, '#8fae4c'], [24, '#a97a4f'], [70, '#ece0c2'], [94, '#d3a274'], [136, '#ddd0b0'], [999, '#b9b4a9']];
/** Terraces: how far from the back edges they reach, and how high they are. */
const TERRACES = [[1.75, SUMMIT], [2.9, 124], [4, 74]];
const LOWEST = [4.7, 32];

/** How far a block of rock at this place of a wall stands out. */
function chunk(along, high, seed) {
  const row = Math.floor(high / 17);
  const shift = noise3(row * 3.7, seed, 1, 5) * 20;
  const column = Math.floor((along + shift) / 27);
  const [u, v] = [((along + shift) / 27) - column, high / 17 - row];
  const seam = Math.min(u, 1 - u) < 0.07 || Math.min(v, 1 - v) < 0.1 ? -2.4 : 0;
  return noise3(column * 5.3 + 0.5, row * 7.1 + 0.5, seed, 9) * 7 + seam;
}

const ease = (t) => { const k = Math.min(1, Math.max(0, t)); return k * k * (3 - 2 * k); };

/** Height of a terrace at a place: it falls to the ground at both ends of the hill and behind it. */
const heightAt = (full, x, z) => {
  const [u, v] = [x / TILE, z / TILE];
  const far = Math.max(u, v) + noise3(u * 1.3, v * 1.3, 3, 4) * 0.35;
  const back = Math.min(u, v) + 0.95;
  return (full * ease((7.95 - far) / 1.35) ** 0.8 * ease(back / 0.9) ** 0.5 + noise3(u * 2.1, v * 2.1, 1, 2) * 5 + noise3(u * 7, v * 7, 1, 3) * 1.6) * LIFT;
};

function rock(terraces) {
  const body = (x, y, z) => {
    let nearest = 1e6;
    for (const [i, [reach, full]] of terraces.entries()) {
      const top = y - heightAt(full, x, z);
      const edge = reach * TILE;
      if (top > nearest || Math.min(x, z) - edge > nearest + 12) continue;
      const wave = noise3(x / 60, y / 90, z / 60, i) * 13;
      const lean = y * 0.05;
      const [left, right] = [z - edge - wave - chunk(x, y, i * 2 + 1) + lean, x - edge - wave - chunk(z, y, i * 2 + 2) + lean];
      nearest = Math.min(nearest, Math.max(Math.min(left, right), top));
    }
    return nearest;
  };
  const beds = BEDS.map(([depth, tone]) => [depth, new T.Color(tone)]);
  const turf = new T.Color('#7f9f45');
  const dust = new T.Color('#dccfae');
  const tint = (x, y, z, n) => {
    const depth = SUMMIT - y / LIFT + noise3(x / 40, y / 30, z / 40, 7) * 7;
    const tone = beds.find(([end]) => depth < end)[1].clone();
    const end = ease((Math.max(x, z) / TILE - 6.7 + noise3(x / 30, y / 30, z / 30, 8) * 0.5) / 0.7);
    if (n.y > 0.55) tone.lerp(depth > 20 ? dust : turf, 0.75).lerp(turf, end);
    else tone.multiplyScalar(0.9 + noise3(Math.floor(x / 27), Math.floor(y / 19), Math.floor(z / 27), 6) * 0.14);
    return tone;
  };
  const material = surface('marble_cliff_03', '#ffffff', { size: 120, depth: 0.75, hue: 0.15, bump: 1.4, colors: true });
  return skin(body, [-80, -6, -80], [8.1 * TILE, SUMMIT * LIFT + 14, 8.1 * TILE], 2.9, material, tint);
}

/** Grass on the turf and tufts along the ledges. */
function growth(terraces) {
  const rng = seeded(5);
  const spots = [];
  for (let i = 0; i < 26000; i++) {
    const [x, y] = [rng.range(-0.9, 7.95), rng.range(-0.9, 7.95)];
    const near = Math.min(x, y);
    const terrace = terraces.find(([reach]) => near < reach - 0.18);
    if (!terrace) continue;
    const slope = Math.max(x, y) > 6.9;
    if (terrace[1] !== SUMMIT && (!slope || rng() < 0.4) && rng() > 0.03) continue;
    spots.push(new T.Vector3(x * TILE, heightAt(terrace[1], x * TILE, y * TILE) - 1, y * TILE));
  }
  return blades(spots, rng, { tall: 6.5, lean: 0.8, wide: 0.24 });
}

function crane(x, y) {
  const wood = timber('#8f6240');
  const top = at(x, y, 108);
  const [tip, tail] = [at(x + 0.95, y - 0.72, 140), at(x - 0.42, y + 0.32, 78)];
  const hook = tip.clone().add(new T.Vector3(0, -72 * LIFT, 0));
  const load = block(-0.17, -0.17, 0.17, 0.17, -20, 0, chalk('#e8dcc0'), 1.2);
  load.position.add(hook);
  const wheel = mesh(new T.TorusGeometry(5, 1.4, 8, 24).rotateY(Math.PI * 0.8), iron());
  wheel.position.copy(tip);
  const winch = pole(at(x - 0.16, y + 0.42, 16), at(x + 0.2, y + 0.42, 16), 4.4, timber('#a97b4e'), 4.4, 16);
  return [
    ...[[-0.52, 0.22], [0.42, 0.42], [0.1, -0.55]].map(([dx, dy]) => pole(at(x + dx, y + dy, -1), top.clone().add(new T.Vector3(0, 3, 0)), 3.4, wood, 2.6, 12)),
    pole(at(x, y, -1), at(x, y, 122), 4, wood, 3.2, 14), pole(tail, tip, 3.6, wood, 2.6, 12),
    tube([at(x, y, 121), at(x, y, 121).lerp(tip, 0.5), tip], 0.7, plain('#6d5a44')), tube([at(x, y, 121), at(x, y, 121).lerp(tail, 0.5), tail], 0.7, plain('#6d5a44')),
    wheel, tube([tip, tip.clone().lerp(hook, 0.5), hook], 0.7, plain('#6d5a44')), load,
    [[-0.17, 0], [0.17, 0], [0, -0.17], [0, 0.17]].map(([dx, dy]) => tube([hook.clone().add(new T.Vector3(0, 9, 0)), hook.clone().add(new T.Vector3(dx * TILE * 0.6, 4, dy * TILE * 0.6)), hook.clone().add(new T.Vector3(dx * TILE, -1, dy * TILE))], 0.6, plain('#6d5a44'))),
    winch, pole(at(x - 0.2, y + 0.42, 0), at(x - 0.16, y + 0.42, 20), 1.8, wood), pole(at(x + 0.24, y + 0.42, 0), at(x + 0.2, y + 0.42, 20), 1.8, wood),
  ];
}

function ladder(x, y, z0, z1) {
  const wood = timber('#c0925c');
  const [foot, head] = [(dy) => at(x + 0.3, y + dy, z0), (dy) => at(x - 0.02, y + dy, z1 + 8)];
  const steps = Math.round((z1 - z0) / 8);
  return [0, 0.26].map((dy) => pole(foot(dy), head(dy), 1.5, wood, 1.3, 8)).concat(Array.from({ length: steps }, (_, i) => { const t = (i + 0.7) / (steps + 0.4); return pole(foot(-0.02).lerp(head(-0.02), t), foot(0.28).lerp(head(0.28), t), 1.1, wood, 1.1, 8); }));
}

function track(points) {
  const curve = new T.CatmullRomCurve3(points.map(([x, y]) => at(x, y)));
  const rows = Math.round(curve.getLength() / 15);
  const parts = [];
  const rails = [[], []];
  for (let i = 0; i <= rows; i++) {
    const spot = curve.getPointAt(i / rows);
    const way = curve.getTangentAt(i / rows);
    const side = new T.Vector3(-way.z, 0, way.x);
    parts.push(beam(spot.clone().addScaledVector(side, -15).setY(1), spot.clone().addScaledVector(side, 15).setY(1), 5, 2.6, timber('#7a5638')));
    rails.forEach((rail, k) => rail.push(spot.clone().addScaledVector(side, k ? 9.5 : -9.5).setY(3.4)));
  }
  return [...parts, ...rails.map((rail) => tube(rail, 1.1, iron('#7c838d')))];
}

function cart(x, y, turn) {
  const wood = timber('#9a6843');
  const parts = [block(-0.36, -0.2, 0.36, 0.2, 9, 12, wood, 0.6)];
  for (const side of [-1, 1]) parts.push(beam(at(-0.4, side * 0.25, 20), at(0.4, side * 0.25, 20), 1.8, 17, wood, { side: new T.Vector3(0, 0, 1) }), beam(at(side * 0.4, -0.25, 20), at(side * 0.4, 0.25, 20), 1.8, 17, wood, { side: new T.Vector3(1, 0, 0) }));
  for (const [dx, dy] of [[-0.2, -0.24], [0.2, -0.24], [-0.2, 0.24], [0.2, 0.24]]) {
    const wheel = mesh(new T.CylinderGeometry(6.4, 6.4, 2.6, 24).rotateX(Math.PI / 2), iron('#5b616a'));
    wheel.position.copy(at(dx, dy, 6));
    parts.push(wheel);
  }
  for (const side of [-1, 1]) parts.push(beam(at(-0.41, side * 0.27, 26), at(0.41, side * 0.27, 26), 1, 2.6, iron(), { side: new T.Vector3(0, 0, 1) }));
  const rng = seeded(8);
  for (let i = 0; i < 16; i++) {
    const part = stone(rng.range(6, 8.5), 60 + i, chalk('#e6dabd'), { step: 1.1 });
    part.position.copy(at(rng.range(-0.24, 0.24), rng.range(-0.12, 0.12), 25 + (i > 10 ? 9 : 0)));
    parts.push(part);
  }
  return put(group(parts), x, y, { z: 3, turn });
}

function pond(x, y) {
  const rng = seeded(4);
  const shore = Array.from({ length: 40 }, (_, i) => {
    const a = (i / 40) * 6.2832;
    const r = 39 * (1 + noise3(Math.cos(a) * 1.4, Math.sin(a) * 1.4, 2, 3) * 0.16);
    return [Math.cos(a) * r, Math.sin(a) * r * 0.92];
  });
  const flat = (size, tone, high, options) => {
    const part = mesh(new T.ShapeGeometry(new T.Shape(shore.map(([a, b]) => new T.Vector2(a * size, b * size)))).rotateX(-Math.PI / 2), plain(tone, options));
    part.position.copy(at(x, y, high));
    part.castShadow = false;
    return part;
  };
  const rocks = shore.filter((_, i) => i % 2 === 0).map(([a, b], i) => {
    const part = stone(rng.range(3.4, 6.4), 80 + i, chalk(rng.pick(['#e2d6b8', '#cfc4a8', '#bdb6a4'])), { step: 1 });
    part.position.copy(at(x, y, 0.5)).add(new T.Vector3(a * 1.04, 0, -b * 1.04));
    return part;
  });
  const reeds = [[-0.45, -0.3], [-0.32, -0.42], [0.5, -0.25]].map(([dx, dy], i) => tuft(x + dx, y + dy, seeded(20 + i), { count: 26, tall: 20, radius: 6, wide: 0.1, tones: ['#7d9a42', '#8fae4c', '#6e8c3a'] }));
  return [flat(1.04, '#8d8362', 0.5), flat(1, '#3f8f96', 0.9, { rough: 0.15 }), flat(0.8, '#4ba3a6', 1.2, { rough: 0.15 }), flat(0.5, '#5fb5b2', 1.5, { rough: 0.15 }), ...rocks, ...reeds];
}

const TREES = [['pine', 0, -0.1, 1], ['oak', 1.05, -0.1, 0.92], ['pine', -0.2, 1.25, 0.95], ['birch', 2.3, 0, 1], ['bush', 3.2, 0.55, 1.1], ['pine', 3.9, -0.1, 1], ['pine', 4.6, 0.3, 0.8], ['oak', 5.5, -0.1, 0.85], ['bush', 0.5, 2.7, 1.1], ['birch', 0, 2.4, 0.95], ['pine', 0.1, 3.6, 1], ['oak', -0.1, 4.6, 0.9], ['berryBush', 0.6, 5.2, 1.1], ['pine', 0.3, 5.7, 0.8]];

/** `stage` 1 to 3 opens the pit further and brings richer finds. */
export function quarry(stage) {
  const rng = seeded(17);
  const terraces = stage > 1 ? [...TERRACES, LOWEST] : TERRACES;
  const [wide] = terraces.at(-1);
  const rubble = Array.from({ length: 460 }, () => {
    const near = rng() < 0.6;
    const along = rng.range(wide, 7.4);
    const off = near ? wide + rng() ** 2 * 0.8 : rng.range(wide, 7.5);
    const [x, y] = rng() < 0.5 ? [along, off] : [off, along];
    const size = near ? rng.range(1.4, 6) : rng.range(0.8, 2.8);
    if (Math.hypot(x - 6.75, y - 5.15) < 0.75) return null;
    return { matrix: stance(at(x, y, size * 0.2), new T.Vector3(rng.range(-0.5, 0.5), 1, rng.range(-0.5, 0.5)), [size, size * rng.range(0.6, 0.9), size * rng.range(0.7, 1.1)], rng() * 6), color: shadeOf(rng, ['#e2d6b8', '#cfc4a8', '#d6b48c', '#bdb6a4'], 0.1) };
  }).filter(Boolean);
  const top = (x, y) => heightAt(SUMMIT, (x + 0.5) * TILE, (y + 0.5) * TILE) / LIFT - 2;
  const lowest = terraces.at(-1)[1];
  return group(
    yard(3, { slug: 'gravel_floor', tone: '#d9caa4', x: 5.55, y: 5.55, size: 5.6, stones: 200, grass: 420 }),
    rock(terraces), growth(terraces),
    swarm(new T.IcosahedronGeometry(1, 1), surface('rock_boulder_dry', '#ffffff', { size: 30, depth: 0.7, hue: 0 }), rubble),
    TREES.map(([kind, x, y, size]) => put(nature[kind](), x, y, { z: top(x, y), size })),
    ladder(wide + 0.02, 6, 0, lowest), stage > 1 && ladder(4.02, 5.4, 32, 74), ladder(2.92, 4.6, 74, 124),
    pond(6.75, 5.15),
    track([[wide + 0.1, 5.2], [5.35, 6.1], [6.1, 7], [6.9, 7.9]]), cart(5.55, 6.35, -0.79),
    heap(4.95, 7.3, { count: 44, wide: 0.6, radius: 8, material: chalk('#e6dabd'), seed: 5 }),
    heap(7.35, 6.6, { count: 30, wide: 0.46, radius: 7.4, material: stage > 1 ? surface('rock_boulder_dry', '#c07a4a', { size: 40, depth: 0.9, hue: 0.2 }) : chalk('#bdb6a4'), seed: 8 }),
    stage > 2 && [heap(6.35, 5.95, { count: 18, wide: 0.36, radius: 7, material: surface('rock_boulder_dry', '#4f9c86', { size: 40, depth: 0.9, hue: 0.2 }), seed: 9 }), heap(5.9, 7.9, { count: 18, wide: 0.3, radius: 6.4, material: plain('#a07fd0', { rough: 0.25 }), seed: 10 })],
    crane(5.45, 5.0), barrel(4.55, 7.85), crate(7.75, 7.25, 0.34, 15), barrel(7.95, 6.7, { tall: 16 }),
  );
}
