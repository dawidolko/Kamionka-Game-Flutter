/** Surfaces for the drawing kit: each returns a painter for a w x h rectangle. */
import { INK, darken, lighten, mix, seeded } from './iso.mjs';

const n = (v) => v.toFixed(1);
const rect = (x, y, w, h, fill, extra = '') => `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" fill="${fill}" ${extra}/>`;

export const STONE = '#d9cdb0';
export const SLATE = '#7d8796';
export const COPPER = '#b9673a';
export const PATINA = '#5f9e8c';
export const WHEAT = '#e9b94e';
export const MOSS = '#7f9a45';
export const TIMBER = '#8a5a3c';
export const PLASTER = '#f3e6c8';

/** Courses of limestone with worn corners. */
export const stone = (base = STONE, seed = 1, course = 9) => (w, h) => {
  const rng = seeded(seed);
  let art = rect(0, 0, w, h, darken(base, 0.38));
  for (let y = 0, row = 0; y < h; y += course, row++) {
    let x = row % 2 ? -rng.range(4, 9) : 0;
    while (x < w) {
      const width = rng.range(11, 22);
      const tone = rng() < 0.12 ? mix(base, COPPER, 0.22) : rng() < 0.5 ? lighten(base, rng.range(0, 0.35)) : darken(base, rng.range(0, 0.16));
      art += rect(x + 0.6, y + 0.6, width - 1.2, course - 1.2, tone, 'rx="1.8"');
      art += rect(x + 1.6, y + 1.2, width - 4, 1.1, '#fff6dd', 'opacity="0.45"');
      x += width;
    }
  }
  return art;
};

export const brick = (base = '#b5573c', seed = 2) => (w, h) => {
  const rng = seeded(seed);
  let art = rect(0, 0, w, h, '#d9b79a');
  for (let y = 0, row = 0; y < h; y += 5, row++) {
    for (let x = row % 2 ? -5 : 0; x < w; x += 10) {
      art += rect(x + 0.5, y + 0.5, 9, 4, rng() < 0.2 ? darken(base, 0.25) : lighten(base, rng.range(0, 0.22)), 'rx="0.7"');
    }
  }
  return art;
};

/** Upright boards. */
export const planks = (base = TIMBER, seed = 3, width = 8) => (w, h) => {
  const rng = seeded(seed);
  let art = rect(0, 0, w, h, darken(base, 0.45));
  for (let x = 0; x < w; x += width) {
    const tone = rng() < 0.5 ? lighten(base, rng.range(0.04, 0.24)) : darken(base, rng.range(0, 0.14));
    art += rect(x + 0.5, 0, width - 1, h, tone);
    for (let i = 0; i < 2; i++) {
      const gx = x + rng.range(2, width - 2);
      art += `<path d="M${n(gx)} 0 q${n(rng.range(-1.5, 1.5))} ${n(h / 2)} 0 ${n(h)}" stroke="${darken(base, 0.4)}" stroke-width="0.6" opacity="0.5" fill="none"/>`;
    }
  }
  return art;
};

/** Plaster with a timber frame. */
export const framed = (base = PLASTER, beam = TIMBER, posts = 3) => (w, h) => {
  const step = w / posts;
  let art = rect(0, 0, w, h, base) + rect(0, h * 0.6, w, h * 0.4, darken(base, 0.08), 'opacity="0.6"');
  const bar = (x, y, bw, bh) => rect(x, y, bw, bh, beam) + rect(x, y, bw, Math.min(1.2, bh), lighten(beam, 0.35));
  for (let i = 0; i < posts; i++) {
    const [a, b] = i % 2 ? [0, 1] : [1, 0];
    art += `<path d="M${n(i * step + a * step)} 4 L${n(i * step + b * step)} ${n(h - 3)}" stroke="${beam}" stroke-width="3.2" opacity="0.9"/>`;
  }
  for (let i = 0; i <= posts; i++) art += bar(Math.min(w - 4, Math.max(0, i * step - 2)), 0, 4, h);
  return art + bar(0, 0, w, 4) + bar(0, h - 4, w, 4);
};

export const plaster = (base = PLASTER, seed = 5) => (w, h) => {
  const rng = seeded(seed);
  let art = rect(0, 0, w, h, base);
  for (let i = 0; i < (w * h) / 260; i++) {
    art += `<ellipse cx="${n(rng() * w)}" cy="${n(rng() * h)}" rx="${n(rng.range(4, 12))}" ry="${n(rng.range(2, 5))}" fill="${rng() < 0.5 ? lighten(base, 0.4) : darken(base, 0.12)}" opacity="0.4"/>`;
  }
  return art + rect(0, h - 7, w, 7, darken(base, 0.25), 'opacity="0.45"');
};

