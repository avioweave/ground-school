import test from 'node:test';
import assert from 'node:assert/strict';
import course, { ITEMS, makePrompt } from '../src/courses/charts/index.js';
import { COURSES } from '../src/courses/index.js';
import { makeRng } from '../src/drill.js';

test('charts course is registered and sized for the grid', () => {
  assert.ok(COURSES.includes(course));
  assert.ok(ITEMS.length >= 8 && ITEMS.length <= 40, String(ITEMS.length));
  for (const i of ITEMS) assert.ok(course.gridLabel(i).big.length <= 4, i.id);
  assert.ok(course.sources.some((s) => /Chart Users/i.test(s.title)));
});

test('every prompt accepts its own solution and rejects a wrong one', () => {
  const rng = makeRng(31);
  for (let r = 0; r < 60; r++) for (const item of ITEMS) {
    const p = makePrompt(item.id, rng);
    const res = p.check(p.solution);
    assert.equal(res.correct, true, `${item.id}: ${JSON.stringify(p.solution)} -> ${JSON.stringify(res)}`);
    if (p.answer.type === 'choose') {
      const n = p.answer.options.length;
      assert.ok(n >= 2 && n <= 4, item.id);
      assert.equal(p.check((Number(p.solution) + 1) % n).correct, false, item.id);
    } else if (p.answer.type === 'typed') {
      assert.equal(p.check('not a number').correct, false, item.id);
      assert.equal(p.check('').correct, false, item.id);
    }
    assert.ok(p.scene, item.id + ' has a scene');
  }
});

test('airport data-block facts come from the plotter course\'s existing fictional chart', () => {
  // Reuses src/tools/plotter/chart.js AIRPORTS (towered/non-towered, lit/unlit,
  // with/without ATIS) rather than inventing a second fictional chart.
  const rng = makeRng(5);
  const seen = { towered: new Set(), light: new Set() };
  for (let r = 0; r < 40; r++) {
    seen.towered.add(makePrompt('d-towered', rng).text);
    seen.light.add(makePrompt('d-light', rng).text);
  }
  assert.deepEqual([...seen.towered].sort(), ['No', 'Yes']);
  assert.deepEqual([...seen.light].sort(), ['No', 'Yes']);
});

test('MEF reading and the FAA source-error-margin method', () => {
  const rng = makeRng(9);
  for (let r = 0; r < 20; r++) {
    const p = makePrompt('m-read', rng);
    const m = p.text.match(/(\d+) ft/);
    assert.ok(Number(m[1]) % 100 === 0);
  }
  // FAA worked example: obstacle top 2,649 ft + 100 ft source error = 2,749, rounded up to 2,800.
  assert.equal(Math.ceil((2649 + 100) / 100) * 100, 2800);
  const p = makePrompt('m-margin', rng);
  assert.ok(Number(p.solution) % 100 === 0);
  assert.ok(Number(p.solution) > 1200);
});

test('obstruction MSL/AGL: the bold number is MSL, the parenthesized one is AGL', () => {
  const rng = makeRng(2);
  for (let r = 0; r < 20; r++) {
    const msl = makePrompt('o-msl', rng);
    assert.equal(msl.solution, 0);
    const agl = makePrompt('o-agl', rng);
    assert.equal(agl.solution, 1);
  }
});

test('intro cards exist for every item, no brand names', () => {
  for (const item of ITEMS) {
    const intro = course.intro(item.id);
    assert.ok(intro.title && intro.text && intro.scene && intro.answer, item.id);
    assert.ok(item.text.length <= 320, item.id + ' intro fits');
  }
  assert.ok(!/cessna|piper|beech|cirrus|garmin|skyhawk/i.test(JSON.stringify(ITEMS)));
});

test('miss details stay short enough for the 1280x700 miss screen', () => {
  const rng = makeRng(41);
  for (let r = 0; r < 30; r++) for (const item of ITEMS) {
    const p = makePrompt(item.id, rng);
    const wrong = p.answer.type === 'choose' ? (Number(p.solution) + 1) % p.answer.options.length : 'wrong';
    const res = p.check(wrong);
    if (res.detail) assert.ok(res.detail.length <= 150, `${item.id}: ${res.detail}`);
  }
});
