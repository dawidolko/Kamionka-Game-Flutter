/** The quarry: a cut hillside on 8 x 8 tiles with terraces, a pond and a crane. */
import { INK, block, cylinder, darken, ellipse, groundShadow, inked, iso, lighten, line, path, poly, roofX, seeded } from './iso.mjs';
import { STONE, TIMBER, over, planks, shingles, stone, door, window } from './materials.mjs';
import { barrel, crate, tuft } from './buildings.mjs';
import { nature } from './nature.mjs';

/** Beds of rock by depth below the turf; the same order as the game digs them. */
const BEDS = [
  [9, '#7f9a45'],
  [16, '#a77b52'],
  [44, '#e0d3b2'],
  [22, '#c99b6d'],
  [40, '#cfc3a6'],
  [60, '#a9a59d'],
];

/** Rough cut face: beds with cracks and blocks. `top` is the height above the floor. */
const face = (seed, topZ, summit) => (w, h) => {
  const rng = seeded(seed);
  let art = '';
  let y = topZ - summit;
  BEDS.forEach(([depth, color], bed) => {
    art += `<rect x="0" y="${y}" width="${w}" height="${depth + 1}" fill="${color}"/>`;
    const course = bed < 2 ? 99 : 11;
    for (let yy = y; yy < y + depth; yy += course) {
      let x = rng.range(-10, 0);
      while (x < w) {
        const bw = rng.range(12, 32);
        const bh = Math.min(course, y + depth - yy) * rng.range(0.75, 1);
        const tone = rng() < 0.5 ? lighten(color, rng.range(0.05, 0.4)) : darken(color, rng.range(0.03, 0.2));
        if (bed >= 2) art += `<path d="M${x + 1} ${yy + 1} l${bw - 2} ${rng.range(-1.2, 1.2)} l${rng.range(-2, 1)} ${bh - 2} l${3 - bw} ${rng.range(-1, 1)} z" fill="${tone}"/><path d="M${x + 2} ${yy + 2} h${bw - 6}" stroke="#fff8e2" stroke-width="1.200" opacity="0.5"/>`;
        else if (bed === 1) art += `<ellipse cx="${x + bw / 2}" cy="${yy + rng.range(4, 12)}" rx="${rng.range(2, 6)}" ry="${rng.range(1.5, 3)}" fill="${tone}"/>`;
        x += bw;
      }
    }
    art += `<rect x="0" y="${y + depth - 0.5}" width="${w}" height="1.500" fill="${darken(color, 0.4)}" opacity="0.45"/>`;
    y += depth;
  });
  for (let i = 0; i < w / 26; i++) {
    const x = rng() * w;
    const yy = rng.range(20, Math.max(21, h * 0.7));
    art += `<path d="M${x} ${yy} l${rng.range(-5, 5)} ${rng.range(7, 14)} l${rng.range(-5, 5)} ${rng.range(5, 12)}" stroke="${INK}" stroke-width="1.100" fill="none" opacity="0.35"/>`;
  }
  return art;
};

const SUMMIT = 176;

/** One terrace, broken into uneven pieces along its length. */
function terrace(a, b, z, top, seed) {
  const rng = seeded(seed);
  const pieces = [];
  const cut = (from, to) => {
    const marks = [from];
    while (marks.at(-1) < to - 1.5) marks.push(marks.at(-1) + rng.range(0.9, 1.6));
    marks.push(to);
    return marks.slice(1).map((end, i) => [marks[i], end]);
  };
  for (const [from, to] of cut(a, 8)) pieces.push({ x0: from, x1: to, y0: a, y1: b + rng.range(-0.2, 0.22) });
  for (const [from, to] of cut(b - 0.2, 8)) pieces.push({ x0: a, x1: b + rng.range(-0.2, 0.22), y0: from, y1: to });
  return pieces.map((p, i) => ({ ...p, z: z + rng.range(-7, 7), top, seed: seed * 31 + i }));
}

