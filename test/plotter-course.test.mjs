import test from 'node:test';
import assert from 'node:assert/strict';
import { AIRPORTS, ROUTE_AIRPORTS, chartSvg, project, unproject, WIDTH, HEIGHT, MERIDIANS, PARALLELS, CHART } from '../src/tools/plotter/chart.js';
import { plotterSvg, PLOTTER } from '../src/tools/plotter/plotter.js';
import {
  allRoutes, nextQuestion, gradeAnswer, rng, lessons, SYMBOLS, drillStart, drillNext, drillGrade, drillChoices,
  holeOnMeridian, holeOnParallel, zeroOn, routeInfo
} from '../src/tools/plotter/course.js';
import { edgeAlignment, meridianReadings, scaleReading, lineAngleDiff, angleDiff } from '../src/tools/plotter/geometry.js';

test('chart: sectional scale, grid every 30 minutes, required features', () => {
  // One minute of latitude = 1 NM = 3.704 mm at 1:500,000.
  assert.ok(Math.abs(project(38.5, -101).y - project(38.5 + 1 / 60, -101).y - 3.704) < 1e-9);
  assert.ok(Math.abs(HEIGHT - 60 * 3.704) < 1e-9);
  assert.equal(MERIDIANS.length, 3); assert.equal(PARALLELS.length, 1);
  const p = unproject(project(38.3, -100.7));
  assert.ok(Math.abs(p.lat - 38.3) < 1e-9 && Math.abs(p.lon + 100.7) < 1e-9);
  const svg = chartSvg();
  for (const s of ['NOT FOR NAVIGATION', 'class="vor"', 'class="isogonic"', 'class="obstruction"', 'airspace-C', 'airspace-D', 'airspace-E', 'Wren River', 'fictional']) {
    assert.ok(svg.includes(s), 'chart has ' + s);
  }
  for (const a of AIRPORTS) assert.ok(a.x > 5 && a.x < WIDTH - 5 && a.y > 5 && a.y < HEIGHT - 5, a.id + ' on the chart');
  assert.equal(CHART.variation.dir, 'W');
});

test('plotter markup has all four scales, both protractor scales and the hole', () => {
  const s = plotterSvg();
  for (const id of ['sectional-nm', 'sectional-sm', 'wac-nm', 'wac-sm']) assert.ok(s.includes(`data-scale="${id}"`), id);
  assert.ok(s.includes('class="outer-num"') && s.includes('class="inner-num"') && s.includes('class="pnum"'));
  assert.ok(s.includes('plotter-hole') && s.includes('data-handle="left"'));
  // The sectional NM scale reaches 60 NM so every test route fits.
  assert.ok(s.includes('>60<'));
  assert.equal(PLOTTER.zeroX, -120);
});

test('every test route fits the plotter and has a readable placement', () => {
  const routes = allRoutes();
  assert.ok(routes.length >= 30);
  for (const r of routes) {
    assert.ok(r.nm >= 8 && r.nm <= 60);
    const m = r.ideal.measure;
    assert.ok(edgeAlignment(m, r.A, r.B).aligned, r.from + r.to + ' measure pose aligned');
    assert.ok(Math.abs(scaleReading(m, r.B, 'sectional-nm', PLOTTER.zeroX) - r.nm) < 1e-6);
    const p = r.ideal.protractor;
    assert.ok(edgeAlignment(p, r.A, r.B, 0.01, 0.01).aligned);
    if (r.nearNS) assert.ok(holeOnParallel(p, 0.01)); else assert.ok(holeOnMeridian(p, 0.01));
    const rd = meridianReadings(p);
    assert.ok(angleDiff(rd.outer, r.tc) < 1e-6 || angleDiff(rd.inner, r.tc) < 1e-6);
  }
  assert.ok(routes.some((r) => r.nearNS) && routes.some((r) => r.tc < 180 && !r.nearNS) && routes.some((r) => r.tc > 180 && !r.nearNS));
  assert.ok(ROUTE_AIRPORTS.every((id) => AIRPORTS.some((a) => a.id === id)));
});

