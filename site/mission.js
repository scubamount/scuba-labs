// The mission: a headline, and a list that finishes its sentence. While the scene holds, the scroll lights one line after another, and the diver looks at it and wears the symbol of the project that came from it. Then the last words run down out of the mask.
import { cells, diver } from './diver.js';
import { hold } from './scene.js';
const still = matchMedia('(prefers-reduced-motion: reduce)'), limit = (v, m) => Math.max(-m, Math.min(m, v)), share = (v) => Math.min(1, Math.max(0, v)), hash = (n) => { const v = Math.sin(n * 127.1 + 11.7) * 43758.5453; return v - Math.floor(v); };
const box = document.querySelector('.mission'), pin = box.querySelector('.pin'), figure = box.querySelector('.figure'), canvas = figure.querySelector('canvas'), face = box.querySelector('.face'), lines = [...box.querySelectorAll('.fields li')], then = box.querySelector('.then'), [words, how] = then.children;
// Each line has a step of the way: first it changes, and then it stands still to be read. The last step is the end.
const N = lines.length, START = .015, END = .68, LAST = .095, STEP = (END - LAST - START) / N, MOVE = STEP * .58, begins = (i) => START + i * STEP, READ = lines.map((_, i) => [begins(i) + MOVE, begins(i + 1)]);
let at = 1, enter = 1, held = false;
/** How far the change to step i has come. */
const turn = (i) => share((at - begins(i)) / (i < N ? MOVE : END - begins(N)));

const inked = lines.map((line) => line.querySelector('mark'));
const light = () => {
  lines.forEach((line, i) => {
    const mark = inked[i]; line.classList.toggle('on', !held || turn(i) > .3); if (!mark) return;  // a line without a project has no marker
    const ink = held ? `${Math.round(share(turn(i) * 1.5 - .5) * (1 - share(turn(i + 1) * 3)) * 1000) / 10}%` : ''; if (ink !== mark.ink) mark.style.setProperty('--sc-ink', mark.ink = ink);
  });
  // The words run down like the lines of the print, each column in its own time.
  const v = held ? turn(N) : 1; if (v === light.was) return; light.was = v; const n = 40, edge = (i) => Math.round(share(v * 2.3 - .35 - .75 * hash(i)) * 1040) / 10 - 2;
  words.style.clipPath = v < 1 ? `polygon(-2% -6%,102% -6%,${Array.from({ length: n }, (_, k) => { const i = n - 1 - k, y = edge(i); return `${(i + 1) / n * 104 - 2}% ${y}%,${i / n * 104 - 2}% ${y}%`; }).join()})` : '';
  how.style.clipPath = v < 1 ? `inset(0 ${100 - 100 * share((v - .72) / .28)}% 0 0)` : '';
};

