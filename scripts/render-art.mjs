#!/usr/bin/env node
// Prints the pictures that need the diver: README headers, social cards, and the still prints of the divers and the crew.
//   node scripts/render-art.mjs [project id] [--cards-only]
//   node scripts/render-art.mjs --products-only    prints headers and cards except Scuba Labs
//   node scripts/render-art.mjs --hero-only    writes only site/diver.png
// It needs Playwright with Chromium: npm install --no-save playwright && npx playwright install chromium
// PLAYWRIGHT=<folder of a project that has it> uses another copy.
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..'), only = process.argv[2];
const need = createRequire(join(process.env.PLAYWRIGHT ?? root, 'package.json')), { chromium } = (() => { try { return need('playwright'); } catch { return need('@playwright/test'); } })();
const type = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.svg': 'image/svg+xml', '.css': 'text/css', '.json': 'application/json', '.woff2': 'font/woff2' };
const server = createServer((q, r) => { const f = join(root, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(root) || !existsSync(f)) { r.statusCode = 404; return r.end(); } r.setHeader('content-type', type[extname(f)] ?? 'application/octet-stream'); r.end(readFileSync(f)); });
await new Promise((done) => server.listen(0, '127.0.0.1', done));
const at = `http://127.0.0.1:${server.address().port}`, browser = await chromium.launch({ channel: process.env.PLAYWRIGHT_CHANNEL, args: ['--use-angle=metal', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 1280, height: 640 } }), double = await browser.newPage({ viewport: { width: 1280, height: 320 }, deviceScaleFactor: 2 });
page.on('pageerror', (e) => { throw e; }); double.on('pageerror', (e) => { throw e; });
const projects = JSON.parse(readFileSync(join(root, 'design-system/manifest.json'), 'utf8')).projects;
for (const { id } of projects) {
  if (only === '--products-only' ? id === 'scuba-labs' : only && id !== only) continue;
  mkdirSync(join(root, `design-system/templates/${id}`), { recursive: true });
  for (const [tab, kind, file, height] of [[double, 'header', 'github-header', 320], [page, 'card', 'social-card', 640]]) {
    await tab.goto(`${at}/scripts/art.html?id=${id}&kind=${kind}`); await tab.waitForFunction(() => document.title === 'ready');
    writeFileSync(join(root, `design-system/templates/${id}/${file}.png`), await tab.screenshot({ clip: { x: 0, y: 0, width: 1280, height } }));
  }
  console.log(id);
}
// The still divers: one pixel for each cell. The site shows them where WebGL or scripts are missing.
if (!only || only === 'scuba-labs') {
  await page.goto(`${at}/scripts/note-art.html`);
  await page.waitForFunction(() => document.title === 'ready');
  writeFileSync(join(root, 'design-system/templates/scuba-labs/answer-or-review.png'), await page.screenshot());
  console.log('answer-or-review.png');
}
const stills = (!only || only === 'scuba-labs') && !process.argv.includes('--cards-only');
if (stills || only === '--hero-only') {
  if (!stills) await page.goto(`${at}/design-system/diver.js`);
  const data = await page.evaluate(async () => {
    const { diver } = await import('/design-system/diver.js'), c = document.createElement('canvas');
    const figure = await new Promise((resolve, reject) => {
      const d = diver(c, (works = true) => works ? resolve(d) : reject(new Error('Diver shaders failed to compile')));
      if (!d) reject(new Error('Rendering the diver requires WebGL 2'));
    });
    figure.draw({ width: 300, height: 274, yaw: 0, pitch: 0, melt: .32, bleed: .5, run: 37, hush: [0, 138] });
    return c.toDataURL('image/png').split(',')[1];
  });
  writeFileSync(join(root, 'site/diver.png'), Buffer.from(data, 'base64')); console.log('site/diver.png');
}
if (stills) {
  await page.goto(`${at}/scripts/art.html?id=scuba-labs`); await page.waitForFunction(() => document.title === 'ready');
  // The crew as a still print, for a page without scripts or WebGL: the six that end each site, on Flame and on the canvas, and everybody for the page of Scuba Labs.
  const { crew, projects } = JSON.parse(readFileSync(join(root, 'design-system/manifest.json'), 'utf8')), marks = (ids) => ids.map((id) => projects.find((p) => p.id === id)).map((p) => p?.print ?? p?.geometry);
  const all = JSON.parse(readFileSync(join(root, 'site/projects.json'), 'utf8')).groups.flatMap((g) => g.projects), rows = [5, 7], places = Math.max(...rows.map((n) => Math.ceil(all.length / n) * n));  // in the rows of the page, a place without a project shows the family
  for (const [file, ids, paper, height] of [['design-system/crew', crew, 1, 130], ['design-system/crew-dark', crew, 0, 130], ['site/crew', [...all, ...Array(places - all.length)], 1, 113]]) {
    const print = await page.evaluate(async ([list, paper, height]) => { const { diver } = await import('/design-system/diver.js'), c = document.createElement('canvas'), d = await new Promise((ready) => { const d = diver(c, () => ready(d)); }); d.sign(list); d.draw({ width: 80 * list.length, height, crew: list.length, paper, zoom: 1.36, at: [.5, .54], blocks: 0, run: 37 }); return c.toDataURL('image/png').split(',')[1]; }, [marks(ids), paper, height]);
    writeFileSync(join(root, `${file}.png`), Buffer.from(print, 'base64')); console.log(`${file}.png`);
  }
}
await browser.close(); server.close();
