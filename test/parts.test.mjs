import test from 'node:test';
import assert from 'node:assert/strict';
import course, { ITEMS, makePrompt, AXES, surfaceResponse, WHEEL_CHOICES, MISS } from '../src/courses/parts/index.js';
import { COURSES } from '../src/courses/index.js';
import { makeRng } from '../src/drill.js';

test('parts course is registered and sized for the grid', () => {
  assert.ok(COURSES.includes(course));
  assert.ok(ITEMS.length >= 15 && ITEMS.length <= 40, String(ITEMS.length));
  for (const i of ITEMS) assert.ok(course.gridLabel(i).big.length <= 4, i.short);
  assert.ok(course.sources.some((s) => /25C/.test(s.title) && /Chapter 6/.test(s.title)));
  assert.ok(course.sources.some((s) => /8083-3C/.test(s.title)));
});

test('facts: surfaces, motions and axes (PHAK figure 6-4)', () => {
  assert.deepEqual(AXES.aileron, { motion: 'Roll', axis: 'Longitudinal axis' });
  assert.deepEqual(AXES.elevator, { motion: 'Pitch', axis: 'Lateral axis' });
  assert.deepEqual(AXES.rudder, { motion: 'Yaw', axis: 'Vertical axis' });
});

test('facts: what each control moves (PHAK ch. 6, AFH ch. 3)', () => {
  assert.deepEqual(surfaceResponse('wheel-back'), { elevator: 'up', nose: 'up' });
  assert.deepEqual(surfaceResponse('wheel-forward'), { elevator: 'down', nose: 'down' });
  assert.equal(surfaceResponse('wheel-right').rightAileron, 'up');
  assert.equal(surfaceResponse('wheel-right').leftAileron, 'down');
  assert.equal(surfaceResponse('wheel-right').roll, 'right');
  assert.equal(surfaceResponse('wheel-left').leftAileron, 'up');
  assert.equal(surfaceResponse('pedal-left').nose, 'left');
  assert.equal(surfaceResponse('pedal-right').rudder, 'right');
  assert.equal(surfaceResponse('trim-nose-up').trimTab, 'down');
  assert.equal(surfaceResponse('trim-nose-down').trimTab, 'up');
  const by = Object.fromEntries(ITEMS.map((i) => [i.id, i]));
  assert.match(by.adverse.text, /away from the turn/);
  assert.match(by.adverse.text, /rudder in the direction of the turn/);
  assert.match(by.turn.text, /rudder does not turn the airplane/);
  assert.match(by.steer.text, /rudder pedals/);
  assert.match(by.mixture.text, /lean it/);
  assert.match(by.carb.text, /before|first/);
  assert.match(by.aileron.text, /opposite/);
  assert.match(by.flaps.text, /move down together/);
});

test('every prompt accepts its solution and rejects a wrong answer', () => {
  const rng = makeRng(31);
  const types = new Set();
  for (let round = 0; round < 60; round++) {
    for (const item of ITEMS) {
      const p = makePrompt(item.id, rng);
      types.add(p.answer.type);
      assert.deepEqual(p.items, [item.id]);
      assert.equal(p.check(p.solution).correct, true, item.id);
      if (p.answer.type === 'choose') {
        const n = p.answer.options.length;
        assert.ok(n >= 2 && n <= 4, item.id);
        assert.equal(new Set(p.answer.options.map((o) => o.label)).size, n, item.id + ' distinct');
        assert.equal(p.answer.options[p.solution].label, p.text);
        assert.equal(p.check((p.solution + 1) % n).correct, false, item.id);
      } else {
        assert.equal(p.answer.type, 'keys');
        const wrong = WHEEL_CHOICES.find((c) => c.id !== p.solution).id;
        assert.equal(p.check(wrong).correct, false, item.id);
        // Pulling back raises the nose; pushing lowers it; turning lowers that wing.
        if (/come up/.test(p.question)) assert.equal(p.solution, 'back');
        if (/go down/.test(p.question)) assert.equal(p.solution, 'forward');
        const low = p.question.match(/lower the (left|right) wing/);
        if (low) assert.equal(p.solution, low[1]);
      }
      if (p.scene) assert.ok(p.scene.plane && p.scene.plane.view, item.id + ': 3D scene');
    }
  }
  assert.deepEqual([...types].sort(), ['choose', 'keys']);
});

test('a highlighted group never has one of its own pieces as a wrong option', () => {
  const rng = makeRng(5);
  for (let i = 0; i < 200; i++) {
    const p = makePrompt('empennage', rng);
    const labels = p.answer.options.map((o) => o.label);
    assert.ok(!labels.includes('Horizontal stabilizer') && !labels.includes('Vertical stabilizer'), labels.join());
  }
});

test('intro cards: the 3D model (or words only where the model has no such part), no brand names, no emoji', () => {
  const textOnly = ['throttle', 'mixture', 'carb'];
  for (const item of ITEMS) {
    const intro = course.intro(item.id);
    assert.ok(intro.title && intro.text && intro.answer, item.id);
    if (textOnly.includes(item.id)) assert.equal(intro.scene, null, item.id);
    else assert.ok(intro.scene?.plane?.view, item.id);
    assert.ok(!/[\u{1F000}-\u{1FFFF}]/u.test(JSON.stringify(intro)), item.id);
  }
  const all = JSON.stringify(ITEMS) + JSON.stringify(course.sources) + course.summary;
  assert.ok(!/cessna|piper|beech|cirrus|diamond|mooney|skyhawk|cherokee|garmin/i.test(all));
});

test('questions never label the highlighted part', () => {
  const rng = makeRng(12);
  for (let r = 0; r < 40; r++) for (const item of ITEMS) {
    const p = makePrompt(item.id, rng);
    if (!p.scene) continue;
    const alt = p.scene.plane.alt || '';
    assert.ok(!new RegExp(`\\b${item.label}\\b`, 'i').test(alt), `${item.id}: alt text names it`);
    assert.ok(!/label/.test(JSON.stringify(p.scene)), item.id);
  }
});

test('every miss explanation is one short line (fits a 1280x700 miss screen)', () => {
  for (const item of ITEMS) assert.ok(MISS[item.id] && MISS[item.id].length <= 120, item.id);
  const rng = makeRng(9);
  for (let r = 0; r < 40; r++) for (const item of ITEMS) {
    const p = makePrompt(item.id, rng);
    const wrong = p.answer.type === 'choose' ? (p.solution + 1) % p.answer.options.length : WHEEL_CHOICES.find((c) => c.id !== p.solution).id;
    assert.ok(p.check(wrong).detail.length <= 120, item.id);
  }
});
