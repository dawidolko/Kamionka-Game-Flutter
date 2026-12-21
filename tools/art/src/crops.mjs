/** The field and everything that grows on it. */
import { block, darken, ellipse, inked, iso, lighten, line, path, poly, seeded } from './iso.mjs';
import { MOSS, WHEAT } from './materials.mjs';

const GREEN = '#7f9f45';

const soilOf = (base) => {
  const rng = seeded(21);
  let art = block(0.06, 0.06, 1.94, 1.94, -1, 4, { left: (w, h) => `<rect width="${w}" height="${h}" fill="${darken(base, 0.25)}"/>`, top: base, ink: 1.3 });
  for (let i = 0; i < 4; i++) {
    const y = 0.3 + i * 0.47;
    art += poly([iso(0.14, y - 0.15, 5), iso(1.86, y - 0.15, 5), iso(1.86, y + 0.1, 8), iso(0.14, y + 0.1, 8)], lighten(base, 0.16));
    art += poly([iso(0.14, y + 0.1, 8), iso(1.86, y + 0.1, 8), iso(1.86, y + 0.24, 4), iso(0.14, y + 0.24, 4)], darken(base, 0.24));
    for (let k = 0; k < 9; k++) {
      const [px, py] = iso(rng.range(0.2, 1.8), y + rng.range(-0.1, 0.12), 6);
      art += ellipse(px, py, rng.range(1.5, 3.4), rng.range(0.8, 1.6), rng() < 0.4 ? lighten(base, 0.45) : darken(base, 0.35), 'opacity="0.55"');
    }
  }
  return art;
};

/** Puts a plant on every spot of the four furrows, back to front. */
const rows = (plant, perRow = 5, seed = 5) => {
  const rng = seeded(seed);
  const spots = [];
  for (let i = 0; i < 4; i++) for (let k = 0; k < perRow; k++) spots.push([0.26 + (k * 1.5) / (perRow - 1), 0.36 + i * 0.47]);
  return spots.sort((a, b) => a[0] + a[1] - b[0] - b[1]).map(([x, y]) => {
    const [cx, cy] = iso(x + rng.range(-0.03, 0.03), y + rng.range(-0.02, 0.02), 7);
    return `<g transform="translate(${cx.toFixed(1)} ${cy.toFixed(1)}) scale(${(rng() < 0.5 ? -1 : 1) * rng.range(0.92, 1.08)} ${rng.range(0.92, 1.1).toFixed(2)})">${plant(rng)}</g>`;
  }).join('');
};

const blade = (x, h, bend, color = GREEN, width = 1.8) => `<path d="M${x} 0 q${bend * 0.2} ${-h * 0.6} ${bend} ${-h}" stroke="${color}" stroke-width="${width}" fill="none" stroke-linecap="round"/>`;
const leaf = (x, y, w, h, angle, color) => `<g transform="translate(${x} ${y}) rotate(${angle})"><path d="M0 0 q${w / 2} ${-h} ${w} 0 q${-w / 2} ${h} ${-w} 0z" fill="${color}" ${inked(0.8, 0.6)}/><path d="M1 0 h${w - 2}" stroke="${lighten(color, 0.4)}" stroke-width="0.700"/></g>`;

const ear = (x, y, tilt, color) => `<g transform="translate(${x} ${y}) rotate(${tilt})">${[0, -3, -6, -9].map((d) => ellipse(-1.8, d, 1.7, 2.3, color, inked(0.5, 0.45)) + ellipse(1.8, d - 1, 1.7, 2.3, lighten(color, 0.25), inked(0.5, 0.45))).join('')}${ellipse(0, -12, 1.5, 2.4, color)}<path d="M0 -13 l0 -6 M-2 -11 l-3 -5 M2 -11 l3 -5" stroke="${color}" stroke-width="0.800"/></g>`;

