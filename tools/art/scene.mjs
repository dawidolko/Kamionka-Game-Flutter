/**
 * Composes a village from the sprites for the README banner and the sharing
 * image: `node art/scene.mjs`. It is art, not a screenshot of the game.
 */
import { mkdir, readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { sharp } from './src/sharp.mjs';
import { iso, seeded } from './src/iso.mjs';

const root = fileURLToPath(new URL('../../', import.meta.url));
const art = `${root}app/assets/art/`;
const world = JSON.parse(await readFile(`${art}world.json`, 'utf8'));
const quarry = JSON.parse(await readFile(`${art}quarry.json`, 'utf8'));

const things = [
  ['b_house2', 10, 8], ['b_barn1', 13, 8], ['b_board', 8, 11], ['b_cutter', 8, 5], ['b_kiln', 10, 3], ['b_mill', 13, 4], ['b_coop', 16, 8], ['b_bakery', 16, 5], ['b_weaver', 5, 10], ['b_apiary', 5, 13],
  ['b_goats', 16, 12], ['b_smithy', 13, 1], ['b_house1', 2, 12], ['b_fold', 8, 17], ['b_fountain', 11, 18], ['b_dairy', 18, 2],
  ...[[11, 11, 'wheat_ripe'], [13, 11, 'sunflower_ripe'], [11, 13, 'lavender_ripe'], [13, 13, 'pumpkin_ripe'], [8, 14, 'cabbage_ripe'], [11, 15, 'flax_ripe'], [13, 15, 'wheat_ripe'], [15, 15, 'beet_ripe'], [5, 16, 'potato_ripe']].flatMap(([x, y, crop]) => [['f_soil', x, y], [`c_${crop}`, x, y]]),
  ['b_linden', 8, 8], ['b_flowers', 12, 8], ['b_well', 12, 10], ['b_apple', 15, 10], ['b_apple', 15, 11], ['b_hay', 15, 9], ['b_scarecrow', 10, 13], ['b_lantern', 10, 10], ['b_bench', 9, 10], ['b_statue', 11, 6], ['b_dovecote', 15, 13],
  ...Array.from({ length: 13 }, (_, i) => ['b_path', 8 + i, 10]).filter(([, x]) => ![9, 10, 12, 15, 16, 17].includes(x)),
  ...Array.from({ length: 6 }, (_, i) => ['b_path', 10, 14 + i]),
];
const size = { b_fountain: 2 };
const spanOf = (name) => (name.startsWith('b_') && !['b_linden', 'b_flowers', 'b_well', 'b_apple', 'b_hay', 'b_scarecrow', 'b_lantern', 'b_bench', 'b_statue', 'b_dovecote', 'b_path', 'b_wall'].includes(name) ? 2 : /^[fc]_/.test(name) ? 2 : (size[name] ?? 1));

const rng = seeded(12);
const taken = (x, y) => things.some(([name, tx, ty]) => x > tx - 1.1 && x < tx + spanOf(name) + 0.2 && y > ty - 1.1 && y < ty + spanOf(name) + 0.2) || (x < 8.6 && y < 8.6);
for (let i = 0; i < 700; i++) {
  const [x, y] = [rng.range(-14, 34), rng.range(-14, 34)];
  if (taken(x, y)) continue;
  const inside = x > 1 && y > 1 && x < 20 && y < 20;
  const kinds = inside ? ['n_grassA', 'n_grassB', 'n_meadow', 'n_pebbles', 'n_grassA'] : ['n_oak', 'n_birch', 'n_pine', 'n_pine', 'n_oak', 'n_bush', 'n_berryBush', 'n_grassA', 'n_meadow', 'n_boulder'];
  things.push([rng.pick(kinds), x, y]);
}

export async function scene(width, height, focus, zoom, file) {
  const scale = zoom * world.scale;
  const [fx, fy] = iso(...focus);
  const layers = [];
  const place = async (input, w, h, ox, oy, x, y, from) => {
    const [sx, sy] = iso(x, y);
    const left = Math.round((sx + ox - fx) * scale + width / 2);
    const top = Math.round((sy + oy - fy) * scale + height / 2);
    const [pw, ph] = [Math.max(1, Math.round((w / from) * scale)), Math.max(1, Math.round((h / from) * scale))];
    const [cutX, cutY] = [Math.max(0, -left), Math.max(0, -top)];
    const [visW, visH] = [Math.min(pw - cutX, width - left - cutX), Math.min(ph - cutY, height - top - cutY)];
    if (visW <= 0 || visH <= 0) return;
    const picture = await sharp(input).resize(pw, ph).extract({ left: cutX, top: cutY, width: visW, height: visH }).png().toBuffer();
    layers.push({ input: picture, left: left + cutX, top: top + cutY });
  };
  const [qw, qh, qx, qy] = quarry.stages.quarry3;
  await place(`${art}quarry3.webp`, qw, qh, qx, qy, 0, 0, quarry.scale);
  const order = (name, x, y) => (/^(f_|b_path)/.test(name) ? -1000 : 0) + x + y + spanOf(name);
  for (const [name, x, y] of [...things].sort((a, b) => order(...a) - order(...b))) {
    const [sx, sy, w, h, ox, oy] = world.frames[name];
    const cut = await sharp(`${art}world.webp`).extract({ left: sx, top: sy, width: w, height: h }).png().toBuffer();
    await place(cut, w, h, ox, oy, x, y, world.scale);
  }
  const blotches = Array.from({ length: 160 }, () => `<ellipse cx="${rng() * width}" cy="${rng() * height}" rx="${rng.range(40, 190)}" ry="${rng.range(18, 80)}" fill="${rng() < 0.5 ? '#b9cc74' : '#8fa653'}" opacity="0.22"/>`).join('');
  const ground = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"><defs><filter id="b"><feGaussianBlur stdDeviation="14"/></filter><linearGradient id="g" x2="0" y2="1"><stop stop-color="#9db45c"/><stop offset="1" stop-color="#a9c067"/></linearGradient></defs><rect width="100%" height="100%" fill="url(#g)"/><g filter="url(#b)">${blotches}</g></svg>`;
  await sharp(Buffer.from(ground)).composite(layers).toFile(file);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  await mkdir(`${root}docs/readme`, { recursive: true });
  await scene(1600, 760, [10.2, 9.4], 0.62, `${root}docs/readme/village.webp`);
}
