/**
 * A headless Chromium with the graphics card, and a small server for the scene
 * modules. `openStudio()` gives a page that turns a scene into pictures.
 */
import { createReadStream } from 'node:fs';
import { readdir, readFile, stat } from 'node:fs/promises';
import http from 'node:http';
import { homedir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

const root = fileURLToPath(new URL('../../', import.meta.url));
const TYPES = { '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.jpg': 'image/jpeg', '.png': 'image/png', '.html': 'text/html', '.ttf': 'font/ttf' };
const PAGE = `<!doctype html><script type="importmap">{"imports":{"three":"/node_modules/three/build/three.module.js","three/addons/":"/node_modules/three/examples/jsm/"}}</script><body></body>`;

/** The browser: KAMIONKA_BROWSER, or the newest headless shell that Playwright has fetched. */
async function findBrowser() {
  if (process.env.KAMIONKA_BROWSER) return process.env.KAMIONKA_BROWSER;
  const store = path.join(homedir(), process.platform === 'darwin' ? 'Library/Caches/ms-playwright' : '.cache/ms-playwright');
  const shells = (await readdir(store).catch(() => [])).filter((name) => name.startsWith('chromium_headless_shell-')).sort().reverse();
  for (const shell of shells) for (const folder of await readdir(path.join(store, shell))) {
    const file = path.join(store, shell, folder, 'chrome-headless-shell');
    if (await stat(file).then(() => true, () => false)) return file;
  }
  throw new Error('No browser. Run `npx playwright-core install chromium-headless-shell` or set KAMIONKA_BROWSER.');
}

const serve = () => new Promise((ready) => {
  const server = http.createServer((request, answer) => {
    const name = decodeURIComponent(new URL(request.url, 'http://x').pathname);
    if (name === '/') return answer.writeHead(200, { 'content-type': 'text/html' }).end(PAGE);
    const file = path.join(root, name);
    const stream = createReadStream(file.startsWith(root) ? file : root);
    stream.on('error', () => answer.writeHead(404).end());
    stream.on('open', () => { answer.writeHead(200, { 'content-type': TYPES[path.extname(file)] ?? 'application/octet-stream' }); stream.pipe(answer); });
  }).listen(0, '127.0.0.1', () => ready(server));
});

export async function openStudio() {
  const server = await serve();
  const browser = await chromium.launch({ executablePath: await findBrowser(), args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage();
  page.on('console', (message) => message.type() === 'error' && console.error('page:', message.text().slice(0, 600)));
  page.on('pageerror', (error) => console.error('page:', error.stack));
  await page.goto(`http://127.0.0.1:${server.address().port}/`);
  const { surfaces } = JSON.parse(await readFile(new URL('../surfaces.json', import.meta.url), 'utf8'));
  await page.evaluate((slugs) => import('/art/src/catalogue.mjs').then((m) => { window.studio = m; return m.open(slugs); }), Object.keys(surfaces));
  return {
    /** Takes the pictures of one drawing of the catalogue, as PNG buffers. */
    async shoot(name, options = {}) {
      const pictures = await page.evaluate(([id, more]) => window.studio.draw(id, more), [name, options]);
      return Object.fromEntries(Object.entries(pictures).map(([key, value]) => [key, String(value).startsWith('data:') ? Buffer.from(value.split(',')[1], 'base64') : value]));
    },
    names: () => page.evaluate(() => window.studio.names()),
    close: async () => { await browser.close(); server.close(); },
  };
}
