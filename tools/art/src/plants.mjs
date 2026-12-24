/** Leaves, grass, flowers and trees: swarms of small blades, each in its own place. */
import * as T from 'three';
import { at, group } from './tile.mjs';
import { ball, mesh, pole, shadeOf, stance, swarm } from './shapes.mjs';
import { bark, plain } from './surfaces.mjs';

export const GREENS = ['#7fa045', '#6f9240', '#8dad50', '#648639', '#97b558'];

/** A leaf folded along its middle: base at the origin, tip up. */
export function leafShape(wide = 1, fold = 0.2) {
  const rim = [[0, 0], [0.36, 0.22], [0.5, 0.5], [0.34, 0.8], [0, 1]];
  const points = [];
  for (const side of [-1, 1]) for (let i = 0; i < rim.length - 1; i++) {
    const spots = [[0, rim[i][1], 0], [0, rim[i + 1][1], 0], [side * wide * rim[i + 1][0], rim[i + 1][1], fold * rim[i + 1][0]], [side * wide * rim[i][0], rim[i][1], fold * rim[i][0]]].map((v) => new T.Vector3(...v));
    const [a, b, c, d] = side > 0 ? spots : [spots[1], spots[0], spots[3], spots[2]];
    points.push(a, c, b, a, d, c);
  }
  const geometry = new T.BufferGeometry().setFromPoints(points);
  geometry.computeVertexNormals();
  return geometry;
}

/** A blade of grass that bends to the front. It is lit like the ground, which keeps a meadow calm. */
export function bladeShape(wide = 0.16, bend = 0.35) {
  const steps = 4;
  const points = [];
  const spot = (i) => { const t = i / steps; return [(wide / 2) * (1 - t ** 1.6), t, bend * t * t]; };
  for (let i = 0; i < steps; i++) {
    const [w0, h0, d0] = spot(i);
    const [w1, h1, d1] = spot(i + 1);
    const [a, b, c, d] = [new T.Vector3(-w0, h0, d0), new T.Vector3(w0, h0, d0), new T.Vector3(-w1, h1, d1), new T.Vector3(w1, h1, d1)];
    points.push(a, b, d, a, d, c);
  }
  const geometry = new T.BufferGeometry().setFromPoints(points);
  const normals = points.flatMap(({ x }) => [(x / wide) * 0.5, 0.92, 0.3]);
  geometry.setAttribute('normal', new T.Float32BufferAttribute(normals, 3));
  return geometry;
}

export const leafy = () => plain('#ffffff', { rough: 0.8, both: true, thin: true });

const direction = (rng) => {
  const z = rng.range(-1, 1);
  const a = rng() * Math.PI * 2;
  const r = Math.sqrt(1 - z * z);
  return new T.Vector3(Math.cos(a) * r, z, Math.sin(a) * r);
};

/** Blades that stand on the ground. `places` are points of the world. */
export function blades(places, rng, { tones = GREENS, tall = 7, wide = 0.2, lean = 0.35, bend = 0.4, spread = 0.18 } = {}) {
  return swarm(bladeShape(wide, bend), leafy(), places.map((place) => {
    const a = rng() * Math.PI * 2;
    const k = rng() * lean;
    return { matrix: stance(place, new T.Vector3(Math.cos(a) * k, 1, Math.sin(a) * k), tall * rng.range(0.6, 1.25), rng() * 6.28), color: shadeOf(rng, tones, spread) };
  }));
}

/** A tuft of grass around a tile spot. */
export function tuft(x, y, rng, { count = 26, radius = 3, z = 0, ...rest } = {}) {
  const places = Array.from({ length: count }, () => {
    const a = rng() * Math.PI * 2;
    const r = Math.sqrt(rng()) * radius;
    return at(x, y, z).add(new T.Vector3(Math.cos(a) * r, 0, Math.sin(a) * r));
  });
  return blades(places, rng, rest);
}

