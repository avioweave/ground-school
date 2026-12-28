// Rounds, break cards and "All caught up" (src/session.js).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ROUND_SIZES, DEFAULT_ROUND_SIZE, roundSize, roundLabel, newRound, noteIntro, noteAnswer, roundDone, roundSummary,
  caughtUp, comeBackText, milestones, noteMilestones, CAUGHT_UP_MIN_MS } from '../src/session.js';
import { newCard, review, introduce, learn, INTERVALS } from '../src/scheduler.js';

test('round sizes: 10, 20 (default), 40, no limit; junk falls back to the default', () => {
  assert.deepEqual(ROUND_SIZES, [10, 20, 40, 0]);
  assert.equal(DEFAULT_ROUND_SIZE, 20);
  for (const s of ROUND_SIZES) assert.equal(roundSize(s), s);
  assert.equal(roundSize('40'), 40);
  for (const junk of [undefined, null, 'x', 7, -1, 1e9]) assert.equal(roundSize(junk), 20, String(junk));
  assert.equal(roundLabel(0), 'No limit');
  assert.equal(roundLabel(10), '10 questions');
});

test('a round ends after its size in answered prompts; intros do not count; no limit never ends', () => {
  let r = newRound(0);
  r = noteIntro(r, 'a');
  assert.equal(r.answered, 0);
  for (let i = 0; i < 9; i++) r = noteAnswer(r, { items: ['a'], correct: true });
  assert.ok(!roundDone(r, 10));
  r = noteAnswer(r, { items: ['a'], correct: false });
  assert.ok(roundDone(r, 10));
  assert.ok(!roundDone(r, 20));
  for (let i = 0; i < 500; i++) r = noteAnswer(r, { items: ['a'], correct: true });
  assert.ok(!roundDone(r, 0));
});

test('round summary: answered, new items, right on the first try, moved up and down', () => {
  const T = 1_000_000;
  let cards = {};
  let r = newRound(T);
  // a: new, introduced, then right twice (box 0 -> 1 -> 2).
  r = noteIntro(r, 'a', 0);
  cards.a = introduce(newCard('a'), T);
  for (let i = 0; i < 2; i++) {
    const before = { a: cards.a.box };
    cards.a = review(cards.a, { correct: true, ms: 1000, now: T + i });
    r = noteAnswer(r, { items: ['a'], correct: true, before });
  }
  // b: was box 4, missed (down to 1).
  cards.b = { ...newCard('b'), box: 4, seen: 5, introducedAt: 1 };
  r = noteAnswer(r, { items: ['b'], correct: false, before: { b: 4 } });
  cards.b = review(cards.b, { correct: false, now: T });
  // c: revealed with ?, then the right key: learning, not first try.
  cards.c = { ...newCard('c'), box: 1, seen: 1, introducedAt: 1 };
  r = noteAnswer(r, { items: ['c'], correct: true, learning: true, before: { c: 1 } });
  cards.c = learn(cards.c, T);
  // b again, right: its START box stays 4.
  r = noteAnswer(r, { items: ['b'], correct: true, before: { b: 1 } });
  cards.b = review(cards.b, { correct: true, ms: 1000, now: T + 5 });
  const s = roundSummary(r, cards);
  assert.equal(s.answered, 5);
  assert.equal(s.learned, 1);
  assert.equal(s.firstTry, 3);
  assert.equal(s.up, 1, 'a moved up');
  assert.equal(s.down, 1, 'b moved down (4 -> 2)');
});

test('milestone notes collect in the round summary', () => {
  let r = noteMilestones(newRound(0), ['x']);
  r = noteMilestones(r, []);
  assert.deepEqual(roundSummary(r, {}).notes, ['x']);
});

test('caught up: every item introduced and nothing due for a while', () => {
  const T = 2_000_000_000;
  const ids = ['a', 'b'];
  assert.deepEqual(caughtUp(ids, {}, T), { caughtUp: false, nextDue: null }, 'nothing met yet');
  assert.equal(caughtUp(ids, { a: { box: 4, seen: 3, due: T + 9e6 } }, T).caughtUp, false, 'b not introduced yet');
  const far = { a: { box: 4, seen: 3, due: T + 2 * 3600e3 }, b: { box: 5, seen: 3, due: T + 4 * 864e5 } };
  assert.deepEqual(caughtUp(ids, far, T), { caughtUp: true, nextDue: T + 2 * 3600e3 });
  const soon = { ...far, b: { box: 1, seen: 1, due: T + INTERVALS[1] } };
  assert.equal(caughtUp(ids, soon, T).caughtUp, false, 'an item due in 20 s keeps the drill going');
  const dueNow = { ...far, b: { box: 3, seen: 4, due: T - 1 } };
  assert.equal(caughtUp(ids, dueNow, T).caughtUp, false);
  const edge = { a: { box: 3, seen: 4, due: T + CAUGHT_UP_MIN_MS }, b: far.b };
  assert.equal(caughtUp(ids, edge, T).caughtUp, true);
});

test('come back text', () => {
  const T = new Date(2026, 11, 28, 9, 0).getTime();
  assert.equal(comeBackText(T + 30e3, T), 'in a minute or two');
  assert.equal(comeBackText(T + 10 * 60e3, T), 'in about 10 minutes');
  assert.equal(comeBackText(T + 2 * 3600e3, T), 'in about 2 hours');
  assert.equal(comeBackText(T + 50 * 60e3 + 3600e3 * 0.2, T), 'in about an hour');
  assert.equal(comeBackText(new Date(2026, 11, 29, 9, 0).getTime(), T), 'tomorrow');
  assert.equal(comeBackText(new Date(2027, 0, 1, 9, 0).getTime(), T), 'in 4 days');
  const late = new Date(2026, 11, 28, 23, 0).getTime();
  assert.equal(comeBackText(late + 2 * 3600e3, late), 'in about 2 hours', 'just past midnight is still hours away');
  assert.equal(comeBackText(T - 5, T), 'in a minute or two');
});

test('milestones: first mastered item, level unlocked, stage step-ups; nothing for no change', () => {
  const base = { stage: 'learning', mastered: 0, levels: 1 };
  assert.deepEqual(milestones(base, base), []);
  assert.match(milestones(base, { ...base, mastered: 1 })[0], /first item is mastered/);
  assert.match(milestones(base, { ...base, levels: 2 })[0], /level is unlocked/);
  assert.match(milestones(base, { ...base, stage: 'learned' })[0], /every item/);
  assert.match(milestones({ ...base, stage: 'learned' }, { ...base, stage: 'practiced' })[0], /practiced/);
  assert.match(milestones({ ...base, stage: 'practiced', mastered: 3 }, { ...base, stage: 'mastered', mastered: 4 })[0], /mastered/i);
  assert.deepEqual(milestones({ ...base, stage: 'not-started' }, { ...base, stage: 'learning' }), [], 'starting is not a milestone');
  assert.deepEqual(milestones(null, base), []);
  for (const n of [...milestones(base, { stage: 'mastered', mastered: 4, levels: 3 })]) assert.doesNotMatch(n, /streak|don't lose|hurry|minutes left/i, 'no streak guilt, no timers');
});
