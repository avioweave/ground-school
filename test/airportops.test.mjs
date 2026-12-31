import test from 'node:test';
import assert from 'node:assert/strict';
import course, { ITEMS, makePrompt } from '../src/courses/airportops/index.js';
import { COURSES } from '../src/courses/index.js';
import { makeRng } from '../src/drill.js';

test('airportops course is registered and sized for the grid', () => {
  assert.ok(COURSES.includes(course));
  assert.equal(ITEMS.length, 18);
  for (const i of ITEMS) assert.ok(course.gridLabel(i).big.length <= 6, i.short);
  assert.ok(course.sources.some((s) => /4-3-3/.test(s.title) && /7-4/.test(s.title)));
  assert.ok(course.sources.some((s) => /90-66C/.test(s.title)));
  assert.ok(course.sources.some((s) => /Pilot\/Controller Glossary/.test(s.title)));
  assert.ok(course.sources.some((s) => /Airplane Flying Handbook/.test(s.title) && /Taxiing/.test(s.title)));
});

// AC 90-66C 11.3 / AIM 4-3-3a (checked live 2026-12-31).
test('facts: pattern entry and altitude', () => {
  const entry45 = ITEMS.find((i) => i.id === 'entry-45');
  assert.match(entry45.text, /45-degree angle/);
  assert.match(entry45.text, /abeam/);
  const alt = ITEMS.find((i) => i.id === 'entry-altitude');
  assert.match(alt.text, /1,000 feet AGL/);
  assert.match(alt.text, /1,500 feet AGL/);
  const dir = ITEMS.find((i) => i.id === 'entry-direction');
  assert.match(dir.text, /left/);
});

// AIM 4-3-4a (checked live 2026-12-31): wind tee/cone point INTO the wind; tetrahedron's small end points to landing.
test('facts: segmented circle indicators', () => {
  assert.match(ITEMS.find((i) => i.id === 'wind-tee').text, /large end.*INTO the wind/);
  assert.match(ITEMS.find((i) => i.id === 'wind-cone').text, /large.*open.*end shows.*INTO the wind|INTO the wind/);
  const tetra = ITEMS.find((i) => i.id === 'tetrahedron');
  assert.match(tetra.text, /small, pointed end points the way you land/);
  assert.match(tetra.text, /Never use a tetrahedron to judge the wind/);
});

// Pilot/Controller Glossary AIRCRAFT CLASSES; AIM 7-4-3/7-4-4/7-4-6 (checked live 2026-12-31).
test('facts: wake turbulence classes and avoidance', () => {
  assert.match(ITEMS.find((i) => i.id === 'wake-categories').text, /300,000 lb/);
  assert.match(ITEMS.find((i) => i.id === 'wake-categories').text, /41,000 lb/);
  assert.match(ITEMS.find((i) => i.id === 'wake-strength').text, /heavy, clean, and slow/);
  assert.match(ITEMS.find((i) => i.id === 'wake-land-same-rwy').text, /land beyond that point/);
  assert.match(ITEMS.find((i) => i.id === 'wake-depart').text, /rotate before reaching it/);
});

// Airplane Flying Handbook FAA-H-8083-3 ch. 2 (checked live 2026-12-31).
test('facts: taxi control positions in wind', () => {
  assert.match(ITEMS.find((i) => i.id === 'taxi-headwind').text, /upwind aileron goes UP/);
  assert.match(ITEMS.find((i) => i.id === 'taxi-headwind').text, /elevator stays neutral/);
  assert.match(ITEMS.find((i) => i.id === 'taxi-tailwind').text, /upwind aileron goes DOWN/);
  assert.match(ITEMS.find((i) => i.id === 'taxi-tailwind').text, /elevator.*forward\/down/);
});

// AIM 4-3-18a9-a10 (checked live 2026-12-31).
test('facts: runway incursion read-back rules', () => {
  assert.match(ITEMS.find((i) => i.id === 'incursion-readback').text, /read back the runway assignment/);
  assert.match(ITEMS.find((i) => i.id === 'incursion-readback').text, /Roger.*does not count/);
  assert.match(ITEMS.find((i) => i.id === 'incursion-lineupwait').text, /NOT a clearance for takeoff/);
});

test('every prompt accepts its solution, rejects a wrong answer, and offers distinct options', () => {
  const rng = makeRng(77);
  for (let round = 0; round < 60; round++) {
    for (const item of ITEMS) {
      const p = makePrompt(item.id, rng);
      assert.equal(p.answer.type, 'choose');
      const n = p.answer.options.length;
      assert.ok(n >= 2 && n <= 4, item.id);
      assert.equal(p.check(p.solution).correct, true, item.id);
      assert.equal(p.check((p.solution + 1) % n).correct, false, item.id);
      const labels = p.answer.options.map((o) => o.label);
      assert.equal(new Set(labels).size, n, item.id + ' distinct options');
      assert.ok(p.why && p.why.length <= 120, item.id + ' why line within budget');
    }
  }
});

test('intro cards teach every item before it is tested', () => {
  for (const item of ITEMS) {
    const intro = course.intro(item.id);
    assert.ok(intro.title && intro.text && intro.answer, item.id);
  }
});

test('no brand names or make/model names in course text', () => {
  const all = JSON.stringify(ITEMS) + JSON.stringify(course.sources) + course.summary;
  assert.ok(!/cessna|piper|skyhawk|cherokee|beech|cirrus|garmin|jeppesen|\bA380\b|airbus/i.test(all));
});

test('no answer leak: question/hint/options never contain the item label before answering', () => {
  const rng = makeRng(13);
  for (let r = 0; r < 30; r++) {
    for (const item of ITEMS) {
      const p = makePrompt(item.id, rng);
      const before = `${p.question} ${p.hint || ''} ${(p.answer.options || []).map((o) => o.label).join(' ')}`.toLowerCase();
      assert.ok(!before.includes(item.label.toLowerCase()), item.id);
    }
  }
});
