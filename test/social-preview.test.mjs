import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const PAGES = 'https://lewismoten.github.io/avioweave-ground-school/';

test('social preview: index.html has link-preview tags with absolute Pages URLs', () => {
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  const meta = (attr, name) => html.match(new RegExp(`<meta ${attr}="${name}" content="([^"]+)"`))?.[1];
  assert.equal(meta('property', 'og:image'), PAGES + 'docs/social-preview.png');
  assert.equal(meta('name', 'twitter:image'), PAGES + 'docs/social-preview.png');
  assert.equal(meta('property', 'og:title'), 'AvioWeave Ground School');
  assert.ok(meta('property', 'og:description').length > 40);
  assert.equal(meta('name', 'twitter:card'), 'summary_large_image');
});

test('social preview: docs/social-preview.png is a 1280x640 PNG', () => {
  const png = readFileSync(new URL('../docs/social-preview.png', import.meta.url));
  assert.equal(png.subarray(1, 4).toString(), 'PNG');
  assert.equal(png.readUInt32BE(16), 1280);
  assert.equal(png.readUInt32BE(20), 640);
});

test('social preview: tiles are marked ready only from the course registry (truthful)', () => {
  const src = readFileSync(new URL('../docs/social-preview.html', import.meta.url), 'utf8');
  assert.match(src, /import \{ COURSES, FUTURE_COURSES \} from '\.\.\/src\/courses\/index\.js'/);
  assert.match(src, /const ready = t\.ids\.some\(\(id\) => released\.has\(id\)\)/);
  assert.ok((src.match(/\{ ids: \[/g) || []).length >= 8, 'at least 8 course tiles');
});
