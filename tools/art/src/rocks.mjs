/**
 * The pieces of the rock face. Each has an outline and a surface of its own, so
 * they can be told apart without colour: a triple lump, a heap of pebbles, a soft
 * roll, a sharp blade, a cube with a fossil, a banded slab, a cluster of bubbles,
 * a sliced disc, a crown of crystals and a keg.
 */
import * as T from 'three';
import { group, put, seeded } from './tile.mjs';
import { ball, mesh, shadeOf, stance, swarm, tube } from './shapes.mjs';
import { common, half, joined, noise3, orb, rough3, skin, slab } from './blob.mjs';
import { barrel, stone } from './props.mjs';
import { chalk, clay, plain, surface } from './surfaces.mjs';

const v = (x, y, z) => new T.Vector3(x, y, z);
const lay = (part, x, y, z, turn = [0, 0, 0]) => { part.position.set(x, y, z); part.rotation.set(...turn); return part; };
const painted = (options) => plain('#ffffff', { rough: 0.8, colors: true, ...options });

function rubble() {
  const rock = (tone) => surface('rock_boulder_dry', tone, { size: 44, depth: 1.1, hue: 0.3, bump: 1.4 });
  return group(lay(stone(17, 11, rock('#a8a196'), { squash: 0.85, facets: 11 }), -9, 11, -2), lay(stone(14, 12, rock('#c0b8a8'), { squash: 0.8, facets: 11 }), 13, 9, 3), lay(stone(13, 13, rock('#b3aa9b'), { squash: 0.85, facets: 11 }), 2, 25, -3));
}

function gravel() {
  const rng = seeded(8);
  const tones = ['#d9c096', '#8f8b84', '#e9ddc0', '#b98560', '#6f6c69', '#c9b48e'];
  const list = [[0, 0, 7], [6, 0, 6], [6, 1.05, 6.2], [6, 2.1, 6], [6, 3.14, 6.4], [6, 4.2, 6], [6, 5.24, 6.2], [3, 0.6, 6.4, 1], [3, 2.7, 6.6, 1], [3, 4.8, 6.2, 1], [0, 0, 6, 2]].map(([far, a, r, floor = 0], i) => ({
    matrix: stance(v(Math.cos(a) * far * 2.5, r * 0.75 + floor * 9, Math.sin(a) * far * 2.1), v(rng.range(-0.5, 0.5), 1, rng.range(-0.4, 0.4)), [r * 1.15, r * 0.82, r], rng() * 6), color: shadeOf(rng, [tones[i % 6]], 0.05),
  }));
  return swarm(new T.IcosahedronGeometry(1, 4), surface('rock_boulder_dry', '#ffffff', { size: 60, depth: 0.5, hue: 0.1, bump: 0.4, rough: 0.55 }), list);
}

const claySurface = () => clay('#c26a45');
function clayLump() {
  const body = joined([orb(-9, 11, 0, 12), orb(9, 10, 2, 12), orb(1, 19, -2, 12), orb(16, 7, 6, 6), orb(-15, 6, 7, 6)], 11);
  const pressed = (x, y, z) => -Math.min(-body(x, y, z), ...[[-7, 21, 11, 5], [6, 13, 15, 5.5], [10, 25, 6, 4.5]].map(([a, b, c, r]) => Math.hypot(x - a, y - b, z - c) - r + 1.4)) + rough3(x / 9, y / 9, z / 9, 6, 2) * 0.7;
  return skin((x, y, z) => Math.max(pressed(x, y, z), -y), [-26, -1, -18], [27, 34, 20], 0.7, claySurface());
}

/** A blade struck from a dark core: many small flake scars on a pointed leaf, pale crust on one flank. */
function flint() {
  const blade = (seed, long, wide) => {
    const rng = seeded(seed);
    const scars = [];
    for (let i = 0; i < 26; i++) {
      const up = (Math.floor(i / 2) + 0.5) / 13;
      const reach = wide * Math.sin(Math.min(1, up * 1.02) * 2.75 + 0.36) ** 0.8;
      scars.push([(i % 2 ? 1 : -1) * reach * rng.range(0.5, 0.72), up * long, 7 + 14, 14 + rng.range(-0.6, 1)]);
    }
    const outline = (x, y) => Math.abs(x) - wide * Math.max(0, Math.sin(Math.min(Math.PI, (y / long) * 2.75 + 0.36))) ** 0.8;
    const body = (x, y, z) => {
      const edge = outline(x, y) + noise3(y / 4, x > 0 ? 3 : 9, seed, 2) * 1.1;
      let d = Math.max(edge * 0.5 + Math.abs(z) * 0.86, Math.abs(z) - 7, -y, y - long);
      for (const [a, b, c, r] of scars) d = Math.max(d, (r - Math.hypot(x - a, (y - b) * 1.3, z - c)) * 0.8);
      return d;
    };
    const tint = (x, y, z) => new T.Color(outline(x, y) > -2.8 - noise3(x / 5, y / 5, 1, 4) * 2 && x < 0 ? '#d8cdb4' : '#4a4f59').multiplyScalar(1 + noise3(x / 5, y / 3, z / 5, 4) * 0.16);
    return skin(body, [-wide - 3, -1, -9], [wide + 3, long + 1, 9], 0.5, painted({ rough: 0.18 }), tint);
  };
  return group(lay(blade(3, 46, 14.5), 3, -1, 0, [-0.12, 0.25, -0.2]), lay(blade(8, 27, 9), -12, -1, 9, [-0.2, 0.3, 0.36]));
}

