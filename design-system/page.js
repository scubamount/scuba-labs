// SPDX-License-Identifier: Apache-2.0
// The live page of the design. Run a web server in the root of the repository and open /design-system/.
// The shared files beside this one draw every part. tokens.json, manifest.json, flags.json and guidelines.md give the values and the sentences.
import { cells, diver } from './diver.js';
import { drip, letters } from './drip.js';
import { glow, hold, stay } from './scene.js';
import { solid } from './solid.js';
import { MORSE, bars } from './morse.js';

const $ = (q, el = document) => el.querySelector(q), $$ = (q, el = document) => [...el.querySelectorAll(q)];
const still = matchMedia('(prefers-reduced-motion: reduce)'), forced = matchMedia('(forced-colors: active)'), page = document.documentElement;
const share = (v) => Math.min(1, Math.max(0, v)), limit = (v, m) => Math.max(-m, Math.min(m, v)), round = (v, n = 3) => +v.toFixed(n);
/** Gives the first letter of a pair that would touch in capitals some room. */
const roomy = (text) => text.replace(/[ler](?=a)|k(?=\.)/gi, '<span class="sc-open">$&</span>');
const make = (html) => { const t = document.createElement('template'); t.innerHTML = html; return t.content; };

// What does not load is named on the page.
const wait = $('.wait'), file = async (name) => { try { const r = await fetch(new URL(name, import.meta.url)); if (!r.ok) throw new Error(r.status); return r; } catch (e) { wait.textContent = `${name} did not load, and this page is made of it.`; throw e; } };
const [tokens, manifest, code, book] = await Promise.all([...['tokens', 'manifest', 'flags'].map((n) => file(`${n}.json`).then((r) => r.json())), file('guidelines.md').then((r) => r.text())]);
wait.remove();

/* ---- Words and values ---- */

// Each [data-say] begins like a sentence of guidelines.md, and then says what the file says now. Without a full stop at its end it stops at the next comma, colon or cell, and gets one.
const plain = book.replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').replace(/[`*]/g, '');
const say = (text) => {
  const at = plain.indexOf(text.split(' ').slice(0, 4).join(' ')), rest = at < 0 ? '' : plain.slice(at), now = text.endsWith('.') ? rest.match(/^.*?\.(?=\s|$)/m)?.[0] : rest.slice(0, Math.max(0, rest.slice(text.length - 1).search(/[.,:|\n]/) + text.length - 1)).trim();
  if (!now) console.error(`guidelines.md does not say: ${text}`); return (now || text).replace(/[^.]$/, '$&.').replaceAll("'", '\u2019').replace(/(\d)-(?=\w)/g, '$1\u2060-\u2060').replace(/(\d) (?=px\b)/g, '$1\u00a0');
};
for (const el of $$('[data-say]')) el.textContent = say(el.textContent.trim());
// In some of them the marker lies on these words.
for (const el of $$('[data-mark]')) { const [before, after] = el.textContent.split(el.dataset.mark); if (after === undefined) console.error(`No words for the marker in: ${el.textContent}`); else el.replaceChildren(before, make(`<mark class="sc-mark"${before ? '' : ' style="margin-left:-.2em"'}>${el.dataset.mark}</mark>`), after); }
const colour = (k) => tokens.color[k].$value, { interactionMs, panelMs, revealMs, ease } = tokens.motion, projects = manifest.projects;

const told = $('.told');
/** Copies a value. What was pressed says so for a moment where its value stands, and .told says it to a screen reader. A page that is not on localhost or https has no clipboard, so there it copies from a field. */
const copy = async (el, text, name) => {
  try { await navigator.clipboard.writeText(text); } catch { const t = document.createElement('textarea'), was = document.activeElement; t.value = text; t.className = 'sr'; document.body.append(t); t.select(); document.execCommand('copy'); t.remove(); was?.focus({ preventScroll: true }); }
  const spot = $('code, span', el) ?? ($('img', el) ? document.createElement('b') : el); el.back?.(); el.style.minWidth = `${el.offsetWidth}px`; const was = spot.innerHTML; spot.textContent = 'Copied'; el.classList.add('copied');
  const timer = setTimeout(() => el.back(), 1600); el.back = () => { clearTimeout(timer); spot.innerHTML = was; el.style.minWidth = ''; el.classList.remove('copied'); el.back = null; };
  told.textContent = ''; requestAnimationFrame(() => { told.textContent = `Copied ${name}`; });
};
document.addEventListener('click', (e) => { const el = e.target.closest('[data-copy]'); if (el) copy(el, el.dataset.copy, el.dataset.name ?? el.dataset.copy); });

/* ---- Pictures ---- */

// One loop for each picture, which sleeps when nothing changes. With less motion it runs once, with a long step.
const loop = (step) => { let frame = 0, last = 0; const tick = (t) => { frame = 0; const more = step(Math.min(50, t - (last || t))); last = more ? t : 0; if (more) wake(); }, wake = () => { if (still.matches) step(1e6); else frame ||= requestAnimationFrame(tick); }; return wake; };
const near = (now, goal, ms, speed) => { const e = 1 - Math.exp(-ms / speed); let far = 0; for (const k in goal) { now[k] += (goal[k] - now[k]) * e; far += Math.abs(goal[k] - now[k]); } return far; };
/** Like cells() of the shared diver, for a cell of another size. */
const cut = (canvas, W, H, size) => { const px = devicePixelRatio || 1, cell = Math.max(1, Math.round(size * px)) / px, width = Math.max(1, Math.ceil(W / cell)), height = Math.max(1, Math.ceil(H / cell)); canvas.style.width = `${width * cell}px`; canvas.style.height = `${height * cell}px`; return { cell, width, height }; };
/** How wide a word in display type is, in em. */
const ruler = document.createElement('canvas').getContext('2d'), ems = (word, track) => { ruler.font = '750 100px "Host Grotesk"'; return Math.max(.6, ruler.measureText(word.toUpperCase()).width / 100 - track * word.length + .05); };
/** Where capitals stand in a line as high as the type: the lower and the upper edge, in em from the top. */
const stand = () => { ruler.font = '750 100px "Host Grotesk"'; const { fontBoundingBoxAscent: up, fontBoundingBoxDescent: down, actualBoundingBoxAscent: high } = ruler.measureText('H'), base = (100 + up - down) / 200; return { base, cap: base - high / 100 }; };

