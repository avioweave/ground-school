// Compare questions (docs/COURSE-API.md "Compare questions"): prompts with
// kind 'compare' show two similar things side by side (an engine compare scene
// with exactly two sides, or a course scene that draws both, such as plane3d's
// compare) and are answered with one key from 2-4 options.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { COURSES } from '../src/courses/index.js';
import { makeRng, nextPrompt, whyFor } from '../src/drill.js';
import { newCard, introduce } from '../src/scheduler.js';

// Courses with compare questions, and the items that must get one.
export const COMPARE_COURSES = {
  parts: ['wingpos', 'gearkind', 'bracing', 'entry'],
  weather: ['c-cumulus', 'c-cumulonimbus', 'c-stratus', 'c-nimbostratus', 'c-altocumulus', 'c-cirrus', 'c-lenticular'],
  airspace: ['cls-c', 'cls-d', 'cls-e', 'cls-e7', 'cls-g']
};

const T0 = 1_800_000_000_000;
const cardsFor = (course) => Object.fromEntries(course.items.map((it) => [it.id, { ...introduce(newCard(it.id), T0 - 86_400_000), due: T0 - 1000 }]));
const twoSides = (scene) => !!scene && ((Array.isArray(scene.compare) && scene.compare.length === 2 && scene.compare.every(Boolean)) || !!(scene.plane && scene.plane.compare));

function comparePrompts(course, seeds = 240) {
  const out = [];
  const cards = cardsFor(course);
  for (const lv of course.levels) for (let s = 0; s < seeds; s++) {
    const p = nextPrompt(course, cards, { levelId: lv.id, rng: makeRng(3300 + s * 7), now: T0 + s * 1013 });
    if (p && !p.intro && p.kind === 'compare') out.push(p);
  }
  return out;
}

for (const [id, items] of Object.entries(COMPARE_COURSES)) {
  test(`compare questions: ${id}`, () => {
    const course = COURSES.find((c) => c.id === id);
    assert.ok(course, id);
    const ps = comparePrompts(course);
    const seen = new Set(ps.map((p) => p.items[0]));
    for (const it of items) assert.ok(seen.has(it), `${id}: ${it} gets a compare question`);
    for (const p of ps) {
      assert.ok(twoSides(p.scene), `${p.items[0]}: two things side by side`);
      assert.equal(p.answer.type, 'choose');
      const n = p.answer.options.length;
      assert.ok(n >= 2 && n <= 4, 'one key from 2-4 options');
      assert.equal(p.check(p.solution).correct, true, 'its solution is right');
      assert.equal(p.check((p.solution + 1) % n).correct, false, 'another key is wrong');
      assert.ok(whyFor(p, course), `${p.items[0]}: a why line`);
    }
    // Which side is right varies, so a learner cannot learn "always left".
    const lr = ps.filter((p) => p.answer.options.length === 2 && p.answer.options[0].label === 'Left');
    assert.ok(new Set(lr.map((p) => p.solution)).size === 2, 'both left and right answers come up');
  });
}

test('the plane3d compare scenes put each trainer on both sides', () => {
  const ps = comparePrompts(COURSES.find((c) => c.id === 'parts'));
  const modes = new Set(ps.map((p) => p.scene.plane.compare));
  assert.deepEqual([...modes].sort(), [true, 'swap'].sort());
});
