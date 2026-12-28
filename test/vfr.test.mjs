import test from 'node:test';
import assert from 'node:assert/strict';
import course, { ITEMS, makePrompt, cruiseAltitudeOk, RIGHT_OF_WAY, sceneHtml } from '../src/courses/vfr/index.js';
import { COURSES } from '../src/courses/index.js';
import { makeRng } from '../src/drill.js';

test('vfr course is registered and sized for the grid', () => {
  assert.ok(COURSES.includes(course));
  assert.ok(ITEMS.length >= 15 && ITEMS.length <= 40, String(ITEMS.length));
  for (const i of ITEMS) assert.ok(course.gridLabel(i).big.length <= 4, i.short);
  assert.ok(course.sources.some((s) => /25B/.test(s.title) && /25C/.test(s.title)) && course.sources.some((s) => /Chapter 4/.test(s.title)));
});

test('facts: cruising altitudes (odd + 500 east, even + 500 west)', () => {
  assert.equal(cruiseAltitudeOk(90, 5500), true);
  assert.equal(cruiseAltitudeOk(90, 4500), false);
  assert.equal(cruiseAltitudeOk(270, 4500), true);
  assert.equal(cruiseAltitudeOk(270, 5500), false);
  assert.equal(cruiseAltitudeOk(179, 3500), true);
  assert.equal(cruiseAltitudeOk(180, 3500), false);
  assert.equal(cruiseAltitudeOk(0, 7500), true);
  assert.equal(cruiseAltitudeOk(90, 5000), false);
});

test('facts: right-of-way', () => {
  assert.equal(RIGHT_OF_WAY.right.you, 'give');
  assert.equal(RIGHT_OF_WAY.left.you, 'keep');
  assert.equal(RIGHT_OF_WAY.headon.you, 'both');
  assert.equal(RIGHT_OF_WAY.overtake.you, 'give');
  assert.equal(RIGHT_OF_WAY.balloon.you, 'give');
  assert.equal(RIGHT_OF_WAY.landing.you, 'give');
  const byId = Object.fromEntries(ITEMS.map((i) => [i.id, i]));
  assert.match(byId['fuel-day'].text, /30 more minutes/);
  assert.match(byId['fuel-night'].text, /45 minutes/);
  assert.match(byId['alt-congested'].text, /1,000 ft above the highest obstacle within 2,000 ft/);
  assert.match(byId['alcohol'].text, /8 hours.*0\.04/);
  assert.match(byId['oxygen'].text, /12,500.*30 minutes.*14,000.*15,000/);
  assert.match(byId['doc-arrow'].text, /Airworthiness.*Registration.*Radio.*Operating.*Weight/);
});

test('every prompt accepts its solution and rejects a wrong answer', () => {
  const rng = makeRng(47);
  for (let round = 0; round < 50; round++) {
    for (const item of ITEMS) {
      const p = makePrompt(item.id, rng);
      assert.equal(p.answer.type, 'choose');
      assert.ok(p.answer.options.length >= 2 && p.answer.options.length <= 4, item.id);
      assert.equal(new Set(p.answer.options.map((o) => o.label)).size, p.answer.options.length, item.id + ' distinct');
      assert.equal(p.check(p.solution).correct, true, item.id);
      assert.equal(p.check((p.solution + 1) % p.answer.options.length).correct, false, item.id);
      if (item.id === 'cruise') {
        const course = Number(p.question.match(/course (\d{3})/)[1]);
        assert.equal(cruiseAltitudeOk(course, Number(p.text.replace(',', ''))), true);
        for (const o of p.answer.options) if (o.label !== p.text) assert.equal(cruiseAltitudeOk(course, Number(o.label.replace(',', ''))), false);
      }
    }
  }
});

test('intro cards with pictures', () => {
  for (const item of ITEMS) {
    const intro = course.intro(item.id);
    assert.ok(intro.title && intro.text && intro.scene && intro.answer, item.id);
    const svg = sceneHtml(intro.scene, 200);
    assert.ok(svg.startsWith('<svg'), item.id);
    assert.ok(!/[\u{1F000}-\u{1FFFF}]/u.test(svg), item.id + ': no emoji (they render as boxes on some systems)');
  }
});
