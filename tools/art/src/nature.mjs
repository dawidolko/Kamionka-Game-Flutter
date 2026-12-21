/** Trees, stones and the decorations a player can buy. */
import { INK, block, cone, cylinder, darken, disc, ellipse, groundShadow, inked, iso, lighten, line, mix, path, seeded, wallLeft } from './iso.mjs';
import { COPPER, MOSS, SLATE, STONE, TIMBER, WHEAT, planks, shingles, stone, thatch } from './materials.mjs';
import { blossom, tuft } from './buildings.mjs';

const mid = iso(0.5, 0.5);
const [MX, MY] = mid;
const shadow = (rx = 24, ry = 10, dx = 7) => ellipse(MX + dx, MY + 2, rx, ry, '#2c3320', 'opacity="0.28" filter="url(#soft)"');

/** A crown of leaves built from overlapping lobes with lit tops. */
function crown(lobes, color, seed, dots) {
  const rng = seeded(seed);
  let art = lobes.map(([x, y, r]) => ellipse(x, y, r + 1.3, r * 0.94 + 1.3, INK, 'opacity="0.8"')).join('');
  art += lobes.map(([x, y, r]) => ellipse(x, y, r, r * 0.94, darken(color, 0.2))).join('');
  art += lobes.map(([x, y, r]) => ellipse(x - r * 0.14, y - r * 0.18, r * 0.8, r * 0.72, color)).join('');
  art += lobes.map(([x, y, r]) => ellipse(x - r * 0.28, y - r * 0.36, r * 0.48, r * 0.38, lighten(color, 0.32), 'opacity="0.85"')).join('');
  for (const [x, y, r] of lobes) {
    for (let i = 0; i < r * 0.9; i++) {
      const a = rng() * Math.PI * 2;
      const d = Math.sqrt(rng()) * r * 0.88;
      const px = x + Math.cos(a) * d;
      const py = y + Math.sin(a) * d * 0.9;
      art += `<path d="M${px.toFixed(1)} ${py.toFixed(1)} q2 -2.400 4 0" stroke="${py < y ? lighten(color, 0.5) : darken(color, 0.4)}" stroke-width="1.200" fill="none" opacity="0.6"/>`;
      if (dots && rng() < 0.3) art += ellipse(px, py, 2.6, 2.6, dots, inked(0.7, 0.6)) + ellipse(px - 0.8, py - 0.8, 0.8, 0.8, '#fff', 'opacity="0.8"');
    }
  }
  return art;
}

const trunk = (h, w = 7, color = TIMBER) => path(`M${MX - w / 2 - 3} ${MY + 2} q3 -4 3 -${h} h${w} q0 ${h - 6} 4 ${h} q-6 3 -${w + 7} 0z`, color, inked(1.4)) + path(`M${MX - 1} ${MY - 2} q1 -${h / 2} 0 -${h - 6}`, 'none', `stroke="${darken(color, 0.4)}" stroke-width="1.200" opacity="0.6"`);

const lobes = (list) => list.map(([x, y, r]) => [MX + x, MY + y, r]);

