const trials = document.querySelectorAll('.climb input[name="trial"]');

function selectLinkedTrial() {
  for (const trial of trials) {
    if (location.hash === `#${trial.id}`) trial.checked = true;
  }
}

selectLinkedTrial();
window.addEventListener('hashchange', selectLinkedTrial);

for (const trial of trials) {
  trial.addEventListener('keydown', event => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key !== 'Home' && event.key !== 'End') return;
    event.preventDefault();
    const next = trials[event.key === 'Home' ? 0 : trials.length - 1];
    next.checked = true;
    next.focus();
  });
}
