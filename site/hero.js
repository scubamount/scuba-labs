// The divers draw only when something changes: the pointer, the scroll, the size, or the project that is shown.
import { cells, diver } from './diver.js';
import { glow, hold, MOVES, stay } from './scene.js';
import { solid } from './solid.js';
const still = matchMedia('(prefers-reduced-motion: reduce)'), limit = (v, m) => Math.max(-m, Math.min(m, v)), share = (v) => Math.min(1, Math.max(0, v)), css = (el, name) => parseFloat(getComputedStyle(el).getPropertyValue(name));
/** Calls step(ms) once for each frame while it returns true. With less motion it runs once, with a long step. */
const loop = (step) => { let frame = 0, last = 0; const tick = (t) => { frame = 0; const more = step(Math.min(50, t - (last || t))); last = more ? t : 0; if (more) wake(); }, wake = () => { if (still.matches) step(1e6); else frame ||= requestAnimationFrame(tick); }; return wake; };
const near = (now, goal, ms, speed) => { const e = 1 - Math.exp(-ms / speed); let far = 0; for (const k in goal) { now[k] += (goal[k] - now[k]) * e; far += Math.abs(goal[k] - now[k]); } return far; };
/** The style sheet decides by the size of the window what holds: a box that holds is taller than what stands in it. */
const holds = (box) => MOVES.matches && box.offsetHeight > box.firstElementChild.offsetHeight + 40;

