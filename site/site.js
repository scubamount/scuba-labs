// The page is complete without this file. It adds the entrances, and shows the projects one after another on the first screen.
const still = matchMedia('(prefers-reduced-motion: reduce)');
// Text rises once, and only when it starts below the first screen.
if (!still.matches) {
  const seen = new IntersectionObserver((list) => { for (const e of list) if (e.isIntersecting) { e.target.classList.remove('low'); seen.unobserve(e.target); } }, { rootMargin: '0px 0px -8% 0px' });
  for (const el of document.querySelectorAll('[data-rise]')) if (el.getBoundingClientRect().top > innerHeight) { el.classList.add('low'); seen.observe(el); }
}

// The first screen shows one project at a time: its name, its line in Morse, and its symbol on the mask.
const use = (box) => (id) => { for (const el of box.querySelectorAll('[data-of]')) el.classList.toggle('on', el.dataset.of === id); };
const map = document.querySelector('[data-map]'), nodes = [...map.querySelectorAll('[data-id]')];
const mark = use(map), ids = nodes.map((el) => el.dataset.id);
const pick = (id) => { mark(id); map.dispatchEvent(new CustomEvent('pick', { detail: nodes.find((el) => el.dataset.id === id)?.dataset.d ?? '' })); };
const light = (id) => { for (const el of nodes) el.classList.toggle('now', el.dataset.id === id); };

// When it first comes into view it goes through the projects once, 620 ms each, and ends on the family.
const once = (el, share, wait, show) => {
  let timers = [];
  const seen = new IntersectionObserver(([e]) => { if (e.isIntersecting) { seen.disconnect(); timers = [...ids, 'scuba-labs'].map((id, i) => setTimeout(show, wait + i * 620, id)); } }, { threshold: share });
  if (!still.matches) seen.observe(el);
  return () => { seen.disconnect(); timers.forEach(clearTimeout); };
};
// Somebody who scrolls on in the meantime does not see it, and then it costs nothing. Whoever comes back sees the project whose turn it is.
let away = false, turn = null;
const show = (id) => { if (away) turn = id; else { pick(id); light(id); } };
new IntersectionObserver((l) => { away = !l.at(-1).isIntersecting; if (!away && turn) { show(turn); turn = null; } }).observe(map);
const stopTurns = once(map, 0.5, 1200, show), stopMap = () => { stopTurns(); turn = null; };

// In the map, the first pointer or key takes over.
const list = map.querySelector('.map-nodes');
for (const [on, off] of [['pointerover', 'pointerleave'], ['focusin', 'focusout']]) {
  list.addEventListener(on, (e) => { stopMap(); light(''); const id = e.target.closest('[data-id]')?.dataset.id; if (id && e.pointerType !== 'touch') pick(id); });
  list.addEventListener(off, (e) => pick((e.relatedTarget?.closest?.('[data-id]') ?? list.querySelector(':focus-visible'))?.dataset.id ?? 'scuba-labs'));
}

// The mission comes next. Its still picture is fetched when the first screen has all it needs, so it is there if the drawing is not.
addEventListener('load', () => { document.querySelector('.mission').classList.add('soon'); document.querySelector('.work').classList.add('near'); });

const end = () => { stopMap(); light(''); pick('scuba-labs'); for (const el of document.querySelectorAll('.low')) el.classList.remove('low'); };
still.addEventListener('change', () => { if (still.matches) end(); });
addEventListener('beforeprint', end);
