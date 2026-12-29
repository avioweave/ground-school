import test from 'node:test';
import assert from 'node:assert/strict';
import course, { ITEMS, MISS, makePrompt, LB_PER_GAL, moment, loaded, cgShift, limitsVerdict, PLANE } from '../src/courses/weight/index.js';
import { sceneHtml } from '../src/courses/weight/draw.js';
import { COURSES } from '../src/courses/index.js';
import { makeRng } from '../src/drill.js';

const num = (s) => parseFloat(String(s).replace(/,/g, '').replace('−', '-'));

test('weight course is registered and sized for the grid', () => {
  assert.ok(COURSES.includes(course));
  assert.ok(ITEMS.length >= 15 && ITEMS.length <= 40, String(ITEMS.length));
  for (const i of ITEMS) assert.ok(course.gridLabel(i).big.length <= 4, i.short);
  assert.ok(course.sources.some((s) => /25C/.test(s.title) && /Chapter 10/.test(s.title)));
  assert.ok(course.sources.some((s) => /8083-1B/.test(s.title)));
});

test('facts: standard weights and the PHAK worked examples', () => {
  assert.deepEqual(LB_PER_GAL, { avgas: 6, jet: 6.8, oil: 7.5, water: 8.35 });
  assert.equal(moment(50, 100), 5000); // PHAK figure 10-3
  // PHAK figure 10-5: 3,320 lb, 281,430 in-lb, CG 84.8
  const t = loaded([{ weight: 2100, arm: 78.3 }, { weight: 340, arm: 85 }, { weight: 350, arm: 121 }, { weight: 450, arm: 75 }, { weight: 80, arm: 150 }]);
  assert.equal(t.weight, 3320);
  assert.equal(Math.round(t.moment), 281430);
  assert.equal(Math.round(t.cg * 10) / 10, 84.8);
  // PHAK weight shift: 100 lb moved 120 in, 8,000 lb airplane = 1.5 in
  assert.equal(cgShift(100, 120, 8000), 1.5);
  assert.equal(limitsVerdict({ weight: 2401, cg: 40 }), 'over');
  assert.equal(limitsVerdict({ weight: 2300, cg: 64.1 }), 'aft');
  assert.equal(limitsVerdict({ weight: 2300, cg: 55.9 }), 'fwd');
  assert.equal(limitsVerdict({ weight: 2400, cg: 64 }), 'within');
  const by = Object.fromEntries(ITEMS.map((i) => [i.id, i]));
  assert.match(by.arm.text, /plus \(\+\) aft.*minus \(−\) forward/);
  assert.match(by.useful.text, /maximum weight minus the basic empty weight/);
  assert.match(by.bew.text, /unusable fuel and full engine oil/);
  assert.match(by.standard.text, /gasoline 6 lb.*jet fuel 6\.8.*oil 7\.5.*water 8\.35/);
  assert.match(by.aft.text, /less stable/);
  assert.match(by.fwd.text, /nose heavy/);
});

test('every prompt accepts its solution, rejects a wrong answer, and its numbers are right', () => {
  const rng = makeRng(77);
  const verdicts = new Set();
  for (let round = 0; round < 80; round++) {
    for (const item of ITEMS) {
      const p = makePrompt(item.id, rng);
      assert.equal(p.answer.type, 'choose');
      const n = p.answer.options.length;
      assert.ok(n >= 2 && n <= 4, item.id);
      assert.equal(new Set(p.answer.options.map((o) => o.label)).size, n, item.id + ' distinct');
      assert.equal(p.answer.options[p.solution].label, p.text);
      assert.equal(p.check(p.solution).correct, true, item.id);
      assert.equal(p.check((p.solution + 1) % n).correct, false, item.id);
      assert.ok(p.check((p.solution + 1) % n).detail.length <= 120, item.id + ' short miss line');
      if (p.scene) assert.ok(sceneHtml(p.scene, 200).startsWith('<svg'), item.id);
      const q = p.question;
      if (item.id === 'fuelcalc') {
        const g = q.match(/How much do (\d+) gallons/);
        if (g) assert.equal(num(p.text), Number(g[1]) * 6);
        const lb = q.match(/carry ([\d,]+) lb/);
        if (lb) assert.equal(num(p.text), num(lb[1]) / 6);
      }
      if (item.id === 'momentcalc') {
        const [, w, a] = q.match(/of (\d+) lb .*arm (\d+) in/);
        assert.equal(num(p.text), Number(w) * Number(a));
      }
      if (item.id === 'cgcalc') {
        const rows = p.scene.rows.filter((r) => !r.total);
        const t = loaded(rows);
        assert.equal(num(p.text), Math.round(t.cg * 10) / 10);
        const tot = p.scene.rows.find((r) => r.total);
        assert.equal(tot.weight, t.weight);
        assert.equal(tot.moment, t.moment);
      }
      if (item.id === 'limits') {
        const w = p.scene.rows[0].weight, cg = p.scene.rows[2].arm;
        const v = limitsVerdict({ weight: w, cg: p.scene.rows[1].moment / w });
        verdicts.add(v);
        assert.match(p.text, { within: /Within/, over: /maximum weight/, aft: /aft limit/, fwd: /forward limit/ }[v]);
        assert.ok(Math.abs(cg - p.scene.rows[1].moment / w) < 0.06);
      }
      if (item.id === 'usefulcalc') {
        const [, u, ppl, bags] = q.match(/Useful load ([\d,]+) lb\. People ([\d,]+) lb, baggage ([\d,]+) lb/);
        const left = num(u) - num(ppl) - num(bags);
        assert.equal(num(u), PLANE.maxWeight - PLANE.emptyWeight);
        assert.equal(num(p.text), /gallons/.test(q) ? left / 6 : left);
        assert.equal(left % 6, 0);
      }
      if (item.id === 'shift') {
        const [, total, w, from, to] = q.match(/weighs ([\d,]+) lb\. You move (\d+) lb from station (\d+) to station (\d+)/).map((x, i) => (i ? num(x) : x));
        const d = Math.round(cgShift(w, Math.abs(to - from), total) * 10) / 10;
        assert.equal(num(p.text), d);
        assert.match(p.text, to > from ? /aft$/ : /forward$/);
      }
    }
  }
  assert.ok(verdicts.has('within') && verdicts.has('over') && verdicts.has('aft'), [...verdicts].join());
});

