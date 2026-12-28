#!/usr/bin/env node
// Rewrites the "## Future ideas" block of docs/CURRICULUM.md from data/catalog.json.
//   node scripts/catalog-md.mjs          # write
//   node scripts/catalog-md.mjs --check  # exit 1 when the file is out of date
// The numbered curriculum table above it is edited by hand (owners, release
// versions); test/curriculum.test.mjs checks its ids and order against the catalog.
import { readFileSync, writeFileSync } from 'node:fs';

const root = new URL('../', import.meta.url);
const data = JSON.parse(readFileSync(new URL('data/catalog.json', root), 'utf8'));
const file = new URL('docs/CURRICULUM.md', root);

export function futureBlock() {
  const lines = ['## Future ideas', '',
    'Generated from `data/catalog.json` by `node scripts/catalog-md.mjs`; edit the JSON, then rerun it. Each idea has a',
    'notes page in the site\'s Course catalog (`#/catalog/<id>`). To promote one, move it into the `curriculum` section',
    'of the JSON (and add its row to the table above).', ''];
  for (const s of data.sections) {
    if (s.id === 'curriculum') continue;
    const rows = data.courses.filter((c) => c.section === s.id);
    lines.push(`### ${s.title}`, '', s.line, '', '| Idea | id | Status | Art |', '|---|---|---|---|');
    for (const c of rows) lines.push(`| ${c.title} | \`${c.id}\` | ${data.statuses[c.status]} | ${c.art ? 'yes' : 'not yet'} |`);
    lines.push('');
  }
  return lines.join('\n');
}

export function render(md) {
  const start = md.indexOf('## Future ideas');
  const end = md.indexOf('## Rules for every course');
  if (start < 0 || end < start) throw new Error('docs/CURRICULUM.md needs "## Future ideas" before "## Rules for every course"');
  return md.slice(0, start) + futureBlock() + '\n' + md.slice(end);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const md = readFileSync(file, 'utf8');
  const next = render(md);
  if (process.argv.includes('--check')) {
    if (next !== md) { console.error('docs/CURRICULUM.md is out of date: run node scripts/catalog-md.mjs'); process.exit(1); }
  } else writeFileSync(file, next);
}
