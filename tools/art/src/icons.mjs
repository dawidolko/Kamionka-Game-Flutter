/** Goods and signs of the interface, drawn in a 64 x 64 box. */
import { INK, darken, ellipse, inked, lighten, line, path, poly } from './iso.mjs';
import { COPPER, STONE, TIMBER, WHEAT } from './materials.mjs';
import { plants } from './crops.mjs';
import { goat, hen, sheep } from './buildings.mjs';
import { rocks } from './rocks.mjs';

const OUT = inked(2, 0.9);
const big = (drawing, x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})">${drawing}</g>`;
const rng = Object.assign(() => 0.6, { range: (a, b) => (a + b) / 2 });

const cube = (x, y, w, h, d, c) => poly([[x, y], [x + w, y + w / 2], [x + w, y + w / 2 + h], [x, y + h]], c, OUT) + poly([[x + w, y + w / 2], [x + w + d, y + w / 2 - d / 2], [x + w + d, y + w / 2 - d / 2 + h], [x + w, y + w / 2 + h]], darken(c, 0.28), OUT) + poly([[x, y], [x + d, y - d / 2], [x + w + d, y + w / 2 - d / 2], [x + w, y + w / 2]], lighten(c, 0.45), OUT);
const ingot = (x, y, c) => poly([[x, y], [x + 7, y - 11], [x + 33, y - 3], [x + 30, y + 13]], c, OUT) + poly([[x + 7, y - 11], [x + 16, y - 16], [x + 42, y - 8], [x + 33, y - 3]], lighten(c, 0.5), OUT) + poly([[x + 33, y - 3], [x + 42, y - 8], [x + 43, y + 7], [x + 30, y + 13]], darken(c, 0.3), OUT);

