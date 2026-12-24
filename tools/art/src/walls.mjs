/**
 * What makes a wall a house: windows, doors, timber frames, chimneys, awnings.
 * A side is 'l' for a wall that looks to the lower left (it lies at one y) and
 * 'r' for one that looks to the lower right (it lies at one x). `u` runs along it.
 */
import * as T from 'three';
import { TILE, at } from './tile.mjs';
import { block, cut, drum, mesh, sheetOf } from './shapes.mjs';
import { brick, cloth, dressed, glass, iron, paint, plain, timber } from './surfaces.mjs';

export const spot = (side, wall, u, z, out = 0) => (side === 'l' ? at(u, wall + out / TILE, z) : at(wall + out / TILE, u, z));

/** A board on a wall from u0 to u1 and z0 to z1, standing out by `depth`. */
export function board(side, wall, u0, u1, z0, z1, depth, material, from = 0, bevel = 0.35) {
  const [near, far] = [wall + from / TILE, wall + (from + depth) / TILE];
  return side === 'l' ? block(u0, near, u1, far, z0, z1, material, bevel) : block(near, u0, far, u1, z0, z1, material, bevel);
}

/** A beam that lies in a wall between two spots of it. */
export function strut(side, wall, [u0, z0], [u1, z1], width, material, depth = 1.6) {
  const [a, b] = [spot(side, wall, u0, z0), spot(side, wall, u1, z1)];
  const long = a.distanceTo(b);
  const part = mesh(new T.BoxGeometry(width, long, depth * 2), material);
  const along = new T.Vector3().subVectors(b, a).normalize();
  const out = side === 'l' ? new T.Vector3(0, 0, 1) : new T.Vector3(1, 0, 0);
  part.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(new T.Vector3().crossVectors(along, out), along, out));
  part.position.lerpVectors(a, b, 0.5);
  return part;
}

/** A frame of beams over a wall: posts at `posts`, rails at `rails`, braces between pairs of spots. */
export function frame(side, wall, u0, u1, z0, z1, { posts = [], rails = [], braces = [], material = timber(), width = 3.6 } = {}) {
  const edge = width / 2 / TILE;
  const parts = [];
  for (const u of [u0 + edge, u1 - edge, ...posts]) parts.push(strut(side, wall, [u, z0], [u, z1], width, material));
  for (const z of [z0 + width / 2, z1 - width / 2, ...rails]) parts.push(strut(side, wall, [u0, z], [u1, z], width, material, 1.8));
  for (const [a, b] of braces) parts.push(strut(side, wall, a, b, width * 0.8, material, 1.4));
  return parts;
}

export function windowIn(side, wall, u, z, { wide = 0.19, tall = 13, shutters, frameTone = '#f3ecdc', sill = true, box } = {}) {
  const white = paint(frameTone, 0.65);
  const [a, b, t] = [u - wide / 2, u + wide / 2, 0.022];
  const parts = [
    board(side, wall, a, b, z, z + tall, 0.5, glass(), 0, 0),
    board(side, wall, a - t, a + t * 0.4, z - 0.8, z + tall + 1, 1.7, white),
    board(side, wall, b - t * 0.4, b + t, z - 0.8, z + tall + 1, 1.7, white),
    board(side, wall, a - t, b + t, z + tall - 0.4, z + tall + 1.5, 1.8, white),
    board(side, wall, u - 0.009, u + 0.009, z, z + tall, 1.1, white),
    board(side, wall, a, b, z + tall * 0.54, z + tall * 0.54 + 1.1, 1.1, white),
  ];
  if (sill) parts.push(board(side, wall, a - 0.045, b + 0.045, z - 2.2, z - 0.2, 3.2, white));
  if (shutters) {
    const leaf = paint(shutters, 0.7);
    for (const [p, q] of [[a - t - wide * 0.52, a - t - 0.008], [b + t + 0.008, b + t + wide * 0.52]]) {
      parts.push(board(side, wall, p, q, z - 1, z + tall + 1, 1.2, leaf));
      for (const k of [0.16, 0.5, 0.84]) parts.push(board(side, wall, p + 0.01, q - 0.01, z - 1 + (tall + 2) * k - 1, z - 1 + (tall + 2) * k + 1, 1.8, leaf));
    }
  }
  if (box) parts.push(board(side, wall, a - 0.03, b + 0.03, z - 5.5, z - 2, 5, timber('#8a5c3c')));
  return parts;
}

