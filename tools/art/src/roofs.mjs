/** Roofs laid tile by tile or stem by stem, on two slopes or around a cone. */
import * as T from 'three';
import { LIFT, TILE, at, seeded } from './tile.mjs';
import { beam, mesh, pole, shadeOf, sheetOf, stance, swarm } from './shapes.mjs';
import { clay, plain, surface, timber } from './surfaces.mjs';

export const TILES = {
  red: ['#a4523d', '#974937', '#ae5e47', '#8c4233', '#a85741', '#b56c50', '#813c30'],
  copper: ['#b0703f', '#a56436', '#bb7c48', '#995b34', '#ad6a3b'],
  slate: ['#76808c', '#6b7580', '#828b95', '#5f6973', '#8a929a'],
  blue: ['#566f8e', '#4d6582', '#617a96', '#445a75', '#6d849e'],
  moss: ['#72805a', '#667450', '#808c68', '#5c6a49', '#8a9170'],
  plum: ['#85596a', '#784e5f', '#916575', '#6c4555', '#9a7080'],
  teal: ['#62867a', '#587b6f', '#6e9185', '#4e6f64', '#7a9a8d'],
  sky: ['#6d9cb0', '#6190a5', '#7ba8ba', '#578498', '#88b1c0'],
};
export const STRAW = ['#dcb25f', '#cfa250', '#e5c176', '#c29446', '#e0b867', '#b48741'];

function tileShape(width, long, thick, round) {
  const w = width / 2;
  const outline = new T.Shape();
  outline.moveTo(-w, 0).lineTo(w, 0);
  if (round) outline.lineTo(w, -long + w * 0.9).quadraticCurveTo(w, -long, 0, -long).quadraticCurveTo(-w, -long, -w, -long + w * 0.9);
  else outline.lineTo(w, -long).lineTo(-w, -long);
  return new T.ExtrudeGeometry(outline, { depth: thick, bevelEnabled: true, bevelSize: 0.3, bevelThickness: 0.3, bevelSegments: 1, curveSegments: 5 });
}

/** The plane of a slope: `a` top left, `b` top right, `c` bottom left. */
function frame(a, b, c) {
  const along = new T.Vector3().subVectors(b, a);
  const down = new T.Vector3().subVectors(c, a);
  const [width, height] = [along.length(), down.length()];
  along.normalize();
  down.normalize();
  const out = new T.Vector3().crossVectors(down, along).normalize();
  if (out.y < 0) out.negate();
  return { a, along, down, out, width, height };
}

function tiled(plane, tones, rng, { tile = 7, course = 7.4, round = true } = {}) {
  const { a, along, down, out, width, height } = plane;
  const [across, rows] = [Math.round(width / tile), Math.round(height / course)];
  const [w, h] = [width / across, height / rows];
  const list = [];
  for (let row = 0; row < rows; row++) {
    for (let i = 0; i < across + (row % 2); i++) {
      const u = Math.min(width - w * 0.3, Math.max(w * 0.3, (i + (row % 2 ? 0 : 0.5)) * w)) + rng.range(-0.25, 0.25);
      const place = a.clone().addScaledVector(along, u).addScaledVector(down, row * h + rng.range(-0.3, 0.3)).addScaledVector(out, 0.3 + rng() * 0.3);
      const up = down.clone().negate().addScaledVector(out, -0.13 * rng.range(0.7, 1.3)).addScaledVector(along, rng.range(-0.025, 0.025)).normalize();
      const face = out.clone().addScaledVector(up, -out.dot(up)).normalize();
      list.push({ matrix: new T.Matrix4().makeBasis(new T.Vector3().crossVectors(up, face), up, face).setPosition(place), color: shadeOf(rng, tones, 0.13) });
    }
  }
  return swarm(tileShape(w * 0.95, h * 1.35, 1.5, round), surface('clay_plaster', '#ffffff', { size: 40, depth: 1.1, hue: 0, bump: 0.7, rough: 0.8 }), list);
}

