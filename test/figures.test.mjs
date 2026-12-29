// Figure slots (docs/FIGURES.md): manifest, files, sizes, budget, no leaks,
// the request generator and the import script.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync, existsSync, mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { tmpdir } from 'node:os';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { FIGURES, figureHtml, showsFigure, withoutFigure, figureFile } from '../src/figures.js';
import { COURSES } from '../src/courses/index.js';
import { batches, gopherRequests, table, mergeWishlist, BATCH, fileName } from '../scripts/figures-request.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SLUG = /^[a-z0-9-]+$/;
const MB = 1024 * 1024;
export const FIGURE_BUDGET = 5 * MB; // all figure webps together
export const ART_GUARD = 32 * MB;    // all art incl. figures (30.7 MiB at v0.40.4; Lewis's target is 20 MB, parked)

// Width and height from a WebP header (VP8, VP8L, VP8X).
export function webpSize(buf) {
  assert.equal(buf.toString('ascii', 0, 4), 'RIFF');
  assert.equal(buf.toString('ascii', 8, 12), 'WEBP');
  const kind = buf.toString('ascii', 12, 16);
  if (kind === 'VP8 ') return [buf.readUInt16LE(26) & 0x3fff, buf.readUInt16LE(28) & 0x3fff];
  if (kind === 'VP8L') { const b = buf.readUInt32LE(21); return [(b & 0x3fff) + 1, ((b >> 14) & 0x3fff) + 1]; }
  if (kind === 'VP8X') return [1 + buf.readUIntLE(24, 3), 1 + buf.readUIntLE(27, 3)];
  throw new Error('unknown webp ' + kind);
}

const walk = (dir) => (existsSync(dir) ? readdirSync(dir, { withFileTypes: true }).flatMap((d) => (d.isDirectory() ? walk(join(dir, d.name)) : [join(dir, d.name)])) : []);

test('manifest entries are complete and unique', () => {
  assert.ok(Array.isArray(FIGURES) && FIGURES.length > 0);
  const seen = new Set();
  for (const f of FIGURES) {
    for (const k of ['course', 'slot', 'title', 'purpose', 'prompt', 'status', 'alt']) assert.ok(typeof f[k] === 'string' && f[k].trim(), `${f.course}/${f.slot}: ${k}`);
    assert.match(f.course, SLUG); assert.match(f.slot, SLUG);
    assert.ok(['wanted', 'delivered'].includes(f.status), `${f.slot}: status ${f.status}`);
    const key = `${f.course}/${f.slot}`;
    assert.ok(!seen.has(key), `duplicate ${key}`); seen.add(key);
    assert.doesNotMatch(`${f.title} ${f.prompt} ${f.alt}`, /\b(Cessna|Piper|Cirrus SR|Beech|Skyhawk|Garmin|Boeing|Airbus)\b/, `${key}: brand name`);
  }
});

test('delivered <=> both webps exist, at 800x600 and 320x240', () => {
  for (const f of FIGURES) {
    const big = join(ROOT, figureFile(f.course, f.slot)), small = join(ROOT, figureFile(f.course, f.slot, true));
    const both = existsSync(big) && existsSync(small);
    assert.equal(f.status === 'delivered', both, `${f.course}/${f.slot}: status ${f.status} but files ${existsSync(big)}/${existsSync(small)}`);
    if (both) {
      assert.deepEqual(webpSize(readFileSync(big)), [800, 600], big);
      assert.deepEqual(webpSize(readFileSync(small)), [320, 240], small);
    }
  }
});

test('every file in assets/figures belongs to a slot; budget and art guard', () => {
  const keys = new Set(FIGURES.map((f) => `${f.course}/${f.slot}`));
  let total = 0;
  for (const file of walk(join(ROOT, 'assets/figures'))) {
    const m = file.match(/assets\/figures\/(800|320)\/([a-z0-9-]+)\/([a-z0-9-]+)\.webp$/);
    assert.ok(m, `stray file ${file}`);
    assert.ok(keys.has(`${m[2]}/${m[3]}`), `no slot for ${file}`);
    total += statSync(file).size;
  }
  assert.ok(total <= FIGURE_BUDGET, `figures ${(total / MB).toFixed(2)} MB > 5 MB`);
  const art = walk(join(ROOT, 'assets')).reduce((s, f) => s + statSync(f).size, 0);
  assert.ok(art < ART_GUARD, `all art ${(art / MB).toFixed(2)} MB`);
});