function drawPiece({ x0, y0, x1, y1, z, top, seed }) {
  const rng = seeded(seed);
  let art = block(x0, y0, x1, y1, 0, z, { left: face(seed, z, SUMMIT), right: face(seed + 1, z, SUMMIT), top, ink: 0, shadeRight: 0.32 });
  const front = [iso(x0, y1, z), iso(x1, y1, z), iso(x1, y0, z)];
  art += line(front, 2, INK, 0.7) + line([iso(x1, y1, z), iso(x1, y1, 0)], 1.6, INK, 0.55) + line(front.map(([x, y]) => [x, y - 1.6]), 1.6, lighten(top, 0.5), 0.8);
  for (let i = 0; i < 7; i++) {
    const [px, py] = iso(rng.range(x0 + 0.1, x1 - 0.05), rng.range(y0 + 0.1, y1 - 0.05), z);
    art += ellipse(px, py, rng.range(3, 9), rng.range(1.5, 4), rng() < 0.5 ? lighten(top, 0.25) : darken(top, 0.12), 'opacity="0.55"');
  }
  return art;
}

const at = (drawing, x, y, z = 0, s = 1) => {
  const [px, py] = iso(x, y, z);
  return `<g transform="translate(${px} ${py}) scale(${s})">${drawing}</g>`;
};

function crane(x, y, z) {
  const [cx, cy] = iso(x, y, z);
  const pole = (a, b, w = 6) => line([a, b], w + 1.6, INK, 0.75) + line([a, b], w, TIMBER, 1) + line([[a[0] - 1, a[1]], [b[0] - 1, b[1]]], 1.4, lighten(TIMBER, 0.45), 0.8);
  return ellipse(cx, cy, 34, 15, '#2c3320', 'opacity="0.25" filter="url(#soft)"') +
    pole([cx - 26, cy + 3], [cx, cy - 96], 5) + pole([cx + 26, cy + 5], [cx, cy - 96], 5) + pole([cx, cy + 14], [cx, cy - 112], 7) +
    pole([cx - 34, cy - 74], [cx + 78, cy - 142], 6) + line([[cx, cy - 112], [cx + 78, cy - 142]], 1.6) + line([[cx, cy - 112], [cx - 34, cy - 74]], 1.6) +
    ellipse(cx + 76, cy - 140, 6, 6, '#6b7280', inked(1.4)) + line([[cx + 78, cy - 136], [cx + 78, cy - 72]], 1.8) +
    path(`M${cx + 62} ${cy - 66} l16 -8 l16 8 v18 l-16 9 l-16 -9z`, lighten(STONE, 0.4), inked(1.5)) + path(`M${cx + 62} ${cy - 66} l16 8 l16 -8 M${cx + 78} ${cy - 58} v19`, 'none', inked(1.2, 0.6)) + path(`M${cx + 78} ${cy - 58} l16 -8 v18 l-16 9z`, '#2b2450', 'opacity="0.2"') +
    cylinder(x + 0.05, y + 0.28, 0.12, z + 4, z + 20, { skin: planks('#a06a40', 3, 4), top: '#c99a62', ink: 1.2 });
}

function ladder(x, y0, y1, z0, z1) {
  const rail = (dy) => line([iso(x + 0.35, y0 + dy, z0), iso(x, y1 + dy, z1)], 3.4, INK, 0.7) + line([iso(x + 0.35, y0 + dy, z0), iso(x, y1 + dy, z1)], 2.2, '#c99a62', 1);
  let art = rail(0) + rail(0.24);
  for (let i = 1; i < 9; i++) {
    const t = i / 9;
    art += line([iso(x + 0.35 * (1 - t), y0, z0 + (z1 - z0) * t), iso(x + 0.35 * (1 - t), y0 + 0.24, z0 + (z1 - z0) * t)], 2.2, '#c99a62', 1);
  }
  return art;
}