/** Bundles of reed in four courses, cut straight at the eaves. */
function thatched(plane, tones, rng) {
  const { a, along, down, out, width, height } = plane;
  const list = [];
  const long = 15;
  const rows = 4;
  const step = height / rows;
  const count = Math.round((width * height) / 1.25);
  for (let i = 0; i < count; i++) {
    const v = rng() * (height + 4);
    const course = Math.min(rows - 1, Math.floor(v / step));
    const lift = 3.4 + ((v - course * step) / step) * 2.6;
    const place = a.clone().addScaledVector(along, rng() * width).addScaledVector(down, Math.min(v, height + rng.range(1, 4))).addScaledVector(out, lift * rng.range(0.75, 1.08));
    const up = down.clone().negate().addScaledVector(along, rng.range(-0.07, 0.07)).addScaledVector(out, rng.range(-0.06, 0.06));
    list.push({ matrix: stance(place, up, [1, Math.min(1, v / long + 0.15), 1]), color: shadeOf(rng, tones, 0.2) });
  }
  const mat = mesh(new T.BoxGeometry(width, height + 2, 4), plain(tones[3], { rough: 1 }));
  mat.position.copy(a).addScaledVector(along, width / 2).addScaledVector(down, height / 2 + 1).addScaledVector(out, 1.6);
  mat.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(along, new T.Vector3().crossVectors(out, along), out));
  return [mat, swarm(new T.CylinderGeometry(0.34, 0.42, long, 4).translate(0, long / 2, 0), plain('#ffffff', { rough: 0.95 }), list)];
}

function deck(plane, material) {
  const { a, along, down, out, width, height } = plane;
  const part = mesh(new T.BoxGeometry(width, height, 2), material);
  part.position.copy(a).addScaledVector(along, width / 2).addScaledVector(down, height / 2).addScaledVector(out, -1.2);
  part.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(along, new T.Vector3().crossVectors(out, along), out));
  return part;
}

/**
 * A gabled roof over a block. The ridge runs along x, or along y with `turned`.
 * `kind` is a list of tile tones or 'thatch'; `gable` the wall in the end.
 */
export function roof(x0, y0, x1, y1, z, rise, { kind = TILES.red, gable, over = 0.08, seed = 1, turned = false, trim = timber('#6d4a33'), tile } = {}) {
  const rng = seeded(seed);
  const spot = turned ? (u, v, h) => at(v, u, h) : at;
  const [u0, u1, v0, v1] = turned ? [y0, y1, x0, x1] : [x0, x1, y0, y1];
  const middle = (v0 + v1) / 2;
  const drop = (over / ((v1 - v0) / 2)) * rise;
  const [a, b] = [spot(u0 - over, middle, z + rise), spot(u1 + over, middle, z + rise)];
  const near = [spot(u0 - over, v1 + over, z - drop), spot(u1 + over, v1 + over, z - drop)];
  const far = [spot(u0 - over, v0 - over, z - drop), spot(u1 + over, v0 - over, z - drop)];
  const thatch = kind === 'thatch';
  const tones = thatch ? STRAW : kind;
  const parts = [];
  for (const [left, right, low] of [[a, b, near[0]], [b, a, far[1]]]) {
    const plane = frame(left, right, low);
    parts.push(deck(plane, trim), thatch ? thatched(plane, tones, rng) : tiled(plane, tones, rng, tile));
  }
  if (thatch) {
    const list = [];
    for (let i = 0; i < a.distanceTo(b) * 9; i++) {
      const place = a.clone().lerp(b, rng()).add(new T.Vector3(0, 3.6 + rng() * 1.6, 0));
      const lean = new T.Vector3(...(turned ? [rng.range(-1, 1), 0, 0] : [0, 0, rng.range(-1, 1)]));
      list.push({ matrix: stance(place, new T.Vector3(rng.range(-0.12, 0.12), rise > 38 ? 0.55 : 0.4, rng.range(-0.12, 0.12)).add(lean.multiplyScalar(1.2)).negate(), [1, 1, 1]), color: shadeOf(rng, [STRAW[1], STRAW[3], STRAW[5]], 0.18) });
    }
    parts.push(swarm(new T.CylinderGeometry(0.4, 0.45, 9, 4).translate(0, 4.5, 0), plain('#ffffff', { rough: 0.95 }), list));
    for (const t of [0.12, 0.37, 0.63, 0.88]) {
      const mid = a.clone().lerp(b, t).add(new T.Vector3(0, 5, 0));
      for (const side of [-1, 1]) {
        const way = turned ? new T.Vector3(side * 8, -8.5 * rise / 44, 0) : new T.Vector3(0, -8.5 * rise / 44, side * 8);
        parts.push(pole(mid.clone().addScaledVector(way, -0.3).add(new T.Vector3(0, 1, 0)), mid.clone().add(way).add(new T.Vector3(0, 1, 0)), 0.8, timber('#8a6242')));
      }
    }
  } else {
    const caps = Math.round(a.distanceTo(b) / 8);
    for (let i = 0; i < caps; i++) {
      const cap = pole(a.clone().lerp(b, (i - 0.08) / caps), a.clone().lerp(b, (i + 1.08) / caps), 2.9, clay(rng.pick(tones)), 2.5, 12);
      cap.position.y += 0.4;
      parts.push(cap);
    }
  }
  if (gable) {
    for (const u of [u0, u1]) parts.push(sheetOf(u === u1 !== turned ? [spot(u, v1, z), spot(u, v0, z), spot(u, middle, z + rise)] : [spot(u, v0, z), spot(u, v1, z), spot(u, middle, z + rise)], gable));
  }
  const inset = spot(-1.2 / TILE, 0, -1.8 / LIFT);
  for (const low of [near[1], far[1]]) parts.push(beam(b.clone().add(inset), low.clone().add(inset), 1.6, 4.2, trim, { side: new T.Vector3(...(turned ? [0, 0, 1] : [1, 0, 0])) }));
  if (turned) for (const low of [near[1], far[1]]) parts.push(beam(b.clone().add(inset), low.clone().add(inset), 4.2, 1.6, trim));
  return parts;
}