// The first screen: one diver. The head follows the pointer, the mask takes the symbol of a project, and the scroll pulls the figure apart into lines.
const hero = document.querySelector('[data-map]'), box = hero.querySelector('.diver'), print = box.querySelector('canvas'), front = hero.querySelector('.drip'), first = hero.closest('.hold'), one = diver(print, (works) => appear(works)); let appear;
if (one) {
  const rest = { yaw: .16, pitch: .02 }, look = { ...rest }, now = { ...rest, melt: css(box, '--melt'), run: 0, reach: .1, fall: 0, gone: 0, cover: 0, hold: 1, slip: 0, open: 0 }; let seed = 1, size, at = 0, held = false;
  // Where the name lies, and on a narrow screen the line under it, the print is carbon.
  const words = [...hero.querySelectorAll('h1, .lead')], quiet = (all, cell) => { const top = box.getBoundingClientRect().top, r = words.map((el) => el.getBoundingClientRect()), low = r[1].top > r[0].top ? Math.max(r[0].bottom, r[1].bottom) + 10 : r[0].bottom; return [(all - (low - top)) / cell, (all - (r[0].top - top)) / cell].map(Math.round); };
  // The mask is as large as the shape of the window allows, with both eyes above the name.
  const measure = () => { const W = box.clientWidth, H = box.clientHeight, tail = css(box, '--tail'), { cell, ...cut } = cells(print, W, H + tail), fit = css(box, '--fit'), name = words[0].getBoundingClientRect(), top = box.getBoundingClientRect().top, under = name.top - top - css(box, '--eye') / 100 * H - 6, zoom = fit ? Math.max(1.1, Math.min(fit * W * 2.37, under / .063) / H) : Math.min(css(box, '--zoom'), css(box, '--wide') * W / H); cells(front, W, H + tail); size = { ...cut, tail: Math.round(tail / cell), zoom, melt: css(box, '--melt'), hush: quiet(H + tail, cell), bleed: fit ? .9 : .6, stop: fit ? Math.round((H + tail - (name.bottom - top)) / cell) + 2 : 0, at: [css(box, '--at') / 100, 1 - css(box, '--eye') / 100 - .1028 * zoom] }; };
  // Where the middle of the mask is on the screen for this pose, so that the frame stays on it.
  const frame = () => { const c = Math.cos(now.yaw), s = Math.sin(now.yaw), a = Math.cos(now.pitch), b = Math.sin(now.pitch), side = (x) => (c * x - s * .72) / (5.6 - a * (s * x + c * .72)) / .4, k = size.zoom * box.clientHeight / 2; box.style.setProperty('--fx', `${Math.round((side(-.8) + side(.8)) / 2 * k)}px`); box.style.setProperty('--fy', `${Math.round((.2065 - (a * .1 - b * c + .28) / (5.6 - c) / .4) * k)}px`); };
  // While the screen holds, the figure becomes lines that run over the name. Then those in front of the name let go, the mask forms again, and the name stands clean before the lines behind it. On a phone they end above the line under the name and the buttons, so both can be used all the time. Where nothing holds, all lines run off while the screen leaves.
  const goal = () => {
    const p = still.matches ? 0 : held ? at : share(scrollY / hero.offsetHeight), over = innerWidth < 700 ? .5 : .72, pose = { yaw: look.yaw, pitch: look.pitch };
    if (held) return { ...pose, melt: size.melt + (1 - size.melt) * share(p / .4) - .5 * share((p - .44) / .2), run: p * 520, reach: .14 + .86 * share(p / .3), fall: share((p - .38) / .28), gone: 0, cover: over * share(p / .22), hold: 1 };
    return { ...pose, melt: size.melt + (1 - size.melt) * share(p * 1.15), run: p * 260, reach: .14 + .86 * share(p * 1.7), fall: share((p - .52) / .42), gone: share((p - .52) / .42), cover: over * share(p * 2.4), hold: 1 - share(p * 5) };
  };
  const wake = loop((ms) => {
    if (!one.ready) return false; const far = near(now, goal(), ms, 130);
    now.slip = Math.max(0, now.slip - ms / 280); now.open = Math.min(1, now.open + ms / 900);
    // First the lines alone, for the layer in front of the words. Then the figure with all its lines, behind them.
    const over = front.getContext('2d'), empty = now.fall > .999; if (!empty) one.draw({ ...size, ...now, seed, only: 2, hush: [0, 0], stop: size.stop * now.hold }); if (front.width !== size.width || front.height !== size.height) { front.width = size.width; front.height = size.height; } over.clearRect(0, 0, size.width, size.height); if (!empty) over.drawImage(print, 0, 0);
    one.draw({ ...size, ...now, seed, cover: 1, fall: now.gone }); frame();
    return far > .002 || now.slip > 0 || now.open < 1;
  });
  // The head turns to the pointer, and for the keyboard to the project that has the focus.
  const aim = (x, y) => { if (still.matches) return; const r = box.getBoundingClientRect(); look.yaw = limit((r.left + r.width * size.at[0] - x) / innerWidth * 1.15, .6); look.pitch = limit((y - r.top - r.height * .32) / innerHeight * .5, .3); wake(); };
  hero.addEventListener('pointermove', (e) => { if (e.pointerType !== 'touch') aim(e.clientX, e.clientY); }, { passive: true });
  hero.addEventListener('focusin', (e) => { const r = e.target.getBoundingClientRect(); if (e.target.matches(':focus-visible')) aim(r.left + r.width / 2, r.top); });
  hero.addEventListener('focusout', () => { Object.assign(look, rest); wake(); });
  print.addEventListener('webglcontextlost', () => box.classList.add('flat'));
  // On most computers the diver is ready before anybody misses him. Where that takes longer, the still picture stands in his place, and then he arrives as always.
  const late = setTimeout(() => box.classList.add('flat'), 700); appear = (works = true) => { clearTimeout(late); box.classList.toggle('flat', !works); if (works) wake(); else first.classList.add('still'); };
  hero.addEventListener('pointerleave', () => { Object.assign(look, rest); wake(); });
  hero.addEventListener('pick', (e) => { one.sign(e.detail); now.slip = still.matches ? 0 : 1; seed += 1.7; wake(); });
  addEventListener('scroll', () => { if (!still.matches && !held && scrollY < hero.offsetHeight + 300) wake(); }, { passive: true });
  hold(first, (p, enter, stands) => { at = p; held = stands; wake(); }, { pace: 1.1, stops: [0, .68] });
  still.addEventListener('change', wake); const sizes = new ResizeObserver(() => { measure(); wake(); }); for (const e of [box, ...words]) sizes.observe(e); document.fonts.ready.then(() => { measure(); wake(); }); measure(); wake();
} else { box.classList.add('flat'); first.classList.add('still'); }

