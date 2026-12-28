import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalize, align, score } from '../src/scorer.js';
import course from '../src/courses/phonetic.js';

const p = (text) => {
  const tokens = [...text].map((c) => (c === '.' ? 'decimal' : course.tokenForChar(c)));
  return { tokens, items: [...text].filter((c) => c !== '.') };
};

test('normalize: compact callsign and spelled words give the same tokens', () => {
  const want = ['november', '1', '2', '3', 'alfa', 'bravo'];
  assert.deepEqual(normalize('N123AB').tokens, want);
  assert.deepEqual(normalize('n123ab').tokens, want);
  assert.deepEqual(normalize('November one two three Alpha Bravo').tokens, want);
  assert.deepEqual(normalize('november wun too tree alfa bravo').tokens, want);
  assert.deepEqual(normalize('N 1 2 3 A B').tokens, want);
});

test('normalize: aviation number words and their plain forms', () => {
  assert.deepEqual(normalize('tree fower fife niner').tokens, ['3', '4', '5', '9']);
  assert.deepEqual(normalize('three four five nine').tokens, ['3', '4', '5', '9']);
  assert.deepEqual(normalize('one one niner decimal two').tokens, ['1', '1', '9', 'decimal', '2']);
  assert.deepEqual(normalize('119.2').tokens, ['1', '1', '9', 'decimal', '2']);
  assert.deepEqual(normalize('one two one point five').tokens, ['1', '2', '1', 'decimal', '5']);
  assert.deepEqual(normalize('12,500').tokens, ['1', '2', '5', '0', '0']);
  assert.deepEqual(normalize('FL350').tokens, ['flight', 'level', '3', '5', '0']);
  assert.deepEqual(normalize('X-ray juliet whisky').tokens, ['xray', 'juliett', 'whiskey']);
});

test('normalize: small typos in spelled words still count, unknown words do not become words', () => {
  assert.deepEqual(normalize('bravoo sierrra').tokens, ['bravo', 'sierra']);
  assert.equal(normalize('bravo').words, true);
  assert.equal(normalize('B').words, false);
  assert.deepEqual(normalize('KQZ').tokens, ['kilo', 'quebec', 'zulu']);
});

test('normalize: recognizer number words are split into digits', () => {
  assert.deepEqual(normalize('November twenty three alpha').tokens, ['november', '2', '0', '3', 'alfa']);
});

test('align marks ok, wrong, missing and extra tokens', () => {
  const rows = align(['a', 'b', 'c'], ['a', 'x', 'c', 'd']);
  assert.deepEqual(rows.map((r) => r.status), ['ok', 'wrong', 'ok', 'extra']);
  const rows2 = align(['a', 'b', 'c'], ['a', 'c']);
  assert.deepEqual(rows2.map((r) => r.status), ['ok', 'missing', 'ok']);
});

test('score: correct answers in either form', () => {
  const prompt = p('N123AB');
  assert.equal(score(prompt, 'N123AB').correct, true);
  assert.equal(score(prompt, 'november one two tree alfa bravo').correct, true);
  assert.equal(score(prompt, 'N123AD').correct, false);
});

test('score: per-token feedback names the wrong and missing tokens', () => {
  const prompt = p('N123AB');
  const r = score(prompt, 'N123AD');
  assert.equal(r.correct, false);
  assert.deepEqual(r.wrongTokens, ['bravo']);
  const wrong = r.rows.find((x) => x.status === 'wrong');
  assert.deepEqual([wrong.expected, wrong.got], ['bravo', 'delta']);
  const r2 = score(prompt, 'N12AB');
  assert.deepEqual(r2.wrongTokens, ['3']);
  assert.ok(r2.accuracy > 0.7 && r2.accuracy < 1);
});

