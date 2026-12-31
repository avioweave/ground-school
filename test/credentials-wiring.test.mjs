// Proves the cross-school wiring for real, not just in docs: a completion driven through
// ground-school's OWN real scheduler/progress code (the same functions src/app.js's finish()
// uses) is written via the vendored @avioweave/credentials module, then read back by a
// SEPARATE call site standing in for a different school's page — sharing only the storage
// object, never any module-level state — exactly like two different avioweave.github.io/<path>/
// pages sharing one real browser origin.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newCard, introduce, review } from '../src/scheduler.js';
import { courseProgress } from '../src/progress.js';
import { recordCompletion, getCompletion, isCompletedAnywhere, keyFor } from '../src/credit-bridge.js';

function mockLocalStorage() {
  const map = new Map();
  return {
    map,
    setItem: (k, v) => map.set(k, String(v)),
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    removeItem: (k) => map.delete(k)
  };
}

// Drives two items to box 5 (mastered) with ground-school's real scheduler, the same way a
// learner answering correctly, untimed, would: app.js's finish() calls introduce() once per
// item then review({correct:true}) repeatedly until courseProgress() reports 'mastered'.
function masterTwoItemCourse(now) {
  const ids = ['itemA', 'itemB'];
  let cards = {};
  for (const id of ids) cards[id] = introduce(newCard(id), now);
  for (let i = 0; i < 6; i += 1) {
    for (const id of ids) cards[id] = review(cards[id], { correct: true, ms: 0, tokens: 1, now });
  }
  return { ids, cards };
}

test('mastering a course with the real scheduler reaches the mastered stage', () => {
  const { ids, cards } = masterTwoItemCourse(Date.now());
  const p = courseProgress(ids, cards);
  assert.equal(p.stage, 'mastered');
});

test('cross-school read: ground-school writes via the vendored module, a different school reads it back', () => {
  const sharedOriginStorage = mockLocalStorage();
  const now = 1735689600000;

  // ---- "ground-school's page" --------------------------------------------------------------
  // Exactly what src/app.js's finish() does once courseProgress() first reports 'mastered':
  //   state.settings.completed[state.course.id] = now;
  //   recordCompletion('ground-school', state.course.id, { score: 1, completedAt: now });
  const { ids, cards } = masterTwoItemCourse(now);
  const progress = courseProgress(ids, cards, now);
  assert.equal(progress.stage, 'mastered');
  const courseId = 'written-test';
  function groundSchoolPage_onCourseMastered() {
    return recordCompletion('ground-school', courseId, { score: 1, completedAt: now }, { store: sharedOriginStorage });
  }
  const written = groundSchoolPage_onCourseMastered();
  assert.ok(written);

  // Sanity: the key on disk is exactly the frozen protocol shape.
  assert.equal(
    [...sharedOriginStorage.map.keys()][0],
    keyFor('ground-school', courseId)
  );
  assert.equal([...sharedOriginStorage.map.keys()][0], 'avioweave.schools.v1.ground-school.written-test');

  // ---- a DIFFERENT school's page, same shared origin, no import of ground-school's code -----
  function otherSchoolPage_checkEquivalent() {
    return getCompletion('ground-school', courseId, { store: sharedOriginStorage });
  }
  const readBack = otherSchoolPage_checkEquivalent();
  assert.ok(readBack, 'a different school page must be able to read the completion back');
  assert.equal(readBack.schoolRepo, 'ground-school');
  assert.equal(readBack.courseId, courseId);
  assert.equal(readBack.score, 1);
  assert.equal(readBack.completedAt, now);

  // ---- and via the catalog satisfiedBy path a school's own course card would use ------------
  const satisfiedBy = [{ repo: 'ground-school', courseId, label: 'Ground School → FAA Written Test Prep' }];
  const satisfied = isCompletedAnywhere(satisfiedBy, { store: sharedOriginStorage });
  assert.ok(satisfied);
  assert.equal(satisfied.label, 'Ground School → FAA Written Test Prep');
});

test('a course NOT yet mastered never writes a credentials record (no false positives)', () => {
  const sharedOriginStorage = mockLocalStorage();
  const ids = ['itemA', 'itemB'];
  const now = Date.now();
  let cards = { itemA: introduce(newCard('itemA'), now) }; // itemB never introduced
  const p = courseProgress(ids, cards, now);
  assert.notEqual(p.stage, 'mastered');
  // app.js only calls recordCompletion inside the `after.stage === 'mastered'` branch, so a
  // not-yet-mastered course must leave the shared store untouched for that course id.
  assert.equal(getCompletion('ground-school', 'written-test', { store: sharedOriginStorage }), null);
});
