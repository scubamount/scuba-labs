#!/usr/bin/env node
// Builds the site into dist/. No packages, no network, and the same bytes every time.
//   node scripts/build-site.mjs [--out dist]        SOURCE_SHA=<commit> writes the commit into release.json
import { createHash } from 'node:crypto';
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { decisionPrint } from './decision-print.mjs';
import { bloodTimings } from './blood-timings.mjs';
import { MORSE, bars } from '../design-system/morse.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..'), at = process.argv.indexOf('--out');
const out = at > 0 ? process.argv[at + 1] : join(root, 'dist');
const read = (path) => readFileSync(join(root, path)), text = (path) => read(path).toString('utf8');
const sha = (data) => createHash('sha256').update(data).digest('hex');
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const manifest = JSON.parse(text('design-system/manifest.json')), site = JSON.parse(text('site/projects.json'));
const mark = Object.fromEntries(manifest.projects.map((p) => [p.id, p]));
const listed = site.groups.flatMap((g) => g.projects);
const demos = Object.entries(site.pages).filter(([, info]) => info.demo);

if (existsSync(out) && readdirSync(out).length && !existsSync(join(out, 'release.json'))) throw new Error(`${out} is not empty and is not an earlier build`);
rmSync(out, { recursive: true, force: true });
mkdirSync(join(out, 'assets'), { recursive: true });
const put = (path, data) => {
  const file = join(out, path);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, data);
};

// Files with a hash in the name never change, so browsers can keep them.
const assets = {};
const asset = (name, data) => { const dot = name.lastIndexOf('.'), file = `assets/${name.slice(0, dot)}-${sha(data).slice(0, 10)}${name.slice(dot)}`; put(file, data); assets[name] = `/${file}`; };
for (const f of ['host-grotesk.woff2', 'martian-mono.woff2']) asset(f, read(`design-system/fonts/${f}`));
for (const f of ['favicon.svg', 'favicon-32.png', 'tile-512.png']) asset(f, read(`design-system/icons/scuba-labs/${f}`));
asset('diver.png', read('site/diver.png'));
asset('crew.png', read('site/crew.png'));
asset('cyclist.svg', read('site/cyclist.svg'));
const css = ['design-system/tokens.css', 'design-system/base.css', 'design-system/crew.css', 'design-system/scene.css', 'site/site.css', 'site/mission.css', 'site/decision-print.css', 'site/reader.css'].map(text).join('').replace('.sc-crew.dark::before,.sc-crew.dark::after{background-image:url("crew-dark.png")}\n', '').replace(/url\("(?:fonts\/)?([^"]+)"\)/g, (_, f) => `url("${assets[f]}")`);
const divers = readFileSync(join(root, 'site/crew.png')).readUInt32BE(16) / 80; if (divers < listed.length || !css.includes(`--all:${divers};`)) throw new Error(`site/crew.png has ${divers} divers for ${listed.length} projects, and site.css counts them in --all`);
asset('site.css', css);
asset('site.js', text('site/site.js'));
for (const [key, info] of demos) {
  asset(`${key}.css`, text(`site/${key}.css`));
  if (info.module) asset(info.module, text(`site/${info.module}`));
}
asset('diver.js', text('design-system/diver.js'));
asset('solid.js', text('design-system/solid.js'));
asset('drip.js', text('design-system/drip.js'));
asset('crew.js', text('design-system/crew.js').replace('./diver.js', assets['diver.js']).replace('./drip.js', assets['drip.js']));
asset('scene.js', text('design-system/scene.js').replace("from './diver.js'", `from '${assets['diver.js']}'`));
// The homepage and research note use the same predictions and source pairs.
const saved = read('site/decide.json'), script = read('site/recount.py'), ask = JSON.parse(saved);
const paper = site.pages['answer-or-review'], edition = `${paper.path}v${paper.version}/`;
put(`${edition}decide.json`, saved);
put(`${edition}recount.py`, script);
const timing = site.pages.blood, timingEdition = `${timing.path}v${timing.version}/`;
const pairs = read('site/timings.csv'), recount = read('site/recount.blood');
put(`${timingEdition}timings.csv`, pairs);
put(`${timingEdition}recount.blood`, recount);
asset('decide-data.js', `// The sentences: ${ask.from[0]} by Bowman, Angeli, Potts and Manning, ${ask.from[1]}, ${ask.from[2]}. The right answers became yes or no, and the answers of the models were added.\nexport default ${JSON.stringify(ask)};\n`);
asset('decide.js', text('site/decide.js'));
asset('inspect.js', text('site/inspect.js').replace('./decide-data.js', assets['decide-data.js']));
asset('gaze.js', text('site/gaze.js').replace('./diver.js', assets['diver.js']).replace('./site.js', assets['site.js']));
asset('mission.js', text('site/mission.js').replace('./gaze.js', assets['gaze.js']).replace('./site.js', assets['site.js']));
asset('hero.js', text('site/hero.js').replace('./gaze.js', assets['gaze.js']).replace('./site.js', assets['site.js']).replace('./diver.js', assets['diver.js']).replace('./solid.js', assets['solid.js']).replace('./scene.js', assets['scene.js']));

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
const signal = (c) => {
  const { width, path } = bars(c);
  return `<svg class="signal" viewBox="0 0 ${width} 2" aria-hidden="true"><path d="${path}"/></svg>`;
};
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

