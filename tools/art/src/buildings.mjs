/** The houses and workshops of the village. Every one stands on 2 x 2 tiles. */
import { INK, block, cone, cylinder, darken, ellipse, groundShadow, inked, iso, lighten, line, outline, path, plane, poly, roofX, roofY, seeded, wallLeft } from './iso.mjs';
import { COPPER, MOSS, PLASTER, SLATE, STONE, TIMBER, WHEAT, brick, door, framed, over, planks, plaster, shingles, stone, thatch, window } from './materials.mjs';

const COBALT = '#3f5f94';
const ROOF_RED = '#b4553a';

/** Trampled earth that ties a building to the meadow. */
export const yard = (seed = 1, color = '#c3ab78') => {
  const rng = seeded(seed);
  let art = '';
  const edge = [];
  for (let i = 0; i < 28; i++) {
    const a = (i / 28) * Math.PI * 2;
    const r = 0.86 + rng() * 0.12;
    const s = Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a)));
    edge.push(iso(1 + (Math.cos(a) / s) * r, 1 + (Math.sin(a) / s) * r));
  }
  art += poly(edge, color, 'opacity="0.85"');
  for (let i = 0; i < 26; i++) {
    const [x, y] = iso(rng.range(0.15, 1.9), rng.range(0.15, 1.9));
    art += ellipse(x, y, rng.range(2, 6), rng.range(1, 2.6), rng() < 0.5 ? lighten(color, 0.35) : darken(color, 0.18), 'opacity="0.6"');
  }
  return art;
};

export const smokeStack = (x, y, z, h, material = brick('#a5533c', 9), size = 0.2) =>
  block(x, y, x + size, y + size, z, z + h, { left: material, top: '#3a2f33' }) +
  block(x - 0.03, y - 0.03, x + size + 0.03, y + size + 0.03, z + h - 5, z + h, { left: stone('#cbb995', 3, 5), top: '#4a3a3c' });

export const tuft = (x, y, z, scale = 1, color = MOSS) => {
  const [cx, cy] = iso(x, y, z);
  return [-5, -2, 1, 4].map((dx, i) => `<path d="M${cx + dx * scale} ${cy} q${(i - 1.5) * scale} ${-5 * scale} ${(i - 1.5) * 2 * scale} ${-(7 + (i % 2) * 3) * scale}" stroke="${i % 2 ? darken(color, 0.2) : lighten(color, 0.15)}" stroke-width="${1.6 * scale}" fill="none" stroke-linecap="round"/>`).join('');
};

export const blossom = (x, y, z, color, r = 2.2) => {
  const [cx, cy] = iso(x, y, z);
  return ellipse(cx, cy, r, r * 0.9, color, inked(0.6, 0.5)) + ellipse(cx - 0.3, cy - 0.3, r * 0.4, r * 0.35, '#fff3c0');
};

export const barrel = (x, y, z = 0, r = 0.11, h = 17) =>
  cylinder(x, y, r, z, z + h, { skin: (w, hh) => planks('#a06a40', 8, 4)(w, hh) + `<rect y="${hh * 0.28}" width="${w}" height="2" fill="#4b4a55"/><rect y="${hh * 0.72}" width="${w}" height="2" fill="#4b4a55"/>`, top: '#7a4c30', ink: 1.2 });

export const crate = (x, y, z = 0, s = 0.24, h = 12, fill = '#c98f4e') =>
  block(x, y, x + s, y + s, z, z + h, { left: planks(TIMBER, 4, 5), top: fill, ink: 1.1 });

export const sack = (x, y, color = '#d8bd8a') => {
  const [cx, cy] = iso(x, y);
  return path(`M${cx - 7} ${cy} q-3 -9 2 -13 l-2 -4 q5 -3 10 0 l-2 4 q6 4 3 13 q-5 3 -11 0z`, color, inked(1.1)) + path(`M${cx - 4} ${cy - 13} q4 2 7 0`, 'none', inked(1.1));
};

const log = (x, y, z, len, r = 5) => {
  const a = iso(x, y, z);
  const b = iso(x + len, y, z);
  return line([a, b], r * 2, darken(TIMBER, 0.15), 1) + line([[a[0], a[1] - 2], [b[0], b[1] - 2]], r, lighten(TIMBER, 0.2), 1) + ellipse(b[0], b[1], r * 0.75, r, '#e2bd86', inked(1)) + ellipse(b[0], b[1], r * 0.35, r * 0.5, 'none', inked(0.7, 0.5));
};

const sideWindow = (w, h, options) => window(w * 0.5 - 5, h * 0.3, 10, 12, options);

