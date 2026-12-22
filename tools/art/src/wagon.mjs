/** The covered wagon of the caravan, resting by the road with its goods out. */
import { INK, block, darken, ellipse, groundShadow, inked, iso, lighten, line, outline, path, poly, wallLeft } from './iso.mjs';
import { COPPER, STONE, TIMBER, planks, stone } from './materials.mjs';

const CLOTH = '#efe3c8';
const STRIPE = '#25407a';

/** A spoked wheel on the side of the wagon that faces the lower left. */
function wheel(x, y, r) {
  const size = r * 54 * 2;
  return wallLeft(x - r, x + r, y, 0, size * 0.9, (w, h) => {
    const [cx, cy, rx, ry] = [w / 2, h / 2, w / 2 - 1.5, h / 2 - 1.5];
    const spokes = Array.from({ length: 8 }, (_, i) => {
      const a = (i * Math.PI) / 4 + 0.3;
      return `<path d="M${cx} ${cy} L${cx + Math.cos(a) * rx * 0.86} ${cy + Math.sin(a) * ry * 0.86}" stroke="${darken(TIMBER, 0.15)}" stroke-width="2.200"/>`;
    }).join('');
    return ellipse(cx, cy, rx, ry, 'none', `stroke="${INK}" stroke-width="2"`) + spokes + ellipse(cx, cy, rx - 1.6, ry - 1.6, 'none', `stroke="${lighten(TIMBER, 0.12)}" stroke-width="2.600"`) + ellipse(cx, cy, rx - 3.2, ry - 3.2, 'none', inked(0.7, 0.6)) + ellipse(cx, cy, 2.8, 2.8, COPPER, inked(0.9));
  });
}

/** The cloth over the hoops: strips from the near side over the top. */
function cover(x0, x1, y0, y1, z, rise) {
  const steps = 14;
  const at = (x, i) => {
    const a = (i / steps) * Math.PI;
    return iso(x, (y0 + y1) / 2 + (Math.cos(a) * (y1 - y0)) / 2, z + Math.sin(a) ** 0.75 * rise);
  };
  const row = (x) => Array.from({ length: steps + 1 }, (_, i) => at(x, i));
  const bands = 7;
  let art = '';
  for (let b = 0; b < bands; b++) {
    const [from, to] = [x0 + ((x1 - x0) * b) / bands, x0 + ((x1 - x0) * (b + 1)) / bands];
    const color = b % 2 ? STRIPE : CLOTH;
    for (let i = 0; i < steps * 0.72; i++) {
      const light = Math.sin(((i + 0.5) / steps) * Math.PI * 0.9);
      const fill = light > 0.6 ? lighten(color, (light - 0.6) * 0.6) : darken(color, (0.6 - light) * 0.35);
      art += poly([at(from, i), at(to, i), at(to, i + 1), at(from, i + 1)], fill, `stroke="${fill}" stroke-width="0.700"`);
    }
  }
  const mouth = row(x1);
  const far = row(x0).slice(0, 11);
  return art + poly(mouth, '#4a3440') + poly(row(x1).map(([x, y]) => [x, y]).slice(8), darken(CLOTH, 0.25), 'opacity="0.35"') + outline(mouth, 2) + line(mouth, 4.5, CLOTH, 1) + line(mouth, 1.2, INK, 0.7) + line(far, 1.6) + line([at(x0, 0), at(x1, 0)], 1.8) + line([at(x0, 10), at(x1, 10)], 1.2, INK, 0.45);
}

const sack = (x, y, z, color) => {
  const [sx, sy] = iso(x, y, z);
  return ellipse(sx + 3, sy + 1, 13, 5, '#2c3320', 'opacity="0.25"') + path(`M${sx - 11} ${sy + 1} q-4 -12 5 -19 l-2 -5 q8 4 15 0 l-2 5 q9 8 6 19 q-11 5 -22 0z`, color, inked(1.4)) + path(`M${sx - 6} ${sy - 18} q6 3 12 0`, 'none', `stroke="${COPPER}" stroke-width="2"`) + path(`M${sx - 7} ${sy - 3} q-1 -7 3 -11`, 'none', `stroke="${lighten(color, 0.5)}" stroke-width="2" opacity="0.7"`);
};

const crate = (x, y, s, z, goods) => block(x, y, x + s, y + s, z, z + 15, { left: planks('#b9764a', 3, 20), top: '#6d4a37', ink: 1.3 }) + goods;

export const wagon = () => {
  const bricks = [[1.62, 0.95], [1.74, 0.95], [1.62, 1.07], [1.74, 1.07]].map(([x, y]) => block(x, y, x + 0.11, y + 0.1, 13, 19, { left: () => '<rect width="60" height="60" fill="#c0603c"/>', top: '#d9805a', ink: 0.9 })).join('');
  return [
    groundShadow(-0.2, 0.15, 1.45, 0.95, 0.4, 0.3),
    line([iso(1.4, 0.55, 14), iso(2.15, 0.5, 2)], 5, TIMBER, 1), line([iso(1.4, 0.55, 15), iso(2.15, 0.5, 3)], 1.1, INK, 0.5),
    block(-0.05, 0.2, 1.4, 0.86, 14, 31, { left: planks('#9c5f3c', 3, 34), right: planks('#9c5f3c', 3, 34), top: '#5b3d34' }),
    cover(-0.05, 1.12, 0.18, 0.88, 30, 46),
    block(1.16, 0.3, 1.36, 0.78, 31, 38, { left: planks('#b9764a', 2, 20), top: '#d09762', ink: 1.2 }),
    wheel(0.18, 0.92, 0.29), wheel(1.12, 0.92, 0.29),
    groundShadow(1.55, 0.88, 1.92, 1.25, 0.2, 0.28),
    crate(1.55, 0.88, 0.34, 0, bricks),
    sack(0.62, 1.22, 0, '#d9c08c'), sack(0.9, 1.3, 0, '#e4d3aa'),
    block(0.05, 1.12, 0.32, 1.34, 0, 12, { left: stone(STONE, 47, 5), top: '#ece2c6', ink: 1.2 }),
  ].join('');
};
