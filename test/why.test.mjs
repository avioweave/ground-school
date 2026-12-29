// "Why" lines (docs/COURSE-API.md): after a miss the page shows the right
// answer plus one plain line on why. The line is optional per course, but a
// course listed in WHY_COURSES must give one for every question it asks, and
// every line anywhere must be one short sentence that the page never shows
// before the answer (it is not part of the question, hint, heading or options).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { COURSES } from '../src/courses/index.js';
import { makeRng, nextPrompt, whyFor, WHY_MAX } from '../src/drill.js';
import { newCard, introduce } from '../src/scheduler.js';

// Courses whose every question carries a why line (grow this list per release).
export const WHY_COURSES = ['emergencies', 'airspace', 'vfr', 'weather', 'aeromed', 'certificates', 'airworthy', 'adm', 'night', 'lightgun', 'radio',
  'parts', 'instruments', 'airport', 'aero', 'performance', 'weight', 'compass', 'pitotstatic'];

const T0 = 1_800_000_000_000;
const cardsFor = (course) => Object.fromEntries(course.items.map((it) => [it.id, { ...introduce(newCard(it.id), T0 - 86_400_000), due: T0 - 1000 }]));

function sweep(course, seeds = 80) {
  const out = [];
  const cards = cardsFor(course);
  for (const lv of course.levels) {
    for (let s = 0; s < seeds; s++) {
      const p = nextPrompt(course, cards, { levelId: lv.id, rng: makeRng(9100 + s * 17), now: T0 + s * 991 });
      if (!p || p.intro) continue;
      out.push({ level: lv.id, p });
    }
  }
  return out;
}

const list = (x) => (Array.isArray(x) ? x : []);
const shownBefore = (p) => [p.topic, p.question, p.hint, ...list(p.answer && p.answer.options).map((o) => o && o.label),
  ...list(p.answer && p.answer.choices).map((c) => c && c.label)].filter(Boolean).map(String);

test('whyFor prefers the check result, then the prompt, then the item', () => {
  const course = { itemById: (id) => ({ id, why: 'item line' }) };
  assert.equal(whyFor({ items: ['a'] }, course), 'item line');
  assert.equal(whyFor({ items: ['a'], why: 'prompt line' }, course), 'prompt line');
  assert.equal(whyFor({ items: ['a'], why: 'prompt line' }, course, { why: 'result line' }), 'result line');
  assert.equal(whyFor({ items: ['a'] }, { itemById: () => ({ id: 'a' }) }), '');
  assert.equal(whyFor(null, course), '');
});

for (const course of COURSES) {
  test(`why lines are short, one line and never shown before the answer: ${course.id}`, () => {
    const bad = [];
    let withWhy = 0, total = 0;
    for (const { level, p } of sweep(course, 40)) {
      total++;
      const w = whyFor(p, course);
      if (!w) continue;
      withWhy++;
      if (w.length > WHY_MAX) bad.push(`${level} ${p.items[0]}: ${w.length} chars: ${w}`);
      if (/\n/.test(w)) bad.push(`${level} ${p.items[0]}: more than one line`);
      for (const s of shownBefore(p)) if (s.length > 12 && (s.includes(w) || w === s)) bad.push(`${level} ${p.items[0]}: the why line is on screen before the answer (${s})`);
      if (p.solution !== undefined && typeof p.check === 'function') {
        const r = p.check(p.solution);
        if (r && r.why && r.why.length > WHY_MAX) bad.push(`${level} ${p.items[0]}: result why too long`);
      }
    }
    assert.deepEqual([...new Set(bad)], [], bad.slice(0, 20).join('\n'));
    if (WHY_COURSES.includes(course.id)) assert.equal(withWhy, total, `${course.id}: every question needs a why line (${withWhy}/${total})`);
  });
}

test('the why-line courses are registered', () => {
  const ids = COURSES.map((c) => c.id);
  for (const id of WHY_COURSES) assert.ok(ids.includes(id), id);
});