export const buildings = {
  house1: () => yard(1) + groundShadow(0.3, 0.35, 1.75, 1.7) +
    smokeStack(0.5, 0.7, 48, 42) +
    block(0.3, 0.4, 1.7, 1.6, 0, 36, { left: over(plaster(PLASTER, 5), (w, h) => door(w * 0.44, 14, 25, COBALT, h) + window(w * 0.12, 11, 11, 12, { shutters: COBALT }) + window(w * 0.76, 11, 11, 12, { shutters: COBALT })), right: over(plaster(PLASTER, 6), (w, h) => sideWindow(w, h, { shutters: COBALT })) }) +
    roofX(0.3, 0.4, 1.7, 1.6, 36, 44, { cover: thatch(WHEAT, 6), gable: planks('#a8744c', 3) }) +
    blossom(0.5, 1.72, 4, '#d9574a') + tuft(0.48, 1.74, 0) + blossom(0.62, 1.74, 5, '#f3c14b') + tuft(1.35, 1.76, 0) + blossom(1.38, 1.76, 8, '#d9574a') + blossom(1.5, 1.74, 6, '#f6efe0') + barrel(1.86, 0.62),

  house2: () => yard(2) + groundShadow(0.2, 0.25, 1.8, 1.72) +
    smokeStack(0.42, 0.6, 72, 46, stone(STONE, 9, 6)) +
    block(0.2, 0.3, 1.75, 1.65, 0, 26, { left: over(stone(STONE, 2), (w, h) => door(w * 0.43, 15, 23, COBALT, h) + window(w * 0.13, 7, 12, 11) + window(w * 0.75, 7, 12, 11)), right: over(stone(STONE, 3), (w, h) => window(w * 0.3, 7, 11, 11) + window(w * 0.62, 7, 11, 11)) }) +
    block(0.16, 0.26, 1.79, 1.69, 26, 56, { left: over(framed(PLASTER, TIMBER, 4), (w) => window(w * 0.16, 9, 12, 12, { shutters: COBALT }) + window(w * 0.7, 9, 12, 12, { shutters: COBALT })), right: over(framed(PLASTER, TIMBER, 3), (w, h) => sideWindow(w, h, {})) }) +
    roofX(0.16, 0.26, 1.79, 1.69, 56, 50, { cover: shingles(ROOF_RED, 4), gable: planks('#a8744c', 3) }) +
    [0.45, 0.6, 1.35, 1.5].map((x, i) => tuft(x, 1.78, 0) + blossom(x, 1.78, 6 + i, ['#d9574a', '#f3c14b', '#e98fb0', '#f6efe0'][i])).join('') + barrel(1.88, 0.5),

  house3: () => yard(3) + groundShadow(0.12, 0.15, 1.85, 1.8) +
    smokeStack(0.36, 0.42, 84, 50, stone(STONE, 9, 6)) +
    block(0.12, 0.2, 1.8, 1.45, 0, 32, { left: over(stone(STONE, 2), (w) => window(w * 0.1, 9, 12, 14) + window(w * 0.3, 9, 12, 14) + window(w * 0.8, 9, 12, 14)), right: over(stone(STONE, 3), (w) => window(w * 0.24, 9, 11, 14) + window(w * 0.6, 9, 11, 14)) }) +
    block(0.12, 0.2, 1.8, 1.45, 32, 64, { left: over(framed(PLASTER, TIMBER, 5), (w) => window(w * 0.1, 9, 12, 13, { shutters: COBALT }) + window(w * 0.78, 9, 12, 13, { shutters: COBALT })), right: over(framed(PLASTER, TIMBER, 3), (w, h) => sideWindow(w, h, { shutters: COBALT })) }) +
    roofX(0.12, 0.2, 1.8, 1.45, 64, 48, { cover: shingles(COBALT, 4), gable: framed('#e8d7b2', TIMBER, 2) }) +
    block(0.66, 1.4, 1.26, 1.85, 0, 58, { left: over(stone(lighten(STONE, 0.3), 12), (w, h) => door(w * 0.27, 15, 25, ROOF_RED, h) + window(w * 0.33, 7, 11, 13)), right: stone(STONE, 13) }) +
    roofY(0.66, 1.3, 1.26, 1.85, 58, 30, { cover: shingles(COBALT, 8), gable: framed('#e8d7b2', TIMBER, 1), over: 0.08 }) +
    [0.3, 0.45, 1.45, 1.6].map((x, i) => tuft(x, 1.6, 0) + blossom(x, 1.6, 7 + i, ['#d9574a', '#f3c14b', '#e98fb0', '#f6efe0'][i])).join(''),

  barn1: () => yard(4) + groundShadow(0.25, 0.3, 1.75, 1.75) +
    block(0.25, 0.3, 1.75, 1.7, 0, 10, { left: stone(STONE, 4) }) +
    block(0.28, 0.33, 1.72, 1.67, 10, 46, { left: over(planks('#a4623f', 4), (w, h) => `<rect x="${w * 0.33}" y="6" width="${w * 0.34}" height="${h - 6}" fill="#7a4530" stroke="${INK}" stroke-width="1.2"/><path d="M${w * 0.33} 6 L${w * 0.67} ${h} M${w * 0.67} 6 L${w * 0.33} ${h} M${w * 0.5} 6 V${h}" stroke="#e8d3a4" stroke-width="2"/>`), right: planks('#a4623f', 5) }) +
    roofY(0.28, 0.33, 1.72, 1.67, 46, 46, { cover: thatch('#d9a945', 9), gable: over(planks('#b57246', 7), (w, h) => `<circle cx="${w / 2}" cy="${h * 0.62}" r="7" fill="#4a3034" stroke="#e8d3a4" stroke-width="2"/>`) }) +
    sack(0.5, 1.86) + sack(0.66, 1.9, '#cfae78') + crate(1.3, 1.74, 0, 0.22, 11, WHEAT),

  barn2: () => yard(5) + groundShadow(0.15, 0.2, 1.85, 1.8) +
    block(0.15, 0.2, 1.82, 1.75, 0, 26, { left: over(stone(STONE, 4), (w, h) => `<rect x="${w * 0.33}" y="0" width="${w * 0.34}" height="${h}" fill="#7a4530" stroke="${INK}" stroke-width="1.2"/><path d="M${w * 0.33} 0 L${w * 0.67} ${h} M${w * 0.67} 0 L${w * 0.33} ${h} M${w * 0.5} 0 V${h}" stroke="#e8d3a4" stroke-width="2"/>`), right: stone(STONE, 6) }) +
    block(0.15, 0.2, 1.82, 1.75, 26, 60, { left: over(planks('#a4623f', 4), (w) => window(w * 0.12, 9, 10, 12) + window(w * 0.79, 9, 10, 12)), right: over(planks('#a4623f', 5), (w) => window(w * 0.2, 9, 10, 12) + window(w * 0.65, 9, 10, 12)) }) +
    roofY(0.15, 0.2, 1.82, 1.75, 60, 50, { cover: shingles('#6d7f52', 9), gable: over(planks('#b57246', 7), (w, h) => `<circle cx="${w / 2}" cy="${h * 0.6}" r="8" fill="#4a3034" stroke="#e8d3a4" stroke-width="2"/>`) }) +
    sack(0.42, 1.93) + sack(0.58, 1.95, '#cfae78') + crate(1.36, 1.8, 0, 0.2, 11, WHEAT) + barrel(1.92, 1.2),

  cutter: () => yard(6, '#d3c6a4') + groundShadow(0.15, 0.2, 1.2, 1.1) +
    block(0.15, 0.2, 1.2, 1.1, 0, 34, { left: over(stone(STONE, 14), (w, h) => door(w * 0.36, 15, 24, '#7a5a3e', h)), right: over(stone(STONE, 15), (w, h) => sideWindow(w, h)) }) +
    roofX(0.15, 0.2, 1.2, 1.1, 34, 30, { cover: shingles(SLATE, 4), gable: stone(STONE, 16) }) +
    block(1.28, 0.3, 1.72, 0.74, 0, 24, { left: stone(lighten(STONE, 0.45), 31, 24), top: lighten(STONE, 0.6) }) +
    block(1.36, 0.36, 1.66, 0.66, 24, 42, { left: stone(lighten(STONE, 0.45), 33, 18), top: lighten(STONE, 0.65) }) +
    block(0.3, 1.35, 0.8, 1.7, 0, 15, { left: stone(lighten(STONE, 0.5), 35, 15), top: lighten(STONE, 0.7) }) +
    (() => { const [x, y] = iso(0.55, 1.5, 15); return line([[x - 4, y - 1], [x + 14, y - 20]], 3, TIMBER, 1) + path(`M${x + 6} ${y - 24} l14 6 l-3 6 l-14 -6z`, '#6b7280', inked(1.2)); })() +
    block(1.15, 1.25, 1.75, 1.75, 0, 9, { left: planks(TIMBER, 5, 6), top: '#b98a58' }) + (() => { const [x, y] = iso(1.45, 1.5, 9); return ellipse(x, y - 13, 5, 14, '#8d95a3', inked(1.3)) + ellipse(x - 1.5, y - 13, 5, 14, '#b9c0ca', inked(1.2)) + ellipse(x - 1.5, y - 13, 1.4, 3, INK); })(),

  coop: () => yard(7, '#cdb27a') + groundShadow(0.25, 0.25, 1.35, 1.2) +
    [[0.3, 0.3], [1.25, 0.3], [0.3, 1.1], [1.25, 1.1]].map(([x, y]) => line([iso(x, y, 0), iso(x, y, 14)], 4, darken(TIMBER, 0.2), 1)).join('') +
    block(0.22, 0.22, 1.35, 1.2, 12, 42, { left: over(planks('#d0885a', 14), (w, h) => `<path d="M${w * 0.36} ${h} v-13 q8 -9 16 0 v13z" fill="#3f2a2e" stroke="#f1dfb9" stroke-width="2"/>` + window(w * 0.1, 8, 10, 9) + window(w * 0.76, 8, 10, 9)), right: over(planks('#d0885a', 15), (w, h) => sideWindow(w, h)) }) +
    roofX(0.22, 0.22, 1.35, 1.2, 42, 30, { cover: shingles('#5e8579', 4), gable: planks('#d0885a', 3) }) +
    plane(iso(0.66, 1.2, 12), iso(0.86, 1.2, 12), iso(0.66, 1.75, 0), 11, 40, planks('#b98a58', 3, 11)(11, 40) + [6, 13, 20, 27, 34].map((y) => `<rect y="${y}" width="11" height="2" fill="#6b4630"/>`).join('')) +
    fence([[0.1, 1.9], [1.9, 1.9], [1.9, 0.15]]) + hen(1.45, 1.35) + hen(1.15, 1.62, '#c9743f', true) + hen(0.35, 1.6, '#efe3cb'),

  kiln: () => yard(8, '#c79f76') + groundShadow(0.3, 0.3, 1.45, 1.4) +
    cylinder(0.85, 0.85, 0.44, 0, 34, { skin: brick('#b5573c', 2) }) +
    cylinder(0.85, 0.85, 0.42, 34, 92, { skin: brick('#bd6243', 3), taper: 0.42, top: '#3a2f33' }) +
    cylinder(0.85, 0.85, 0.2, 90, 97, { skin: stone('#cbb995', 4, 7), top: '#40303a', ink: 1.4 }) +
    (() => { const [x, y] = iso(1.02, 1.3, 2); return path(`M${x - 13} ${y} v-14 q13 -16 26 0 v14 q-13 7 -26 0z`, '#4a2b2b', `stroke="${lighten('#b5573c', 0.5)}" stroke-width="3.5"`) + path(`M${x - 8} ${y} q-3 -9 3 -13 q0 5 4 2 q-1 -8 4 -12 q0 8 4 10 q4 6 0 13 q-8 3 -15 0z`, '#f08a3c') + path(`M${x - 4} ${y + 1} q0 -8 5 -11 q4 6 3 11 q-4 1 -8 0z`, '#ffd766'); })() +
    crate(1.5, 0.35, 0, 0.32, 12, '#b5573c') + block(1.52, 0.75, 1.86, 1.0, 0, 14, { left: brick('#c4694a', 7), top: '#d08a68' }) +
    log(0.25, 1.62, 4, 0.55) + log(0.25, 1.78, 4, 0.55) + log(0.27, 1.7, 13, 0.5) + pot(1.55, 1.45) + pot(1.75, 1.6, 0.8) + pot(1.4, 1.65, 0.7, COBALT),

  mill: () => yard(9) + groundShadow(0.4, 0.4, 1.5, 1.45) +
    cylinder(1, 1, 0.5, 0, 14, { skin: stone(STONE, 4, 8) }) +
    cylinder(1, 1, 0.47, 12, 92, { skin: (w, h) => plaster('#f6ecd2', 7)(w, h) + door(w * 0.56, 14, 26, COBALT, h - 4) + window(w * 0.3, h * 0.36, 10, 12) + window(w * 0.62, h * 0.2, 9, 11), taper: 0.7 }) +
    cone(1, 1, 0.42, 92, 40, shingles('#a14e36', 4, 8)) +
    sack(0.45, 1.75) + sack(0.62, 1.8, '#cfae78') + sack(0.55, 1.86, '#e2cb9b'),

  bakery: () => yard(10) + groundShadow(0.2, 0.25, 1.75, 1.6) +
    smokeStack(1.25, 0.45, 40, 58, brick('#b5573c', 9), 0.26) +
    block(0.2, 0.3, 1.75, 1.5, 0, 38, { left: over(framed(PLASTER, TIMBER, 4), (w, h) => door(w * 0.08, 15, 26, '#7b9a4f', h) + `<rect x="${w * 0.42}" y="10" width="${w * 0.48}" height="17" fill="#ffd98a" stroke="${INK}" stroke-width="1"/>` + [0.47, 0.6, 0.73].map((x) => `<ellipse cx="${w * x + 5}" cy="22" rx="6" ry="4" fill="#c98140" stroke="${INK}" stroke-width="0.8"/>`).join('')), right: over(framed(PLASTER, TIMBER, 3), (w, h) => sideWindow(w, h)) }) +
    roofX(0.2, 0.3, 1.75, 1.5, 38, 42, { cover: shingles('#c9803d', 4), gable: planks('#a8744c', 3) }) +
    awning(0.82, 1.62, 1.5, 34) + sack(1.86, 1.15) + sack(1.86, 1.35, '#cfae78') + sign(0.12, 1.75, 'loaf'),

  goats: () => yard(11, '#b9a56c') + groundShadow(0.15, 0.2, 1.3, 1.1) +
    block(0.15, 0.2, 1.3, 1.1, 0, 34, { left: over(planks('#8e6b4a', 14), (w, h) => `<rect x="${w * 0.2}" y="8" width="${w * 0.6}" height="${h - 8}" fill="#3f2a2e" stroke="#e8d3a4" stroke-width="2"/>`), right: planks('#8e6b4a', 15) }) +
    roofX(0.15, 0.2, 1.3, 1.1, 34, 30, { cover: thatch('#c9a24a', 9), gable: planks('#9c774f', 3) }) +
    block(1.42, 0.35, 1.72, 0.95, 0, 10, { left: planks(TIMBER, 5, 6), top: WHEAT }) + goat(0.55, 1.5) + goat(1.4, 1.4, '#b98a5e', true) + fence([[0.1, 1.92], [1.92, 1.92], [1.92, 0.15]]),

  weaver: () => yard(12) + groundShadow(0.25, 0.3, 1.7, 1.45) +
    block(0.25, 0.3, 1.65, 1.35, 0, 40, { left: over(plaster('#e9d3dc', 5), (w, h) => door(w * 0.12, 15, 27, '#8a5b7c', h) + window(w * 0.42, 11, 14, 15, { shutters: '#8a5b7c' }) + window(w * 0.78, 11, 12, 15)), right: over(plaster('#e9d3dc', 6), (w, h) => sideWindow(w, h, { shutters: '#8a5b7c' })) }) +
    roofX(0.25, 0.3, 1.65, 1.35, 40, 40, { cover: shingles('#7c5a86', 4), gable: planks('#b28a5a', 3) }) +
    line([iso(0.2, 1.72), iso(0.2, 1.72, 34)], 4, TIMBER, 1) + line([iso(1.8, 1.72), iso(1.8, 1.72, 34)], 4, TIMBER, 1) + line([iso(0.2, 1.72, 33), iso(1.8, 1.72, 33)], 1.4) +
    [['#d9574a', 0.32], ['#f3e3b8', 0.72], ['#4f78a8', 1.12], ['#e2b045', 1.48]].map(([color, x], i) => wallLeft(x, x + 0.3, 1.72, 6 + (i % 2) * 3, 33, over(plaster(color, i + 20), (w, h) => `<path d="M0 ${h - 6} H${w} M0 5 H${w}" stroke="#fff3d6" stroke-width="2" opacity="0.8"/>`)) + outline([iso(x, 1.72, 33), iso(x + 0.3, 1.72, 33), iso(x + 0.3, 1.72, 6 + (i % 2) * 3), iso(x, 1.72, 6 + (i % 2) * 3)], 1.1)).join(''),

  smithy: () => yard(13, '#a89a86') + groundShadow(0.15, 0.2, 1.75, 1.3) +
    smokeStack(0.4, 0.5, 40, 56, stone('#8f8b88', 9, 6), 0.3) +
    block(0.15, 0.2, 1.7, 1.2, 0, 38, { left: over(stone('#a7a19a', 24), (w, h) => `<path d="M${w * 0.28} ${h} v-20 q${w * 0.2} -14 ${w * 0.4} 0 v20z" fill="#3a2529" stroke="${lighten('#a7a19a', 0.5)}" stroke-width="3"/><ellipse cx="${w * 0.48}" cy="${h - 5}" rx="13" ry="7" fill="#f0843a"/><ellipse cx="${w * 0.48}" cy="${h - 5}" rx="7" ry="4" fill="#ffd766"/>`), right: over(stone('#a7a19a', 25), (w, h) => sideWindow(w, h)) }) +
    roofX(0.15, 0.2, 1.7, 1.2, 38, 38, { cover: shingles('#5b5f70', 4), gable: stone('#a7a19a', 26) }) +
    anvil(0.75, 1.65) + barrel(1.6, 1.5) + block(1.15, 1.62, 1.45, 1.82, 0, 8, { left: planks(TIMBER, 5, 6), top: '#7b7f8c' }),

  dairy: () => yard(14) + groundShadow(0.25, 0.25, 1.7, 1.5) +
    block(0.25, 0.3, 1.7, 1.4, 0, 38, { left: over(plaster('#f7f0de', 5), (w, h) => `<rect y="${h - 13}" width="${w}" height="13" fill="#7fa9bd"/>` + door(w * 0.42, 16, 27, '#4f86a0', h) + window(w * 0.12, 9, 12, 13, { shutters: '#4f86a0' }) + window(w * 0.75, 9, 12, 13, { shutters: '#4f86a0' })), right: over(plaster('#f7f0de', 6), (w, h) => `<rect y="${h - 13}" width="${w}" height="13" fill="#7fa9bd"/>` + sideWindow(w, h, {})) }) +
    roofX(0.25, 0.3, 1.7, 1.4, 38, 40, { cover: shingles('#5e95ad', 4), gable: planks('#d8c08e', 3) }) +
    can(0.45, 1.68) + can(0.62, 1.74) + can(0.36, 1.82) + cheese(1.35, 1.7),

  fold: () => yard(15, '#a9b06a') + groundShadow(0.2, 0.2, 1.35, 1.05) +
    block(0.15, 0.18, 1.35, 1.0, 0, 26, { left: over(stone(STONE, 44), (w, h) => `<rect x="${w * 0.24}" y="3" width="${w * 0.52}" height="${h}" fill="#3f2a2e" stroke="#e8d3a4" stroke-width="2"/>`), right: stone(STONE, 45) }) +
    roofX(0.15, 0.18, 1.35, 1.0, 26, 34, { cover: thatch('#d9b45a', 9), gable: planks('#9c774f', 3) }) +
    sheep(0.45, 1.45) + sheep(1.0, 1.65, true) + sheep(1.55, 1.1) + fence([[0.1, 1.92], [1.92, 1.92], [1.92, 0.15]]),

  apiary: () => yard(16, '#a3b06a') +
    [[0.4, 0.45, WHEAT], [1.05, 0.4, '#7fa9bd'], [1.6, 0.6, '#d98a5a'], [0.45, 1.15, '#b8c46a'], [1.15, 1.1, WHEAT]].map(([x, y, color]) => groundShadow(x - 0.16, y - 0.16, x + 0.2, y + 0.2, 0.2, 0.22) + hive(x, y, color)).join('') +
    [[0.2, 1.6], [0.5, 1.7], [0.85, 1.62], [1.2, 1.72], [1.55, 1.55], [1.8, 1.3], [1.75, 1.75]].map(([x, y], i) => tuft(x, y, 0, 1.1) + blossom(x, y, 9, ['#8d6bb8', '#e98fb0', '#f3c14b', '#8d6bb8', '#d9574a', '#f6efe0', '#8d6bb8'][i], 3)).join(''),

  board: () => yard(17) + groundShadow(0.35, 0.8, 1.65, 1.15, 0.25) +
    line([iso(0.4, 1), iso(0.4, 1, 66)], 6, darken(TIMBER, 0.1), 1) + line([iso(1.6, 1), iso(1.6, 1, 66)], 6, darken(TIMBER, 0.1), 1) +
    wallLeft(0.36, 1.64, 1.02, 16, 52, over(planks('#c08a54', 5, 12), (w) => [[6, 6, -4, '#fbf3dc'], [27, 5, 3, '#f6e3b0'], [48, 7, -2, '#fbf3dc']].map(([x, y, r, color], i) => `<g transform="rotate(${r} ${x + 8} ${y + 10})"><rect x="${x}" y="${y}" width="16" height="21" fill="${color}" stroke="${INK}" stroke-width="0.8"/><path d="M${x + 3} ${y + 11} h10 M${x + 3} ${y + 14.5} h10 M${x + 3} ${y + 18} h6" stroke="#9a8466" stroke-width="1.2"/><circle cx="${x + 8}" cy="${y + 5.5}" r="2.6" fill="${['#b5573c', '#7f9a45', '#3f5f94'][i]}"/><circle cx="${x + 8}" cy="${y}" r="1.7" fill="#d9574a" stroke="${INK}" stroke-width="0.6"/></g>`).join(''))) +
    outline([iso(0.36, 1.02, 52), iso(1.64, 1.02, 52), iso(1.64, 1.02, 16), iso(0.36, 1.02, 16)], 1.8) +
    roofX(0.36, 0.84, 1.64, 1.12, 64, 13, { cover: shingles(ROOF_RED, 4, 7), gable: planks('#a8744c', 3), over: 0.1 }) +
    crate(0.5, 1.45, 0, 0.3, 11, '#d9574a') + crate(0.92, 1.5, 0, 0.28, 11, '#b8c46a') + barrel(1.55, 1.5),

  site: () => yard(18) + groundShadow(0.25, 0.25, 1.75, 1.75, 0.2, 0.2) +
    block(0.3, 0.3, 1.7, 1.7, 0, 14, { left: stone(STONE, 50), top: '#b69a6c' }) +
    [[0.3, 0.3], [1.7, 0.3], [0.3, 1.7], [1.7, 1.7], [1, 1.7], [1.7, 1]].map(([x, y]) => line([iso(x, y, 10), iso(x, y, 62)], 4.5, TIMBER, 1) + line([iso(x, y, 10), iso(x, y, 62)], 1, INK, 0.35)).join('') +
    [38, 62].map((z) => line([iso(0.3, 1.7, z), iso(1.7, 1.7, z), iso(1.7, 0.3, z)], 4.5, lighten(TIMBER, 0.15), 1)).join('') +
    line([iso(0.3, 1.7, 12), iso(1, 1.7, 38)], 3, lighten(TIMBER, 0.3), 1) + line([iso(1.7, 1, 12), iso(1.7, 0.3, 38)], 3, lighten(TIMBER, 0.3), 1) +
    poly([iso(0.3, 1.45, 38), iso(1.7, 1.45, 38), iso(1.7, 1.72, 38), iso(0.3, 1.72, 38)], '#c99a62', inked(1.4)) + crate(0.6, 0.7, 14, 0.4, 14, '#b5573c') + sack(1.9, 1.95),
};

