/**
 * Fetches the photographed surfaces from Poly Haven (CC0) into tools/.cache,
 * which git ignores: `npm run surfaces` in tools/. Files that are there stay.
 */
import { access, mkdir, readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const here = new URL('./', import.meta.url);
const cache = fileURLToPath(new URL('../.cache/surfaces/', here));
const headers = { 'User-Agent': 'SpriteTool/1.0 (pre-rendered sprites for an open source game)' };
const maps = { d: 'Diffuse', n: 'nor_gl', r: 'Rough' };

const exists = (file) => access(file).then(() => true, () => false);
const get = async (url) => {
  const answer = await fetch(url, { headers });
  if (!answer.ok) throw new Error(`${answer.status} ${url}`);
  return answer;
};

async function fetchSurface(slug) {
  const wanted = [];
  for (const key of Object.keys(maps)) if (!(await exists(`${cache}${slug}_${key}.jpg`))) wanted.push(key);
  if (!wanted.length) return `${slug}: there`;
  const files = await (await get(`https://api.polyhaven.com/files/${slug}`)).json();
  for (const key of wanted) {
    const url = files[maps[key]]['1k'].jpg.url;
    await writeFile(`${cache}${slug}_${key}.jpg`, Buffer.from(await (await get(url)).arrayBuffer()));
  }
  return `${slug}: fetched`;
}

await mkdir(cache, { recursive: true });
const { surfaces } = JSON.parse(await readFile(new URL('surfaces.json', here), 'utf8'));
for (const slug of Object.keys(surfaces)) console.log(await fetchSurface(slug));
