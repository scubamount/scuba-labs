#!/usr/bin/env node
// Builds the site into dist/. No packages, no network, and the same bytes every time.
//   node scripts/build-site.mjs [--out dist]        SOURCE_SHA=<commit> writes the commit into release.json
import { createHash } from 'node:crypto';
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..'), at = process.argv.indexOf('--out');
const out = at > 0 ? process.argv[at + 1] : join(root, 'dist');
const read = (path) => readFileSync(join(root, path)), text = (path) => read(path).toString('utf8');
const sha = (data) => createHash('sha256').update(data).digest('hex');
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const manifest = JSON.parse(text('design-system/manifest.json')), site = JSON.parse(text('site/projects.json'));
const mark = Object.fromEntries(manifest.projects.map((p) => [p.id, p]));
const listed = site.groups.flatMap((g) => g.projects);

if (existsSync(out) && readdirSync(out).length && !existsSync(join(out, 'release.json'))) throw new Error(`${out} is not empty and is not an earlier build`);
rmSync(out, { recursive: true, force: true });
mkdirSync(join(out, 'assets'), { recursive: true });
const put = (path, data) => writeFileSync(join(out, path), data);

// Files with a hash in the name never change, so browsers can keep them.
const assets = {};
const asset = (name, data) => { const dot = name.lastIndexOf('.'), file = `assets/${name.slice(0, dot)}-${sha(data).slice(0, 10)}${name.slice(dot)}`; put(file, data); assets[name] = `/${file}`; };
for (const f of ['host-grotesk.woff2', 'martian-mono.woff2']) asset(f, read(`design-system/fonts/${f}`));
for (const f of ['favicon.svg', 'favicon-32.png', 'tile-512.png']) asset(f, read(`design-system/icons/scuba-labs/${f}`));
asset('diver.png', read('site/diver.png'));
asset('crew.png', read('site/crew.png'));
asset('mission.png', read('site/mission.png'));
// The mission: a headline of two lines, a list that finishes its sentence, and the end. A line has the project that came from it, or none, and it can have a symbol of its own: ["plan ahead.", null, "M4 4h24v24H4z"].
const fields = site.mission.lines.map(([words, id, own]) => { if (id && !listed.includes(id)) throw new Error(`"${words}" belongs to ${id}, which is not on the page`); const p = mark[id] ?? {}; return [words, p.name, own ?? p.print ?? p.geometry ?? '', id]; });
// How wide its words are, in em, so that the style sheet gives them the size that fits their column. WIDE has the letters of Host Grotesk in hundredths of an em, the same for 600, 650 and 750. The names count at the size that they have on a phone.
const WIDE = { ' ': 31, W: 101, ...Object.fromEntries('21ijl 22.,:; 23I 27’ 28! 33f 36t 38r 40J 47z 49- 50s? 52FL 53k 54uEZ 55cv 56ae 57hnx 58o 59yPT 60bdpqB 61S 62g 63KU 64RXY 650123456789 67A 68H 69DN 71CV& 73G 76O 79Q 81w 86M 90m'.split(' ').flatMap((s) => [...s.slice(2)].map((c) => [c, +s.slice(0, 2)]))) };
const wide = (s, track = 4.5) => [...s].reduce((n, c) => n + (WIDE[c] ?? 70) - track, 0) / 100, large = (s) => wide(s.toUpperCase()), last = site.mission.end[0].split(' ');
const [line, name] = fields.map(([words, name]) => [wide(words) + .3, name ? wide(name, 1) + .4 : 0]).sort((a, b) => b[0] + .44 * b[1] - a[0] - .44 * a[1])[0];
const sizes = { one: large(site.mission.title[0]), two: large(site.mission.title[1]), line, name, end: large(last.join(' ')), half: Math.min(...last.map((_, i) => Math.max(large(last.slice(0, i + 1).join(' ')), large(last.slice(i + 1).join(' '))))) };
const css = ['design-system/tokens.css', 'design-system/base.css', 'design-system/crew.css', 'design-system/scene.css', 'site/site.css'].map(text).join('').replace('.sc-crew.dark::before,.sc-crew.dark::after{background-image:url("crew-dark.png")}\n', '').replace(/url\("(?:fonts\/)?([^"]+)"\)/g, (_, f) => `url("${assets[f]}")`) + `.mission{${Object.entries(sizes).map(([k, v]) => `--${k}:${v.toFixed(2)}`).join(';')}}\n`;
const divers = readFileSync(join(root, 'site/crew.png')).readUInt32BE(16) / 80; if (divers < listed.length || !css.includes(`--all:${divers};`)) throw new Error(`site/crew.png has ${divers} divers for ${listed.length} projects, and site.css counts them in --all`);
asset('site.css', css);
asset('site.js', text('site/site.js'));
asset('diver.js', text('design-system/diver.js'));
asset('solid.js', text('design-system/solid.js'));
asset('drip.js', text('design-system/drip.js'));
asset('crew.js', text('design-system/crew.js').replace('./diver.js', assets['diver.js']).replace('./drip.js', assets['drip.js']));
asset('scene.js', text('design-system/scene.js').replace("from './diver.js'", `from '${assets['diver.js']}'`));
// The questions of the decision scene, with what each model said (site/decide.json).
const ask = JSON.parse(text('site/decide.json'));
asset('decide-data.js', `// The sentences: ${ask.from[0]} by Bowman, Angeli, Potts and Manning, ${ask.from[1]}, ${ask.from[2]}. The right answers became yes or no, and the answers of the models were added.\nexport default ${JSON.stringify(ask)};\n`);
asset('decide.js', text('site/decide.js').replace('./scene.js', assets['scene.js']).replace('./decide-data.js', assets['decide-data.js']));
asset('mission.js', text('site/mission.js').replace('./diver.js', assets['diver.js']).replace('./scene.js', assets['scene.js']));
asset('hero.js', text('site/hero.js').replace('./diver.js', assets['diver.js']).replace('./solid.js', assets['solid.js']).replace('./scene.js', assets['scene.js']));