/** Sails of the mill, drawn upright around their hub so the game can turn them. */
export const millSails = () => [0, 90, 180, 270].map((angle) => `<g transform="rotate(${angle + 20})"><path d="M0 0 V-56" stroke="${TIMBER}" stroke-width="3.6" stroke-linecap="round"/><path d="M1 -14 H15 V-55 H1z" fill="#f7eccd" ${inked(1.2)}/><path d="M1 -24 H15 M1 -34 H15 M1 -44 H15 M8 -14 V-55" stroke="${TIMBER}" stroke-width="1.2" opacity="0.8"/></g>`).join('') + ellipse(0, 0, 5, 5, COPPER, inked(1.4));

function fence(points) {
  let art = '';
  for (let i = 1; i < points.length; i++) {
    const [a, b] = [points[i - 1], points[i]];
    const steps = Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.3);
    const at = (t, z) => iso(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, z);
    for (const z of [6, 13]) art += line([at(0, z), at(1, z)], 2.6, '#b98f62', 1) + line([at(0, z - 1.4), at(1, z - 1.4)], 0.7, INK, 0.5);
    for (let s = 0; s <= steps; s++) art += line([at(s / steps, 0), at(s / steps, 18)], 3.6, INK, 0.7) + line([at(s / steps, 0.5), at(s / steps, 17.5)], 2.4, '#d3ab78', 1);
  }
  return art;
}

