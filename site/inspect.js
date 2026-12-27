import data from './decide-data.js';

const { models, pairs, shown } = data;

const box = document.querySelector('.examples');
const picker = box.querySelector('#model'), subset = box.querySelector('#subset');
const previous = box.querySelector('#prev'), next = box.querySelector('#next');
const position = box.querySelector('output'), number = box.querySelector('#pair');
const fields = box.querySelectorAll('dd');
const labels = { y: 'Yes', n: 'No', '?': 'Review' };
const all = pairs.map((_, i) => i);
let model, groups, rows = all, cursor = pairs.findIndex((pair) => pair[2] === shown);

function render() {
  const i = rows[cursor];
  const [gold, source, claim] = pairs[i];
  position.value = `${cursor + 1} / ${rows.length}`;
  previous.disabled = next.disabled = rows.length < 2;
  number.textContent = `Pair ${i + 1} of ${pairs.length} · ${model.name}`;
  const values = [source, claim, labels[gold], labels[model.alone[i]], labels[model.said[i]]];
  fields.forEach((field, index) => { field.textContent = values[index]; });
}

function selectModel() {
  // Keep the pair in view so readers can compare both models on the same claim.
  cursor = rows[cursor];
  model = models[picker.selectedIndex];
  groups = { all, right: [], wrong: [], review: [], fixed: [], broken: [], miss: [], accepted: [], rejected: [] };
  for (const i of all) {
    const gold = pairs[i][0], before = model.alone[i], after = model.said[i];
    if (after === '?') {
      groups.review.push(i);
    } else if (after !== gold) {
      groups.wrong.push(i);
      groups[before === gold ? 'broken' : 'miss'].push(i);
      groups[after === 'y' ? 'accepted' : 'rejected'].push(i);
    } else {
      groups.right.push(i);
      if (before !== gold) groups.fixed.push(i);
    }
  }
  for (const option of subset.options) option.disabled = !groups[option.value].length;
  subset.value = 'all';
  rows = all;
  render();
}

function selectSubset() {
  rows = groups[subset.value];
  cursor = 0;
  render();
}

const params = new URLSearchParams(location.search);
const requested = params.get('model'), filter = params.get('subset');
if (models.some((item) => item.name === requested)) picker.value = requested;
picker.addEventListener('change', selectModel);
subset.addEventListener('change', selectSubset);
previous.addEventListener('click', () => { cursor = (cursor + rows.length - 1) % rows.length; render(); });
next.addEventListener('click', () => { cursor = (cursor + 1) % rows.length; render(); });
selectModel();
if (filter && filter !== 'all' && Array.from(subset.options).some((option) => option.value === filter && !option.disabled)) {
  subset.value = filter;
  selectSubset();
}
box.querySelector('.chooser').hidden = false;
