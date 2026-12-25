/**
 * Renders the whole scenes: `npm run views`. The title of the game in a wide and
 * a tall cut (app/assets/art) and the banner of the README. The sky is painted here, behind the rendered valley.
 *
 * The picture of shared links (app/web/og.jpg) is not drawn here: standard/share in
 * github.com/dawidolko/dawidolko photographs the site and adds the band.
 */
import { mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { openStudio } from './lib/browser.mjs';

const root = fileURLToPath(new URL('../../', import.meta.url));

/** A summer sky with a few soft clouds. */
function sky(width, height) {
  const cloud = (x, y, size) => [[0, 0, 1], [-0.9, 0.18, 0.66], [0.95, 0.16, 0.72], [-0.38, -0.3, 0.72], [0.42, -0.26, 0.62], [1.7, 0.3, 0.42], [-1.6, 0.32, 0.4]].map(([dx, dy, r]) => `<ellipse cx="${x + dx * size}" cy="${y + dy * size * 0.62}" rx="${r * size}" ry="${r * size * 0.44}"/>`).join('');
  const u = Math.min(width, height) / 100;
  return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"><defs><linearGradient id="s" x2="0" y2="1"><stop offset="0" stop-color="#6fb1d8"/><stop offset="0.14" stop-color="#b5d8e6"/><stop offset="0.26" stop-color="#e6f0e6"/></linearGradient><filter id="f" x="-20%" y="-40%" width="140%" height="180%"><feGaussianBlur stdDeviation="${u * 0.9}"/></filter></defs><rect width="100%" height="100%" fill="url(#s)"/><g fill="#fffdf6" opacity="0.85" filter="url(#f)">${cloud(width * 0.18, u * 7, u * 6)}${cloud(width * 0.56, u * 4, u * 4)}${cloud(width * 0.86, u * 9, u * 7)}</g></svg>`);
}

const wanted = process.argv.slice(2);
const targets = {
  wide: [['app/assets/art/title-wide.webp', (picture) => picture.webp({ quality: 74, effort: 6 })]],
  tall: [['app/assets/art/title-tall.webp', (picture) => picture.webp({ quality: 74, effort: 6 })]],
};
await mkdir(`${root}docs/readme`, { recursive: true });
const studio = await openStudio();
for (const [look, files] of Object.entries(targets)) {
  if (wanted.length && !wanted.includes(look)) continue;
  const { color } = await studio.shoot(`v_${look}`, { scale: 1 });
  const { width, height } = await sharp(color).metadata();
  const whole = await sharp(sky(width, height)).composite([{ input: color }]).removeAlpha().png().toBuffer();
  for (const [file, save] of files) {
    const { size } = await save(sharp(whole)).toFile(root + file);
    console.log(`${file}: ${width} x ${height}, ${Math.round(size / 1024)} KB`);
  }
}
await studio.close();
