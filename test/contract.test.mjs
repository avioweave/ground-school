// Every course, including the example, must follow docs/COURSE-API.md.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { COURSES, DEV_COURSES } from '../src/courses/index.js';
import { TOOLS } from '../src/tools/index.js';
import { makeRng, nextPrompt } from '../src/drill.js';
import { newCard, review, introduce, needsIntro } from '../src/scheduler.js';
import example from '../src/courses/_example/index.js';
import { readFileSync, existsSync } from 'node:fs';
import dial, { bearingFrom, bearingError } from '../src/tools/dial/index.js';

const T0 = 1_800_000_000_000;
const MODES = ['key', 'keys', 'choose', 'typed', 'interactive'];

for (const course of [...COURSES, ...DEV_COURSES]) {
  test(`contract: ${course.id} has the required fields`, () => {
    for (const k of ['id', 'title', 'summary', 'items', 'levels', 'sources', 'itemById']) assert.ok(course[k], k);
    assert.ok(Array.isArray(course.sources) && course.sources.length >= 1);
    for (const lv of course.levels) assert.equal(typeof lv.make, 'function', lv.id);
    const ids = course.items.map((i) => i.id);
    assert.equal(new Set(ids).size, ids.length, 'item ids are unique');
    if (course.kind === 'visual') {
      for (const k of ['intro', 'gridLabel', 'renderScene', 'pools']) assert.ok(course[k], k);
      for (const item of course.items) {
        const intro = course.intro(item.id);
        assert.ok(intro.title && intro.text, `intro card for ${item.id}`);
        const lab = course.gridLabel(item);
        assert.ok(lab.big && lab.small, `grid label for ${item.id}`);
      }
    }
  });

  if (course.kind !== 'visual') continue;
  test(`contract: ${course.id} prompts are well formed and accept their own solution`, () => {
    const rng = makeRng(3);
    const cards = {};
    let now = T0;
    const modes = new Set();
    for (let i = 0; i < 400; i++) {
      now += 2000;
      const p = nextPrompt(course, cards, { rng, now });
      const id = p.items[0];
      if (p.intro) { cards[id] = introduce(cards[id] || newCard(id), now); continue; }
      assert.ok(!needsIntro(cards[id]), `tested ${id} before its intro`);
      assert.ok(MODES.includes(p.answer.type), p.answer.type);
      modes.add(p.answer.type);
      assert.ok(p.question && p.label && p.text !== undefined, 'question, label, text');
      if (p.answer.type === 'choose') assert.ok(p.answer.options.length >= 2 && p.answer.options.length <= 4);
      if (p.answer.type === 'keys') for (const c of p.answer.choices.filter(Boolean)) assert.ok(c.id && c.label && (c.keys || c.key), 'choice keys');
      if (p.answer.type === 'interactive') assert.ok(TOOLS[p.answer.tool], `tool ${p.answer.tool} is registered`);
      assert.ok(p.solution !== undefined, 'solution');
      const res = p.check(p.solution);
      assert.equal(res.correct, true, `${id}: its solution ${p.solution} is accepted`);
      assert.ok('expected' in res);
      cards[id] = review(cards[id], { correct: true, ms: 1500, tokens: 2, now });
    }
    if (course === example) assert.deepEqual([...modes].sort(), [...MODES].sort(), 'the example uses every mode');
  });
}

test('example course is a dev course only', () => {
  assert.ok(DEV_COURSES.includes(example));
  assert.ok(!COURSES.includes(example));
  assert.equal(example.id, '_example');
});

test('example: wrong answers are rejected in every mode', () => {
  const rng = makeRng(8);
  for (let i = 0; i < 200; i++) {
    for (const id of ['points', 'pick', 'read', 'eight', 'dial']) {
      const p = example.levels[0].make({ rng, pick: () => example.itemById(id) });
      const wrong = { points: p.solution === 'N' ? 'S' : 'N', pick: (p.solution + 1) % 4, read: String((Number(p.solution) + 180) % 360), eight: p.solution === '0' ? '180' : '0', dial: (p.solution + 30) % 360 }[id];
      assert.equal(p.check(wrong).correct, false, `${id} ${wrong}`);
    }
  }
});

test('dial tool: bearing math and the tool contract', () => {
  assert.equal(bearingFrom(0, 0, 0, -10), 0);
  assert.equal(bearingFrom(0, 0, 10, 0), 90);
  assert.equal(bearingFrom(0, 0, 0, 10), 180);
  assert.equal(bearingFrom(0, 0, -10, 0), 270);
  assert.equal(bearingError(355, 5), 10);
  assert.equal(bearingError(90, 270), 180);
  assert.equal(dial.name, 'dial');
  assert.equal(typeof dial.mount, 'function');
  assert.equal(TOOLS.dial, dial);
});

test('vendored cockpit gauges (for instrument scenes) are v0.4.0 with the six plus the VOR and the 3D controls', () => {
  const v = readFileSync(new URL('../vendor/avioweave-cockpit/VERSION.md', import.meta.url), 'utf8');
  assert.match(v, /Version: 0\.4\.0/);
  assert.ok(existsSync(new URL('../vendor/avioweave-cockpit/src/three/yoke.js', import.meta.url)), '3D control wheel (yoke)');
  for (const f of ['engine-controls', 'plunger', 'plunger-state', 'rudder-pedals', 'pedal-state', 'trim-wheel', 'trim-state', 'flap-control', 'flap-state']) {
    assert.ok(existsSync(new URL(`../vendor/avioweave-cockpit/src/three/${f}.js`, import.meta.url)), f);
  }
  for (const g of ['airspeed', 'attitude', 'altimeter', 'turn-coordinator', 'heading', 'vertical-speed', 'vor']) {
    assert.ok(existsSync(new URL(`../vendor/avioweave-cockpit/src/gauges/${g}.js`, import.meta.url)), g);
  }
  const lib = readFileSync(new URL('../src/lib/gauges.js', import.meta.url), 'utf8');
  assert.match(lib, /export function renderGauges/);
});

test('docs: the course contract and curriculum are present and list 38 courses', () => {
  const api = readFileSync(new URL('../docs/COURSE-API.md', import.meta.url), 'utf8');
  for (const m of ['`key`', '`keys`', '`choose`', '`typed`', '`interactive`', 'Intro cards', 'Scheduler hooks', 'test hooks']) assert.ok(api.includes(m), m);
  const cur = readFileSync(new URL('../docs/CURRICULUM.md', import.meta.url), 'utf8');
  const rows = cur.split('\n').filter((l) => /^\| \d+ \|/.test(l));
  assert.equal(rows.length, 38); // 20 original rows + systems, aeromed, adm, night (v0.10.0), compass, pitotstatic, certificates, airworthy, 10 knowledge-test rows (v0.40.4)
});

test('static hosting: .nojekyll is present, so folders starting with _ (like _example) are served', () => {
  assert.ok(existsSync(new URL('../.nojekyll', import.meta.url)), 'GitHub Pages drops _folders without .nojekyll');
});
