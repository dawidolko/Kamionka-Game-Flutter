/**
 * Draws a few things and puts them side by side for a look:
 * `node art/look.mjs out.png b_mill n_oak`. A scale may follow a name: b_mill@4.
 */
import sharp from 'sharp';
import { openStudio } from './lib/browser.mjs';

const [out, ...wanted] = process.argv.slice(2);
const studio = await openStudio();
const cells = [];
for (const entry of wanted) {
  const [name, scale = 2] = entry.split('@');
  const started = Date.now();
  const { color, shadow } = await studio.shoot(name.startsWith('c_') ? `${name}+f_soil` : name, { scale: Number(scale), winter: process.env.WINTER === '1' });
  console.log(name, Date.now() - started, 'ms');
  const both = await sharp(shadow ?? color).composite([{ input: color }]).png().toBuffer();
  const { data, info } = await sharp(both).trim({ background: '#0000', threshold: 12 }).png().toBuffer({ resolveWithObject: true });
  cells.push({ width: info.width + 12, height: info.height + 12, layers: [data] });
}
await studio.close();
const wide = 1900;
const layers = [];
let [x, y, row, right] = [0, 0, 0, 0];
for (const cell of cells) {
  if (x && x + cell.width > wide) [x, y, row] = [0, y + row, 0];
  layers.push(...cell.layers.map((input) => ({ input, left: x, top: y })));
  x += cell.width;
  right = Math.max(right, x);
  row = Math.max(row, cell.height);
}
await sharp({ create: { width: right, height: y + row, channels: 4, background: process.env.WINTER === '1' ? '#e3e9ee' : '#8fae52' } }).composite(layers).png().toFile(out);
