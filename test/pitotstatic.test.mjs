import test from 'node:test';
import assert from 'node:assert/strict';
import course, { ITEMS, MISS, makePrompt, USES, symptoms, CAUSES, faultGauges, ALT_CHECK_FT } from '../src/courses/pitotstatic/index.js';
import { sceneHtml } from '../src/courses/pitotstatic/draw.js';
import { COURSES } from '../src/courses/index.js';
import { makeRng } from '../src/drill.js';

test('pitot-static course is registered and sized for the grid', () => {
  assert.ok(COURSES.includes(course));
  for (const i of ITEMS) assert.ok(course.gridLabel(i).big.length <= 4, i.short);
  assert.ok(course.sources.some((s) => /25C/.test(s.title) && /Chapter 8/.test(s.title)));
});

test('facts: sources and blockage symptoms (PHAK 25C chapter 8)', () => {
  assert.deepEqual(USES.airspeed, ['pitot', 'static']);
  assert.deepEqual(USES.altimeter, ['static']);
  assert.deepEqual(USES.vsi, ['static']);
  assert.equal(symptoms('pitot-drain-open', 'climb').airspeed, 'zero');
  assert.equal(symptoms('pitot-both', 'climb').airspeed, 'rises');
  assert.equal(symptoms('pitot-both', 'descend').airspeed, 'falls');
  assert.equal(symptoms('pitot-both', 'level').airspeed, 'stuck');
  assert.deepEqual(symptoms('static', 'climb'), { airspeed: 'low', altimeter: 'frozen', vsi: 'zero' });
  assert.equal(symptoms('static', 'descend').airspeed, 'high');
  assert.deepEqual(symptoms('alternate', 'level'), { airspeed: 'high', altimeter: 'high', vsi: 'brief climb' });
  assert.equal(ALT_CHECK_FT, 75);
  const by = Object.fromEntries(ITEMS.map((i) => [i.id, i]));
  assert.match(by['vsi-lag'].text, /6 to 9 seconds/);
  assert.match(by['break-vsi'].text, /no alternate static source/);
});

test('fault pictures match the symptoms (climbing or descending at a steady 80 knots)', () => {
  const val = (sc, type) => Object.values(sc.gauges.find((g) => g.type === type).state)[0];
  for (const phase of ['climb', 'descend']) {
    const up = phase === 'climb';
    const p = faultGauges('pitot-drain-open', phase);
    assert.equal(val(p, 'airspeed'), 0);
    assert.equal(Math.sign(val(p, 'vertical-speed')), up ? 1 : -1);
    const b = faultGauges('pitot-both', phase);
    assert.ok(up ? val(b, 'airspeed') > 80 : val(b, 'airspeed') < 80);
    const s = faultGauges('static', phase);
    assert.equal(val(s, 'vertical-speed'), 0);
    assert.equal(val(s, 'altimeter'), 3000);
    assert.ok(up ? val(s, 'airspeed') < 80 : val(s, 'airspeed') > 80);
  }
  assert.equal(Object.keys(CAUSES).length, 4);
});

test('every prompt accepts its solution, rejects a wrong answer, never leaks', () => {
  const rng = makeRng(41);
  for (let r = 0; r < 60; r++) {
    for (const item of ITEMS) {
      const p = makePrompt(item.id, rng);
      const n = p.answer.options.length;
      assert.equal(n, 4, item.id);
      assert.equal(new Set(p.answer.options.map((o) => o.label)).size, n);
      assert.equal(p.answer.options[p.solution].label, p.text);
      assert.equal(p.check(p.solution).correct, true);
      assert.equal(p.check((p.solution + 1) % n).correct, false);
      assert.ok(p.text.length <= 60, p.text);
      assert.ok(!p.question.toLowerCase().includes(p.text.toLowerCase()), p.question);
      if (p.scene && p.scene.view === 'system') assert.ok(!/<text/.test(sceneHtml(p.scene, 200)), `${item.id}: question picture has words`);
    }
  }
});

test('MISS texts: one line, 110 characters or less; white room', () => {
  for (const i of ITEMS) {
    assert.ok(MISS[i.id] && MISS[i.id].length <= 110, `${i.id}: ${MISS[i.id]?.length}`);
    assert.equal(makePrompt(i.id, makeRng(1)).check(-1).detail, MISS[i.id]);
  }
  assert.doesNotMatch(JSON.stringify(ITEMS) + JSON.stringify(MISS), /colour|metre|centre|aeroplane|Cessna|Piper|Garmin/i);
});
