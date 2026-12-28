import test from 'node:test';
import assert from 'node:assert/strict';
import course, { ITEMS, MISS, makePrompt, magnetic, compassCourse, steerFor, CARD, turnLead, accelSwing, fmt } from '../src/courses/compass/index.js';
import { sceneHtml } from '../src/courses/compass/draw.js';
import { COURSES } from '../src/courses/index.js';
import { makeRng } from '../src/drill.js';

test('compass course is registered and sized for the grid', () => {
  assert.ok(COURSES.includes(course));
  assert.ok(ITEMS.length >= 12 && ITEMS.length <= 36);
  for (const i of ITEMS) assert.ok(course.gridLabel(i).big.length <= 4, i.short);
  assert.ok(course.sources.some((s) => /25C/.test(s.title) && /Chapter 8/.test(s.title)));
});

test('facts: variation and deviation, the PHAK 25C worked example', () => {
  assert.equal(magnetic(180, 10, 'W'), 190);   // Washington, D.C. area example
  assert.equal(magnetic(180, 14, 'E'), 166);   // Los Angeles example
  assert.equal(compassCourse(190, -2), 188);   // step 2
  assert.equal(magnetic(355, 10, 'W'), 5);
  assert.equal(fmt(0), '360');
  // The card drawn by the gauge: FOR = magnetic heading, STEER = heading + deviation.
  for (const h of Object.keys(CARD).map(Number)) assert.equal(steerFor(h) % 360, (h + CARD[h] + 360) % 360);
});

test('facts: turning and acceleration errors, northern hemisphere (PHAK 25C)', () => {
  assert.equal(turnLead(40), 35);  // "15+20=35 degrees prior to the desired heading"
  assert.equal(turnLead(30), 30);  // "15+15=30 degrees after passing the desired heading"
  assert.equal(accelSwing('up'), 'Toward north');   // ANDS
  assert.equal(accelSwing('down'), 'Toward south');
  const by = Object.fromEntries(ITEMS.map((i) => [i.id, i]));
  assert.match(by['turn-north'].text, /before the compass reaches/);
  assert.match(by['turn-north'].text, /Undershoot North, Overshoot South/);
  assert.match(by['turn-south'].text, /let the compass pass/);
  assert.match(by.accel.text, /Accelerate North, Decelerate South/);
  assert.match(by['lag-lead'].text, /northerly heading, the compass lags/);
  assert.match(by['lag-lead'].text, /southerly heading, it leads/);
  assert.match(by.deviation.text, /changes with the airplane's heading/);
  assert.match(by.variation.text, /not on your heading/);
  assert.match(by['set-hi'].text, /15 minutes/);
});

test('generated questions: right answers and no printed number offered as an option', () => {
  const rng = makeRng(9);
  for (let k = 0; k < 300; k++) {
    for (const id of ['east-west', 'chain', 'dev-card', 'turn-north', 'turn-south', 'accel', 'read-card']) {
      const p = makePrompt(id, rng);
      const m = p.question.match(/True course (\d{3}), variation (\d+)° (east|west)/);
      if (m && id === 'east-west') assert.equal(p.text, fmt(magnetic(+m[1], +m[2], m[3] === 'east' ? 'E' : 'W')));
      if (m && id === 'chain') {
        const d = p.question.match(/deviation ([+−])(\d)°/);
        assert.equal(p.text, fmt(compassCourse(magnetic(+m[1], +m[2], m[3] === 'east' ? 'E' : 'W'), (d[1] === '+' ? 1 : -1) * +d[2])));
      }
      const f = p.question.match(/To fly magnetic (\d{3})/);
      if (f) assert.equal(p.text, fmt(steerFor(+f[1])));
      const lat = p.question.match(/At (\d+)° north latitude you turn to a heading of (north|south)/);
      if (lat) assert.equal(p.text, `When it reads ${turnLead(+lat[1])}° ${lat[2] === 'north' ? 'before N' : 'past S'}`);
      if (id === 'read-card') assert.equal(p.text, fmt(p.scene.heading));
      for (const n of p.question.match(/\b\d{3}\b/g) || []) for (const o of p.answer.options) assert.notEqual(o.label, n, p.question);
    }
  }
});

test('every prompt accepts its solution, rejects a wrong answer, never leaks', () => {
  const rng = makeRng(23);
  for (let r = 0; r < 60; r++) {
    for (const item of ITEMS) {
      const p = makePrompt(item.id, rng);
      const n = p.answer.options.length;
      assert.equal(n, 4, item.id);
      assert.equal(new Set(p.answer.options.map((o) => o.label)).size, n, item.id);
      assert.equal(p.answer.options[p.solution].label, p.text);
      assert.equal(p.check(p.solution).correct, true);
      assert.equal(p.check((p.solution + 1) % n).correct, false);
      assert.ok(p.text.length <= 60, p.text);
      assert.ok(!p.question.toLowerCase().includes(p.text.toLowerCase()), p.question);
      if (p.scene && p.scene.view !== 'gauge') {
        const svg = sceneHtml(p.scene, 200);
        assert.ok(svg.startsWith('<svg'));
        assert.ok(!/<text/.test(svg) || p.scene.view === 'isogonic', `${item.id}: question picture has words`);
      }
    }
  }
});

test('MISS texts: one line, 110 characters or less', () => {
  for (const i of ITEMS) {
    assert.ok(MISS[i.id] && MISS[i.id].length <= 110, `${i.id}: ${MISS[i.id]?.length}`);
    assert.equal(makePrompt(i.id, makeRng(1)).check(-1).detail, MISS[i.id]);
  }
});

test('drawings: the card is seen from behind; white room', () => {
  const back = sceneHtml({ view: 'backward' }, 200);
  const x = (label) => Number(back.match(new RegExp(`<text x="([\\d.]+)"[^>]*>${label}</text>`))[1]);
  assert.ok(x('3') < x('N') && x('33') > x('N'), '030 left of N, 330 right of N');
  const all = JSON.stringify(ITEMS) + JSON.stringify(MISS);
  assert.doesNotMatch(all, /colour|metre|centre|aeroplane|Cessna|Piper|Garmin/i);
});