export function hen(x, y, color = '#f3e6cd', flip = false) {
  const [cx, cy] = iso(x, y);
  return `<g transform="translate(${cx} ${cy}) scale(${flip ? -1 : 1} 1)">${ellipse(0, 1, 9, 3, '#2c3320', 'opacity="0.25"')}<path d="M-2 0 v-4 M2 0 v-4" stroke="#d98c2e" stroke-width="1.5"/><path d="M-10 -14 q3 5 6 3 q4 -3 7 -7 q3 -4 6 0 l3 2 l-3 1 q1 12 -8 12 q-9 0 -11 -11z" fill="${color}" ${inked(1.2)}/><path d="M-5 -10 q5 6 9 0 q-2 6 -6 5z" fill="${darken(color, 0.2)}"/><path d="M4 -18 q1 -4 3 -1 q2 -3 3 1z" fill="#d23f36" ${inked(0.7)}/><circle cx="7" cy="-15" r="0.9" fill="${INK}"/></g>`;
}

export function goat(x, y, color = '#f1e7d4', flip = false) {
  const [cx, cy] = iso(x, y);
  return `<g transform="translate(${cx} ${cy}) scale(${flip ? -1 : 1} 1)">${ellipse(0, 1, 16, 5, '#2c3320', 'opacity="0.25"')}<path d="M-10 0 v-10 M-6 1 v-10 M6 1 v-10 M10 0 v-10" stroke="${darken(color, 0.35)}" stroke-width="2.6" stroke-linecap="round"/><path d="M-14 -20 q0 -5 6 -5 h13 q3 -8 9 -8 q7 1 9 6 l-3 3 h-6 q-1 14 -8 15 h-13 q-7 -1 -7 -11z" fill="${color}" ${inked(1.3)}/><path d="M13 -33 q-2 -8 -8 -8 M16 -33 q-1 -8 -5 -10" stroke="#8d7a5e" stroke-width="2" fill="none" stroke-linecap="round"/><path d="M20 -24 q1 5 -1 7" stroke="${darken(color, 0.2)}" stroke-width="2" fill="none"/><circle cx="17" cy="-28.500" r="1" fill="${INK}"/><path d="M-14 -20 l-4 -5" stroke="${color}" stroke-width="3" stroke-linecap="round"/></g>`;
}