/** A pointed roof on a round building. */
export function coneRoof(x, y, radius, z, rise, tones, seed = 1) {
  const rng = seeded(seed);
  const top = at(x, y, z + rise);
  const [r, h] = [radius * TILE, rise * LIFT];
  const rows = Math.round(Math.hypot(r, h) / 6.6);
  const list = [];
  for (let row = 0; row < rows; row++) {
    const t = (row + 0.05) / rows;
    const around = Math.max(6, Math.round((2 * Math.PI * r * (t + 0.8 / rows)) / 6.6));
    for (let i = 0; i < around; i++) {
      const angle = ((i + (row % 2) / 2) / around) * Math.PI * 2;
      const flat = new T.Vector3(Math.cos(angle), 0, Math.sin(angle));
      const down = flat.clone().multiplyScalar(r).add(new T.Vector3(0, -h, 0)).normalize();
      const out = flat.clone().multiplyScalar(h).add(new T.Vector3(0, r, 0)).normalize();
      const up = down.clone().negate().addScaledVector(out, -0.13);
      const face = out.clone().addScaledVector(up, -out.dot(up) / up.lengthSq()).normalize();
      up.normalize();
      const place = top.clone().addScaledVector(flat, r * t).add(new T.Vector3(0, -h * t, 0)).addScaledVector(out, 0.4);
      const width = Math.min(1, (2 * Math.PI * r * (t + 0.6 / rows)) / around / 6.6);
      list.push({ matrix: new T.Matrix4().makeBasis(new T.Vector3().crossVectors(up, face).multiplyScalar(width), up, face).setPosition(place), color: shadeOf(rng, tones, 0.13) });
    }
  }
  const core = mesh(new T.ConeGeometry(r - 0.8, h - 1, 40), plain(tones[3], { rough: 0.95 }));
  core.position.copy(at(x, y, z)).add(new T.Vector3(0, h / 2 - 0.6, 0));
  return [core, swarm(tileShape(6.4, 9.4, 1.4, true), surface('clay_plaster', '#ffffff', { size: 40, depth: 1.1, hue: 0, bump: 0.7, rough: 0.8 }), list)];
}
