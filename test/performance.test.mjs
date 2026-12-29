import test from 'node:test';
import assert from 'node:assert/strict';
import course, { ITEMS, makePrompt, sceneHtml } from '../src/courses/performance/index.js';
import * as M from '../src/courses/performance/model.js';
import { COURSES } from '../src/courses/index.js';
import { makeRng } from '../src/drill.js';

test('performance course is registered and sized for the grid', () => {
  assert.ok(COURSES.includes(course));
  assert.ok(ITEMS.length >= 15 && ITEMS.length <= 40, String(ITEMS.length));
  for (const i of ITEMS) assert.ok(course.gridLabel(i).big.length <= 4, i.short);
  assert.ok(course.sources.some((s) => /8083-25C/.test(s.title) && /Chapter 11/.test(s.title)));
  assert.ok(course.sources.some((s) => /8083-28B/.test(s.title) && /Table 4-2/.test(s.title)));
  assert.ok(course.sources.some((s) => /formula/i.test(s.title) && /145,442/.test(s.title)), 'the density altitude formula cites its source');
});

test('standard atmosphere: matches the PHAK 25C Figure 11-3 table and handbook examples', () => {
  // PHAK 25C Figure 11-3: altimeter setting -> pressure altitude correction (ft)
  const fig113 = { 28.0: 1824, 28.5: 1340, 29.0: 863, 29.5: 392, 29.9: 20, 30.0: -73, 30.5: -531, 31.0: -983 };
  for (const [setting, corr] of Object.entries(fig113)) assert.ok(Math.abs(M.pressureAltitude(0, Number(setting)) - corr) <= 4, `${setting}: ${M.pressureAltitude(0, Number(setting))} vs ${corr}`);
  assert.equal(M.pressureAltitudeRule(1200, 29.72), 1400);
  assert.equal(M.pressureAltitudeRule(0, 30.12), -200);
  assert.equal(M.stdTempRule(0), 15);
  assert.equal(M.stdTempRule(4000), 7);
  assert.equal(Math.round(M.densityAltitude(4000, M.stdTemp(4000))), 4000, 'standard day: DA = PA');
  // PHAK 25C ch. 11: PA 5,000 ft, 20 °C above standard -> "above 7,000 feet"
  const da5 = M.densityAltitude(5000, M.stdTemp(5000) + 20);
  assert.ok(da5 > 7000 && da5 < 7600, String(da5));
  // AWH 28B 8.4.1.5: PA 10,000 ft at 20 °C -> about 12,700 ft (read from a chart)
  assert.ok(Math.abs(M.densityAltitude(10000, 20) - 12700) < 200, String(M.densityAltitude(10000, 20)));
  // the 120 ft/°C shortcut is the slope of the formula near sea level
  const slope = (M.densityAltitude(0, 16) - M.densityAltitude(0, 14)) / 2;
  assert.ok(slope > 110 && slope < 125, String(slope));
  // wind components and hydroplaning
  const w = M.windComponents(30, 20);
  assert.equal(Math.round(w.cross), 10); assert.equal(Math.round(w.head), 17);
  assert.equal(M.hydroplaneSpeed(36), 54);
});

test('fictional airplane: numbers grow with altitude and temperature', () => {
  for (const f of [M.takeoffRoll, M.takeoffTotal, M.landingRoll, M.landingTotal]) {
    for (const pa of M.PA_ROWS) for (let i = 1; i < M.TEMP_COLS.length; i++) assert.ok(f(pa, M.TEMP_COLS[i]) > f(pa, M.TEMP_COLS[i - 1]));
    for (const t of M.TEMP_COLS) for (let i = 1; i < M.PA_ROWS.length; i++) assert.ok(f(M.PA_ROWS[i], t) > f(M.PA_ROWS[i - 1], t));
  }
  assert.ok(M.climbRate(0, 0) > M.climbRate(8000, 40));
  assert.equal(M.windCorrected(1000, 10), 900);
  assert.equal(M.windCorrected(1000, -2), 1100);
});

test('facts in the cards (PHAK 25C chapter 11, FAA-P-8740-2)', () => {
  const by = Object.fromEntries(ITEMS.map((i) => [i.id, i]));
  assert.match(by.isa.text, /15 °C \(59 °F\).*29\.92/);
  assert.match(by['lapse-t'].text, /2 °C \(3\.5 °F\)/);
  assert.match(by['da-def'].text, /pressure altitude corrected for nonstandard temperature/);
  assert.match(by.weight.text, /5 percent more takeoff speed and at least 21 percent more takeoff distance/);
  assert.match(by.headwind.text, /10 percent of the takeoff airspeed cuts the takeoff distance about 19 percent/);
  assert.match(by.tailwind.text, /adds about 21 percent/);
  assert.match(by.hydro.text, /9 times the square root/);
  assert.match(by.xdemo.text, /0\.2 times/);
  assert.match(by.humid.text, /10 percent/);
});

