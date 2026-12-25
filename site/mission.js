// What we believe: six needs, and the tool for each. While the scene holds, the scroll lights one line after another, and the diver looks at it and wears its tool. Then the answer runs down out of the mask.
import { cells, diver } from './diver.js';
import { hold, MOVES } from './scene.js';
const still = matchMedia('(prefers-reduced-motion: reduce)'), limit = (v, m) => Math.max(-m, Math.min(m, v)), share = (v) => Math.min(1, Math.max(0, v)), hash = (n) => { const v = Math.sin(n * 127.1 + 11.7) * 43758.5453; return v - Math.floor(v); };
const box = document.querySelector('.mission'), pin = box.querySelector('.pin'), figure = box.querySelector('.figure'), canvas = figure.querySelector('canvas'), face = box.querySelector('.face'), lines = [...box.querySelectorAll('.needs a')], marks = lines.map((a) => a.querySelector('mark')), answer = box.querySelector('.answer'), [words, how] = answer.children;
// Each line has a step of the way: first it changes, and then it stands still to be read. The last step is the answer.
const N = lines.length, START = .015, END = .68, LAST = .095, STEP = (END - LAST - START) / N, MOVE = STEP * .58, begins = (i) => START + i * STEP, READ = lines.map((_, i) => [begins(i) + MOVE, begins(i + 1)]);
let at = 1, enter = 1, held = false;
/** How far the change to step i has come. */
const turn = (i) => share((at - begins(i)) / (i < N ? MOVE : END - begins(N)));

const light = () => {
  lines.forEach((a, i) => {
    a.parentElement.classList.toggle('on', !held || turn(i) > .3);
    if (held) marks[i].style.setProperty('--sc-ink', `${Math.round(share(turn(i) * 1.5 - .5) * (1 - share(turn(i + 1) * 3)) * 1000) / 10}%`); else marks[i].style.removeProperty('--sc-ink');
  });
  // The words run down like the lines of the print, each column in its own time.
  const v = turn(N), n = 40, edge = (i) => Math.round(share(v * 2.3 - .35 - .75 * hash(i)) * 1040) / 10 - 2;
  words.style.clipPath = held && v < 1 ? `polygon(-2% -6%,102% -6%,${Array.from({ length: n }, (_, k) => { const i = n - 1 - k, y = edge(i); return `${(i + 1) / n * 104 - 2}% ${y}%,${i / n * 104 - 2}% ${y}%`; }).join()})` : '';
  how.style.clipPath = held && v < 1 ? `inset(0 ${100 - 100 * share((v - .72) / .28)}% 0 0)` : '';
};