const plants = {
  wheat: {
    mid: () => blade(-3, 13, -3) + blade(0, 16, 1, lighten(GREEN, 0.2)) + blade(3, 13, 4),
    ripe: () => blade(-4, 20, -4, darken(WHEAT, 0.15)) + blade(0, 23, 0, darken(WHEAT, 0.1)) + blade(4, 20, 5, darken(WHEAT, 0.15)) + ear(-8, -19, -14, WHEAT) + ear(0, -22, 2, lighten(WHEAT, 0.1)) + ear(9, -19, 16, WHEAT),
  },
  potato: {
    mid: () => leaf(0, -3, 9, 5, -30, GREEN) + leaf(0, -3, 9, 5, -150, GREEN) + leaf(0, -4, 8, 5, -90, lighten(GREEN, 0.2)),
    ripe: () => ellipse(-6, 0, 5, 3.6, '#c9995c', inked(1)) + ellipse(6, 1, 5.5, 3.8, '#d9ab6c', inked(1)) + leaf(0, -4, 12, 6, -25, '#6d8f3e') + leaf(0, -4, 12, 6, -155, '#6d8f3e') + leaf(0, -5, 11, 6, -60, GREEN) + leaf(0, -5, 11, 6, -120, GREEN) + [[-3, -14], [4, -15], [0, -18]].map(([x, y]) => ellipse(x, y, 2.4, 2.2, '#f6efe0', inked(0.6)) + ellipse(x, y, 0.8, 0.8, '#e2b045')).join(''),
  },
  cabbage: {
    mid: () => leaf(0, -1, 9, 6, -35, '#86ab62') + leaf(0, -1, 9, 6, -145, '#86ab62') + ellipse(0, -5, 5, 4.4, '#a5c47a', inked(0.9)),
    ripe: () => leaf(1, 0, 13, 9, -20, '#77a05a') + leaf(-1, 0, 13, 9, -160, '#77a05a') + leaf(0, -1, 12, 8, 20, '#86ab62') + leaf(0, -1, 12, 8, 160, '#86ab62') + ellipse(0, -7, 9, 8, '#a9c97c', inked(1.1)) + path('M-6 -10 q6 5 12 -1 M0 -15 q-2 8 1 15 M-8 -6 q4 3 6 6 M8 -6 q-3 3 -5 6', 'none', 'stroke="#d9ebb0" stroke-width="1.200"') + ellipse(-3, -11, 3, 2, '#dbeeb4', 'opacity="0.8"'),
  },
  flax: {
    mid: () => blade(-3, 15, -2) + blade(0, 17, 1, lighten(GREEN, 0.2)) + blade(3, 14, 3),
    ripe: () => [[-6, 21], [-2, 25], [2, 23], [6, 20]].map(([x, h], i) => blade(x * 0.6, h, x * 0.5, i % 2 ? GREEN : lighten(GREEN, 0.18), 1.4) + [0, 72, 144, 216, 288].map((a) => `<g transform="translate(${x * 1.1} ${-h}) rotate(${a})">${ellipse(0, -2.6, 1.7, 2.4, '#6f97d6', inked(0.4, 0.4))}</g>`).join('') + ellipse(x * 1.1, -h, 1.1, 1.1, '#fff3c0')).join(''),
  },
  sunflower: {
    mid: () => blade(0, 18, 0, GREEN, 2.4) + leaf(0, -7, 9, 5, -20, GREEN) + leaf(0, -9, 9, 5, -160, GREEN) + ellipse(0, -20, 3.6, 3.4, '#8fae48', inked(0.8)),
    ripe: () => blade(0, 27, 0, darken(GREEN, 0.1), 2.8) + leaf(0, -9, 12, 7, -15, GREEN) + leaf(0, -13, 12, 7, -165, GREEN) + Array.from({ length: 12 }, (_, i) => `<g transform="translate(0 -31) rotate(${i * 30})">${ellipse(0, -8, 2.6, 5, i % 2 ? '#f3b92e' : '#ffd358', inked(0.6, 0.5))}</g>`).join('') + ellipse(0, -31, 5.6, 5.4, '#6b4229', inked(0.9)) + ellipse(-1, -32, 2.6, 2.2, '#8d5c38'),
  },
  beet: {
    mid: () => leaf(0, -2, 10, 5, -50, '#7b9a4a') + leaf(0, -2, 10, 5, -130, '#7b9a4a') + leaf(0, -2, 10, 5, -90, '#94b257'),
    ripe: () => ellipse(0, -2, 8, 6.4, '#a13a5c', inked(1.1)) + ellipse(-2.6, -4.6, 2.8, 1.8, '#cf7391', 'opacity="0.9"') + [-120, -95, -70, -45].map((a, i) => `<g transform="translate(0 -7) rotate(${a})"><path d="M0 0 h8" stroke="#b5476b" stroke-width="2"/></g>` + leaf(Math.cos((a * Math.PI) / 180) * 6, -7 + Math.sin((a * Math.PI) / 180) * 6, 12, 6, a, i % 2 ? '#86a84c' : '#6d8f3e')).join(''),
  },
  pumpkin: {
    mid: () => leaf(0, -2, 11, 7, -25, '#7b9a4a') + leaf(0, -2, 11, 7, -155, '#7b9a4a') + ellipse(2, -8, 3, 2.8, '#f3c14b', inked(0.7)),
    ripe: () => leaf(3, -2, 13, 8, 0, '#6d8f3e') + leaf(-3, -2, 13, 8, 180, '#6d8f3e') + ellipse(-7, -7, 6, 7.4, '#d9742a', inked(1.1)) + ellipse(7, -7, 6, 7.4, '#d9742a', inked(1.1)) + ellipse(0, -7, 7, 8.4, '#ec8d38', inked(1.1)) + ellipse(-2, -11, 2, 3, '#ffc27d', 'opacity="0.8"') + path('M-1 -15 q-1 -5 4 -6 l1 2 q-3 1 -2 4z', '#6d7f3a', inked(0.9)),
  },
  lavender: {
    mid: () => [-5, -2, 2, 5].map((x) => blade(x * 0.5, 13, x, '#8fa678', 1.6)).join(''),
    ripe: () => [-9, -5, -1, 3, 8].map((x, i) => blade(x * 0.4, 14 + (i % 2) * 3, x * 0.7, '#8fa678', 1.4) + [0, 3, 6, 9].map((d) => ellipse(x * 0.95 + d * x * 0.03, -15 - (i % 2) * 3 - d, 2.6 - d * 0.12, 2, d % 2 ? '#a585cf' : '#8461b5', inked(0.4, 0.4))).join('')).join(''),
  },
};

export const field = {
  soil: () => soilOf('#a3764e'),
  soilWet: () => soilOf('#7c5a45'),
  sprout: () => rows(() => leaf(0, -2, 6, 4, -35, lighten(GREEN, 0.2)) + leaf(0, -2, 6, 4, -145, GREEN) + line([[0, 0], [0, -3]], 1.4, darken(GREEN, 0.2), 1), 6),
};
export const crops = Object.fromEntries(Object.entries(plants).flatMap(([id, plant]) => [[`${id}_mid`, () => rows(plant.mid, 5)], [`${id}_ripe`, () => rows(plant.ripe, id === 'pumpkin' || id === 'cabbage' ? 4 : 5)]]));
export { plants, MOSS };
