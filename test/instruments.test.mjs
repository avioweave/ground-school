import { test } from 'node:test';
import assert from 'node:assert/strict';
import course, {
  ITEMS, MAKERS, INSTRUMENTS, ASI_MARKS, ATTITUDE_KEYS, makePrompt, describe, scanState, sixPack, fmtHdg, fmtFpm
} from '../src/courses/instruments/index.js';
import airspeedGauge from '../vendor/avioweave-cockpit/src/gauges/airspeed.js';
import { COURSES } from '../src/courses/index.js';
import { makeRng, nextPrompt } from '../src/drill.js';
import { newCard, review, introduce, needsIntro } from '../src/scheduler.js';

const rng = makeRng(21);
const T0 = 1_800_000_000_000;

test('registered, with the six instruments of FAA-H-8083-25B chapter 8', () => {
  assert.ok(COURSES.includes(course));
  assert.equal(course.id, 'instruments');
  assert.deepEqual(INSTRUMENTS.map((i) => i.name),
    ['Airspeed indicator', 'Attitude indicator', 'Altimeter', 'Turn coordinator', 'Heading indicator', 'Vertical speed indicator']);
  for (const id of ['airspeed', 'attitude', 'altimeter', 'turn', 'heading', 'vsi']) assert.ok(course.itemById(id), id);
  assert.ok(course.sources.some((s) => /FAA-H-8083-25B/.test(s.title) && /chapter 8/.test(s.title) && /^https:\/\/www\.faa\.gov\//.test(s.url)));
  assert.ok(course.sources.some((s) => /current/.test(s.title)));
});

test('every prompt is one key: choose 1-4 or keys, never typed', () => {
  for (let i = 0; i < 200; i++) {
    for (const item of ITEMS) {
      const p = makePrompt(item.id, rng, 1 + (i % 10));
      assert.ok(['choose', 'keys'].includes(p.answer.type), `${item.id}: ${p.answer.type}`);
      assert.equal(p.check(p.solution).correct, true, `${item.id} solution`);
      assert.deepEqual(p.items, [item.id]);
      if (p.answer.type === 'choose') {
        assert.equal(p.answer.options.length, 4, item.id);
        assert.equal(new Set(p.answer.options.map((o) => o.label)).size, 4, `${item.id} options are distinct`);
        assert.equal(p.answer.options[p.solution].label, p.text);
        assert.equal(p.check((p.solution + 1) % 4).correct, false, `${item.id} wrong option rejected`);
      } else {
        const wrong = p.answer.choices.find((c) => c && c.id !== p.solution);
        assert.equal(p.check(wrong.id).correct, false, `${item.id} wrong key rejected`);
        for (const c of p.answer.choices) assert.ok(c.keys.length >= 2, 'arrow/Enter plus a letter or digit');
      }
    }
  }
});

test('readings: the right option is the gauge value; values stay in real ranges', () => {
  for (let i = 0; i < 300; i++) {
    const a = makePrompt('airspeed', rng);
    assert.equal(a.scene.gauges[0].state.airspeed, a.value);
    assert.ok(a.value >= 50 && a.value <= 160 && a.value % 5 === 0);
    assert.equal(a.text, `${a.value} knots`);
    const alt = makePrompt('altimeter', rng, 1);
    assert.ok(alt.value >= 500 && alt.value <= 5000 && alt.value % 100 === 0);
    assert.equal(alt.scene.gauges[0].state.baro, 29.92, 'standard setting in the window');
    assert.ok(makePrompt('altimeter', rng, 9).value <= 12000);
    const h = makePrompt('heading', rng);
    assert.ok(h.value >= 10 && h.value <= 360 && h.value % 10 === 0);
    assert.match(h.text, /^\d{3}$/);
    for (const o of h.answer.options) assert.match(o.label, /^(0\d\d|[12]\d\d|3[0-6]0)$/);
    const v = makePrompt('vsi', rng);
    assert.ok(Math.abs(v.value) <= 1500 && v.value % 100 === 0);
  }
  assert.equal(fmtHdg(0), '360');
  assert.equal(fmtHdg(30), '030');
  assert.equal(fmtFpm(-700), 'Descending 700 ft/min');
  assert.equal(fmtFpm(0), 'Level, 0 ft/min');
});

test('altimeter distractors are the classic misreadings: a thousand off, swapped hands, 200 off', () => {
  for (let i = 0; i < 200; i++) {
    const p = makePrompt('altimeter', rng, 1);
    const th = Math.floor(p.value / 1000), hu = (p.value % 1000) / 100;
    const allowed = new Set([p.value + 1000, p.value - 1000, hu * 1000 + th * 100, p.value + 200, p.value - 200]);
    for (const o of p.answer.options) {
      const n = Number(o.label.replace(/\D/g, ''));
      if (n !== p.value) assert.ok(allowed.has(n), `${p.value}: ${o.label}`);
    }
  }
});

test('airspeed color marks match the drawn gauge and the handbook meaning', () => {
  const o = airspeedGauge.options;
  const white = o.arcs.find((a) => a.color === 'white'), green = o.arcs.find((a) => a.color === 'green'), yellow = o.arcs.find((a) => a.color === 'yellow');
  assert.deepEqual([white.from, white.to, green.from, green.to, yellow.to, o.lines[0].at],
    [ASI_MARKS.vs0, ASI_MARKS.vfe, ASI_MARKS.vs1, ASI_MARKS.vno, ASI_MARKS.vne, ASI_MARKS.vne]);
  for (let i = 0; i < 300; i++) {
    const p = makePrompt('arcs', rng);
    const s = p.speed;
    const where = s === ASI_MARKS.vne ? 'red' : s > ASI_MARKS.vno ? 'yellow' : s >= ASI_MARKS.vs1 ? 'green' : 'white';
    assert.equal(p.band, where, `${s} kt`);
    if (where === 'white') assert.ok(s > ASI_MARKS.vs0 && s < ASI_MARKS.vs1, 'white only, not also green');
    if (where === 'green') assert.ok(s > ASI_MARKS.vfe, 'green only, not also white');
    assert.equal(p.scene.gauges[0].state.airspeed, s);
  }
  const labels = makePrompt('arcs', rng).answer.options.map((x) => x.label);
  assert.deepEqual(labels, ['White arc: flaps may be down', 'Green arc: normal operating range', 'Yellow arc: caution, smooth air only', 'Red line: never exceed']);
});

test('attitude: the gauge matches the answer; chords and keypad map to the 3x3 grid', () => {
  for (let i = 0; i < 300; i++) {
    const p = makePrompt('attitude', rng);
    const [wp, wb] = p.solution.split('-');
    assert.equal(wp, p.pitchDeg > 3 ? 'up' : p.pitchDeg < -3 ? 'down' : 'level', `pitch ${p.pitchDeg}`);
    assert.equal(wb, p.bankDeg > 10 ? 'right' : p.bankDeg < -10 ? 'left' : 'level', `bank ${p.bankDeg}`);
    assert.ok(Math.abs(p.bankDeg) <= 30, 'normal bank, at most 30 degrees');
    assert.equal(p.answer.choices.length, 9);
    assert.equal(p.answer.layout, 'grid');
  }
  assert.deepEqual(ATTITUDE_KEYS.map((k) => k.keys[1]).join(''), '789456123');
  for (const k of ATTITUDE_KEYS) for (const key of k.keys) if (key.includes('+')) assert.equal(key, key.split('+').sort().join('+'), 'chords are sorted');
  assert.equal(describe('up', 'left', true), 'Nose up, turning left');
});

test('turn coordinator: standard rate = 3 degrees per second; the ball is read on its own', () => {
  for (let i = 0; i < 200; i++) {
    const t = makePrompt('turn', rng);
    assert.equal(t.solution, t.turnRate > 1.5 ? 'right' : t.turnRate < -1.5 ? 'left' : 'none');
    if (t.solution !== 'none') assert.ok(Math.abs(Math.abs(t.turnRate) - 3) <= 0.2);
    const b = makePrompt('ball', rng);
    assert.equal(b.solution, b.slip > 0.2 ? 'right' : b.slip < -0.2 ? 'left' : 'none');
  }
  assert.match(course.intro('turn').text, /3 degrees per second/);
  assert.match(course.intro('turn').text, /2 minutes/);
});

test('which instrument: the description belongs to the gauge shown', () => {
  for (let i = 0; i < 200; i++) {
    const p = makePrompt('which', rng);
    const inst = INSTRUMENTS.find((x) => x.type === p.gaugeType);
    assert.equal(p.text, inst.shows);
    assert.equal(p.scene.gauges[0].type, inst.type);
  }
});

test('scan: six gauges that agree; four options, one right', () => {
  for (let i = 0; i < 300; i++) {
    const p = makePrompt('scan', rng);
    assert.equal(p.scene.gauges.length, 6);
    const s = p.state;
    const pitch = p.text.startsWith('Climbing') ? 1 : p.text.startsWith('Descending') ? -1 : 0;
    assert.equal(Math.sign(s.verticalSpeed), pitch, `${p.text} vs ${s.verticalSpeed}`);
    assert.equal(Math.sign(Math.round(s.bank / 10)), /left/.test(p.text) ? -1 : /right/.test(p.text) ? 1 : 0);
    assert.equal(Math.sign(Math.round(s.turnRate)), Math.sign(Math.round(s.bank / 10)));
    if (pitch > 0) assert.ok(s.airspeed < 85, 'slower in a climb');
    assert.ok(s.airspeed >= ASI_MARKS.vs1 && s.airspeed < ASI_MARKS.vno, 'scan speeds stay in the green arc');
  }
  assert.deepEqual(sixPack(scanState('level', 'level', rng)).map((g) => g.type),
    ['airspeed', 'attitude', 'altimeter', 'turn-coordinator', 'heading', 'vertical-speed']);
});

test('intro cards teach each item in plain words, with a picture and the handbook facts', () => {
  for (const item of ITEMS) {
    const intro = course.intro(item.id);
    assert.ok(intro.title && intro.text.length > 60 && intro.answer, item.id);
    assert.ok(intro.scene.gauges.length >= 1);
  }
  assert.match(course.intro('altimeter').text, /long hand counts hundreds/);
  assert.match(course.intro('heading').text, /15 minutes/);
  assert.match(course.intro('vsi').text, /6 to 9 seconds/);
  assert.match(course.intro('arcs').text, /Green arc: the normal operating range/);
  assert.match(course.intro('which').text, /pitot-static/);
  assert.equal(course.intro('scan').scene.gauges.length, 6);
});

test('course flow: starts with three, intro before every test, scan comes last', () => {
  const cards = {};
  const introOrder = [];
  let now = T0;
  const r2 = makeRng(5);
  for (let i = 0; i < 600; i++) {
    now += 1500;
    const p = nextPrompt(course, cards, { rng: r2, now });
    const id = p.items[0];
    if (p.intro) { introOrder.push(id); cards[id] = introduce(cards[id] || newCard(id), now); continue; }
    assert.ok(!needsIntro(cards[id]), `tested ${id} before its intro`);
    cards[id] = review(cards[id], { correct: true, ms: 1500, tokens: 2, now });
  }
  assert.deepEqual(introOrder.slice(0, 3), ['airspeed', 'attitude', 'altimeter']);
  assert.equal(introOrder.at(-1), 'scan');
  assert.equal(introOrder.length, ITEMS.length);
});