function track(points) {
  let art = '';
  for (let i = 1; i < points.length; i++) {
    const [[ax, ay], [bx, by]] = [points[i - 1], points[i]];
    const len = Math.hypot(bx - ax, by - ay);
    const [nx, ny] = [(-(by - ay) / len) * 0.17, ((bx - ax) / len) * 0.17];
    for (let t = 0; t <= len; t += 0.3) {
      const [x, y] = [ax + ((bx - ax) * t) / len, ay + ((by - ay) * t) / len];
      art += line([iso(x - nx * 1.6, y - ny * 1.6), iso(x + nx * 1.6, y + ny * 1.6)], 4, darken(TIMBER, 0.2), 0.95);
    }
    for (const s of [-1, 1]) art += line([iso(ax + nx * s, ay + ny * s, 2), iso(bx + nx * s, by + ny * s, 2)], 2.2, '#717a8a', 1);
  }
  return art;
}

function cart(x, y) {
  return groundShadow(x, y, x + 0.75, y + 0.55, 0.14, 0.3) + [[0.15, 0.55], [0.6, 0.55]].map(([dx, dy]) => { const [cx, cy] = iso(x + dx, y + dy, 5); return ellipse(cx, cy, 5, 6, '#4b505e', inked(1.3)) + ellipse(cx, cy, 1.6, 2, '#a9b0be'); }).join('') +
    block(x, y, x + 0.75, y + 0.55, 8, 27, { left: over(planks('#97603f', 5, 8), (w) => `<rect y="3" width="${w}" height="3" fill="#5a606e"/><rect y="14" width="${w}" height="3" fill="#5a606e"/>`), top: '#5a4034' }) +
    [[0.2, 0.18, 7], [0.5, 0.2, 8], [0.35, 0.36, 8], [0.6, 0.4, 6]].map(([dx, dy, r]) => { const [cx, cy] = iso(x + dx, y + dy, 30); return ellipse(cx, cy, r, r * 0.72, lighten(STONE, 0.3), inked(1.2)) + ellipse(cx - 2, cy - 2, r * 0.45, r * 0.25, '#fff8e2'); }).join('');
}

function heap(x, y, color, seed, n = 14, spread = 0.5) {
  const rng = seeded(seed);
  const [cx, cy] = iso(x, y);
  const stones = Array.from({ length: n }, () => {
    const t = rng();
    return [rng.range(-1, 1) * spread * 44 * (1 - t * 0.8), -t * spread * 42 + rng.range(-2, 5) * (1 - t), rng.range(5, 9)];
  }).sort((a, b) => a[1] - b[1]);
  return ellipse(cx + 5, cy + 3, spread * 58, spread * 24, '#2c3320', 'opacity="0.28" filter="url(#soft)"') + stones.map(([dx, dy, r]) => ellipse(cx + dx, cy + dy, r, r * 0.76, rng() < 0.5 ? color : lighten(color, 0.2), inked(1.2)) + ellipse(cx + dx - r * 0.25, cy + dy - r * 0.28, r * 0.45, r * 0.24, lighten(color, 0.6), 'opacity="0.8"')).join('');
}

