const ranking = document.querySelector('.decision-rank fieldset');
const pairs = document.getElementById('by-pairs');
const centroids = document.getElementById('centroids');
const rule = document.getElementById('state-rule');

function rankMethods() {
  const higher = pairs.checked ? rule : centroids;
  const lower = pairs.checked ? centroids : rule;
  if (higher.nextElementSibling === lower) return;

  lower.before(higher);
  higher.className = 'rise';
  lower.className = 'fall';
  ranking.querySelector('[role="status"]').textContent = pairs.checked
    ? 'The state-only rule ranks second with 3 complete pairs. Class centroids get 2.'
    : 'Class centroids rank second with 10 correct decisions. The state-only rule gets 9.';
}

ranking.hidden = false;
ranking.addEventListener('change', rankMethods);
window.addEventListener('pageshow', rankMethods);