// A mark that is drawn in is a dashed line, and a dash has no join where it starts. So these shapes start in the middle of a side.
const START = { 'M8 4v23l6-6 5 8 4-3-5-7 9-3z': 'M17.5 10 8 4v23l6-6 5 8 4-3-5-7 9-3z', 'M4 5h24L19 16v7l-6 5V16z': 'M16 5h12L19 16v7l-6 5V16L4 5z', 'M9 4h9l5 5v9l-5 5H9l-5-5V9z': 'M13.5 4H18l5 5v9l-5 5H9l-5-5V9l5-5z' };
const strokes = (d) => d.match(/M[^M]+/g).map((s) => `<path pathLength="1" d="${START[s] ?? s}"/>`).join('');
const glyph = (id) => `<svg class="glyph" viewBox="0 0 32 32" aria-hidden="true">${strokes(mark[id].geometry)}</svg>`;
const MASK = 'M7 15h50l4 4v21l-8 10H40l-8-8-8 8H11L3 40V19z', PROMPT = 'M12 24l7 7-7 7', LINE = 'M32 38h13';
// Signal flags: each letter once as a symbol, then a hoist is a row of letters. The colours come from the place where it hangs.
const code = JSON.parse(text('design-system/flags.json')).flags, flown = new Set();
const flag = (c) => { flown.add(c); return `<svg${c === 'I' ? ' class="i"' : ''} viewBox="0 0 8 8"><use href="#flag-${c.toLowerCase()}"/></svg>`; };
const hoist = (word, letters) => word.toUpperCase().split(/[ -]/).map((w) => `<span>${[...w].filter((c) => code[c]).map((c) => (letters ? `<i>${flag(c)}<b>${c}</b></i>` : flag(c))).join('')}</span>`).join('');
// Rows of Morse beside the diver: a bar of 1 is a dot and a bar of 3 a dash, with 1 between bars, 3 between letters and 7 between words. A row never ends inside a letter. They say the line of the project.
const MORSE = Object.fromEntries('A.- B-... C-.-. D-.. E. F..-. G--. H.... I.. J.--- K-.- L.-.. M-- N-. O--- P.--. Q--.- R.-. S... T- U..- V...- W.-- X-..- Y-.-- Z--..'.split(' ').map((s) => [s[0], s.slice(1)]));
const morse = (words, wide = 56, rows = 26) => {
  let x = 0, y = 0, d = '';
  for (const word of words.toUpperCase().split(/[^A-Z]+/).filter(Boolean)) {
    const bars = [...word].map((c) => [...MORSE[c]].map((b) => (b === '.' ? 1 : 3))), long = bars.flat().reduce((n, b) => n + b + 1, 0) + 2 * bars.length - 3;
    if (x && x + long > wide) { x = 0; y += 1; }
    if (y >= rows) break;
    for (const letter of bars) { if (x + letter.reduce((n, b) => n + b + 1, -1) > wide) { x = 0; y += 1; } for (const b of letter) { d += `M${x} ${y * 3}h${b}v2h-${b}z`; x += b + 1; } x += 2; }
    x += 4;
  }
  return `<svg viewBox="0 0 ${wide} ${(y + 1) * 3 - 1}"><path d="${d}"/></svg>`;
};
const badge = `<path fill="#FF7839" d="${MASK}"/><path fill="none" stroke="#080B0D" stroke-width="3.5" stroke-linecap="square" d="${PROMPT}${LINE}"/>`;
const stack = (ids, label) => ids.map((id) => `<span data-of="${id}"${id === 'scuba-labs' ? ' class="on"' : ' aria-hidden="true"'}>${label(id)}</span>`).join('');