/** Flowers on stems: `tone` for the petals, `heart` for the middle. */
export function flowers(x, y, rng, tone, { count = 5, radius = 4, tall = 9, size = 2.1, heart = '#f0c04a', z = 0, petals = 6 } = {}) {
  const parts = [tuft(x, y, rng, { count: count * 5, radius, tall: tall * 0.7, z })];
  const [stems, cups, hearts] = [[], [], []];
  for (let i = 0; i < count; i++) {
    const a = rng() * Math.PI * 2;
    const r = Math.sqrt(rng()) * radius;
    const foot = at(x, y, z).add(new T.Vector3(Math.cos(a) * r, 0, Math.sin(a) * r));
    const lean = new T.Vector3(Math.cos(a) * 0.2, 1, Math.sin(a) * 0.2).normalize();
    const long = tall * rng.range(0.8, 1.25);
    stems.push({ matrix: stance(foot, lean, [0.35, long, 0.35]), color: new T.Color('#5f8a3a') });
    const top = foot.clone().addScaledVector(lean, long);
    const facing = lean.clone().add(new T.Vector3(0.25, 0, 0.35)).normalize();
    for (let p = 0; p < petals; p++) {
      const turn = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), facing).multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), (p / petals) * 6.2832));
      const out = new T.Vector3(0, 0.45, 1).normalize().applyQuaternion(turn);
      cups.push({ matrix: new T.Matrix4().compose(top.clone().addScaledVector(out, size * 0.5), turn.multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(1, 0, 0), -0.4)), new T.Vector3(size * 0.5, size * 0.22, size * 0.72)), color: shadeOf(rng, [tone], 0.1) });
    }
    hearts.push({ matrix: stance(top.clone().addScaledVector(facing, size * 0.2), facing, size * 0.36), color: new T.Color(heart) });
  }
  const dot = new T.IcosahedronGeometry(1, 1);
  parts.push(swarm(new T.CylinderGeometry(1, 1, 1, 5).translate(0, 0.5, 0), leafy(), stems), swarm(dot, leafy(), cups), swarm(dot.clone(), leafy(), hearts));
  return parts;
}

/**
 * A crown made of clumps: balls [x, height, y, radius] in world units around
 * `foot`. Leaves sit on the balls and look outwards, so the light models them;
 * the top is lighter than the bottom.
 */
export function crown(foot, clumps, rng, { tones, size = 3.1, density = 1, wide = 0.7, fruit, dark = 0.55 } = {}) {
  const [leaves, fruits, cores] = [[], [], []];
  const low = Math.min(...clumps.map(([, h, , r]) => h - r));
  const high = Math.max(...clumps.map(([, h, , r]) => h + r));
  const heart = clumps.reduce((sum, [x, h, y]) => sum.add(new T.Vector3(x, h, y)), new T.Vector3()).divideScalar(clumps.length).add(foot);
  for (const [x, h, y, r] of clumps) {
    const middle = foot.clone().add(new T.Vector3(x, h, y));
    const core = ball(r * 0.82, plain(`#${new T.Color(tones[0]).multiplyScalar(0.3).getHexString()}`, { rough: 1 }), 2);
    core.position.copy(middle);
    cores.push(core);
    const count = Math.round(r * r * 12 * density);
    for (let i = 0; i < count; i++) {
      const way = direction(rng);
      const inner = rng() > 0.75;
      const place = middle.clone().addScaledVector(way, r * (inner ? rng.range(0.84, 0.95) : rng.range(0.95, 1.12)));
      const out = place.clone().sub(heart).normalize();
      const tip = way.clone().multiplyScalar(0.55).add(direction(rng).multiplyScalar(0.75)).add(new T.Vector3(0, -0.15, 0)).normalize();
      const face = way.clone().add(out).add(direction(rng).multiplyScalar(0.6));
      face.addScaledVector(tip, -face.dot(tip)).normalize();
      const s = size * rng.range(0.7, 1.25);
      const rise = (place.y - foot.y - low) / (high - low);
      const color = shadeOf(rng, tones, 0.1).multiplyScalar((inner ? dark : 1) * (0.72 + 0.42 * rise));
      leaves.push({ matrix: new T.Matrix4().makeBasis(new T.Vector3().crossVectors(tip, face).multiplyScalar(s), tip.clone().multiplyScalar(s), face.multiplyScalar(s)).setPosition(place), color });
      if (fruit && rng() < fruit.share && way.y > -0.5) fruits.push({ matrix: stance(middle.clone().addScaledVector(way, r * 1.1), way, fruit.size), color: shadeOf(rng, [fruit.tone], 0.12) });
    }
  }
  const parts = [...cores, swarm(leafShape(wide), leafy(), leaves)];
  if (fruits.length) parts.push(swarm(new T.IcosahedronGeometry(1, 2), plain('#ffffff', { rough: 0.45 }), fruits));
  return parts;
}