// At most three WebGL contexts are awake. Each kind of picture has one, and all pictures of a kind share it: what you see are copies on plain canvases.
// The last screen has two of its own, so the others sleep when it is near. A part that wakes makes itself and its pictures again.
const KINDS = { diver: (ready) => { const canvas = document.createElement('canvas'), d = diver(canvas, ready); return d && Object.assign(d, { canvas }); }, drip, solid }, parts = new Map(), scenes = new Set(), crew = []; let most = 3;
/** Notes each WebGL context that is made until the returned function is called, because drip() and solid() keep theirs to themselves. */
const real = HTMLCanvasElement.prototype.getContext, note = (list) => {
  const before = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function(type, ...o) {
    const gl = real.call(this, type, ...o); if (type !== 'webgl2' || !gl || list.some((c) => c.gl === gl)) return gl;
    const c = { gl, ext: gl.getExtension('WEBGL_lose_context'), down: false, asked: false }; list.push(c); this.addEventListener('webglcontextlost', () => { c.down = true; });
    // A canvas that is not on the page needs a new size after a real loss, or what it draws stays empty. The pictures of words went with it, so every scene measures again.
    this.addEventListener('webglcontextrestored', () => { this.width = this.width; const real = !c.asked; c.down = c.asked = false; if (real) for (const s of scenes) s.fit(); }); return gl;
  };
  return () => { HTMLCanvasElement.prototype.getContext = before; };
};
const awake = (c) => !c.gl.isContextLost(), sleep = (c) => { if (awake(c)) c.ext?.loseContext(); }, rouse = (c) => { if (c.down && !c.asked) { c.asked = true; c.ext.restoreContext(); } };
/** Puts parts to sleep that have nothing to do, until only this many are awake. One that is on its way back counts too, and one that a picture still waits for stays, or two parts would take the place from each other. */
const spare = (want) => { let n = 0; for (const c of parts.values()) if (awake(c) || c.asked) n += 1; for (const [kind, c] of parts) if (n > want && awake(c) && ![...scenes].some((s) => (s.busy || s.waits) && s.kind === kind)) { sleep(c); n -= 1; } return n <= want; };
/** What this browser cannot make. Without blocks the flat glyphs stay, and without the other two every picture stands still. */
const gone = new Set(), miss = (kind) => { if (kind === 'solid') { gone.add(kind); $('.blocks').classList.add('still'); return; } for (const k in KINDS) gone.add(k); page.classList.add('flat'); wait.textContent = 'This browser has no WebGL 2, so the pictures stand still.'; $('.poster').append(wait); };
const take = (kind) => {
  // A part that still builds its programs cannot draw, and a picture asks again in the next frame.
  let c = parts.get(kind); if (c && awake(c)) return c.part.ready ? c.part : null; if (gone.has(kind) || !spare(most - 1)) return null; if (c) { rouse(c); return null; }
  const list = [], stop = note(list); let part; try { part = KINDS[kind]((works = true) => { if (!works) miss(kind); }); } finally { stop(); } if (!part) { list.forEach(sleep); miss(kind); return null; }
  parts.set(kind, c = Object.assign(list[0], { part })); return part.ready ? part : null;
};
/** A picture that draws only while it is on screen and something changes. step(ms, part) returns true while it moves. */
const scene = (el, kind, { measure = () => { }, step, scroll = false }) => {
  const s = { kind, seen: false, busy: false, waits: false }; scenes.add(s);
  // A picture that stands still keeps its last print and needs no context. One that waits for its part asks again in the next frame.
  s.wake = loop((ms) => { if (!s.seen || forced.matches) return s.busy = s.waits = false; const part = take(s.kind); s.waits = !part && !gone.has(s.kind); if (!part) { if (still.matches && s.waits) setTimeout(s.wake, 60); return !still.matches && s.waits; } s.busy = true; return s.busy = step(ms, part) === true; });
  const fit = s.fit = () => { measure(); s.wake(); };
  new IntersectionObserver(([e]) => { s.seen = e.isIntersecting; if (s.seen) s.wake(); }).observe(el);
  new ResizeObserver(fit).observe(el); document.fonts.ready.then(fit); still.addEventListener('change', s.wake); measure();
  if (scroll) addEventListener('scroll', () => { if (s.seen) s.wake(); }, { passive: true });
  return s;
};
const onto = (canvas, source) => { if (canvas.width !== source.width || canvas.height !== source.height) { canvas.width = source.width; canvas.height = source.height; } const x = canvas.getContext('2d'); x.clearRect(0, 0, canvas.width, canvas.height); x.drawImage(source, 0, 0); };
/** How far an element has come: from 0, when it enters from below, to 1. A pinned one counts only while it stands. */
const passed = (el, hold) => { const r = el.getBoundingClientRect(); return hold && getComputedStyle(hold).position === 'sticky' ? share(-r.top / (r.height - innerHeight)) : share((innerHeight - r.top) / (innerHeight + r.height)); };
/** Calls f(p) while the element is on screen and the page scrolls. With less motion it calls f once, with the end. */
const passing = (el, f) => { let seen = false; const run = () => f(still.matches ? 1 : passed(el)); new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) run(); }).observe(el); addEventListener('scroll', () => { if (seen && !still.matches) run(); }, { passive: true }); };
/** The scroll moves a control until somebody takes it. */
const guide = (el, input, at, show) => { let held = still.matches; for (const t of ['pointerdown', 'keydown']) input.addEventListener(t, (e) => { if (e.key !== 'Tab') held = true; }); passing(el, (p) => { if (held) return; input.value = at(p); show(); }); input.addEventListener('input', show); show(); };

/* ---- Signal flags ---- */

const flag = (c) => `<svg viewBox="0 0 8 8"${c === 'I' ? ' class="i"' : ''} aria-hidden="true"><use href="#flag-${c.toLowerCase()}"/></svg>`, spelled = (word) => [...word.toUpperCase()].filter((c) => code.flags[c]);
// A flag without a slope has exact edges, so no line shows where two parts of one colour meet.
document.body.prepend(make(`<svg class="symbols" aria-hidden="true">${Object.entries(code.flags).map(([c, parts]) => `<symbol id="flag-${c.toLowerCase()}" viewBox="0 0 8 8"${parts.every(([, d]) => /^[Mhvz\d.\s-]+$/.test(d)) ? ' shape-rendering="crispEdges"' : ''}>${parts.map(([tone, d]) => `<path class="${tone}" d="${d}"/>`).join('')}</symbol>`).join('')}</svg>`));

/* ---- The name down the edge, in two hoists: each flag leads to a part ---- */

{
  const PARTS = ['Colour', 'Type', 'Print', 'Diver', 'Flags', 'Drip', 'Marks', 'Blocks', 'Motion', 'Layout', 'Rules'], mast = $('.mast'), words = 'Flame Carbon'.split(' ').map(spelled); let i = 0;
  mast.append(make(words.map((word, x) => word.map((c, y) => `<a href="#${PARTS[i].toLowerCase()}" style="grid-area:${y + 1}/${x + 1};--x:${x};--y:${y}"><span><b>${roomy(PARTS[i++])}</b></span>${flag(c)}</a>`).join('')).join('') + `<a href="#end" style="grid-area:7/1/auto/3;--x:0;--y:6"><span><b>${roomy('The last screen')}</b></span><img src="icons/scuba-labs/badge-light.svg" alt=""></a>`));
  const stops = new Map($$('a', mast).map((a) => [$(a.hash), a])), here = new IntersectionObserver((list) => { for (const e of list) if (e.isIntersecting) stops.get(e.target).setAttribute('aria-current', 'true'); else stops.get(e.target).removeAttribute('aria-current'); }, { rootMargin: '-50% 0px -50% 0px' });
  for (const part of stops.keys()) here.observe(part);
}

/* ---- The poster: lines gather into the letters, hang from their feet, and the scroll pulls them down ---- */

{
  const poster = $('.poster'), pour = $('.pour'), beats = $$('h1 .beat'), tint = [colour('text'), colour('accent')], now = { melt: still.matches ? 0 : 1, hang: 1, reach: 0, fall: 0, run: 0 }, layer = document.createElement('canvas'), lay = (d, picture, o) => { d.draw(layer, picture, o); pour.getContext('2d').drawImage(layer, 0, 0); }; let whole, feet, size;
  const measure = () => {
    const tail = parseFloat(getComputedStyle(poster).getPropertyValue('--tail')), { cell: k } = cells(pour, poster.clientWidth, poster.clientHeight + tail), box = pour.getBoundingClientRect(), both = beats.map((b, i) => letters(b, pour, k, { colour: tint[i] })); whole = both[0]; whole.getContext('2d').setTransform(1, 0, 0, 1, 0, 0); whole.getContext('2d').drawImage(both[1], 0, 0);
    feet = beats.map((b, i) => letters(b, pour, k, { foot: .07, colour: tint[i] })); // The lines end above the title of the next part.
    size = { width: whole.width, height: whole.height, stop: Math.max(0, Math.round((box.bottom - $('.colour h2').getBoundingClientRect().top) / k) + 4), drops: beats.map((b) => Math.round((box.bottom - b.getBoundingClientRect().bottom) / k)) };
  };
  scene(pour, 'drip', {
    measure, scroll: true, step: (ms, d) => {
      const { width, height, stop, drops } = size, p = still.matches ? 0 : share(scrollY / poster.offsetHeight), gather = now.melt > .02, far = near(now, { melt: 0, hang: 0, reach: share(p * 1.5), fall: share((p - .56) / .4), run: p * 220 }, ms, gather ? 190 : 120), o = { width, height, stop, only: 2, fall: now.fall, run: now.run };
      poster.classList.toggle('gather', gather);
      // First the letters come down from the top, and long lines hang from their feet. Then the lines draw in.
      if (gather) d.draw(pour, whole, { width, height, melt: now.melt, only: 1 }); else Object.assign(pour, { width, height });
      lay(d, feet[1], { ...o, reach: Math.max(now.reach, now.hang), bleed: .5, cover: .55, rest: .2, drop: drops[1] });
      // The first beat runs over the second, so it is drawn on top.
      lay(d, feet[0], { ...o, reach: Math.max(now.reach, now.hang), bleed: .34, cover: .2, rest: .05, drop: drops[0] });
      return gather || far > .002;
    }
  });
}

/* ---- Colour ---- */

{
  const box = $('.colour'), line = $('.line', box), ground = line.textContent, NAME = { canvas: 'Canvas', surface: 'Surface', tile: 'Tile', text: 'Text', secondary: 'Secondary', accent: 'Flame', onAccent: 'On Flame', divider: 'Divider', rule: 'Rule', carbon: 'Carbon' };
  const roles = Object.fromEntries([...book.matchAll(/^\| ([\w ]+) \| `(#[0-9A-F]{6})` \| (.+?) \|$/gm)].map(([, name, value, use]) => [name, { value, use }]));
  for (const b of $$('[data-role]', box)) { const name = NAME[b.dataset.role], value = colour(b.dataset.role); if (roles[name]?.value !== value) console.error(`guidelines.md and tokens.json differ in ${name}`); b.append(make(` <code>${value}</code>`)); b.dataset.copy = value; b.dataset.name = `${name}, ${value}`; b.use = roles[name]?.use; }
  // The line under the title says what the field under the pointer is for.
  for (const [on, off] of [['pointerover', 'pointerout'], ['focusin', 'focusout']]) { box.addEventListener(on, (e) => { const b = e.target.closest('[data-role]'); if (b) line.textContent = `${NAME[b.dataset.role]}: ${b.use[0].toLowerCase()}${b.use.slice(1)}.`.replace('flame', 'Flame'); }); box.addEventListener(off, () => { line.textContent = ground; }); }
  const light = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4)).reduce((s, c, i) => s + c * [.2126, .7152, .0722][i], 0);
  const ratio = (a, b) => { const [x, y] = [light(colour(a)), light(colour(b))].sort((p, q) => q - p); return ((x + .05) / (y + .05)).toFixed(1); };
  // Flame on carbon is for large type only, so its label is white.
  $('.pairs', box).append(make(['canvas', 'surface', 'tile'].flatMap((b) => ['text', 'secondary', 'accent'].map((a) => [a, b])).concat([['text', 'carbon'], ['accent', 'carbon'], ['onAccent', 'accent']]).map(([a, b]) => { const r = ratio(a, b), large = r < 4.5; return `<li style="background:${colour(b)};color:${colour(a)}"><b>${r}</b><span${large ? ` style="color:${colour('text')}"` : ''}>${NAME[a]}${a === 'onAccent' ? '' : ` on ${b}`}${large ? ', large' : ''}</span></li>`; }).join('')));
  const fields = $$('.fields li', box).reverse(); passing($('.fields', box), (p) => fields.forEach((f, i) => f.style.setProperty('--p', share((p - .1 - i * .025) / .22))));
}

