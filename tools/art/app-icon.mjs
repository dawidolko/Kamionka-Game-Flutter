/**
 * The mark of the game for browsers and home screens: `npm run icon` in tools/.
 *
 * A stoneware jug with ears of wheat on a cobalt tile with stamped dots.
 * Writes to app/web and app/web/icons.
 */
import { mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { sharp } from './src/sharp.mjs';
import { sheet } from './src/iso.mjs';
import { icons } from './src/icons.mjs';

const out = fileURLToPath(new URL('../../app/web/', import.meta.url));

const dots = Array.from({ length: 32 }, (_, i) => {
  const angle = (i * Math.PI) / 16;
  return `<circle cx="${50 + 43 * Math.cos(angle)}" cy="${50 + 43 * Math.sin(angle)}" r="${i % 2 ? 0.9 : 1.7}" fill="#f3f5f1" opacity="0.85"/>`;
}).join('');

const jug = [
  '<circle cx="50" cy="50" r="37" fill="#e4e8e0"/>',
  `<g transform="translate(25 9) scale(0.78)">${icons.item_wheat()}</g>`,
  `<g transform="translate(18 27) scale(0.98)">${icons.item_stoneware()}</g>`,
].join('');

/** [margin] pulls the mark in, for home screens that cut a circle out. */
const tile = (size, { margin = 0, corner = 22 } = {}) =>
  sheet(`<rect x="${corner ? 1 : -margin - 9}" y="${corner ? 1 : -margin - 9}" width="${corner ? 98 : 118 + margin * 2}" height="${corner ? 98 : 118 + margin * 2}" rx="${corner}" fill="#25407a"/>${dots}${jug}`, [-margin, -margin, 100 + margin * 2, 100 + margin * 2], size / (100 + margin * 2), { wobble: 0.6, grain: 0.03 });

const write = (svg, size, name) => sharp(Buffer.from(svg)).resize(size, size).png({ compressionLevel: 9, palette: true, quality: 92 }).toFile(`${out}${name}`);

await mkdir(`${out}icons`, { recursive: true });
await Promise.all([
  write(tile(512), 192, 'icons/icon-192.png'),
  write(tile(512), 512, 'icons/icon-512.png'),
  write(tile(512, { margin: 12, corner: 0 }), 192, 'icons/maskable-192.png'),
  write(tile(512, { margin: 12, corner: 0 }), 512, 'icons/maskable-512.png'),
  write(tile(512, { corner: 0 }), 180, 'icons/apple-touch.png'),
  write(tile(256), 48, 'favicon.png'),
]);
