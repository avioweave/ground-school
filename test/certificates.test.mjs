import test from 'node:test';
import assert from 'node:assert/strict';
import course, { ITEMS, makePrompt, CERTS, MEDICAL, CURRENCY } from '../src/courses/certificates/index.js';
import { sceneHtml } from '../src/courses/certificates/draw.js';
import { COURSES } from '../src/courses/index.js';
import { makeRng } from '../src/drill.js';

test('certificates course is registered and sized for the grid', () => {
  assert.ok(COURSES.includes(course));
  assert.ok(ITEMS.length >= 15 && ITEMS.length <= 40, String(ITEMS.length));
  for (const i of ITEMS) assert.ok(course.gridLabel(i).big.length <= 4, i.short);
  assert.ok(course.sources.some((s) => /part 61/.test(s.title) && /61\.23/.test(s.title) && /61\.315/.test(s.title)));
});

test('facts: ages, hours, medicals and currency (14 CFR part 61, eCFR 2026-12-11)', () => {
  assert.deepEqual([CERTS.student.age, CERTS.sport.age, CERTS.recreational.age, CERTS.private.age, CERTS.commercial.age, CERTS.atp.age, CERTS.atp.ageRestricted, CERTS.cfi.age], [16, 17, 17, 17, 18, 23, 21, 18]);
  assert.deepEqual([CERTS.sport.hours, CERTS.recreational.hours, CERTS.private.hours, CERTS.commercial.hours, CERTS.atp.hours], [20, 30, 40, 250, 1500]);
  assert.deepEqual([CERTS.private.dual, CERTS.private.solo, CERTS.sport.dual, CERTS.sport.solo], [20, 10, 15, 5]);
  assert.deepEqual([MEDICAL.first.under40, MEDICAL.first.over40, MEDICAL.second.months, MEDICAL.third.under40, MEDICAL.third.over40], [12, 6, 12, 60, 24]);
  assert.deepEqual(CURRENCY, { flightReviewMonths: 24, passengerDays: 90, landings: 3 });
  const by = Object.fromEntries(ITEMS.map((i) => [i.id, i]));
  // Every number an item teaches matches the table above.
  assert.match(by.private.text, /17.*40 hours \(20 with an instructor, 10 solo\)/);
  assert.match(by.sport.text, /17, at least 20 hours \(15 with an instructor, 5 solo\)/);
  assert.match(by.recreational.text, /17 and at least 30 hours/);
  assert.match(by.commercial.text, /18 and at least 250 hours/);
  assert.match(by.atp.text, /23 years old and 1,500 hours.*21/);
  assert.match(by.student.text, /16 years old.*14 for gliders and balloons/);
  assert.match(by.duration.text, /60 calendar months.*under 40.*24 calendar months.*40 or older/);
  assert.match(by.basicmed.text, /7 seats \(6 passengers\), up to 12,500 lb, below 18,000 ft MSL and 250 knots/);
  assert.match(by.endorse.text, /over 200 horsepower/);
  assert.match(by.type.text, /over 12,500 pounds/);
  assert.match(by.night.text, /1 hour after sunset and 1 hour before sunrise/);
});

test('every prompt accepts its solution and rejects a wrong answer', () => {
  const rng = makeRng(13);
  for (let r = 0; r < 60; r++) for (const item of ITEMS) {
    const p = makePrompt(item.id, rng);
    const n = p.answer.options.length;
    assert.ok(n >= 2 && n <= 4, item.id);
    assert.equal(new Set(p.answer.options.map((o) => o.label)).size, n, item.id);
    assert.equal(p.answer.options[p.solution].label, p.text);
    assert.equal(p.check(p.solution).correct, true);
    assert.equal(p.check((p.solution + 1) % n).correct, false);
    assert.ok(p.check(0).detail.length <= 120, item.id + ' short miss line');
    if (p.scene) assert.ok(sceneHtml(p.scene, 200).startsWith('<svg'));
  }
  // Each item's questions all come up.
  for (const item of ITEMS) assert.ok(item.qs.length >= 1 && item.qs.every((q) => q[2].length >= 2), item.id);
});

test('intro cards with live drawings; no brand names', () => {
  for (const item of ITEMS) {
    const intro = course.intro(item.id);
    assert.ok(intro.title && intro.text && intro.scene && intro.answer, item.id);
    const svg = sceneHtml(intro.scene, 200);
    assert.ok(svg.startsWith('<svg') && /role="img"/.test(svg), item.id);
    assert.ok(item.text.length <= 300, item.id + ' intro fits');
  }
  assert.ok(!/cessna|piper|beech|cirrus|boeing|airbus|skyhawk/i.test(JSON.stringify(ITEMS)));
});
