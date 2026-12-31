import test from 'node:test';
import assert from 'node:assert/strict';
import course, { ITEMS, makePrompt, sceneHtml, loadFactor } from '../src/courses/maneuvers/index.js';
import { planeScene, PLANE_DRAWINGS, patternPlane, bankPlane, pitchPlane, LEG_HEADING } from '../src/courses/maneuvers/plane-scenes.js';
import { COURSES } from '../src/courses/index.js';
import { makeRng } from '../src/drill.js';

test('maneuvers course is registered and sized for the grid', () => {
  assert.ok(COURSES.includes(course));
  assert.ok(ITEMS.length >= 15 && ITEMS.length <= 40, String(ITEMS.length));
  for (const i of ITEMS) assert.ok(course.gridLabel(i).big.length <= 5, i.short);
  assert.ok(course.sources.some((s) => /8083-3C/.test(s.title) && /Chapter 8/.test(s.title)));
  assert.ok(course.sources.some((s) => /8083-25C/.test(s.title)));
});

test('facts: load factor matches the aero course\u2019s relation (1 / cos bank)', () => {
  assert.equal(loadFactor(60).toFixed(2), '2.00');
  assert.equal(loadFactor(45).toFixed(2), '1.41');
  const by = Object.fromEntries(ITEMS.map((i) => [i.id, i]));
  assert.match(by.patlegs.answer, /Departure, crosswind, downwind, base, final/);
  assert.match(by.patdeparture.text, /300 ft of pattern altitude/);
  assert.match(by.steepdef.text, /45.*60/);
  assert.match(by.steeploadfactor.text, /at 60.{0,3}it is 2 G/);
  assert.match(by.slowdef.text, /stall warning/);
  assert.match(by.stallsteps.text, /reduce the angle of attack.*roll the wings level.*add power/i);
  assert.match(by.stallimpending.text, /impending stall is a stall warning/i);
  assert.match(by.stallimpending.text, /full stall happens once the critical angle is exceeded/i);
  assert.match(by.landroundout.text, /10 to 20 ft/);
  assert.match(by.landgoaround.text, /power, attitude, configuration/i);
});

test('traffic-pattern leg headings are a fixed, world-aligned convention (left traffic)', () => {
  assert.equal(LEG_HEADING.departure, 0);
  assert.equal(LEG_HEADING.downwind, 180);
  assert.equal(LEG_HEADING.crosswind, 270);
  assert.equal(LEG_HEADING.base, 90);
  assert.equal(LEG_HEADING.final, 0);
});

test('plane3d scenes resolve for every PLANE_DRAWINGS kind, never a drawn airplane', () => {
  for (const d of PLANE_DRAWINGS) {
    const scene = planeScene({ d, leg: 'downwind', bank: 40, pitch: 10 });
    assert.ok(scene && typeof scene === 'object', d);
  }
  assert.ok(patternPlane({ leg: 'base' }).ground);
  assert.ok(bankPlane({ bank: 50 }).attitude.bank === 50);
  assert.ok(pitchPlane({ pitch: -8, stallBreak: true }).arrows.length === 1);
});

test('non-airplane scenes (ground-track diagrams, rule cards) draw without a plane', () => {
  assert.ok(sceneHtml({ d: 'rect' }, 200).includes('<svg'));
  assert.ok(sceneHtml({ d: 'sturn' }, 200).includes('<svg'));
  assert.ok(sceneHtml({ d: 'cards', cards: [{ big: 'A', small: 'b' }] }, 200).includes('<svg'));
});

test('every prompt accepts its solution and rejects a wrong answer', () => {
  const rng = makeRng(31);
  for (let round = 0; round < 60; round++) {
    for (const item of ITEMS) {
      const p = makePrompt(item.id, rng);
      assert.equal(p.answer.type, 'choose');
      const n = p.answer.options.length;
      assert.ok(n >= 2 && n <= 4, item.id);
      assert.equal(new Set(p.answer.options.map((o) => o.label)).size, n, item.id + ' distinct');
      assert.ok(p.answer.options.every((o) => typeof o.label === 'string' && o.label.length), item.id + ' labels');
      assert.equal(p.answer.options[p.solution].label, p.text, item.id);
      assert.equal(p.check(p.solution).correct, true, item.id);
      assert.equal(p.check((p.solution + 1) % n).correct, false, item.id);
      assert.ok(p.why && p.why.length <= 120, item.id + ' why line length');
    }
  }
});

test('no question or hint text gives the answer away before it is answered', () => {
  const rng = makeRng(7);
  for (const item of ITEMS) {
    for (let i = 0; i < 8; i++) {
      const p = makePrompt(item.id, rng);
      const before = `${p.question} ${p.hint || ''}`.toLowerCase();
      if (p.text && p.text.length > 3) assert.ok(!before.includes(p.text.toLowerCase()), `${item.id}: "${p.text}" leaked`);
    }
  }
});
