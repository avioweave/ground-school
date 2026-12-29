// Completion stages and percentages from the Leitner boxes (src/progress.js).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { courseProgress, progressOf, cardsForCourse, overallProgress, pathProgress, nextUp, STAGES, STAGE_LABELS, stageAtLeast } from '../src/progress.js';

const ids = ['a', 'b', 'c', 'd'];
const card = (box, extra = {}) => ({ box, seen: 1, introducedAt: 1, last: 100 + box, ...extra });
const fill = (boxes) => Object.fromEntries(ids.map((id, i) => [id, boxes[i] === null ? undefined : card(boxes[i])]).filter(([, c]) => c));

test('stages: not started -> learning -> learned -> practiced -> mastered', () => {
  assert.equal(courseProgress(ids, {}).stage, 'not-started');
  assert.equal(courseProgress(ids, {}).percent, 0);
  assert.equal(courseProgress(ids, fill([1, null, null, null])).stage, 'learning');
  assert.equal(courseProgress(ids, fill([0, 0, 0, 0])).stage, 'learned', 'introduced but never answered still counts as met');
  assert.equal(courseProgress(ids, fill([3, 3, 2, 5])).stage, 'learned');
  assert.equal(courseProgress(ids, fill([3, 3, 4, 5])).stage, 'practiced');
  assert.equal(courseProgress(ids, fill([5, 5, 5, 5])).stage, 'mastered');
  assert.equal(STAGE_LABELS[courseProgress(ids, fill([5, 5, 5, 5])).stage], 'Mastered');
  assert.deepEqual(STAGES, ['not-started', 'learning', 'learned', 'practiced', 'mastered']);
});

test('an intro card alone (introducedAt, no answer yet) counts as introduced; a missing card does not', () => {
  const p = courseProgress(ids, { a: { box: 0, introducedAt: 5, seen: 0 } });
  assert.equal(p.introduced, 1);
  assert.equal(p.stage, 'learning');
  assert.equal(courseProgress(ids, { a: { box: 0, seen: 0 } }).introduced, 0);
});

test('percent = weighted box progress; 100 only when mastered', () => {
  assert.equal(courseProgress(ids, fill([1, 1, 1, 1])).percent, 20);
  assert.equal(courseProgress(ids, fill([5, 5, 5, 0])).percent, 75);
  assert.equal(courseProgress(ids, fill([5, 5, 5, 4])).percent, 95);
  assert.equal(courseProgress(['a'], { a: card(5) }).percent, 100);
  assert.equal(courseProgress(ids.concat(Array.from({ length: 196 }, (_, i) => 'x' + i)), fill([5, 5, 5, 4])).percent, 1, 'floored, never rounded up');
  // 199 of 200 items mastered, one at box 4: 99.9 % shows 99, not 100.
  const many = Array.from({ length: 200 }, (_, i) => 'i' + i);
  const cards = Object.fromEntries(many.map((id, i) => [id, card(i ? 5 : 4)]));
  assert.equal(courseProgress(many, cards).percent, 99);
  assert.equal(courseProgress([], {}).percent, 0);
});

test('completedAt: the latest review of a mastered course; null before that', () => {
  assert.equal(courseProgress(ids, fill([5, 5, 5, 4])).completedAt, null);
  const c = fill([5, 5, 5, 5]);
  c.c.last = 999;
  assert.equal(courseProgress(ids, c).completedAt, 999);
});

test('out-of-range boxes are clamped', () => {
  const p = courseProgress(['a'], { a: card(9) });
  assert.equal(p.stage, 'mastered');
  assert.equal(courseProgress(['a'], { a: card(-3) }).percent, 0);
});

test('cardsForCourse and progressOf read "<course>:<item>" keys only for that course', () => {
  const all = { 'x:a': card(5), 'x:b': card(5), 'xy:a': card(1), 'y:a': card(1) };
  assert.deepEqual(Object.keys(cardsForCourse(all, 'x')).sort(), ['a', 'b']);
  assert.equal(progressOf({ id: 'x', items: [{ id: 'a' }, { id: 'b' }] }, all).stage, 'mastered');
  assert.equal(progressOf({ id: 'y', items: [{ id: 'a' }, { id: 'b' }] }, all).stage, 'learning');
});