// Names stay on one line.
const whole = (s) => s.replace(/\bScuba (OS|Replay|Filter|Research|Cite|Talk|Decide|Tank)\b/g, 'Scuba&nbsp;$1');

// The marker lies on the words that say what the project does. They stand in its line, as they are.
const marked = ({ line, mark }) => { const at = mark ? line.indexOf(mark) : -1; if (at < 0) throw new Error(`"${mark}" is not in "${line}"`); return `${whole(esc(line.slice(0, at)))}<mark class="sc-mark${at ? '' : ' start'}">${whole(esc(mark))}</mark>${whole(esc(line.slice(at + mark.length)))}`; };
const projectSignal = (id) => signal(mark[id].name.replace(/^Scuba /, '')[0].toUpperCase());
const card = (id, feature) => {
  const p = site.projects[id], name = mark[id].name, open = esc(name).replace(/[LER](?=A)/gi, '<span class="sc-open">$&</span>');
  const links = p.links.map(([label, url]) => {
    const action = label === 'Source' && p.links.length === 1 ? 'View source' : label;
    return `<li><a href="${esc(url)}" aria-label="${esc(action)}, ${esc(name)}">${esc(action)}</a></li>`;
  }).join('');
  return `        <article class="card${feature ? ' feature' : ''}" id="${id}"><div class="art" aria-hidden="true">${glyph(id)}<canvas data-d="${mark[id].print ?? mark[id].geometry}"></canvas></div>
          <p class="hoist tape" aria-hidden="true">${projectSignal(id)}${hoist(name)}</p>
          <div class="in"><h4><a href="${esc(p.links[0][1])}">${open}</a></h4>
          <p class="say">${marked(p)}</p>
          <ul class="links">${links}${p.status && p.status !== 'Released' ? `<li class="state sc-mono">${esc(p.status)}</li>` : ''}</ul></div><canvas class="over" aria-hidden="true"></canvas></article>`;
};
// A row is what stands in a wide window at one time. The first one also has the title of the part, and each group has its name over its first row.
const title = (g) => `      <h3 class="group sc-mono caps">${esc(g.name)}</h3>\n`;
const cards = (ids, kind) => `      <div class="cards ${kind}">\n${ids.map((id) => card(id, kind === 'one')).join('\n')}\n      </div>`;
const row = (g, i, ids, end) => `    <div class="hold row${end ? ' end' : ''}"><div class="pin shell">\n${i ? '' : title(g)}${cards(ids, ids.length === 2 ? 'pair' : 'trio')}\n    </div></div>`;
// Pair numbers and both models’ answers come from the same saved predictions as the research note.
const [one, two] = ask.models, right = ask.pairs.map((p) => p[0]).join(''), wrongs = (said) => [...said].filter((a, i) => a !== '?' && a !== right[i]).length, asks = (said) => [...said].filter((a) => a === '?').length, shown = ask.pairs.findIndex((p) => p[2] === ask.shown);
if (one.alone[shown] === right[shown] || one.said[shown] !== '?' || two.said[shown] !== right[shown]) throw new Error('the pair on the page does not tell the story: wrong alone, asked with Scuba Decide, right with the bigger model');
const fewerErrors = wrongs(one.alone) - wrongs(one.said);
const outcomes = (model, errors) => {
  const cells = (said, label) => {
    if (said.length !== right.length || /[^yn?]/.test(said)) throw new Error(`Invalid predictions for ${model.name}`);
    const wrong = wrongs(said), review = asks(said);
    const totals = errors ? ['y', 'n'].map((word) => [...said].filter((a, i) => a === word && a !== right[i]).length) : [right.length - wrong - review, wrong, review];
    return `            <tr><th scope="row">${label}</th>${totals.map((n) => `<td>${n}</td>`).join('')}</tr>`;
  };
  return `          <tbody>\n${cells(model.alone, esc(model.name))}\n${cells(model.said, `${esc(model.name)} <span>+ Decide</span>`)}\n          </tbody>`;
};
// Follow the same claim through both policies. A referral has no correctness label.
const comparison = (model) => {
  const answer = (prediction) => {
    const status = prediction === '?' ? 'Left unanswered' : prediction === right[shown] ? 'Correct' : 'Incorrect';
    return `<dd>${labels[prediction]}<span>${status}</span></dd>`;
  };
  const before = wrongs(model.alone), after = wrongs(model.said), deferred = asks(model.said);
  const fewerRight = deferred - (before - after);
  return `            <article aria-label="${esc(model.name)}">
              <h4>${esc(model.name)}</h4>
              <dl class="decision-flow">
                <div><dt>Model alone</dt>${answer(model.alone[shown])}</div>
                <div><dt>With Scuba Decide</dt>${answer(model.said[shown])}</div>
              </dl>
              <p>Across ${right.length} claims, wrong answers fell from <strong>${before} to ${after}</strong>. The rule left <strong>${deferred} for review</strong> and returned ${fewerRight} fewer correct answers.</p>
            </article>`;
};
const rows = site.groups.flatMap((g, n) => { if (g.scene) return []; const list = n ? g.projects : g.projects.slice(1); let at = 0; const all = g.rows.map((k, i) => row(g, n ? i : i + 1, list.slice(at, at += k), i === g.rows.length - 1)); if (at !== list.length) throw new Error(`${g.id}: the rows hold ${at} of ${list.length} projects`); return all; });
const topics = Object.keys(site.topics), labels = { y: 'Yes', n: 'No', '?': 'Review' };
const transitions = (model) => {
  const counts = { deferredErrors: 0, deferredRight: 0, corrected: 0, broken: 0 };
  ask.pairs.forEach(([gold], i) => {
    const before = model.alone[i], after = model.said[i];
    if (after === '?') counts[before === gold ? 'deferredRight' : 'deferredErrors']++;
    else if (before !== after) counts[after === gold ? 'corrected' : 'broken']++;
  });
  return counts;
};
const small = transitions(one), largeModel = transitions(two);
const table = (caption, columns, errors = false) => `<table class="results ${errors ? 'errors' : 'decisions'}">
          <caption>${caption}</caption>
          <thead><tr><th scope="col">Model</th>${columns.map((column) => `<th scope="col">${column}</th>`).join('')}</tr></thead>
${ask.models.map((model) => outcomes(model, errors)).join('\n')}
        </table>`;
