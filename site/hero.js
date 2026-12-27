import { cells } from './diver.js';
import { portrait } from './gaze.js';
import { still, watchHero } from './site.js';
import { chase, glow, hold, MOVES, stay } from './scene.js';
import { solid } from './solid.js';
const share = (v) => Math.min(1, Math.max(0, v)), css = (el, name) => parseFloat(getComputedStyle(el).getPropertyValue(name));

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
  const cover = pose.stacked ? 0 : .27 * share(p / (held ? .22 : .42));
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
}, { pace: .48, own: .8, stops: [0, [.68, 1]] });
addEventListener('scroll', () => { if (!held && !still.matches) wakeHero(); }, { passive: true });

glow(document.querySelector('.mission'), { height: .04, most: 36 });
glow(document.querySelector('.last'), { height: .1, most: 96 });
stay(document.querySelectorAll('.first, main > section, .row, .card, .also, .last'));

// The marker gets one pass. A jump straight to a project shows the finished line.
const marks = new IntersectionObserver((entries) => {
  for (const { target, isIntersecting, boundingClientRect } of entries) {
    if (!isIntersecting) continue;
    if (MOVES.matches && boundingClientRect.top > innerHeight * .65) target.classList.add('stroke');
    marks.unobserve(target);
  }
});
for (const mark of document.querySelectorAll('.work .sc-mark')) marks.observe(mark);

// Only the printed symbols turn. The page never stops for a row, and the ink
// cannot run over a project name or link, even halfway through a fast swipe.
const work = document.querySelector('.work');
const poses = [[-.52, -.2], [.62, -.26], [-.66, .2], [.5, -.3], [-.42, -.46], [.66, .18]];
const visible = new Set();
let block, frame = 0, last = 0;

function wake() {
  if (block?.ready && visible.size && !document.hidden) frame ||= requestAnimationFrame(paint);
}

function paint(time) {
  frame = 0;
  if (!block.ready || !visible.size) return;
  const dt = last ? Math.min(.05, (time - last) / 1000) : .016;
  let moving = false;
  for (const art of visible) {
    const r = art.box.getBoundingClientRect();
    const travel = (innerHeight - r.top) / (innerHeight + r.height);
    const turn = MOVES.matches ? (travel - .5) * .86 : 0;
    const yaw = art.yaw + turn * Math.sign(art.yaw) + (MOVES.matches ? art.handX : 0);
    const pitch = art.pitch + turn / 3 + (MOVES.matches ? art.handY : 0);
    const pose = art.pose;
    // A new arrival starts where it is, not at the last angle seen off screen.
    const snap = !MOVES.matches || art.arrived === null || Math.abs(travel - art.travel) > .4;
    if (art.arrived === null) art.arrived = time;
    art.travel = travel;
    pose.yaw = snap ? yaw : chase(pose.yaw, yaw, dt, .2);
    pose.pitch = snap ? pitch : chase(pose.pitch, pitch, dt, .2);
    const fall = share((time - art.arrived - art.delay) / 420);
    const rise = share((innerHeight - r.top) / Math.min(r.height, innerHeight * .48));
    pose.melt = MOVES.matches ? Math.min(pose.melt, 1 - Math.max(fall, rise)) : 0;
    pose.run = travel * 260;
    block.draw(art.canvas, art.shape, pose);
    moving ||= pose.melt > 0 || pose.yaw !== yaw || pose.pitch !== pitch;
  }
  last = moving ? time : 0;
  if (moving) wake();
}

function posters() {
  block = solid((ready = true) => {
    work.classList.toggle('flat', !ready);
    if (ready) wake();
  });
  if (!block) return;
  const artByBox = new Map();
  const sizes = new ResizeObserver((entries) => {
    for (const { target, contentRect: { width, height } } of entries) {
      const { canvas, pose } = artByBox.get(target);
      Object.assign(pose, cells(canvas, width, height));
      pose.zoom = Math.min(1.4, 1.35 * width / height);
    }
    wake();
  });
  const view = new IntersectionObserver((entries) => {
    for (const { target, isIntersecting } of entries) {
      const art = artByBox.get(target);
      if (isIntersecting) visible.add(art);
      else {
        visible.delete(art);
        art.arrived = null;
        art.pose.melt = 1;
      }
    }
    wake();
  });
  for (const [i, box] of document.querySelectorAll('.art').entries()) {
    const canvas = box.querySelector('canvas'), card = box.parentElement;
    const [yaw, pitch] = poses[i % poses.length];
    const art = {
      box, canvas, yaw, pitch, shape: canvas.dataset.d, handX: 0, handY: 0,
      delay: [...card.parentElement.children].indexOf(card) * 65, arrived: null,
      pose: { deep: .34, paper: Number(card.classList.contains('feature')), melt: 1, at: [.5, .5] }
    };
    artByBox.set(box, art);
    card.addEventListener('pointermove', (e) => {
      if (e.pointerType === 'touch' || !MOVES.matches) return;
      const rect = card.getBoundingClientRect();
      art.handX = ((e.clientX - rect.left) / rect.width - .5) * -.55;
      art.handY = ((e.clientY - rect.top) / rect.height - .5) * -.38;
      wake();
    }, { passive: true });
    card.addEventListener('pointerleave', () => { art.handX = art.handY = 0; wake(); });
    sizes.observe(box);
    view.observe(box);
  }
  addEventListener('scroll', () => { if (MOVES.matches) wake(); }, { passive: true });
  document.addEventListener('visibilitychange', wake);
  MOVES.addEventListener('change', wake);
}
const directory = work.querySelector('details');
directory.addEventListener('click', (event) => {
  if (event.target.closest('a')) directory.open = false;
});
directory.addEventListener('keydown', (event) => {
  if (event.key !== 'Escape' || !directory.open) return;
  directory.open = false;
  directory.querySelector('summary').focus();
});
work.classList.add('flat');
const approach = new IntersectionObserver(([entry]) => {
  if (!entry.isIntersecting) return;
  approach.disconnect();
  posters();
}, { rootMargin: '65% 0px' });
approach.observe(work);
