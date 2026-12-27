// Show both comparisons until the switch is ready.
const chooser = document.querySelector('.model-choice');
const comparisons = document.querySelectorAll('.replay article');
const choices = chooser.querySelectorAll('input');
const inspect = document.querySelector('.comparison .route');
const example = new URL(inspect.href);
const prints = document.querySelector('.case-prints');
const plates = prints.querySelectorAll('figure');
plates.forEach((plate, i) => {
  const target = new URL(example);
  target.searchParams.set('model', choices[i].value);
  for (const key of plate.querySelectorAll('a')) {
    target.searchParams.set('subset', key.dataset.subset);
    key.href = target.pathname + target.search + target.hash;
  }
});
function selectModel() {
  comparisons.forEach((panel, i) => {
    panel.hidden = !choices[i].checked;
    plates[i].inert = panel.hidden;
  });
  example.searchParams.set('model', chooser.querySelector(':checked').value);
  inspect.href = example.pathname + example.search + example.hash;
}
chooser.addEventListener('change', selectModel);
addEventListener('pageshow', selectModel);
selectModel();
chooser.hidden = false;
prints.hidden = false;