export const nature = {
  oak: (c = '#6f8f3c') => shadow(30, 12) + trunk(30, 9) + crown(lobes([[-18, -46, 17], [17, -44, 18], [0, -36, 17], [-9, -64, 17], [11, -66, 16], [0, -52, 18]]), c, 4),
  birch: (c = '#9bb04a') => shadow(20, 8) + trunk(40, 5, '#efe9da') + [10, 18, 27, 35].map((y) => path(`M${MX - 2} ${MY - y} h4`, 'none', `stroke="${INK}" stroke-width="1.400" opacity="0.7"`)).join('') + crown(lobes([[-8, -52, 13], [9, -50, 13], [0, -64, 14], [-4, -80, 11], [5, -78, 10]]), c, 5),
  pine: (c = '#4d7350') => shadow(20, 9) + trunk(14, 6) + [[0, 26, 27], [17, 22, 24], [33, 17, 22], [48, 11, 19]].map(([up, w, h], i) => path(`M${MX} ${MY - 10 - up - h} L${MX + w} ${MY - 10 - up} q-${w / 3} 5 -${w * 0.66} 1 q-${w / 3} 5 -${w * 0.66} 0 q-${w / 3} 3 -${w * 0.68} -1 z`, i % 2 ? lighten(c, 0.08) : c, inked(1.4)) + path(`M${MX - 1} ${MY - 13 - up - h + 5} l-${w * 0.55} ${h - 5} q${w * 0.2} 2 ${w * 0.4} 0z`, lighten(c, 0.28), 'opacity="0.55"')).join(''),
  bush: (c = '#83a046') => shadow(18, 7, 4) + crown(lobes([[-9, -7, 9], [9, -7, 9], [0, -13, 10]]), c, 6),
  berryBush: () => shadow(18, 7, 4) + crown(lobes([[-9, -7, 9], [9, -7, 9], [0, -13, 10]]), '#6f8f3c', 7, '#c8473d'),
  boulder: () => shadow(22, 8, 4) + path(`M${MX - 20} ${MY + 3} q-5 -14 6 -20 l12 -6 q12 0 18 10 q8 10 3 17 q-20 7 -39 -1z`, '#b9b3a4', inked(1.6)) + path(`M${MX - 14} ${MY - 14} l11 -7 q9 0 13 6 q-10 6 -24 1z`, '#ddd6c2') + path(`M${MX + 8} ${MY - 13} q9 8 7 17`, 'none', inked(1.1, 0.45)) + tuft(0.12, 0.7, 0) + ellipse(MX - 9, MY - 6, 6, 3, MOSS, 'opacity="0.7"'),
  pebbles: () => [[-12, 0, 6], [2, 4, 5], [11, -3, 7], [-1, -6, 4]].map(([x, y, r]) => ellipse(MX + x + 1, MY + y + 2, r, r * 0.5, '#2c3320', 'opacity="0.25"') + ellipse(MX + x, MY + y - 1, r, r * 0.7, '#c7bfab', inked(1.1)) + ellipse(MX + x - r * 0.25, MY + y - 1 - r * 0.25, r * 0.5, r * 0.25, '#ece5d2')).join(''),
  grassA: (c = MOSS) => tuft(0.4, 0.5, 0, 1.1, c) + tuft(0.62, 0.52, 0, 0.8, c),
  grassB: (c = MOSS) => tuft(0.5, 0.5, 0, 1.4, c),
  meadow: (c = MOSS) => tuft(0.35, 0.5, 0, 0.9, c) + tuft(0.6, 0.45, 0, 1, c) + blossom(0.35, 0.48, 9, '#f6efe0', 2.6) + blossom(0.62, 0.42, 10, '#e2b045', 2.4) + blossom(0.5, 0.6, 7, '#8d6bb8', 2.4),
  stump: () => shadow(16, 6, 3) + cylinder(0.5, 0.5, 0.17, 0, 13, { skin: planks(TIMBER, 5, 5), top: '#dfb77e' }) + ellipse(MX, MY - 13, 6, 3, 'none', inked(0.9, 0.5)),
};

