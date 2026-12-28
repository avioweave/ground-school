#!/usr/bin/env node
// Build the picture request list from data/figures.json (docs/FIGURES.md).
//
//   node scripts/figures-request.mjs [--no-wishlist] [--gopher <requests.json>]
//
// 1. Merges new slots from the shared wishlist
//    (~/.hermes/cache/scratch/gs-figures/wanted.jsonl, one {course, slot, title,
//    purpose, prompt, alt?} per line) into data/figures.json as "wanted".
// 2. Writes docs/FIGURE-REQUESTS.md: a ChatGPT-ready instruction block and a
//    table of every wanted slot, grouped by course.
// 3. Upserts the Gopher It request file (gopher-it/v1): one request per batch
//    of up to 25 slots, key figures-batch-<n>; a batch whose slots are all
//    delivered gets withdrawn: true. Other keys in the file are kept.
//
// Batches are cut from the manifest in its order (append-only), so a slot
// never moves to another batch when others are delivered.

import { readFileSync, writeFileSync, existsSync, renameSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { homedir } from 'node:os';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const MANIFEST = join(ROOT, 'data', 'figures.json');
const DOC = join(ROOT, 'docs', 'FIGURE-REQUESTS.md');
const WISHLIST = join(homedir(), '.hermes/cache/scratch/gs-figures/wanted.jsonl');
const args = process.argv.slice(2);
const opt = (name, dflt) => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : dflt; };
const GOPHER = opt('--gopher', join(homedir(), 'files/private/ground-school-requests/requests.json'));
export const BATCH = 25;
const SLUG = /^[a-z0-9-]+$/;

export const STYLE = 'Match the existing AvioWeave Ground School course art: clean semi-realistic illustration, calm navy/cyan-friendly palette, soft natural light. No brands, logos, aircraft registrations, tail numbers or insignia. Minimal text (none is best). Any aircraft is a generic small single-engine airplane, small and in the background.';

export function instructions() {
  return [
    'Please make the pictures listed in the table below for AvioWeave Ground School (a free flight-school study site).',
    '',
    '- Size: 1200 x 900 pixels (4:3, landscape), PNG. One picture per row.',
    '- File name: exactly the "File name" column, e.g. `weather__cloud-cumulus.png` (course, two underscores, slot).',
    `- Style for every picture: ${STYLE}`,
    '- These are scene-setting pictures of the real world (sky, weather, places). Do not add labels, arrows, signs, gauges, chart symbols or readable instruments: the site draws anything where exact detail is the lesson.',
    '- Keep the subject the row describes clearly recognizable; nothing else needs to be exact.',
    '- When done, return all the pictures together in one .zip file.'
  ].join('\n');
}

const cell = (s) => String(s ?? '').replace(/\|/g, '/').replace(/\s+/g, ' ').trim();
export const fileName = (f) => `${f.course}__${f.slot}.png`;

export function table(slots) {
  const rows = ['| File name | Course | What it shows | Picture idea |', '|---|---|---|---|'];
  const byCourse = new Map();
  for (const f of slots) { if (!byCourse.has(f.course)) byCourse.set(f.course, []); byCourse.get(f.course).push(f); }
  for (const [course, list] of byCourse) for (const f of list) rows.push(`| ${fileName(f)} | ${cell(course)} | ${cell(f.title)} | ${cell(f.prompt)} |`);
  return rows.join('\n');
}

export function batches(manifest) {
  const out = [];
  for (let i = 0; i < manifest.length; i += BATCH) out.push({ n: out.length + 1, slots: manifest.slice(i, i + BATCH) });
  return out;
}

// The instruction block sets style, size and the no-logo rules for every row,
// so drop a wish's own "Photorealistic ... 4:3" wrapper (it fights the style).
export const cleanPrompt = (p) => {
  const t = String(p).trim()
    .replace(/^image:\s*/i, '')
    .replace(/^photo-?realistic\s+(4:3\s+)?(image\s+of\s+)?/i, '')
    .replace(/[,;.]?\s*4:3\.?$/i, '')
    .trim();
  return t.charAt(0).toUpperCase() + t.slice(1);
};

