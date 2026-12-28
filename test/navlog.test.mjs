import test from 'node:test';
import assert from 'node:assert/strict';
import course, { ITEMS, makePrompt, workLeg, magnetic, deviationFor, addMinutes, randomLeg, DEV_CARD, cardSvg, logSvg } from '../src/courses/navlog/index.js';
import { groundTrack, angleError } from '../src/tools/flight-computer/math.js';
import { COURSES } from '../src/courses/index.js';
import { TOOLS } from '../src/tools/index.js';
import { makeRng } from '../src/drill.js';

test('navlog course and navlog-row tool are registered', () => {
  assert.ok(COURSES.includes(course));
  assert.ok(TOOLS['navlog-row']);
  for (const i of ITEMS) assert.ok(course.gridLabel(i).big.length <= 4, i.short);
  assert.ok(course.sources.some((s) => /91\.151/.test(s.title)) && course.sources.some((s) => /25C/.test(s.title)));
});

test('facts: FAA-H-8083-25C ch. 16 steps and 14 CFR 91.151', () => {
  // East is least, west is best.
  assert.equal(magnetic(76, 6, 'W'), 82);
  assert.equal(magnetic(76, 9, 'E'), 67);
  assert.equal(magnetic(358, 6, 'W'), 4);
  // The handbook's wind example: TC 090, TAS 120, wind 045/40 -> TH 076 (14 L), GS 88; 220 NM at 88 kt = 2:30; 8 gal/h -> 20 gal.
  const l = workLeg({ tc: 90, nm: 220, tas: 120, wd: 45, ws: 40, burn: 8, varDeg: 0, varDir: 'E' });
  assert.equal(Math.round(l.th), 76); assert.equal(Math.round(l.wca), -14); assert.equal(Math.round(l.gs), 88);
  assert.ok(Math.abs(l.ete - 150) < 2); assert.ok(Math.abs(l.fuel - 20) < 0.3);
  // Deviation card: nearest entry.
  assert.equal(deviationFor(92), 2); assert.equal(deviationFor(250), -2); assert.equal(deviationFor(359), -1);
  assert.equal(DEV_CARD.length, 12);
  assert.equal(addMinutes(1435, 47), '1522');
  assert.equal(addMinutes(2350, 20), '0010');
});

test('every leg is a correct wind triangle and heading chain', () => {
  const rng = makeRng(4);
  for (let i = 0; i < 300; i++) {
    const l = randomLeg(rng);
    const g = groundTrack({ th: l.th, tas: l.tas, wd: l.wd, ws: l.ws });
    assert.ok(angleError(g.track, l.tc) < 1e-6 && Math.abs(g.gs - l.gs) < 1e-6);
    assert.equal(l.mh, magnetic(Math.round(l.th), 6, 'W'));
    assert.equal(angleError(l.ch, l.mh + deviationFor(l.mh)), 0);
    assert.ok(l.nm >= 8 && l.nm <= 60 && l.gs > 50);
  }
});

test('every prompt accepts its solution and rejects a wrong answer', () => {
  const rng = makeRng(17);
  for (let round = 0; round < 60; round++) {
    for (const item of ITEMS) {
      const p = makePrompt(item.id, rng);
      assert.equal(p.check(p.solution).correct, true, `${item.id} ${JSON.stringify(p.solution)} ${p.question}`);
      if (p.answer.type === 'choose') {
        assert.ok(p.answer.options.length >= 2);
        assert.equal(new Set(p.answer.options.map((o) => o.label)).size, p.answer.options.length);
        assert.equal(p.check((p.solution + 1) % p.answer.options.length).correct, false, item.id);
      } else if (p.answer.type === 'typed') {
        assert.equal(p.check(String(Number(p.solution) + 37)).correct, false, item.id);
      } else {
        assert.equal(p.answer.tool, 'navlog-row');
        for (const k of Object.keys(p.solution)) {
          const wrong = { ...p.solution, [k]: k === 'wca' ? (p.solution[k][0] === 'L' ? 'R' : 'L') + p.solution[k].slice(1) : String(Number(p.solution[k]) + 9) };
          assert.equal(p.check(wrong).correct, false, `${item.id} ${k}`);
        }
      }
    }
  }
});

test('intro pictures; fictional chart says not for navigation', () => {
  for (const item of ITEMS) {
    const intro = course.intro(item.id);
    assert.ok(intro.title && intro.text && intro.scene && intro.answer);
  }
  assert.ok(cardSvg(200).startsWith('<svg') && logSvg(200).startsWith('<svg'));
  const el = { innerHTML: '' };
  course.renderScene(el, { route: true }, { size: 200 });
  assert.match(el.innerHTML, /NOT FOR NAVIGATION/);
  const all = JSON.stringify(ITEMS) + course.summary;
  assert.ok(!/\bE-?6-?B\b|cessna|piper|garmin|jeppesen/i.test(all));
});
