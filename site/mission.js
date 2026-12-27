import { portrait } from './gaze.js';
import { still, watchLinks } from './site.js';

const mask = document.querySelector('.mission-mask');
const links = document.querySelectorAll('.mission a');
let moved = true;
const wake = portrait(mask, {
  pose: { at: [.5, .27], zoom: 2.06, blocks: 0, melt: .4, bleed: .6, cascade: 1 },
  watch: (change) => watchLinks(links, change),
  display: (ready) => mask.classList.toggle('printed', ready),
  measure(pose) {
    moved = true;
    const small = mask.clientWidth < 200;
    pose.stacked = small;
    pose.width = small ? 120 : 240;
    pose.height = small ? 100 : 200;
    pose.tail = small ? 12 : 24;
  },
  draw(ink, pose) {
    if (moved) {
      const r = mask.getBoundingClientRect();
      const p = still.matches ? .5 : Math.min(1, Math.max(0, (innerHeight - r.top) / (innerHeight + r.height)));
      pose.reach = .14 + .86 * Math.min(1, p * 1.6);
      pose.run = p * 260;
      pose.fall = Math.max(0, (p - .74) / .26);
      moved = false;
    }
    ink.draw(pose);
  }
});

// Let the ink lengthen under the mask as the tools come into view, without pinning the list.
function pull() {
  moved = true;
  wake();
}
addEventListener('scroll', () => { if (!still.matches) pull(); }, { passive: true });
still.addEventListener('change', pull);