/* ---- Type ---- */

{
  const box = $('.type'), line = plain.split('\n').find((l) => l.startsWith(`- ${tokens.typography.sans} `)) ?? '', uses = [...line.matchAll(/(\d{3}) for ([^,.]+)/g)].map(([, weight, use]) => [weight, use]).sort();
  const { sans, mono, display, section, body, label } = tokens.typography, small = matchMedia(`(max-width:${display.sizeSmall.maxWidth}px)`), short = (v) => `${v}`.replace(/^0\./, '.'), capitals = `;letter-spacing:${display.letterSpacing};text-transform:uppercase`;
  // Weight, size and line of each role, as in the font property. A small window has a smaller display size.
  const roles = () => { $('.values', box).replaceChildren(make([['Display', display.weight, small.matches ? display.sizeSmall.size : display.size, display, sans, capitals], ['Section', section.weight, section.size, section, sans, capitals], ['Body', body.weight, `${body.size}px`, body, sans, ''], ['Label', plain.match(/Martian Mono (\d{3})/)?.[1], `${label.size}px`, label, mono, '']].map(([name, w, size, { lineHeight }, font, more]) => { const v = `${w} ${size}/${short(lineHeight)}`; return `<li><button type="button" data-copy='font:${v} "${font}"${more}' data-name="${name}"><span>${name}</span> <code>${v}</code></button></li>`; }).join('') + `<li><button type="button" data-copy="letter-spacing:${display.letterSpacing}" data-name="the tracking"><span>Tracking</span> <code>${display.letterSpacing}</code></button></li>`)); };
  roles(); small.addEventListener('change', roles);
  $('.weights', box).append(make(uses.map(([weight, use]) => `<li style="font-weight:${weight}"><b>${weight}</b><span>${use}</span></li>`).join('')));
  $('.touch', box).append(make(['LA', 'EA', 'RA', 'K.'].map(([a, b]) => `<span><span class="sc-open">${a}</span><i></i>${b}</span>`).join(' ')));
  $('.labels', box).append(make(['1280 by 640', `${interactionMs} ms`, 'EXPERIMENTAL', 'node scripts/vendor.mjs ../scubadive', colour('accent'), 'SHA-256', ease, `${tokens.shape.hitMin} px`, tokens.version].map((t) => `<span>${t}</span>`).join(' ')));
}

/* ---- One project at a time: a choice in one place counts everywhere ---- */

// Some glyphs have a form of their own for a print.
const follow = new Set(), printed = (p) => p.print ?? p.geometry, symbol = (p) => (p.id === 'scuba-labs' ? '' : printed(p)); let chosen = projects.find((p) => p.id === 'scubadive');
const choose = (id) => { if (id === chosen.id) return; chosen = projects.find((p) => p.id === id); for (const f of follow) f(chosen); };
const picker = (el, label) => {
  el.append(make(projects.map((p) => `<label><input type="radio" name="${el.dataset.pick}" value="${p.id}"${p === chosen ? ' checked' : ''}>${label(p)}</label>`).join('')));
  el.addEventListener('change', (e) => choose(e.target.value)); follow.add((p) => { $(`[value="${p.id}"]`, el).checked = true; });
  el.addEventListener('pointerover', (e) => { const l = e.pointerType !== 'touch' && e.target.closest('label'); if (l) choose($('input', l).value); });
};
/** The shared diver wears one symbol at a time. */
const wear = (d) => { const g = symbol(chosen); if (d.worn !== g) { d.sign(g); d.worn = g; } return d; };
const strokes = (d) => d.match(/M[^M]+/g).map((s) => `<path pathLength="1" d="${s}"/>`).join('');

/* ---- The print: one figure in two sizes of cell ---- */

{
  const sheet = $('.sheet'), pair = $$('canvas', sheet), split = $('.split', sheet), quiet = $('.switch input', sheet), over = $('.over', sheet), line = () => sheet.style.setProperty('--at', `${split.value / 100 * sheet.clientWidth}px`); let size;
  const measure = () => { const W = sheet.clientWidth, H = sheet.clientHeight, cuts = pair.map((canvas, i) => cut(canvas, W, H, i + 2)), zoom = Math.min(1.92, W / H * (W < 700 ? 2.3 : 1.42)), top = sheet.getBoundingClientRect().top, r = over.getBoundingClientRect(); size = { cuts, zoom, at: [.5, .605 - .06 * zoom], hush: [0, H - (r.top - top), Math.max(...$$('.over > *, .switch', sheet).map((el) => { const t = document.createRange(); t.selectNodeContents(el); return t.getBoundingClientRect().right; })) - sheet.getBoundingClientRect().left + 20] }; sheet.style.setProperty('--low', `${H - (r.top - top)}px`); line(); };
  const s = scene(sheet, 'diver', { measure, step: (ms, d) => { pair.forEach((canvas, i) => { const { cell, width, height } = size.cuts[i]; wear(d).draw({ yaw: .24, pitch: .03, melt: 0, blocks: 0, zoom: size.zoom, at: size.at, width, height, hush: quiet.checked ? size.hush.map((v) => Math.round(v / cell)) : [0, 0] }); onto(canvas, d.canvas); }); } });
  quiet.addEventListener('change', s.wake); follow.add(s.wake); guide(sheet, split, (p) => 12 + 76 * p, line);
}

/* ---- The order of the dots: the shared drip prints flat steps of light, and the square shows which cell comes next ---- */

{
  const box = $('.dots'), ramp = $('.ramp', box), canvas = $('canvas', ramp), tone = $('input', ramp), out = $('.percent', box), order = $('.order', box), grey = document.createElement('canvas');
  const rank = (x, y) => { const a = x ^ y; let v = 0; for (let i = 0; i < 3; i++) v |= (((a >> i) & 1) << (5 - 2 * i)) | (((y >> i) & 1) << (4 - 2 * i)); return v; };
  order.append(make(Array.from({ length: 64 }, (_, i) => rank(i % 8, 7 - (i >> 3))).map((n) => `<i style="--n:${n}">${n + 1}</i>`).join('')));
  const show = () => { const n = +tone.value; for (const el of order.children) el.classList.toggle('on', +el.style.getPropertyValue('--n') < n); out.textContent = `${Math.round(n / .64)}%`; ramp.style.setProperty('--at', `${n / .64}%`); };
  let size;
  // The lowest two rows of a picture are always lines, so they lie below the box.
  scene(ramp, 'drip', {
    measure: () => { size = cut(canvas, ramp.clientWidth, ramp.clientHeight + 16, 8); }, step: (ms, d) => {
      const { width, height } = size, steps = Math.ceil(width / 8), x = grey.getContext('2d'); grey.width = width; grey.height = height;
      for (let i = 0; i < steps; i++) { const l = Math.round(255 * i / (steps - 1)); x.fillStyle = `rgb(${l},${l},${l})`; x.fillRect(i * 8, 0, 8, height); }
      d.draw(canvas, grey, { width, height, tone: 1, live: true, bleed: 0, drop: 0 });
    }
  });
  guide(order, tone, (p) => Math.round(64 * share(p * 1.5 - .35)), show);
  const NAME = { w: 'White', f: 'Flame', s: 'Carbon', g: 'Grey', k: 'Ink' };
  $('.tones', box).append(make(Object.entries(code.tones).map(([k, v]) => `<li><button type="button" class="${'sk'.includes(k) ? '' : 'pale'}" style="background:${v}" data-copy="${v}" data-name="${NAME[k]}, ${v}"><b>${NAME[k]}</b> <code>${v}</code></button></li>`).join('')));
}

/* ---- The diver: the mask takes the chosen project, and the head follows the pointer or the name that has the focus ---- */

