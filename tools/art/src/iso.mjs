/**
 * Isometric drawing kit: turns blocks, roofs and textured planes into SVG.
 *
 * One tile is 96 x 48 units on the screen. x runs to the lower right, y to the
 * lower left, z up. A sprite is drawn with its back corner at (0, 0, 0), which
 * is also its anchor on the map. Light falls from the upper left.
 */

export const HW = 48;
export const HH = 24;
export const INK = '#3b2a2e';

/** Small seeded generator, so every run draws the same picture. */
export function seeded(seed) {
  let a = seed >>> 0;
  const next = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  next.range = (lo, hi) => lo + (hi - lo) * next();
  next.pick = (list) => list[Math.floor(next() * list.length)];
  next.int = (lo, hi) => Math.floor(next.range(lo, hi + 1));
  return next;
}

/** Tile coordinates to the screen. */
export const iso = (x, y, z = 0) => [(x - y) * HW, (x + y) * HH - z];

const f = (n) => (Math.round(n * 100) / 100).toString();
export const pts = (list) => list.map(([x, y]) => `${f(x)},${f(y)}`).join(' ');

/** Mixes two hex colours. */
export function mix(a, b, t) {
  const read = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
  const [p, q] = [read(a), read(b)];
  return `#${p.map((v, i) => Math.round(v + (q[i] - v) * t).toString(16).padStart(2, '0')).join('')}`;
}
export const lighten = (c, t) => mix(c, '#fff3d6', t);
export const darken = (c, t) => mix(c, '#2a2140', t);

export const poly = (points, fill, extra = '') => `<polygon points="${pts(points)}" fill="${fill}" ${extra}/>`;
export const line = (points, width = 1.5, color = INK, opacity = 0.8) =>
  `<polyline points="${pts(points)}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round" opacity="${opacity}"/>`;
export const outline = (points, width = 1.6, opacity = 0.8) => line([...points, points[0]], width, INK, opacity);
export const ellipse = (cx, cy, rx, ry, fill, extra = '') =>
  `<ellipse cx="${f(cx)}" cy="${f(cy)}" rx="${f(rx)}" ry="${f(ry)}" fill="${fill}" ${extra}/>`;
export const path = (d, fill, extra = '') => `<path d="${d}" fill="${fill}" ${extra}/>`;
export const inked = (width = 1.5, opacity = 0.8) =>
  `stroke="${INK}" stroke-width="${width}" stroke-opacity="${opacity}" stroke-linejoin="round" stroke-linecap="round"`;

let clipId = 0;
/**
 * Draws `art` (made for a w x h rectangle, y down) onto the plane given by its
 * top left, top right and bottom left corners on the screen.
 */
export function plane([ax, ay], [bx, by], [cx, cy], w, h, art, clip) {
  const id = `c${clipId++}`;
  const matrix = [(bx - ax) / w, (by - ay) / w, (cx - ax) / h, (cy - ay) / h, ax, ay].map(f).join(' ');
  const shape = clip ? `<polygon points="${pts(clip)}"/>` : `<rect width="${f(w)}" height="${f(h)}"/>`;
  return `<clipPath id="${id}">${shape}</clipPath><g transform="matrix(${matrix})"><g clip-path="url(#${id})">${art}</g></g>`;
}

export const UNIT = 54;

/** The wall that faces the lower left (constant y), from x0 to x1. */
export function wallLeft(x0, x1, y, z0, z1, draw, clip) {
  const w = (x1 - x0) * UNIT;
  const h = z1 - z0;
  return plane(iso(x0, y, z1), iso(x1, y, z1), iso(x0, y, z0), w, h, draw(w, h), clip?.(w, h));
}

/** The wall that faces the lower right (constant x), from y1 (front) to y0. */
export function wallRight(x, y0, y1, z0, z1, draw, clip) {
  const w = (y1 - y0) * UNIT;
  const h = z1 - z0;
  return plane(iso(x, y1, z1), iso(x, y0, z1), iso(x, y1, z0), w, h, draw(w, h), clip?.(w, h));
}

const SHADE = '#2b2450';
/** Shade that turns a drawn wall away from the light. */
export const shade = (points, amount) => poly(points, SHADE, `opacity="${amount}"`);