test('score: alternatives and optional prefixes', () => {
  const heading = { tokens: ['heading', '2', '7', '0'], items: ['2', '7', '0'], alternatives: [['2', '7', '0']] };
  assert.equal(score(heading, '270').correct, true);
  assert.equal(score(heading, 'heading two seven zero').correct, true);
  assert.equal(score(heading, '207').correct, false);
  const alt = { tokens: ['1', '2', 'thousand', '5', 'hundred'], items: ['1', '2', '5'], alternatives: [['1', '2', '5', '0', '0']] };
  assert.equal(score(alt, '12,500').correct, true);
  assert.equal(score(alt, 'one two thousand fife hundred').correct, true);
  const fl = { tokens: ['flight', 'level', '3', '5', '0'], items: ['3', '5', '0'], alternatives: [['3', '5', '0']] };
  assert.equal(score(fl, 'FL350').correct, true);
  assert.equal(score(fl, 'flight level tree fife zero').correct, true);
});

test('score: requireWords rejects a bare letter when words were asked for', () => {
  const prompt = p('B');
  assert.equal(score(prompt, 'B', { requireWords: true }).correct, false);
  assert.equal(score(prompt, 'B', { requireWords: true }).wordsMissing, true);
  assert.equal(score(prompt, 'bravo', { requireWords: true }).correct, true);
});

test('score: empty answer is wrong with every token missing', () => {
  const r = score(p('AB'), '');
  assert.equal(r.correct, false);
  assert.deepEqual(r.wrongTokens, ['alfa', 'bravo']);
});

test('spoken: recognizer sound-alikes count as the radio words', () => {
  const sp = (x) => normalize(x, { spoken: true }).tokens;
  assert.deepEqual(sp('for'), ['4']);
  assert.deepEqual(sp('flower'), ['4']);
  assert.deepEqual(sp('power'), ['4']);
  assert.deepEqual(sp('four'), ['4']);
  assert.deepEqual(sp('free'), ['3']);
  assert.deepEqual(sp('three'), ['3']);
  assert.deepEqual(sp('fight'), ['5']);
  assert.deepEqual(sp('nina'), ['9']);
  assert.deepEqual(sp('nine'), ['9']);
  assert.deepEqual(sp('oh'), ['0']);
  assert.deepEqual(sp('ate'), ['8']);
  assert.deepEqual(sp('gulf mic kay beck pop a x ray'), ['golf', 'mike', 'quebec', 'papa', 'xray']);
  assert.deepEqual(sp('november won to tree alpha bravo'), ['november', '1', '2', '3', 'alfa', 'bravo']);
});

test('spoken: digit runs are split', () => {
  const sp = (x) => normalize(x, { spoken: true }).tokens;
  assert.deepEqual(sp('42'), ['4', '2']);
  assert.deepEqual(sp('9er'), ['9']);
  assert.deepEqual(sp('November 123 alpha'), ['november', '1', '2', '3', 'alfa']);
});

test('spoken: heard lists what each word counted as', () => {
  assert.deepEqual(normalize('flower', { spoken: true }).heard, [{ word: 'flower', tokens: ['4'] }]);
  assert.deepEqual(normalize('kay beck 42', { spoken: true }).heard,
    [{ word: 'kay beck', tokens: ['quebec'] }, { word: '42', tokens: ['4', '2'] }]);
});

test('score: spoken flag accepts sound-alikes, typed stays strict', () => {
  assert.equal(score(p('4'), 'flower', { spoken: true }).correct, true);
  assert.equal(score(p('4'), 'for', { spoken: true }).correct, true);
  assert.equal(score(p('3'), 'free', { spoken: true }).correct, true);
  assert.equal(score(p('9'), 'nina', { spoken: true }).correct, true);
  assert.equal(score(p('N123AB'), 'november won to tree alpha bravo', { spoken: true }).correct, true);
  assert.equal(score(p('42'), '42', { spoken: true }).correct, true);
  assert.deepEqual(normalize('for').tokens, []);
  assert.equal(score(p('4'), 'for').correct, false);
});
