#!/usr/bin/env node
// Makes the PNG files from the SVG files with rsvg-convert (librsvg). Run it after generate-assets.py changes a mark.
//   node scripts/render-png.mjs [project id]
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '../design-system'), only = process.argv[2];
for (const { id } of JSON.parse(readFileSync(join(root, 'manifest.json'), 'utf8')).projects.filter((p) => !only || p.id === only)) {
  for (const [from, to, w, h] of [[`icons/${id}/favicon`, `icons/${id}/favicon-32`, 32, 32], [`icons/${id}/tile`, `icons/${id}/tile-128`, 128, 128], [`icons/${id}/tile`, `icons/${id}/tile-512`, 512, 512]])
    execFileSync('rsvg-convert', ['-w', w, '-h', h, '-o', join(root, `${to}.png`), join(root, `${from}.svg`)]);
  console.log(id);
}
