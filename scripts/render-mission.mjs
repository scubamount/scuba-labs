#!/usr/bin/env node
// Prints the moving header of the organization pages on GitHub and Hugging Face: design-system/templates/scuba-labs/mission.gif, and mission.png for everybody who wants no motion.
//   node scripts/render-mission.mjs [folder]
// It needs ffmpeg, and Playwright with Chromium like render-art.mjs. PLAYWRIGHT=<folder of a project that has it> uses another copy.
import { execFileSync } from 'node:child_process';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, extname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..'), out = resolve(process.argv[2] ?? join(root, 'design-system/templates/scuba-labs'));
const need = createRequire(join(process.env.PLAYWRIGHT ?? root, 'package.json')), { chromium } = (() => { try { return need('playwright'); } catch { return need('@playwright/test'); } })();
const type = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.woff2': 'font/woff2' };
const server = createServer((q, r) => { const f = join(root, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(root) || !existsSync(f)) { r.statusCode = 404; return r.end(); } r.setHeader('content-type', type[extname(f)] ?? 'application/octet-stream'); r.end(readFileSync(f)); });
await new Promise((done) => server.listen(0, '127.0.0.1', done));
const browser = await chromium.launch({ args: ['--use-angle=metal', '--ignore-gpu-blocklist'] }), page = await browser.newPage({ viewport: { width: 1280, height: 480 }, deviceScaleFactor: 1.5 });
let wrong; page.on('pageerror', (e) => { wrong = e; });
await page.goto(`http://127.0.0.1:${server.address().port}/scripts/mission.html`); await page.waitForFunction(() => document.title === 'ready', null, { timeout: 30000 });
const { scenes, MOVE, LONG } = await page.evaluate(() => ({ scenes, MOVE, LONG })), STEP = .06, temp = mkdtempSync(join(tmpdir(), 'mission-'));
// A scene that stands still is one picture with a long time. Only the changes take many.
const times = scenes.flatMap((s) => { const n = Math.round(MOVE / STEP); return [[s.from, s.read], ...Array.from({ length: n }, (_, k) => [s.from + s.read + MOVE * (k + 1) / n, STEP])]; });
const list = [];
for (const [i, [at, long]] of times.entries()) {
  await page.evaluate((t) => draw(t), Math.min(at, LONG - 1e-4)); const file = join(temp, `${String(i).padStart(3, '0')}.png`); writeFileSync(file, await page.screenshot()); list.push(`file '${file}'\nduration ${long.toFixed(3)}`);
}
if (wrong) throw wrong;
mkdirSync(out, { recursive: true }); await page.evaluate(() => draw(0)); writeFileSync(join(out, 'mission.png'), await page.screenshot());
await browser.close(); server.close();
writeFileSync(join(temp, 'list.txt'), `${list.join('\n')}\nfile '${join(temp, `${String(times.length - 1).padStart(3, '0')}.png`)}'\n`);
// It plays four times and then rests on the name.
execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', join(temp, 'list.txt'), '-fps_mode', 'passthrough', '-filter_complex', `split[a][b];[a]palettegen=max_colors=32:stats_mode=full[p];[b][p]paletteuse=dither=none:diff_mode=rectangle`, '-loop', '3', join(out, 'mission.gif')], { stdio: 'inherit' });
rmSync(temp, { recursive: true });
console.log(`${times.length} pictures, ${LONG.toFixed(1)} s, mission.gif ${Math.round(statSync(join(out, 'mission.gif')).size / 1024)} KB, mission.png ${Math.round(statSync(join(out, 'mission.png')).size / 1024)} KB`);