{
  const box = $('.diver'), figure = $('.figure', box), canvas = $('canvas', box), names = $('.names', box), title = $('h2', box), rest = { yaw: .3, pitch: .02 }, look = { ...rest }, now = { ...rest, slip: 0 }; let size, seed = 1;
  picker(names, (p) => `<span>${roomy(p.name)}</span>`);
  // Where the names lie, or on a phone the title, the print steps back, and only as far as the words reach.
  const measure = () => { const W = figure.clientWidth, H = figure.clientHeight, wide = W > 700, { cell: c, ...print } = cells(canvas, W, H), zoom = wide ? Math.min(2.45, Math.max(1.5, W / H * 1.46)) : 1.9, { bottom: low, left } = canvas.getBoundingClientRect(), r = (wide ? names : title).getBoundingClientRect(); size = { ...print, zoom, at: wide ? [W > H ? .738 : .66, (W > H ? .575 : .49) - .06 * zoom] : [.5, .64 - .06 * zoom], hush: [0, Math.round((low - r.top) / c) + 4, Math.round((r.right - left) / c) + 6] }; };
  const s = scene(box, 'diver', {
    measure, step: (ms, d) => {
      const far = near(now, look, ms, 130); now.slip = Math.max(0, now.slip - ms / panelMs);
      // A head that turns to the right moves to the left, so the project's glyph stays clear of the flags.
      wear(d).draw({ ...size, ...now, at: [size.at[0] + Math.min(0, now.yaw) * .16, size.at[1]], seed, melt: 0 }); onto(canvas, d.canvas); return far > .002 || now.slip > 0;
    }
  });
  const aim = (x, y) => { const r = box.getBoundingClientRect(); look.yaw = limit((r.left + r.width * size.at[0] - x) / innerWidth * 1.15, .62); look.pitch = limit((y - r.top - r.height * .36) / innerHeight * .5, .3); s.wake(); };
  box.addEventListener('pointermove', (e) => { if (e.pointerType !== 'touch' && !still.matches) aim(e.clientX, e.clientY); }, { passive: true });
  box.addEventListener('pointerleave', () => { Object.assign(look, rest); s.wake(); });
  names.addEventListener('focusin', (e) => { if (still.matches || !e.target.matches(':focus-visible')) return; const r = e.target.parentElement.getBoundingClientRect(); aim(r.left + r.width / 2, r.top + r.height / 2); });
  follow.add(() => { now.slip = still.matches ? 0 : 1; seed += 1.7; s.wake(); });
}

/* ---- Flags and Morse: one word in every form ---- */

{
  const pressed = (el) => { el.classList.add('done'); clearTimeout(el.timer); el.timer = setTimeout(() => el.classList.remove('done'), 280); };
  const dash = (c) => {
    const { width, path } = bars(c);
    return `<svg class="dash" viewBox="0 0 ${width} 2" preserveAspectRatio="none" style="--n:${width}" aria-hidden="true"><path d="${path}"/></svg>`;
  };
  const box = $('.flags'), input = $('.word input', box), keys = $('.keys', box), hoist = $('.hoist', box), tape = $('.tape', box), spell = $('.spell', box), wall = $('.morse', box), svg = $('.sc-button', box); let last = [];
  keys.append(make(Object.keys(code.flags).map((c) => `<button type="button" data-c="${c}">${flag(c)}<b>${c}</b>${dash(c)}</button>`).join('')));
  const fit = () => input.style.setProperty('--fit', `${input.clientWidth / ems(input.value, .02)}px`);
  const show = () => {
    // A name of more than ten letters hangs as two hoists. Only the flags that have changed are run up.
    fit(); const word = spelled(input.value), words = input.value.trim().split(/\s+/).map(spelled), row = word.map(flag).join(''), hang = word.length < 11 ? [word] : words.length > 1 ? [words[0], words.slice(1).flat()] : [word.slice(0, Math.ceil(word.length / 2)), word.slice(Math.ceil(word.length / 2))];
    tape.style.setProperty('--n', word.length); hoist.style.setProperty('--rows', Math.max(5, ...hang.map((w) => w.length))); hoist.replaceChildren(make(hang.map((w) => `<div>${w.map(flag).join('')}</div>`).join(''))); tape.replaceChildren(make(row));
    spell.style.setProperty('--n', Math.max(5, word.length)); spell.setAttribute('aria-label', word.length ? `${word.join('')} in signal flags and in Morse` : 'No flags'); spell.replaceChildren(make(word.map((c, i) => `<span${c === last[i] ? '' : ' class="new"'}>${flag(c)}<b>${c}</b>${dash(c)}</span>`).join(''))); last = word;
    svg.disabled = !word.length; svg.dataset.copy = `<svg xmlns="http://www.w3.org/2000/svg" width="${word.length * 8}" height="8" viewBox="0 0 ${word.length * 8} 8">${word.map((c, i) => `<g transform="translate(${i * 8} 0)">${code.flags[c].map(([tone, d]) => `<path fill="${code.tones[tone]}" d="${d}"/>`).join('')}</g>`).join('')}</svg>`;
  };
  input.addEventListener('input', (e) => { const key = code.flags[e.data?.toUpperCase()] && $(`[data-c="${e.data.toUpperCase()}"]`, keys); if (key) pressed(key); show(); });
  // The word in the field is an example, so the first flag that somebody presses begins a new one.
  let own = false; input.addEventListener('input', () => { own = true; });
  keys.addEventListener('click', (e) => { const k = e.target.closest('button'); if (!k) return; input.value = ((own ? input.value : '') + k.dataset.c).slice(-input.maxLength); own = true; pressed(k); show(); });
  input.addEventListener('click', () => input.select(), { once: true });
  show(); new ResizeObserver(fit).observe(input.parentElement); document.fonts.ready.then(fit);
  // Strokes sit under the actual ink, even when the word starts with a quote or a family name.
  const initial = $('.initial'), field = $('#initial-name'), proof = $('.typecase'), imprint = $('.imprint');
  const signal = $('.telegraph'), key = $('#key-letter'), trace = $('.trace'), save = $('.send [data-name]');
  let letter, sweep;
  const compose = () => {
    const name = field.value.toUpperCase(), start = name.search(/[A-Z]/);
    const offset = name.slice(start).match(/^SCUBA\s+(?=[A-Z])/)?.[0].length ?? 0;
    const at = start + offset, c = name[at], width = c ? bars(c).width : 0;
    const beside = proof.dataset.place === 'beside' && c;
    const indent = beside ? width * .075 + .14 : 0;
    const span = ems(name, .035) + indent;
    proof.style.setProperty('--fit', `${99 / span}cqi`);
    proof.style.setProperty('--indent', `${indent}em`);
    if (c) {
      const glyph = ruler.measureText(c), before = ruler.measureText(name.slice(0, at)).width / 100 - at * .035;
      const ink = (glyph.actualBoundingBoxRight + glyph.actualBoundingBoxLeft) / 100;
      proof.style.setProperty('--left', `${before - glyph.actualBoundingBoxLeft / 100}em`);
      proof.style.setProperty('--unit', `${Math.min(.075, ink / width)}em`);
    }
    if (letter === c && key.textContent) return;
    letter = c;
    sweep?.cancel();
    save.back?.();
    save.disabled = trace.disabled = !c;
    if (!c) {
      imprint.replaceChildren(); signal.replaceChildren(); delete save.dataset.copy;
      key.textContent = 'Type a letter from A to Z.';
      return;
    }
    const { path } = bars(c);
    const image = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} 2" width="${width * 8}" height="16" fill="${colour('accent')}" aria-hidden="true"><path d="${path}"/></svg>`;
    save.dataset.copy = image;
    imprint.replaceChildren(make(image));
    signal.replaceChildren(make(image));
    key.textContent = `${c}: ${[...MORSE[c]].map((s) => s === '.' ? 'dot' : 'dash').join(' ')}`;
  };
  field.addEventListener('input', compose);
  field.addEventListener('click', () => field.select(), { once: true });
  $('.placement', initial).addEventListener('change', (e) => { proof.dataset.place = e.target.value; compose(); });
  trace.addEventListener('click', () => {
    if (still.matches) return;
    sweep?.cancel();
    sweep = signal.firstElementChild.animate({ clipPath: ['inset(0 100% 0 0)', 'inset(0)'] }, { duration: bars(letter).width * interactionMs });
  });
  still.addEventListener('change', () => sweep?.cancel());
  compose(); document.fonts.ready.then(compose);
  for (const link of $$('.signals a')) link.prepend(make(dash(link.textContent[0])));
  // The wall says the line of the family, one word in a row, and every row is as wide as the page.
  const line = projects[0].label; wall.setAttribute('aria-label', `${line}, in Morse`); let i = 0;
  wall.append(make(line.toUpperCase().split(/[^A-Z]+/).filter(Boolean).map((w) => `<p>${[...w].map((c) => `<span style="--n:${bars(c).width};--i:${i++}">${dash(c)}<b>${c}</b></span>`).join('<i></i>')}</p>`).join('')));
  new IntersectionObserver(([e], me) => { if (e.isIntersecting) { wall.classList.add('sent'); me.disconnect(); } }, { rootMargin: '0px 0px -12% 0px' }).observe(wall);
}

/* ---- The drip: a thing hangs over a word, and its lines run over the letters ---- */

