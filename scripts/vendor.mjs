#!/usr/bin/env node
// Copies design files into a project, and records where they came from.
//   node scripts/vendor.mjs ../scubadive           copy the files that ../scubadive/flame-carbon.json asks for
//   node scripts/vendor.mjs ../scubadive --check   fail if one of them differs from its record or from this source
//   --record images/brand/flame-carbon.json        the record is in this file of the project, not in its root
// flame-carbon.json holds { "project": "<id>", "files": { "<path in the project>": "<path in design-system/>" } }.
// A project gets the shared files and its own marks, so it needs nothing from this repository when it runs or builds.
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, posix, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..'), args = process.argv.slice(2), check = args.includes('--check');
const at = args.indexOf('--record'), place = at < 0 ? 'flame-carbon.json' : args[at + 1], target = args[0];
if (!target) throw new Error('usage: vendor.mjs <project folder> [--check] [--record <file>]');
const book = join(resolve(target), place), record = JSON.parse(readFileSync(book, 'utf8'));
const manifest = JSON.parse(readFileSync(join(root, 'design-system/manifest.json'), 'utf8'));
if (!manifest.projects.some((p) => p.id === record.project)) throw new Error(`no project ${record.project}`);
const sha = (path) => createHash('sha256').update(readFileSync(path)).digest('hex');
const git = (...args) => execFileSync('git', ['-C', root, ...args], { encoding: 'utf8' }).trim();
if (!check && git('status', '--porcelain', '--', 'design-system')) throw new Error('commit design-system first: the record names a commit');
for (const from of Object.values(record.files)) if (from !== posix.normalize(from) || !existsSync(join(root, 'design-system', from))) throw new Error(`design-system has no ${from}`);
for (const f of Object.values(record.files).filter((f) => f.endsWith('.woff2'))) { const licence = `fonts/${f.includes('host-grotesk') ? 'HostGrotesk' : 'MartianMono'}-OFL.txt`; if (!Object.values(record.files).includes(licence)) throw new Error(`${f} travels with ${licence}: add it to the record`); }
if (Object.values(record.files).includes('crew.js')) for (const f of ['diver.js', 'drip.js', 'crew.css', 'crew.png']) if (!Object.values(record.files).includes(f)) throw new Error(`crew.js needs ${f}: add it to the record`);
if (Object.values(record.files).some((f) => ['diver.js', 'solid.js'].includes(f)) && !Object.values(record.files).includes('THIRD-PARTY.txt')) throw new Error('diver.js and solid.js hold code of others: add THIRD-PARTY.txt to the record');
const wrong = [], sums = {};
for (const [to, from] of Object.entries(record.files)) {
  const [kind, owner] = from.split('/'), own = ['icons', 'lockups', 'templates', 'tapes'].includes(kind);
  if (from.includes('..') || to.includes('..') || (own && ![record.project, 'scuba-labs'].includes(owner.replace('.svg', '')))) throw new Error(`${record.project} cannot take ${from}`);
  const source = join(root, 'design-system', from), copy = join(resolve(target), to);
  if (check) {
    if (!existsSync(copy)) wrong.push(`missing ${to}`);
    else if (sha(copy) !== record.sha256?.[to]) wrong.push(`${to} differs from its record`);
    else if (sha(copy) !== sha(source)) wrong.push(`${to} is older than ${from}`);
  } else { mkdirSync(dirname(copy), { recursive: true }); copyFileSync(source, copy); sums[to] = sha(copy); }
}
if (check) { if (wrong.length) { console.error(wrong.join('\n')); process.exit(1); } console.log(`${Object.keys(record.files).length} design files match ${record.design}`); }
else {
  const commit = git('log', '-1', '--format=%H', '--', 'design-system');
  writeFileSync(book, JSON.stringify({ design: `${manifest.name} ${manifest.version}`, source: 'https://github.com/scubamount/scuba-labs', commit, project: record.project, files: record.files, sha256: sums }, null, 2) + '\n');
  console.log(`${Object.keys(sums).length} files from ${commit.slice(0, 10)}`);
}
