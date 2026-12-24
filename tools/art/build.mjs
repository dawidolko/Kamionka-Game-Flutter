/**
 * Renders the art and packs it: `npm run art` in tools/. With names after it,
 * such as `npm run art -- b_mill n_oak face_`, only those are rendered again; the
 * rest comes from tools/.cache/pictures. A name with _ at its end stands for all
 * that begin with it.
 *
 * Writes to app/assets/art. A frame is [x, y, width, height, offsetX, offsetY]:
 * pixels in the sheet, then the place of its top left corner from the anchor in
 * map units.
 */
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { openStudio } from './lib/browser.mjs';
import { pack, trimmed } from './lib/sheet.mjs';

const cache = fileURLToPath(new URL('../.cache/pictures/', import.meta.url));
const folder = fileURLToPath(new URL('../../app/assets/art/', import.meta.url));
const SCALE = 2;
/** What the snow covers. Crops and animals keep their looks. */
const SNOWY = /^[bfn]_/;

const load = (file) => readFile(file).catch(() => null);
/** Pictures of the last run by name. */
const stored = async (kind, names) => {
  const list = {};
  for (const name of names) {
    const [pixels, about] = await Promise.all([load(`${cache}${kind}/${name}.png`), load(`${cache}${kind}/${name}.json`)]);
    if (pixels) list[name] = { pixels, ...JSON.parse(about) };
  }
  return list;
};
const store = async (kind, name, picture) => {
  if (!picture) return;
  const { pixels, ...about } = picture;
  await writeFile(`${cache}${kind}/${name}.png`, pixels);
  await writeFile(`${cache}${kind}/${name}.json`, JSON.stringify(about));
};

/** Takes the faint rest off shadows, so that their pictures end in nothing. */
const cleared = async (pictures) => Object.fromEntries(await Promise.all(Object.entries(pictures).map(async ([name, picture]) => [
  name, { ...picture, pixels: await sharp(picture.pixels).ensureAlpha().linear([1, 1, 1, 255 / 246], [0, 0, 0, -9]).png().toBuffer() },
])));

/** Renders things of the map: the picture, its shadow at half the scale, its lights at a quarter. */
async function renderWorld(studio, names) {
  for (const name of names) {
    if (SNOWY.test(name)) {
      const { color, box } = await studio.shoot(name, { scale: SCALE, winter: true, wants: ['color'] });
      await store('winter', name, await trimmed(color, box, SCALE));
    }
    const { color, shadow, glow, box } = await studio.shoot(name, { scale: SCALE });
    await store('color', name, await trimmed(color, box, SCALE));
    const [width, height] = [box[2], box[3]];
    if (shadow) await store('shadow', name, await trimmed(await sharp(shadow).resize(width, height).png().toBuffer(), box, 1, { faint: 7 }));
    if (glow) await store('glow', name, await trimmed(await sharp(glow).flatten({ background: '#000' }).resize(width, height).blur(0.8).png().toBuffer(), box, 1, { by: 'light' }));
    console.log(name);
  }
}

