import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  newCard, review, mastery, poolMastery, weight, pick, INTERVALS, BOXES, MAX_NEW_IN_PLAY,
  difficultyFrom, settingsForDifficulty, needsIntro, introduce, INTRO_GAP_MS, learn
} from '../src/scheduler.js';
import { makeRng, nextPrompt, START_SET } from '../src/drill.js';
import course from '../src/courses/phonetic.js';

const T0 = 1_800_000_000_000;

test('a quick right answer moves a card up one box and sets the next due time', () => {
  let c = newCard('B');
  c = review(c, { correct: true, ms: 1500, tokens: 1, now: T0 });
  assert.equal(c.box, 1);
  assert.equal(c.due, T0 + INTERVALS[1]);
  c = review(c, { correct: true, ms: 1500, tokens: 1, now: T0 + 1 });
  assert.equal(c.box, 2);
  assert.equal(c.right, 2);
  assert.equal(c.streak, 2);
});

test('a slow right answer keeps the box; a miss goes back to box 1 and counts a lapse', () => {
  let c = { ...newCard('B'), box: 3 };
  c = review(c, { correct: true, ms: 20000, tokens: 1, now: T0 });
  assert.equal(c.box, 3, 'slow answers do not promote');
  c = review(c, { correct: false, ms: 1000, tokens: 1, now: T0 });
  assert.equal(c.box, 1);
  assert.equal(c.lapses, 1);
  assert.equal(c.streak, 0);
});

test('longer prompts allow more time before an answer counts as slow', () => {
  const c = { ...newCard('B'), box: 2 };
  assert.equal(review(c, { correct: true, ms: 9000, tokens: 1, now: T0 }).box, 2);
  assert.equal(review(c, { correct: true, ms: 9000, tokens: 6, now: T0 }).box, 3);
});

test('boxes stop at the top', () => {
  let c = { ...newCard('B'), box: BOXES - 1 };
  c = review(c, { correct: true, ms: 100, now: T0 });
  assert.equal(c.box, BOXES - 1);
  assert.equal(mastery(c), 1);
});

test('review does not change its input', () => {
  const c = newCard('B');
  review(c, { correct: true, now: T0 });
  assert.equal(c.box, 0);
});

test('weak and overdue cards weigh more than strong or waiting ones', () => {
  const weak = { ...newCard('A'), box: 1, due: T0 - 1, seen: 4, wrong: 2, lapses: 1 };
  const strong = { ...newCard('B'), box: 5, due: T0 + 1e9, seen: 9, right: 9 };
  assert.ok(weight(weak, T0) > 50 * weight(strong, T0));
});

test('pick favors weak items over many draws', () => {
  const cards = {
    A: { ...newCard('A'), box: 1, due: T0 - 1, seen: 3, wrong: 2, lapses: 1 },
    B: { ...newCard('B'), box: 5, due: T0 + 1e9, seen: 9, right: 9 },
    C: { ...newCard('C'), box: 5, due: T0 + 1e9, seen: 9, right: 9 }
  };
  const rng = makeRng(1);
  const counts = { A: 0, B: 0, C: 0 };
  for (let i = 0; i < 2000; i++) counts[pick(cards, ['A', 'B', 'C'], rng, T0)]++;
  assert.ok(counts.A > 1800, JSON.stringify(counts));
});

test('pick lets new items in a few at a time', () => {
  const ids = 'ABCDEFGH'.split('');
  const cards = {};
  for (const id of ids.slice(0, MAX_NEW_IN_PLAY)) cards[id] = { ...newCard(id), box: 1, due: T0 - 1, seen: 1 };
  const rng = makeRng(2);
  for (let i = 0; i < 300; i++) {
    const id = pick(cards, ids, rng, T0);
    assert.ok(ids.slice(0, MAX_NEW_IN_PLAY).includes(id), `new item ${id} let in while ${MAX_NEW_IN_PLAY} are learning`);
  }
  cards.A.box = 3;
  const seen = new Set();
  for (let i = 0; i < 300; i++) seen.add(pick(cards, ids, rng, T0));
  assert.ok(seen.has('E'), 'the next new item is offered once a slot opens');
  assert.ok(!seen.has('F'), 'only one new item at a time');
});

test('pick avoids repeating the last item when it can', () => {
  const cards = { A: { ...newCard('A'), box: 1, due: 0, seen: 1 }, B: { ...newCard('B'), box: 5, due: T0 + 1e9, seen: 1 } };
  const rng = makeRng(3);
  for (let i = 0; i < 50; i++) assert.equal(pick(cards, ['A', 'B'], rng, T0, 'A'), 'B');
});

test('pool mastery averages boxes', () => {
  const cards = { A: { ...newCard('A'), box: 5 }, B: { ...newCard('B'), box: 0 } };
  assert.equal(poolMastery(cards, ['A', 'B']), 0.5);
});

