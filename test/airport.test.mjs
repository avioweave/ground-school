import test from 'node:test';
import assert from 'node:assert/strict';
import course, { ITEMS, RECOG, makePrompt, runwayNumber, oppositeEnd, readRunway, sceneSvg } from '../src/courses/airport/index.js';
import { BEACON_SEQ } from '../src/courses/airport/draw.js';
import { COURSES } from '../src/courses/index.js';
import { makeRng } from '../src/drill.js';

test('airport course is registered and sized for the mastery grid', () => {
  assert.ok(COURSES.includes(course));
  assert.ok(ITEMS.length >= 20 && ITEMS.length <= 40, String(ITEMS.length));
  assert.ok(course.sources.some((s) => /Aeronautical Information Manual/.test(s.title)));
  assert.ok(course.sources.some((s) => /8083-25B/.test(s.title) && /25C/.test(s.title)));
});

test('runway numbers: magnetic heading / 10, rounded; 36 not 0; ends differ by 18', () => {
  assert.equal(runwayNumber(274), 27);
  assert.equal(runwayNumber(87), 9);
  assert.equal(runwayNumber(4), 36);
  assert.equal(runwayNumber(356), 36);
  assert.equal(runwayNumber(184), 18);
  assert.equal(runwayNumber(12), 1);
  assert.equal(oppositeEnd(9), 27);
  assert.equal(oppositeEnd(27), 9);
  assert.equal(oppositeEnd(18), 36);
  assert.equal(oppositeEnd(36), 18);
  assert.equal(oppositeEnd(4), 22);
  assert.equal(readRunway('09'), 9);
  assert.equal(readRunway('rwy 27L'), 27);
  assert.ok(Number.isNaN(readRunway('')));
});

test('every prompt accepts its solution and rejects a wrong answer; values stay in range', () => {
  const rng = makeRng(17);
  for (let round = 0; round < 40; round++) {
    for (const item of ITEMS) {
      const p = makePrompt(item.id, rng);
      assert.equal(p.check(p.solution).correct, true, `${item.id} accepts its solution`);
      if (p.answer.type === 'choose') {
        assert.ok(p.answer.options.length >= 2 && p.answer.options.length <= 4);
        assert.equal(new Set(p.answer.options.map((o) => o.label + JSON.stringify(o.scene || ''))).size, p.answer.options.length, `${item.id} options are distinct`);
        assert.equal(p.check((p.solution + 1) % p.answer.options.length).correct, false);
      } else {
        const n = Number(p.solution);
        assert.ok(n >= 1 && n <= 36, `runway ${n} in 1-36`);
        assert.equal(p.check(String(oppositeEnd(n))).correct, false);
        assert.equal(p.check('0').correct, false);
      }
    }
  }
});

test('facts: glide path lights, beacon colors, light colors', () => {
  const rng = makeRng(3);
  for (let i = 0; i < 30; i++) {
    const v = makePrompt('vasi', rng);
    const scene = v.scene.vasi;
    assert.equal(v.text, { high: 'Too high', on: 'On the glide path', low: 'Too low' }[scene]);
    const p = makePrompt('papi', rng);
    if (p.scene.papi === 2) assert.equal(p.text, 'On the glide path');
    if (p.scene.papi > 2) assert.match(p.text, /above/);
    if (p.scene.papi < 2) assert.match(p.text, /below/);
  }
  const b = makePrompt('beacon', rng);
  for (const o of b.answer.options) assert.doesNotMatch(o.label, /white|green|yellow/i, 'beacon options must not give the colors away');
  assert.deepEqual(BEACON_SEQ.civil.slice(0, 2), ['white', 'green']);
  assert.deepEqual(BEACON_SEQ.water.slice(0, 2), ['white', 'yellow']);
  assert.ok(BEACON_SEQ.heliport.includes('yellow') && BEACON_SEQ.heliport.includes('green'));
  assert.equal(BEACON_SEQ.military.filter((c) => c === 'white').length, 4);
  const color = (id) => RECOG.find((r) => r.id === id).color;
  assert.equal(color('lt-taxi-edge'), 'Blue');
  assert.equal(color('lt-taxi-center'), 'Green');
  assert.equal(color('lt-rwy-edge'), 'White');
  // VASI picture: red over white when on the glide path.
  assert.match(sceneSvg({ vasi: 'on' }, 200), /far bar red, near bar white/);
  assert.match(sceneSvg({ vasi: 'high' }, 200), /far bar white, near bar white/);
});

test('signs use the right colors for their kind', () => {
  const hold = sceneSvg({ sign: [{ kind: 'mandatory', text: '4-22' }] }, 200);
  assert.ok(hold.includes('#c8102e') && hold.includes('fill="#fff"'), 'mandatory: red with white');
  const loc = sceneSvg({ sign: [{ kind: 'location', text: 'B' }] }, 200);
  assert.ok(loc.includes('fill="#111"') && loc.includes('#f6c700'), 'location: black with yellow');
  const dir = sceneSvg({ sign: [{ kind: 'direction', text: 'A', arrow: 'left' }] }, 200);
  assert.ok(dir.includes('fill="#f6c700"'), 'direction: yellow');
});

test('every item has an intro card with a picture', () => {
  for (const item of ITEMS) {
    const intro = course.intro(item.id);
    assert.ok(intro.title && intro.text && intro.scene && intro.answer, item.id);
    assert.ok(sceneSvg(intro.scene, 200).startsWith('<svg'), item.id + ' draws');
  }
});