export function door(side, wall, u, { wide = 0.24, tall = 24, tone = '#3f6396', step = true, arch = false, post = timber('#6d4a33') } = {}) {
  const [a, b] = [u - wide / 2, u + wide / 2];
  const leaf = paint(tone, 0.6);
  const parts = [board(side, wall, a, b, 0, tall, 0.8, leaf, 0, 0)];
  const slats = 4;
  for (let i = 0; i < slats; i++) parts.push(board(side, wall, a + (wide * i) / slats + 0.004, a + (wide * (i + 1)) / slats - 0.004, 1, tall, 1.3, leaf, 0.2, 0.3));
  for (const z of [tall * 0.2, tall * 0.72]) parts.push(board(side, wall, a + 0.012, b - 0.06, z, z + 1.6, 1.9, iron('#4b5058')));
  parts.push(board(side, wall, b - 0.05, b - 0.025, tall * 0.45, tall * 0.45 + 2.4, 2.6, iron('#c9a24f')));
  parts.push(board(side, wall, a - 0.05, a, 0, tall + 1, 2.4, post), board(side, wall, b, b + 0.05, 0, tall + 1, 2.4, post), board(side, wall, a - 0.07, b + 0.07, tall, tall + 3.6, 3, post));
  if (step) parts.push(board(side, wall, a - 0.06, b + 0.06, 0, 2.2, 8, dressed()));
  if (arch) parts.push(board(side, wall, a - 0.03, b + 0.03, tall + 3.6, tall + 5, 5, post));
  return parts;
}

/** Barn doors: two leaves of boards with light braces across. */
export function gate(side, wall, u, wide, tall, tone, light = '#e9dcc0') {
  const [a, b] = [u - wide / 2, u + wide / 2];
  const [leaf, bar] = [timber(tone), paint(light, 0.75)];
  const parts = [board(side, wall, a, b, 0, tall, 1, leaf, 0, 0)];
  for (const [p, q] of [[a, u - 0.006], [u + 0.006, b]]) {
    parts.push(board(side, wall, p, p + 0.05, 0.5, tall, 1.9, bar), board(side, wall, q - 0.05, q, 0.5, tall, 1.9, bar));
    for (const z of [0.5, tall / 2 - 1.4, tall - 2.8]) parts.push(board(side, wall, p, q, z, z + 2.8, 1.9, bar));
    parts.push(strut(side, wall, [p + 0.04, 2], [q - 0.04, tall / 2 - 1], 2.2, bar, 1.5), strut(side, wall, [q - 0.04, tall / 2 + 1], [p + 0.04, tall - 2], 2.2, bar, 1.5));
  }
  return parts;
}

/** A dark opening with a frame around it. */
export function opening(side, wall, u, z, wide, tall, rim, { round = true } = {}) {
  const out = side === 'l' ? 0 : Math.PI / 2;
  const w = (wide * TILE) / 2;
  const h = tall * 1.1547;
  const shape = (k) => {
    const points = [[-w - k, 0], [w + k, 0], [w + k, round ? h - w : h + k]];
    if (round) for (let i = 1; i < 12; i++) points.push([Math.cos((i / 12) * Math.PI) * (w + k), h - w + Math.sin((i / 12) * Math.PI) * (w + k)]);
    points.push([-w - k, round ? h - w : h + k]);
    return points;
  };
  return [[2.4, 1.6, rim], [0, 2, plain('#2b2220', { rough: 1, bare: true })]].map(([k, depth, material]) => {
    const part = cut(shape(k), depth, material);
    part.rotation.y = out;
    part.position.copy(spot(side, wall, u, z));
    return part;
  });
}

/** A chimney with a cap and a pot. */
export function chimney(x, y, z, tall, material = brick(), size = 0.2) {
  const s = size / 2;
  return [
    block(x - s, y - s, x + s, y + s, z, z + tall, material),
    block(x - s - 0.03, y - s - 0.03, x + s + 0.03, y + s + 0.03, z + tall - 5, z + tall, dressed('#c9bda2'), 0.8),
    drum(x, y, z + tall, z + tall + 5, 0.052, 0.045, brick('#a65a40'), 16),
    drum(x, y, z + tall + 5, z + tall + 5.2, 0.034, 0.034, plain('#1f1a1a', { bare: true }), 16),
  ];
}

/** A striped cloth roof over a stall. */
export function awning(u0, u1, wall, z, deep, drop, tones) {
  const parts = [];
  const stripes = 9;
  for (let i = 0; i < stripes; i++) {
    const [p, q] = [u0 + ((u1 - u0) * i) / stripes, u0 + ((u1 - u0) * (i + 1)) / stripes];
    const material = cloth(tones[i % 2]);
    parts.push(sheetOf([at(p, wall, z), at(p, wall + deep, z - drop), at(q, wall + deep, z - drop), at(q, wall, z)], material));
    parts.push(sheetOf([at(p, wall + deep, z - drop), at(p, wall + deep, z - drop - 4), at((p + q) / 2, wall + deep, z - drop - 5.6), at(q, wall + deep, z - drop - 4), at(q, wall + deep, z - drop)], material));
  }
  return parts;
}
