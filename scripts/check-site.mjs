#!/usr/bin/env node
// Everything that must be true before the site goes out. No packages.
//   node scripts/check-site.mjs          build twice, then check the output and the design files
//   node scripts/check-site.mjs --live   also request every outside link
import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..'), wrong = [], say = (ok, text) => { if (!ok) wrong.push(text); };
const walk = (dir, at = '') => readdirSync(join(dir, at), { withFileTypes: true }).flatMap((e) => {
  // Git metadata is a directory in a clone and a pointer file in a linked checkout.
  if (dir === root && !at && e.name === '.git') return [];
  return e.isDirectory() ? walk(dir, join(at, e.name)) : [join(at, e.name).split(sep).join('/')];
}).sort();
const text = (path) => readFileSync(join(root, path), 'utf8');
const manifest = JSON.parse(text('design-system/manifest.json')), site = JSON.parse(text('site/projects.json')), tokens = JSON.parse(text('design-system/tokens.json')), css = text('design-system/tokens.css');

// Two builds give the same bytes.
const tmp = mkdtempSync(join(tmpdir(), 'scuba-labs-')), builds = ['a', 'b'].map((n) => join(tmp, n));
for (const out of builds) execFileSync(process.execPath, [join(root, 'scripts/build-site.mjs'), '--out', out]);
const [out] = builds, files = walk(out);
say(files.join() === walk(builds[1]).join() && files.every((f) => readFileSync(join(out, f)).equals(readFileSync(join(builds[1], f)))), 'two builds differ');

