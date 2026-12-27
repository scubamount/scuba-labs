// The research links and evidence are usable without motion.
export const still = matchMedia('(prefers-reduced-motion: reduce)');
// Text rises once, and only when it starts below the first screen.
if (!still.matches) {
  const seen = new IntersectionObserver((list) => { for (const e of list) if (e.isIntersecting) { e.target.classList.remove('low'); seen.unobserve(e.target); } }, { rootMargin: '0px 0px -8% 0px' });
  for (const el of document.querySelectorAll('[data-rise]')) if (el.getBoundingClientRect().top > innerHeight) { el.classList.add('low'); seen.observe(el); }
}

export function watchLinks(links, change) {
  let active = null, hover = null, focus = null, touch = null, frame = null;
  function select(link) {
    if (frame !== null) cancelAnimationFrame(frame);
    frame = null;
    if (active === link) return;
    active = link;
    change(link);
  }
  // A leave or blur can be followed by another link's enter or focus before paint.
  function leave() {
    if (frame === null) frame = requestAnimationFrame(() => {
      frame = null;
      select(focus ?? hover);
    });
  }
  function enter(e) {
    if (e.pointerType === 'touch') return;
    hover = e.currentTarget;
    select(hover);
  }
  function exit(e) {
    if (e.pointerType === 'touch' || hover !== e.currentTarget) return;
    hover = null;
    if (active === e.currentTarget) leave();
  }
  function gain(e) {
    if (!e.currentTarget.matches(':focus-visible')) return;
    focus = e.currentTarget;
    select(focus);
  }
  function lose(e) {
    if (focus !== e.currentTarget) return;
    focus = null;
    if (active === e.currentTarget) leave();
  }
  function press(e) {
    if (e.pointerType !== 'touch') return;
    touch = e.pointerId;
    hover = focus = null;
    select(e.currentTarget);
  }
  function release(e) {
    if (touch !== e.pointerId) return;
    touch = null;
    select(focus ?? hover);
  }
  function reset() {
    hover = focus = touch = null;
    select(null);
  }
  for (const link of links) {
    link.addEventListener('pointerenter', enter);
    link.addEventListener('pointerleave', exit);
    link.addEventListener('pointerdown', press);
    link.addEventListener('focus', gain);
    link.addEventListener('blur', lose);
  }
  document.addEventListener('pointerup', release);
  document.addEventListener('pointercancel', release);
  document.addEventListener('pointerleave', (e) => { if (e.pointerType !== 'touch') reset(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) reset(); });
  addEventListener('blur', reset);
  addEventListener('beforeprint', reset);
  still.addEventListener('change', () => { if (still.matches) reset(); });
}

export function watchHero(change) {
  const signs = new Map();
  for (const el of document.querySelectorAll('.first .stack [data-of]')) {
    const id = el.dataset.of;
    if (!signs.has(id)) signs.set(id, []);
    signs.get(id).push(el);
  }
  let current = 'scuba-labs';
  watchLinks(document.querySelectorAll('.first .top a, .first .map-nodes a'), (link) => {
    const id = link?.dataset.id ?? 'scuba-labs';
    if (id !== current) {
      for (const el of signs.get(current)) el.classList.remove('on');
      for (const el of signs.get(id)) el.classList.add('on');
      current = id;
    }
    change(link);
  });
}

const end = () => { for (const el of document.querySelectorAll('.low')) el.classList.remove('low'); };
still.addEventListener('change', () => { if (still.matches) end(); });
addEventListener('beforeprint', end);
