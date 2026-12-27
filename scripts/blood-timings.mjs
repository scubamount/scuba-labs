// The first call of each command is a warm-up and is not in the CSV.
export function bloodTimings(csv) {
  const [header, ...lines] = csv.trimEnd().split(/\r?\n/);
  if (header !== 'work,pair,first,python_ns,blood_ns' || lines.length !== 14) throw new Error('Expected two sets of seven timing pairs');
  const rows = lines.map((line, index) => {
    const [work, pair, first, python, blood, extra] = line.split(',');
    const n = index % 7 + 1;
    if (work !== (index < 7 ? 'version' : 'brief') || pair !== String(n) || first !== (n % 2 ? 'blood' : 'python') ||
      extra !== undefined || ![python, blood].every((t) => /^[1-9]\d*$/.test(t) && Number.isSafeInteger(+t))) {
      throw new Error(`Invalid pair on line ${index + 2} of timings.csv`);
    }
    return { pair, first, python: +python, blood: +blood };
  });
  const version = rows.slice(0, 7), brief = rows.slice(7);
  const ms = (ns) => (ns / 1e6).toFixed(2);
  const median = (set, key) => set.map((r) => r[key]).sort((a, b) => a - b)[3];
  function result(sample) {
    const python = median(sample, 'python'), blood = median(sample, 'blood');
    return { python: ms(python), blood: ms(blood), ratio: (python / blood).toFixed(1), saved: ms(python - blood) };
  }
  const start = result(version), read = result(brief);
  const tr = (label, r) => `<tr><th scope="row">${label}</th><td>${r.python}</td><td>${r.blood}</td><td>${r.ratio}×</td></tr>`;
  const summary = `<table class="results timings">
    <caption>Inflight · median time in milliseconds</caption>
    <thead><tr><th scope="col">Command</th><th scope="col">Python</th><th scope="col">Blood</th><th scope="col">Ratio</th></tr></thead>
    <tbody>${tr('Version', start)}${tr('32 tasks', read)}</tbody>
  </table>`;
  const pairs = (label, sample) => `<table class="results"><caption>${label} · milliseconds</caption>
    <thead><tr><th scope="col">Pair</th><th scope="col">First</th><th scope="col">Python</th><th scope="col">Blood</th></tr></thead>
    <tbody>${sample.map((r) => `<tr><th scope="row">${r.pair}</th><td>${r.first === 'blood' ? 'Blood' : 'Python'}</td><td>${ms(r.python)}</td><td>${ms(r.blood)}</td></tr>`).join('')}</tbody>
  </table>`;

  // Keep a common zero and one lane per pair. Every observation is in the tables below.
  const maxNs = Math.max(...brief.flatMap((r) => [r.python, r.blood]));
  const step = Math.ceil(maxNs / (6 * 5e6)) * 5e6;
  const x = (ns) => (15 + 320 * ns / (6 * step)).toFixed(2);
  const grid = Array.from({ length: 7 }, (_, i) => `<path d="M${x(i * step)} 9v144"/><text x="${x(i * step)}" y="173">${i * step / 1e6}</text>`);
  const lanes = brief.map((r, i) => {
    const y = 15 + i * 22;
    return `<line x1="${x(r.blood)}" x2="${x(r.python)}" y1="${y}" y2="${y}"/><circle cx="${x(r.blood)}" cy="${y}" r="5"/><rect x="${x(r.python)}" y="${y - 4}" width="8" height="8" transform="translate(-4 0)"/>`;
  });
  const plot = `<figure class="print pairs"><p>32 tasks · seven paired runs</p>
    <svg viewBox="0 0 350 182" role="img" aria-label="Time to read 32 tasks. Each line joins the two process times for one pair. Exact values are available in the timing file.">${grid.join('')}${lanes.join('')}</svg>
    <figcaption><span>Blood</span><span>Python</span>Time (ms)</figcaption></figure>`;
  return {
    bloodPlot: plot, bloodTable: summary, rawPairs: pairs('32 tasks', brief) + pairs('Version', version),
    pythonTime: read.python, bloodTime: read.blood, briefRatio: read.ratio, briefSaved: read.saved, versionSaved: start.saved
  };
}