// A row of projects holds in a wide window: the marker runs over what each project does, one after another, and then the row rests. When the scroll stops half way, the marker still finishes its words. Where the row does not hold, the style sheet runs the marker.
const rows = new Map([...document.querySelectorAll('.row, .also')].map((row) => {
  const s = { p: 1, enter: 1, held: false, wake: [] }, marks = [...row.querySelectorAll('.sc-mark')], inks = [], n = Math.max(2, marks.length), stops = marks.map((_, i) => .04 + .58 * (i + 1) / n);
  hold(row, (p, enter, held) => {
    Object.assign(s, { p, enter, held });
    marks.forEach((mark, i) => { const v = share((p - .04) / .58 * n - i), ink = held ? `${Math.round(v * 1000) / 10}%` : ''; if (ink !== inks[i]) mark.style.setProperty('--sc-ink', inks[i] = ink); mark.closest('li')?.classList.toggle('on', v > .001); });
    for (const f of s.wake) f();
  }, { pace: .7, stops });
  return [row, s];
}));
// In a narrow window no row holds, and the style sheet runs the marker over the words while they come up. When the scroll stops half way, the marker still finishes them. It can run again when they have left the window at its lower end.
const marks = [...document.querySelectorAll('.sc-mark')]; let rest = 0, quiet = 0;
const finish = () => { rest = 0; const left = Math.ceil(quiet - performance.now()); if (left > 0) { rest = setTimeout(finish, left); return; } for (const [mark, ink, runs] of marks.map((mark) => { const ink = css(mark, '--sc-ink'); return [mark, ink, ink > 0 && mark.getBoundingClientRect().top < innerHeight]; })) { if (runs && !mark.classList.contains('done')) mark.style.setProperty('--from', `${ink}%`); mark.classList.toggle('done', runs); } };
addEventListener('scroll', () => { quiet = performance.now() + 320; rest ||= setTimeout(finish, 320); }, { passive: true });  // one clock runs, however often the scroll calls
// Three parts come up over a scene that still stands, with dots at their edge. The keyboard can still reach what they cover, and then the page goes back to where that scene stands free. In a low window the first screen holds without its upper end, and for the links up there the page goes to its start.
for (const [box, next] of [['.first', '.mission'], ['.mission', '.work'], ['.also', '.last']].map((pair) => pair.map((q) => document.querySelector(q)))) {
  const pin = box.firstElementChild, y = (el) => el.getBoundingClientRect().top; glow(next);
  box.addEventListener('focusin', (e) => { if (e.target.matches(':focus-visible')) requestAnimationFrame(() => { const top = scrollY + (y(e.target) - y(pin) + (parseFloat(getComputedStyle(pin).top) || 0) < 0 ? y(box) : next.offsetTop - innerHeight - scrollY); if (holds(box) && scrollY > top) scrollTo({ top }); }); });
}