{
  const box = $('.drip .track'), hold = $('.hold', box), stage = $('.stage', box), [back, front] = $$('canvas', stage), title = $('h2', stage), from = $('.from', stage), source = $('.source', stage), word = $('.word input', stage), pull = $('.pull', stage), out = $('.code code', box), button = $('.code .sc-button', box), scrolls = $('.switch input', box), poses = $$('[data-pose]', box);
  let pose = null;
  // REST: how far the lines hang before the scroll pulls them. Each letter of the word stays clear by half or more.
  const RANGE = { melt: 1, reach: 1, fall: 1, bleed: 1, drop: 240 }, REST = { Diver: .42, Letters: .36, Sun: .22, Screen: 0 }, now = { melt: .3, reach: .62, fall: 0, bleed: .6, drop: 170, run: 40 }, card = new Image(); let kind = 'Diver', size, thing;
  from.append(make(['Diver', 'Letters', 'Sun', 'Screen'].map((n) => `<label><input type="radio" name="from" value="${n}"${n === kind ? ' checked' : ''}><span>${n}</span></label>`).join('')));
  pull.append(make(Object.entries(RANGE).map(([k, max]) => `<label><input type="range" name="${k}" min="0" max="${max}" step="${max > 1 ? 1 : .01}" value="${now[k]}" aria-orientation="vertical" aria-label="${k}"><span aria-hidden="true"><b>${k}</b><output></output></span></label>`).join('')));
  const sliders = Object.fromEntries($$('input', pull).map((el) => [el.name, el]));
  const measure = () => {
    const W = stage.clientWidth, H = stage.clientHeight, { cell: c, ...cut } = cells(back, W, H), s = stage.getBoundingClientRect(), at = (el) => { const r = el.getBoundingClientRect(); return { left: r.left - s.left, right: r.right - s.left, bottom: r.bottom - s.top }; }; cells(front, W, H);
    // The thing hangs between the title and the lines. Where that is too narrow, it hangs below both, and the word stands lower. Under each line stand its name and its value.
    const free = [Math.max(at(title).right, at(from).right) + 16, at(pull).left - 16], beside = W > H && free[1] - free[0] > 230, x = Math.round(at(from).left), low = at(pull).bottom + 44, letter = kind === 'Letters';
    // The word is as large as the stage allows, and it stands on whole pixels, so the copied code has the same numbers.
    const { base, cap } = stand(), fit = Math.floor(Math.min((W - x - 24) / Math.max(ems(source.textContent, .045) + .05, 2.1), H * .36)), y = Math.round(beside ? Math.max(H * .44, low - cap * fit) : letter ? Math.max(H * .44, at(from).bottom + 8) : H * .84 - base * fit);
    for (const [k, v] of Object.entries({ x, y, fit })) stage.style.setProperty(`--${k}`, `${v}px`); stage.classList.toggle('stacked', !beside);
    const top = beside ? 20 : Math.max(low, at(from).bottom) + 8, under = y + cap * fit - (kind === 'Diver' ? 30 : 16), [l, r] = beside ? free : [x, W - x], wide = r - l, tall = under - top;
    const mask = Math.min(wide, beside ? (tall - H * .03) / .664 : tall / .84) / c, sun = Math.round(Math.min(wide, tall) / 2 / c), w = 2 * Math.floor(Math.min(wide, tall * 2) / 2 / c);
    // The diver's lines hang in his tail, which reaches from the mask to the lower edge. For the other pictures that length is the drop.
    const tail = Math.round(cut.height - under / c) + 3, last = sliders.drop; last.max = RANGE.drop = kind === 'Diver' ? tail : 240; now.drop = Math.min(now.drop, RANGE.drop); last.setAttribute('aria-label', $('b', last.parentElement).textContent = kind === 'Diver' ? 'tail' : 'drop');
    size = { ...cut, c, H, x, y, fit, tail, bleed: W < 700 ? .9 : .6, mid: (l + r) / 2 / c, under: under / c, mask, sun, card: [w, w / 2], hush: [cut.height - Math.round((y + base * fit) / c) - 3, cut.height - Math.round((y + cap * fit) / c) - 1, Math.round(at(source).right / c) + 5] };
    if (pose) Object.assign(now, frame(+pose.dataset.pose));
    thing = SOURCES[kind].make?.(); show();
  };
  const q = (v) => `'${v}'`, list = (o) => Object.entries(o).map(([k, v]) => { const t = ['width', 'height'].includes(k) ? k : `${k}: ${JSON.stringify(v).replaceAll(',', ', ')}`; return k in RANGE || k === 'tail' ? `<b>${t}</b>` : t; }).join(', ');
  const pictured = (o) => ({ width: size.width, height: size.height, at: [Math.round(size.mid - thing.width / 2), Math.round(size.under - thing.height)], ...o });
  // What each source needs, what it draws, and the same as code. Both take their numbers from options(), so they cannot differ.
  const SOURCES = {
    Diver: {
      // The head looks a little to the left, so the mask lies a little to the left of the place where he stands.
      options: (o) => { const { width, height, mask, mid, under } = size, tail = Math.min(Math.round(now.drop), size.tail), H = height - tail, zoom = round(mask / .404 / H); return { width, height, melt: round(now.melt, 2), ...o, tail, run: Math.round(now.run), at: [round((mid + mask * .067) / width), round(1 - (under - mask * .332) / H - .1028 * zoom)], zoom, yaw: .16, pitch: .02 }; },
      draw: (d, o) => { wear(d); d.draw({ ...o, only: 2, cover: 0 }); onto(front, d.canvas); d.draw({ ...o, bleed: 0, hush: size.hush }); onto(back, d.canvas); },
      load: `import { cells, diver } from './diver.js';`, maker: 'await new Promise((ready) => { const d = diver(back, () => ready(d)); })',
      code: (o) => [`const o = { ${list(o)} };`, `d.sign(${q(symbol(chosen))});`, `d.draw({ ...o, only: 2, cover: 0 }); front.getContext('2d').drawImage(back, 0, 0);`, `d.draw({ ...o, bleed: 0, hush: [${size.hush.join(', ')}] });`],
    },
    Letters: {
      make: () => letters(source, front, size.c, { foot: .07, colour: colour('text') }), options: (o) => ({ width: size.width, height: size.height, ...o, drop: Math.round(now.drop), only: 2 }),
      draw: (d, o) => d.draw(front, thing, o), load: `import { cells } from './diver.js'; import { drip, letters } from './drip.js';`, maker: 'drip()',
      code: (o) => [`const feet = letters(h2, front, cell, { foot: .07, colour: ${q(colour('text'))} });`, `d.draw(front, feet, { ${list(o)} });`],
    },
    Sun: {
      make: () => { const r = size.sun, c = Object.assign(document.createElement('canvas'), { width: 2 * r, height: 2 * r }), x = c.getContext('2d'); x.fillStyle = colour('accent'); x.arc(r, r, r, 0, 7); x.fill(); return c; }, options: (o) => pictured({ ...o, drop: Math.round(now.drop) }),
      draw: (d, o) => { d.draw(back, thing, { ...o, only: 1 }); d.draw(front, thing, { ...o, only: 2 }); }, load: `import { cells } from './diver.js'; import { drip } from './drip.js';`, maker: 'drip()',
      code: (o) => { const r = size.sun; return [`const sun = Object.assign(document.createElement('canvas'), { width: ${2 * r}, height: ${2 * r} }), x = sun.getContext('2d'); x.fillStyle = ${q(colour('accent'))}; x.arc(${r}, ${r}, ${r}, 0, 7); x.fill();`, `const o = { ${list(o)} };`, `d.draw(back, sun, { ...o, only: 1 }); d.draw(front, sun, { ...o, only: 2 });`]; },
    },
    Screen: {
      make: () => { const [w, h] = size.card, c = Object.assign(document.createElement('canvas'), { width: w, height: h }), src = `templates/${chosen.id}/social-card.png`; if (!card.src.endsWith(src)) card.src = src; if (card.complete && card.naturalWidth) { const x = c.getContext('2d'); x.drawImage(card, 0, 0, w, h); x.clearRect(0, 0, w / 2, h / 4); } return c; }, options: (o) => pictured({ ...o, drop: Math.round(now.drop), rest: .12, heat: .4 }),
      draw: (d, o) => { d.draw(back, thing, { ...o, only: 1 }); d.draw(front, thing, { ...o, only: 2 }); }, load: `import { cells } from './diver.js'; import { drip } from './drip.js';`, maker: 'drip()',
      code: (o) => { const [w, h] = size.card; return [`const image = new Image(); image.src = 'templates/${chosen.id}/social-card.png'; await image.decode();`, `const card = Object.assign(document.createElement('canvas'), { width: ${w}, height: ${h} }), x = card.getContext('2d'); x.drawImage(image, 0, 0, ${w}, ${h}); x.clearRect(0, 0, ${w / 2}, ${h / 4});`, `const o = { ${list(o)} };`, `d.draw(back, card, { ...o, only: 1 }); d.draw(front, card, { ...o, only: 2 });`]; },
    },
  };
  const options = () => SOURCES[kind].options({ reach: round(now.reach, 2), fall: round(now.fall, 2), bleed: round(now.bleed, 2) });
  /** Writes down what the stage shows. The button copies it with everything that it needs, so it runs in an empty page beside the shared files. */
  const show = () => {
    for (const k in RANGE) { const el = sliders[k]; el.value = now[k]; el.parentElement.style.setProperty('--v', now[k] / RANGE[k]); $('output', el.parentElement).textContent = RANGE[k] > 1 ? Math.round(now[k]) : now[k].toFixed(2); }
    const S = SOURCES[kind], lines = S.code(options()), layer = '<canvas aria-hidden="true" style="position:absolute;left:0;top:0;image-rendering:pixelated;pointer-events:none"></canvas>', one = kind === 'Letters';
    out.replaceChildren(make([S.load, ...lines].join('\n')));
    button.dataset.name = 'the code, with all that it needs'; button.dataset.copy = ['<link rel="stylesheet" href="tokens.css">', '<link rel="stylesheet" href="base.css">', `<section class="run" style="position:relative;height:${size.H}px;overflow:hidden">`, ...(one ? [] : [layer]), `<h2 class="sc-display" style="position:absolute;left:${size.x}px;top:${size.y}px;margin:0;font-size:${size.fit}px;line-height:1;white-space:pre">${source.innerHTML}</h2>`, layer, '</section>', '<script type="module">', S.load,
      `const box = document.querySelector('.run'), ${one ? "h2 = box.querySelector('h2'), front = box.querySelector('canvas')" : "[back, front] = box.querySelectorAll('canvas')"};`, ...(one ? [`await document.fonts.load('750 1em "Host Grotesk"');`, 'const { cell, width, height } = cells(front, box.clientWidth, box.clientHeight), d = drip();'] : [`const { width, height } = cells(back, box.clientWidth, box.clientHeight), d = ${S.maker};`, 'Object.assign(front, cells(front, box.clientWidth, box.clientHeight));']), ...lines.map((l) => l.replace(/<\/?b>/g, '')), '</script>', ''].join('\n');
  };
  const frame = (p) => {
    const on = share(p / .5), off = share((p - .66) / .28), rest = REST[kind];
    return { melt: (.3 + .5 * on) * (1 - off), reach: rest + (1 - rest) * on, fall: off, bleed: size.bleed, drop: kind === 'Diver' ? size.tail : 170, run: p * 260 };
  };
  const s = scene(stage, 'diver', {
    measure, step: (ms, d) => {
      const far = scrolls.checked ? near(now, frame(passed(box, hold)), ms, 110) : 0;
      show(); if (kind === 'Letters' && back.width) back.width = 0; SOURCES[kind].draw(d, options()); return far > .004;
    }
  });
  const again = () => { measure(); s.wake(); }, spell = () => { source.replaceChildren(make(roomy((word.value || ' ').replaceAll('&', '&amp;').replaceAll('<', '&lt;')))); again(); };
  word.addEventListener('input', spell); word.addEventListener('click', () => word.select(), { once: true }); card.addEventListener('load', () => { if (kind === 'Screen') again(); });
  const use = (n) => { kind = stage.dataset.from = n; s.kind = kind === 'Diver' ? 'diver' : 'drip'; sliders.melt.parentElement.hidden = kind !== 'Diver'; again(); };
  from.addEventListener('change', (e) => use(e.target.value));
  const select = (next) => {
    if (pose) pose.setAttribute('aria-pressed', 'false');
    pose = next;
    if (pose) { pose.setAttribute('aria-pressed', 'true'); Object.assign(now, frame(+pose.dataset.pose)); }
  };
  const manual = () => { scrolls.checked = false; if (pose) select(null); };
  for (const el of poses) el.addEventListener('click', () => { scrolls.checked = false; select(el); show(); s.wake(); });
  pull.addEventListener('input', (e) => { manual(); now[e.target.name] = +e.target.value; s.wake(); });
  // Down makes a line longer, in every browser.
  pull.addEventListener('keydown', (e) => { const way = { ArrowDown: 1, ArrowUp: -1 }[e.key]; if (!way) return; e.preventDefault(); const el = e.target; el.value = +el.value + way * el.max / 40; el.dispatchEvent(new Event('input', { bubbles: true })); });
  // The lines can also be pulled on the picture itself.
  stage.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'touch' || e.button || e.target.closest('label, input, fieldset')) return; e.preventDefault(); const y = e.clientY, from = now.reach; stage.setPointerCapture(e.pointerId);
    const move = (m) => { manual(); now.reach = share(from + (m.clientY - y) / stage.clientHeight * 1.6); s.wake(); }; stage.addEventListener('pointermove', move); stage.addEventListener('lostpointercapture', () => stage.removeEventListener('pointermove', move), { once: true });
  });
  scrolls.addEventListener('change', () => { select(null); s.wake(); });
  addEventListener('scroll', () => { if (s.seen && scrolls.checked) s.wake(); }, { passive: true });
  still.addEventListener('change', () => { if (still.matches && scrolls.checked) { scrolls.checked = false; select(poses[0]); s.wake(); } });
  follow.add(() => { if (kind === 'Diver' || kind === 'Screen') again(); });
  if (innerWidth < 700) word.value = 'Run.';
  if (still.matches) { scrolls.checked = false; select(poses[0]); }
  source.replaceChildren(make(roomy(word.value))); use(kind);
}

