import { diver } from './diver.js';
import { still } from './site.js';

const limit = (v, max) => Math.max(-max, Math.min(max, v));

// The GPU only needs a new pose during a turn or a change of ink. Breathing moves the finished print.
export function portrait(box, { pose, watch, measure, draw, display, pointer, observe = [] }) {
  const canvas = box.querySelector('canvas');
  const pair = pose.cascade === undefined ? null : ['', ''];
  let ink, visible = false, frame = 0, link = null, sign = '', pressedAt = 0;
  let fromX = 0, fromY = 0, yaw = 0, pitch = 0, turnAt = -260, idle = 0;
  let cursorX, cursorY, printed = '';
  pose.yaw = pose.pitch = pose.slip = 0;
  pose.seed = 1;

  function wake() {
    if (!frame && visible && !document.hidden && ink?.ready) frame = requestAnimationFrame(step);
  }
  function step(time) {
    frame = 0;
    if (sign !== printed) {
      if (pair) {
        pair[0] = printed;
        pair[1] = sign;
      }
      ink.sign(pair ?? sign);
      printed = sign;
    }
    const t = still.matches ? 1 : Math.min(1, Math.max(0, (time - turnAt) / 260));
    const ease = (1 - t) ** 3;
    pose.yaw = yaw + (fromX - yaw) * ease;
    pose.pitch = pitch + (fromY - pitch) * ease;
    // Advance the previous turn before retargeting, even if the pointer moves on every frame.
    if (cursorX !== undefined) {
      aim(cursorX, cursorY);
      cursorX = undefined;
    }
    const remaining = pressedAt && !still.matches ? Math.max(0, 1 - Math.max(0, time - pressedAt) / 280) : 0;
    if (pair) pose.cascade = 1 - remaining;
    else pose.slip = remaining;
    const more = draw(ink, pose, time);
    if (more || t < 1 || remaining) wake();
  }
  function turn(x, y) {
    if (yaw === x && pitch === y) return;
    fromX = pose.yaw;
    fromY = pose.pitch;
    yaw = x;
    pitch = y;
    turnAt = performance.now();
    wake();
  }
  function aim(x, y) {
    const r = box.getBoundingClientRect();
    const dx = r.left + r.width * pose.at[0] - x;
    const eye = (1 - pose.at[1] - .1028 * pose.zoom) * (1 - pose.tail / pose.height);
    const dy = y - r.top - r.height * eye;
    const pitch = dy / innerHeight * (pose.stacked ? .3 : .7);
    turn(limit(dx / innerWidth * 1.15, .55), Math.max(-.11, Math.min(.3, pitch)));
  }
  function pointAtLink() {
    if (!link || still.matches) return turn(0, 0);
    const r = link.getBoundingClientRect();
    aim(r.left + r.width / 2, r.top + r.height / 2);
  }
  watch((next) => {
    clearTimeout(idle);
    cursorX = undefined;
    link = next;
    const path = link?.dataset.d || '';
    if (sign !== path) {
      sign = path;
      pose.seed += 1.7;
      pressedAt = still.matches ? 0 : performance.now();
      wake();
    }
    if (ink) pointAtLink();
  });
  if (pointer) {
    const rest = () => { cursorX = undefined; if (!link) turn(0, 0); };
    pointer.addEventListener('pointermove', (e) => {
      if (!visible || link || !ink?.ready || still.matches || e.pointerType === 'touch') return;
      cursorX = e.clientX;
      cursorY = e.clientY;
      wake();
      clearTimeout(idle);
      idle = setTimeout(rest, 900);
    }, { passive: true });
    pointer.addEventListener('pointerleave', rest);
  }

  function resize() {
    measure(pose);
    pointAtLink();
    wake();
  }
  function sync() {
    const live = visible && !document.hidden && ink?.ready;
    box.classList.toggle('breathing', !!live);
    if (live) wake();
    else {
      cancelAnimationFrame(frame);
      frame = 0;
    }
  }
  function ready(works = true) {
    display(works);
    sync();
  }
  const viewport = new IntersectionObserver((entries) => {
    visible = entries.at(-1).isIntersecting;
    if (visible && !ink) {
      ink = diver(canvas, ready);
      if (!ink) {
        viewport.disconnect();
        display(false);
        return;
      }
      if (pair) ink.sign(pair);
      canvas.addEventListener('webglcontextlost', () => ready(false));
      const sizes = new ResizeObserver(resize);
      sizes.observe(box);
      for (const el of observe) sizes.observe(el);
      resize();
    }
    sync();
  });
  viewport.observe(box);
  document.addEventListener('visibilitychange', sync);
  still.addEventListener('change', () => {
    pressedAt = 0;
    cursorX = undefined;
    pointAtLink();
    wake();
  });
  return wake;
}
