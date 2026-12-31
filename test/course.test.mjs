import { test } from 'node:test';
import assert from 'node:assert/strict';
import course, {
  LETTERS, DIGITS, callsign, frequency, heading, altitude, squawk, isValidNNumber, spokenText, ALL_TOKENS
} from '../src/courses/phonetic.js';
import { COURSES, FUTURE_COURSES } from '../src/courses/index.js';
import { makeRng, tokensToText, makeChoices, nextPrompt, validOption, unlockedLevels } from '../src/drill.js';

const rng = makeRng(42);
const N = 400;

test('alphabet uses the ICAO/FAA spellings with notes for ALFA and JULIETT', () => {
  assert.equal(LETTERS.length, 26);
  assert.equal(DIGITS.length, 10);
  assert.equal(LETTERS[0].word, 'Alfa');
  assert.equal(LETTERS[9].word, 'Juliett');
  assert.match(LETTERS[0].note, /ALFA/);
  assert.match(LETTERS[9].note, /JULIETT/);
  assert.equal(spokenText(['3', '4', '5', '9']), 'tree fower fife niner');
});

test('callsigns are valid US registrations and spoken starting with November', () => {
  for (let i = 0; i < N; i++) {
    const p = callsign(rng);
    assert.ok(isValidNNumber(p.display), p.display);
    assert.equal(p.tokens[0], 'november');
    assert.equal(p.tokens.length, p.display.length);
    assert.ok(!/[IO]/.test(p.display.slice(1)), p.display);
  }
  assert.equal(spokenText(callsign(makeRng(7)).tokens).split(' ')[0], 'November');
  assert.ok(isValidNNumber('N123AB'));
  assert.ok(!isValidNNumber('N0123'));
  assert.ok(!isValidNNumber('N12ABC'));
  assert.ok(!isValidNNumber('N1I'));
});

test('frequencies are airband voice channels spoken with decimal', () => {
  for (let i = 0; i < N; i++) {
    const p = frequency(rng);
    const f = Number(p.display);
    assert.ok(f >= 118 && f <= 136.975, p.display);
    assert.equal(Math.round(f * 1000) % 25, 0, p.display);
    assert.equal(p.tokens[3], 'decimal');
    assert.equal(tokensToText(p.tokens, course), p.display);
  }
  // The lowest channel, 118.0, is "one one eight decimal zero".
  const p = frequency(() => 0);
  assert.equal(p.display, '118.0');
  assert.equal(spokenText(p.tokens), 'one one eight decimal zero');
});

test('headings, altitudes and squawk codes', () => {
  for (let i = 0; i < N; i++) {
    const h = heading(rng);
    const deg = Number(h.display.split(' ')[1]);
    assert.ok(deg >= 5 && deg <= 360 && deg % 5 === 0, h.display);
    assert.equal(h.tokens.length, 4);
    const a = altitude(rng);
    if (a.display.startsWith('FL')) {
      assert.deepEqual(a.tokens.slice(0, 2), ['flight', 'level']);
      assert.ok(Number(a.display.slice(2)) >= 180);
    } else {
      const ft = Number(a.display.replace(/,/g, ''));
      assert.ok(ft >= 1000 && ft < 18000 && ft % 500 === 0, a.display);
      assert.ok(a.tokens.includes('thousand'));
      assert.equal(a.tokens.includes('hundred'), ft % 1000 !== 0);
    }
    assert.equal(tokensToText(a.tokens, course), a.display);
    const s = squawk(rng);
    assert.match(s.display, /^squawk [0-7]{4}$/);
  }
  assert.equal(spokenText(['1', '2', 'thousand', '5', 'hundred']), 'one two thousand fife hundred');
});

test('tokensToText turns spoken tokens back into compact text', () => {
  const t = (s) => s.split(' ');
  assert.equal(tokensToText(t('november 1 2 3 alfa bravo'), course), 'N123AB');
  assert.equal(tokensToText(t('1 1 9 decimal 2'), course), '119.2');
  assert.equal(tokensToText(t('heading 2 7 0'), course), 'heading 270');
  assert.equal(tokensToText(t('1 2 thousand 5 hundred'), course), '12,500');
  assert.equal(tokensToText(t('flight level 3 5 0'), course), 'FL350');
  assert.equal(tokensToText(t('squawk 7 7 0 0'), course), 'squawk 7700');
});

test('multiple choice: four unique, valid options including the answer, differing in one item', () => {
  for (let i = 0; i < 200; i++) {
    for (const make of [callsign, frequency, heading, altitude, squawk]) {
      const p = make(rng);
      p.text = tokensToText(p.tokens, course);
      const { options, answer } = makeChoices(p, course, rng);
      assert.equal(answer, p.text);
      assert.ok(options.includes(answer));
      assert.equal(new Set(options).size, options.length);
      assert.ok(options.length >= 3, `${p.text}: ${options}`);
      for (const o of options) assert.ok(validOption(p.kind, o), `${p.kind} ${o}`);
    }
  }
  const single = { kind: 'letter', tokens: ['bravo'], items: ['B'] };
  const { options } = makeChoices(single, course, makeRng(1));
  assert.equal(options.length, 4);
  // Distractors for B come from its sound-alike list first.
  const alike = options.filter((o) => o !== 'B');
  assert.ok(alike.every((o) => course.confusable.B.includes(o)), options.join());
});

test('levels unlock with mastery and nextPrompt returns graded items', () => {
  const ids = course.items.map((i) => i.id);
  assert.deepEqual(unlockedLevels(course, {}).map((l) => l.id), ['letters', 'digits']);
  const strong = Object.fromEntries(ids.map((id) => [id, { id, box: 4, due: 0, seen: 5, right: 5, wrong: 0, lapses: 0, avgMs: 1000 }]));
  assert.equal(unlockedLevels(course, strong).length, course.levels.length);
  const kinds = new Set();
  for (let i = 0; i < 200; i++) {
    const p = nextPrompt(course, strong, { rng });
    kinds.add(p.level);
    for (const id of p.items) assert.ok(course.itemById(id), id);
    for (const t of p.tokens) assert.ok(ALL_TOKENS.includes(t), t);
    assert.ok(p.difficulty > 0.5);
  }
  assert.ok(kinds.size >= 5, [...kinds].join());
  const fresh = nextPrompt(course, {}, { rng });
  assert.equal(fresh.level, 'letters');
});

test('course framework: registry and future course list', () => {
  assert.ok(COURSES.length >= 1);
  for (const c of COURSES) {
    for (const key of ['id', 'title', 'items', 'levels', 'sources']) assert.ok(c[key], key);
    for (const lv of c.levels) assert.equal(typeof lv.make, 'function');
  }
  // Built courses leave the future list as they land: 35 in all (docs/CURRICULUM.md rows, bumped by each new
  // registered course). Made-up bonus courses (fiction: true, the saucer section) are extra and never on that list.
  assert.equal(FUTURE_COURSES.length + COURSES.filter((c) => !c.fiction).length, 35);
  // No released course is still listed as planned (the first planned one changes as courses land).
  for (const c of COURSES) assert.ok(!FUTURE_COURSES.some((f) => f.toLowerCase() === c.title.toLowerCase()), c.title);
  // All 29 original CURRICULUM rows are released now (row 20, "practice", was the last): nothing left here.
  assert.deepEqual(FUTURE_COURSES, []);
});
