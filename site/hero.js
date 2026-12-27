import { cells } from './diver.js';
import { portrait } from './gaze.js';
import { still, watchHero } from './site.js';
import { glow, hold, MOVES, stay } from './scene.js';
import { solid } from './solid.js';
const share = (v) => Math.min(1, Math.max(0, v)), css = (el, name) => parseFloat(getComputedStyle(el).getPropertyValue(name));
/** Calls step(ms) once for each frame while it returns true. With less motion it runs once, with a long step. */
const loop = (step) => { let frame = 0, last = 0; const tick = (t) => { frame = 0; const more = step(Math.min(50, t - (last || t))); last = more ? t : 0; if (more) wake(); }, wake = () => { if (still.matches) step(1e6); else frame ||= requestAnimationFrame(tick); }; return wake; };
const near = (now, goal, ms, speed) => { const e = 1 - Math.exp(-ms / speed); let far = 0; for (const k in goal) { now[k] += (goal[k] - now[k]) * e; far += Math.abs(goal[k] - now[k]); } return far; };
/** The style sheet decides by the size of the window what holds: a box that holds is taller than what stands in it. */
const holds = (box) => MOVES.matches && box.offsetHeight > box.firstElementChild.offsetHeight + 40;

// The mask and shoulders share a print. Only the falling strands pass in front of the name.
const first = document.querySelector('.first'), hero = first.querySelector('[data-map]');
const box = hero.querySelector('.diver'), canvas = box.querySelector('canvas'), track = box.querySelector('.track');
const front = hero.querySelector('.drip'), overlay = front.getContext('2d');
const words = [...hero.querySelectorAll('h1, .lead, .map-nodes')];
const hush = [0, 0], clear = [0, 0];
let opened, progress = 0, held = false, restMelt, scale, stop, height, lastYaw, lastPitch;

function measure(pose) {
  const W = box.clientWidth, H = box.clientHeight, top = box.getBoundingClientRect().top;
  height = H;
  const [name, lead, links] = words.map((el) => el.getBoundingClientRect());
  const fit = css(box, '--fit'), room = name.top - top - 8;
  // Leave space below the visor for a downward glance when the links stack under the title.
  const span = fit ? Math.min(fit * W * 2.37, room / .36) : Math.min(css(box, '--zoom') * H, css(box, '--wide') * W);
  const zoom = span / H;
  const eye = Math.min(css(box, '--eye') / 100, fit ? (room - .19 * span) / H : 1);
  pose.stacked = !!fit;
  const { cell, width, height: rows } = cells(canvas, W, H);
  const low = lead.top > name.top ? links.bottom + 10 : name.bottom;
  // Reserve the foot of the poster for hanging lines, without shifting the eyes or extending the page.
  const tail = Math.round(Math.max(0, Math.min(H * .16, H + top - low)) / cell);
  const body = rows - tail;
  scale = zoom * H / 2;
  restMelt = css(box, '--melt');
  hush[0] = Math.round((H + top - low) / cell);
  hush[1] = Math.round((H + top - name.top) / cell);
  stop = fit ? Math.round((H + top - name.bottom) / cell) + 2 : 0;
  pose.width = width;
  pose.height = rows;
  pose.tail = tail;
  pose.zoom = zoom * rows / body;
  pose.at = [css(box, '--at') / 100, 1 - (eye + .1028 * zoom) * rows / body];
  pose.bleed = fit ? .9 : .6;
  if (front.width !== width) front.width = width;
  if (front.height !== rows) front.height = rows;
  overlay.globalCompositeOperation = 'copy';
  front.style.width = canvas.style.width;
  front.style.height = canvas.style.height;
  lastYaw = undefined;
}

// Project the two edges of the visor into the same frame as the shader.
function follow(yaw, pitch) {
  if (yaw === lastYaw && pitch === lastPitch) return;
  lastYaw = yaw;
  lastPitch = pitch;
  const c = Math.cos(yaw), s = Math.sin(yaw), a = Math.cos(pitch), b = Math.sin(pitch);
  const side = (x) => (c * x - s * .72) / (5.6 - a * (s * x + c * .72)) / .4;
  const x = (side(-.8) + side(.8)) / 2;
  const y = .2065 - (a * .1 - b * c + .28) / (5.6 - c) / .4;
  track.style.translate = Math.round(x * scale) + 'px ' + Math.round(y * scale) + 'px';
}

function drawHero(ink, pose, time) {
  opened ??= time;
  const p = still.matches ? 0 : held ? progress : share(scrollY / height);
  const cover = (pose.stacked ? .22 : .36) * share(p / (held ? .22 : .42));
  const fall = held ? share((p - .38) / .28) : share((p - .52) / .42);
  pose.open = still.matches ? 1 : share((time - opened) / 900);
  pose.melt = restMelt + (1 - restMelt) * share(held ? p / .4 : p * 1.15);
  if (held) pose.melt -= .5 * share((p - .44) / .2);
  pose.run = p * (held ? 520 : 260);
  pose.reach = .14 + .86 * share(held ? p / .3 : p * 1.7);
  if (cover >= .01 && fall < 1) {
    pose.only = 2;
    pose.hush = clear;
    pose.cover = cover;
    pose.fall = fall;
    pose.stop = stop;
    ink.draw(pose);
    overlay.drawImage(canvas, 0, 0);
    if (front.hidden) front.hidden = false;
  } else if (!front.hidden) front.hidden = true;
  pose.only = 0;
  pose.hush = hush;
  pose.cover = 1;
  pose.fall = held ? 0 : fall;
  ink.draw(pose);
  follow(pose.yaw, pose.pitch);
  return pose.open < 1;
}

const breathing = hero.querySelector('.breath');
const wakeHero = portrait(box, {
  pose: {}, watch: watchHero, pointer: hero, observe: words, measure, draw: drawHero,
  display(ready) {
    box.classList.toggle('flat', !ready);
    first.classList.toggle('still', !ready);
    breathing.hidden = !ready;
    if (!ready) front.hidden = true;
  }
});
breathing.addEventListener('click', () => {
  const paused = document.body.classList.toggle('paused');
  breathing.title = paused ? 'Resume breathing' : 'Pause breathing';
  breathing.setAttribute('aria-label', breathing.title);
});
hold(first, (p, enter, stands) => {
  progress = p;
  held = stands;
  wakeHero();
}, { pace: 1.1, own: 1.6, stops: [0, .68] });
addEventListener('scroll', () => { if (!held && !still.matches) wakeHero(); }, { passive: true });
glow(document.querySelector('#research'), { height: .08, most: 74 });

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
// Bring keyboard focus back above the footer as it covers the last list.
const also = document.querySelector('.also'), last = document.querySelector('.last');
glow(last);
also.addEventListener('focusin', (e) => {
  if (e.target.matches(':focus-visible')) requestAnimationFrame(() => {
    if (!holds(also)) return;
    const pin = also.firstElementChild;
    const above = e.target.getBoundingClientRect().top - pin.getBoundingClientRect().top + (parseFloat(getComputedStyle(pin).top) || 0) < 0;
    const offset = above ? also.getBoundingClientRect().top : last.getBoundingClientRect().top - innerHeight;
    if (offset < 0) scrollBy({ top: offset });
  });
});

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
stay(document.querySelectorAll('.first, #research, #security, #blood, .mission, #models, .work, .row, .also, .last'));