export function sheep(x, y, flip = false) {
  const [cx, cy] = iso(x, y);
  const wool = [[-9, -14], [-4, -19], [3, -20], [9, -16], [10, -10], [4, -7], [-4, -7], [-10, -9], [0, -13]];
  return `<g transform="translate(${cx} ${cy}) scale(${flip ? -1 : 1} 1)">${ellipse(0, 1, 15, 5, '#2c3320', 'opacity="0.25"')}<path d="M-6 0 v-7 M-2 1 v-7 M5 1 v-7 M8 0 v-7" stroke="#4a3b3d" stroke-width="2.4" stroke-linecap="round"/>${wool.map(([a, b]) => ellipse(a, b, 6.4, 5.8, INK, 'opacity="0.75"')).join('')}${wool.map(([a, b]) => ellipse(a, b, 5.4, 4.8, '#f6efdf')).join('')}${wool.map(([a, b]) => ellipse(a - 1, b - 1.4, 2.6, 1.8, '#ffffff', 'opacity="0.8"')).join('')}<path d="M10 -20 q8 -3 9 4 q0 7 -5 7 q-6 -2 -4 -11z" fill="#5b494a" ${inked(1)}/><path d="M11 -19 l-5 1" stroke="#5b494a" stroke-width="2.4" stroke-linecap="round"/><circle cx="15.500" cy="-15.500" r="1" fill="#fff"/></g>`;
}

