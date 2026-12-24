/**
 * Map tiles in 3D. One tile is 96 x 48 units on the screen: x runs to the lower
 * right, y to the lower left, z up. A point one z higher is one unit higher on
 * the screen, so heights read the same here and in the Dart code.
 */
import * as T from 'three';

export { seeded } from './random.mjs';

/** Length of a tile's side in the 3D world. */
export const TILE = 48 * Math.SQRT2;
/** World height of one unit on the screen, seen from 30 degrees above. */
export const LIFT = 1 / Math.cos(Math.PI / 6);

/** A point of the map in the 3D world. */
export const at = (x, y, z = 0) => new T.Vector3(x * TILE, z * LIFT, y * TILE);

/** Puts parts, lists of parts and gaps into one group. */
export function group(...parts) {
  const all = new T.Group();
  parts.flat(9).forEach((part) => part && all.add(part));
  return all;
}

/** Moves a drawing to a tile, with a turn around the upright axis and a size. */
export function put(object, x, y, { z = 0, turn = 0, size = 1 } = {}) {
  const holder = new T.Group();
  holder.add(object);
  holder.position.copy(at(x, y, z));
  holder.rotation.y = turn;
  holder.scale.setScalar(size);
  return holder;
}
