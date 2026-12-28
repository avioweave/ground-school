import test from 'node:test';
import assert from 'node:assert/strict';
import course, { ITEMS, makePrompt, NUMBERS } from '../src/courses/airspace/index.js';
import { COURSES } from '../src/courses/index.js';
import { chartSvg } from '../src/tools/plotter/chart.js';
import { makeRng } from '../src/drill.js';

test('airspace course is registered and its chart labels match its numbers', () => {
  assert.ok(COURSES.includes(course));
  assert.ok(ITEMS.length >= 10 && ITEMS.length <= 40);
  const svg = chartSvg();
  // The fictional chart prints 51/SFC and 51/23 for Class C and [37] for Class D.
  assert.ok(svg.includes('>51<') && svg.includes('>SFC<') && svg.includes('>23<') && svg.includes('>37<'));
  assert.equal(NUMBERS.cTop, 5100); assert.equal(NUMBERS.cShelfFloor, 2300); assert.equal(NUMBERS.dTop, 3700);
  // Ceilings are about 4,000 ft (C) and 2,500 ft (D) above the airports, as typical.
  assert.ok(Math.abs(NUMBERS.cTop - NUMBERS.phrElev - 4000) < 100);
  assert.ok(Math.abs(NUMBERS.dTop - NUMBERS.cgpElev - 2500) < 100);
  assert.ok(Math.abs(NUMBERS.cShelfFloor - NUMBERS.phrElev - 1200) < 100);
});

test('every prompt accepts its solution and rejects a wrong answer', () => {
  const rng = makeRng(29);
  for (let round = 0; round < 60; round++) {
    for (const item of ITEMS) {
      const p = makePrompt(item.id, rng);
      assert.equal(p.answer.type, 'choose');
      assert.ok(p.answer.options.length >= 2 && p.answer.options.length <= 4);
      assert.equal(p.check(p.solution).correct, true, item.id);
      assert.equal(p.check((p.solution + 1) % p.answer.options.length).correct, false, item.id);
      const labels = p.answer.options.map((o) => o.label + JSON.stringify(o.scene || ''));
      assert.equal(new Set(labels).size, labels.length, `${item.id} options distinct`);
    }
  }
});

test('facts: altitude questions follow the printed numbers', () => {
  const rng = makeRng(4);
  let seen = 0;
  for (let i = 0; i < 200; i++) {
    for (const [id, lo, hi] of [['c-inner', 0, 5100], ['c-shelf', 2300, 5100], ['d-box', 0, 3700]]) {
      const p = makePrompt(id, rng);
      if (p.altitude === undefined) continue;
      seen++;
      const want = p.altitude > hi ? 'Above it (not in it)' : p.altitude < lo ? 'Below it (not in it)' : 'Inside it';
      assert.equal(p.text, want, `${id} at ${p.altitude}`);
      assert.ok(Math.abs(p.altitude - hi) >= 300 && (lo === 0 || Math.abs(p.altitude - lo) >= 300), 'never on a boundary');
    }
  }
  assert.ok(seen > 100);
});

test('facts: class A, entry rules and depictions', () => {
  const rng = makeRng(1);
  assert.equal(makePrompt('cls-a', rng).text, '18,000 ft MSL');
  assert.equal(makePrompt('enter-b', rng).text, 'An ATC clearance');
  for (let i = 0; i < 20; i++) {
    const p = makePrompt('enter-cd', rng);
    if (/Aircraft calling/.test(p.question)) assert.match(p.text, /^No/);
    if (/"November 123AB, stand by\."/.test(p.question)) assert.match(p.text, /^Yes/);
  }
  const byId = Object.fromEntries(ITEMS.map((i) => [i.id, i]));
  assert.equal(byId['cls-c'].klass, 'Class C');
  assert.match(byId['cls-c'].title, /solid magenta/);
  assert.match(byId['cls-d'].title, /dashed blue/);
  assert.match(byId['cls-e'].title, /dashed magenta/);
  assert.match(byId['cls-b'].title, /solid blue/);
});

test('intro cards for every item; chart scenes say not for navigation', () => {
  for (const item of ITEMS) {
    const intro = course.intro(item.id);
    assert.ok(intro.title && intro.text && intro.answer, item.id);
  }
  assert.ok(course.summary.includes('Not for navigation'));
});