export const decor = {
  flowers: () => disc(0.5, 0.5, 0, 0.43, '#8a6a4a', inked(1.2, 0.5)) + disc(0.5, 0.5, 2, 0.38, '#6f8f3c') +
    [[0.3, 0.35, '#d9574a'], [0.55, 0.25, '#f3c14b'], [0.75, 0.4, '#e98fb0'], [0.25, 0.6, '#f6efe0'], [0.5, 0.5, '#8d6bb8'], [0.72, 0.65, '#d9574a'], [0.45, 0.75, '#f3c14b'], [0.62, 0.82, '#e98fb0']].map(([x, y, c], i) => tuft(x, y, 0, 0.9) + blossom(x, y, 9 + (i % 3) * 2, c, 3.6)).join(''),
  path: () => [[0.25, 0.25, 0.2], [0.66, 0.24, 0.19], [0.24, 0.66, 0.19], [0.68, 0.68, 0.21], [0.46, 0.46, 0.1], [0.9, 0.46, 0.09], [0.46, 0.9, 0.09], [0.05, 0.47, 0.07], [0.47, 0.05, 0.07]].map(([x, y, r], i) => disc(x + 0.02, y + 0.02, -1.5, r, '#5a5340', 'opacity="0.55"') + disc(x, y, 0, r, [STONE, '#c9bd9f', '#e2d8bd'][i % 3], inked(1, 0.6)) + disc(x - 0.03, y - 0.03, 0.6, r * 0.55, '#f3ecd6', 'opacity="0.5"')).join(''),
  linden: () => shadow(26, 10) + trunk(26, 7) + crown(lobes([[-14, -38, 14], [14, -37, 14], [0, -32, 14], [-7, -53, 14], [8, -55, 13], [0, -44, 15]]), '#8fae48', 8, '#f0dc83'),
  apple: () => shadow(26, 10) + trunk(22, 7) + crown(lobes([[-14, -33, 14], [14, -32, 14], [0, -28, 13], [-6, -47, 14], [8, -48, 13], [0, -38, 14]]), '#6f9a45', 9, '#d23f36'),
  wall: () => groundShadow(0.02, 0.32, 0.98, 0.68, 0.14, 0.22) + block(0, 0.34, 1, 0.66, 0, 17, { left: stone(STONE, 61, 6), right: stone(STONE, 62, 6), top: '#ece2c6', ink: 1.3 }) + tuft(0.2, 0.74, 0, 0.7) + tuft(0.85, 0.72, 0, 0.6),
  bench: () => groundShadow(0.15, 0.35, 0.9, 0.7, 0.15, 0.22) + block(0.16, 0.5, 0.26, 0.68, 0, 9, { left: stone(STONE, 3, 5) }) + block(0.76, 0.5, 0.86, 0.68, 0, 9, { left: stone(STONE, 3, 5) }) + wallLeft(0.12, 0.92, 0.46, 11, 25, planks('#b9764a', 3, 60)) + block(0.12, 0.44, 0.92, 0.72, 9, 12, { left: planks('#b9764a', 3, 60), top: '#d09762', ink: 1.2 }),
  hay: () => groundShadow(0.2, 0.2, 0.8, 0.8, 0.2, 0.25) + cylinder(0.5, 0.5, 0.33, 0, 16, { skin: thatch(WHEAT, 5) }) + (() => { const id = 'M' + (MX - 23) + ' ' + (MY - 12) + ' q4 -30 23 -33 q19 3 23 33 q-23 13 -46 0z'; return path(id, WHEAT, inked(1.5)) + [-14, -7, 0, 7, 14].map((x) => path(`M${MX + x * 0.2} ${MY - 43} q${x * 0.9} 10 ${x} ${26 - Math.abs(x) * 0.2}`, 'none', `stroke="${x < 0 ? lighten(WHEAT, 0.5) : darken(WHEAT, 0.3)}" stroke-width="1.700" opacity="0.8"`)).join(''); })(),
  scarecrow: () => shadow(14, 6, 4) + line([[MX, MY], [MX, MY - 46]], 4, TIMBER, 1) + line([[MX - 21, MY - 32], [MX + 21, MY - 34]], 3.6, TIMBER, 1) + path(`M${MX - 17} ${MY - 37} l34 -2 l1 8 l-9 1 l3 18 q-12 5 -22 1 l2 -18 l-9 0z`, '#c8473d', inked(1.4)) + path(`M${MX - 6} ${MY - 38} l1 27 M${MX + 5} ${MY - 38} l0 26 M${MX - 11} ${MY - 22} l22 -1`, 'none', 'stroke="#f3c14b" stroke-width="1.300" opacity="0.7"') + [[-20, -32], [20, -34]].map(([x, y]) => path(`M${MX + x} ${MY + y} l${Math.sign(x) * 6} -3 M${MX + x} ${MY + y} l${Math.sign(x) * 7} 1 M${MX + x} ${MY + y} l${Math.sign(x) * 5} 5`, 'none', `stroke="${WHEAT}" stroke-width="1.800" stroke-linecap="round"`)).join('') + ellipse(MX, MY - 46, 9, 9.5, '#ecd9a6', inked(1.4)) + path(`M${MX - 15} ${MY - 51} q15 5 30 -1 q-5 -4 -8 -4 l-3 -12 q-6 -3 -10 1 l-2 11 q-5 1 -7 5z`, '#7a5a3e', inked(1.4)) + `<circle cx="${MX - 3}" cy="${MY - 46}" r="1.300" fill="${INK}"/><circle cx="${MX + 3.5}" cy="${MY - 46}" r="1.300" fill="${INK}"/>` + path(`M${MX - 3} ${MY - 41} q3 2.500 6 0`, 'none', inked(1.2)),
  lantern: () => shadow(10, 5, 3) + block(0.4, 0.4, 0.6, 0.6, 0, 7, { left: stone(STONE, 3, 5), top: '#ece2c6', ink: 1.2 }) + line([[MX, MY - 6], [MX, MY - 44]], 4.4, '#3f4552', 1) + line([[MX - 1, MY - 8], [MX - 1, MY - 43]], 1.2, '#8f98a8', 0.9) + path(`M${MX - 8} ${MY - 45} h16 l-2 -17 h-12z`, '#ffdf8a', inked(1.5)) + ellipse(MX, MY - 52, 3.4, 5.4, '#f79b45') + ellipse(MX, MY - 50.500, 1.8, 3, '#fff6cf') + path(`M${MX - 9} ${MY - 61} h18 l-9 -9z`, '#3f4552', inked(1.4)) + ellipse(MX, MY - 71, 2, 2, COPPER, inked(0.8)),
  well: () => groundShadow(0.18, 0.18, 0.82, 0.82, 0.2, 0.25) + cylinder(0.5, 0.5, 0.33, 0, 19, { skin: stone(STONE, 71, 6), top: '#e6dcc0' }) + ellipse(MX, MY - 19, 16, 7.5, '#33465c', inked(1.2)) + ellipse(MX - 3, MY - 17, 9, 3, '#6fa3b5', 'opacity="0.8"') + line([iso(0.22, 0.78, 15), iso(0.22, 0.78, 52)], 4, TIMBER, 1) + line([iso(0.78, 0.22, 15), iso(0.78, 0.22, 52)], 4, TIMBER, 1) + line([iso(0.22, 0.78, 38), iso(0.78, 0.22, 38)], 4.5, darken(TIMBER, 0.2), 1) + line([[MX, MY - 38], [MX, MY - 26]], 1.4) + path(`M${MX - 5} ${MY - 27} h10 l-1.500 9 h-7z`, '#a06a40', inked(1.2)) + cone(0.5, 0.5, 0.42, 51, 24, shingles('#b4553a', 4, 7)),
  dovecote: () => shadow(16, 7, 4) + line([[MX, MY], [MX, MY - 30]], 7, darken(TIMBER, 0.1), 1) + cylinder(0.5, 0.5, 0.25, 28, 62, { skin: (w, h) => planks('#f1e4c6', 3, 6)(w, h) + [[0.3, 0.32], [0.62, 0.32], [0.46, 0.6]].map(([x, y]) => `<path d="M${w * x - 3} ${h * y + 4} v-4 q3 -5 6 0 v4z" fill="#3f2a2e"/><path d="M${w * x - 4} ${h * y + 4.500} h8" stroke="${TIMBER}" stroke-width="1.600"/>`).join('') }) + cone(0.5, 0.5, 0.32, 61, 26, shingles('#5f9e8c', 4, 7)) + path(`M${MX + 12} ${MY - 72} q2 -6 6 -4 l4 -3 l-1 4 q2 6 -5 6z`, '#fbf7ec', inked(1)) + path(`M${MX - 16} ${MY - 2} q2 -6 6 -4 l4 -3 l-1 4 q2 6 -5 6z`, '#d8dde4', inked(1)),
  fountain: () => groundShadow(0.15, 0.15, 1.85, 1.85, 0.2, 0.25) + cylinder(1, 1, 0.66, 0, 15, { skin: stone(STONE, 81, 7), top: '#ece2c6' }) + ellipse(...iso(1, 1, 15), 53, 25, '#6fb3c0', inked(1.3)) + ellipse(...iso(1, 1, 14), 40, 17, '#93cdd2', 'opacity="0.7"') + cylinder(1, 1, 0.13, 12, 44, { skin: stone(STONE, 82, 7) }) + cylinder(1, 1, 0.34, 42, 50, { skin: stone(STONE, 83, 8), top: '#ece2c6', taper: 1.12 }) + ellipse(...iso(1, 1, 50), 22, 10, '#93cdd2', inked(1)) + cylinder(1, 1, 0.07, 48, 62, { skin: () => `<rect width="40" height="40" fill="${COPPER}"/>`, top: lighten(COPPER, 0.3) }) + (() => { const [x, y] = iso(1, 1); return [-1, 1].map((s) => path(`M${x} ${y - 66} q${s * 16} -12 ${s * 24} 20`, 'none', 'stroke="#d9f1f2" stroke-width="3" stroke-linecap="round" opacity="0.9"') + path(`M${x + s * 26} ${y - 46} q${s * 12} 6 ${s * 14} 30`, 'none', 'stroke="#d9f1f2" stroke-width="2.600" stroke-linecap="round" opacity="0.8"')).join('') + path(`M${x} ${y - 50} v-22`, 'none', 'stroke="#d9f1f2" stroke-width="3" stroke-linecap="round"') + ellipse(x, y - 73, 3, 3, '#f2fcfb'); })(),
  statue: () => shadow(16, 7, 4) + block(0.26, 0.26, 0.74, 0.74, 0, 10, { left: stone(STONE, 91, 5), top: '#ece2c6' }) + block(0.33, 0.33, 0.67, 0.67, 10, 27, { left: (w, h) => `<rect width="${w}" height="${h}" fill="#d9cdb0"/><rect x="4" y="4" width="${w - 8}" height="8" fill="${COPPER}"/>`, top: '#ece2c6' }) + (() => { const c = '#8fb3a4'; const y = MY - 26; return path(`M${MX - 8} ${y} l2 -20 q-3 -12 6 -14 q9 2 7 14 l2 20z`, c, inked(1.5)) + ellipse(MX, y - 40, 6, 6.500, c, inked(1.4)) + path(`M${MX - 8} ${y - 43} q8 -7 16 0 l-1 -4 q-7 -7 -14 0z`, darken(c, 0.25), inked(1.1)) + path(`M${MX + 4} ${y - 29} l13 -13`, 'none', `stroke="${c}" stroke-width="4.500" stroke-linecap="round"`) + line([[MX + 11, y - 24], [MX + 24, y - 58]], 2.8, darken(c, 0.2), 1) + path(`M${MX + 12} ${y - 58} q12 -10 24 6 q-13 -7 -24 -6z`, mix(c, SLATE, 0.4), inked(1.3)) + path(`M${MX - 4} ${y - 18} v14 M${MX - 5} ${y - 33} q2 8 0 12`, 'none', `stroke="${lighten(c, 0.5)}" stroke-width="1.500" opacity="0.8"`); })(),
};