/** Clumps spread over an egg-shaped crown. */
export function clumps(rng, { height, wide, tall, size, count }) {
  const list = [[0, height, 0, Math.min(wide, tall) * 0.72]];
  for (let i = 0; i < count; i++) {
    const v = 1 - (2 * (i + 0.5)) / count;
    const a = i * 2.399963 + rng.range(-0.25, 0.25);
    const flat = Math.sqrt(1 - v * v);
    const r = size * rng.range(0.8, 1.2);
    list.push([Math.cos(a) * flat * (wide - r * 0.55), height + v * (tall - r * 0.5), Math.sin(a) * flat * (wide - r * 0.55), r]);
  }
  return list;
}

/** A trunk with a flare at the ground and a few limbs into the crown. */
export function trunk(foot, tall, radius, material, rng, limbs = 4) {
  const up = (h, dx = 0, dy = 0) => foot.clone().add(new T.Vector3(dx, h, dy));
  const parts = [mesh(new T.LatheGeometry([[radius * 1.75, -0.5], [radius * 1.25, tall * 0.07], [radius, tall * 0.2], [radius * 0.85, tall * 0.7], [radius * 0.7, tall]].map(([r, h]) => new T.Vector2(r, h)), 14), material)];
  parts[0].position.copy(foot);
  for (let i = 0; i < limbs; i++) {
    const a = (i / limbs) * 6.28 + rng() * 0.8;
    parts.push(pole(up(tall * rng.range(0.62, 0.85)), up(tall * 1.35, Math.cos(a) * tall * 0.4, Math.sin(a) * tall * 0.4), radius * 0.5, material, radius * 0.25));
  }
  return parts;
}

/** A fir: whorls of drooping boughs, each a fan of needles. */
export function fir(foot, tall, wide, rng, tones = ['#55793a', '#4a6d34', '#628544', '#415f30', '#6f8f4a']) {
  const needles = [];
  const whorls = Math.round(tall / 5.4);
  for (let w = 0; w < whorls; w++) {
    const t = w / (whorls - 1);
    const height = tall * (0.16 + 0.82 * t);
    const reach = wide * (1 - t) ** 0.85 + 1.5;
    const count = Math.max(5, Math.round(9 + reach * 0.5));
    for (let b = 0; b < count; b++) {
      const a = ((b + (w % 2) / 2) / count) * 6.2832 + rng.range(-0.12, 0.12);
      const out = new T.Vector3(Math.cos(a), 0, Math.sin(a));
      const across = new T.Vector3(-out.z, 0, out.x);
      const long = reach * rng.range(0.85, 1.1);
      const droop = 0.42 - t * 0.5;
      const steps = Math.max(4, Math.round(long / 1.05));
      for (let s = 1; s <= steps; s++) {
        const k = s / steps;
        const spine = foot.clone().add(new T.Vector3(0, height - droop * long * k + k * k * long * 0.16, 0)).addScaledVector(out, long * k);
        const spread = (1 - k) * long * 0.34 + 1.6;
        for (const side of [-1, -0.45, 0.45, 1]) {
          const way = out.clone().multiplyScalar(0.8).addScaledVector(across, side * 0.9).add(new T.Vector3(0, -0.32 + rng.range(-0.12, 0.2), 0)).normalize();
          const face = new T.Vector3(0, 1, 0).addScaledVector(way, -way.y).normalize();
          const size = spread * rng.range(0.8, 1.15) + 1;
          needles.push({ matrix: new T.Matrix4().makeBasis(new T.Vector3().crossVectors(way, face).multiplyScalar(1.7), way.clone().multiplyScalar(size), face).setPosition(spine), color: shadeOf(rng, tones, 0.12).multiplyScalar(0.72 + 0.4 * k) });
        }
      }
    }
  }
  const core = mesh(new T.ConeGeometry(wide * 0.55, tall * 0.8, 14), plain('#253320', { rough: 1 }));
  core.position.copy(foot).add(new T.Vector3(0, tall * 0.56, 0));
  return group(pole(foot.clone().add(new T.Vector3(0, -1, 0)), foot.clone().add(new T.Vector3(0, tall * 0.9, 0)), wide * 0.13, bark('#7a5a44'), 0.6), core, swarm(leafShape(0.9, 0.12), leafy(), needles));
}
