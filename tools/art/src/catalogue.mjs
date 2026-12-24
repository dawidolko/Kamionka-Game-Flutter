/** Every drawing by the name of its frame, with the box it is cut from. */
import { at, group } from './tile.mjs';
import { loadSurfaces, setWinter } from './surfaces.mjs';
import { FRONT, LAMP, handCamera, isoCamera, shoot } from './stage.mjs';
import { houses } from './houses.mjs';
import { millSails, workshops } from './workshops.mjs';
import { decor } from './decor.mjs';
import { nature } from './nature.mjs';
import { herd } from './animals.mjs';
import { crops, field } from './crops.mjs';
import { meadow } from './ground.mjs';
import { quarry } from './quarry.mjs';
import { wagon } from './wagon.mjs';
import { rocks } from './rocks.mjs';
import { items } from './goods.mjs';
import { signs } from './signs.mjs';
import { faces, groundOf } from './faces.mjs';

const named = (prefix, drawings, options) => Object.fromEntries(Object.entries(drawings).map(([id, make]) => [`${prefix}${id}`, { make, ...options }]));
const upright = { camera: (box) => isoCamera(box, 0.12, 0) };

const all = {
  ...named('b_', { ...houses, ...workshops, ...decor }, { box: [-150, -180, 370, 320] }),
  ...named('n_', nature, { box: [-140, -130, 330, 270], reach: 130 }),
  ...named('f_', field, { box: [-110, -30, 220, 150] }),
  ...named('c_', crops, { box: [-120, -60, 280, 190] }),
  ...named('a_', herd, { box: [-60, -60, 160, 90], reach: 90, focus: [0, 0, 10] }),
  a_sails: { make: millSails, box: [-66, -66, 132, 132], ...upright, reach: 90, focus: [0, 0, 0] },
  a_wagon: { make: wagon, box: [-110, -100, 300, 230], reach: 150, focus: [1, 0.7, 20] },
  ...Object.fromEntries([1, 2, 3].map((stage) => [`q_quarry${stage}`, { make: () => quarry(stage), box: [-500, -360, 1080, 790], reach: 520, focus: [3.6, 3.6, 60], map: 4096 }])),
  ...named('rock_', rocks, { hand: {}, pixels: 144 }),
  ...named('item_', items, { hand: {}, pixels: 112 }),
  ...named('ui_', signs, { hand: {}, pixels: 112 }),
  ui_store: { make: signs.store, hand: { rise: Math.PI / 6, turn: Math.PI / 4 }, pixels: 112 },
  ...named('face_', faces, { hand: { rise: 0.08, turn: 0.3, box: [-27.5, -47.5, 55, 55] }, pixels: 176, from: FRONT, wants: ['color'] }),
  g_meadow: { make: meadow, box: [-288, 0, 576, 288], reach: 420, focus: [3, 3, 0], map: 4096, wants: ['color'], samples: 120 },
};

export const names = () => Object.keys(all);
export const open = (slugs) => loadSurfaces(slugs, '/.cache/surfaces/');

/** Takes the pictures of a drawing; `a+b` puts b into the picture of a. */
export function draw(name, more = {}) {
  const [first, ...others] = name.split('+');
  const { make, camera, focus, hand, pixels, ...options } = { ...all[first], ...more };
  setWinter(more.winter);
  if (hand) {
    const thing = group(make());
    const { side, ...view } = handCamera(thing, hand);
    const wide = Math.round(pixels * (more.scale ?? 2) / 2);
    return { ...shoot(thing, { depth: 0.42, from: LAMP, ...options, ...view, size: [wide, wide], reach: side, focus: at(0, 0, side / 3) }), box: [0, 0, pixels, pixels], ground: first.startsWith('face_') ? groundOf(first.slice(5)) : null };
  }
  if (camera) options.camera = camera(options.box);
  if (focus) options.focus = at(...focus);
  return { ...shoot(group(make(), others.map((id) => all[id].make())), options), box: options.box };
}
