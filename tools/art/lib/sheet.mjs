/** Cuts empty margins away and packs pictures into one sheet with a list of frames. */
import { writeFile } from 'node:fs/promises';
import sharp from 'sharp';

/** Cuts a picture to what can be seen. `offset` is its top left corner from the anchor in map units. */
export async function trimmed(png, box, scale, { faint = 5, by = 'alpha' } = {}) {
  const { data, info } = await sharp(png).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  let [left, top, right, bottom] = [info.width, info.height, -1, -1];
  for (let y = 0; y < info.height; y++) for (let x = 0; x < info.width; x++) {
    const i = (y * info.width + x) * 4;
    if ((by === 'alpha' ? data[i + 3] : Math.max(data[i], data[i + 1])) <= faint) continue;
    left = Math.min(left, x);
    right = Math.max(right, x);
    top = Math.min(top, y);
    bottom = Math.max(bottom, y);
  }
  if (right < 0) return null;
  if (left === 0 || top === 0 || right === info.width - 1 || bottom === info.height - 1) console.warn(`  touches the edge of its box: ${JSON.stringify({ left, top, right: info.width - 1 - right, bottom: info.height - 1 - bottom })}`);
  const [width, height] = [right - left + 1, bottom - top + 1];
  const pixels = await sharp(data, { raw: info }).extract({ left, top, width, height }).png().toBuffer();
  return { pixels, width, height, offset: [box[0] + left / scale, box[1] + top / scale] };
}

/** Rows of pictures, tallest first, with a gap against bleeding. */
export async function pack(pictures, { width, name, folder, scale, quality = 84, alphaQuality = 90 }) {
  const gap = 3;
  const order = Object.entries(pictures).sort((a, b) => b[1].height - a[1].height || a[0].localeCompare(b[0]));
  const frames = {};
  const layers = [];
  let [x, y, row] = [gap, gap, 0];
  for (const [id, picture] of order) {
    if (x + picture.width + gap > width) [x, y, row] = [gap, y + row + gap, 0];
    frames[id] = [x, y, picture.width, picture.height, ...picture.offset.map((v) => Math.round(v * 100) / 100)];
    layers.push({ input: picture.pixels, left: x, top: y });
    x += picture.width + gap;
    row = Math.max(row, picture.height);
  }
  const height = y + row + gap;
  if (height > 4096) throw new Error(`${name} is ${height} px high, more than some phones can hold`);
  const { size } = await sharp({ create: { width, height, channels: 4, background: '#0000' } }).composite(layers).webp({ quality, alphaQuality, effort: 6, smartSubsample: true }).toFile(`${folder}${name}.webp`);
  const sorted = Object.fromEntries(Object.entries(frames).sort(([a], [b]) => a.localeCompare(b)));
  await writeFile(`${folder}${name}.json`, `${JSON.stringify({ width, height, scale, frames: sorted }).replaceAll('],', '],\n')}\n`);
  console.log(`${name}: ${order.length} pictures, ${width} x ${height}, ${Math.round(size / 1024)} KB`);
}