const goods = {
  block: () => cube(8, 28, 24, 22, 24, STONE) + line([[13, 39], [27, 46]], 1.6, INK, 0.35),
  brick: () => cube(6, 40, 22, 10, 14, '#b5573c') + cube(24, 32, 20, 10, 14, '#c4694a') + cube(12, 24, 22, 10, 14, '#bd6243'),
  lime: () => path('M14 56 q-8 -20 5 -32 l-3 -9 q15 -8 31 0 l-4 9 q13 12 5 32 q-17 7 -34 0z', '#efe6d0', OUT) + path('M20 24 q12 6 23 0', 'none', inked(2.4)) + ellipse(31, 14, 14, 5, '#ffffff', inked(1.6)) + path('M24 38 h14 M31 32 v13', 'none', 'stroke="#3f5f94" stroke-width="3" stroke-linecap="round"'),
  ironBar: () => ingot(5, 44, '#8a93a5') + ingot(14, 28, '#a3acbd'),
  copperBar: () => ingot(5, 44, '#c06a38') + ingot(14, 28, '#d9834c'),
  stoneware: () => path('M20 58 q-16 -18 -2 -34 q4 -4 3 -11 h22 q-1 7 3 11 q14 16 -2 34 q-12 5 -24 0z', '#d5d0c2', OUT) + path('M12 34 q20 9 40 0 M13 44 q19 9 38 0', 'none', 'stroke="#2f4f8a" stroke-width="3"') + [18, 27, 36, 45].map((x, i) => ellipse(x + 0.5, 41 + (i % 3 ? 1.6 : 0), 2.8, 2.8, '#2f4f8a')).join('') + ellipse(32, 13, 12, 4, '#6f6a60', inked(1.8)) + path('M45 20 q14 0 10 13 q-2 6 -7 8', 'none', 'stroke="#3b2a2e" stroke-width="7.500" stroke-linecap="round"') + path('M45 20 q14 0 10 13 q-2 6 -7 8', 'none', 'stroke="#d5d0c2" stroke-width="4" stroke-linecap="round"') + path('M19 30 q2 -5 5 -8', 'none', 'stroke="#fff" stroke-width="3" stroke-linecap="round" opacity="0.8"'),
  wheat: () => big(plants.wheat.ripe(rng), 24, 60, 1.35) + big(plants.wheat.ripe(rng), 40, 62, 1.35) + path('M20 50 q12 5 24 0', 'none', 'stroke="#c8473d" stroke-width="4" stroke-linecap="round"'),
  potato: () => ellipse(24, 38, 17, 13, '#c9995c', OUT) + ellipse(42, 44, 15, 11, '#d9ab6c', OUT) + ellipse(20, 32, 7, 3.4, '#eac78e') + ellipse(40, 39, 6, 2.6, '#f3d8a5') + [[28, 42], [18, 42], [45, 47], [37, 48]].map(([x, y]) => ellipse(x, y, 1.6, 1, darken('#c9995c', 0.45))).join(''),
  cabbage: () => big(plants.cabbage.ripe(rng), 32, 52, 2.5),
  flax: () => big(plants.flax.ripe(rng), 32, 60, 1.9),
  sunflower: () => big(plants.sunflower.ripe(rng), 32, 74, 1.55),
  beet: () => big(plants.beet.ripe(rng), 32, 52, 2.4),
  pumpkin: () => big(plants.pumpkin.ripe(rng), 32, 54, 2.2),
  lavender: () => big(plants.lavender.ripe(rng), 32, 60, 1.75) + path('M26 49 q6 3 12 0', 'none', 'stroke="#c8473d" stroke-width="3.500" stroke-linecap="round"'),
  egg: () => ellipse(24, 39, 12, 15, '#f1dcc0', OUT) + ellipse(41, 43, 11, 14, '#fbf3e2', OUT) + ellipse(20, 32, 4, 5, '#fff8ea') + ellipse(37, 36, 3.6, 4.6, '#ffffff'),
  milk: () => path('M20 58 q-3 -22 3 -29 l1 -14 h16 l1 14 q6 7 3 29 q-12 4 -24 0z', '#e6eef2', OUT) + path('M21 57 q-2 -14 1 -22 h20 q3 8 1 22 q-11 3 -22 0z', '#ffffff') + path('M22 10 h20 v7 h-20z', '#4f86a0', OUT) + path('M25 38 v13', 'none', 'stroke="#c4dbe6" stroke-width="3" stroke-linecap="round"'),
  wool: () => ellipse(31, 38, 21, 19, '#f3e9d6', OUT) + path('M14 32 q18 -14 34 0 M12 40 q20 -12 38 2 M17 50 q12 -18 28 -28 M26 56 q14 -10 22 -26', 'none', 'stroke="#c9b592" stroke-width="2.600" stroke-linecap="round"') + line([[50, 10], [20, 58]], 3.4, TIMBER, 1) + ellipse(51, 9, 3.4, 3.4, COPPER, inked(1.4)),
  honey: () => path('M15 56 q-4 -14 0 -30 h34 q4 16 0 30 q-17 5 -34 0z', '#f0a52e', OUT) + path('M18 53 q-2 -12 0 -24 h8 q-3 12 0 25z', '#ffd06a') + path('M13 18 h38 v8 h-38z', '#f6efe0', OUT) + path('M13 18 q19 -12 38 0z', '#d9574a', OUT) + path('M25 38 h14 v11 h-14z', '#fbf3dc', inked(1.4)) + path('M32 40 l4 2 v4 l-4 2 l-4 -2 v-4z', '#f0a52e', inked(1)),
  flour: () => path('M15 57 q-7 -19 4 -31 l-4 -10 q17 -7 34 0 l-4 10 q11 12 4 31 q-17 6 -34 0z', '#e6d3a8', OUT) + path('M19 26 q13 6 26 0', 'none', inked(2.4)) + big(plants.wheat.ripe(rng), 32, 56, 0.95),
  oil: () => path('M22 58 q-3 -20 2 -27 q3 -5 2 -14 h12 q-1 9 2 14 q5 7 2 27 q-10 4 -20 0z', '#e2b93a', OUT) + path('M25 55 q-1 -14 2 -22', 'none', 'stroke="#fff0a8" stroke-width="3.500" stroke-linecap="round"') + path('M27 9 h10 v9 h-10z', TIMBER, OUT) + ellipse(33, 44, 7, 7, '#f6c637', inked(1.2)) + ellipse(33, 44, 3, 3, '#6b4229'),
  bread: () => path('M6 42 q-2 -20 26 -22 q29 2 27 22 q-1 10 -8 11 h-37 q-7 -1 -8 -11z', '#c98140', OUT) + path('M10 38 q2 -13 22 -14 q12 0 18 5 q-20 0 -40 9z', '#eab36e') + path('M20 25 l5 13 M31 23 l4 13 M42 25 l3 12', 'none', 'stroke="#fbe3b6" stroke-width="4" stroke-linecap="round"'),
  pie: () => path('M7 38 h50 l-6 16 q-19 5 -38 0z', '#b9b0a0', OUT) + path('M5 38 q2 -17 27 -17 q25 0 27 17 q-27 9 -54 0z', '#e0a052', OUT) + path('M18 25 l10 15 M32 22 l0 19 M46 25 l-10 15 M12 33 q20 8 40 0', 'none', 'stroke="#f9d596" stroke-width="3.600"') + ellipse(32, 31, 5, 3, '#e8792e'),
  cheese: () => path('M6 40 L40 18 q16 4 18 18 v16 L6 54z', '#f2c14b', OUT) + path('M6 40 L58 36 v16 L6 54z', '#e2a733', OUT) + path('M8 39 L40 20 q12 3 15 14z', '#fbdc85') + [[20, 47, 4], [38, 44, 5], [50, 47, 2.6], [38, 28, 3]].map(([x, y, r]) => ellipse(x, y, r, r * 0.8, '#c78a22', inked(1.2))).join(''),
  linen: () => path('M9 40 q0 -11 8 -13 l34 -9 v24 l-33 13 q-9 -2 -9 -15z', '#efe2c4', OUT) + ellipse(17, 41, 8, 14, '#d9c69e', OUT) + ellipse(17, 41, 4, 8, '#f6ecd2', inked(1.4)) + path('M27 28 v22 M35 25 v22 M43 22 v22', 'none', 'stroke="#6f97d6" stroke-width="2.600"'),
  blanket: () => path('M10 16 h44 v36 h-44z', '#c8473d', OUT) + path('M10 24 h44 M10 44 h44', 'none', 'stroke="#f3e3b8" stroke-width="4"') + path('M14 34 l6 -6 l6 6 l6 -6 l6 6 l6 -6 l6 6', 'none', 'stroke="#f3c14b" stroke-width="3.400" stroke-linejoin="round"') + [13, 20, 27, 34, 41, 48].map((x) => line([[x + 1, 52], [x + 1, 58]], 2, '#c8473d', 1)).join(''),
};