test('every figure a course uses is in the manifest', () => {
  const keys = new Set(FIGURES.map((f) => `${f.course}/${f.slot}`));
  for (const c of COURSES) {
    if (!c.items || !c.intro) continue;
    for (const it of c.items) {
      const s = c.intro(it.id)?.scene;
      if (s?.figure) assert.ok(keys.has(`${c.id}/${s.figure}`), `${c.id}/${s.figure} missing from data/figures.json`);
    }
  }
  for (const dir of readdirSync(join(ROOT, 'src/courses'))) {
    if (!statSync(join(ROOT, 'src/courses', dir)).isDirectory()) continue;
    for (const file of walk(join(ROOT, 'src/courses', dir)).filter((f) => f.endsWith('.js'))) {
      for (const m of readFileSync(file, 'utf8').matchAll(/figure:\s*'([a-z0-9-]+)'(?!\s*\+)/g)) assert.ok(keys.has(`${dir}/${m[1]}`), `${dir}/${m[1]} in ${file}`);
    }
  }
});

test('a figure slot sits at the top level of its scene, where the page looks for it', () => {
  // saucer v0.40.x nested `figure` inside `{ saucer: {...} }`: the delivered picture never showed.
  const nested = (o, top, out) => {
    if (!o || typeof o !== 'object') return;
    if (!top && typeof o.figure === 'string') out.push(o.figure);
    for (const v of Object.values(o)) nested(v, false, out);
  };
  for (const c of COURSES) {
    if (!c.items || !c.intro) continue;
    for (const it of c.items) {
      const out = [];
      nested(c.intro(it.id)?.scene, true, out);
      assert.deepEqual(out, [], `${c.id}/${it.id}: figure ${out.join(', ')} is nested inside the scene`);
    }
  }
});

test('placeholder never shows the slot title or alt (no answer leaks)', () => {
  for (const f of FIGURES) {
    const html = figureHtml(f.course, f.slot, { size: 280, reveal: false });
    if (f.status === 'wanted') {
      assert.match(html, /picture coming/);
      assert.match(html, /height:210px/); // 4:3
    }
    const visible = html.replace(/data-figure="[^"]*"|src="[^"]*"/g, '');
    for (const word of [f.title, f.alt]) assert.ok(!visible.includes(word), `${f.slot}: ${word}`);
  }
});

test('figure-only scenes show the figure; scenes with a drawing keep it until delivered', () => {
  // With every slot delivered there is no wanted one: a slot not in the manifest behaves the same way.
  const w = FIGURES.find((f) => f.status === 'wanted') || { course: 'no-course', slot: 'no-slot' };
  assert.equal(showsFigure(w.course, { figure: w.slot }), true);
  const d = FIGURES.find((f) => f.status === 'delivered');
  if (d) assert.equal(showsFigure(d.course, { figure: d.slot, cloud: 'x' }), true, 'a delivered picture replaces the drawing');
  assert.equal(showsFigure(w.course, { figure: w.slot, cloud: 'x' }), false);
  assert.equal(showsFigure(w.course, { cloud: 'x' }), false);
  assert.equal(showsFigure(w.course, null), false);
  assert.deepEqual(withoutFigure({ figure: 'a', cloud: 'x' }), { cloud: 'x' });
});