test('intro cards with live drawings; short miss lines; no brand names', () => {
  for (const item of ITEMS) {
    const intro = course.intro(item.id);
    assert.ok(intro.title && intro.text && intro.scene && intro.answer, item.id);
    const svg = sceneHtml(intro.scene, 200);
    assert.ok(svg.startsWith('<svg') && /role="img"/.test(svg), item.id);
    assert.ok(MISS[item.id] && MISS[item.id].length <= 120, item.id);
  }
  // The worked table in the CG intro adds up.
  const t = course.intro('cgcalc').scene.rows;
  const body = t.filter((r) => !r.total);
  assert.deepEqual(body.map((r) => r.moment), body.map((r) => r.weight * r.arm));
  assert.equal(t.at(-1).weight, body.reduce((a, r) => a + r.weight, 0));
  assert.equal(t.at(-1).moment, body.reduce((a, r) => a + r.moment, 0));
  const all = JSON.stringify(ITEMS) + course.summary + JSON.stringify(course.sources);
  assert.ok(!/cessna|piper|beech|cirrus|diamond|mooney|skyhawk|cherokee/i.test(all));
  assert.match(course.summary, /fictional/);
  assert.match(course.summary, /example numbers for this trainer, not real figures/);
});

test('example arms sit at the 3D trainer\'s real seats, bench and wing (inches aft of the datum, 10 in ahead of the firewall)', async () => {
  const { registerHooks } = await import('node:module');
  const THREE_URL = new URL('../vendor/three/three.module.min.js', import.meta.url).href;
  registerHooks({ resolve: (spec, ctx, next) => (spec === 'three' ? { url: THREE_URL, shortCircuit: true } : next(spec, ctx)) });
  const { SEATS, mac, Z_WB } = await import('../vendor/avioweave-hangar/src/models/spindle/shape.js');
  const { DATUM_Z } = await import('../src/courses/weight/draw.js');
  const arm = (z) => (z - DATUM_Z) / 0.0254;
  const near = (a, b, tol, what) => assert.ok(Math.abs(a - b) <= tol, `${what}: ${a} vs ${b.toFixed(1)}`);
  near(arm(Z_WB), 10, 0.01, 'the datum is 10 in ahead of the firewall');
  near(PLANE.stations.front, arm(SEATS.pilot.at[2]), 1.5, 'front seats');
  near(PLANE.stations.rear, arm(SEATS.rearLeft.at[2]), 1.5, 'rear bench');
  const m = mac(), le = arm(m.le), te = arm(m.le + m.len);
  assert.ok(PLANE.stations.fuel > le + 5 && PLANE.stations.fuel < te - 5, `fuel inside the wing chord (${le.toFixed(1)}..${te.toFixed(1)})`);
  assert.ok(PLANE.cgFwd > le && PLANE.cgAft < te, 'CG range under the wing');
  assert.ok(PLANE.stations.baggage > arm(SEATS.rearLeft.at[2]) + 10 && PLANE.stations.baggage < arm(1.15), 'baggage behind the bench, ahead of the cabin\'s back wall');
  assert.ok(PLANE.cgFwd < PLANE.stations.front && PLANE.cgAft > PLANE.stations.fuel, 'CG range around the wing');
  const svg = sceneHtml({ view: 'profile', items: [{ arm: 66, label: 'front seats' }], cg: 60, cgTo: 62, range: [56, 64] }, 322);
  assert.match(svg, /Example arms for this trainer, not real figures/);
});