const C = (id, n = 2) => ({ id, items: Array.from({ length: n }, (_, i) => ({ id: 'i' + i })) });
const all = (id, boxes) => Object.fromEntries(boxes.map((b, i) => [`${id}:i${i}`, card(b)]));

test('overall progress averages released courses', () => {
  const courses = [C('a'), C('b')];
  const o = overallProgress(courses, { ...all('a', [5, 5]) });
  assert.deepEqual(o, { courses: 2, started: 1, mastered: 1, percent: 50 });
  assert.equal(overallProgress([], {}).percent, 0);
});

test('paths: unreleased courses are coming soon and do not count against the percent', () => {
  const byId = new Map([['a', C('a')], ['c', C('c')]]);
  const p = pathProgress({ id: 'p', title: 'P', courses: ['a', 'b', 'c'] }, byId, { ...all('a', [5, 5]), ...all('c', [1, 0]) });
  assert.equal(p.total, 3);
  assert.equal(p.released, 2);
  assert.equal(p.mastered, 1);
  assert.equal(p.percent, Math.round((1 + 0.1) / 2 * 100));
  assert.equal(p.text, '1 of 2 released courses mastered');
  assert.equal(p.rows[1].released, false);
  assert.equal(p.rows[1].progress, null);
  const none = pathProgress({ id: 'q', title: 'Q', courses: ['zz'] }, byId, {});
  assert.equal(none.percent, 0);
  assert.equal(none.text, '0 of 0 released courses mastered');
  assert.equal(pathProgress({ id: 'r', title: 'R', courses: ['a'] }, byId, {}).text, '0 of 1 released course mastered');
});

test('next up: the first course in order that is not mastered and whose prerequisites are practiced', () => {
  const byId = new Map([['a', C('a')], ['b', C('b')], ['c', C('c')]]);
  const order = ['a', 'b', 'c', 'unreleased'];
  assert.equal(nextUp(order, byId, {}), 'a');
  assert.equal(nextUp(order, byId, all('a', [5, 5])), 'b');
  const req = (id) => ({ c: ['b'], b: ['a'] })[id] || [];
  // a mastered, b needs a (mastered): b.
  assert.equal(nextUp(order, byId, all('a', [5, 5]), req), 'b');
  // a and b mastered: c.
  assert.equal(nextUp(order, byId, { ...all('a', [5, 5]), ...all('b', [5, 5]) }, req), 'c');
  // a not practiced, so b waits; a itself has no prerequisite: a.
  assert.equal(nextUp(order, byId, all('a', [2, 2]), req), 'a');
  // b practiced (not mastered) is enough for c, but b comes first anyway.
  assert.equal(nextUp(['c', 'b', 'a'], byId, { ...all('a', [5, 5]), ...all('b', [3, 3]) }, req), 'c');
  // Unreleased prerequisites are ignored.
  assert.equal(nextUp(['c'], new Map([['c', C('c')]]), {}, () => ['nope']), 'c');
  // Every candidate blocked: the first that is not mastered.
  assert.equal(nextUp(['b', 'c'], new Map([['b', C('b')], ['c', C('c')]]), {}, (id) => (id === 'b' ? ['c'] : ['b'])), 'b');
  // All mastered: nothing next.
  assert.equal(nextUp(['a'], new Map([['a', C('a')]]), all('a', [5, 5])), null);
  // A released course missing from the order still counts (appended).
  assert.equal(nextUp([], new Map([['a', C('a')]]), {}), 'a');
});

test('stageAtLeast', () => {
  assert.ok(stageAtLeast('mastered', 'practiced'));
  assert.ok(stageAtLeast('practiced', 'practiced'));
  assert.ok(!stageAtLeast('learned', 'practiced'));
});
