/** Simple solids in tile coordinates: blocks, beams, drums, turned profiles and swarms of small copies.
   cut: A flat piece cut out of a plane. `points` are pairs; it stands upright and looks to z. */
import * as T from 'three';
import { LIFT, TILE, at } from './tile.mjs';

export const mesh = (geometry, material) => {
  const part = new T.Mesh(geometry, material);
  part.castShadow = part.receiveShadow = true;
  return part;
};

export function roundedBox(width, height, depth, bevel = 0.5, segments = 1) {
  const b = Math.min(bevel, width / 2.2, height / 2.2, depth / 2.2);
  const outline = new T.Shape();
  const [w, h] = [width / 2 - b, height / 2 - b];
  outline.moveTo(-w, -h).lineTo(w, -h).lineTo(w, h).lineTo(-w, h).closePath();
  const geometry = new T.ExtrudeGeometry(outline, { depth: depth - 2 * b, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelSegments: segments });
  geometry.translate(0, 0, -(depth - 2 * b) / 2);
  return geometry;
}

export function block(x0, y0, x1, y1, z0, z1, material, bevel = 0) {
  const [w, h, d] = [(x1 - x0) * TILE, (z1 - z0) * LIFT, (y1 - y0) * TILE];
  const geometry = bevel ? roundedBox(w, h, d, bevel) : new T.BoxGeometry(w, h, d);
  geometry.translate(...at((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2).toArray());
  return mesh(geometry, material);
}

const basis = (from, to, side = new T.Vector3(0, 1, 0)) => {
  const along = new T.Vector3().subVectors(to, from).normalize();
  const across = new T.Vector3().crossVectors(along, side);
  if (across.lengthSq() < 1e-5) across.set(1, 0, 0);
  across.normalize();
  return new T.Matrix4().makeBasis(across, along, new T.Vector3().crossVectors(across, along));
};

const between = (part, from, to, side) => {
  part.quaternion.setFromRotationMatrix(basis(from, to, side));
  part.position.lerpVectors(from, to, 0.5);
  return part;
};

export const beam = (from, to, width, depth, material, { side, bevel = 0.4 } = {}) =>
  between(mesh(roundedBox(width, from.distanceTo(to), depth, bevel), material), from, to, side);

export const pole = (from, to, radius, material, thin = radius, segments = 10) =>
  between(mesh(new T.CylinderGeometry(thin, radius, from.distanceTo(to), segments), material), from, to);

export function drum(x, y, z0, z1, bottom, top, material, segments = 40, open = false) {
  const part = mesh(new T.CylinderGeometry(top * TILE, bottom * TILE, (z1 - z0) * LIFT, segments, 1, open), material);
  part.position.copy(at(x, y, (z0 + z1) / 2));
  return part;
}

export function turned(profile, material, segments = 36, smooth = 6) {
  const curve = new T.SplineCurve(profile.map(([r, h]) => new T.Vector2(r, h)));
  const points = smooth ? curve.getPoints(profile.length * smooth) : profile.map(([r, h]) => new T.Vector2(r, h));
  return mesh(new T.LatheGeometry(points.map((p) => new T.Vector2(Math.max(0, p.x), p.y)), segments), material);
}

export const ball = (radius, material, detail = 3) => mesh(new T.IcosahedronGeometry(radius, detail), material);

export const tube = (points, radius, material, closed = false) =>
  mesh(new T.TubeGeometry(new T.CatmullRomCurve3(points, closed), points.length * 6, radius, 8, closed), material);

export function cut(points, thickness, material, bevel = 0) {
  const outline = new T.Shape(points.map(([x, y]) => new T.Vector2(x, y)));
  return mesh(new T.ExtrudeGeometry(outline, { depth: thickness, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2 }), material);
}

export function sheetOf(points, material) {
  const vertices = [];
  for (let i = 1; i < points.length - 1; i++) vertices.push(points[0], points[i], points[i + 1]);
  const geometry = new T.BufferGeometry().setFromPoints(vertices);
  geometry.computeVertexNormals();
  return mesh(geometry, material);
}

export function swarm(geometry, material, list) {
  const part = new T.InstancedMesh(geometry, material, list.length);
  list.forEach(({ matrix, color }, i) => {
    part.setMatrixAt(i, matrix);
    part.setColorAt(i, color ?? new T.Color('#fff'));
  });
  part.castShadow = part.receiveShadow = true;
  part.frustumCulled = false;
  return part;
}

const UP = new T.Vector3(0, 1, 0);
export function stance(position, direction = UP, size = [1, 1, 1], spin = 0) {
  const turn = new T.Quaternion().setFromUnitVectors(UP, direction.clone().normalize());
  if (spin) turn.multiply(new T.Quaternion().setFromAxisAngle(UP, spin));
  return new T.Matrix4().compose(position, turn, new T.Vector3(...(Array.isArray(size) ? size : [size, size, size])));
}

export const shadeOf = (rng, tones, spread = 0.14) => new T.Color(rng.pick(tones)).multiplyScalar(rng.range(1 - spread, 1 + spread));