function pot(x, y, s = 1, color = '#c07a4c') {
  const [cx, cy] = iso(x, y);
  return `<g transform="translate(${cx} ${cy}) scale(${s})">${ellipse(1, 1, 9, 3, '#2c3320', 'opacity="0.25"')}<path d="M-5 0 q-6 -9 0 -15 l-1 -3 h12 l-1 3 q6 6 0 15 q-5 2 -10 0z" fill="${color}" ${inked(1.2)}/><path d="M-6.500 -10 q6 3 13 0" stroke="#f3e3b8" stroke-width="1.8" fill="none"/><ellipse cx="0" cy="-18" rx="6" ry="2" fill="${darken(color, 0.4)}"/></g>`;
}

function can(x, y) {
  const [cx, cy] = iso(x, y);
  return `<g transform="translate(${cx} ${cy})">${ellipse(1, 1, 8, 3, '#2c3320', 'opacity="0.25"')}<path d="M-6 0 v-13 q0 -3 3 -5 v-4 h6 v4 q3 2 3 5 v13 q-6 3 -12 0z" fill="#b9c4cb" ${inked(1.2)}/><path d="M-3.500 -1 v-12" stroke="#fff" stroke-width="2" opacity="0.7"/><ellipse cx="0" cy="-22" rx="4" ry="1.500" fill="#8d9aa3" ${inked(1)}/></g>`;
}