/** A block with textured walls. `right` is shaded, the top is lit. */
export function block(x0, y0, x1, y1, z0, z1, { left, right = left, top, ink = 1.6, shadeRight = 0.3 }) {
  const L = [iso(x0, y1, z1), iso(x1, y1, z1), iso(x1, y1, z0), iso(x0, y1, z0)];
  const R = [iso(x1, y1, z1), iso(x1, y0, z1), iso(x1, y0, z0), iso(x1, y1, z0)];
  const T = [iso(x0, y0, z1), iso(x1, y0, z1), iso(x1, y1, z1), iso(x0, y1, z1)];
  return [
    wallLeft(x0, x1, y1, z0, z1, left),
    wallRight(x1, y0, y1, z0, z1, right),
    shade(R, shadeRight),
    top ? poly(T, top) : '',
    ink ? outline(L, ink) + outline(R, ink) + (top ? outline(T, ink) : '') : '',
  ].join('');
}

/**
 * A gabled roof with its ridge along x. `gable` draws the end wall seen on the
 * right, `cover` the slope.
 */
export function roofX(x0, y0, x1, y1, z, rise, { cover, gable, over = 0.12, back }) {
  const ym = (y0 + y1) / 2;
  const drop = (over / ((y1 - y0) / 2)) * rise;
  const a = iso(x0 - over, ym, z + rise);
  const b = iso(x1 + over, ym, z + rise);
  const c = iso(x0 - over, y1 + over, z - drop);
  const d = iso(x1 + over, y1 + over, z - drop);
  const e = iso(x1 + over, y0 - over, z - drop);
  const w = (x1 - x0 + 2 * over) * UNIT;
  const h = Math.hypot(d[0] - b[0], d[1] - b[1]);
  const end = [iso(x1, y1, z), iso(x1, ym, z + rise), iso(x1, y0, z)];
  return [
    gable ? wallRight(x1, y0, y1, z, z + rise, gable, (gw, gh) => [[0, gh], [gw / 2, 0], [gw, gh]]) + shade(end, 0.3) : '',
    gable ? outline(end, 1.2, 0.5) : '',
    line([b, e], 5, back ?? '#5b3d34', 1) + line([b, e], 1.2, INK, 0.5),
    plane(a, b, c, w, h, cover(w, h)),
    outline([a, b, d, c], 1.8),
    line([b, d], 4, back ?? '#5b3d34', 1) + line([b, d], 1.2, INK, 0.6),
  ].join('');
}

/** A gabled roof with its ridge along y: the slope faces the lower right. */
export function roofY(x0, y0, x1, y1, z, rise, { cover, gable, over = 0.12, back }) {
  const xm = (x0 + x1) / 2;
  const drop = (over / ((x1 - x0) / 2)) * rise;
  const a = iso(xm, y1 + over, z + rise);
  const b = iso(xm, y0 - over, z + rise);
  const c = iso(x1 + over, y1 + over, z - drop);
  const d = iso(x1 + over, y0 - over, z - drop);
  const e = iso(x0 - over, y1 + over, z - drop);
  const w = (y1 - y0 + 2 * over) * UNIT;
  const h = Math.hypot(c[0] - a[0], c[1] - a[1]);
  const end = [iso(x0, y1, z), iso(xm, y1, z + rise), iso(x1, y1, z)];
  return [
    gable ? wallLeft(x0, x1, y1, z, z + rise, gable, (gw, gh) => [[0, gh], [gw / 2, 0], [gw, gh]]) : '',
    gable ? outline(end, 1.2, 0.5) : '',
    line([a, e], 5, back ?? '#6b483b', 1) + line([a, e], 1.2, INK, 0.5),
    plane(a, b, c, w, h, cover(w, h)),
    shade([a, b, d, c], 0.16),
    outline([a, b, d, c], 1.8),
    line([a, c], 4, back ?? '#6b483b', 1) + line([a, c], 1.2, INK, 0.6),
  ].join('');
}

/** Soft shadow that a footprint throws to the lower right. */
export function groundShadow(x0, y0, x1, y1, length = 0.35, opacity = 0.3) {
  const o = 0.04;
  return poly(
    [iso(x0 - o, y1 + o), iso(x1 + o, y1 + o), iso(x1 + length, y1 - 0.05), iso(x1 + length, y0 + length * 0.4), iso(x1, y0), iso(x0, y0)],
    '#2c3320',
    `opacity="${opacity}" filter="url(#soft)"`,
  );
}

/** A disc lying on the ground plane. */
export const disc = (x, y, z, r, fill, extra = '') => {
  const [cx, cy] = iso(x, y, z);
  return ellipse(cx, cy, r * HW * 1.414, r * HH * 1.414, fill, extra);
};