// The projects: each symbol is a block. Lines gather into it while it comes into view, and it turns with the scroll and the pointer.
// A wide poster has its block beside the name, and it may leave on the right. In the others the block stands between the tape and the name.
const place = (W, H, text, tape, most) => { const room = H - text - tape; return W / H > 1.3 ? { at: [.82, .57], zoom: Math.min(1.6, H / 325) } : { at: [.5, (text + room / 2) / H], zoom: Math.min(1.5, room / H * most, W / H * 1.8) }; };
let drawn = false; const work = document.querySelector('.work'), turns = [], block = solid((works = true) => { drawn ||= works; work.classList.toggle('flat', !drawn); for (const f of turns) f(); }), cards = [...document.querySelectorAll('.card')];
if (block) {
  const POSE = [[-.52, -.2], [.62, -.26], [-.66, .2], [.5, -.3], [-.42, -.46], [.66, .18]];
  cards.forEach((card, i) => {
    const canvas = card.querySelector('.art canvas'), over = card.querySelector('.over'), words = card.querySelector('.in'), [yaw, pitch] = POSE[i % POSE.length], paper = card.classList.contains('feature') ? 1 : 0, row = rows.get(card.closest('.row')), nth = [...card.parentElement.children].indexOf(card), now = { yaw, pitch, melt: still.matches ? 0 : 1, run: 0 }, hand = { yaw: 0, pitch: 0 }; let size, seen = false;
    const measure = () => { const W = card.clientWidth, H = card.clientHeight, { cell, ...cut } = cells(canvas, W, H), text = words.clientHeight - parseFloat(getComputedStyle(words).paddingTop) + 8; cells(over, W, H); size = { ...cut, hush: [0, Math.round(text / cell), Math.round((Math.max(...[...words.querySelectorAll('h4 a, .say, .links')].map((el) => { const r = document.createRange(); r.selectNodeContents(el); return r.getBoundingClientRect().right; })) - card.getBoundingClientRect().left + 14) / cell)], paper, stop: Math.round((card.getBoundingClientRect().bottom - words.querySelector('h4').getBoundingClientRect().bottom) / cell), ...place(W, H, text, card.querySelector('.tape').offsetHeight + 6, holds(card.closest('.row')) ? 1.5 : 1.62) }; };
    const wake = loop((ms) => {
      if (!block.ready) { work.classList.toggle('flat', !drawn); return false; }  // until the first blocks can be drawn, the flat symbols stand in their place
      // In a row that holds, the blocks gather one after another while it comes up, and they turn on while it stands.
      const r = card.getBoundingClientRect(), p = (innerHeight - r.top) / (innerHeight + r.height), turn = row.held ? (p - .5) * 1.1 + (share(row.p / .64) - .5) * .5 : (p - .5) * 1.5, come = row.held ? share((row.enter - nth * .14) / .64) : share((innerHeight - r.top) / (innerHeight * .62));
      const far = near(now, still.matches ? { yaw, pitch, melt: 0, run: 0 } : { yaw: yaw + turn * Math.sign(yaw) + hand.yaw, pitch: pitch + turn / 3 + hand.pitch, melt: 1 - come, run: p * 300 }, ms, 140);
      // Whoever scrolls fast gets here before the lines have gathered. Then the names are free of them at once, and the blocks hurry.
      const stands = row.held && row.enter === 1; if (stands) now.melt *= Math.exp(-ms / 60);
      block.draw(canvas, canvas.dataset.d, { ...size, ...now, deep: .34 });
      // While they gather, the lines also run over the name.
      if (now.melt > .02 && !stands) { block.draw(over, canvas.dataset.d, { ...size, ...now, deep: .34, only: 2, hush: [0, 0] }); if (over.hidden) over.hidden = false; } else if (!over.hidden) over.hidden = true; return seen && far > .003;
    });
    card.addEventListener('pointermove', (e) => { if (e.pointerType === 'touch' || still.matches) return; const r = card.getBoundingClientRect(); hand.yaw = ((e.clientX - r.left) / r.width - .5) * -.7; hand.pitch = ((e.clientY - r.top) / r.height - .5) * -.5; wake(); }, { passive: true });
    card.addEventListener('pointerleave', () => { hand.yaw = hand.pitch = 0; wake(); });
    addEventListener('scroll', () => { if (seen && !still.matches) wake(); }, { passive: true }); still.addEventListener('change', wake); for (const all of [row.wake, turns]) all.push(() => { if (seen) wake(); });
    new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) wake(); }, { rootMargin: '80px' }).observe(card);
    const sizes = new ResizeObserver(() => { measure(); if (seen) wake(); }); for (const e of [card, words]) sizes.observe(e); document.fonts.ready.then(() => { measure(); if (seen) wake(); }); measure();
  });
} else work.classList.add('flat');

// Another size of the window, for example of a turned phone, gives the page another length. The reader stays at the same place of the same part.
stay(document.querySelectorAll('.first, .mission, .work, .row, .decide, .also, .last'));