const one = diver(canvas);
if (one) {
  // The eye on a grid of 20 by 20 cells. Between two tools the cells of the old symbol fall, lie in a heap, and rise as the next one.
  const C = 1.6, G = 20, FAMILY = 'M3.95 25h17.1', pad = document.createElement('canvas').getContext('2d'); pad.lineCap = 'square'; pad.miterLimit = 10;
  const shape = (d) => { const path = new Path2D(d || FAMILY), all = []; pad.lineWidth = d ? 3.1 : 4.6; for (let i = 0; i < G; i++) for (let j = G - 1; j >= 0; j--) if (pad.isPointInStroke(path, (i + .5) * C, (j + .5) * C)) all.push([i, j]); return all; };
  const signs = ['', ...lines.map((a) => a.dataset.d), ''], shapes = signs.map(shape);
  const heap = (n, seed) => { const high = Array(G).fill(0); return Array.from({ length: n }, (_, k) => { const want = (k + .5) / n * G; let best = 0, low = 1e9; for (let i = 0; i < G; i++) { const cost = high[i] * 1.6 + Math.abs(i - want) * .8 + hash(i * 7 + k + seed) * 1.5; if (cost < low) { low = cost; best = i; } } return [best, G - 1 - high[best]++]; }); };
  const heaps = signs.slice(1).map((_, i) => heap(Math.max(shapes[i].length, shapes[i + 1].length), i * 31));
  const eye = (i, t) => (x) => {
    const old = shapes[i], next = shapes[i + 1], lie = heaps[i], n = lie.length; x.translate(29, 19); x.scale(.76 * C, .76 * C); x.fillStyle = '#fff';
    lie.forEach(([hx, hy], k) => {
      const [ax, ay] = old[Math.floor(k * old.length / n)], [bx, by] = next[Math.floor(k * next.length / n)], down = share((t - .14 * hash(k)) / .36), up = share((t - .5 - .14 * hash(k + 99)) / .36), e = 1 - (1 - up) ** 3;
      x.fillRect(Math.round(up ? hx + (bx - hx) * e : ax + (hx - ax) * down), Math.round(up ? hy + (by - hy) * e : ay + (hy - ay) * down * down), 1.02, 1.02);
    });
  };
  const now = { yaw: .4, pitch: 0, reach: 0 }; let size, seen = false, shown = '', hand = null, last = 0, frame = 0;
  // The mask is as large as its room allows, and stands in the middle of it.
  const measure = () => {
    const b = figure.getBoundingClientRect(), f = face.getBoundingClientRect(), a = answer.getBoundingClientRect(), W = figure.clientWidth, tail = Math.round(figure.clientHeight * .24), H = figure.clientHeight - tail, { cell, ...cut } = cells(canvas, W, H + tail), wide = Math.min(f.width, f.height * 1.65), zoom = wide * 2.317 / H, x = f.left + f.width / 2 - b.left, y = f.top + f.height / 2 - b.top;
    size = { ...cut, tail: Math.round(tail / cell), zoom, at: [x / W, 1 - y / H - .1028 * zoom], x: f.left + f.width / 2, y, words: [H + tail - (a.top - b.top), H + tail - (a.bottom - b.top)].map((v) => Math.round(v / cell)) };
  };
  const draw = () => {
    let i = 0; while (i < N && at > begins(i + 1)) i += 1; const t = turn(i), key = `${i} ${t}`;
    if (key !== shown) { shown = key; one.sign(t <= 0 ? signs[i] : t >= 1 ? signs[i + 1] : eye(i, t)); }
    const v = turn(N), [top] = size.words;
    one.draw({ ...size, ...now, melt: .4, bleed: .6, run: at * 260, open: still.matches ? 1 : share(enter * 1.2 - .1), hush: v > 0 ? [Math.round(top * (1 - share(v * 1.6))), top] : [0, 0] });
  };
  const goal = () => {
    const v = turn(N); let i = 0; while (i < N - 1 && at > begins(i + 1) + MOVE / 2) i += 1;
    if (!held || v > .5) return { yaw: hand?.yaw ?? .16, pitch: hand?.pitch ?? .02, reach: .55 };
    return { yaw: hand?.yaw ?? .5 - .02 * i, pitch: hand?.pitch ?? -.12 + .06 * i, reach: .55 };
  };
  const step = (time) => {
    frame = 0; const ms = last ? Math.min(50, time - last) : 16, e = still.matches ? 1 : 1 - Math.exp(-ms / 130), to = goal(); let far = 0; for (const k in to) { now[k] += (to[k] - now[k]) * e; far += Math.abs(to[k] - now[k]); } draw(); last = far > .002 ? time : 0; if (last && seen) wake();
  }, wake = () => { frame ||= requestAnimationFrame(step); };
  pin.addEventListener('pointermove', (e) => { if (e.pointerType === 'touch' || still.matches) return; hand = { yaw: limit((size.x - e.clientX) / innerWidth * 1.15, .6), pitch: limit((e.clientY - pin.getBoundingClientRect().top - size.y) / innerHeight * .5, .3) }; wake(); }, { passive: true });
  pin.addEventListener('pointerleave', () => { hand = null; wake(); });
  canvas.addEventListener('webglcontextlost', () => box.classList.add('flat')); canvas.addEventListener('webglcontextrestored', () => box.classList.remove('flat'));
  box.addEventListener('scene', () => { if (seen) wake(); });
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) { measure(); wake(); } }, { rootMargin: '80px' }).observe(figure);
  new ResizeObserver(() => { measure(); if (seen) wake(); }).observe(pin); document.fonts.ready.then(() => { measure(); if (seen) wake(); }); measure();
} else box.classList.add('flat');

hold(box, (p, up) => { at = p; enter = up; held = MOVES.matches && box.offsetHeight > pin.offsetHeight + 40; light(); box.dispatchEvent(new Event('scene')); }, { pace: 1.3, own: 7, stops: [...READ, END] });
