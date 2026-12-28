import test from 'node:test';
import assert from 'node:assert/strict';
import course, { ITEMS, makePrompt } from '../src/courses/vor/index.js';
import vorTool, { reading, radialFromCentered, turnToward, degreesForDots, bearingFrom } from '../src/tools/vor/index.js';
import { mapSvg } from '../src/courses/vor/map.js';
import { COURSES } from '../src/courses/index.js';
import { TOOLS } from '../src/tools/index.js';
import { makeRng } from '../src/drill.js';

test('vor course and tool are registered', () => {
  assert.ok(COURSES.includes(course));
  assert.equal(TOOLS.vor, vorTool);
  assert.equal(typeof vorTool.mount, 'function');
  assert.equal(typeof vorTool.pure.reading, 'function');
});

test('needle and flag: south of the station with OBS 360 is TO and centered', () => {
  const r = reading(360, 180);
  assert.equal(r.toFrom, 'TO'); assert.equal(r.needle, 0);
  assert.equal(reading(360, 0).toFrom, 'FROM');
  // East of the inbound course (radial 170) flying north: the course is to the left.
  assert.ok(reading(0, 170).needle < 0);
  // West of it (radial 190): to the right.
  assert.ok(reading(0, 190).needle > 0);
  // Outbound on 360 FROM, slightly west (radial 355): the course line is to the right.
  assert.ok(reading(0, 355).needle > 0);
  // Full scale at 10 degrees.
  assert.equal(reading(0, 160).needle, -1);
  assert.equal(degreesForDots(2), 4);
  assert.equal(turnToward(0.4), 'right'); assert.equal(turnToward(-0.4), 'left');
  assert.equal(radialFromCentered(120, 'FROM'), 120);
  assert.equal(radialFromCentered(300, 'TO'), 120);
  assert.equal(bearingFrom(0, 0, 10, 0), 90);
});

test('every prompt accepts its solution and rejects a wrong answer', () => {
  const rng = makeRng(31);
  for (let round = 0; round < 60; round++) {
    for (const item of ITEMS) {
      const p = makePrompt(item.id, rng);
      assert.equal(p.check(p.solution).correct, true, item.id);
      if (p.answer.type === 'choose') {
        assert.ok(p.answer.options.length >= 2 && p.answer.options.length <= 4);
        assert.equal(new Set(p.answer.options.map((o) => o.label)).size, p.answer.options.length, item.id + ' distinct options');
        assert.equal(p.check((p.solution + 1) % p.answer.options.length).correct, false, item.id);
      } else {
        assert.equal(p.answer.tool, 'vor');
        assert.equal(p.check((p.solution + 180) % 360).correct, false, 'centered with FROM is not the course to the station');
        assert.equal(p.check((p.solution + 5) % 360).correct, false, '5 degrees off is too far');
        assert.equal(p.check((p.solution + 2) % 360).correct, true, 'within 2 degrees counts');
      }
    }
  }
});

test('facts in the prompts match the needle math', () => {
  const rng = makeRng(2);
  for (let i = 0; i < 50; i++) {
    const t = makePrompt('turn', rng);
    const g = t.scene.gauge;
    const n = reading(g.course, g.radial).needle;
    assert.equal(t.text, n > 0 ? 'Turn right' : 'Turn left');
    const m = makePrompt('match-map', rng);
    const want = reading(m.scene.gauge.course, m.scene.gauge.radial);
    const matches = m.answer.options.filter((o) => { const r = reading(m.scene.gauge.course, o.scene.map.radial); return r.toFrom === want.toFrom && Math.sign(r.needle) === Math.sign(want.needle); });
    assert.equal(matches.length, 1, 'exactly one map matches the gauge');
    assert.equal(m.answer.options.indexOf(matches[0]), m.solution);
    const f = makePrompt('tofrom', rng);
    assert.equal(f.text, reading(Number(f.question.match(/set to (\d{3})/)[1]), f.scene.map.radial).toFrom);
  }
});

test('intro examples are consistent with the gauge', () => {
  for (const item of ITEMS) {
    const intro = course.intro(item.id);
    assert.ok(intro.title && intro.text && intro.scene && intro.answer, item.id);
  }
  const turn = course.intro('turn').scene.gauge;
  assert.ok(reading(turn.course, turn.radial).needle > 0, 'turn intro shows the needle right');
  const mm = course.intro('match-map').scene.gauge;
  const r = reading(mm.course, mm.radial);
  assert.equal(r.toFrom, 'TO'); assert.ok(r.needle > 0);
  const d = course.intro('dots').scene.gauge;
  assert.equal(Math.abs(reading(d.course, d.radial).degrees), 4);
  assert.match(mapSvg({ radial: 90 }), /090 radial/);
});