/* ---- Marks: from a large badge to the smallest icon ---- */

{
  const box = $('.marks'), sizes = $('.sizes', box), locks = $('.locks', box);
  picker($('.pick', box), (p) => `<svg viewBox="0 0 32 32" aria-hidden="true">${strokes(p.geometry)}</svg><span>${p.name}</span>`);
  sizes.append(make([['badge-dark', 480], ['badge-dark', 240], ['badge-dark', 120], ['badge-dark', 60], ['badge-dark', 40], ['glyph-orange', 24], ['favicon', 16]].map(([f, w]) => `<li class="${f}" style="--w:${w}"><button type="button" data-file="icons/ID/${f}.svg"><img alt=""><code></code></button></li>`).join('')));
  locks.append(make('<div><button type="button" data-file="lockups/ID/lockup-dark.svg"><img alt=""></button></div><div class="light"><button type="button" data-file="lockups/ID/lockup-light.svg"><img alt=""></button><button type="button" data-file="icons/ID/tile.svg"><img alt=""></button></div>'));
  const show = (p) => { for (const el of $$('[data-file]', box)) { const f = el.dataset.file.replace('ID', p.id); $('img', el).src = f; el.dataset.copy = f; el.setAttribute('aria-label', `Copy ${f}`); } };
  // A badge file has some room around the mask, and people measure the mask.
  const count = () => { for (const el of sizes.children) $('code', el).textContent = Math.round($('img', el).getBoundingClientRect().width * (el.className === 'badge-dark' ? 58 / 64 : 1)); };
  follow.add(show); show(chosen); count(); new ResizeObserver(count).observe(sizes);
  // The control icons. The line above them says the name of the one that is chosen.
  const icons = $('.icons', box), line = icons.previousElementSibling, rule = line.textContent;
  icons.append(make(Object.entries(manifest.controls.icons).map(([name, d]) => `<li><button type="button" data-copy="${d}" data-name="the path of ${name}" aria-label="${name}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg></button></li>`).join('')));
  for (const [on, off] of [['pointerover', 'pointerout'], ['focusin', 'focusout']]) { icons.addEventListener(on, (e) => { const b = e.target.closest('button'); if (b) line.textContent = b.getAttribute('aria-label').replace('-', ' '); }); icons.addEventListener(off, () => { line.textContent = rule; }); }
}

/* ---- Blocks: the glyphs on their grid become solid while the page scrolls, and then they turn to the pointer ---- */

{
  const box = $('.blocks'), hold = $('.hold', box), squares = $('.squares', box), at = { x: 0, y: 0, on: 0 };
  const all = projects.map((p) => { squares.append(make(`<button type="button" data-copy="${p.geometry}" data-name="the path of ${p.name}"><svg viewBox="0 0 32 32" aria-hidden="true">${strokes(p.geometry)}</svg><canvas aria-hidden="true"></canvas><span>${p.name}</span></button>`)); const el = squares.lastElementChild; return { el, canvas: $('canvas', el), d: printed(p), now: { yaw: 0, pitch: 0, up: 0 } }; });
  squares.style.setProperty('--all', all.length);
  // A block that turns needs more room than its square on the grid.
  const measure = () => { for (const b of all) { const one = b.el.clientWidth; b.size = cells(b.canvas, one * 1.4, one * 1.4); b.canvas.style.left = b.canvas.style.top = `${Math.round((one - b.size.width * b.size.cell) / 2)}px`; } };
  const s = scene(squares, 'solid', {
    measure, scroll: true, step: (ms, d) => {
      const p = still.matches ? 1 : passed(box, hold), up = share((p - .16) / .4); let far = 0; box.classList.toggle('up', up > 0); squares.style.setProperty('--up', up);
      for (const b of all) {
        const r = b.el.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2, goal = at.on ? { yaw: limit((x - at.x) / innerWidth * 1.7, 1), pitch: limit((at.y - y) / innerHeight * 1.2, .7) } : { yaw: -.62 + (p - .5) * .8, pitch: -.34 };
        far += near(b.now, { yaw: goal.yaw * up, pitch: goal.pitch * up, up }, ms, 140);
        // The front of the block lies exactly on the drawing, whatever its depth.
        if (up > 0 || b.now.up > .004) { const { cell, width, height } = b.size, deep = .02 + .32 * b.now.up; d.draw(b.canvas, b.d, { width, height, yaw: b.now.yaw, pitch: b.now.pitch, deep, at: [.5, .5], zoom: r.width / (width * cell) * .36 * (5.2 - deep) }); }
      }
      return far > .01;
    }
  });
  addEventListener('pointermove', (e) => { if (e.pointerType === 'touch' || still.matches || !s.seen) return; at.x = e.clientX; at.y = e.clientY; at.on = 1; s.wake(); }, { passive: true });
}

