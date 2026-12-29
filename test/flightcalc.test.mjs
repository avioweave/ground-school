import test from 'node:test';
import assert from 'node:assert/strict';
import course, { ITEMS, makePrompt, deviceSvg } from '../src/courses/flightcalc/index.js';
import * as M from '../src/tools/flight-calculator/math.js';
import { windTriangle, groundTrack, angleError } from '../src/tools/flight-computer/math.js';
import { COURSES } from '../src/courses/index.js';
import { TOOLS } from '../src/tools/index.js';
import { makeRng } from '../src/drill.js';

test('flightcalc course and flight-calculator tool are registered', () => {
  assert.ok(COURSES.includes(course));
  assert.ok(TOOLS['flight-calculator']);
  for (const i of ITEMS) assert.ok(course.gridLabel(i).big.length <= 4, i.short);
  assert.ok(course.sources.some((s) => /25C/.test(s.title) && /Chapter 16/.test(s.title)));
});

test('facts: FAA-H-8083-25C examples', () => {
  // ch. 16: 210 NM at 140 kt = 1:30; 120 kt for 1:45 = 210 NM; 270 NM in 3 h = 90 kt; 20 kt = 23 mph; 8 gal/h for 2.5 h = 20 gal.
  assert.equal(M.compute('time', { dist: '210', gs: '140' }).outputs[0].text, '1:30 (90 min)');
  assert.equal(Math.round(M.compute('dist', { gs: '120', time: '105' }).outputs[0].value), 210);
  assert.equal(Math.round(M.compute('speed', { dist: '270', time: '180' }).outputs[0].value), 90);
  assert.equal(Math.round(M.compute('nmsm', { nm: '20' }, 'nm').values.sm), 23);
  assert.equal(M.compute('fuel', { burn: '8', time: '150' }).outputs[0].value, 20);
  // ch. 16 wind triangle example: TH 076, GS 88.
  const w = M.compute('wind', { tc: '90', tas: '120', wd: '45', ws: '40' }).outputs;
  assert.equal(w[0].text, '076°'); assert.equal(w[1].text, 'L14°'); assert.equal(w[2].text, '88 kt');
  // ch. 10: gasoline 6 lb/gal (30 gal = 180 lb). ch. 11: 15 °C = 59 °F; at sea level with 29.70 set the PA is about 205 ft.
  assert.equal(M.compute('weight', { gal: '30' }, 'gal').values.lb, 180);
  assert.equal(M.compute('temp', { c: '15' }, 'c').values.f, 59);
  assert.equal(Math.round(M.fToC(59)), 15);
  assert.ok(Math.abs(M.pressureAltitude(0, 29.7) - 205) <= 3, String(M.pressureAltitude(0, 29.7)));
  assert.ok(Math.abs(M.pressureAltitude(0, 29.8) - 112) <= 3);
  assert.equal(Math.round(M.pressureAltitude(1500, 29.92)), 1500);
});

test('the wind function agrees with adding the vectors', () => {
  const rng = makeRng(8);
  for (let i = 0; i < 500; i++) {
    const v = { tc: Math.round(rng() * 359) + 1, tas: 80 + Math.round(rng() * 100), wd: Math.round(rng() * 359) + 1, ws: Math.round(rng() * 40) };
    const out = M.compute('wind', Object.fromEntries(Object.entries(v).map(([k, x]) => [k, String(x)]))).outputs;
    const g = groundTrack({ th: out[0].value, tas: v.tas, wd: v.wd, ws: v.ws });
    assert.ok(angleError(g.track, v.tc) < 1e-6 && Math.abs(g.gs - out[2].value) < 1e-6);
  }
});

test('display waits for every input; two-way conversions fill the other side', () => {
  assert.deepEqual(M.compute('time', { dist: '50' }).outputs, []);
  assert.deepEqual(M.compute('time', { dist: '50', gs: '0' }).outputs, []);
  const r = M.compute('nmsm', { sm: '115' }, 'sm');
  assert.equal(r.computed, 'nm'); assert.equal(Math.round(r.values.nm), 100);
});

test('every prompt accepts its solution and rejects a wrong answer', () => {
  const rng = makeRng(13);
  for (let round = 0; round < 60; round++) {
    for (const item of ITEMS) {
      const p = makePrompt(item.id, rng);
      assert.equal(p.check(p.solution).correct, true, `${item.id} ${JSON.stringify(p.solution)}`);
      if (p.answer.type === 'choose') {
        assert.equal(p.check((p.solution + 1) % p.answer.options.length).correct, false);
        assert.equal(new Set(p.answer.options.map((o) => o.label)).size, p.answer.options.length);
      } else {
        assert.equal(p.answer.tool, 'flight-calculator');
        // The computer, set up as the prompt shows after a miss, displays the right answer.
        const r = M.compute(p.show.fn, p.show.entries, p.show.last);
        assert.ok(r.outputs.length > 0, item.id);
        const wrong = { ...p.solution };
        for (const k of Object.keys(wrong)) if (typeof wrong[k] === 'string' && k !== 'fn') wrong[k] = String((Number(String(wrong[k]).replace(':', '.')) || 1) * 1.3 + 999);
        assert.equal(p.check(wrong).correct, false, `${item.id} ${JSON.stringify(wrong)}`);
      }
    }
  }
});

test('intro pictures; no brand names', () => {
  for (const item of ITEMS) {
    const intro = course.intro(item.id);
    assert.ok(intro.title && intro.text && intro.answer);
    assert.ok(deviceSvg(200, intro.scene.fn, intro.scene.entries, intro.scene.last).startsWith('<svg'));
  }
  const all = JSON.stringify(ITEMS) + JSON.stringify(course.sources) + course.summary + course.title;
  assert.ok(!/\bE-?6-?B\b|\bCX-?\d|jeppesen|sporty|\basa\b|garmin|cessna|piper/i.test(all));
});
