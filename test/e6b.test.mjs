import test from 'node:test';
import assert from 'node:assert/strict';
import course, { ITEMS, makePrompt, windProblem, sceneHtml } from '../src/courses/e6b/index.js';
import * as M from '../src/tools/flight-computer/math.js';
import { COURSES } from '../src/courses/index.js';
import { TOOLS } from '../src/tools/index.js';
import { makeRng } from '../src/drill.js';

test('e6b course and flight-computer tool are registered', () => {
  assert.ok(COURSES.includes(course));
  assert.ok(TOOLS['flight-computer']);
  assert.ok(ITEMS.length >= 12 && ITEMS.length <= 40);
  for (const i of ITEMS) assert.ok(course.gridLabel(i).big.length <= 4, i.short);
  assert.ok(course.sources.some((s) => /25C/.test(s.title) && /Chapter 16/.test(s.title)));
});

test('wind triangle: the FAA-H-8083-25C chapter 16 example (TC 090, TAS 120, wind 045 at 40 -> 14 left, TH 076, GS 88)', () => {
  const t = M.windTriangle({ tc: 90, tas: 120, wd: 45, ws: 40 });
  assert.equal(Math.round(t.wca), -14);
  assert.equal(Math.round(t.th), 76);
  assert.equal(Math.round(t.gs), 88);
});

test('wind triangle agrees with adding the vectors, for 2,000 random problems', () => {
  const rng = makeRng(5);
  for (let i = 0; i < 2000; i++) {
    const tc = rng() * 360, tas = 60 + rng() * 140, wd = rng() * 360, ws = rng() * 0.45 * tas;
    const t = M.windTriangle({ tc, tas, wd, ws });
    const g = M.groundTrack({ th: t.th, tas, wd, ws });
    assert.ok(M.angleError(g.track, tc) < 1e-6, `track ${g.track} vs ${tc}`);
    assert.ok(Math.abs(g.gs - t.gs) < 1e-6);
    // Wind from the right (0-180 degrees clockwise of the course) means correct right.
    const rel = M.wrap360(wd - tc);
    if (ws > 0.5 && rel > 2 && rel < 178) assert.ok(t.wca > 0);
    if (ws > 0.5 && rel > 182 && rel < 358) assert.ok(t.wca < 0);
  }
  assert.equal(M.windTriangle({ tc: 0, tas: 50, wd: 90, ws: 60 }), null, 'too much wind');
  // Straight headwind and tailwind.
  assert.deepEqual(Object.values(M.windTriangle({ tc: 180, tas: 100, wd: 180, ws: 20 })).map((v) => Math.round(v) + 0), [0, 180, 80]);
  assert.deepEqual(Object.values(M.windTriangle({ tc: 180, tas: 100, wd: 0, ws: 20 })).map((v) => Math.round(v) + 0), [0, 180, 120]);
});

// Work the wind side the way the learner does, step by step, using only the
// tool's geometry, and compare with the computed triangle.
function workWindSide({ tc, tas, wd, ws }) {
  let st = { az: 0, slide: 100, dot: null };
  st = { ...st, az: wd }; // 1: wind direction under the TRUE INDEX
  st = { ...st, dot: { angle: st.az, h: ws } }; // 2: dot straight up by the wind speed
  st = { ...st, az: tc }; // 3: true course under the TRUE INDEX
  // 4: slide until the dot is on the TAS arc (bisection on the slide).
  let lo = 0, hi = 400;
  for (let i = 0; i < 80; i++) { const mid = (lo + hi) / 2; if (M.windSideReadout({ ...st, slide: mid }).dotSpeed < tas) lo = mid; else hi = mid; }
  st = { ...st, slide: (lo + hi) / 2 };
  const r = M.windSideReadout(st); // 5: read
  return { gs: r.grommet, wca: r.dotAngle, th: M.wrap360(tc + r.dotAngle) };
}

test('the wind side, worked step by step, gives the computed wind triangle', () => {
  const rng = makeRng(77);
  for (let i = 0; i < 1000; i++) {
    const p = { tc: Math.round(rng() * 359), tas: 70 + Math.round(rng() * 120), wd: Math.round(rng() * 359), ws: Math.round(rng() * 35) };
    const t = M.windTriangle(p), w = workWindSide(p);
    assert.ok(Math.abs(w.gs - t.gs) < 1e-6, JSON.stringify({ p, t, w }));
    assert.ok(Math.abs(w.wca - t.wca) < 1e-6);
    assert.ok(M.angleError(w.th, t.th) < 1e-6);
    // The finished setting the course shows after a miss reads the same.
    const s = M.solvedWindSide(p), r = M.windSideReadout(s);
    assert.ok(Math.abs(r.dotSpeed - p.tas) < 1e-6 && Math.abs(r.dotAngle - t.wca) < 1e-6 && Math.abs(r.grommet - t.gs) < 1e-6);
  }
  // The PHAK example on the wind side.
  const w = workWindSide({ tc: 90, tas: 120, wd: 45, ws: 40 });
  assert.equal(Math.round(w.gs), 88); assert.equal(Math.round(w.th), 76);
});