/** An upright cylinder; `skin(w, h)` draws the unrolled wall. */
export function cylinder(x, y, r, z0, z1, { skin, top, taper = 1, ink = 1.6 }) {
  const [cx, cy0] = iso(x, y, z0);
  const cy1 = cy0 - (z1 - z0);
  const rx = r * HW * 1.414;
  const ry = rx / 2;
  const tx = rx * taper;
  const ty = tx / 2;
  const id = `c${clipId++}`;
  const body = `M${f(cx - tx)} ${f(cy1)} L${f(cx - rx)} ${f(cy0)} A${f(rx)} ${f(ry)} 0 0 0 ${f(cx + rx)} ${f(cy0)} L${f(cx + tx)} ${f(cy1)} A${f(tx)} ${f(ty)} 0 0 1 ${f(cx - tx)} ${f(cy1)} Z`;
  const h = cy0 + ry - cy1 + ty;
  return [
    `<clipPath id="${id}"><path d="${body}"/></clipPath>`,
    `<g clip-path="url(#${id})"><g transform="translate(${f(cx - rx)} ${f(cy1 - ty)})">${skin(rx * 2, h)}</g>`,
    `<rect x="${f(cx - rx)}" y="${f(cy1 - ty)}" width="${f(rx * 2)}" height="${f(h)}" fill="url(#round)"/></g>`,
    `<path d="${body}" fill="none" ${inked(ink)}/>`,
    top ? ellipse(cx, cy1, tx, ty, top, inked(ink)) : '',
  ].join('');
}

/** A cone roof on a round building. */
export function cone(x, y, r, z, rise, cover) {
  const [cx, cy] = iso(x, y, z);
  const rx = r * HW * 1.414;
  const ry = rx / 2;
  const id = `c${clipId++}`;
  const d = `M${f(cx)} ${f(cy - rise)} L${f(cx - rx)} ${f(cy)} A${f(rx)} ${f(ry)} 0 0 0 ${f(cx + rx)} ${f(cy)} Z`;
  return [
    `<clipPath id="${id}"><path d="${d}"/></clipPath><g clip-path="url(#${id})">`,
    `<g transform="translate(${f(cx - rx)} ${f(cy - rise)})">${cover(rx * 2, rise + ry)}</g>`,
    `<rect x="${f(cx - rx)}" y="${f(cy - rise)}" width="${f(rx * 2)}" height="${f(rise + ry)}" fill="url(#round)"/></g>`,
    `<path d="${d}" fill="none" ${inked(1.8)}/>`,
  ].join('');
}

/** Wraps a drawing into an SVG with the paint filter that gives it its hand. */
export function sheet(body, [x, y, w, h], scale = 2, { wobble = 2.2, grain = 0.085 } = {}) {
  return `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${w * scale}" height="${h * scale}" viewBox="${x} ${y} ${w} ${h}">
<defs>
<filter id="soft" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="3"/></filter>
<filter id="paint" filterUnits="userSpaceOnUse" x="${x}" y="${y}" width="${w}" height="${h}" color-interpolation-filters="sRGB">
<feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="2" seed="7" result="wave"/>
<feDisplacementMap in="SourceGraphic" in2="wave" scale="${wobble}" xChannelSelector="R" yChannelSelector="G" result="drawn"/>
<feTurbulence type="fractalNoise" baseFrequency="0.42 0.5" numOctaves="3" seed="3" result="noise"/>
<feColorMatrix in="noise" type="matrix" values="0 0 0 0 0.16  0 0 0 0 0.1  0 0 0 0 0.2  ${grain * 5} 0 0 0 ${-grain * 2.1}" result="speck"/>
<feComposite in="speck" in2="drawn" operator="in" result="tooth"/>
<feMerge><feMergeNode in="drawn"/><feMergeNode in="tooth"/></feMerge>
</filter>
<linearGradient id="round"><stop offset="0" stop-color="#fff0c9" stop-opacity="0.28"/><stop offset="0.35" stop-color="#fff0c9" stop-opacity="0"/><stop offset="0.62" stop-color="${SHADE}" stop-opacity="0.08"/><stop offset="1" stop-color="${SHADE}" stop-opacity="0.45"/></linearGradient>
</defs>
<g filter="url(#paint)">${body}</g></svg>`;
}
