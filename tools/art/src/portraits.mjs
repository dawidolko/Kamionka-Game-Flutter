/** Faces of the neighbours, 96 x 96, put together from the balance table. */
import { INK, darken, ellipse, inked, lighten, path, poly, seeded } from './iso.mjs';
import { WHEAT } from './materials.mjs';

const OUT = inked(2.2, 0.9);
const WOMEN = new Set(['hania', 'jagna', 'lena', 'olga', 'mira', 'zuza', 'nela', 'ada', 'basia', 'daria', 'gaja', 'iga']);
const SKIN = ['#f3cfa8', '#e9bd92', '#d9a377', '#f7dcc0', '#c98d63', '#a9704c'];
const HAIR = ['#5a3a2c', '#8a5a3c', '#c98f4e', '#e2b963', '#3a2c33', '#a34a2e', '#b9b4ac'];
const CLOTH = { gardener: '#6f8f3c', miller: '#cbb68a', weaver: '#8a5b7c', quarrier: '#6b7588', beekeeper: '#e2a63a', woodman: '#a8473a', baker: '#e8d9ba', shepherd: '#5f9e8c', smith: '#4b5264' };
const BACK = { gardener: '#cfe0a0', miller: '#f3dfae', weaver: '#e6cbdc', quarrier: '#cdd6e2', beekeeper: '#fbe3a4', woodman: '#c4d9b0', baker: '#f6d6ae', shepherd: '#c2e0d6', smith: '#e6c3ac' };

const hats = {
  gardener: () => path('M12 40 q36 -14 72 0 q-6 7 -14 6 q-22 -8 -44 0 q-9 1 -14 -6z', WHEAT, OUT) + path('M28 37 q2 -21 20 -21 q18 0 20 21 q-20 -7 -40 0z', lighten(WHEAT, 0.2), OUT) + path('M28 36 q20 -8 40 0 l0 -5 q-20 -7 -40 0z', '#c8473d', inked(1.4)),
  miller: () => path('M26 38 q-4 -24 22 -24 q27 0 22 24 q-22 -9 -44 0z', '#f6efe0', OUT) + path('M25 38 q23 -10 46 0 l0 6 q-23 -9 -46 0z', '#d9cbab', OUT),
  weaver: () => path('M22 50 q-3 -36 26 -36 q29 0 26 36 q-6 -20 -26 -22 q-20 2 -26 22z', '#c8473d', OUT) + [[34, 22], [48, 18], [62, 22], [27, 34], [69, 34]].map(([x, y]) => ellipse(x, y, 2.6, 2.6, '#fbf0d2')).join(''),
  quarrier: () => path('M24 40 q-2 -27 24 -27 q26 0 24 27 q-24 -8 -48 0z', '#d9a23a', OUT) + path('M20 40 q28 -10 56 0 l-2 6 q-26 -9 -52 0z', '#b9822a', OUT) + ellipse(48, 25, 6, 6, '#fff3c0', inked(1.8)),
  beekeeper: () => path('M10 38 q38 -13 76 0 q-10 8 -38 5 q-28 3 -38 -5z', '#f3e3b8', OUT) + path('M29 34 q2 -18 19 -18 q17 0 19 18 q-19 -6 -38 0z', '#fbf3dc', OUT),
  woodman: () => path('M25 40 q-2 -26 23 -26 q25 0 23 26 q-23 -9 -46 0z', '#a8473a', OUT) + path('M24 41 q24 -11 48 0 l0 -8 q-24 -10 -48 0z', '#6b2f2a', OUT) + ellipse(48, 13, 5, 5, '#fbf0d2', inked(1.6)),
  baker: () => path('M28 38 v-12 q-10 -10 2 -16 q8 -7 18 -3 q12 -4 19 4 q11 7 1 15 v12 q-20 -7 -40 0z', '#ffffff', OUT) + path('M28 38 q20 -7 40 0 v-7 q-20 -6 -40 0z', '#dfe6ea', inked(1.4)),
  shepherd: () => path('M16 38 q32 -12 64 0 q-4 7 -10 6 q-22 -7 -44 0 q-7 0 -10 -6z', '#6d7f52', OUT) + path('M29 35 l4 -18 q14 -6 28 0 l5 18 q-18 -7 -37 0z', '#82966a', OUT) + path('M62 28 q12 -12 12 -20 q-10 4 -14 18z', '#f6efe0', inked(1.4)),
  smith: () => path('M24 42 q-4 -28 24 -28 q28 0 24 28 q-5 -13 -24 -13 q-19 0 -24 13z', '#c8473d', OUT) + path('M70 36 q12 2 12 12 q-8 0 -13 -7z', '#a8362f', OUT) + path('M28 30 q20 -9 40 0', 'none', 'stroke="#fbf0d2" stroke-width="2.400" stroke-dasharray="1 6" stroke-linecap="round"'),
};

