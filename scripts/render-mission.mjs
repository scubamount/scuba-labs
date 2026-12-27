#!/usr/bin/env node
// Prints the moving header of the organization pages on GitHub and Hugging Face: design-system/templates/scuba-labs/mission.gif, and mission.png for everybody who wants no motion.
//   node scripts/render-mission.mjs [folder]
// Needs ffmpeg and Playwright. Set PLAYWRIGHT to a project with Playwright, CHROME_CHANNEL=chrome for installed Chrome.
import { execFileSync } from 'node:child_process';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, extname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..'), out = resolve(process.argv[2] ?? join(root, 'design-system/templates/scuba-labs'));
const need = createRequire(join(process.env.PLAYWRIGHT ?? root, 'package.json')), { chromium } = (() => { try { return need('playwright'); } catch { return need('@playwright/test'); } })();
const type = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.woff2': 'font/woff2' };
const server = createServer((q, r) => { const f = join(root, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(root) || !existsSync(f)) { r.statusCode = 404; return r.end(); } r.setHeader('content-type', type[extname(f)] ?? 'application/octet-stream'); r.end(readFileSync(f)); });
await new Promise((done) => server.listen(0, '127.0.0.1', done));
const temp = mkdtempSync(join(tmpdir(), 'mission-'));
let browser;
try {
  browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL, args: ['--use-angle=metal', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ viewport: { width: 1280, height: 480 }, deviceScaleFactor: 1.5 });
  let wrong;
  page.on('pageerror', e => { wrong = e; });
  await page.goto(`http://127.0.0.1:${server.address().port}/scripts/mission.html`);
  if (wrong) throw wrong;
  await page.waitForFunction(() => document.title === 'ready', null, { timeout: 10000 });
  const { scenes, MOVE, LONG } = await page.evaluate(() => ({ scenes, MOVE, LONG }));
  // ffconcat's PNG clock ticks every 40 ms. Hold each finished print in a single frame.
  const step = .08, frames = Math.round(MOVE / step), list = [];
  for (const s of scenes) {
    for (let k = 0; k < frames; k++) {
      const time = k ? s.from + s.read + k * step : s.from;
      const delay = k ? step : s.read + step;
      await page.evaluate(t => draw(t), time);
      const name = `${list.length}.png`;
      await page.screenshot({ path: join(temp, name) });
      if (wrong) throw wrong;
      list.push(`file '${name}'\nduration ${delay.toFixed(2)}`);
    }
  }
  // No loop extension. Reuse the exact opening plate as the frame left on screen.
  list.push("file '0.png'");
  writeFileSync(join(temp, 'list.txt'), list.join('\n'));
  mkdirSync(out, { recursive: true });
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'concat', '-i', join(temp, 'list.txt'), '-fps_mode', 'passthrough',
    '-filter_complex', 'split[a][b];[a]palettegen=max_colors=32[p];[b][p]paletteuse=dither=none:diff_mode=rectangle',
    '-loop', '-1', '-final_delay', '8', join(out, 'mission.gif')], { stdio: 'inherit' });
  copyFileSync(join(temp, '0.png'), join(out, 'mission.png'));
  console.log(`${list.length} frames, one play, name restored at ${LONG.toFixed(2)} s, mission.gif ${statSync(join(out, 'mission.gif')).size} bytes, mission.png ${statSync(join(out, 'mission.png')).size} bytes`);
} finally {
  await browser?.close();
  server.close();
  rmSync(temp, { recursive: true });
}