/** A shadow that dies away before it meets the edge of its picture. */
async function faded(shadow, width, height) {
  const by = Math.min(width, height);
  const mask = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"><defs><filter id="f"><feGaussianBlur stdDeviation="${by * 0.035}"/></filter></defs><rect x="${by * 0.08}" y="${by * 0.08}" width="${width - by * 0.16}" height="${height - by * 0.16}" rx="${by * 0.12}" filter="url(#f)"/></svg>`);
  return sharp(shadow).composite([{ input: mask, blend: 'dest-in' }]).png().toBuffer();
}

/** Renders things that lie in the hand; faces get a round ground in the colour of their trade. */
async function renderSmall(studio, names) {
  for (const name of names) {
    const { color, shadow, box, ground } = await studio.shoot(name);
    const side = box[2];
    let pixels = shadow ? await sharp(await faded(shadow, side, side)).composite([{ input: color }]).png().toBuffer() : color;
    if (ground) {
      const disc = (fill) => Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${side}" height="${side}"><defs><radialGradient id="g" cx="0.35" cy="0.25" r="0.9"><stop offset="0" stop-color="#fff" stop-opacity="0.55"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient></defs><circle cx="50%" cy="50%" r="49.4%" fill="${fill}"/><circle cx="50%" cy="50%" r="49.4%" fill="url(#g)"/></svg>`);
      const scene = await sharp(disc(ground)).composite([{ input: color }]).png().toBuffer();
      pixels = await sharp(scene).composite([{ input: disc('#fff'), blend: 'dest-in' }]).png().toBuffer();
    }
    await store('ui', name, { pixels, width: side, height: side, offset: [0, 0] });
  }
}

/** The quarry is one large picture for each stage, with its own shadow in it. */
async function renderQuarry(studio, names) {
  const scale = 1.75;
  for (const [name, winter] of names.flatMap((id) => [[id, false], [id, true]])) {
    const { color, shadow, box } = await studio.shoot(name, { scale, winter });
    await store('quarry', winter ? `winter-${name.slice(2)}` : name.slice(2), await trimmed(await sharp(await faded(shadow, Math.round(box[2] * scale), Math.round(box[3] * scale))).composite([{ input: color }]).png().toBuffer(), box, scale, { faint: 7 }));
    console.log(name);
  }
  const stages = {};
  for (const [name, { pixels, width, height, offset }] of Object.entries(await stored('quarry', ['quarry1', 'quarry2', 'quarry3', 'winter-quarry1', 'winter-quarry2', 'winter-quarry3']))) {
    const { size } = await sharp(pixels).webp({ quality: 80, alphaQuality: 80, effort: 6, smartSubsample: true }).toFile(`${folder}${name}.webp`);
    stages[name] = [width, height, ...offset.map((v) => Math.round(v * 100) / 100)];
    console.log(`${name}: ${width} x ${height}, ${Math.round(size / 1024)} KB`);
  }
  await writeFile(`${folder}quarry.json`, `${JSON.stringify({ scale, stages })}\n`);
}

/** Ground that tiles, and the boards, the slate and the wall of the interface. */
async function renderFlat(studio, names) {
  for (const name of names) {
    const { color } = await studio.shoot(name, { scale: SCALE, winter: name === 'g_snow' });
    await writeFile(`${cache}ground/${name}.png`, color);
    const { size } = await sharp(color).removeAlpha().webp({ quality: name === 't_pit' ? 70 : 84, effort: 6, smartSubsample: true }).toFile(`${folder}${name.slice(2)}.webp`);
    console.log(`${name.slice(2)}: ${Math.round(size / 1024)} KB`);
  }
}

const wanted = process.argv.slice(2);
for (const kind of ['color', 'shadow', 'glow', 'winter', 'ground', 'ui', 'quarry']) await mkdir(`${cache}${kind}`, { recursive: true });
await mkdir(folder, { recursive: true });
const studio = await openStudio();
const all = await studio.names();
const chosen = (test) => all.filter((name) => test.test(name) && (!wanted.length || wanted.some((id) => name === id || (id.endsWith('_') && name.startsWith(id)))));
const WORLD = /^[abcfn]_/;
const SMALL = /^(item|ui|rock|face)_/;
await renderWorld(studio, chosen(WORLD));
await renderSmall(studio, chosen(SMALL));
await renderQuarry(studio, chosen(/^q_/));
await renderFlat(studio, chosen(/^[gt]_/));
await studio.close();

const world = all.filter((name) => WORLD.test(name));
await pack(await stored('color', world), { width: 3072, name: 'world', folder, scale: SCALE });
await pack(await stored('winter', world), { width: 3072, name: 'winter', folder, scale: SCALE, quality: 80 });
await pack(await cleared(await stored('shadow', world)), { width: 2048, name: 'shadow', folder, scale: 1, quality: 60, alphaQuality: 100 });
await pack(await stored('glow', world), { width: 1024, name: 'glow', folder, scale: 1, quality: 80 });
await pack(await stored('ui', all.filter((name) => SMALL.test(name))), { width: 1536, name: 'ui', folder, scale: SCALE, quality: 86 });