const values = {
  github: site.github, models: site.models, contact: site.contact, source: site.source,
  releases: JSON.parse(text('design-system/model-cards.json')).map(({ name, size, base, variants }) => {
    const links = Object.entries(variants).map(([variant, { edition }]) => `<a href="${site.models}/${base}-${edition}" aria-label="${esc(name)} ${size} ${esc(variant)} on Hugging Face">${esc(variant)}</a>`);
    return `        <li><span>${signal(name[0])}</span><div><b>${esc(name)}</b> <small>${size}</small></div><div class="formats">${links.join('')}</div></li>`;
  }).join('\n'),
  'badge:dark': badge,
  lead: esc(mark['scuba-labs'].label),
  sample: ask.pairs.length, smallExamples: one.examples, largeExamples: two.examples,
  fewerErrors, fewerRight: asks(one.said) - fewerErrors,
  smallModel: esc(one.name), largeModel: esc(two.name),
  results: table(`Same ${right.length} claims, two ways to answer`, ['Right', 'Wrong', 'Review']),
  errors: table('Wrong answers by type', ['Wrong yes', 'Wrong no'], true),
  replay: ask.models.map(comparison).join('\n'), decideSource: site.projects['scuba-decide'].links[0][1],
  casePrints: ask.models.map((model) => decisionPrint({ pairs: ask.pairs, models: [model] }, { columns: 40, inspect: `${paper.path}#examples` })).join('\n'),
  paperPath: paper.path, securityPath: site.pages.security.path, edition, version: paper.version,
  demos: demos.map(([, info]) => `          <li><a class="route" href="${esc(info.path)}"><strong>${esc(info.title)}</strong><span>${esc(info.demo)}</span></a></li>`).join('\n'),
  dataHash: sha(saved), scriptHash: sha(script), dataset: ask.from[1], dataLicense: ask.from[3],
  ...bloodTimings(pairs.toString('utf8')), timingPath: timing.path, timingEdition, timingHash: sha(pairs), recountHash: sha(recount),
  question: esc(ask.question), initialErrors: wrongs(one.alone), reviews: asks(one.said),
  ...small, largeDeferredErrors: largeModel.deferredErrors, largeDeferredRight: largeModel.deferredRight,
  largeCorrected: largeModel.corrected, largeBroken: largeModel.broken,
  pairNumber: shown + 1, premise: esc(ask.pairs[shown][1]), claim: esc(ask.pairs[shown][2]),
  gold: labels[right[shown]], alone: labels[one.alone[shown]], decision: labels[one.said[shown]],
  ...Object.fromEntries(Object.entries(site.policies).map(([key, url]) => [`policy:${key}`, esc(url)])),
  ...Object.fromEntries(Object.entries(site.studies).map(([key, url]) => [`study:${key}`, esc(url)])),
  'map:names': stack(['scuba-labs', ...topics], (id) => esc(mark[id].short ?? mark[id].name)),
  'map:nodes': topics.map((id) => `          <li><a class="node jump" href="${esc(site.topics[id][1])}" data-id="${id}" data-d="${mark[id].print ?? mark[id].geometry}">${glyph(id)}<span>${esc(site.topics[id][0])}</span></a></li>`).join('\n'),
  'map:code': stack(['scuba-labs', ...topics], (id) => morse(`${mark[id].name}. ${site.projects[id]?.line ?? mark[id].label}`)),
  crew: listed.map((id) => { const [label, url] = site.projects[id].links.find(([l]) => l === 'Source'); return `      <a href="${esc(url)}" data-d="${mark[id].print ?? mark[id].geometry}" aria-label="${esc(mark[id].short ?? mark[id].name)}, ${label.toLowerCase()}"><span>${esc(mark[id].short ?? mark[id].name)}</span></a>`; }).join('\n'),
  'map:notes': stack(['scuba-labs', ...topics], (id) => (id === 'scuba-labs' ? 'AI and security' : esc(site.projects[id].kind))),
  'mission:lines': site.tasks.map(([task, id]) => {
    if (!listed.includes(id)) throw new Error(`Unknown project for ${task}: ${id}`);
    return `      <li><a class="jump" href="#${id}" data-d="${mark[id].print ?? mark[id].geometry}"><span>${esc(task)}</span><small>${projectSignal(id)}${esc(mark[id].name)}</small></a></li>`;
  }).join('\n'),
  first: `${title(site.groups[0])}${cards(site.groups[0].projects.slice(0, 1), 'one')}`,
  rows: rows.join('\n'),
  also: `    <div class="hold also"><div class="pin shell">\n      <h3 class="lead">${esc(site.also.name)}</h3>\n      <ul>${site.also.links.map(([name, n, url]) => `<li><a href="${esc(url)}"><span>${esc(name).replace(/[LERA](?=[AZ])/gi, '<span class="sc-open">$&</span>')}</span> <mark class="sc-mark">${n} merged</mark></a></li>`).join('')}</ul>\n    </div></div>`,
};
const render = (path, local = {}) => text(path).replace(/\{\{([^}]+)\}\}/g, (all, key) => {
  if (key.startsWith('initial:')) {
    const label = key.slice(8), c = label[0];
    return `<span class="initial">${c}${signal(c)}</span>${esc(label.slice(1))}`;
  }
  const value = key.startsWith('asset:') ? assets[key.slice(6)] : key.startsWith('hoist:') ? hoist(key.slice(6).replace('+', ''), key.endsWith('+')) : key === 'flags' ? '{{flags}}' : local[key] ?? values[key];
  if (value === undefined) throw new Error(`${path}: nothing for ${all}`);
  return value;
});
const head = (info) => render('site/head.html', {
  title: esc(info === site ? site.title : `${info.title} | Scuba Labs`),
  description: esc(info.description), url: new URL(info.path ?? '/', site.url).href,
  type: info.version ? 'article' : 'website',
  image: new URL(info === paper ? `${paper.path}share.png` : '/share.png', site.url).href,
  imageAlt: info === paper ? `${esc(one.name)} with Scuba Decide: ${right.length} decisions in source order, ${wrongs(one.said)} wrong and ${asks(one.said)} sent for review.` : 'Scuba Labs, a diver with a terminal prompt on its mask, and signal flags.',
});
const header = render('site/header.html');
const footer = (footClass) => render('site/footer.html', { footClass });
const writePage = (file, html) => {
  const symbols = [...flown].sort().map((c) => `<symbol id="flag-${c.toLowerCase()}" viewBox="0 0 8 8">${code[c].map(([t, d]) => `<path class="${t}" d="${d}"/>`).join('')}</symbol>`).join('');
  put(file, html.replace('{{flags}}', () => `<svg class="flags" aria-hidden="true">${symbols}</svg>`));
  flown.clear();
};
writePage('index.html', render('site/index.html', { head: head(site), header, navigator: render('site/mission.html'), footer: footer('sc-stop') }));
writePage('404.html', render('site/404.html'));
for (const [key, info] of Object.entries(site.pages)) {
  const study = info === paper;
  const script = study ? 'inspect.js' : info.module;
  const date = new Date(info.date).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
  const outline = [];
  const content = render(`site/${key}.html`, { date }).replace(/<h2(?: id="([^"]+)")?>([^<]+)<\/h2>/g, (_, id, label) => {
    const anchor = id ?? label.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/-$/, '');
    outline.push(`<a href="#${anchor}">${label}</a>`);
    return `<h2 id="${anchor}">${label}</h2>`;
  });
  writePage(`${info.path}index.html`, render('site/page.html', {
    head: head(info), header, footer: footer('reader-end'), heading: esc(info.title), content,
    kind: info.demo ? 'Interactive demo' : info.version ? `Research note · Recount v${info.version}` : 'Scuba Labs', isoDate: info.date, date,
    illustration: study ? `<div class="print"><p>${esc(one.name)} + Decide</p>${decisionPrint(ask)}</div>` : info === timing ? values.bloodPlot : '',
    extras: [
      info.demo ? `<link rel="stylesheet" href="${assets[`${key}.css`]}">` : '',
      script ? `<script type="module" src="${assets[script]}"></script>` : '',
    ].filter(Boolean).join('\n'),
    outline: outline.join('\n        '),
  }));
}
put(`${paper.path}share.png`, read('design-system/templates/scuba-labs/answer-or-review.png'));
put('share.png', read('design-system/templates/scuba-labs/social-card.png'));
put('robots.txt', `User-agent: *\nAllow: /\nSitemap: ${site.url}sitemap.xml\n`);
const urls = [site.url, ...Object.values(site.pages).map((info) => new URL(info.path, site.url).href)];
put('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.map((url) => `<url><loc>${url}</loc></url>`).join('')}</urlset>\n`);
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
for (const f of ['LICENSE', 'NOTICE']) put(`licenses/${f}.txt`, read(f));
for (const f of ['fonts/HostGrotesk-OFL.txt', 'fonts/MartianMono-OFL.txt', 'THIRD-PARTY.txt']) cpSync(join(root, 'design-system', f), join(out, 'licenses', f.replace('fonts/', '')));

const walk = (dir) => readdirSync(join(out, dir), { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(join(dir, e.name)) : [join(dir, e.name)]));
const files = Object.fromEntries(walk('').map((f) => f.split(sep).join('/')).sort().map((f) => [f, sha(readFileSync(join(out, f)))]));
put('release.json', JSON.stringify({ design: `${manifest.name} ${manifest.version}`, source: process.env.SOURCE_SHA ?? 'local', files }, null, 2) + '\n');
console.log(`${Object.keys(files).length + 1} files, ${sha(JSON.stringify(files)).slice(0, 16)}`);