test('every prompt accepts its solution, rejects a wrong answer and has distinct options', () => {
  const rng = makeRng(17);
  for (let round = 0; round < 80; round++) {
    for (const item of ITEMS) {
      const p = makePrompt(item.id, rng);
      const n = p.answer.options.length;
      assert.ok(n >= 3 && n <= 4, `${item.id}: ${n} options`);
      assert.equal(new Set(p.answer.options.map((o) => o.label)).size, n, item.id + ' distinct');
      assert.equal(p.answer.options[p.solution].label, p.text, item.id);
      assert.equal(p.check(p.solution).correct, true, item.id);
      assert.equal(p.check((p.solution + 1) % n).correct, false, item.id);
      if (item.id === 'to-roll' || item.id === 'to-total' || item.id === 'ldg') {
        const [, pa, t] = p.question.match(/altitude ([\d,]+) ft(?: \(sea level\))?, (\d+) °C/);
        const f = { 'to-roll': M.takeoffRoll, 'to-total': M.takeoffTotal, ldg: M.landingTotal }[item.id];
        assert.equal(p.text, `${f(Number(pa.replace(/[^\d]/g, '')), Number(t)).toLocaleString('en-US')} ft`);
      }
      if (item.id === 'xwind' || item.id === 'hwind') {
        const [, a, s] = p.question.match(/(\d+)° off the runway at (\d+) knots/).map(Number);
        const c = M.windComponents(a, s);
        assert.equal(p.text, `${Math.round(item.id === 'xwind' ? c.cross : c.head)} knots`);
      }
    }
  }
});

test('charts are drawn, fictional ones say so', () => {
  for (const item of ITEMS) {
    const intro = course.intro(item.id);
    assert.ok(intro.title && intro.text && intro.scene && intro.answer, item.id);
    const svg = sceneHtml(intro.scene, 200);
    assert.ok(svg.startsWith('<svg') && /role="img"/.test(svg) && !/NaN|undefined/.test(svg), item.id);
    if (['table', 'climb'].includes(intro.scene.d)) assert.match(svg, /FICTIONAL AIRPLANE · NOT FOR FLIGHT PLANNING/);
    if (['da', 'wind'].includes(intro.scene.d)) assert.match(svg, /NOT FOR FLIGHT PLANNING/);
  }
  const all = JSON.stringify(ITEMS) + JSON.stringify(course.sources);
  assert.ok(!/cessna|piper|beech|cirrus|diamond|skyhawk|cherokee|182|172/i.test(all), 'no brand or model names');
});

test('runway pictures: the 3D trainer rolls on the runway line, nose toward the takeoff arrow, pitched with the slope', async () => {
  const { runwayLayers, runwayPlane } = await import('../src/courses/performance/draw.js');
  const { projectPoint } = await import('../src/lib/plane3d.js');
  for (const kind of ['up', 'down', 'grass']) {
    const L = runwayLayers(kind, 322), [x, y, w, h] = L.planes[0].rect, spec = L.planes[0].spec;
    assert.equal(spec.view, 'left'); assert.equal(spec.attitude.yaw, 180); assert.ok(spec.transparent);
    const main = projectPoint(spec, w, h, [0, 0.08, -0.74]), nose = projectPoint(spec, w, h, [0, 0.08, -3.28]);
    assert.ok(nose.x > main.x, `${kind}: nose to the right, toward the takeoff arrow`);
    const slope = (nose.y - main.y) / (nose.x - main.x), want = { up: -22 / 220, down: 22 / 220, grass: 0 }[kind];
    assert.ok(Math.abs(slope - want) < 0.02, `${kind}: wheels follow the runway (${slope.toFixed(3)} vs ${want})`);
    const u = 322 / 240, lineY = (120 - ({ up: -22, down: 22, grass: 0 }[kind]) / 2 + ((x + main.x) / u - 10) / 220 * ({ up: -22, down: 22, grass: 0 }[kind])) * (L.height / 170);
    assert.ok(Math.abs(y + main.y - (lineY - 3.5 * L.height / 170)) < 2, `${kind}: main wheels on the runway`);
    assert.ok(!/airplane is|this trainer has/i.test(L.label));
    assert.deepEqual(runwayPlane(kind).pose, { rpm: 2400 });
  }
});
