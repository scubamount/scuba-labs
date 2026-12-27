const outline = document.querySelector('.outline');
const toggle = outline.querySelector('button');
const caption = toggle.querySelector('span');
const chapters = Array.from(outline.querySelectorAll('a:not([href="#top"])'), link => ({
  link, heading: document.getElementById(link.hash.slice(1))
}));
const compact = matchMedia('(max-width: 900px)');

function close() {
  toggle.setAttribute('aria-expanded', 'false');
}

toggle.addEventListener('click', () => {
  toggle.setAttribute('aria-expanded', String(toggle.getAttribute('aria-expanded') !== 'true'));
});
outline.addEventListener('keydown', event => {
  if (event.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') {
    close();
    toggle.focus();
  }
});
outline.addEventListener('focusout', event => {
  if (!outline.contains(event.relatedTarget)) close();
});
document.addEventListener('click', event => {
  if (!toggle.contains(event.target)) close();
});
compact.addEventListener('change', close);
toggle.hidden = false;

// Follow the heading at the reading line, including headings too close to the
// footer to reach the top. Navigation itself stays with the browser.
let current, frame = 0;
function locate() {
  frame = 0;
  const bottom = scrollY + innerHeight >= document.documentElement.scrollHeight - 1;
  const line = Math.max(80, innerHeight * .22);
  const next = bottom ? chapters.at(-1) : chapters.findLast(({ heading }) => heading.getBoundingClientRect().top <= line);
  if (next === current) return;
  current?.link.removeAttribute('aria-current');
  current = next;
  current?.link.setAttribute('aria-current', 'location');
  caption.textContent = current?.link.textContent ?? '';
}
function schedule() { frame ||= requestAnimationFrame(locate); }
addEventListener('scroll', schedule, { passive: true });
addEventListener('resize', schedule);
new ResizeObserver(schedule).observe(document.querySelector('article'));
locate();