/* ---- Motion: the three times, each shown by what it does ---- */

{
  const box = $('.motion'), lanes = $('.lanes', box), curve = $('.curve', box), rows = [...plain.matchAll(/^\| ([^|]+) \| (\d+) ms \| ([^|]+) \|$/gm)], HOW = { [interactionMs]: 'tint', [panelMs]: 'wipe', [revealMs]: 'rise' };
  lanes.append(make(rows.map(([, name, ms, what]) => `<li><button type="button" class="${HOW[ms]}" style="--t:${ms}ms"><b data-n="${ms}">${ms}</b> <span>${name}</span> <small>${what}</small><i></i></button></li>`).join('')));
  const [a, b, c, d] = ease.match(/[\d.]+/g).map(Number), at = (t, p, q) => 3 * (1 - t) ** 2 * t * p + 3 * (1 - t) * t * t * q + t ** 3, eased = (x) => { let lo = 0, hi = 1; for (let i = 0; i < 30; i++) { const m = (lo + hi) / 2; if (at(m, a, c) < x) lo = m; else hi = m; } return at(lo, b, d); };
  // One line for every 10 ms, as long as the way that is done by then.
  const STEP = 10, count = Math.round(revealMs / STEP); curve.append(make(`${Array.from({ length: count }, (_, i) => `<i style="--y:${round(eased((i + 1) / count))}"></i>`).join('')}<button type="button" data-copy="${ease}"><code>${ease}</code></button>`)); const bars = $$('i', curve);
  const draw = loop(() => { const t = performance.now() - draw.from; bars.forEach((el, i) => el.classList.toggle('on', t < revealMs + 400 && i * STEP < t)); return t < revealMs + 400; });
  const play = (el) => { el.classList.toggle('there'); if (el.className.includes('rise') && !still.matches) { const n = $('b', el); n.style.animation = 'none'; n.offsetWidth; n.style.animation = ''; draw.from = performance.now(); draw(); } };
  lanes.addEventListener('click', (e) => { const el = e.target.closest('button'); if (el) play(el); });
  new IntersectionObserver(([e], me) => { if (e.isIntersecting) { me.disconnect(); $$('button', lanes).forEach(play); } }, { threshold: .6 }).observe(lanes);
}

/* ---- Scenes: this one holds while the marker runs, and the next part comes up over it with a glow ---- */

{
  // The movement is over after this share of the way, and then everything rests. One bar for every 2 percent.
  const PLAYS = .64, ALL = 50, box = $('.scenes'), marks = $$('.sc-mark', box), far = $('.far', box), way = $('.way', box); box.style.setProperty('--plays', PLAYS);
  way.append(make(Array.from({ length: ALL }, (_, i) => `<i${i < PLAYS * ALL ? '' : ' class="rest"'}></i>`).join(''))); const bars = $$('i', way);
  hold(box, (p) => { far.textContent = p.toFixed(2); bars.forEach((el, i) => el.classList.toggle('on', i < Math.round(p * ALL))); marks.forEach((el, i) => el.style.setProperty('--sc-ink', `${round(share(p / PLAYS * marks.length - i) * 100, 1)}%`)); }, { pace: 1.1, stops: marks.map((_, i) => PLAYS * (i + 1) / marks.length) });
  const next = $('.layout'); glow(next);
  // The keyboard can reach what the next part covers. Then the page goes back to where the scene stands free.
  box.addEventListener('focusin', (e) => { if (e.target.matches(':focus-visible')) requestAnimationFrame(() => { const top = next.offsetTop - innerHeight; if (scrollY > top && getComputedStyle($('.pin', box)).position === 'sticky') scrollTo({ top }); }); });
  // The second button copies a page with all three parts, which runs beside the shared files.
  const whole = `<link rel="stylesheet" href="tokens.css">
<link rel="stylesheet" href="base.css">
<link rel="stylesheet" href="scene.css">
<style>
body { margin: 0; }
.box { height: 400svh; margin-bottom: -100svh; }
.pin { position: sticky; top: 0; height: 100svh; margin: 0; }
.next { position: relative; height: 150svh; background: var(--sc-canvas); }
</style>
<section class="box"><p class="pin">The marker lies on <mark class="sc-mark">two to five words</mark>.</p></section>
<section class="next"></section>
<script type="module">
import { glow, hold } from './scene.js';
const mark = document.querySelector('.sc-mark');
hold(document.querySelector('.box'), (p) => mark.style.setProperty('--sc-ink', Math.min(1, p / ${PLAYS}) * 100 + '%'));
glow(document.querySelector('.next'));
</script>
`;
  const COPY = [['the marker', '<mark class="sc-mark">two to five words</mark>'], ['a scene, with all that it needs', whole], ['the glow', "import { glow } from './scene.js';\nglow(document.querySelector('.next')); // .next has position: relative and a ground of its own\n"]];
  $$('button', box).forEach((el, i) => { [el.dataset.name, el.dataset.copy] = COPY[i]; el.setAttribute('aria-label', `${el.textContent}, copy ${COPY[i][0]}`); });
}

// When somebody turns a phone, the reader stays at the same place of the same part.
stay($$('main > section, .scenes, #end'));
// The generated flag and Morse specimens move the original fragment after the browser has located it.
const landing = $(':target');
if (landing && performance.getEntriesByType('navigation')[0]?.type === 'navigate') {
  document.fonts.ready.then(() => requestAnimationFrame(() => {
    if (landing.matches(':target')) landing.scrollIntoView({ behavior: 'instant' });
  }));
}

/* ---- Model cards ---- */

{
  const panel = $('.model-plate');
  new IntersectionObserver(async ([entry], observer) => {
    if (!entry.isIntersecting) return;
    observer.disconnect();
    const [{ drawModelCard }, releases] = await Promise.all([
      import('./model-card.js'), file('model-cards.json').then((r) => r.json()),
      document.fonts.load('750 138px "Host Grotesk"'), document.fonts.load('500 31px "Martian Mono"'),
    ]);
    const { example, family, edition, bits, save } = panel.elements;
    const canvas = $('canvas', panel), note = $('.note', panel), alt = $('[data-name]', panel);
    const presets = new Map();
    for (const { name, base, variants } of releases) {
      const family = name.split(' ')[0];
      for (const { edition, bits } of Object.values(variants)) {
        const id = `${base}-${edition}`;
        presets.set(id, { family, edition, bits });
        example.add(new Option(`${family} · ${edition}`, id));
      }
    }
    const draw = () => {
      const problem = !family.validity.valid ? 'Use 1 to 14 letters from A to Z for the flags.'
        : !edition.validity.valid ? 'Use 1 to 18 letters, digits, dots or hyphens for the edition.'
          : !bits.validity.valid ? 'Use a whole number from 1 to 9 for the default bit width.' : '';
      note.textContent = problem || 'Use quantization.bits from config.json, not an average.';
      alt.back?.();
      alt.disabled = save.disabled = Boolean(problem);
      canvas.style.visibility = problem ? 'hidden' : '';
      if (problem) return;
      drawModelCard({ canvas, code, family: family.value, edition: edition.value, bits: bits.valueAsNumber });
      const label = `${family.value} ${edition.value} for MLX. Default quantization: ${bits.value} ${bits.valueAsNumber === 1 ? 'bit' : 'bits'}. The flags spell ${family.value}.`;
      canvas.setAttribute('aria-label', label);
      alt.dataset.copy = label;
    };
    const pick = () => {
      const p = presets.get(example.value);
      family.value = p.family; edition.value = p.edition; bits.value = p.bits;
      draw();
    };
    example.addEventListener('change', pick);
    for (const field of [family, edition, bits]) field.addEventListener('input', () => { example.value = ''; draw(); });
    save.addEventListener('click', () => canvas.toBlob((blob) => {
      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob); link.download = 'edition.png'; link.click();
      requestAnimationFrame(() => URL.revokeObjectURL(link.href));
    }));
    panel.disabled = false;
    const id = new URLSearchParams(location.search).get('model');
    example.value = presets.has(id) ? id : example.options[1].value;
    pick();
  }, { rootMargin: '600px' }).observe(panel);
}

/* ---- Layout: the page measures itself ---- */