export function mergeWishlist(manifest, lines) {
  const have = new Set(manifest.map((f) => `${f.course}/${f.slot}`));
  const added = [];
  for (const line of lines) {
    if (!line.trim()) continue;
    let w; try { w = JSON.parse(line); } catch { continue; }
    if (!w || !SLUG.test(w.course || '') || !SLUG.test(w.slot || '') || !w.title || !w.prompt) continue;
    const key = `${w.course}/${w.slot}`;
    if (have.has(key)) continue;
    have.add(key);
    const f = { course: w.course, slot: w.slot, title: w.title, purpose: w.purpose || '', prompt: cleanPrompt(w.prompt), status: 'wanted', alt: w.alt || w.title };
    manifest.push(f); added.push(f);
  }
  return added;
}

export function gopherRequests(manifest) {
  return batches(manifest).map(({ n, slots }) => {
    const wanted = slots.filter((f) => f.status !== 'delivered');
    const courses = [...new Set(slots.map((f) => f.course))].join(', ');
    const req = {
      key: `figures-batch-${n}`,
      title: `Ground School pictures, batch ${n}: ${wanted.length} picture${wanted.length === 1 ? '' : 's'} (${courses})`,
      details: `${instructions()}\n\n${table(wanted)}\n\nCopy this whole text into ChatGPT, then upload the zip it returns here.`,
      kind: 'files',
      accept: '.zip, .png, .webp',
      priority: 4,
      project: 'Ground School images',
      where: 'Make them with ChatGPT image generation (paste the text above).'
    };
    if (!wanted.length) req.withdrawn = true;
    return req;
  });
}

function main() {
  const manifest = JSON.parse(readFileSync(MANIFEST, 'utf8'));
  if (!args.includes('--no-wishlist') && existsSync(WISHLIST)) {
    const added = mergeWishlist(manifest, readFileSync(WISHLIST, 'utf8').split('\n'));
    if (added.length) {
      writeFileSync(MANIFEST, JSON.stringify(manifest, null, 2) + '\n');
      console.log(`wishlist: added ${added.length} slot(s): ${added.map((f) => `${f.course}/${f.slot}`).join(', ')}`);
    }
  }
  const wanted = manifest.filter((f) => f.status !== 'delivered');
  const counts = {};
  for (const f of manifest) counts[f.course] = (counts[f.course] || 0) + 1;
  const doc = [
    '# Picture requests',
    '',
    `Generated by \`node scripts/figures-request.mjs\` from \`data/figures.json\`. ${wanted.length} wanted, ${manifest.length - wanted.length} delivered. Standard and workflow: [FIGURES.md](FIGURES.md).`,
    '',
    'Copy everything inside the box below into ChatGPT (one batch of up to 25 at a time is easiest), then run',
    '`python3 scripts/import-figures.py <the zip>`.',
    '',
    '```text',
    instructions(),
    '',
    table(wanted),
    '```',
    '',
    '## Slots per course',
    '',
    '| Course | Slots | Delivered |',
    '|---|---|---|',
    ...Object.entries(counts).map(([c, n]) => `| ${c} | ${n} | ${manifest.filter((f) => f.course === c && f.status === 'delivered').length} |`),
    ''
  ].join('\n');
  writeFileSync(DOC, doc);
  console.log(`wrote ${DOC}: ${wanted.length} wanted`);

  let file = { format: 'gopher-it/v1', requests: [] };
  if (existsSync(GOPHER)) { try { file = JSON.parse(readFileSync(GOPHER, 'utf8')); } catch { /* rewrite */ } }
  const list = Array.isArray(file) ? file : file.requests || file.items || [];
  const mine = gopherRequests(manifest);
  const keys = new Set(mine.map((r) => r.key));
  const merged = [...list.filter((r) => !keys.has(r.key)), ...mine];
  mkdirSync(dirname(GOPHER), { recursive: true });
  writeFileSync(GOPHER + '.tmp', JSON.stringify({ format: 'gopher-it/v1', requests: merged }, null, 2) + '\n');
  renameSync(GOPHER + '.tmp', GOPHER);
  console.log(`wrote ${GOPHER}: ${mine.map((r) => r.key + (r.withdrawn ? ' (withdrawn)' : '')).join(', ')}`);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) main();