// In capitals some pairs still touch, so the first letter of such a pair gets more room.
const apart = (s) => esc(s).replace(/[LER](?=A)|E(?=X)|K(?=[T.])/gi, '<span class="sc-open">$&</span>');
// Names stay on one line.
const whole = (s) => s.replace(/\bScuba (OS|Replay|Filter|Research|Cite|Talk|Decide|Tank)\b/g, 'Scuba&nbsp;$1');

// The marker lies on the words that say what the project does. They stand in its line, as they are.
const marked = ({ line, mark }) => { const at = mark ? line.indexOf(mark) : -1; if (at < 0) throw new Error(`"${mark}" is not in "${line}"`); return `${whole(esc(line.slice(0, at)))}<mark class="sc-mark${at ? '' : ' start'}">${whole(esc(mark))}</mark>${whole(esc(line.slice(at + mark.length)))}`; };
const card = (id, feature) => {
  const p = site.projects[id], name = mark[id].name, open = esc(name).replace(/[LER](?=A)/gi, '<span class="sc-open">$&</span>'), links = p.links.map(([label, url]) => `<li><a href="${esc(url)}" aria-label="${label}, ${esc(name)}">${label}</a></li>`).join('');
  return `        <article class="card${feature ? ' feature' : ''}" id="${id}"><div class="art" aria-hidden="true">${glyph(id)}<canvas data-d="${mark[id].print ?? mark[id].geometry}"></canvas></div>
          <p class="hoist tape" aria-hidden="true">${hoist(name)}</p>
          <div class="in"><h4><a href="${esc(p.links[0][1])}">${open}</a></h4>
          <p class="say">${marked(p)}</p>
          <ul class="links">${links}${p.status && p.status !== 'Released' ? `<li class="state sc-mono">${esc(p.status)}</li>` : ''}</ul></div><canvas class="over" aria-hidden="true"></canvas></article>`;
};
// A row is what stands in a wide window at one time. The first one also has the title of the part, and each group has its name over its first row.
const title = (g) => `      <h3 class="group sc-mono caps">${esc(g.name)}</h3>\n`;
const cards = (ids, kind) => `      <div class="cards ${kind}">\n${ids.map((id) => card(id, kind === 'one')).join('\n')}\n      </div>`;
const row = (g, i, ids, end) => `    <div class="hold row${end ? ' end' : ''}"><div class="pin shell">\n${i ? '' : title(g)}${cards(ids, ids.length === 2 ? 'pair' : 'trio')}\n    </div></div>`;
// Bring your own model: every count comes from what the models said. The picture without scripts is the last act: right answers are full squares, wrong ones are hollow and lie on top.
const [one, two] = ask.models, right = ask.pairs.map((p) => p[0]).join(''), wrongs = (said) => [...said].filter((a, i) => a !== '?' && a !== right[i]).length, asks = (said) => [...said].filter((a) => a === '?').length, shown = ask.pairs.findIndex((p) => p[2] === ask.shown), WORD = { y: 'yes', n: 'no' };
if (one.alone[shown] === right[shown] || one.said[shown] !== '?' || two.said[shown] !== right[shown]) throw new Error('the pair on the page does not tell the story: wrong alone, asked with Scuba Decide, right with the bigger model');
const high = 8 * Math.ceil(Math.max(...['n', '?', 'y'].map((c) => [...two.said].filter((a) => a === c).length)) / 12);
const pile = (c, name, kind) => { const all = [...two.said].map((a, i) => (a === c ? c !== '?' && a !== right[i] : null)).filter((w) => w !== null).sort(), d = ['', '']; all.forEach((w, n) => { const x = n % 12 * 8, y = high - 8 * (Math.floor(n / 12) + 1) + 1; d[+w] += w ? `M${x} ${y}h7v7h-7zM${x + 1.2} ${y + 1.2}v4.6h4.6v-4.6z` : `M${x} ${y}h7v7h-7z`; }); return `          <div class="pile ${kind}"><b class="n" data-n="${all.length}">${all.length}</b><svg viewBox="0 0 95 ${high}" aria-hidden="true"><path class="ok" d="${d[0]}"/><path class="bad" fill-rule="evenodd" d="${d[1]}"/></svg><p>${name}</p></div>`; };
const scene = (g) => { const id = g.projects[0], p = site.projects[id], [url] = p.links.map((l) => l[1]), [from, home, licence, terms] = ask.from; return `    <div class="hold decide" id="${id}"><div class="pin shell">
      <h3 class="sc-section">${esc(g.name)}</h3>
      <p class="own">${esc(g.line)}</p>
      <div class="tell">
        <h4><a href="${esc(url)}">${esc(mark[id].name).replace(/ /g, '&nbsp;')}</a></h4>
        <ol class="acts">
          <li>${esc(one.name)}, a small model, answers all ${ask.pairs.length} questions. <mark class="sc-mark">${wrongs(one.alone)} answers are wrong</mark>, and it does not say which.</li>
          <li>Scuba Decide tests the model on ${one.examples} examples first. Then it <mark class="sc-mark">asks you ${asks(one.said)} times</mark> instead of guessing. ${wrongs(one.said)} wrong answers are left.</li>
          <li>Or bring a bigger model. Tested on ${two.examples} examples, ${esc(two.name)} <mark class="sc-mark">asks you only ${asks(two.said)} times</mark>. ${wrongs(two.said)} wrong answers are left.</li>
        </ol>
        <ul class="links">${p.links.map(([label, u]) => `<li><a href="${esc(u)}" aria-label="${label}, ${esc(mark[id].name)}">${label}</a></li>`).join('')}</ul>
      </div>
      <div class="asked">
        <p class="sc-mono">${esc(ask.question)}</p>
        <dl><dt>Source</dt><dd>${esc(ask.pairs[shown][1])}</dd><dt>Claim</dt><dd>${esc(ask.pairs[shown][2])}</dd></dl>
        <p class="verdict">${esc(one.name)} says ${WORD[one.alone[shown]]}, and that is wrong. With Scuba Decide it asks you.</p>
      </div>
      <figure class="piles"><canvas aria-hidden="true"></canvas>
${pile('n', 'No', 'no')}
${pile('?', 'Ask you', 'ask')}
${pile('y', 'Yes', 'yes')}
        <figcaption>Each square is one question. A hollow one is a wrong answer. Questions from <a href="${home}">${from}</a>, <a href="${terms}">${licence}</a>.</figcaption>
      </figure>
    </div></div>`; };