const cheese = (x, y) => cylinder(x, y, 0.13, 0, 8, { skin: () => '<rect width="60" height="40" fill="#f0c04e"/>', top: '#f8d978', ink: 1.2 }) + cylinder(x, y, 0.13, 8, 16, { skin: () => '<rect width="60" height="40" fill="#e8b144"/>', top: '#f8d978', ink: 1.2 });

function anvil(x, y) {
  const [cx, cy] = iso(x, y);
  return cylinder(x, y, 0.13, 0, 11, { skin: planks(TIMBER, 3, 5), top: '#b98a58', ink: 1.2 }) + path(`M${cx - 15} ${cy - 22} h9 v-4 h18 v5 q-6 1 -7 5 l3 5 h-12 l2 -5 q-8 0 -13 -6z`, '#5b606e', inked(1.4)) + path(`M${cx - 5} ${cy - 25} h16`, 'none', 'stroke="#a9b0be" stroke-width="1.6"');
}

function hive(x, y, color) {
  return block(x - 0.18, y - 0.18, x + 0.18, y + 0.18, 5, 19, { left: planks(color, 3, 20), top: color, ink: 1.3 }) +
    block(x - 0.18, y - 0.18, x + 0.18, y + 0.18, 19, 31, { left: planks(lighten(color, 0.25), 4, 20), top: color, ink: 1.3 }) +
    block(x - 0.22, y - 0.22, x + 0.22, y + 0.22, 31, 35, { left: planks('#efe2c2', 3, 20), top: '#fbf3dc', ink: 1.3 }) +
    (() => { const [cx, cy] = iso(x, y + 0.18, 10); return ellipse(cx, cy, 4, 1.8, INK); })();
}

function awning(x0, x1, y, z) {
  const w = (x1 - x0) * 54;
  let stripes = '';
  for (let i = 0, x = 0; x < w; x += 7, i++) stripes += `<rect x="${x}" width="7" height="30" fill="${i % 2 ? '#fbf3dc' : '#c8473d'}"/>`;
  return plane(iso(x0, y, z), iso(x1, y, z), iso(x0, y + 0.3, z - 9), w, 30, stripes) + outline([iso(x0, y, z), iso(x1, y, z), iso(x1, y + 0.3, z - 9), iso(x0, y + 0.3, z - 9)], 1.4);
}

function sign(x, y, kind) {
  const [cx, cy] = iso(x, y);
  return line([[cx, cy], [cx, cy - 46]], 4, TIMBER, 1) + line([[cx, cy - 44], [cx + 18, cy - 44]], 3, TIMBER, 1) + `<rect x="${cx + 4}" y="${cy - 41}" width="19" height="17" rx="3" fill="#fbf3dc" ${inked(1.2)}/>` + (kind === 'loaf' ? ellipse(cx + 13.5, cy - 32, 6.5, 4, '#c98140', inked(0.9)) : '');
}

export { fence, pot };