const signs = {
  coin: () => ellipse(33, 35, 25, 25, darken(COPPER, 0.4), OUT) + ellipse(31, 32, 25, 25, '#c9713c', OUT) + ellipse(31, 32, 19, 19, '#e39a5f', inked(1.4, 0.6)) + path('M20 38 L31 20 L42 38 M25 38 l6 -10 l6 10z', '#9c4f28', inked(1.6, 0.8)) + path('M13 24 q6 -11 17 -12', 'none', 'stroke="#ffe0bd" stroke-width="3.400" stroke-linecap="round"'),
  energy: () => path('M33 5 q20 18 17 36 q-3 18 -19 18 q-17 -1 -18 -18 q0 -11 9 -19 q0 9 6 10 q7 -10 5 -27z', '#ec7a2f', OUT) + path('M32 25 q11 11 9 21 q-2 9 -10 9 q-9 -1 -9 -10 q0 -6 4 -9 q1 5 4 5 q4 -6 2 -16z', '#ffd35a'),
  cheer: () => path('M32 57 q-27 -17 -26 -34 q2 -14 14 -14 q9 0 12 9 q3 -9 12 -9 q12 0 14 14 q1 17 -26 34z', '#a8583a', OUT) + path('M32 50 q-20 -14 -20 -26 q1 -9 9 -9 q8 0 11 11 q3 -11 11 -11 q8 0 9 9 q0 12 -20 26z', 'none', 'stroke="#fdf4e0" stroke-width="2.800" stroke-dasharray="1 5" stroke-linecap="round"') + [0, 72, 144, 216, 288].map((a) => `<g transform="translate(32 32) rotate(${a})">${ellipse(0, -5, 3, 4, '#fdf4e0')}</g>`).join('') + ellipse(32, 32, 3, 3, '#f3c14b'),
  charm: () => [0, 60, 120, 180, 240, 300].map((a) => `<g transform="translate(32 32) rotate(${a})">${ellipse(0, -15, 9, 12, a % 120 ? '#e98fb0' : '#f3aec6', OUT)}</g>`).join('') + ellipse(32, 32, 9, 9, '#f3c14b', OUT),
  xp: () => poly(Array.from({ length: 10 }, (_, i) => { const r = i % 2 ? 12 : 27; const a = (i * Math.PI) / 5 - Math.PI / 2; return [32 + Math.cos(a) * r, 34 + Math.sin(a) * r]; }), '#f3b92e', inked(2.4, 0.9)) + path('M22 28 q4 -7 9 -9', 'none', 'stroke="#fff3c0" stroke-width="3" stroke-linecap="round"'),
  renown: () => path('M12 12 q-10 44 20 46 q30 -2 20 -46 l-11 2 q7 31 -9 33 q-16 -2 -9 -33z', '#8a93a5', OUT) + path('M15 16 q-6 34 14 38', 'none', 'stroke="#d5dbe6" stroke-width="3" stroke-linecap="round"') + [[17, 20], [16, 32], [21, 44], [47, 20], [48, 32], [43, 44]].map(([x, y]) => ellipse(x, y, 2.4, 2.4, INK)).join(''),
  quarry: () => line([[14, 56], [42, 20]], 9, INK, 0.9) + line([[14, 56], [42, 20]], 6, '#a06a40', 1) + path('M16 13 q24 -14 42 14 l-3 14 q-9 -17 -21 -20 q-12 -3 -21 1z', '#97a1b3', OUT) + path('M20 13 q19 -8 33 11', 'none', 'stroke="#e3e9f2" stroke-width="3" stroke-linecap="round"'),
  build: () => line([[16, 56], [38, 26]], 10, INK, 0.9) + line([[16, 56], [38, 26]], 7, '#a06a40', 1) + path('M22 20 L34 6 L58 26 L48 40z', '#8a93a5', OUT) + path('M26 20 L35 10 L52 24', 'none', 'stroke="#e3e9f2" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"'),
  store: () => path('M8 30 L32 10 L56 30 V56 H8z', '#a4623f', OUT) + path('M3 32 L32 7 L61 32', 'none', `stroke="${INK}" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"`) + path('M3 32 L32 7 L61 32', 'none', `stroke="${WHEAT}" stroke-width="4.500" stroke-linecap="round" stroke-linejoin="round"`) + path('M20 36 h24 v20 h-24z', '#6b3f2c', inked(1.6)) + path('M20 36 l24 20 M44 36 l-24 20', 'none', 'stroke="#f0dcae" stroke-width="2.800"'),
  orders: () => path('M12 12 h36 q6 0 6 6 v30 q0 8 -8 8 h-30 q6 -2 6 -8 v-30 q0 -6 -10 -6z', '#fbf0d2', OUT) + path('M12 12 q-7 1 -6 8 h12 v-3 q0 -5 -6 -5z', '#e2cf9f', OUT) + [22, 30, 38].map((y) => line([[28, y], [48, y]], 3, '#a38a62', 1)).join('') + ellipse(44, 47, 7, 7, '#c8473d', inked(1.6)),
  people: () => ellipse(44, 24, 9, 10, '#e3b48c', OUT) + path('M29 56 q0 -20 15 -20 q15 0 15 20z', '#3f5f94', OUT) + ellipse(23, 23, 11, 12, '#f0c9a0', OUT) + path('M5 58 q0 -23 18 -23 q18 0 18 23z', '#c8473d', OUT) + path('M12 22 q-1 -13 11 -13 q13 0 11 13 q-10 -7 -22 0z', '#8a5a3c', OUT),
  league: () => path('M16 8 h32 q2 24 -10 31 v8 h8 v9 h-28 v-9 h8 v-8 q-12 -7 -10 -31z', '#e39a5f', OUT) + path('M16 13 h-10 q0 15 12 17 M48 13 h10 q0 15 -12 17', 'none', `stroke="${INK}" stroke-width="7"`) + path('M16 13 h-10 q0 15 12 17 M48 13 h10 q0 15 -12 17', 'none', 'stroke="#e39a5f" stroke-width="3.500"') + path('M22 13 q0 14 5 20', 'none', 'stroke="#ffe0bd" stroke-width="3.400" stroke-linecap="round"') + path('M18 47 h28 v9 h-28z', '#6b4a3c', OUT),
  quests: () => line([[14, 58], [14, 8]], 5, INK, 0.9) + line([[14, 58], [14, 8]], 2.6, '#a06a40', 1) + path('M15 9 q12 -6 20 0 q9 6 20 0 v28 q-11 6 -20 0 q-9 -6 -20 0z', '#c8473d', OUT) + poly(Array.from({ length: 10 }, (_, i) => { const r = i % 2 ? 4.5 : 10; const a = (i * Math.PI) / 5 - Math.PI / 2; return [35 + Math.cos(a) * r, 24 + Math.sin(a) * r]; }), '#ffd766'),
  water: () => path('M18 26 h28 l-3 28 q-11 4 -22 0z', '#4f86a0', OUT) + path('M22 26 q2 -16 12 -16 q9 0 10 16', 'none', `stroke="${INK}" stroke-width="6"`) + path('M22 26 q2 -16 12 -16 q9 0 10 16', 'none', 'stroke="#8fb9cb" stroke-width="3"') + path('M19 40 L5 26', 'none', `stroke="${INK}" stroke-width="8"`) + path('M19 40 L5 26', 'none', 'stroke="#6fa3b9" stroke-width="4.500"') + [[4, 38], [10, 44], [3, 48]].map(([x, y]) => ellipse(x, y, 2, 3, '#7cc3dc')).join('') + path('M24 32 l-1 17', 'none', 'stroke="#c4e2ee" stroke-width="3" stroke-linecap="round"'),
  harvest: () => path('M44 6 q-32 -2 -34 28 q14 -16 32 -12 q14 4 14 -4 q0 -10 -12 -12z', '#aeb7c6', OUT) + path('M40 11 q-20 1 -26 15', 'none', 'stroke="#eef2f7" stroke-width="3" stroke-linecap="round"') + line([[50, 24], [42, 58]], 10, INK, 0.9) + line([[50, 24], [42, 58]], 6.5, '#a06a40', 1),
  gift: () => path('M10 28 h44 v28 h-44z', '#3f5f94', OUT) + path('M6 20 h52 v11 h-52z', '#5a7fb8', OUT) + path('M27 20 h10 v36 h-10z', '#f3c14b', inked(1.6)) + path('M32 20 q-18 -2 -14 -11 q6 -6 14 11 q8 -17 14 -11 q4 9 -14 11z', '#f3c14b', OUT),
  polish: () => path('M8 40 q14 -14 26 -8 l18 -20 l6 6 l-18 20 q4 14 -12 20z', '#d9b27a', OUT) + path('M8 40 l20 18 M14 35 l20 18 M21 32 l16 15', 'none', inked(1.6, 0.6)) + path('M50 40 l2 6 l6 2 l-6 2 l-2 6 l-2 -6 l-6 -2 l6 -2z', '#ffe08a', inked(1.2, 0.7)),
  time: () => ellipse(32, 32, 25, 25, '#fbf0d2', inked(3.4, 0.9)) + path('M32 16 v17 l11 7', 'none', `stroke="${INK}" stroke-width="4.500" stroke-linecap="round" stroke-linejoin="round"`),
  hen: () => big(hen(0, 0), 33, 58, 2.3),
  goat: () => big(goat(0, 0), 30, 56, 1.45),
  sheep: () => big(sheep(0, 0), 30, 54, 1.75),
};

const raw = Object.fromEntries(['rubble', 'gravel', 'clay', 'flint', 'limestone', 'ironOre', 'copperOre', 'agate', 'amethyst'].map((id) => [id, () => rocks[id]()]));

export const icons = { ...Object.fromEntries(Object.entries({ ...raw, ...goods }).map(([id, draw]) => [`item_${id}`, draw])), ...Object.fromEntries(Object.entries(signs).map(([id, draw]) => [`ui_${id}`, draw])) };