/** `stage` 1 to 3 opens the pit further and brings better tools. */
export function quarry(stage = 1) {
  const floor = '#d8c9a3';
  const edge = [];
  const rng = seeded(77);
  for (let i = 0; i <= 26; i++) edge.push([0.1 + (i / 26) * 7.8, 7.85 + rng.range(-0.18, 0.12)]);
  for (let i = 0; i <= 26; i++) edge.push([7.85 + rng.range(-0.18, 0.12), 7.9 - (i / 26) * 7.8]);
  let art = poly([iso(0, 0), ...edge.map(([x, y]) => iso(x, y))], floor) + poly([iso(0, 0), ...edge.map(([x, y]) => iso(x - 0.35, y - 0.35))], lighten(floor, 0.22), 'opacity="0.6"');
  for (let i = 0; i < 90; i++) {
    const [px, py] = iso(rng.range(3.4, 7.6), rng.range(3.4, 7.6));
    art += ellipse(px, py, rng.range(2, 8), rng.range(1, 3.4), rng() < 0.5 ? lighten(floor, 0.4) : darken(floor, 0.16), 'opacity="0.55"');
  }

  const steps = [
    terrace(0, 1.75, SUMMIT, '#8fa950', 3),
    terrace(1.7, 2.9, 124, '#dccfa9', 5),
    terrace(2.8, 4.0, 74, '#d3c5a0', 8),
    ...(stage > 1 ? [terrace(3.9, 4.7, 32, '#cbbd99', 13)] : []),
  ];
  for (const pieces of steps) art += pieces.sort((p, q) => p.x0 + p.y0 - q.x0 - q.y0).map(drawPiece).join('');

  for (const [kind, x, y, s] of [['pine', 0.15, 0.1, 1], ['oak', 1.4, 0.05, 0.9], ['pine', 0.1, 1.6, 0.95], ['birch', 2.6, 0.2, 1], ['bush', 3.5, 0.7, 1.1], ['pine', 4.4, 0.1, 1], ['pine', 5.1, 0.35, 0.85], ['oak', 6.3, 0.05, 0.9], ['bush', 0.7, 3.2, 1.1], ['birch', 0.2, 4.1, 1], ['pine', 0.35, 5.2, 0.95], ['pine', 0.1, 6.4, 1], ['bush', 7, 0.7, 1]]) art += at(nature[kind](), x, y, SUMMIT, s);
  for (const [x, y, z] of [[2.2, 5, 124], [5.6, 2.3, 124], [3.3, 6.2, 74], [6.6, 3.4, 74], [2.1, 3.3, 124]]) art += tuft(x, y, z, 1.4);

  const wide = stage > 1 ? 4.85 : 4.15;
  art += ladder(wide + 0.02, 6.35, 6.35, 0, stage > 1 ? 32 : 74);
  if (stage > 1) art += ladder(4.02, 5.6, 5.6, 30, 74);

  const [px, py] = iso(6.75, 5.15);
  art += ellipse(px, py + 2, 60, 27, darken(floor, 0.3)) + ellipse(px, py, 56, 25, '#4f9ba3', inked(1.4, 0.6)) + ellipse(px - 6, py + 4, 40, 15, '#7cc3c4', 'opacity="0.8"') + path(`M${px - 34} ${py - 4} q10 -6 22 -3 M${px + 4} ${py + 9} q14 4 26 -4`, 'none', 'stroke="#e4f6f3" stroke-width="2" stroke-linecap="round" opacity="0.85"');
  art += track([[4.7, 5.35], [5.35, 6.3], [6.2, 7.2], [7.1, 7.95]]) + cart(5.35, 6.05);
  art += heap(4.75, 7.2, '#d9cdb0', 5, 18, 0.62) + heap(7.4, 6.55, stage > 1 ? '#c98452' : '#bfb6a2', 8, 12, 0.45);
  if (stage > 2) art += heap(7.35, 3.6, '#5f9e8c', 9, 12, 0.42) + heap(4.95, 6.35, '#a58bc9', 10, 9, 0.3);
  art += crane(5.35, 4.95, 0);
  art += barrel(4.05, 7.72) + crate(7.35, 7.35, 0, 0.3, 13, '#c98f4e') + barrel(7.2, 7.75, 0, 0.1, 15);
  return art;
}

/** The quarry master's hut, used in the interface and in the README. */
export const hut = () => groundShadow(0.2, 0.2, 1.4, 1.2) + block(0.2, 0.2, 1.4, 1.2, 0, 32, { left: over(stone(STONE, 4), (w, h) => door(w * 0.4, 15, 24, '#3f5f94', h)), right: over(stone(STONE, 5), (w) => window(w * 0.4, 9, 11, 12)) }) + roofX(0.2, 0.2, 1.4, 1.2, 32, 30, { cover: shingles('#5f9e8c', 4), gable: planks(TIMBER, 3) });
