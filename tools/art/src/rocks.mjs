/** The pieces of the rock face, 64 x 64 units, each with its own outline so they differ without colour. */
import { INK, darken, ellipse, inked, lighten, line, path, poly } from './iso.mjs';

const OUT = inked(2.2, 0.9);
const facet = (d, fill, opacity = 1) => path(d, fill, `opacity="${opacity}"`);

/** A chunk with a lit upper left, a dark lower right and a soft edge. */
const chunk = (outline, base, facets) => path(outline, base, OUT) + facets + path(outline, 'none', OUT);

export const rocks = {
  rubble: () => chunk('M8 22 q2 -14 17 -16 l16 1 q15 3 16 17 l1 14 q-3 18 -18 20 l-18 0 q-15 -2 -16 -18z', '#a59c8c',
    facet('M10 22 q3 -12 15 -14 l14 1 q8 2 11 8 l-14 7 l-20 2z', '#cfc7b4') + facet('M10 24 l12 2 l-3 20 l-6 4 q-4 -6 -4 -14z', '#b9b0a0') + facet('M36 24 l16 -7 q4 6 4 12 l0 10 q-3 14 -14 17 l-9 -12z', '#857c72') + facet('M22 26 l14 -2 l-3 20 l-14 2z', '#aea593')) +
    line([[21, 27], [18, 46], [24, 56]], 1.6, INK, 0.5) + line([[36, 24], [33, 44], [42, 56]], 1.6, INK, 0.5) + line([[21, 27], [36, 24], [51, 17]], 1.6, INK, 0.5) + ellipse(22, 14, 6, 2, '#f1ead6', 'opacity="0.8"'),
  gravel: () => [[17, 17, 12, '#c9b48e'], [41, 15, 11, '#a8a294'], [31, 31, 12, '#ddcba6'], [50, 34, 10, '#b98f6a'], [13, 38, 10, '#98948c'], [30, 50, 11, '#b9a988'], [48, 52, 9, '#cfc6b2'], [13, 54, 7, '#c08d63']].map(([x, y, r, c]) => ellipse(x, y, r, r * 0.86, c, inked(2, 0.85)) + ellipse(x + r * 0.2, y + r * 0.25, r * 0.7, r * 0.5, darken(c, 0.25), 'opacity="0.55"') + ellipse(x - r * 0.25, y - r * 0.3, r * 0.5, r * 0.3, lighten(c, 0.6))).join(''),
  clay: () => chunk('M6 36 q-2 -14 9 -19 q4 -11 18 -10 q12 -2 17 8 q11 5 9 19 q3 14 -9 19 q-8 7 -20 4 q-14 3 -19 -6 q-6 -5 -5 -15z', '#c0694a',
    facet('M10 34 q0 -11 10 -15 q5 -9 15 -8 q8 0 12 6 q-14 2 -20 10 q-6 8 -17 7z', '#dd8f68') + facet('M57 34 q2 13 -9 18 q-8 6 -18 4 q14 -5 17 -14 q3 -8 10 -8z', '#964a37')) +
    path('M15 40 q9 5 18 -1 M27 24 q9 4 17 -2 M36 49 q8 0 12 -6', 'none', `stroke="${INK}" stroke-width="1.800" stroke-linecap="round" opacity="0.45"`) + ellipse(24, 16, 6, 2.4, '#f6bd9a', 'opacity="0.9"'),
  flint: () => chunk('M6 30 L18 8 L34 5 L52 14 L59 36 L46 57 L24 59 L9 47z', '#4b5264',
    facet('M18 8 L34 5 L30 24 L14 32 L6 30z', '#8b95ab') + facet('M34 5 L52 14 L44 30 L30 24z', '#6c768d') + facet('M14 32 L30 24 L34 44 L24 59 L9 47z', '#5d667c') + facet('M44 30 L52 14 L59 36 L46 57 L34 44z', '#343a4b') + facet('M30 24 L44 30 L34 44z', '#a9b4c8')) +
    line([[18, 8], [30, 24], [34, 44], [24, 59]], 1.5, INK, 0.55) + line([[30, 24], [44, 30], [34, 44]], 1.5, INK, 0.55) + line([[44, 30], [52, 14]], 1.5, INK, 0.55) + path('M15 22 L27 12', 'none', 'stroke="#e6edf7" stroke-width="2.400" stroke-linecap="round"'),
  limestone: () => chunk('M6 14 q0 -6 6 -7 l38 -1 q8 0 8 7 l1 36 q0 8 -7 9 l-39 1 q-7 0 -7 -8z', '#e6d8b4',
    facet('M8 15 q0 -6 6 -6 l36 -1 q6 0 6 5 l-6 6 l-36 1z', '#fbf3da') + facet('M50 19 l6 -6 l1 36 q0 7 -6 8 l-3 -8z', '#c3b18a') + facet('M10 50 l38 -2 l3 8 l-38 1 q-6 0 -6 -5z', '#cdbb93')) +
    path('M31 45 q-13 -1 -13 -12 q1 -10 12 -10 q9 1 9 9 q-1 7 -8 7 q-6 -1 -5 -6 q1 -4 5 -3', 'none', `stroke="#9c855a" stroke-width="2.800" stroke-linecap="round"`) + path('M20 28 l3 2 M24 23.500 l2 3 M31 22 l0 4 M38 26 l-3 3 M40 33 l-4 0 M37 40 l-3 -3 M29 44 l0 -4 M21 39 l3 -2', 'none', 'stroke="#9c855a" stroke-width="1.500"'),
  ironOre: () => chunk('M7 26 L16 9 L38 5 L56 17 L60 40 L46 57 L20 58 L6 44z', '#7a4638',
    facet('M16 9 L38 5 L34 20 L12 30 L7 26z', '#b0705a') + facet('M38 5 L56 17 L50 32 L34 20z', '#90564a') + facet('M50 32 L56 17 L60 40 L46 57 L38 44z', '#54302c')) +
    path('M9 35 L28 26 L47 35 L59 32 M8 45 L27 37 L42 47 L56 44', 'none', 'stroke="#3d3f4c" stroke-width="6" stroke-linejoin="round"') + path('M9 33 L28 24 L47 33 L58 30 M9 43 L27 35 L42 45 L54 42', 'none', 'stroke="#c9d0dc" stroke-width="2.600" stroke-linejoin="round" stroke-linecap="round"') + ellipse(22, 13, 5, 1.8, '#e3a68b', 'opacity="0.9"'),
  copperOre: () => chunk('M9 18 q6 -13 22 -13 q19 -1 25 13 q6 12 2 24 q-5 16 -24 17 q-20 2 -26 -13 q-5 -14 1 -28z', '#3f8175',
    facet('M12 20 q6 -11 19 -11 q12 -1 18 6 q-18 2 -24 14 q-8 4 -15 0z', '#76b8a4') + facet('M57 24 q4 10 0 19 q-6 12 -20 13 q14 -10 15 -22z', '#2a5a58')) +
    [[22, 32, 8], [40, 24, 7], [38, 44, 9], [18, 47, 5]].map(([x, y, r]) => path(`M${x - r} ${y} l${r * 0.5} ${-r * 0.8} l${r} ${-r * 0.1} l${r * 0.6} ${r * 0.8} l${-r * 0.5} ${r * 0.8} l${-r * 1.1} ${r * 0.1}z`, '#d9793d', inked(1.6, 0.85)) + path(`M${x - r * 0.5} ${y - r * 0.4} l${r * 0.7} ${-r * 0.2}`, 'none', 'stroke="#ffd0a0" stroke-width="2.200" stroke-linecap="round"')).join(''),
  agate: () => chunk('M7 32 q0 -20 17 -25 q22 -5 31 11 q8 17 -3 31 q-12 13 -30 9 q-15 -6 -15 -26z', '#8a6a5c', '') +
    [[25, 23, '#f1d9b2'], [21, 19, '#d77a4a'], [17.5, 15.5, '#f8ecd0'], [14, 12, '#c2543f'], [10.5, 8.5, '#f6d49a'], [6.5, 5, '#fbf6ea']].map(([rx, ry, c]) => path(`M${32 - rx} 32 q${rx * 0.1} ${-ry * 1.1} ${rx} ${-ry} q${rx * 0.95} ${ry * 0.1} ${rx} ${ry} q${-rx * 0.05} ${ry * 1.05} ${-rx} ${ry} q${-rx * 0.95} ${-ry * 0.05} ${-rx} ${-ry}z`, c, inked(0.9, 0.4))).join('') + path('M17 24 q5 -8 14 -9', 'none', 'stroke="#fff" stroke-width="3" stroke-linecap="round" opacity="0.8"'),
  amethyst: () => chunk('M8 44 q-2 10 9 13 q15 5 32 0 q9 -4 7 -14 q-8 -9 -24 -9 q-17 1 -24 10z', '#6f6675', facet('M12 45 q8 -7 20 -7 q13 0 20 6 q-18 5 -40 1z', '#938a99')) +
    [[18, 46, 8, 26, -18], [47, 46, 8, 24, 20], [32, 48, 11, 40, 0], [24, 50, 7, 20, -8], [42, 50, 7, 18, 10]].map(([x, y, w, h, r]) => `<g transform="translate(${x} ${y}) rotate(${r})">${poly([[-w / 2, 0], [-w / 2, -h * 0.72], [0, -h], [w / 2, -h * 0.72], [w / 2, 0]], '#8d5fc4', inked(1.8, 0.85))}${poly([[-w / 2 + 0.8, 0], [-w / 2 + 0.8, -h * 0.7], [0, -h * 0.96], [-0.4, 0]], '#c9a5ee')}${poly([[w * 0.18, 0], [w * 0.18, -h * 0.8], [w / 2 - 0.8, -h * 0.7], [w / 2 - 0.8, 0]], '#6a3f9e')}</g>`).join('') + path('M29 22 l0 14', 'none', 'stroke="#fff" stroke-width="2.200" stroke-linecap="round" opacity="0.85"'),
  keg: () => path('M12 14 q20 -9 40 0 q8 18 0 37 q-20 9 -40 0 q-8 -18 0 -37z', '#b0673a', OUT) + facet('M14 16 q3 -2 7 -3 q-6 19 0 40 q-4 -1 -7 -3 q-7 -17 0 -34z', '#d99560') + facet('M50 16 q7 17 0 34 q-4 2 -8 3 q6 -20 0 -40 q5 1 8 3z', '#7b4329') +
    path('M9.500 23 q22 8 45 0 M9.500 43 q22 8 45 0', 'none', `stroke="${INK}" stroke-width="7"`) + path('M9.500 22.500 q22 8 45 0 M9.500 42.500 q22 8 45 0', 'none', 'stroke="#8a92a3" stroke-width="4"') + ellipse(32, 12, 19, 5.5, '#8a4f30', inked(1.8, 0.85)) +
    path('M33 12 q-1 -7 6 -8 q6 -1 7 -4', 'none', 'stroke="#e9d9b0" stroke-width="2.600" stroke-linecap="round"') + path('M46 0 l2 4 l4 1 l-4 2 l-1 4 l-3 -4 l-4 0 l3 -3z', '#ffcf4a', inked(1, 0.7)) + path('M32 27 q8 8 5 12 q-2 3 -5 3 q-4 0 -5 -4 q-1 -3 2 -5 q1 3 3 2 q2 -3 0 -8z', '#ffcf4a', inked(1.2, 0.8)),
};
