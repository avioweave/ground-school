import test from 'node:test';
import assert from 'node:assert/strict';
import course, { ITEMS, MISS, makePrompt, oxygenRule, diveWait, mayFlyAfterAlcohol, TUC, APPROACH_EFFECT, ILLUSION_NAMES, HYPOXIA_TYPES } from '../src/courses/aeromed/index.js';
import { sceneHtml, LADDER } from '../src/courses/aeromed/draw.js';
import { COURSES } from '../src/courses/index.js';
import { makeRng } from '../src/drill.js';

test('aeromed course is registered and sized for the grid', () => {
  assert.ok(COURSES.includes(course));
  assert.ok(ITEMS.length >= 15 && ITEMS.length <= 40, String(ITEMS.length));
  for (const i of ITEMS) assert.ok(course.gridLabel(i).big.length <= 4, i.short);
  assert.ok(course.sources.some((s) => /8083-25C/.test(s.title) && /Chapter 17/.test(s.title)));
  assert.ok(course.sources.some((s) => /8-1-2/.test(s.title) && /8-1-5/.test(s.title)));
  assert.ok(course.sources.some((s) => /91\.17/.test(s.title) && /91\.211/.test(s.title)));
});

test('facts: 14 CFR 91.211 supplemental oxygen', () => {
  assert.equal(oxygenRule(12500), 'none required');
  assert.equal(oxygenRule(13000), 'crew after 30 minutes');
  assert.equal(oxygenRule(14000), 'crew after 30 minutes');
  assert.equal(oxygenRule(14500), 'crew always');
  assert.equal(oxygenRule(15000), 'crew always');
  assert.equal(oxygenRule(15500), 'crew always; every occupant provided');
  assert.deepEqual(LADDER.map((r) => r.ft), [5000, 10000, 12500, 14000, 15000]);
});

test('facts: 14 CFR 91.17 alcohol', () => {
  assert.equal(mayFlyAfterAlcohol({ hoursSinceDrink: 9, bac: 0.02 }), true);
  assert.equal(mayFlyAfterAlcohol({ hoursSinceDrink: 7.9, bac: 0 }), false);
  assert.equal(mayFlyAfterAlcohol({ hoursSinceDrink: 9, bac: 0.04 }), false);
  assert.equal(mayFlyAfterAlcohol({ hoursSinceDrink: 12, bac: 0, impaired: true }), false);
});

test('facts: diving, time of useful consciousness, illusions (AIM 8-1-2, 8-1-5; PHAK 25C ch. 17)', () => {
  assert.equal(diveWait({ decoStop: false, aboveFt8000: false }), 12);
  assert.equal(diveWait({ decoStop: true, aboveFt8000: false }), 24);
  assert.equal(diveWait({ decoStop: false, aboveFt8000: true }), 24);
  assert.equal(TUC[25000], '3 to 5 minutes');
  assert.equal(TUC[30000], '1 to 2 minutes');
  assert.equal(TUC[35000], '30 to 60 seconds');
  assert.deepEqual(APPROACH_EFFECT, { narrow: 'low', wide: 'high', upslope: 'low', downslope: 'high', featureless: 'low', rain: 'low', haze: 'far', fog: 'pitch', lights: 'close' });
  assert.equal(Object.keys(ILLUSION_NAMES).length, 7);
  assert.deepEqual(Object.keys(HYPOXIA_TYPES), ['hypoxic', 'hypemic', 'stagnant', 'histotoxic']);
  const by = Object.fromEntries(ITEMS.map((i) => [i.id, i]));
  assert.match(by.hypemic.text, /carbon monoxide/);
  assert.match(by.histotoxic.text, /Alcohol/);
  assert.match(by.earblock.text, /descent/);
  assert.match(by.sinusblock.text, /during descent/);
  assert.match(by.spiral.text, /tightens/);
  assert.match(by.meds.text, /aviation medical examiner/);
});

test('every prompt accepts its solution and rejects a wrong answer', () => {
  const rng = makeRng(43);
  for (let round = 0; round < 80; round++) {
    for (const item of ITEMS) {
      const p = makePrompt(item.id, rng);
      assert.deepEqual(p.items, [item.id]);
      assert.equal(p.answer.type, 'choose');
      const n = p.answer.options.length;
      assert.ok(n >= 2 && n <= 4, item.id);
      assert.equal(new Set(p.answer.options.map((o) => o.label)).size, n, item.id + ' distinct');
      assert.equal(p.answer.options[p.solution].label, p.text);
      assert.equal(p.check(p.solution).correct, true, item.id);
      assert.equal(p.check((p.solution + 1) % n).correct, false, item.id);
      for (const o of p.answer.options) assert.ok(o.label.length <= 60, `${item.id}: option too long: ${o.label}`);
      assert.ok(p.question.length <= 140, `${item.id}: ${p.question}`);
      if (p.scene) assert.ok(sceneHtml(p.scene, 200).startsWith('<svg'), item.id);
      if (/Which illusion is this/.test(p.question)) assert.equal(p.text, ILLUSION_NAMES[item.id]);
      if (/Which kind of hypoxia/.test(p.question)) assert.equal(p.text, HYPOXIA_TYPES[item.id]);
    }
  }
});

test('question pictures never print the answer', () => {
  const rng = makeRng(7);
  const plain = (svg) => svg.replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&');
  for (let round = 0; round < 60; round++) {
    for (const item of ITEMS) {
      const p = makePrompt(item.id, rng);
      if (!p.scene) continue;
      const t = plain(sceneHtml(p.scene, 200)).toLowerCase();
      assert.ok(!t.includes(p.text.toLowerCase()), `${item.id}: picture shows "${p.text}"`);
      assert.ok(!t.includes(item.label.toLowerCase()), `${item.id}: picture names the item`);
    }
  }
});

test('intro cards with live drawings, no brand names, en-US, no medical advice beyond FAA guidance', () => {
  for (const item of ITEMS) {
    const intro = course.intro(item.id);
    assert.ok(intro.title && intro.text && intro.scene && intro.answer, item.id);
    const svg = sceneHtml(intro.scene, 200);
    assert.ok(svg.startsWith('<svg') && /role="img"/.test(svg), item.id);
  }
  const all = JSON.stringify(ITEMS) + JSON.stringify(MISS) + course.summary;
  assert.ok(!/cessna|piper|beech|cirrus|diamond|mooney|skyhawk|garmin|benadryl|tylenol|advil|dramamine/i.test(all));
  assert.ok(!/\b(colour|behaviour|recognise|organise|practise|aeroplane|centre|haemoglobin|anaemia)\b/i.test(all));
  assert.ok(!/\b(mg|dose of \d|take \d)\b/i.test(all), 'no dosing advice');
});

test('every miss explanation is one short line (fits a 1280x700 miss screen)', () => {
  for (const item of ITEMS) assert.ok(MISS[item.id] && MISS[item.id].length <= 110, `${item.id}: ${MISS[item.id]?.length}`);
  const rng = makeRng(9);
  for (let r = 0; r < 40; r++) for (const item of ITEMS) {
    const p = makePrompt(item.id, rng);
    assert.ok(p.check((p.solution + 1) % p.answer.options.length).detail.length <= 110, item.id);
  }
});
