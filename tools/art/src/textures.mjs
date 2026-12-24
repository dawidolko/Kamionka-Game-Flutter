/** Flat pieces for the interface: painted boards that tile, slate for the rock face, and the wall of the pit. */
import * as T from 'three';
import { group, seeded } from './tile.mjs';
import { mesh, pole, roundedBox, shadeOf } from './shapes.mjs';
import { noise3, rough3, skin } from './blob.mjs';
import { barrel, stone } from './props.mjs';
import { lay } from './goods.mjs';
import { chalk, iron, plain, surface, timber } from './surfaces.mjs';

/** Painted planks, 480 x 160, that go on without a seam to all sides. */
export function boards(tone) {
  const rng = seeded(5);
  const [wide, tall, rows] = [480, 160, 4];
  const high = tall / rows;
  const parts = [];
  for (let row = 0; row < rows; row++) {
    const shade = `#${shadeOf(rng, [tone], 0.07).getHexString()}`;
    for (const dy of [-tall, 0, tall]) parts.push(mesh(roundedBox(wide * 3, high - 1, 8, 1.8, 2).translate(0, row * high + high / 2 + dy, 0), surface('oak_veneer_01', shade, { size: 160, depth: 1.5, hue: 0, bump: 1.6, rough: 0.7, turned: true })));
  }
  return group(parts, mesh(new T.PlaneGeometry(wide * 3, tall * 3).translate(0, 0, -4), plain('#1c2c40')));
}

/** Smooth slate, 256 x 256, behind the stones of the rock face. */
export const slate = () => group(mesh(new T.PlaneGeometry(1024, 1024), surface('rock_face', '#7b8b97', { size: 256, depth: 0.42, hue: 0, bump: 0.7 })));

/** The wall of the pit with its beds of rock, held by timber. */
export function pit() {
  const [wide, high] = [800, 500];
  const beds = [[60, '#8a6a4c'], [150, '#b7a98a'], [240, '#a98362'], [350, '#978f80'], [999, '#7d8088']].map(([y, tone]) => [y, new T.Color(tone)]);
  const body = (x, y, z) => {
    const row = Math.floor(y / 34);
    const shift = noise3(row * 3.7, 2, 1, 5) * 40;
    const column = Math.floor((x + shift) / 58);
    const [u, v] = [(x + shift) / 58 - column, y / 34 - row];
    const seam = Math.min(u, 1 - u) < 0.05 || Math.min(v, 1 - v) < 0.08 ? 5 : 0;
    return z - 12 - noise3(column * 5.3 + 0.5, row * 7.1 + 0.5, 4, 9) * 11 - noise3(x / 120, y / 120, 3, 4) * 22 + seam + rough3(x / 22, y / 22, 1, 7, 3) * 6;
  };
  const tint = (x, y) => beds.find(([depth]) => high - y + noise3(x / 60, y / 40, 1, 7) * 22 < depth)[1].clone().multiplyScalar(0.9 + noise3(Math.floor(x / 58), Math.floor(y / 34), 2, 6) * 0.12);
  const wall = skin(body, [-wide / 2 - 30, -20, -40], [wide / 2 + 30, high + 30, 66], 4, surface('marble_cliff_03', '#ffffff', { size: 200, depth: 0.7, hue: 0.1, bump: 1.3, colors: true }), tint);
  const wood = timber('#8a5d3c');
  const props = [-330, 330].map((x) => [pole(new T.Vector3(x, -10, 66), new T.Vector3(x - Math.sign(x) * 8, high - 40, 60), 17, wood, 14, 18), pole(new T.Vector3(x - Math.sign(x) * 6, high - 150, 62), new T.Vector3(x - Math.sign(x) * 110, high - 48, 58), 9, wood, 9, 14)]);
  const beamOver = pole(new T.Vector3(-430, high - 38, 60), new T.Vector3(430, high - 30, 60), 17, wood, 17, 18);
  const lamps = [-262, 262].map((x) => group(pole(new T.Vector3(x, high - 40, 74), new T.Vector3(x, high - 92, 74), 1.2, iron()), lay(mesh(new T.CylinderGeometry(9, 11, 5, 20), iron('#3f444b')), x, high - 94, 74), lay(mesh(new T.CylinderGeometry(9, 9, 24, 20), plain('#ffe3a0', { rough: 0.2, glow: '#ffd07a' })), x, high - 108, 74), lay(mesh(new T.CylinderGeometry(11, 11, 4, 20), iron('#3f444b')), x, high - 122, 74)));
  const rubble = Array.from({ length: 60 }, (_, i) => { const rng = seeded(i + 3); const r = rng.range(9, 26); const part = stone(r, i, chalk(rng.pick(['#b7a98a', '#978f80', '#a98362'])), { step: r / 7 }); part.position.set(rng.range(-wide / 2, wide / 2), rng.range(-6, 14), rng.range(66, 110)); return part; });
  return group(wall, props, beamOver, lamps, rubble, lay(barrel(0, 0, { tall: 62, radius: 0.4 }), -368, 0, 120));
}
