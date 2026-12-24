/**
 * The icons of the web app and the favicon: `npm run icon`. One small still life,
 * a house by its quarry stone, on the blue of the sky; the maskable ones leave room
 * for the shapes that phones cut.
 */
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { openStudio } from './lib/browser.mjs';

const folder = fileURLToPath(new URL('../../app/web/', import.meta.url));
const studio = await openStudio();
const { color } = await studio.shoot('v_emblem');
await studio.close();

const back = (radius) => Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024"><defs><radialGradient id="g" cx="0.4" cy="0.3" r="0.95"><stop offset="0" stop-color="#c9e6f0"/><stop offset="1" stop-color="#5d9cc4"/></radialGradient></defs><rect width="1024" height="1024" rx="${radius}" fill="url(#g)"/><clipPath id="c"><rect width="1024" height="1024" rx="${radius}"/></clipPath><ellipse cx="512" cy="1010" rx="860" ry="420" fill="#8fb552" clip-path="url(#c)"/></svg>`);
async function icon(file, size, { radius = 210, share = 0.98 } = {}) {
  const wide = Math.round(1024 * share);
  const cut = Math.max(0, Math.round((wide - 1024) / 2));
  const seen = Math.min(wide, 1024);
  const picture = await sharp(await sharp(color).resize(wide, wide).png().toBuffer()).extract({ left: cut, top: cut, width: seen, height: seen }).png().toBuffer();
  const whole = await sharp(back(radius)).composite([{ input: picture, gravity: 'center' }]).png().toBuffer();
  await sharp(whole).resize(size, size).png({ compressionLevel: 9, palette: size > 200, quality: 92 }).toFile(folder + file);
}
await icon('icons/icon-192.png', 192);
await icon('icons/icon-512.png', 512);
await icon('icons/maskable-192.png', 192, { radius: 0, share: 0.74 });
await icon('icons/maskable-512.png', 512, { radius: 0, share: 0.74 });
await icon('icons/apple-touch.png', 180, { radius: 0, share: 0.9 });
await icon('favicon.png', 48, { share: 1.06 });