test('calculator side: the speed index turns minutes into distance (and fuel)', () => {
  // FAA-H-8083-25C ch. 16 examples: 210 NM at 140 kt = 1:30; 120 kt for 1:45 = 210 NM; 270 NM in 3 h = 90 kt; 8 gph for 2.5 h = 20 gal.
  assert.ok(M.pctError(M.placeDecimal(M.outerOver(M.rotFor(140), 90), 210), 210) < 0.01);
  assert.ok(M.pctError(M.placeDecimal(M.outerOver(M.rotFor(120), 105), 210), 210) < 0.01);
  assert.ok(M.pctError(M.placeDecimal(M.outerOver(M.rotFor(270, 180), 60), 90), 90) < 0.01);
  assert.ok(M.pctError(M.placeDecimal(M.outerOver(M.rotFor(80), 150), 20), 20) < 0.01);
  const rng = makeRng(3);
  for (let i = 0; i < 500; i++) {
    const s = 50 + rng() * 200, t = 5 + rng() * 300;
    const want = (s * t) / 60;
    assert.ok(M.pctError(M.placeDecimal(M.outerOver(M.rotFor(s), t), want), want) < 1e-6);
  }
  assert.equal(Math.round(M.scaleAngle(10)), 0);
  assert.equal(Math.round(M.scaleAngle(100)), 0);
  assert.ok(Math.abs(M.scaleAngle(20) - 108.37) < 0.01);
});

test('typed numbers are read leniently', () => {
  assert.equal(M.parseNumber('1:15', { clock: true }), 75);
  assert.equal(M.parseNumber('75'), 75);
  assert.equal(M.parseNumber('4,500'), 4500);
  assert.equal(M.parseNumber('12.5 gal'), 12.5);
  assert.equal(M.parseNumber('88kt'), 88);
  assert.equal(M.parseNumber('R7', { side: true }), 7);
  assert.equal(M.parseNumber('l 14', { side: true }), -14);
  assert.equal(M.parseNumber('-14', { side: true }), -14);
  assert.ok(Number.isNaN(M.parseNumber('abc')));
  assert.ok(Number.isNaN(M.parseNumber('')));
});

test('every prompt accepts its solution and rejects a wrong answer', () => {
  const rng = makeRng(11);
  for (let round = 0; round < 60; round++) {
    for (const item of ITEMS) {
      const p = makePrompt(item.id, rng);
      assert.equal(p.check(p.solution).correct, true, `${item.id} ${JSON.stringify(p.solution)} ${p.question}`);
      if (p.answer.type === 'choose') {
        const n = p.answer.options.length;
        assert.equal(new Set(p.answer.options.map((o) => o.label)).size, n, item.id);
        assert.equal(p.check((p.solution + 1) % n).correct, false, item.id);
      } else {
        assert.equal(p.answer.tool, 'flight-computer');
        const wrong = { ...p.solution };
        for (const k of Object.keys(wrong)) {
          if (typeof wrong[k] === 'string') wrong[k] = /^[LR]/.test(wrong[k]) ? (wrong[k][0] === 'L' ? 'R' : 'L') + wrong[k].slice(1) : String(Number(wrong[k]) * 1.25 + 7);
        }
        if (item.id === 'c-index') wrong.rot = M.wrap360(wrong.rot + 20);
        if (item.id === 'w-set' || item.id === 'w-course') wrong.az = M.wrap360(wrong.az + 15);
        if (item.id === 'w-dot') wrong.dot = { ...wrong.dot, h: wrong.dot.h + 5 };
        if (item.id === 'w-slide') wrong.slide += 10;
        assert.equal(p.check(wrong).correct, false, `${item.id} wrong ${JSON.stringify(wrong)}`);
        assert.ok(p.show, item.id + ' shows the right setting after a miss');
      }
    }
  }
});

test('generated wind problems are in sensible ranges and solved right', () => {
  const rng = makeRng(19);
  for (let i = 0; i < 300; i++) {
    const p = windProblem(rng);
    assert.ok(p.tc >= 5 && p.tc <= 360 && p.tas >= 90 && p.tas <= 160 && p.ws >= 8 && p.ws <= 30 && p.wd >= 1 && p.wd <= 360, JSON.stringify(p));
    assert.ok(Math.abs(p.wca) >= 2 && Math.abs(p.wca) < 25);
    const g = M.groundTrack({ th: p.th, tas: p.tas, wd: p.wd, ws: p.ws });
    assert.ok(M.angleError(g.track, p.tc) < 1e-6 && Math.abs(g.gs - p.gs) < 1e-6);
  }
});

test('intro cards with pictures; no brand names in public text', () => {
  for (const item of ITEMS) {
    const intro = course.intro(item.id);
    assert.ok(intro.title && intro.text && intro.scene && intro.answer, item.id);
    assert.ok(sceneHtml(intro.scene, 200).startsWith('<svg'), item.id);
  }
  const all = JSON.stringify(ITEMS) + JSON.stringify(course.sources) + course.summary + course.title + course.keysLine;
  assert.ok(!/\bE-?6-?B\b|jeppesen|asa\b|sporty|cessna|piper|garmin/i.test(all), 'no brand or model names');
});
