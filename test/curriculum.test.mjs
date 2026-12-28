// The landing-page catalog (src/courses/curriculum.js) stays in step with
// docs/CURRICULUM.md, the course registry and the artwork folders.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { CURRICULUM, FUTURE_IDEAS, catalog, artFor } from '../src/courses/curriculum.js';
import { COURSES } from '../src/courses/index.js';

const root = new URL('../', import.meta.url);
const ART = new URL('assets/courses/', root);

function curriculumTable() {
  const md = readFileSync(new URL('docs/CURRICULUM.md', root), 'utf8');
  const rows = [];
  for (const line of md.split('\n')) {
    const m = /^\|\s*(\d+)\s*\|[^|]*\|\s*`([^`]+)`\s*\|/.exec(line);
    if (m) rows.push({ n: Number(m[1]), id: m[2] });
  }
  return rows;
}

function futureTable() {
  const md = readFileSync(new URL('docs/CURRICULUM.md', root), 'utf8');
  const part = md.split('## Future ideas')[1].split('\n## ')[0];
  const rows = [];
  for (const line of part.split('\n')) {
    const m = /^\|\s*([^|`]+?)\s*\|\s*`([^`]+)`\s*\|\s*([a-z-]+)\s*\|/.exec(line);
    if (m) rows.push({ title: m[1], id: m[2], group: m[3] });
  }
  return rows;
}

// Width and height of a WebP (lossy VP8, lossless VP8L or extended VP8X).
function webpSize(buf) {
  assert.equal(buf.toString('ascii', 0, 4), 'RIFF');
  assert.equal(buf.toString('ascii', 8, 12), 'WEBP');
  const kind = buf.toString('ascii', 12, 16);
  if (kind === 'VP8 ') return { w: buf.readUInt16LE(26) & 0x3fff, h: buf.readUInt16LE(28) & 0x3fff };
  if (kind === 'VP8L') {
    const b = buf.readUInt32LE(21);
    return { w: (b & 0x3fff) + 1, h: ((b >> 14) & 0x3fff) + 1 };
  }
  if (kind === 'VP8X') return { w: buf.readUIntLE(24, 3) + 1, h: buf.readUIntLE(27, 3) + 1 };
  throw new Error('unknown WebP chunk ' + kind);
}

test('catalog rows match docs/CURRICULUM.md (ids and order)', () => {
  const table = curriculumTable();
  assert.ok(table.length >= 20);
  assert.deepEqual(CURRICULUM.map((r) => r.id), table.map((r) => r.id));
  for (const row of CURRICULUM) {
    assert.ok(row.title && row.title.length <= 60, row.id);
    assert.ok(row.line && row.line.length <= 90, `${row.id}: one short line`);
  }
});

test('future ideas match the "Future ideas" table and are not on the landing page', () => {
  assert.deepEqual(FUTURE_IDEAS.map((r) => [r.id, r.title, r.group]), futureTable().map((r) => [r.id, r.title, r.group]));
  const shown = new Set(CURRICULUM.map((r) => r.id));
  for (const r of FUTURE_IDEAS) assert.ok(!shown.has(r.id), `${r.id} is both shown and a future idea`);
  assert.equal(new Set([...shown, ...FUTURE_IDEAS.map((r) => r.id)]).size, CURRICULUM.length + FUTURE_IDEAS.length, 'ids are unique');
  const ids = new Set(catalog(COURSES).map((c) => c.id));
  for (const r of FUTURE_IDEAS) assert.ok(!ids.has(r.id), `${r.id} has a card`);
});

test('every registered course has a curriculum row (so its card sits in order)', () => {
  const ids = new Set(CURRICULUM.map((r) => r.id));
  for (const c of COURSES) assert.ok(ids.has(c.id), `${c.id} missing from src/courses/curriculum.js and docs/CURRICULUM.md`);
});

test('art: true exactly when both 2:1 images exist; every image belongs to a known id', () => {
  for (const row of [...CURRICULUM, ...FUTURE_IDEAS]) {
    const small = new URL(`640/${row.id}.webp`, ART);
    const big = new URL(`1280/${row.id}.webp`, ART);
    assert.equal(existsSync(small) && existsSync(big), row.art, `${row.id}: art flag vs files`);
    if (!row.art) continue;
    assert.deepEqual(webpSize(readFileSync(small)), { w: 640, h: 320 }, `${row.id} 640`);
    assert.deepEqual(webpSize(readFileSync(big)), { w: 1280, h: 640 }, `${row.id} 1280`);
  }
  const ids = new Set([...CURRICULUM, ...FUTURE_IDEAS].map((r) => r.id));
  for (const size of ['640', '1280']) {
    for (const f of readdirSync(new URL(size + '/', ART))) {
      assert.match(f, /^[a-z0-9-]+\.webp$/, f);
      assert.ok(ids.has(f.replace(/\.webp$/, '')), `${size}/${f} belongs to no CURRICULUM or FUTURE_IDEAS id`);
    }
  }
  assert.deepEqual(artFor('vor'), {
    src: 'assets/courses/640/vor.webp',
    srcset: 'assets/courses/640/vor.webp 640w, assets/courses/1280/vor.webp 1280w',
    width: 1280, height: 640
  });
});

test('catalog: released from the registry, planned otherwise, unknown released courses appended', () => {
  const cards = catalog(COURSES);
  assert.equal(cards.length, CURRICULUM.length);
  for (const card of cards) {
    const course = COURSES.find((c) => c.id === card.id);
    assert.equal(card.released, !!course, card.id);
    if (course) assert.equal(card.title, course.title);
  }
  const extra = { id: 'renamed', title: 'Renamed course', summary: 'First sentence. Second one.', items: [] };
  const more = catalog([...COURSES, extra]);
  assert.equal(more.length, CURRICULUM.length + 1);
  assert.deepEqual({ ...more.at(-1), course: null }, { id: 'renamed', number: CURRICULUM.length + 1, released: true,
    title: 'Renamed course', line: 'First sentence.', art: null, course: null });
  const none = catalog([]);
  assert.ok(none.every((c) => !c.released));
});
