import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const PAGES = 'https://avioweave.github.io/ground-school/';

test('social preview: index.html has link-preview tags with absolute Pages URLs', () => {
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  const meta = (attr, name) => html.match(new RegExp(`<meta ${attr}="${name}" content="([^"]+)"`))?.[1];
  // Lewis's own artwork (also the GitHub social preview) is the link preview.
  assert.equal(meta('property', 'og:image'), PAGES + 'docs/social-preview.jpg');
  assert.equal(meta('name', 'twitter:image'), PAGES + 'docs/social-preview.jpg');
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

test('social preview: docs/social-preview.jpg is a 1280x640 JPEG and the README banner is 640x320', () => {
  const size = (file) => {
    const b = readFileSync(new URL(file, import.meta.url));
    assert.equal(b.readUInt16BE(0), 0xffd8, `${file} is a JPEG`);
    for (let i = 2; i < b.length;) {
      const marker = b.readUInt16BE(i);
      if (marker >= 0xffc0 && marker <= 0xffc3) return [b.readUInt16BE(i + 7), b.readUInt16BE(i + 5)];
      i += 2 + b.readUInt16BE(i + 2);
    }
    throw new Error(`no size in ${file}`);
  };
  assert.deepEqual(size('../docs/social-preview.jpg'), [1280, 640]);
  assert.deepEqual(size('../docs/social-preview-640.jpg'), [640, 320]);
  assert.match(readFileSync(new URL('../README.md', import.meta.url), 'utf8'), /^(<a href="https:\/\/avioweave\.github\.io\/"><img [^\n]+><\/a>\n\n)?# AvioWeave Ground School\n\n(<img [^\n]+>\n\n+)?!\[[^\]]+\]\(docs\/social-preview-640\.jpg\)/);
});

test('social preview: tiles are marked ready only from the course registry (truthful)', () => {
  const src = readFileSync(new URL('../docs/social-preview.html', import.meta.url), 'utf8');
  assert.match(src, /import \{ COURSES, FUTURE_COURSES \} from '\.\.\/src\/courses\/index\.js'/);
  assert.match(src, /const ready = t\.ids\.some\(\(id\) => released\.has\(id\)\)/);
  assert.ok((src.match(/\{ ids: \[/g) || []).length >= 8, 'at least 8 course tiles');
});
