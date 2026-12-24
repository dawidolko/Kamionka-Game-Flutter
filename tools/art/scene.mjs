/**
 * Puts the rendered pictures together the way the game does, without the game:
 * `node art/scene.mjs out.png 1440 900 0.95`. For looking at the art; the game
 * itself is drawn by app/lib/src/world.
 */
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { seeded } from './src/random.mjs';

const cache = fileURLToPath(new URL('../.cache/pictures/', import.meta.url));
const iso = (x, y) => [(x - y) * 48, (x + y) * 24];
const [file, width = 1440, height = 900, zoom = 0.95, fx = 11, fy = 10.4] = process.argv.slice(2).map((v, i) => (i ? Number(v) : v));

const things = [
  ['b_house2', 10, 8], ['b_barn1', 13, 8], ['b_mill', 13, 5], ['b_linden', 9, 8], ['b_apple', 12, 8],
  ...[[10, 11], [12, 11], [10, 13]].flatMap(([x, y]) => [['f_soil', x, y], ['c_wheat_ripe', x, y]]), ['f_soilWet', 12, 13], ['f_sprout', 12, 13],
  ...[8, 10, 12, 14].flatMap((v) => [['n_fenceX', v, 16], ['n_fenceY', 16, v]]),
];
const span = (name) => (/^(b_(linden|apple|flowers|well)|n_)/.test(name) ? 1 : 2);
const flat = (name) => /^(f_soil|n_grass|n_meadow|n_pebbles|b_path)/.test(name);
const rng = seeded(12);
for (let i = 0; i < 900; i++) {
  const [x, y] = [rng.range(-13, 33), rng.range(-13, 33)];
  const inside = x > 7.4 && y > 7.4 && x < 16.2 && y < 16.2;
  if (inside || (x < 7.5 && y < 7.5 && x > -4 && y > -4)) continue;
  things.push([rng.pick(rng() < 0.6 ? ['n_oak', 'n_birch', 'n_pine', 'n_pine', 'n_oak', 'n_bush'] : ['n_grassA', 'n_grassB', 'n_meadow', 'n_boulder', 'n_bush']), x, y]);
}
for (let i = 0; i < 40; i++) things.push([rng.pick(['n_grassA', 'n_grassB', 'n_meadow']), rng.range(8, 15.5), rng.range(8, 15.5)]);

const pictures = new Map();
async function picture(kind, name, scale) {
  const key = `${kind}/${name}`;
  if (!pictures.has(key)) {
    pictures.set(key, readFile(`${cache}${key}.png`).then(async (pixels) => {
      const about = JSON.parse(await readFile(`${cache}${key}.json`, 'utf8'));
      const [w, h] = [about.width, about.height].map((v) => Math.max(1, Math.round((v / scale) * zoom)));
      return { pixels: await sharp(pixels).resize(w, h).png().toBuffer(), w, h, offset: about.offset };
    }).catch(() => null));
  }
  return pictures.get(key);
}
const [cx, cy] = iso(fx, fy);
const layers = [];
async function lay(kind, scale, [name, x, y]) {
  const p = await picture(kind, name, scale);
  if (!p) return;
  const [sx, sy] = iso(x, y);
  const [left, top] = [Math.round((sx + p.offset[0] - cx) * zoom + width / 2), Math.round((sy + p.offset[1] - cy) * zoom + height / 2)];
  const [a, b] = [Math.max(0, -left), Math.max(0, -top)];
  const [w, h] = [Math.min(p.w - a, width - left - a), Math.min(p.h - b, height - top - b)];
  if (w <= 0 || h <= 0) return;
  const input = a || b || w < p.w || h < p.h ? await sharp(p.pixels).extract({ left: a, top: b, width: w, height: h }).png().toBuffer() : p.pixels;
  layers.push({ input, left: left + a, top: top + b });
}
const depth = ([name, x, y]) => x + y + (/fence/.test(name) ? 1 : span(name)) + (name.startsWith('c_') ? 0.01 : 0);
const sorted = [...things].sort((a, b) => depth(a) - depth(b));
for (const thing of sorted) if (/^f_soil/.test(thing[0])) await lay('color', 2, thing);
for (const thing of sorted) await lay('shadow', 1, thing);
for (const thing of sorted) if (flat(thing[0]) && !/^f_soil/.test(thing[0])) await lay('color', 2, thing);
for (const thing of sorted) if (!flat(thing[0])) await lay('color', 2, thing);

const tile = await sharp(`${cache}ground/g_meadow.png`).resize(Math.round(576 * zoom), Math.round(288 * zoom)).png().toBuffer();
await sharp({ create: { width, height, channels: 4, background: '#8fae52' } }).composite([{ input: tile, tile: true }, ...layers]).png().toFile(file);