test('request list: table rows, batches of at most 25, withdrawn when all delivered', () => {
  const fake = Array.from({ length: 60 }, (_, i) => ({ course: i < 30 ? 'aaa' : 'bbb', slot: `s-${i}`, title: `T${i}`, purpose: 'p', prompt: 'a | b', status: i < 25 ? 'delivered' : 'wanted', alt: 'x' }));
  const b = batches(fake);
  assert.equal(b.length, 3);
  assert.ok(b.every((x) => x.slots.length <= BATCH));
  const reqs = gopherRequests(fake);
  assert.deepEqual(reqs.map((r) => r.key), ['figures-batch-1', 'figures-batch-2', 'figures-batch-3']);
  assert.equal(reqs[0].withdrawn, true);
  assert.equal(reqs[1].withdrawn, undefined);
  for (const r of reqs) { assert.equal(r.kind, 'files'); assert.equal(r.priority, 4); assert.equal(r.accept, '.zip, .png, .webp'); assert.match(r.details, /1200 x 900/); }
  assert.ok(reqs[1].details.includes('aaa__s-25.png') && !reqs[1].details.includes('aaa__s-24.png'));
  const t = table(fake.slice(25, 27));
  assert.equal(t.split('\n').length, 4);
  assert.ok(t.includes('a / b'), 'pipes escaped');
  assert.equal(fileName(fake[0]), 'aaa__s-0.png');
  const m = [...fake.slice(0, 1)];
  const added = mergeWishlist(m, ['{"course":"aaa","slot":"s-0","title":"dup","prompt":"x"}', '{"course":"night","slot":"ramp-night","title":"Ramp at night","prompt":"A ramp at night"}', 'junk', '{"course":"Bad Id","slot":"x","title":"t","prompt":"p"}']);
  assert.deepEqual(added.map((f) => f.slot), ['ramp-night']);
  assert.equal(m[1].status, 'wanted');
});

test('docs/FIGURE-REQUESTS.md lists every wanted slot', () => {
  const doc = readFileSync(join(ROOT, 'docs/FIGURE-REQUESTS.md'), 'utf8');
  for (const f of FIGURES.filter((x) => x.status === 'wanted')) assert.ok(doc.includes(fileName(f)), `${fileName(f)} missing: rerun node scripts/figures-request.mjs`);
});

test('import-figures.py makes both webps, flips status, rejects wrong sizes and names', (t) => {
  const py = spawnSync('python3', ['-c', 'import PIL'], { encoding: 'utf8' });
  if (py.status !== 0) { t.skip('python3 with Pillow not available'); return; }
  const dir = mkdtempSync(join(tmpdir(), 'gs-fig-'));
  try {
    mkdirSync(join(dir, 'data')); mkdirSync(join(dir, 'in'));
    const slot = (s) => ({ course: 'demo', slot: s, title: s, purpose: 'p', prompt: 'p', status: 'wanted', alt: 'a' });
    writeFileSync(join(dir, 'data/figures.json'), JSON.stringify([slot('good'), slot('wide')]));
    const mk = spawnSync('python3', ['-c', `from PIL import Image
Image.new('RGB',(1200,900),(20,40,80)).save('${dir}/in/demo__good.png')
Image.new('RGB',(1280,640),(20,40,80)).save('${dir}/in/demo__wide.png')
Image.new('RGB',(1200,900),(20,40,80)).save('${dir}/in/demo__nope.png')`]);
    assert.equal(mk.status, 0, String(mk.stderr));
    const run = spawnSync('python3', [join(ROOT, 'scripts/import-figures.py'), join(dir, 'in')], { encoding: 'utf8', env: { ...process.env, GS_FIGURES_ROOT: dir } });
    assert.equal(run.status, 0, run.stderr);
    assert.match(run.stderr, /demo__wide\.png: 1280x640 is not 4:3/);
    assert.match(run.stderr, /no slot demo\/nope/);
    assert.deepEqual(webpSize(readFileSync(join(dir, 'assets/figures/800/demo/good.webp'))), [800, 600]);
    assert.deepEqual(webpSize(readFileSync(join(dir, 'assets/figures/320/demo/good.webp'))), [320, 240]);
    const man = JSON.parse(readFileSync(join(dir, 'data/figures.json'), 'utf8'));
    assert.deepEqual(man.map((f) => f.status), ['delivered', 'wanted']);
    assert.ok(!existsSync(join(dir, 'assets/figures/800/demo/wide.webp')));
  } finally { rmSync(dir, { recursive: true, force: true }); }
});
