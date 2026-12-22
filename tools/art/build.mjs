/**
 * Draws every sprite and packs it: `npm run art` in tools/.
 *
 * Writes to app/assets/art: world.webp and ui.webp with a JSON of frames each,
 * and one picture per stage of the quarry. A frame is
 * [x, y, width, height, offsetX, offsetY]: pixels in the sheet, then the place
 * of its top left corner from the anchor in map units.
 */
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { sharp } from './src/sharp.mjs';
import { sheet } from './src/iso.mjs';
import { buildings, goat, hen, millSails, sheep } from './src/buildings.mjs';
import { crops, field } from './src/crops.mjs';
import { decor, nature } from './src/nature.mjs';
import { wagon } from './src/wagon.mjs';
import { icons } from './src/icons.mjs';
import { rocks } from './src/rocks.mjs';
import { portrait } from './src/portraits.mjs';
import { quarry } from './src/quarry.mjs';

const root = fileURLToPath(new URL('../../', import.meta.url));
const out = `${root}app/assets/art/`;

/** Renders a drawing and cuts the empty margin away. */
export async function render(body, box, scale, options) {
  const { data, info } = await sharp(Buffer.from(sheet(body, box, scale, options))).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  let [left, top, right, bottom] = [info.width, info.height, 0, 0];
  for (let y = 0; y < info.height; y++) {
    for (let x = 0; x < info.width; x++) {
      if (data[(y * info.width + x) * 4 + 3] > 6) {
        left = Math.min(left, x);
        right = Math.max(right, x);
        top = Math.min(top, y);
        bottom = Math.max(bottom, y);
      }
    }
  }
  const [width, height] = [right - left + 1, bottom - top + 1];
  const pixels = await sharp(data, { raw: info }).extract({ left, top, width, height }).png().toBuffer();
  return { pixels, width, height, offset: [box[0] + left / scale, box[1] + top / scale] };
}

/** Fits a picture into a square cell. */
async function fitted(body, box, size, options) {
  const picture = await render(body, box, (size * 1.6) / box[2], options);
  const pixels = await sharp(picture.pixels).resize(size, size, { fit: 'contain', background: '#0000' }).png().toBuffer();
  return { pixels, width: size, height: size, offset: [0, 0] };
}

/** Packs pictures into rows, tallest first, with a gap against bleeding. */
async function pack(pictures, width, name, quality = 90) {
  const gap = 3;
  const order = Object.entries(pictures).sort((a, b) => b[1].height - a[1].height || a[0].localeCompare(b[0]));
  const frames = {};
  const layers = [];
  let [x, y, row] = [gap, gap, 0];
  for (const [id, picture] of order) {
    if (x + picture.width + gap > width) {
      x = gap;
      y += row + gap;
      row = 0;
    }
    frames[id] = [x, y, picture.width, picture.height, ...picture.offset.map((v) => Math.round(v * 100) / 100)];
    layers.push({ input: picture.pixels, left: x, top: y });
    x += picture.width + gap;
    row = Math.max(row, picture.height);
  }
  const height = y + row + gap;
  await sharp({ create: { width, height, channels: 4, background: '#0000' } }).composite(layers).webp({ quality, alphaQuality: 95, effort: 5 }).toFile(`${out}${name}.webp`);
  const sorted = Object.fromEntries(Object.entries(frames).sort(([a], [b]) => a.localeCompare(b)));
  await writeFile(`${out}${name}.json`, `${JSON.stringify({ width, height, scale: pictures[order[0][0]].scale ?? 2, frames: sorted }).replaceAll('],', '],\n')}\n`);
  console.log(`${name}: ${order.length} sprites, ${width} x ${height}`);
}

const each = async (drawings, prefix, box, scale) => Object.fromEntries(await Promise.all(Object.entries(drawings).map(async ([id, draw]) => [`${prefix}${id}`, await render(draw(), box, scale)])));

export async function buildAll() {
  await mkdir(out, { recursive: true });
  const neighbours = JSON.parse(await readFile(`${root}data/balance/neighbours.json`, 'utf8')).neighbours;
  const world = {
    ...(await each(buildings, 'b_', [-125, -160, 250, 280], 2)),
    ...(await each(decor, 'b_', [-110, -110, 220, 220], 2)),
    ...(await each({ soil: field.soil, soilWet: field.soilWet, sprout: field.sprout }, 'f_', [-110, -60, 220, 180], 2)),
    ...(await each(crops, 'c_', [-110, -60, 220, 180], 2)),
    ...(await each(nature, 'n_', [-80, -120, 160, 180], 2)),
    ...(await each({ sails: millSails, hen: () => hen(0, 0), henBrown: () => hen(0, 0, '#c9743f'), goat: () => goat(0, 0), sheep: () => sheep(0, 0) }, 'a_', [-70, -70, 140, 140], 2)),
  };
  world.a_wagon = await render(wagon(), [-130, -120, 260, 240], 2);
  await pack(world, 3072, 'world');

  const flat = { wobble: 1.2, grain: 0.04 };
  const ui = {};
  await Promise.all([
    ...Object.entries(icons).map(async ([id, draw]) => { ui[id] = await fitted(draw(), [-8, -12, 80, 88], 104, flat); }),
    ...Object.entries(rocks).map(async ([id, draw]) => { ui[`rock_${id}`] = await fitted(draw(), [-2, -2, 68, 68], 128, flat); }),
    ...neighbours.map(async (neighbour, index) => { ui[`face_${neighbour.id}`] = await fitted(portrait(neighbour, index), [-2, -2, 100, 100], 144, flat); }),
  ]);
  await pack(ui, 1536, 'ui');

  const stages = {};
  for (const stage of [1, 2, 3]) {
    const picture = await render(quarry(stage), [-400, -300, 800, 700], 1.75);
    await sharp(picture.pixels).webp({ quality: 88, alphaQuality: 95, effort: 5 }).toFile(`${out}quarry${stage}.webp`);
    stages[`quarry${stage}`] = [picture.width, picture.height, ...picture.offset];
  }
  await writeFile(`${out}quarry.json`, `${JSON.stringify({ scale: 1.75, stages })}\n`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) await buildAll();