function limestone() {
  const cube = slab(0, 17, 0, 18, 17, 15, 3);
  const coil = (x, y) => { const [a, r] = [Math.atan2(y - 17, x), Math.hypot(x, y - 17)]; const turns = Math.log(Math.max(r, 0.6) / 1.2) / 0.36 - a / 1; const near = Math.abs(((turns / 6.2832) % 1 + 1) % 1 - 0.5) * 2; return r > 11.5 ? 0 : near ** 2 * 2 + 0.35 * Math.sin(a * 18) * near; };
  const body = (x, y, z) => cube(x, y, z) + rough3(x / 8, y / 8, z / 8, 3, 3) * 1.6 - (z > 8 ? coil(x, y) : 0);
  const tint = (x, y, z) => new T.Color('#efe1bd').lerp(new T.Color('#b98e58'), z > 12 && Math.hypot(x, y - 17) < 11.5 ? 0.75 - coil(x, y) * 0.3 : 0);
  return skin(body, [-22, -2, -18], [22, 38, 21], 0.55, surface('marble_rock_01', '#ffffff', { size: 60, depth: 0.7, hue: 0.1, bump: 0.7, colors: true }), tint);
}

function ironOre() {
  const wave = (x, y, z) => y + noise3(x / 13, 1, z / 13, 6) * 2.6;
  const band = (x, y, z) => ((wave(x, y, z) / 8.4) % 1 + 1) % 1;
  const step = (t) => { const k = Math.min(1, Math.max(0, Math.min(t, 0.55 - t) / 0.1 + 0.5)); return k * k * (3 - 2 * k); };
  const cut = common([[0, -1, 0, 0], [1, 0.12, 0.25, 22], [-1, 0.2, 0.2, 21], [0.1, 1, 0.1, 27], [0.1, 0.15, 1, 14], [0, 0.2, -1, 13], [0.7, 0.6, 0.5, 26], [-0.7, 0.7, 0.4, 27]].map((p) => half(...p)), 1.5);
  const body = (x, y, z) => cut(x, y, z) + rough3(x / 7, y / 7, z / 7, 3, 3) * 1.4 + 1.1 * step(band(x, y, z));
  const tint = (x, y, z) => new T.Color('#9c3c27').lerp(new T.Color('#4b4e57'), step(band(x, y, z))).multiplyScalar(1 + noise3(x / 4, y / 2, z / 4, 8) * 0.12);
  return skin(body, [-27, -1, -17], [27, 32, 19], 0.6, surface('rock_face', '#ffffff', { size: 50, depth: 0.5, hue: 0, bump: 0.8, colors: true, rough: 0.55 }), tint);
}

function copperOre() {
  const rng = seeded(4);
  const bubbles = [[0, 13, 0, 15]];
  for (let i = 0; i < 64; i++) { const up = 1 - (i + 0.5) / 46; const a = i * 2.4; const f = Math.sqrt(Math.max(0, 1 - up * up)); bubbles.push([Math.cos(a) * f * 16, 13 + up * 15, Math.sin(a) * f * 15, rng.range(3, 5)]); }
  const balls = joined(bubbles.map((b) => orb(...b)), 0.8);
  const tint = (x, y, z) => { const t = 0.5 + 0.5 * Math.sin((x + y * 1.7 + z) * 0.55 + noise3(x / 6, y / 6, z / 6, 3) * 4); return new T.Color('#1f8468').lerp(new T.Color('#66c9a4'), t * 0.75); };
  const nuggets = [[8, 20, 14.5, 4], [-10, 10, 16, 3.6], [15, 8, 11, 3.4], [-6, 26, 9, 3]].map(([x, y, z, r], i) => lay(stone(r + 1.4, 30 + i, plain('#d9814a', { rough: 0.28, metal: 0.5 }), { step: 0.6 }), x, y, z));
  return group(skin((x, y, z) => Math.max(balls(x, y, z), -y), [-25, -1, -24], [25, 36, 24], 0.55, surface('rock_boulder_dry', '#ffffff', { size: 40, depth: 0.7, hue: 0, bump: 0.3, rough: 0.4, colors: true }), tint), nuggets);
}