// The design manifest names public projects. The site catalog also names standalone demos.
const paper = site.pages['answer-or-review'], note = paper.path.slice(1), edition = `${note}v${paper.version}/`;
const timing = site.pages.blood, timingNote = timing.path.slice(1), timingEdition = `${timingNote}v${timing.version}/`;
const pages = ['index.html', ...Object.values(site.pages).map(({ path }) => `${path.slice(1)}index.html`)];
const known = new Set([...pages, '404.html', 'share.png', 'robots.txt', 'sitemap.xml', 'site.webmanifest', '_headers', 'release.json',
  'licenses/HostGrotesk-OFL.txt', 'licenses/MartianMono-OFL.txt', 'licenses/THIRD-PARTY.txt', 'licenses/LICENSE.txt', 'licenses/NOTICE.txt',
`${note}share.png`, `${edition}decide.json`, `${edition}recount.py`, `${timingEdition}timings.csv`, `${timingEdition}recount.blood`]);
const asset = /^assets\/(site|reader|hero|gaze|mission|diver|cyclist|solid|drip|crew|scene|decide|decide-data|inspect|decision-lab|vision|hillclimb|favicon|favicon-32|tile-512|host-grotesk|martian-mono)-[0-9a-f]{10}\.(css|js|svg|png|woff2)$/;
for (const f of files) say(known.has(f) || asset.test(f), `unexpected file: ${f}`);
for (const f of known) say(files.includes(f), `missing: ${f}`);
const built = (f) => readFileSync(join(out, f), 'utf8');
const release = JSON.parse(built('release.json'));
for (const [path, dir, names] of [[note, edition, ['decide.json', 'recount.py']], [timingNote, timingEdition, ['timings.csv', 'recount.blood']]]) {
  for (const f of names) {
    const file = `${dir}${f}`;
    say(built(file) === text(`site/${f}`), `${file}: download differs from the source`);
    say(built(`${path}index.html`).includes(release.files[file]), `${file}: missing or stale fingerprint`);
  }
}
say(built(`${edition}recount.py`).includes(release.files[`${edition}decide.json`]), 'recount expects different data');
for (const f of ['LICENSE', 'NOTICE']) say(built(`licenses/${f}.txt`) === text(f), `stale ${f} in the site`);
const ids = manifest.projects.map((p) => p.id), plain = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '');
const demos = Object.values(site.pages).filter((info) => info.demo);
const allowed = new Set([...ids, ...manifest.projects.map((p) => p.name), ...demos.map((info) => info.title), 'scubamount', 'scubaos', 'scubalabs'].map(plain));
const page = readFileSync(join(out, 'index.html'), 'utf8');
// The whole repository is public, so its own files are read too, with their names.
const own = walk(root).filter((f) => !/^(dist|node_modules|\.wrangler)\//.test(f) && !/^LICENSE$|-OFL\.txt$/.test(f)).map((f) => [f, join(root, f)]);
const contact = (s) => s.replaceAll(site.contact, '');  // the one address that may stand here
for (const [f, path] of [...files.filter((f) => !f.startsWith('licenses/')).map((f) => [`dist/${f}`, join(out, f)]), ...own]) {
  if (f === 'scripts/check-site.mjs') continue; // it holds the patterns themselves
  const body = `${f}\n${/\.(png|woff2)$/.test(f) ? '' : readFileSync(path, 'utf8')}`, flat = body.replace(/<span class="sc-open">(.)<\/span>/g, '$1').replace(/<[^>]*>|[_\s]+/g, ' ');
  for (const [word] of flat.matchAll(/\bscuba(?:[- ]decision[- ]lab|[- ]?[a-z]*)\b/gi)) { const w = plain(word); say(allowed.has(w) || w === 'scuba', `${f}: unknown project name "${word}"`); }
  say(!/\/Users\/|\/home\/[a-z]|\\Users\\/.test(body), `${f}: a path from someone's computer`);
  say(!/[\w.+-]+@[\w-]+\.[a-z]{2,}/i.test(contact(body)), `${f}: an email address`);
  say(!/\b(gh[pousr]_|github_pat_|sk-|AKIA|ASIA|xox[a-z]-|npm_)[\w-]{16,}|-----BEGIN [A-Z ]*KEY|(?:token|secret|api_?key)["']?\s*[=:]\s*["']?[\w-]{24,}/i.test(body), `${f}: looks like a secret`);
  say(!body.includes('\u2014'), `${f}: an em dash`);
}
for (const dir of ['icons', 'lockups', 'templates']) say(readdirSync(join(root, 'design-system', dir)).filter((d) => !d.startsWith('.')).sort().join() === [...ids].sort().join(), `design-system/${dir} and the manifest list different projects`);
for (const id of site.groups.flatMap((g) => g.projects)) say(ids.includes(id) && site.projects[id], `${id} is not in the manifest or has no entry`);

// Links: inside ones exist, outside ones are in projects.json or decide.json.
const projectUrls = Object.values(site.projects).flatMap((p) => p.links.map(([, url]) => url));
const outside = new Set([site.url, site.source, site.github, site.models, ...Object.values(site.studies), ...Object.values(site.policies), ...projectUrls.filter((u) => !u.startsWith('/')), ...site.also.links.map((l) => l[2]), ...JSON.parse(text('site/decide.json')).from.filter((u) => /^https:/.test(u))]);
for (const { base, variants } of JSON.parse(text('design-system/model-cards.json'))) {
  for (const { edition, bits } of Object.values(variants)) {
    const repo = `${base}-${edition}`;
    say(Number.isInteger(bits) && bits >= 1 && bits <= 9, `invalid bit width: ${repo}`);
    const url = `${site.models}/${repo}`;
    say(page.includes(`href="${url}"`), `missing release: ${repo}`);
    outside.add(url);
  }
}
for (const f of files.filter((f) => /\.(html|css)$/.test(f))) {
  const body = readFileSync(join(out, f), 'utf8');
  for (const [, a, b, c] of body.matchAll(/(?:href|src)="([^"]*)"|content="(https?:[^"]*)"|url\("?([^")]*)"?\)/g)) {
    const link = a ?? b ?? c, url = link.startsWith(site.url) ? `/${link.slice(site.url.length)}` : link;
    if (/^https?:/.test(url)) say(outside.has(url), `${f}: link that is not in projects.json, model-cards.json or decide.json: ${url}`);
    else if (url.startsWith('mailto:')) say(url.startsWith(`mailto:${site.contact}`), `${f}: mail to somebody else: ${url}`);
    else {
      const [path, fragment] = url.split('#');
      const target = !path ? f : path.slice(1) + (path.endsWith('/') ? 'index.html' : '');
      const found = (!path || path.startsWith('/')) && files.includes(target);
      say(found, `${f}: missing file ${url}`);
      if (found && fragment) say((target === f ? body : built(target)).includes(`id="${fragment}"`), `${f}: no target for ${url}`);
    }
  }
}

for (const { path, title } of demos) {
  say(page.includes(`href="${path}"`), `${title}: missing demo link`);
  const content = built(`${path.slice(1)}index.html`).split('<main')[1].split('</main>')[0];
  say(!/\bdownload\b|(?:href|src)="(?!#)|\bdata:|<iframe\b/i.test(content), `${title}: demo should stand alone without downloads or outside material`);
}
const sitemap = built('sitemap.xml');
for (const f of pages) {
  const html = built(f), address = site.url + f.slice(0, -'index.html'.length);
  say(html.includes(`rel="canonical" href="${address}"`) && sitemap.includes(`<loc>${address}</loc>`), `${f}: check canonical URL and sitemap`);
  say((html.match(/<h1[ >]/g) ?? []).length === 1, `${f}: needs one h1`);
  const levels = [...html.matchAll(/<h([1-6])[ >]/g)].map((m) => +m[1]);
  say(levels.every((l, i) => i === 0 || l <= levels[i - 1] + 1), `${f}: heading levels skip: ${levels}`);
  const anchors = [...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
  say(new Set(anchors).size === anchors.length, `${f}: duplicate ID`);
  say(!html.includes('{{'), `${f}: unresolved template`);
  for (const part of ['<html lang="en">', '<title>', 'name="description"', 'property="og:image"', 'name="twitter:card"', '<main', 'rel="icon"', `href="mailto:${site.contact}`, 'href="/privacy/"', 'href="/terms/"', 'href="/publishing/"']) say(html.includes(part), `${f}: missing ${part}`);
  say(statSync(join(out, f)).size < 90_000, `${f} is over 90 kB`);
}
for (const f of ['share.png', `${note}share.png`]) {
  const png = readFileSync(join(out, f));
  say(png.readUInt32BE(16) === 1280 && png.readUInt32BE(20) === 640, `${f} is not 1280 by 640`);
}

// The scripts draw the picture. Each one parses, and each file that it loads is there under the same name.
for (const f of files.filter((f) => f.endsWith('.js'))) {
  const body = readFileSync(join(out, f), 'utf8');
  try { execFileSync(process.execPath, ['--input-type=module', '--check', '-'], { input: body, stdio: ['pipe', 'ignore', 'pipe'] }); } catch (e) { say(false, `${f}: ${/^\w*Error: .*/m.exec(String(e.stderr))?.[0] ?? 'does not parse'}`); }
  for (const [, to] of body.matchAll(/^import .*?['"]([^'"]+)['"]/gm)) say(to.startsWith('/') && existsSync(join(out, to)), `${f}: loads ${to}, which the build does not have`);
}
// The policy lets nothing run or paint from inside the page, so an inline style or script does nothing on the site.
say(readFileSync(join(out, '_headers'), 'utf8').includes("Content-Security-Policy: default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self'; font-src 'self';"), 'the policy in _headers has changed');
for (const f of files.filter((f) => f.endsWith('.html'))) say(!/\sstyle=|<style|\son[a-z]+=|<script(?![^>]*\ssrc=)/i.test(readFileSync(join(out, f), 'utf8')), `${f}: a style or a script inside the page, which the policy blocks`);
// A mark that is drawn in is a dashed line, and a dash has no join where it starts. A closed shape starts at a square corner, which the caps fill, or in the middle of a side. Every other corner would stay open.
for (const [, d] of page.matchAll(/<path pathLength="1" d="([^"]+)z"/g)) {
  const at = []; let x = 0, y = 0;
  for (const [, c, list] of d.matchAll(/([mlhv])([^mlhv]*)/gi)) { const n = list.match(/-?(\d*\.)?\d+/g).map(Number), from = c === c.toLowerCase(), kind = c.toLowerCase(); while (n.length) { if (kind !== 'v') x = (from ? x : 0) + n.shift(); if (kind !== 'h') y = (from ? y : 0) + n.shift(); at.push([x, y]); } }
  const [first, next] = at, last = at.findLast((p) => `${p}` !== `${first}`), [a, b, p, q] = [first[0] - last[0], first[1] - last[1], next[0] - first[0], next[1] - first[1]];
  say(a * p + b * q === 0 || a * q === b * p, `a mark that is drawn in has an open corner at ${first}: ${d}z`);
}
// Every letter of every name has its flag.
{ const flags = JSON.parse(text('design-system/flags.json')).flags; for (const c of new Set(['Scuba Labs', ...manifest.projects.map((p) => p.name)].join('').toUpperCase().replace(/[^A-Z]/g, ''))) say(flags[c]?.length, `there is no flag for ${c}`); }

// The Morse beside the diver can be read back: a bar of 1 is a dot, a bar of 3 a dash, a gap over 1 ends a letter, and so does a row.
const LETTER = Object.fromEntries('A.- B-... C-.-. D-.. E. F..-. G--. H.... I.. J.--- K-.- L.-.. M-- N-. O--- P.--. Q--.- R.-. S... T- U..- V...- W.-- X-..- Y-.-- Z--..'.split(' ').map((s) => [s.slice(1), s[0]])), letters = (s) => s.toUpperCase().replace(/[^A-Z]/g, '');
const lines = { 'scuba-labs': `Scuba Labs ${page.match(/class="lead">([^<]*)/)[1].replace('&nbsp;', ' ')}`, ...Object.fromEntries(manifest.projects.filter((p) => site.topics[p.id]).map((p) => [p.id, `${p.name} ${site.projects[p.id].line}`])) }; let blocks = 0;
for (const [, id, d] of page.matchAll(/data-of="([^"]+)"[^>]*><svg viewBox="[^"]+"><path d="([^"]+)"/g)) {
  const rows = []; for (const [, x, y, w] of d.matchAll(/M(\d+) (\d+)h(\d+)v2/g)) (rows[y / 3] ??= []).push([+x, +w]);
  const said = rows.map((r) => r.map(([x, w], i) => (i && x - r[i - 1][0] - r[i - 1][1] > 1 ? ' ' : '') + (w === 1 ? '.' : '-')).join('').split(' ').map((l) => LETTER[l] ?? '?').join('')).join('');
  say(said === letters(lines[id]), `the Morse of ${id} says ${said}`); blocks += 1;
}
say(blocks === Object.keys(lines).length, `${blocks} blocks of Morse`);

// tokens.css says what tokens.json says, value for value.
const name = { secondary: 'muted', onAccent: 'on-accent' }, { typography: type, spacing, shape, layout, motion } = tokens;
const expected = {
  ...Object.fromEntries(Object.entries(tokens.color).map(([k, v]) => [name[k] ?? k, v.$value])),
  'font-sans': `"${type.sans}",system-ui,sans-serif`, 'font-mono': `"${type.mono}",ui-monospace,monospace`,
  'display-size': type.display.size, 'display-weight': type.display.weight, 'display-line': type.display.lineHeight, 'display-track': type.display.letterSpacing,
  'section-size': type.section.size, 'section-line': type.section.lineHeight, 'section-track': type.section.letterSpacing,
  'body-size': `${type.body.size}px`, 'body-line': type.body.lineHeight, 'label-size': `${type.label.size}px`,
  ...Object.fromEntries(spacing.map((v, i) => [`space-${i + 1}`, `${v}px`])),
  radius: shape.radius, border: `${shape.border}px`, hit: `${shape.hitMin}px`, 'content-max': `${layout.maxWidth}px`, gutter: layout.gutter,
  'motion-fast': `${motion.interactionMs}ms`, 'motion-panel': `${motion.panelMs}ms`, 'motion-reveal': `${motion.revealMs}ms`, ease: motion.ease,
};
const same = (v) => String(v).replace(/\s/g, '').replace(/(^|[^\d])0\./g, '$1.'), first = css.slice(0, css.indexOf('@media'));
const actual = Object.fromEntries([...first.matchAll(/--sc-([a-z0-9-]+):([^;]+);/g)].map((m) => [m[1], m[2]]));
for (const k of new Set([...Object.keys(expected), ...Object.keys(actual)])) say(same(actual[k]) === same(expected[k]), `tokens.css and tokens.json differ in ${k}: ${actual[k]} and ${expected[k]}`);
say(css.includes(`@media(max-width:${type.display.sizeSmall.maxWidth}px){:root{--sc-display-size:${type.display.sizeSmall.size};}}`), 'tokens.css has another small display size');
const light = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)).reduce((s, c, i) => s + c * [0.2126, 0.7152, 0.0722][i], 0);
const ratio = (a, b) => { const [x, y] = [light(a), light(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); }, c = (k) => tokens.color[k].$value;
for (const [a, b] of [['text', 'canvas'], ['text', 'surface'], ['text', 'tile'], ['secondary', 'canvas'], ['secondary', 'tile'], ['accent', 'canvas'], ['accent', 'surface'], ['accent', 'tile'], ['onAccent', 'accent']]) say(ratio(c(a), c(b)) >= 4.5, `${a} on ${b} is ${ratio(c(a), c(b)).toFixed(2)}:1`);

if (process.argv.includes('--live')) await Promise.all([...outside].filter((u) => u !== site.url).map(async (u) => { const r = await fetch(u, { redirect: 'follow', headers: { 'user-agent': 'link-check' } }).catch((e) => ({ status: String(e) })); say(r.status === 200, `${r.status} ${u}`); }));
rmSync(tmp, { recursive: true, force: true });
if (wrong.length) { console.error([...new Set(wrong)].map((w) => `  ${w}`).join('\n')); process.exit(1); }
console.log(`${files.length} files checked, ${outside.size} outside links listed, everything holds`);
