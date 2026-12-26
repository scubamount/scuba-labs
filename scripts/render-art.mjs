#!/usr/bin/env node
// Prints the pictures that need the diver: README headers, social cards, and the still prints of the divers and the crew.
//   node scripts/render-art.mjs [project id]
// It needs Playwright with Chromium: npm install --no-save playwright && npx playwright install chromium
// PLAYWRIGHT=<folder of a project that has it> uses another copy.
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..'), only = process.argv[2];
const need = createRequire(join(process.env.PLAYWRIGHT ?? root, 'package.json')), { chromium } = (() => { try { return need('playwright'); } catch { return need('@playwright/test'); } })();
const type = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.woff2': 'font/woff2' };
const server = createServer((q, r) => { const f = join(root, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(root) || !existsSync(f)) { r.statusCode = 404; return r.end(); } r.setHeader('content-type', type[extname(f)] ?? 'application/octet-stream'); r.end(readFileSync(f)); });
await new Promise((done) => server.listen(0, '127.0.0.1', done));
const at = `http://127.0.0.1:${server.address().port}`, browser = await chromium.launch({ args: ['--use-angle=metal', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 1280, height: 640 } }), double = await browser.newPage({ viewport: { width: 1280, height: 320 }, deviceScaleFactor: 2 });
page.on('pageerror', (e) => { throw e; }); double.on('pageerror', (e) => { throw e; });
for (const { id } of JSON.parse(readFileSync(join(root, 'design-system/manifest.json'), 'utf8')).projects.filter((p) => !only || p.id === only)) {
  mkdirSync(join(root, `design-system/templates/${id}`), { recursive: true });
  for (const [tab, kind, file, height] of [[double, 'header', 'github-header', 320], [page, 'card', 'social-card', 640]]) {
    await tab.goto(`${at}/scripts/art.html?id=${id}&kind=${kind}`); await tab.waitForFunction(() => document.title === 'ready');
    writeFileSync(join(root, `design-system/templates/${id}/${file}.png`), await tab.screenshot({ clip: { x: 0, y: 0, width: 1280, height } }));
  }
  console.log(id);
}
// The still divers: one pixel for each cell. The site shows them where WebGL or scripts are missing.
if (!only || only === 'scuba-labs') {
  await page.goto(`${at}/scripts/art.html?id=scuba-labs`); await page.waitForFunction(() => document.title === 'ready');
  const data = await page.evaluate(async () => { const { diver } = await import('/design-system/diver.js'), c = document.createElement('canvas'); (await new Promise((ready) => { const d = diver(c, () => ready(d)); })).draw({ width: 300, height: 274, melt: .32, bleed: .5, run: 37, hush: [0, 138] }); return c.toDataURL('image/png').split(',')[1]; });
  writeFileSync(join(root, 'site/diver.png'), Buffer.from(data, 'base64')); console.log('site/diver.png');
  // The one of the mission looks at the words beside it. Its hood starts at row 4 and its mask, 200 cells wide, ends at row 158: site.css lays these rows into .face. Below that it is carbon, because the last words lie there.
  const beside = await page.evaluate(async () => { const { diver } = await import('/design-system/diver.js'), c = document.createElement('canvas'), H = 230, tail = 90, zoom = 200 * 2.317 / H; (await new Promise((ready) => { const d = diver(c, () => ready(d)); })).draw({ width: 330, height: H + tail, tail, zoom, at: [.5, 1 - (158 - 200 * .303) / H - .1028 * zoom], yaw: .45, pitch: 0, blocks: 0, melt: .4, bleed: .6, reach: .55, run: 260, hush: [0, H + tail - 152] }); return c.toDataURL('image/png').split(',')[1]; });
  writeFileSync(join(root, 'site/mission.png'), Buffer.from(beside, 'base64')); console.log('site/mission.png');
  // The crew as a still print, for a page without scripts or WebGL: the six that end each site, on Flame and on the canvas, and everybody for the page of Scuba Labs.
  const { crew, projects } = JSON.parse(readFileSync(join(root, 'design-system/manifest.json'), 'utf8')), marks = (ids) => ids.map((id) => projects.find((p) => p.id === id)).map((p) => p?.print ?? p?.geometry);
  const all = JSON.parse(readFileSync(join(root, 'site/projects.json'), 'utf8')).groups.flatMap((g) => g.projects), rows = [5, 7], places = Math.max(...rows.map((n) => Math.ceil(all.length / n) * n));  // in the rows of the page, a place without a project shows the family
  for (const [file, ids, paper, height] of [['design-system/crew', crew, 1, 130], ['design-system/crew-dark', crew, 0, 130], ['site/crew', [...all, ...Array(places - all.length)], 1, 113]]) {
    const print = await page.evaluate(async ([list, paper, height]) => { const { diver } = await import('/design-system/diver.js'), c = document.createElement('canvas'), d = await new Promise((ready) => { const d = diver(c, () => ready(d)); }); d.sign(list); d.draw({ width: 80 * list.length, height, crew: list.length, paper, zoom: 1.36, at: [.5, .54], blocks: 0, run: 37 }); return c.toDataURL('image/png').split(',')[1]; }, [marks(ids), paper, height]);
    writeFileSync(join(root, `${file}.png`), Buffer.from(print, 'base64')); console.log(`${file}.png`);
  }
}
await browser.close(); server.close();
