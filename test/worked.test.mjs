// Worked examples then fading (docs/COURSE-API.md "Worked examples"): a
// worked example step by step, then one step blank, then solve alone; every
// step one key (choices), with a why line; numbers from the course's own data.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { COURSES } from '../src/courses/index.js';
import { makeRng, nextPrompt, whyFor, WHY_MAX } from '../src/drill.js';
import { workedHtml } from '../src/lib/worked.js';
import { PLANE, loaded } from '../src/courses/weight/index.js';
import { cgProblem } from '../src/courses/weight/worked.js';
import { headingProblem } from '../src/courses/navlog/worked.js';
import { randomLeg, deviationFor } from '../src/courses/navlog/index.js';

// Courses with a worked-examples level and the items it walks.
export const WORKED_COURSES = { weight: ['cgcalc'], navlog: ['n-heading', 'n-time'], e6b: ['c-fuel'], flightcalc: ['f-fuel'] };

const fakeCtx = (course, itemId, rng, needs = false) => ({ rng, difficulty: 3, pick: () => course.itemById(itemId), needsIntro: () => needs });

for (const [cid, items] of Object.entries(WORKED_COURSES)) {
  const course = COURSES.find((c) => c.id === cid);
  for (const itemId of items) {
    test(`worked example, one step blank, then alone: ${cid} ${itemId}`, () => {
      const lv = course.levels.find((l) => l.kind === 'worked');
      assert.ok(lv, 'has a worked level');
      lv.reset();
      for (let round = 0; round < 6; round++) {
        const rng = makeRng(100 + round);
        const first = lv.make(fakeCtx(course, itemId, rng));
        const seq = [first];
        while (seq[seq.length - 1].stage !== 'faded' && seq[seq.length - 1].step + 1 < seq[seq.length - 1].steps) seq.push(lv.make(fakeCtx(course, itemId, rng)));
        const want = ['example', 'faded', 'alone'][Math.min(round, 2)];
        assert.ok(seq.every((p) => p.stage === want), `round ${round}: ${want}`);
        assert.equal(seq.length, want === 'faded' ? 1 : first.steps, 'one prompt per step (one for the blank)');
        if (want !== 'faded') assert.deepEqual(seq.map((p) => p.step), [...Array(first.steps).keys()], 'steps in order');
        assert.ok(first.steps >= 2, 'several steps');
        for (const p of seq) {
          assert.equal(p.kind, 'worked');
          assert.deepEqual(p.items, [itemId]);
          assert.equal(p.answer.type, 'choose');
          const labels = p.answer.options.map((o) => o.label);
          assert.equal(labels.length, 4, `four choices (${labels})`);
          assert.equal(new Set(labels).size, 4, `different choices (${labels})`);
          assert.equal(labels[p.solution], p.text);
          assert.equal(p.check(p.solution).correct, true);
          assert.equal(p.check((p.solution + 1) % 4).correct, false);
          const w = whyFor(p, course);
          assert.ok(w && w.length <= WHY_MAX, `why line (${w.length}): ${w}`);
          const now = p.scene.worked.rows.find((r) => r.now);
          assert.ok(now, 'the current row is marked');
          if (p.stage === 'example') assert.equal(now.work, '?', 'example: the result shows, the working is asked');
          else assert.equal(now.show, '?', 'blank and alone: the result is hidden');
          const html = workedHtml(p.scene.worked);
          if (p.stage !== 'example') assert.ok(!html.includes(`>${p.text}<`), 'the answer is not printed in the worksheet');
          for (const r of p.scene.worked.rows.slice(p.stage === 'faded' ? 0 : p.step + 1)) if (p.stage !== 'faded') assert.equal(r.show, '', 'later steps stay blank');
        }
      }
    });
  }

  test(`a worked level waits for the intro card: ${cid}`, () => {
    const lv = course.levels.find((l) => l.kind === 'worked');
    lv.reset();
    const id = items[0];
    lv.make(fakeCtx(course, id, makeRng(1), true));
    assert.equal(lv.stageFor(id), 'example', 'the intro did not count as a worked example');
    const p = lv.make(fakeCtx(course, id, makeRng(2)));
    assert.equal(p.stage, 'example');
    assert.equal(p.step, 0, 'the worked example starts at step 1 after the intro');
    lv.reset();
  });

  test(`the worked level runs through nextPrompt with the real scheduler: ${cid}`, () => {
    const lv = course.levels.find((l) => l.kind === 'worked');
    lv.reset();
    const p = nextPrompt(course, {}, { levelId: lv.id, rng: makeRng(9) });
    assert.equal(p.intro, true, 'a new learner sees the intro card first');
    lv.reset();
  });
}

test('mixed review (no needsIntro in ctx) gets one self-contained blank-step question and leaves the sequence alone', () => {
  const course = COURSES.find((c) => c.id === 'weight');
  const lv = course.levels.find((l) => l.kind === 'worked');
  lv.reset();
  const p = lv.make({ rng: makeRng(4), difficulty: 3, pick: () => course.itemById('cgcalc') });
  assert.equal(p.stage, 'faded');
  assert.equal(lv.stageFor('cgcalc'), 'example');
  lv.reset();
});

test('weight: the worked CG matches the course\'s own math and data', () => {
  for (let s = 0; s < 50; s++) {
    const pr = cgProblem(makeRng(s), PLANE);
    const [fuelW, , W, M, cg] = pr.steps.map((x) => x.value);
    const front = Number(pr.given[1][1].split(' ')[0]), bag = Number(pr.given[2][1].split(' ')[0]);
    const want = loaded([{ weight: PLANE.emptyWeight, arm: PLANE.emptyArm }, { weight: front, arm: PLANE.stations.front }, { weight: fuelW, arm: PLANE.stations.fuel }, { weight: bag, arm: PLANE.stations.baggage }]);
    assert.equal(W, want.weight); assert.equal(M, want.moment); assert.equal(cg, Math.round(want.cg * 10) / 10);
    assert.ok(W <= PLANE.maxWeight, 'example loads stay under the maximum weight');
  }
});

test('navlog: the worked compass heading follows variation (west is best) and the deviation card', () => {
  for (let s = 0; s < 50; s++) {
    const pr = headingProblem(makeRng(s), { randomLeg, deviationFor, VAR: { deg: 6, dir: 'W' } });
    const [th, mh, ch] = pr.steps.map((x) => x.value);
    assert.equal(((th + 6 - mh) % 360 + 360) % 360, 0);
    assert.equal(((mh + deviationFor(mh) - ch) % 360 + 360) % 360, 0);
  }
});