test('questions mix east, west and north-south and never repeat the last route', () => {
  const rand = rng(7);
  const hist = [];
  for (let i = 0; i < 12; i++) {
    const q = nextQuestion(rand, hist);
    const last = hist[hist.length - 1];
    if (last) assert.ok(!(q.from === last.from && q.to === last.to));
    if (i % 4 === 3) assert.ok(q.nearNS);
    assert.equal(q.askMagnetic, i % 3 === 2);
    hist.push(q);
  }
});

test('grading: right answers, reciprocal message, wrong-scale messages, west variation sign', () => {
  const q = { ...routeInfo('MLB', 'PHR'), askMagnetic: true };
  const tc = Math.round(q.tc), nm = Math.round(q.nm), mc = Math.round(q.mc);
  assert.equal(gradeAnswer(q, { course: tc, distance: nm, magnetic: mc }).ok, true);
  const rec = gradeAnswer(q, { course: (tc + 180) % 360, distance: nm, magnetic: mc });
  assert.equal(rec.ok, false); assert.equal(rec.course.result, 'reciprocal');
  assert.match(rec.messages[0], /You read \d{3}°, the answer is \d{3}°: you used the wrong number/);
  const sm = gradeAnswer(q, { course: tc, distance: Math.round(q.nm * 1.15078), magnetic: mc });
  assert.equal(sm.distance.result, 'statute'); assert.match(sm.messages.join(' '), /statute/);
  const wac = gradeAnswer(q, { course: tc, distance: Math.round(q.nm * 2), magnetic: mc });
  assert.equal(wac.distance.result, 'wac');
  const east = gradeAnswer(q, { course: tc, distance: nm, magnetic: tc - 6 });
  assert.equal(east.ok, false); assert.match(east.messages.join(' '), /west variation is ADDED/);
  // Magnetic from a reciprocal true course: the variation step itself was right.
  const chain = gradeAnswer(q, { course: (tc + 180) % 360, distance: nm, magnetic: (tc + 180 + 6) % 360 });
  assert.equal(chain.magnetic.result, 'ok-from-typed');
});

test('lessons teach every step before the test, and their checks match their demos', () => {
  const L = lessons();
  const ids = L.map((l) => l.id);
  for (const id of ['edge', 'meridian', 'read', 'parallel', 'distance', 'magnetic']) assert.ok(ids.includes(id), id);
  for (const l of L) {
    assert.equal(l.steps[0].kind, 'card', l.id + ' starts with a teaching card');
    for (const st of l.steps) {
      if (st.kind === 'place') {
        assert.ok(st.show, l.id + ' place step can show the answer');
        assert.equal(st.check(st.show), true, l.id + ' shown placement passes its own check');
        assert.equal(st.check(st.pose), false, l.id + ' start pose does not pass already');
      }
      if (st.kind === 'choose') assert.ok(st.answer >= 0 && st.answer < st.choices.length);
    }
  }
  // Reading lesson: eastbound picks the outer number, westbound the inner.
  const read = L.find((l) => l.id === 'read');
  assert.equal(read.steps[1].answer, 0);
  assert.equal(read.steps[2].answer, 1);
});

test('symbol drill: intro before test, choices from the same group, streaks', () => {
  const rand = rng(3);
  let s = drillStart();
  const seenIntro = new Set();
  for (let i = 0; i < 40; i++) {
    const n = drillNext(s, rand);
    s = n.state;
    if (n.intro) seenIntro.add(n.item.id);
    else {
      assert.ok(seenIntro.has(n.item.id), 'tested only after its intro: ' + n.item.id);
      const ch = drillChoices(n.item, rand, SYMBOLS, s.unlocked);
      assert.equal(ch.choices.length, 4);
      assert.equal(ch.choices[ch.answer].id, n.item.id);
      assert.equal(new Set(ch.choices.map((c) => c.id)).size, 4);
      s = drillGrade(s, n.item.id, true);
    }
  }
  assert.ok(s.unlocked > 3);
  assert.equal(drillGrade(drillGrade(drillStart(), 'vor', true), 'vor', false).streak.vor, 0);
  assert.ok(SYMBOLS.length >= 18);
});

test('zero-on and line helpers', () => {
  const r = routeInfo('CGP', 'PHR');
  assert.equal(zeroOn(r.ideal.measure, r.A), true);
  assert.equal(zeroOn(r.ideal.protractor, r.A), false);
  assert.ok(lineAngleDiff(0, 180) === 0);
});