/** Rounded shingles in rows. */
export const shingles = (base, seed = 4, size = 9) => (w, h) => {
  const rng = seeded(seed);
  let art = rect(0, 0, w, h, darken(base, 0.4));
  const row = size * 0.82;
  for (let y = h - row, i = 0; y > -row * 2; y -= row, i++) {
    for (let x = i % 2 ? -size / 2 : 0; x < w; x += size) {
      const tone = rng() < 0.1 ? mix(base, MOSS, 0.4) : rng() < 0.5 ? lighten(base, rng.range(0.02, 0.24)) : darken(base, rng.range(0, 0.16));
      art += `<path d="M${n(x + 0.4)} ${n(y - 2)} v${n(row * 0.7)} q${n(size / 2 - 0.4)} ${n(row * 0.85)} ${n(size - 0.8)} 0 v${n(-row * 0.7)} z" fill="${tone}" stroke="${darken(base, 0.5)}" stroke-width="0.7" stroke-opacity="0.6"/>`;
    }
  }
  return art + rect(0, 0, w, 3.5, lighten(base, 0.3)) + rect(0, h * 0.62, w, h * 0.38, '#2b2450', 'opacity="0.08"');
};

export const thatch = (base = WHEAT, seed = 6) => (w, h) => {
  const rng = seeded(seed);
  let art = rect(0, 0, w, h, darken(base, 0.22));
  for (let layer = 0; layer < 4; layer++) {
    const top = (h / 4) * layer;
    for (let x = -2; x < w + 2; x += 1.9) {
      const tone = rng() < 0.45 ? lighten(base, rng.range(0, 0.4)) : darken(base, rng.range(0, 0.3));
      art += `<path d="M${n(x)} ${n(top - 3)} l${n(rng.range(-1.6, 1.6))} ${n(h / 4 + rng.range(3, 8))}" stroke="${tone}" stroke-width="1.7" stroke-linecap="round"/>`;
    }
    art += rect(0, top - 1, w, 2.4, darken(base, 0.45), 'opacity="0.35"');
  }
  for (let x = 0; x < w; x += 9) art += `<path d="M${n(x)} 6 l4.5 5 l4.5 -5" stroke="${darken(base, 0.5)}" stroke-width="1.4" fill="none" opacity="0.7"/>`;
  return art;
};

/** Door and window, drawn in wall coordinates measured from the bottom left. */
export const door = (x, w, h, color = '#4d6b8a', wallH = 40) =>
  `<g transform="translate(${n(x)} ${n(wallH - h)})">${rect(-2.5, -2.5, w + 5, h + 2.5, '#efe2c2', `rx="2" stroke="${INK}" stroke-width="0.8"`)}${rect(0, 0, w, h, color, `rx="1.5" stroke="${INK}" stroke-width="1"`)}${rect(w / 2 - 0.4, 0, 0.9, h, darken(color, 0.4))}${rect(1, 1, w - 2, 1.4, lighten(color, 0.5), 'opacity="0.7"')}<circle cx="${n(w * 0.68)}" cy="${n(h * 0.55)}" r="1.3" fill="#e9b94e"/></g>`;

export const window = (x, y, w, h, { frame = '#efe2c2', glass = '#ffd98a', shutters } = {}) => {
  const side = shutters ? rect(x - w * 0.55, y, w * 0.5, h, shutters, `stroke="${INK}" stroke-width="0.7"`) + rect(x + w * 1.05, y, w * 0.5, h, shutters, `stroke="${INK}" stroke-width="0.7"`) : '';
  return `${side}${rect(x - 1.5, y - 1.5, w + 3, h + 3, frame, `rx="1" stroke="${INK}" stroke-width="0.8"`)}${rect(x, y, w, h, glass)}${rect(x, y, w, h * 0.4, '#fff4cf', 'opacity="0.6"')}${rect(x + w / 2 - 0.6, y, 1.2, h, frame)}${rect(x, y + h / 2 - 0.6, w, 1.2, frame)}${rect(x - 2.5, y + h + 1, w + 5, 2, darken(frame, 0.15))}`;
};

/** Stacks painters: later ones are drawn over earlier ones. */
export const over = (...layers) => (w, h) => layers.map((layer) => (typeof layer === 'function' ? layer(w, h) : layer)).join('');