export function portrait({ id, trait }, index) {
  const rng = seeded(index * 977 + 13);
  const woman = WOMEN.has(id);
  const skin = SKIN[(index * 5) % SKIN.length];
  const hair = HAIR[(index * 3 + 1) % HAIR.length];
  const cloth = CLOTH[trait];
  const eye = rng.pick(['#3f5f94', '#4f6b3a', '#5a3a2c']);
  const back = woman && trait !== 'weaver'
    ? rng() < 0.5
      ? path('M22 44 q-6 28 2 38 h48 q8 -10 2 -38z', hair, OUT)
      : path('M20 46 q-8 14 0 30 q8 3 10 -2 l-2 -24z M76 46 q8 14 0 30 q-8 3 -10 -2 l2 -24z', hair, OUT) + ellipse(21, 68, 5, 3, '#c8473d', inked(1.4)) + ellipse(75, 68, 5, 3, '#c8473d', inked(1.4))
    : '';
  const beard = !woman && rng() < 0.6 ? path('M27 56 q0 24 21 26 q21 -2 21 -26 q-6 8 -13 6 q-8 -4 -16 0 q-8 2 -13 -6z', hair, OUT) : '';
  const moustache = !woman && !beard ? path('M38 63 q5 -5 10 -1 q5 -4 10 1 q-5 4 -10 1 q-5 3 -10 -1z', hair, inked(1.2)) : '';
  return `<clipPath id="p${id}"><circle cx="48" cy="48" r="46"/></clipPath><g clip-path="url(#p${id})"><rect width="96" height="96" fill="${BACK[trait]}"/>${ellipse(20, 20, 30, 16, '#fff', 'opacity="0.35"')}${path('M-2 78 q18 -14 40 -4 q26 -10 60 2 v24 h-100z', darken(BACK[trait], 0.14))}${back}` +
    path('M12 100 q0 -24 24 -26 h24 q24 2 24 26z', cloth, OUT) + poly([[38, 74], [48, 86], [58, 74]], lighten(cloth, 0.6), inked(1.6)) + path('M40 64 h16 v12 q-8 7 -16 0z', darken(skin, 0.16), inked(1.6)) +
    ellipse(25, 52, 5, 7, skin, OUT) + ellipse(71, 52, 5, 7, skin, OUT) +
    path('M26 46 q-1 -20 22 -20 q23 0 22 20 q1 27 -22 29 q-23 -2 -22 -29z', skin, OUT) + beard +
    ellipse(34, 60, 5, 3.4, '#e8826a', 'opacity="0.45"') + ellipse(62, 60, 5, 3.4, '#e8826a', 'opacity="0.45"') +
    [38, 58].map((x) => ellipse(x, 51, 4, 4.6, '#fffaf0', inked(1.1)) + ellipse(x + 0.6, 51.500, 2.6, 3.2, eye) + ellipse(x + 0.6, 51.500, 1.3, 1.7, INK) + ellipse(x - 0.4, 50, 0.9, 0.9, '#fff')).join('') +
    path(`M33 ${44 - (woman ? 1 : 0)} q5 -4 9 -1 M54 ${43 - (woman ? 1 : 0)} q5 -3 9 1`, 'none', `stroke="${darken(hair, 0.2)}" stroke-width="${woman ? 2 : 3}" stroke-linecap="round"`) +
    path('M48 52 q4 6 -1 8', 'none', `stroke="${darken(skin, 0.4)}" stroke-width="2" stroke-linecap="round"`) + moustache +
    path('M41 66 q7 6 14 0', woman ? '#c8584a' : 'none', `stroke="${INK}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"`) +
    (trait === 'weaver' ? '' : path('M26 46 q2 -14 22 -15 q20 1 22 15 l3 -4 q0 -20 -25 -20 q-25 0 -25 20z', hair, inked(1.4))) + hats[trait]() + '</g>' + `<circle cx="48" cy="48" r="45.500" fill="none" stroke="${INK}" stroke-width="2.600" stroke-opacity="0.85"/>`;
}
