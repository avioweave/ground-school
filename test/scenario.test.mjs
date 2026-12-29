// Scenario questions (docs/COURSE-API.md "Scenario questions"): a short
// situation needing several facts at once, 1-4, with a why line. A scenario
// level mixes met items only, and teaches an unmet item first.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { COURSES } from '../src/courses/index.js';
import { makeRng, nextPrompt, whyFor, WHY_MAX } from '../src/drill.js';
import { newCard, introduce } from '../src/scheduler.js';

// Courses with scenario levels and how many scenarios each has (at least).
export const SCENARIO_COURSES = { emergencies: 8, adm: 8, weather: 3, airspace: 3 };

const T0 = 1_800_000_000_000;
const allMet = (course) => Object.fromEntries(course.items.map((it) => [it.id, { ...introduce(newCard(it.id), T0 - 86_400_000), due: T0 - 1000 }]));

for (const [id, min] of Object.entries(SCENARIO_COURSES)) {
  const course = COURSES.find((c) => c.id === id);
  test(`scenario level: ${id}`, () => {
    const lv = course.levels.find((l) => l.kind === 'scenario');
    assert.ok(lv, 'has a scenario level');
    assert.equal(lv.single, false, 'mixes items already met, never brings in a new one by itself');
    const seen = new Map();
    const cards = allMet(course);
    for (let s = 0; s < 400; s++) {
      const p = nextPrompt(course, cards, { levelId: lv.id, rng: makeRng(41 + s * 3), now: T0 + s * 1009 });
      assert.equal(p.kind, 'scenario');
      assert.ok(!p.intro);
      seen.set(p.scenario, p);
    }
    assert.ok(seen.size >= min, `${seen.size} scenarios come up (want ${min})`);
    for (const [sid, p] of seen) {
      assert.ok(p.items.length >= 2, `${sid}: needs several facts (${p.items})`);
      for (const it of p.items) assert.ok(course.itemById(it), `${sid}: item ${it} exists`);
      assert.equal(p.answer.options.length, 4, `${sid}: choices 1-4`);
      assert.equal(new Set(p.answer.options.map((o) => o.label)).size, 4, `${sid}: four different choices`);
      assert.ok(p.question.length <= 200, `${sid}: short situation (${p.question.length})`);
      for (const o of p.answer.options) assert.ok(o.label.length <= 64, `${sid}: short choice "${o.label}"`);
      assert.equal(p.check(p.solution).correct, true);
      assert.equal(p.check((p.solution + 1) % 4).correct, false);
      const w = whyFor(p, course);
      assert.ok(w && w.length <= WHY_MAX, `${sid}: a why line of at most ${WHY_MAX} characters (${w.length}): ${w}`);
    }
  });

  test(`the right choice is not usually the longest one: ${id}`, async () => {
    const { SCENARIOS } = await import(`../src/courses/${id}/scenarios.js`);
    const longest = SCENARIOS.filter((s) => s.right.length > Math.max(...s.wrong.map((w) => w.length))).map((s) => s.id);
    assert.ok(longest.length <= Math.ceil(SCENARIOS.length / 3), `right answer longest in ${longest.length} of ${SCENARIOS.length}: ${longest}`);
  });

  test(`scenario level with nothing met teaches a card first: ${id}`, () => {
    const lv = course.levels.find((l) => l.kind === 'scenario');
    const p = nextPrompt(course, {}, { levelId: lv.id, rng: makeRng(5), now: T0 });
    assert.equal(p.items.length, 1);
    assert.equal(p.intro, true, 'an intro card, not a scenario about unmet cards');
  });

  test(`Auto leaves scenarios out until half the cards are met: ${id}`, () => {
    const none = {};
    for (let s = 0; s < 200; s++) assert.notEqual(course.autoLevel(none, makeRng(s)).kind, 'scenario');
    const all = allMet(course);
    let hits = 0;
    for (let s = 0; s < 400; s++) if (course.autoLevel(all, makeRng(s)).kind === 'scenario') hits++;
    assert.ok(hits > 0, 'scenarios come up in Auto once enough is known');
  });
}