function agate() {
  const rings = [[1, '#7a5a4a'], [0.9, '#f3dcb4'], [0.79, '#c9552f'], [0.69, '#fbeccb'], [0.6, '#e08a4e'], [0.5, '#fff6e4'], [0.41, '#b8472c'], [0.32, '#f6d9b2']];
  const outline = (k, z) => Array.from({ length: 60 }, (_, i) => { const a = (i / 60) * 6.2832; const r = 20 * k * (1 + noise3(Math.cos(a) * 1.2, Math.sin(a) * 1.2, k * 0.8, 6) * 0.2 * (1.2 - k * 0.3)); return new T.Vector2(Math.cos(a) * r, Math.sin(a) * r * 0.95 + z); });
  const slice = rings.map(([k, tone], i) => {
    const disc = mesh(new T.ExtrudeGeometry(new T.Shape(outline(k, 0)), { depth: i ? 0.5 : 9, bevelEnabled: true, bevelSize: i ? 0.2 : 1.4, bevelThickness: i ? 0.15 : 1.4, bevelSegments: 2 }), i ? plain(tone, { rough: 0.16 }) : surface('rock_boulder_dry', '#8d6b58', { size: 40, depth: 0.9, hue: 0.2 }));
    disc.position.z = i ? 10 + i * 0.12 : 0;
    return disc;
  });
  const rng = seeded(4);
  const crystals = Array.from({ length: 34 }, () => { const a = rng() * 6.28; const r = Math.sqrt(rng()) * 6; return { matrix: stance(v(Math.cos(a) * r, Math.sin(a) * r, 11), v(rng.range(-0.5, 0.5), rng.range(-0.5, 0.5), 1), [2.1, 4.4, 2.1], rng() * 6), color: shadeOf(rng, ['#ffffff', '#e9dff0', '#d9c8e6'], 0.05) }; });
  const all = group(slice, swarm(new T.ConeGeometry(1, 1, 6), plain('#ffffff', { rough: 0.1 }), crystals));
  all.position.set(0, 20.5, -4);
  all.rotation.set(-0.28, 0.12, 0.2);
  return group(all, lay(stone(7, 3, surface('rock_boulder_dry', '#8d6b58', { size: 40, depth: 0.9, hue: 0.2 })), -8, 3, -4), lay(stone(6, 5, surface('rock_boulder_dry', '#8d6b58', { size: 40, depth: 0.9, hue: 0.2 })), 9, 3, -3));
}

const crystal = (long, wide) => {
  const geometry = new T.CylinderGeometry(wide, wide * 0.92, long, 6, 1).toNonIndexed();
  const tip = new T.ConeGeometry(wide, wide * 1.7, 6).toNonIndexed();
  geometry.translate(0, long / 2, 0);
  tip.translate(0, long + wide * 0.85, 0);
  geometry.computeVertexNormals();
  tip.computeVertexNormals();
  return [geometry, tip];
};
export function amethystCrown(size = 1) {
  const glassy = (tone) => plain(tone, { rough: 0.12 });
  const parts = [[0, 0, 0, 22, 6.6, 0, 0], [-10, 1, 2, 15, 5.4, 0.42, 0.1], [11, 0, 1, 14, 5.6, -0.46, 0.1], [-4, 2, 9, 10, 4.6, 0.2, 0.55], [7, 2, 9, 9, 4.2, -0.25, 0.6], [-12, 0, 7, 8, 3.8, 0.75, 0.45], [13, 0, 7, 7, 3.6, -0.75, 0.45]].flatMap(([x, y, z, long, wide, roll, pitch], i) => crystal(long, wide).map((geometry) => lay(mesh(geometry, glassy(['#8b53cf', '#a673e0', '#7a43bd', '#b88aec'][i % 4])), x, y + 5, z, [pitch, 0.3 + i, roll])));
  return put(group(parts, lay(stone(20, 9, surface('rock_boulder_dry', '#857b86', { size: 40, depth: 1, hue: 0.1 }), { squash: 0.42 }), 0, 5, 2)), 0, 0, { size });
}

function keg() {
  const cask = barrel(0, 0, { tall: 30, radius: 0.24 });
  const fuse = tube([v(0, 33, 0), v(1, 39, 0), v(6, 42, 1), v(11, 41, 2), v(14, 44, 2)], 1.2, plain('#e9d9b0'));
  const spark = Array.from({ length: 14 }, (_, i) => { const a = i * 2.4; const up = 1 - (i + 0.5) / 7; const f = Math.sqrt(Math.max(0, 1 - up * up)); return { matrix: stance(v(14.4, 45, 2), v(Math.cos(a) * f, up, Math.sin(a) * f), [1.1, i % 2 ? 6 : 4, 1.1]), color: new T.Color(i % 2 ? '#ffb52e' : '#ff7a2a') }; });
  return group(cask, fuse, swarm(new T.ConeGeometry(1, 1, 5).translate(0, 0.5, 0), plain('#ffffff', { rough: 0.4 }), spark), lay(ball(2.2, plain('#ffe58a')), 14.4, 45, 2));
}

export const rocks = { rubble, gravel, clay: clayLump, flint, limestone, ironOre, copperOre, agate, amethyst: () => amethystCrown(), keg };
