/**
 * Soft bodies. A body is a list of balls, capsules and egg shapes that melt into
 * each other; it is cut into a mesh with the surface nets method. Used for
 * animals, faces, bread, sacks and stones.
 */
import * as T from 'three';
import { mesh } from './shapes.mjs';

const length = (x, y, z) => Math.sqrt(x * x + y * y + z * z);

/* Each part gives the distance from a point to its skin. */
export const orb = (x, y, z, r) => (px, py, pz) => length(px - x, py - y, pz - z) - r;
export const egg = (x, y, z, rx, ry, rz) => (px, py, pz) => {
  const [a, b, c] = [(px - x) / rx, (py - y) / ry, (pz - z) / rz];
  const k = length(a, b, c);
  const g = length(a / rx, b / ry, c / rz);
  return g < 1e-9 ? -Math.min(rx, ry, rz) : (k * (k - 1)) / g;
};
export const limb = ([ax, ay, az], [bx, by, bz], ra, rb = ra) => (px, py, pz) => {
  const [dx, dy, dz] = [bx - ax, by - ay, bz - az];
  const t = Math.min(1, Math.max(0, ((px - ax) * dx + (py - ay) * dy + (pz - az) * dz) / (dx * dx + dy * dy + dz * dz)));
  return length(px - ax - dx * t, py - ay - dy * t, pz - az - dz * t) - (ra + (rb - ra) * t);
};
export const slab = (x, y, z, w, h, d, r = 1) => (px, py, pz) => {
  const [a, b, c] = [Math.abs(px - x) - w + r, Math.abs(py - y) - h + r, Math.abs(pz - z) - d + r];
  return length(Math.max(a, 0), Math.max(b, 0), Math.max(c, 0)) + Math.min(Math.max(a, b, c), 0) - r;
};
/** Everything behind a plane, for facets. */
export const half = (nx, ny, nz, d) => {
  const l = length(nx, ny, nz);
  return (px, py, pz) => (px * nx + py * ny + pz * nz) / l - d;
};

const melt = (a, b, k) => {
  const h = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.min(a, b) - h * h * k * 0.25;
};
export const joined = (parts, k) => (x, y, z) => parts.reduce((d, part) => melt(d, part(x, y, z), k), 1e6);
export const common = (parts, k = 0.01) => (x, y, z) => -parts.reduce((d, part) => melt(d, -part(x, y, z), k), 1e6);
export const without = (body, hole, k = 0.5) => (x, y, z) => -melt(-body(x, y, z), hole(x, y, z), k);

/** Smooth value noise in space, -1 to 1. */
export function noise3(x, y, z, seed = 0) {
  const hash = (i, j, k) => {
    let h = Math.imul(i, 374761393) + Math.imul(j, 668265263) + Math.imul(k, 2147483647) + Math.imul(seed, 1274126177);
    h = Math.imul(h ^ (h >>> 13), 1103515245);
    return ((h ^ (h >>> 16)) >>> 0) / 2147483648 - 1;
  };
  const [i, j, k] = [Math.floor(x), Math.floor(y), Math.floor(z)];
  const ease = (t) => t * t * (3 - 2 * t);
  const [u, v, w] = [ease(x - i), ease(y - j), ease(z - k)];
  let sum = 0;
  for (let c = 0; c < 8; c++) {
    const [a, b, d] = [c & 1, (c >> 1) & 1, c >> 2];
    sum += hash(i + a, j + b, k + d) * (a ? u : 1 - u) * (b ? v : 1 - v) * (d ? w : 1 - w);
  }
  return sum;
}
export const rough3 = (x, y, z, seed, octaves = 3) => {
  let [sum, gain, scale] = [0, 0.5, 1];
  for (let i = 0; i < octaves; i++) {
    sum += noise3(x * scale, y * scale, z * scale, seed + i) * gain;
    gain /= 2;
    scale *= 2.03;
  }
  return sum;
};

/**
 * Cuts the skin of `body` out of the box from `low` to `high`. `tint` may give a
 * colour for each point; the material must then use vertex colours.
 */
export function skin(body, low, high, step, material, tint) {
  const count = low.map((v, i) => Math.ceil((high[i] - v) / step) + 1);
  const [nx, ny, nz] = count;
  const values = new Float32Array(nx * ny * nz);
  const index = (i, j, k) => i + nx * (j + ny * k);
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) values[index(i, j, k)] = body(low[0] + i * step, low[1] + j * step, low[2] + k * step);
  const names = new Int32Array(nx * ny * nz).fill(-1);
  const spots = [];
  const faces = [];
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let mask = 0;
    const corner = [];
    for (let c = 0; c < 8; c++) {
      corner[c] = values[index(i + (c & 1), j + ((c >> 1) & 1), k + (c >> 2))];
      if (corner[c] < 0) mask |= 1 << c;
    }
    if (mask === 0 || mask === 255) continue;
    const sum = [0, 0, 0];
    let hits = 0;
    for (let c = 0; c < 8; c++) for (const bit of [1, 2, 4]) {
      if (c & bit || (corner[c] < 0) === (corner[c | bit] < 0)) continue;
      const t = corner[c] / (corner[c] - corner[c | bit]);
      sum[0] += (c & 1) + (bit === 1 ? t : 0);
      sum[1] += ((c >> 1) & 1) + (bit === 2 ? t : 0);
      sum[2] += (c >> 2) + (bit === 4 ? t : 0);
      hits++;
    }
    names[index(i, j, k)] = spots.length / 3;
    spots.push(low[0] + (i + sum[0] / hits) * step, low[1] + (j + sum[1] / hits) * step, low[2] + (k + sum[2] / hits) * step);
  }
  const quad = (a, b, c, d, flip) => {
    if (a < 0 || b < 0 || c < 0 || d < 0) return;
    faces.push(...(flip ? [a, c, b, b, c, d] : [a, b, c, b, d, c]));
  };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const here = values[index(i, j, k)] < 0;
    if (here !== values[index(i + 1, j, k)] < 0) quad(names[index(i, j - 1, k - 1)], names[index(i, j, k - 1)], names[index(i, j - 1, k)], names[index(i, j, k)], !here);
    if (here !== values[index(i, j + 1, k)] < 0) quad(names[index(i - 1, j, k - 1)], names[index(i - 1, j, k)], names[index(i, j, k - 1)], names[index(i, j, k)], !here);
    if (here !== values[index(i, j, k + 1)] < 0) quad(names[index(i - 1, j - 1, k)], names[index(i, j - 1, k)], names[index(i - 1, j, k)], names[index(i, j, k)], !here);
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position', new T.Float32BufferAttribute(spots, 3));
  geometry.setIndex(faces);
  const [normals, colors] = [[], []];
  const e = step * 0.4;
  for (let i = 0; i < spots.length; i += 3) {
    const [x, y, z] = [spots[i], spots[i + 1], spots[i + 2]];
    const n = new T.Vector3(body(x + e, y, z) - body(x - e, y, z), body(x, y + e, z) - body(x, y - e, z), body(x, y, z + e) - body(x, y, z - e)).normalize();
    normals.push(n.x, n.y, n.z);
    if (tint) colors.push(...tint(x, y, z, n).toArray());
  }
  geometry.setAttribute('normal', new T.Float32BufferAttribute(normals, 3));
  if (tint) geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  return mesh(geometry, material);
}
