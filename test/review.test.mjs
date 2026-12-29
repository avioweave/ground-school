// Mixed review: scope, due-first then weakest, interleaving, only met items.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { reviewRoute, reviewHash, reviewPool, planReview, interleave, longestRun, dueCount, weakness, REVIEW_SIZE } from '../src/review.js';
import { promptFor, makeRng } from '../src/drill.js';
import { COURSES } from '../src/courses/index.js';

const T = 1_800_000_000_000;
const mk = (id, n) => ({ id, items: Array.from({ length: n }, (_, i) => ({ id: id[0] + i })) });
const courses = [mk('alpha', 10), mk('bravo', 10), mk('charlie', 3), mk('delta', 6)];
const groups = { alpha: 'g1', bravo: 'g1', charlie: 'g2', delta: 'g2' };
const card = (box, extra = {}) => ({ box, seen: 3, right: 2, wrong: 1, lapses: 0, introducedAt: 1, due: T + 864e5, ...extra });

function cardsFor(spec) {
  const all = {};
  for (const [cid, fn] of Object.entries(spec)) {
    const c = courses.find((x) => x.id === cid);
    c.items.forEach((it, i) => { const v = fn(i); if (v) all[`${cid}:${it.id}`] = v; });
  }
  return all;
}

test('routes: everything, one group, one course', () => {
  assert.deepEqual(reviewRoute('#/review'), { kind: 'all' });
  assert.deepEqual(reviewRoute('#/review/group/the-cockpit'), { kind: 'group', id: 'the-cockpit' });
  assert.deepEqual(reviewRoute('#/review/course/phonetic'), { kind: 'course', id: 'phonetic' });
  assert.equal(reviewRoute('#/progress'), null);
  assert.equal(reviewRoute('#phonetic'), null);
  for (const s of [{ kind: 'all' }, { kind: 'group', id: 'g 1' }, { kind: 'course', id: 'weather' }]) assert.deepEqual(reviewRoute(reviewHash(s)), s);
});

test('pool: only items already met, limited to the scope', () => {
  const all = cardsFor({ alpha: (i) => (i < 4 ? card(2) : null), bravo: (i) => (i < 2 ? card(1) : { box: 0, seen: 0 }), charlie: () => card(5), delta: () => null });
  assert.equal(reviewPool(courses, all).length, 4 + 2 + 3, 'unseen cards (no intro, never asked) stay out');
  assert.equal(reviewPool(courses, all, { kind: 'group', id: 'g1' }, (c) => groups[c]).length, 6);
  assert.equal(reviewPool(courses, all, { kind: 'group', id: 'g2' }, (c) => groups[c]).length, 3);
  assert.deepEqual(reviewPool(courses, all, { kind: 'course', id: 'charlie' }).map((e) => e.course), ['charlie', 'charlie', 'charlie']);
  assert.equal(reviewPool(courses, {}).length, 0, 'nothing started: nothing to review');
});

test('plan: due items first, then the weakest; session size about 15-20', () => {
  const all = cardsFor({
    alpha: (i) => card(i < 3 ? 6 : 5, i < 3 ? { due: T - 1 } : {}),   // three due (strong), seven mastered not due
    bravo: (i) => card(i < 5 ? 1 : 4, { wrong: i < 5 ? 2 : 0 }),       // five weak, not due
    charlie: () => card(3), delta: () => card(5)
  });
  const pool = reviewPool(courses, all);
  assert.equal(dueCount(pool, T), 3);
  const plan = planReview(pool, { rng: makeRng(1), now: T });
  assert.equal(plan.length, REVIEW_SIZE);
  assert.ok(REVIEW_SIZE >= 15 && REVIEW_SIZE <= 20);
  assert.equal(plan.filter((e) => e.due).length, 3, 'every due item is in');
  const ids = new Set(plan.map((e) => `${e.course}:${e.id}`));
  for (let i = 0; i < 5; i++) assert.ok(ids.has('bravo:b' + i), 'the weak bravo items are in');
  assert.equal(ids.size, plan.length, 'no item twice');
  assert.ok(weakness(card(1, { wrong: 2 })) > weakness(card(5)));
});

test('plan: interleaved across courses, no long runs from one course', () => {
  // Everything equally weak and due: 29 candidates from four courses, 18 asked.
  const all = cardsFor({ alpha: () => card(2, { due: T - 1 }), bravo: () => card(2, { due: T - 1 }), charlie: () => card(2, { due: T - 1 }), delta: () => card(2, { due: T - 1 }) });
  for (let seed = 1; seed <= 30; seed++) {
    const plan = planReview(reviewPool(courses, all), { rng: makeRng(seed), now: T });
    assert.ok(longestRun(plan) <= 2, `seed ${seed}: ${plan.map((e) => e.course[0]).join('')}`);
    // A run only when one course is all that is left.
    const counts = {};
    for (const e of plan) counts[e.course] = (counts[e.course] || 0) + 1;
    const max = Math.max(...Object.values(counts));
    if (max <= plan.length - max + 1) assert.equal(longestRun(plan), 1, `seed ${seed}: ${plan.map((e) => e.course[0]).join('')}`);
  }
  // One course with most items: runs only once the others are used up.
  const lop = interleave([...Array(6)].map((_, i) => ({ course: 'a', i })).concat([{ course: 'b' }, { course: 'c' }]));
  assert.deepEqual(lop.map((e) => e.course).slice(0, 5), ['a', 'b', 'a', 'c', 'a']);
  // One weak course does not take the whole session when others have items.
  const lopsided = cardsFor({ alpha: () => card(0, { due: T - 1, wrong: 3 }), bravo: () => card(6), charlie: () => card(6), delta: () => card(6) });
  const lp = planReview(reviewPool(courses, lopsided), { rng: makeRng(2), now: T });
  assert.ok(lp.filter((e) => e.course === 'alpha').length <= REVIEW_SIZE / 2, lp.map((e) => e.course[0]).join(''));
  assert.equal(longestRun(lp), 1, lp.map((e) => e.course[0]).join(''));
  // A one-course scope just keeps priority order.
  const one = planReview(reviewPool(courses, all, { kind: 'course', id: 'charlie' }), { now: T });
  assert.equal(one.length, 3);
});

test('every registered course can ask each met item as a review question (never an intro, never an unmet item)', () => {
  for (const c of COURSES) {
    // Half the items met: a review prompt may only use met ones.
    const cards = {};
    c.items.forEach((it, i) => { if (i % 2 === 0 || c.items.length < 3) cards[it.id] = { id: it.id, box: 2, due: 0, seen: 3, right: 3, wrong: 0, lapses: 0, introducedAt: 1 }; });
    for (const id of Object.keys(cards)) {
      const p = promptFor(c, cards, id, { rng: makeRng(3) });
      assert.ok(p, `${c.id}:${id} has a review question`);
      assert.ok(p.items.includes(id), `${c.id}:${id} is asked`);
      assert.equal(p.intro, false, `${c.id}:${id} is not an intro`);
      for (const other of p.items) assert.ok(cards[other], `${c.id}:${id} prompt uses unmet ${other}`);
    }
    const unmet = c.items.find((it) => !cards[it.id]);
    if (unmet) assert.equal(promptFor(c, cards, unmet.id), null, `${c.id}: an unmet item is never asked`);
  }
});
