// A square keeps its pair number across models, the research note and the share image.
export function decisionPrint({ pairs, models: [model] }, { columns = 20, inspect } = {}) {
  const paths = { right: '', wrong: '', review: '' };
  const counts = { right: 0, wrong: 0, review: 0 };
  pairs.forEach(([label], i) => {
    const answer = model.said[i];
    const kind = answer === '?' ? 'review' : answer === label ? 'right' : 'wrong';
    counts[kind]++;
    paths[kind] += `M${i % columns * 10} ${Math.floor(i / columns) * 10}h8v8h-8z`;
    if (kind === 'wrong') paths[kind] += 'm1.6 1.6h4.8v4.8h-4.8z';
  });
  const key = (kind, label) => {
    const text = `${counts[kind]} ${label}`;
    return inspect && counts[kind] ? `<a data-subset="${kind}" href="${inspect}">${text}</a>` : `<span>${text}</span>`;
  };
  return `<figure class="decision-print">
    <svg viewBox="0 0 ${columns * 10 - 2} ${Math.ceil(pairs.length / columns) * 10 - 2}" aria-hidden="true"><path fill="currentColor" d="${paths.right}"/><path fill="currentColor" fill-rule="evenodd" d="${paths.wrong}"/><path fill="var(--sc-accent)" d="${paths.review}"/></svg>
    <figcaption>${key('right', 'right')}${key('wrong', 'wrong')}${key('review', 'for review')}</figcaption>
  </figure>`;
}
