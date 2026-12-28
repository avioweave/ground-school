// The vendored 3D model (vendor/avioweave-hangar/) and three.js (vendor/three/), written by `npm run sync-hangar`,
// must be exactly the versions package.json pins, so the page never drifts from the pin.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join, relative } from 'node:path';

const root = new URL('..', import.meta.url).pathname;
const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
const vendored = join(root, 'vendor', 'avioweave-hangar');
const installed = join(root, 'node_modules', '@lewismoten', 'avioweave-hangar');
const files = (dir) => readdirSync(dir).flatMap((f) => { const p = join(dir, f); return statSync(p).isDirectory() ? files(p) : [p]; });
const list = (dir, only) => files(dir).map((p) => relative(dir, p)).filter((p) => only.some((o) => p === o || p.startsWith(o + '/'))).sort();
const SHIPPED = ['src', 'README.md', 'LICENSE', 'package.json'];

test('the vendored hangar is the tag package.json pins', () => {
  const want = pkg.devDependencies['@lewismoten/avioweave-hangar'];
  assert.match(want, /#v(\d+\.\d+\.\d+)$/);
  const have = JSON.parse(readFileSync(join(vendored, 'package.json'), 'utf8')).version;
  assert.equal(have, /#v(\d+\.\d+\.\d+)$/.exec(want)[1], `vendored ${have}, package.json wants ${want}: run npm install && npm run sync-hangar`);
  assert.match(readFileSync(join(vendored, 'VERSION.md'), 'utf8'), new RegExp(`Version: ${have.replace(/\./g, '\\.')}`));
  assert.match(readFileSync(join(vendored, 'src', 'index.js'), 'utf8'), new RegExp(`VERSION = '${have.replace(/\./g, '\\.')}'`));
});

test('the vendored three.js is the version package.json pins', () => {
  const want = pkg.devDependencies.three;
  assert.match(want, /^\d+\.\d+\.\d+$/, 'pin three exactly');
  const rev = /const t="(\d+)"/.exec(readFileSync(join(root, 'vendor', 'three', 'three.module.min.js'), 'utf8').slice(0, 2000));
  assert.ok(rev, 'REVISION found');
  assert.equal(rev[1], want.split('.')[1]);
  assert.match(readFileSync(join(root, 'vendor', 'three', 'VERSION.md'), 'utf8'), new RegExp(`Version: ${want.replace(/\./g, '\\.')}`));
  assert.ok(existsSync(join(root, 'vendor', 'three', 'LICENSE')));
});

test('index.html maps three to the vendored copy (no CDN)', () => {
  const html = readFileSync(join(root, 'index.html'), 'utf8');
  const m = /<script type="importmap">([\s\S]*?)<\/script>/.exec(html);
  assert.ok(m, 'import map present');
  const map = JSON.parse(m[1]);
  assert.equal(map.imports.three, './vendor/three/three.module.min.js');
  assert.ok(html.indexOf('type="importmap"') < html.indexOf('type="module"'), 'import map before any module script');
  assert.ok(!/https?:\/\/[^"']*(unpkg|jsdelivr|cdnjs|esm\.sh)/.test(html));
});

test('the vendored hangar matches the installed package byte for byte', (t) => {
  if (!existsSync(join(installed, 'package.json'))) { t.skip('hangar not installed (run npm install to compare)'); return; }
  const a = list(installed, SHIPPED), b = list(vendored, SHIPPED);
  assert.deepEqual(b, a, 'same files: run npm run sync-hangar');
  for (const f of a) assert.ok(readFileSync(join(installed, f)).equals(readFileSync(join(vendored, f))), `${f} differs: run npm run sync-hangar`);
});