{
  const box = $('.layout'), { hitMin, focusWidth, focusOffset } = tokens.shape, { gutter, maxWidth } = tokens.layout, reel = $('.reel', box), side = $('.gutter', box), wide = $('.content', box);
  $('.hoist', box).append(make(`<div>${spelled('Gutter').map(flag).join('')}</div>`));
  for (const [el, name, v, css] of [[side, 'Side gutter', gutter, `padding-inline:${gutter}`], [wide, 'Content', `max-width:${maxWidth}px`, `max-width:${maxWidth}px`]]) { el.dataset.copy = css; el.dataset.name = name; el.append(make(`<b></b> <span>${name}</span> <code>${v}</code>`)); }
  const read = () => { const { paddingLeft, paddingRight } = getComputedStyle(box); $('b', side).textContent = `${Math.round(parseFloat(paddingLeft))} px`; $('b', wide).textContent = `${Math.round(box.clientWidth - parseFloat(paddingLeft) - parseFloat(paddingRight))} px`; }; read(); new ResizeObserver(read).observe(box);
  $('.steps', box).append(make(tokens.spacing.map((v) => `<li style="--s:${v}"><i></i><b>${v}</b></li>`).join('')));
  $('.hit', box).append(make(`<b>${hitMin}</b>`)); for (const [k, v] of [['hit', hitMin], ['line', focusWidth], ['off', focusOffset]]) $('.parts', box).style.setProperty(`--${k}`, v);
  // The two buttons of the first card copy a card and a pair of buttons.
  const [card, pair] = $$('.parts .sc-button', box), two = '<button class="sc-button" type="button">Main action</button>\n<button class="sc-button secondary" type="button">Other action</button>';
  card.dataset.copy = `<div class="sc-card">\n<p>Text</p>\n${two}\n</div>`; card.dataset.name = 'a card'; pair.dataset.copy = two; pair.dataset.name = 'two buttons';
  // The two files travel as a pair. A swipe changes the download targets too.
  const project = $('.proofs select', box), [header, social] = $$('.proofs a', box);
  for (const p of projects) {
    project.add(new Option(p.name, p.id));
    reel.append(make(`<div><img src="templates/${p.id}/github-header.png" width="1280" height="320" loading="lazy" alt="${p.name} README header"><img src="templates/${p.id}/social-card.png" width="1280" height="640" loading="lazy" alt="${p.name} social card"></div>`));
  }
  const pick = (p) => {
    const previous = project.selectedIndex;
    project.value = p.id;
    const sheet = reel.children[project.selectedIndex];
    const left = sheet.offsetLeft - (reel.clientWidth - sheet.clientWidth) / 2;
    if (Math.abs(left - reel.scrollLeft) > 1) {
      const step = Math.abs(previous - project.selectedIndex) === 1;
      reel.scrollTo({ left, behavior: step && !still.matches ? 'smooth' : 'instant' });
    }
    for (const [link, file] of [[header, 'github-header'], [social, 'social-card']]) {
      link.href = `templates/${p.id}/${file}.png`;
      link.download = `${p.id}-${file}.png`;
      link.setAttribute('aria-label', `${link.textContent} for ${p.name}`);
    }
  };
  follow.add(pick); pick(chosen);
  project.addEventListener('change', () => choose(project.value));
  reel.addEventListener('scrollend', () => {
    const step = reel.children[1].offsetLeft - reel.children[0].offsetLeft;
    choose(projects[Math.round(reel.scrollLeft / step)].id);
  });
  reel.addEventListener('keydown', (e) => {
    const way = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (!way) return;
    e.preventDefault();
    choose(projects[(project.selectedIndex + way + projects.length) % projects.length].id);
    told.textContent = chosen.name;
  });
}

/* ---- Right and wrong ---- */

{
  const list = $('.cases'), word = projects[0].name.split(' ')[0], small = projects[0].label, ink = colour('text');
  const CASES = {
    outline: [say('Words never get an outline, a shadow or a plate.'), `<canvas aria-hidden="true"></canvas><b class="big">${roomy(projects[0].name).replace(' ', '<br>')}</b>`],
    soft: [say('Flat fills only.'), `<i class="plate"><svg viewBox="0 0 32 32" aria-hidden="true">${strokes(projects[2].geometry)}</svg></i>`],
    over: [say('They end above small text and above everything that people press.').replace(/^They/, 'The lines'), `<b class="big">${word}</b><small>${small[0].toUpperCase()}${small.slice(1)}.</small><i class="sc-button">Source</i><canvas aria-hidden="true"></canvas>`],
    two: [say('Only one thing drips on a screen'), `<b class="big">${word}</b><i class="disc"></i><canvas aria-hidden="true"></canvas><canvas aria-hidden="true"></canvas>`],
    random: [say('Do not make a pattern of random letters.'), null],
  };
  const cross = '<svg class="cross" viewBox="0 0 10 10" preserveAspectRatio="none" aria-hidden="true"><path vector-effect="non-scaling-stroke" d="M0 0 10 10M10 0 0 10"/></svg>', flags = { right: spelled(word).map((c) => `<span>${flag(c)}<b>${c}</b></span>`).join(''), wrong: [...'QXNKGMDPJLSX'].map(flag).join('') };
  $('.rules h2 span').append(make(cross));
  list.append(make(Object.entries(CASES).map(([k, [text, html]]) => `<li data-case="${k}"><p>${text}</p>${['right', 'wrong'].map((w) => `<div class="case ${w}" role="img" aria-label="${w === 'right' ? 'Right' : 'Wrong'}">${html ?? flags[w]}${w === 'wrong' ? cross : ''}</div>`).join('')}</li>`).join('')));
  for (const box of $$('.case', list)) {
    const wrong = box.classList.contains('wrong'), kind = box.parentElement.dataset.case, prints = $$('canvas', box), big = $('.big', box); let size;
    const measure = () => { for (const canvas of prints) size = cut(canvas, box.clientWidth, box.clientHeight, 2); };
    if (kind === 'outline') scene(box, 'diver', { measure, step: (ms, d) => { const { cell: c, width, height } = size, r = big.getBoundingClientRect(), low = box.getBoundingClientRect().bottom; d.sign(''); d.worn = ''; d.draw({ width, height, at: [.5, .62], zoom: 1.28, yaw: .16, blocks: 0, melt: 0, hush: wrong ? [0, 0] : [0, Math.round((low - r.top) / c)] }); onto(prints[0], d.canvas); } });
    if (kind === 'over' || kind === 'two') scene(box, 'drip', {
      measure, step: (ms, d) => {
        const canvas = prints.at(-1), c = size.cell, feet = letters(big, canvas, c, { foot: .07, colour: ink }), o = { width: feet.width, height: feet.height, only: 2 };
        // The word drips on both sides, and its lines end above the disc. On the wrong side the disc drips as well.
        const disc = $('.disc', box)?.getBoundingClientRect(); d.draw(canvas, feet, { ...o, ...(disc ? { bleed: 1, drop: Math.round((disc.top - big.getBoundingClientRect().bottom) / c) - 3, rest: 1 } : { bleed: .7, drop: 110, rest: wrong ? .8 : .26, reach: wrong ? .9 : 0 }), cover: .5 });
        if (disc && wrong) { const r = box.getBoundingClientRect(), n = Math.round(disc.width / c), p = Object.assign(document.createElement('canvas'), { width: n, height: n }), x = p.getContext('2d'); x.fillStyle = ink; x.arc(n / 2, n / 2, n / 2, 0, 7); x.fill(); d.draw(prints[0], p, { ...o, at: [Math.round((disc.left - r.left) / c), Math.round((disc.top - r.top) / c)], bleed: 1, cover: 1, drop: 90, rest: .8 }); }
      }
    });
  }
  const out = new IntersectionObserver((all) => { for (const e of all) if (e.isIntersecting) { e.target.classList.add('out'); out.unobserve(e.target); } }, { rootMargin: '0px 0px -34% 0px' }); for (const el of [$('.rules h2'), ...list.children]) out.observe(el);
}

/* ---- The last screen: crew.js has two contexts of its own. It loads when it is near, and sleeps when it is far ---- */

{
  const end = $('.sc-end'), button = $('.how button', end); let near = false, load = '';
  for (const a of $$('.sc-crew a', end)) a.dataset.d = printed(projects.find((p) => p.name === a.textContent));
  const copyOf = end.cloneNode(true); $('.how', copyOf).remove(); button.dataset.copy = copyOf.outerHTML.replace(/\n\s*\n/g, '\n'); button.dataset.name = 'the markup';
  const settle = () => {
    if (!near) { crew.forEach(sleep); if (load !== 'on') most = crew.some(awake) ? 1 : 3; return; }
    most = 1; if (!spare(1)) return requestAnimationFrame(settle);
    if (!load) { load = 'on'; const stop = note(crew); import('./crew.js').finally(() => { stop(); load = 'done'; settle(); }); } else crew.forEach(rouse);
    if (crew.some((c) => !awake(c))) requestAnimationFrame(settle);
  };
  new IntersectionObserver(([e]) => { near = e.isIntersecting; settle(); }, { rootMargin: '600px' }).observe(end);
}
