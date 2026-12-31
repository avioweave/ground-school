// The vendored cross-school helper (vendor/avioweave-credentials/), written by
// `npm run sync-credentials`, must be exactly the tag package.json pins, so the page never
// drifts from the pin.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join, relative } from 'node:path';

const root = new URL('..', import.meta.url).pathname;
const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
const vendored = join(root, 'vendor', 'avioweave-credentials');
const installed = join(root, 'node_modules', '@avioweave', 'credentials');
const files = (dir) => readdirSync(dir).flatMap((f) => { const p = join(dir, f); return statSync(p).isDirectory() ? files(p) : [p]; });
const list = (dir, only) => files(dir).map((p) => relative(dir, p)).filter((p) => only.some((o) => p === o || p.startsWith(o + '/'))).sort();
const SHIPPED = ['src', 'README.md', 'LICENSE', 'package.json'];

test('the vendored credentials module is the tag package.json pins', () => {
  const want = pkg.devDependencies['@avioweave/credentials'];
  assert.match(want, /#v(\d+\.\d+\.\d+)$/);
  const have = JSON.parse(readFileSync(join(vendored, 'package.json'), 'utf8')).version;
  assert.equal(have, /#v(\d+\.\d+\.\d+)$/.exec(want)[1], `vendored ${have}, package.json wants ${want}: run npm install && npm run sync-credentials`);
  assert.match(readFileSync(join(vendored, 'VERSION.md'), 'utf8'), new RegExp(`Version: ${have.replace(/\./g, '\\.')}`));
});

test('app.js imports recordCompletion from the pack-neutral credit bridge', () => {
  const app = readFileSync(join(root, 'src', 'app.js'), 'utf8');
  assert.match(app, /from '\.\/credit-bridge\.js'/);
});

test('the vendored credentials module matches the installed package byte for byte', (t) => {
  if (!existsSync(join(installed, 'package.json'))) { t.skip('credentials not installed (run npm install to compare)'); return; }
  const a = list(installed, SHIPPED), b = list(vendored, SHIPPED);
  assert.deepEqual(b, a, 'same files: run npm run sync-credentials');
  for (const f of a) assert.ok(readFileSync(join(installed, f)).equals(readFileSync(join(vendored, f))), `${f} differs: run npm run sync-credentials`);
});
