// Bring your own model: 200 questions, a square for each. While the scene holds, the scroll lets a model answer them alone, then with Scuba Decide, and then a bigger model. A square under the pointer shows its question.
import { hold } from './scene.js';
import data from './decide-data.js';
const share = (v) => Math.min(1, Math.max(0, v)), soft = (v) => v * v * (3 - 2 * v);
const box = document.querySelector('.decide'), chart = box.querySelector('.piles'), canvas = chart.querySelector('canvas'), x = canvas.getContext('2d'), piles = [...chart.querySelectorAll('.pile')], room = piles.map((e) => e.querySelector('svg')), sums = piles.map((e) => e.querySelector('.n')), acts = [...box.querySelectorAll('.acts li')], marks = acts.map((e) => e.querySelector('mark')), [source, claim] = box.querySelectorAll('.asked dd'), verdict = box.querySelector('.verdict');
const css = getComputedStyle(document.documentElement), [FLAME, WHITE, MUTED] = ['--sc-accent', '--sc-text', '--sc-muted'].map((n) => css.getPropertyValue(n).trim()), WORD = { y: 'yes', n: 'no' };
const [A, B] = data.models, ACTS = [{ by: A, said: A.alone }, { by: A, said: A.said }, { by: B, said: B.said }], shown = data.pairs.findIndex((p) => p[2] === data.shown), N = data.pairs.length;
/** Where each square lies in each act: its pile, and its place there. The wrong answers lie on top. */
const lay = ACTS.map(({ by, said }) => { const at = []; ['n', '?', 'y'].forEach((c, pile) => { const all = data.pairs.map((p, i) => ({ i, wrong: c !== '?' && p[0] !== c })).filter(({ i }) => said[i] === c).sort((a, b) => a.wrong - b.wrong || by.yes[a.i] - by.yes[b.i] || a.i - b.i); all.forEach(({ i, wrong }, n) => { at[i] = { pile, n, wrong }; }); }); return at; });
const most = Math.max(...lay.flatMap((at) => [0, 1, 2].map((k) => at.filter((s) => s.pile === k).length)));
// Two moves: from alone to Scuba Decide, and from there to the bigger model. Before, between and after them the scene rests.
const MOVE = [[.15, .4], [.54, .77]]; let at = 0, enter = 1, held = false, size, pick = shown, act = -1, spots = [];
const measure = () => {
  const ratio = devicePixelRatio || 1, b = chart.getBoundingClientRect(), r = room.map((e) => e.getBoundingClientRect()), W = r[0].width, H = r[0].bottom - b.top - parseFloat(getComputedStyle(chart).paddingTop) - sums[0].offsetHeight - 6; let n = 4; while (Math.ceil(most / n) * Math.floor(W * ratio / n) > H * ratio) n += 1;
  canvas.width = Math.round(b.width * ratio); canvas.height = Math.round((r[0].bottom - b.top) * ratio); canvas.style.height = `${canvas.height / ratio}px`; drawn = [];  // a new size also empties the canvas
  const step = Math.floor(W * ratio / n), gap = Math.max(2, Math.round(step * .16)); size = { ratio, n, step, gap, side: step - gap, line: Math.max(2, Math.round(step * .12)), left: r.map((q) => Math.round((q.left - b.left) * ratio)), low: canvas.height };
};
const place = ({ pile, n }) => [size.left[pile] + n % size.n * size.step, size.low - (Math.floor(n / size.n) + 1) * size.step + size.gap];
// What stands on the page already. Only what is new is written: each write makes the browser work out a part of the page again.
let drawn = [], counts = [], highs = [], inks = [], told = '';
const draw = () => {
  const s = MOVE.map(([a, b]) => share((at - a) / (b - a))), k = s[1] > 0 ? 1 : 0, now = s[k], count = [0, 0, 0], squares = []; spots = [];
  for (let i = 0; i < N; i++) {
    const from = lay[k][i], to = lay[k + 1][i], order = from.pile === to.pile ? .3 : from.n / most, e = soft(share(now * 1.7 - order * .7)), [x0, y0] = place(from), [x1, y1] = place(to), one = e < .5 ? from : to;
    // The squares fall in while the part comes up, the lowest ones first.
    const fall = 1 - soft(share((enter - .25) * 2.1 - from.n / most * .55)), left = Math.round(x0 + (x1 - x0) * e), top = Math.round(y0 + (y1 - y0) * e - (from.pile === to.pile ? 0 : Math.sin(Math.PI * e) * size.low * .16) - fall * size.low * 1.1);
    spots[i] = [left, top]; squares.push(left, top, one); if (fall < .5) count[one.pile] += 1;
  }
  count.forEach((n, i) => { if (n !== counts[i]) { counts[i] = n; sums[i].firstChild.data = n; piles[i].classList.toggle('none', !n); } const high = `${Math.ceil(n / size.n) * size.step / size.ratio}px`; if (high !== highs[i]) room[i].style.height = highs[i] = high; });
  const mine = (s[1] > .5 ? lay[2] : s[0] > .5 ? lay[1] : lay[0])[pick]; squares.push(pick, mine); if (squares.every((v, i) => v === drawn[i])) return; drawn = squares;
  x.clearRect(0, 0, canvas.width, canvas.height); x.strokeStyle = MUTED; x.lineWidth = size.line;
  for (let i = 0; i < N * 3; i += 3) { const left = squares[i], top = squares[i + 1], one = squares[i + 2]; if (!one.wrong) { x.fillStyle = one.pile === 1 ? FLAME : WHITE; x.fillRect(left, top, size.side, size.side); } else x.strokeRect(left + size.line / 2, top + size.line / 2, size.side - size.line, size.side - size.line); }
  // The corners of the mask stand around the square whose question is shown.
  const [l, t] = spots[pick], o = size.gap + size.line, w = size.side + 2 * o, c = Math.round(w * .3), f = size.line; x.clearRect(l - o + f, t - o + f, w - 2 * f, w - 2 * f); x.fillStyle = WHITE; for (const [i, j] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { x.fillRect(l - o + i * (w - c), t - o + j * (w - f), c, f); x.fillRect(l - o + i * (w - f), t - o + j * (w - c), f, c); }
  const m = Math.round(size.side * .84), d = (size.side - m) >> 1; if (mine.wrong) x.strokeRect(l + d + f / 2, t + d + f / 2, m - f, m - f); else { x.fillStyle = mine.pile === 1 ? FLAME : WHITE; x.fillRect(l + d, t + d, m, m); }
};
const tell = () => {
  const now = at < MOVE[0][0] ? 0 : at < MOVE[1][0] ? 1 : 2, ink = [share((enter - .7) / .3), ...MOVE.map(([a, b]) => share((at - a - (b - a) * .45) / ((b - a) * .5)))];
  marks.forEach((m, i) => { const v = `${Math.round(ink[i] * 1000) / 10}%`; if (v !== inks[i]) m.style.setProperty('--sc-ink', inks[i] = v); });
  if (now !== act) { act = now; acts.forEach((e, i) => e.classList.toggle('on', i === act)); } if (told !== `${act} ${pick}`) { told = `${act} ${pick}`; say(); }
};
const say = () => {
  const [right, from, to] = data.pairs[pick], { by, said } = ACTS[act], a = said[pick], line = a === '?' ? `Scuba Decide asks you. The answer is ${WORD[right]}.` : `${by.name} says ${WORD[a]}. ${a === right ? 'Right.' : 'Wrong.'}`;
  if (source.textContent !== from) source.textContent = from; if (claim.textContent !== to) claim.textContent = to; if (verdict.textContent !== line) { verdict.textContent = line; verdict.className = `verdict ${a === '?' ? 'ask' : a === right ? 'right' : 'wrong'}`; }
};
const still = [source.textContent, claim.textContent, verdict.textContent];
const paint = (p, up, holds) => {
  at = p; enter = up; held = holds; box.classList.toggle('live', held);
  if (held) { if (!size) measure(); tell(); draw(); } else { act = -1; counts = []; highs = []; inks = []; told = ''; [source.textContent, claim.textContent, verdict.textContent] = still; verdict.className = 'verdict'; marks.forEach((m) => m.style.removeProperty('--sc-ink')); room.forEach((e) => e.style.removeProperty('height')); sums.forEach((e) => { e.textContent = e.dataset.n; }); piles.forEach((e) => e.classList.remove('none')); }
};
const again = hold(box, paint, { pace: 1.2, own: 6, stops: [[0, MOVE[0][0] - .04], [MOVE[0][1] + .01, MOVE[1][0] - .01], MOVE[1][1] + .01] });
new ResizeObserver(() => { size = null; again(); }).observe(chart); document.fonts.ready.then(() => { size = null; again(); });
const point = (e) => { if (!held || !size) return; const b = canvas.getBoundingClientRect(), a = (e.clientX - b.left) * size.ratio, c = (e.clientY - b.top) * size.ratio, i = spots.findIndex(([l, t]) => a >= l && a < l + size.step && c >= t && c < t + size.step); if (i >= 0 && i !== pick) { pick = i; tell(); draw(); } };
chart.addEventListener('pointermove', point, { passive: true }); chart.addEventListener('pointerdown', point, { passive: true }); chart.addEventListener('pointerleave', (e) => { if (e.pointerType !== 'touch' && pick !== shown) { pick = shown; if (held) { tell(); draw(); } } });
