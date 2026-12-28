// Platform pieces every course relies on: progress import keys and the tool result hook.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { COURSES, DEV_COURSES } from '../src/courses/index.js';
import { exportProgress, parseImport, PROGRESS_KEY } from '../src/storage.js';
import dial from '../src/tools/dial/index.js';
import { readFileSync } from 'node:fs';

for (const course of [...COURSES, ...DEV_COURSES]) {
  test(`progress export and import round trip: every ${course.id} card comes back`, () => {
    const cards = {};
    course.items.forEach((item, i) => { cards[`${course.id}:${item.id}`] = { id: item.id, box: i % 6, seen: 2, right: 1, wrong: 1 }; });
    const back = parseImport(exportProgress({ cards, settings: { course: course.id } }));
    assert.deepEqual(Object.keys(back.cards).sort(), Object.keys(cards).sort());
    for (const [k, c] of Object.entries(cards)) assert.equal(back.cards[k].box, c.box, k);
    assert.equal(back.settings.course, course.id);
  });
}

test('progress keys: real item ids pass, junk is refused', () => {
  for (const k of ['phonetic:B', 'instruments:airspeed', 'airport:sign-hold', '_example:points', 'vor:to_from', 'x:a.b']) assert.ok(PROGRESS_KEY.test(k), k);
  for (const k of ['bad key', 'phonetic:', ':B', 'Phonetic:B', 'a:b c', 'a:b:c', 'a:<script>', 'a:' + 'x'.repeat(65)]) assert.ok(!PROGRESS_KEY.test(k), k);
});

test('tool result hook: the dial has onResult; the page calls it after checking an interactive answer', () => {
  const src = readFileSync(new URL('../src/tools/dial/index.js', import.meta.url), 'utf8');
  assert.match(src, /onResult\(result, prompt\)/);
  const app = readFileSync(new URL('../src/app.js', import.meta.url), 'utf8');
  assert.match(app, /state\.tool\?\.onResult\?\.\(result, p\)/);
  const api = readFileSync(new URL('../docs/COURSE-API.md', import.meta.url), 'utf8');
  assert.match(api, /### `onResult\(result, prompt\)`/);
  assert.equal(typeof dial.mount, 'function');
  for (const t of ['plotter', 'vor']) assert.match(readFileSync(new URL(`../src/tools/${t}/index.js`, import.meta.url), 'utf8'), /onResult\(result/, t);
  assert.doesNotMatch(readFileSync(new URL('../src/courses/plotter/index.js', import.meta.url), 'utf8'), /showAnswer\(\)/, 'check() stays pure');
});
