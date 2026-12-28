import test from 'node:test';
import assert from 'node:assert/strict';
import course, { ITEMS, makePrompt, sceneHtml } from '../src/courses/emergencies/index.js';
import { COURSES } from '../src/courses/index.js';
import { makeRng } from '../src/drill.js';

test('emergencies course is registered and sized for the grid', () => {
  assert.ok(COURSES.includes(course));
  assert.ok(ITEMS.length >= 15 && ITEMS.length <= 40, String(ITEMS.length));
  for (const i of ITEMS) assert.ok(course.gridLabel(i).big.length <= 4, i.short);
  assert.ok(course.sources.some((s) => /8083-3C/.test(s.title) && /Chapter 18/.test(s.title)));
  assert.ok(course.sources.some((s) => /Lost Procedures/.test(s.title)));
  assert.ok(course.sources.some((s) => /6-3-2/.test(s.title)) && course.sources.some((s) => /91\.207/.test(s.title)));
});

test('facts match the sources', () => {
  const by = Object.fromEntries(ITEMS.map((i) => [i.id, i]));
  assert.match(by.enginefire.text, /mixture to idle cutoff and fuel selector off, leaving the ignition on/);
  assert.match(by.enginefire.text, /do not restart/);
  assert.match(by.oilfire.text, /black smoke.*oil.*orange flames.*fuel/i);
  assert.match(by.elecfire.text, /burning insulation/);
  assert.match(by.cabinfire.text, /extinguisher first; then open the vents/);
  assert.match(by.startfire.text, /keep cranking/);
  assert.match(by.descent.text, /30 to 45 degrees/);
  assert.match(by.aftertko.text, /straight ahead or with a slight turn/);
  assert.match(by.energy.text, /four times the energy/);
  assert.match(by.freq.text, /121\.5 MHz is the civil emergency frequency \(243\.0/);
  assert.match(by.elt.text, /2009/);
  assert.match(by.elttest.text, /first 5 minutes after the hour, for no more than three sweeps/);
  assert.match(by.eltrule.text, /1 cumulative hour.*half its useful life.*12 calendar months/);
  assert.match(by.fivec.text, /Climb.*Communicate.*Confess.*Comply.*Conserve/);
  assert.match(by.freq.text, /distress course/, 'codes and MAYDAY wording are left to the distress course');
});

test('every prompt accepts its solution, rejects a wrong answer and has distinct options', () => {
  const rng = makeRng(23);
  for (let round = 0; round < 60; round++) {
    for (const item of ITEMS) {
      const p = makePrompt(item.id, rng);
      const n = p.answer.options.length;
      assert.ok(n >= 3 && n <= 4, item.id);
      assert.equal(new Set(p.answer.options.map((o) => o.label)).size, n, item.id);
      assert.equal(p.answer.options[p.solution].label, p.text, item.id);
      assert.equal(p.check(p.solution).correct, true, item.id);
      assert.equal(p.check((p.solution + 1) % n).correct, false, item.id);
      assert.ok(!/\b7700\b|7600|7500|mayday|pan-pan/i.test(p.question + p.text), item.id + ': codes and distress calls are not drilled here');
    }
  }
});

test('intro cards with pictures; question pictures carry no answer words', () => {
  for (const item of ITEMS) {
    const intro = course.intro(item.id);
    assert.ok(intro.title && intro.text && intro.scene && intro.answer, item.id);
    const svg = sceneHtml(intro.scene, 200);
    assert.ok(svg.startsWith('<svg') && /role="img"/.test(svg) && !/NaN|undefined/.test(svg), item.id);
  }
  const rng = makeRng(9);
  for (let r = 0; r < 30; r++) for (const item of ITEMS) {
    const p = makePrompt(item.id, rng);
    if (!p.scene) continue;
    const shown = [...sceneHtml(p.scene, 200).matchAll(/<text[^>]*>([^<]*)<\/text>/g)].map((m) => m[1]).join(' | ');
    assert.ok(!/\b(oil|fuel|into the wind|ahead|keep cranking)\b/i.test(shown), `${item.id}: ${shown}`);
  }
  const all = JSON.stringify(ITEMS);
  assert.ok(!/cessna|piper|beech|cirrus|skyhawk|cherokee/i.test(all));
});
