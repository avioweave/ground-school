import test from 'node:test';
import assert from 'node:assert/strict';
import course, { ITEMS, makePrompt, AXES, surfaceResponse, WHEEL_CHOICES, MISS, KNOB_LOOK } from '../src/courses/parts/index.js';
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
        const o = p.answer.options[p.solution];
        if (o.scene) assert.ok(p.text.startsWith(o.label + ' ('), item.id + ': picture answer'); else assert.equal(o.label, p.text);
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

test('intro cards: the 3D model, with the cockpit library\'s parts beside it where Spindle has none; no brand names, no emoji', () => {
  const PART = { throttle: 'engine', mixture: 'engine', carb: 'engine', pedals: 'pedals', steer: 'pedals', trim: 'trim', flaps: 'flaps' };
  for (const item of ITEMS) {
    const intro = course.intro(item.id);
    assert.ok(intro.title && intro.text && intro.answer, item.id);
    assert.ok(intro.scene?.plane?.view, item.id);
    if (PART[item.id]) {
      const c = intro.scene.plane.cockpit;
      assert.equal(c?.part, PART[item.id], item.id);
      assert.ok(c.move, `${item.id}: the intro moves the part (Spindle follows)`);
      assert.ok(!intro.scene.plane.cockpitOnly, `${item.id}: shown beside the airplane`);
      assert.ok(!intro.scene.plane.loop, `${item.id}: the part drives the surface, no separate loop`);
    }
    assert.ok(!/[\u{1F000}-\u{1FFFF}]/u.test(JSON.stringify(intro)), item.id);
  }
  // the engine knob each intro moves
  assert.deepEqual(['throttle', 'mixture', 'carb'].map((id) => course.intro(id).scene.plane.cockpit.move), ['throttle', 'mixture', 'carbHeat']);
  assert.equal(course.intro('steer').scene.plane.cockpit.move, 'steer', 'toe brakes in the taxi intro');
  const all = JSON.stringify(ITEMS) + JSON.stringify(course.sources) + course.summary;
  assert.ok(!/cessna|piper|beech|cirrus|diamond|mooney|skyhawk|cherokee|garmin/i.test(all));
});

test('cockpit parts in questions: still (or the pedals alone easing out), never answering by motion or placard', () => {
  const rng = makeRng(44);
  const seen = new Set();
  for (let r = 0; r < 120; r++) for (const item of ITEMS) {
    const p = makePrompt(item.id, rng);
    const scenes = [p.scene, ...(p.answer.options || []).map((o) => o.scene)].filter(Boolean);
    for (const sc of scenes) {
      const sp = sc.plane, c = sp.cockpit;
      assert.ok(!sp.caption, `${item.id}: no caption in a question`);
      if (!c) continue;
      seen.add(`${item.id}:${c.part}`);
      assert.ok(!c.move || (c.move === 'to' && c.part === 'pedals' && sp.cockpitOnly), `${item.id}: only the pedals alone may ease out (${c.move})`);
      if (c.part === 'trim') assert.ok(sp.cockpitOnly, 'trim-tab question: the wheel alone (the tab would answer it)');
      if (c.part === 'flaps') assert.ok(c.set.deg === 0 && c.set.command === 1, 'switch DOWN, flaps not moved yet');
    }
    if (/Which of these knobs/.test(p.question)) {
      assert.equal(p.scene.plane.cockpit.placards, false, 'which-knob: no placards, shape and color only');
      assert.ok(p.scene.plane.cockpitOnly);
      assert.ok(Object.values(KNOB_LOOK).includes(p.text));
    }
    if (item.id === 'pedals' && p.answer.options?.[0]?.scene) {
      const yaws = p.answer.options.map((o) => o.scene.plane.cockpit.set.yaw);
      assert.deepEqual([...yaws].sort(), [-1, 0, 1]);
      const rud = p.scene.plane.pose.controls.rudder;
      assert.equal(Math.sign(yaws[p.solution]), Math.sign(rud), 'the right picture pushes the pedal on the rudder\'s side (+ = right)');
      assert.ok(!p.scene.plane.cockpit, 'the question picture has no pedals');
    }
    if (item.id === 'pedals' && p.scene?.plane?.cockpitOnly) {
      const yaw = p.scene.plane.cockpit.set.yaw;
      assert.equal(p.text, yaw > 0 ? 'Nose right' : 'Nose left', 'right pedal forward = nose right (23.779(a)(1))');
    }
    if (item.id === 'trim' && p.scene?.plane?.cockpit) {
      const t = p.scene.plane.cockpit.set.trim;
      assert.equal(p.text, t > 0 ? 'Down' : 'Up', 'nose-up trim = tab trailing edge down');
      assert.match(p.question, t > 0 ? /nose-up/ : /nose-down/);
    }
    if (item.id === 'steer' && p.scene) assert.deepEqual(p.scene.plane.cockpit.set, { yaw: 1 }, 'tighter turn: full pedal, toe brakes untouched');
    if (item.id === 'steer' && /How do you steer/.test(p.question)) assert.equal(p.scene, null, 'no pedals in the "how do you steer" picture');
  }
  for (const k of ['throttle:engine', 'mixture:engine', 'carb:engine', 'pedals:pedals', 'steer:pedals', 'adverse:pedals', 'trim:trim', 'flaps:flaps']) assert.ok(seen.has(k), k);
});

test('knob looks follow 14 CFR 23.781 shapes (and the usual colors)', () => {
  assert.match(KNOB_LOOK.throttle, /smooth, round/); assert.match(KNOB_LOOK.throttle, /black/);
  assert.match(KNOB_LOOK.mixture, /red/); assert.match(KNOB_LOOK.mixture, /serrated/);
  assert.match(KNOB_LOOK.carbHeat, /square/);
  const by = Object.fromEntries(ITEMS.map((i) => [i.id, i.text]));
  assert.match(by.throttle, /smooth, round black knob/);
  assert.match(by.mixture, /red knob with a serrated edge/); assert.match(by.mixture, /idle cutoff/);
  assert.match(by.carb, /square-cornered knob out for heat/);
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