const rows = site.groups.flatMap((g, n) => { if (g.scene) return [scene(g)]; const list = n ? g.projects : g.projects.slice(1); let at = 0; const all = g.rows.map((k, i) => row(g, n ? i : i + 1, list.slice(at, at += k), i === g.rows.length - 1)); if (at !== list.length) throw new Error(`${g.id}: the rows hold ${at} of ${list.length} projects`); return all; });
const values = {
  title: esc(site.title), description: esc(site.description), url: site.url, github: site.github, models: site.models, contact: site.contact, source: site.source,
  'badge:dark': badge,
  'map:names': stack(['scuba-labs', ...listed], (id) => esc(mark[id].short ?? mark[id].name)),
  'map:nodes': listed.map((id) => `          <li><a class="node" href="#${id}" data-id="${id}" data-d="${mark[id].print ?? mark[id].geometry}">${glyph(id)}<span>${esc(mark[id].short ?? mark[id].name)}</span></a></li>`).join('\n'),
  'map:code': stack(['scuba-labs', ...listed], (id) => morse(id === 'scuba-labs' ? 'Scuba Labs. Open source tools to empower agents.' : `${mark[id].name}. ${site.projects[id].line}`)),
  crew: listed.map((id) => { const [label, url] = site.projects[id].links.find(([l]) => l === 'Source'); return `      <a href="${esc(url)}" data-d="${mark[id].print ?? mark[id].geometry}" aria-label="${esc(mark[id].short ?? mark[id].name)}, ${label.toLowerCase()}"><span>${esc(mark[id].short ?? mark[id].name)}</span></a>`; }).join('\n'),
  'map:notes': stack(['scuba-labs', ...listed], (id) => (id === 'scuba-labs' ? 'Open source' : esc(site.projects[id].kind))),
  'mission:title': site.mission.title.map(apart).join(' <br>'),
  'mission:lines': fields.map(([words, name, d, id]) => `        <li data-d="${d}">${name ? `<a href="#${id}"><span>${esc(words)}</span> <mark class="sc-mark">${esc(name)}</mark></a>` : `<span>${esc(words)}</span>`}</li>`).join('\n'),
  'mission:end': apart(site.mission.end[0]),
  'mission:how': esc(site.mission.end[1]),
  first: `${title(site.groups[0])}${cards(site.groups[0].projects.slice(0, 1), 'one')}`,
  rows: rows.join('\n'),
  also: `    <div class="hold also"><div class="pin shell">\n      <h3 class="lead">${esc(site.also.name)}</h3>\n      <ul>${site.also.links.map(([name, n, url]) => `<li><a href="${esc(url)}"><span>${esc(name).replace(/[LERA](?=[AZ])/gi, '<span class="sc-open">$&</span>')}</span> <mark class="sc-mark">${n} merged</mark></a></li>`).join('')}</ul>\n    </div></div>`,
};
const render = (path) => text(path).replace(/\{\{([^}]+)\}\}/g, (all, key) => {
  const value = key.startsWith('asset:') ? assets[key.slice(6)] : key.startsWith('hoist:') ? hoist(key.slice(6).replace('+', ''), key.endsWith('+')) : key === 'flags' ? '{{flags}}' : values[key];
  if (value === undefined) throw new Error(`${path}: nothing for ${all}`);
  return value;
});
const pages = ['index.html', '404.html'].map((f) => [f, render(`site/${f}`)]), symbols = `<svg class="flags" aria-hidden="true">${[...flown].sort().map((c) => `<symbol id="flag-${c.toLowerCase()}" viewBox="0 0 8 8">${code[c].map(([t, d]) => `<path class="${t}" d="${d}"/>`).join('')}</symbol>`).join('')}</svg>`;
for (const [f, html] of pages) put(f, html.replace('{{flags}}', () => symbols));
put('share.png', read('design-system/templates/scuba-labs/social-card.png'));
put('robots.txt', `User-agent: *\nAllow: /\nSitemap: ${site.url}sitemap.xml\n`);
put('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>${site.url}</loc></url></urlset>\n`);
put('site.webmanifest', JSON.stringify({ name: 'Scuba Labs', short_name: 'Scuba Labs', start_url: '/', display: 'browser', background_color: '#080B0D', theme_color: '#080B0D', icons: [{ src: assets['tile-512.png'], sizes: '512x512', type: 'image/png' }] }, null, 2) + '\n');
put('_headers', `/*
  Content-Security-Policy: default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self'; font-src 'self'; manifest-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'
  X-Content-Type-Options: nosniff
  Referrer-Policy: no-referrer
  Permissions-Policy: camera=(), microphone=(), geolocation=()
  Cross-Origin-Opener-Policy: same-origin
/assets/*
  Cache-Control: public, max-age=31536000, immutable
`);
mkdirSync(join(out, 'licenses'));
for (const f of ['fonts/HostGrotesk-OFL.txt', 'fonts/MartianMono-OFL.txt', 'THIRD-PARTY.txt']) cpSync(join(root, 'design-system', f), join(out, 'licenses', f.replace('fonts/', '')));

const walk = (dir) => readdirSync(join(out, dir), { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(join(dir, e.name)) : [join(dir, e.name)]));
const files = Object.fromEntries(walk('').map((f) => f.split(sep).join('/')).sort().map((f) => [f, sha(readFileSync(join(out, f)))]));
put('release.json', JSON.stringify({ design: `${manifest.name} ${manifest.version}`, source: process.env.SOURCE_SHA ?? 'local', files }, null, 2) + '\n');
console.log(`${Object.keys(files).length + 1} files, ${sha(JSON.stringify(files)).slice(0, 16)}`);