test('difficulty raises speed, shortens gaps and adds static', () => {
  assert.equal(difficultyFrom(0), 0);
  assert.equal(difficultyFrom(1), 1);
  const easy = settingsForDifficulty(0), hard = settingsForDifficulty(1);
  assert.equal(easy.speed, 'normal');
  assert.equal(easy.staticLevel, 0);
  assert.equal(hard.speed, 'fast');
  assert.ok(hard.gapMs < easy.gapMs);
  assert.ok(hard.staticLevel > 0.5);
});

test('intro: new cards need an intro; introduced ones wait, then come back as a test', () => {
  assert.equal(needsIntro(undefined), true);
  assert.equal(needsIntro(newCard('A')), true);
  const a = introduce(newCard('A'), T0);
  assert.equal(needsIntro(a), false);
  assert.equal(a.due, T0 + INTRO_GAP_MS);
  assert.equal(needsIntro({ ...newCard('A'), seen: 3, box: 2 }), false, 'old progress needs no intro');
  const rng = makeRng(4);
  // Right after its intro, A is not picked while B can be introduced.
  const cards = { A: a };
  for (let i = 0; i < 50; i++) assert.equal(pick(cards, ['A', 'B', 'C'], rng, T0 + 10), 'B');
  // Once the gap passes, A is tested.
  const seen = new Set();
  for (let i = 0; i < 50; i++) seen.add(pick({ A: a, B: introduce(newCard('B'), T0 + 3000) }, ['A', 'B', 'C'], rng, T0 + INTRO_GAP_MS + 1));
  assert.ok(seen.has('A'));
});

test('start small: the first new items are A-E and 0-3, in order', () => {
  const rng = makeRng(9);
  const cards = {};
  const introduced = [];
  let now = T0;
  for (let i = 0; i < 400 && introduced.length < 20; i++) {
    now += 1000;
    const p = nextPrompt(course, cards, { rng, now });
    for (const id of p.items) {
      if (p.intro) { cards[id] = introduce(cards[id] || newCard(id), now); introduced.push(id); }
      else cards[id] = review(cards[id] || newCard(id), { correct: true, ms: 800, tokens: 1, now });
    }
  }
  assert.deepEqual(introduced.slice(0, 5), ['A', 'B', 'C', 'D', 'E']);
  const digits = introduced.filter((id) => /\d/.test(id));
  assert.deepEqual(digits.slice(0, 4), ['0', '1', '2', '3'].slice(0, Math.min(4, digits.length)));
  assert.equal(START_SET.letter, 5);
  assert.equal(START_SET.digit, 4);
});

test('a brand-new profile is never tested on an item before its intro card', () => {
  for (const seed of [1, 2, 3]) {
    const rng = makeRng(seed);
    const cards = {};
    let now = T0, intros = 0, tests = 0;
    for (let i = 0; i < 600; i++) {
      now += 900;
      const p = nextPrompt(course, cards, { rng, now });
      if (p.intro) {
        intros++;
        assert.equal(p.items.length, 1);
        cards[p.items[0]] = introduce(cards[p.items[0]] || newCard(p.items[0]), now);
        continue;
      }
      tests++;
      for (const id of p.items) assert.ok(cards[id] && (cards[id].introducedAt || cards[id].seen), `seed ${seed}: tested ${id} (${p.text}) before its intro`);
      const correct = rng() < 0.85;
      for (const id of p.items) cards[id] = review(cards[id], { correct, ms: 900, tokens: p.tokens.length, now });
    }
    assert.ok(intros >= 9 && tests > 400, `${intros} intros, ${tests} tests`);
  }
});

test('learn: after seeing the answer, back to box 1 without counting a miss', () => {
  const c = learn({ ...introduce(newCard('B'), T0), box: 0 }, T0 + 10);
  assert.equal(c.box, 1);
  assert.equal(c.wrong, 0);
  assert.equal(c.lapses, 0);
  assert.equal(c.seen, 1);
  assert.equal(c.due, T0 + 10 + INTERVALS[1]);
  assert.equal(needsIntro(c), false);
});

test('fast answers after the intros do not repeat one item while others wait', () => {
  const rng = makeRng(5);
  let cards = {};
  let now = T0;
  for (const id of 'ABCDE') { cards[id] = introduce(newCard(id), now); now += 300; }
  now = T0 + INTRO_GAP_MS + 1; // A is due, B-E still waiting
  const asked = [];
  for (let i = 0; i < 10; i++) {
    const id = pick(cards, [...'ABCDEFGHIJ'], rng, now, asked.at(-1) || null, { maxNew: 5 });
    asked.push(id);
    cards[id] = review(cards[id], { correct: true, ms: 300, tokens: 1, now });
    now += 300;
  }
  for (let i = 1; i < asked.length; i++) assert.notEqual(asked[i], asked[i - 1], asked.join(''));
  assert.ok(new Set(asked).size >= 4, asked.join(''));
});
