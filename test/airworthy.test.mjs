import test from 'node:test';
import assert from 'node:assert/strict';
import course, { ITEMS, makePrompt, INSPECTIONS, DAY_VFR, NIGHT_VFR, inopDecision } from '../src/courses/airworthy/index.js';
import { sceneHtml } from '../src/courses/airworthy/draw.js';
import { COURSES } from '../src/courses/index.js';
import { makeRng } from '../src/drill.js';

test('airworthy course is registered and sized for the grid', () => {
  assert.ok(COURSES.includes(course));
  assert.ok(ITEMS.length >= 15 && ITEMS.length <= 40, String(ITEMS.length));
  for (const i of ITEMS) assert.ok(course.gridLabel(i).big.length <= 4, i.short);
  for (const r of ['91.203', '91.205', '91.207', '91.213', '91.409', '91.411', '91.413']) assert.ok(course.sources.some((s) => s.title.includes(r)), r);
});

test('facts: intervals and required equipment (14 CFR part 91, eCFR 2026-12-11)', () => {
  assert.equal(INSPECTIONS.annual.months, 12);
  assert.deepEqual([INSPECTIONS.hundred.hours, INSPECTIONS.hundred.overrun], [100, 10]);
  assert.deepEqual([INSPECTIONS.elt.months, INSPECTIONS.elt.batteryHours, INSPECTIONS.elt.batteryLife], [12, 1, 0.5]);
  assert.equal(INSPECTIONS.transponder.months, 24);
  assert.equal(INSPECTIONS.altimeter.months, 24);
  for (const x of ['Airspeed indicator', 'Altimeter', 'Magnetic direction indicator', 'Tachometer', 'Oil pressure gauge', 'Oil temperature gauge']) assert.ok(DAY_VFR.includes(x), x);
  assert.ok(!DAY_VFR.some((x) => /attitude|heading/i.test(x)));
  for (const x of ['Position lights', 'Anticollision lights', 'Spare fuses']) assert.ok(NIGHT_VFR.includes(x), x);
  assert.equal(inopDecision('oiltemp'), 'no-go');
  assert.equal(inopDecision('airspeed', { night: true }), 'no-go');
  assert.equal(inopDecision('landinglight'), 'go');
  assert.equal(inopDecision('landinglight', { night: true }), 'go');
  assert.equal(inopDecision('landinglight', { night: true, hire: true }), 'no-go');
  assert.equal(inopDecision('position'), 'go');
  assert.equal(inopDecision('position', { night: true }), 'no-go');
  assert.equal(inopDecision('attitude', { night: true }), 'go');
  const by = Object.fromEntries(ITEMS.map((i) => [i.id, i]));
  assert.match(by.awcert.text, /cabin or cockpit entrance/);
  assert.match(by.hundred.text, /100 hours.*10 hours/);
  assert.match(by.elt.text, /12 calendar months.*1 cumulative hour.*50 percent.*50 nautical miles/);
  assert.match(by.inoprule.text, /type certificate.*equipment list.*91\.205.*AD/);
  assert.match(by.placard.text, /Inoperative.*pilot or mechanic/);
  assert.match(by.daysafety.text, /July 18, 1978.*March 11, 1996/);
});

test('every prompt accepts its solution and rejects a wrong answer', () => {
  const rng = makeRng(19);
  const verdicts = new Set();
  for (let r = 0; r < 80; r++) for (const item of ITEMS) {
    const p = makePrompt(item.id, rng);
    const n = p.answer.options.length;
    assert.ok(n >= 2 && n <= 4, item.id);
    assert.equal(new Set(p.answer.options.map((o) => o.label)).size, n, item.id);
    assert.equal(p.answer.options[p.solution].label, p.text);
    assert.equal(p.check(p.solution).correct, true);
    assert.equal(p.check((p.solution + 1) % n).correct, false);
    assert.ok(p.check(0).detail.length <= 120, item.id + ' short miss line');
    if (item.id === 'inopcase') verdicts.add(p.text.slice(0, 2));
    if (p.scene) assert.ok(sceneHtml(p.scene, 200).startsWith('<svg'));
  }
  assert.deepEqual([...verdicts].sort(), ['Go', 'No']);
});

test('intro cards with live drawings; no brand names', () => {
  for (const item of ITEMS) {
    const intro = course.intro(item.id);
    assert.ok(intro.title && intro.text && intro.scene && intro.answer, item.id);
    assert.ok(sceneHtml(intro.scene, 200).startsWith('<svg'), item.id);
    assert.ok(item.text.length <= 300, item.id + ' intro fits');
  }
  assert.ok(!/cessna|piper|beech|cirrus|garmin|skyhawk/i.test(JSON.stringify(ITEMS)));
});