const one = diver(canvas, (works) => appear(works)); let appear;
if (one) {
  // The eye on a grid of 20 by 20 cells. Between two symbols the cells of the old one fall, lie in a heap, and rise as the next one.
  const C = 1.6, G = 20, FAMILY = 'M3.95 25h17.1', pad = document.createElement('canvas').getContext('2d'); pad.lineCap = 'square'; pad.miterLimit = 10;
  const shape = (d) => { const path = new Path2D(d || FAMILY), all = []; pad.lineWidth = d ? 3.1 : 4.6; for (let i = 0; i < G; i++) for (let j = G - 1; j >= 0; j--) if (pad.isPointInStroke(path, (i + .5) * C, (j + .5) * C)) all.push([i, j]); return all; };
  const signs = ['', ...lines.map((line) => line.dataset.d), ''], shapes = signs.map(shape);
  const heap = (n, seed) => { const high = Array(G).fill(0); return Array.from({ length: n }, (_, k) => { const want = (k + .5) / n * G; let best = 0, low = 1e9; for (let i = 0; i < G; i++) { const cost = high[i] * 1.6 + Math.abs(i - want) * .8 + hash(i * 7 + k + seed) * 1.5; if (cost < low) { low = cost; best = i; } } return [best, G - 1 - high[best]++]; }); };
  const heaps = signs.slice(1).map((_, i) => heap(Math.max(shapes[i].length, shapes[i + 1].length), i * 31));
  const eye = (i, t) => (x) => {
    const old = shapes[i], next = shapes[i + 1], lie = heaps[i], n = lie.length; x.translate(29, 19); x.scale(.76 * C, .76 * C); x.fillStyle = '#fff';
    lie.forEach(([hx, hy], k) => {
      const [ax, ay] = old[Math.floor(k * old.length / n)], [bx, by] = next[Math.floor(k * next.length / n)], down = share((t - .14 * hash(k)) / .36), up = share((t - .5 - .14 * hash(k + 99)) / .36), e = 1 - (1 - up) ** 3;
      x.fillRect(Math.round(up ? hx + (bx - hx) * e : ax + (hx - ax) * down), Math.round(up ? hy + (by - hy) * e : ay + (hy - ay) * down * down), 1.02, 1.02);
    });
  };
  const now = { yaw: .4, pitch: 0, reach: 0 }; let size, seen = false, shown = '', hand = null, last = 0, frame = 0, come = 1;
  // The mask and its hood are as large as their room allows. The lines hang down behind the last words.
  const measure = () => {
    const b = figure.getBoundingClientRect(), f = face.getBoundingClientRect(), a = then.getBoundingClientRect(), W = figure.clientWidth, all = figure.clientHeight, tail = Math.round(b.bottom - a.top), H = all - tail, { cell, ...cut } = cells(canvas, W, all), wide = Math.min(f.width, f.height / .77), zoom = wide * 2.317 / H, x = f.left + f.width / 2 - b.left, y = f.bottom - b.top - wide * .303, top = pin.getBoundingClientRect().top;
    size = { ...cut, tail: Math.round(tail / cell), zoom, at: [x / W, 1 - y / H - .1028 * zoom], x: b.left + x, y: b.top + y - top, lines: lines.map((line) => { const r = line.firstElementChild.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2 - top]; }) };
  };
  const draw = () => {
    let i = 0; while (i < N && at > begins(i + 1)) i += 1; const t = turn(i), key = `${i} ${t}`;
    if (key !== shown) { shown = key; one.sign(t <= 0 || signs[i] === signs[i + 1] ? signs[i] : t >= 1 ? signs[i + 1] : eye(i, t)); }
    const v = turn(N), { lines: _, ...o } = size;
    one.draw({ ...o, ...now, blocks: 0, melt: .4, bleed: .6, run: at * 260, open: still.matches ? 1 : Math.min(come, share(enter * 1.2 - .1)), hush: v > 0 ? [Math.round(o.tail * (1 - share(v * 1.6))), o.tail] : [0, 0] });
  };
  /** The head turns to a place in the window. */
  const aim = ([x, y]) => ({ yaw: limit((size.x - x) / innerWidth * 1.15, .5), pitch: limit((y - size.y) / innerHeight * .5, .3) });
  const goal = () => {
    const v = turn(N), reach = enter < 1 ? 0 : .55; let i = 0; while (i < N - 1 && at > begins(i + 1) + MOVE / 2) i += 1;
    return { ...(hand ?? (held && v > .5 ? { yaw: .16, pitch: .02 } : aim(size.lines[held ? i : N >> 1]))), reach };
  };
  const step = (time) => {
    frame = 0; if (!one.ready) { box.classList.add('flat'); return; } const ms = last ? Math.min(50, time - last) : 16, e = still.matches ? 1 : 1 - Math.exp(-ms / 130), to = goal(); let far = 0; for (const k in to) { now[k] += (to[k] - now[k]) * e; far += Math.abs(to[k] - now[k]); } come = Math.min(1, come + ms / 900); draw(); last = far > .002 || come < 1 ? time : 0; if (last && seen) wake();
  }, wake = () => { frame ||= requestAnimationFrame(step); };
  pin.addEventListener('pointermove', (e) => { if (e.pointerType === 'touch' || still.matches) return; hand = aim([e.clientX, e.clientY - pin.getBoundingClientRect().top]); wake(); }, { passive: true });
  pin.addEventListener('pointerleave', () => { hand = null; wake(); });
  canvas.addEventListener('webglcontextlost', () => box.classList.add('flat'));
  // Who gets here before the diver can be drawn sees the still picture, and then he arrives in blocks.
  appear = (works = true) => { if (works && seen && !still.matches && box.classList.contains('flat')) come = 0; box.classList.toggle('flat', !works); if (seen) wake(); };
  box.addEventListener('scene', () => { if (seen) wake(); });
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) { measure(); wake(); } }, { rootMargin: '80px' }).observe(figure);
  const sizes = new ResizeObserver(() => { measure(); if (seen) wake(); }); for (const e of [pin, face]) sizes.observe(e);  // the face gets another width when the words beside it do, and the box does not
  document.fonts.ready.then(() => { measure(); if (seen) wake(); }); measure();
} else box.classList.add('flat');

hold(box, (p, up, stands) => { at = p; enter = up; held = stands; light(); box.dispatchEvent(new Event('scene')); }, { pace: 1.3, own: 7, stops: [...READ, END] });
