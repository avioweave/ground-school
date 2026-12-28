// Course test for src/courses/plotter (the contract test covers the shape).
import test from 'node:test';
import assert from 'node:assert/strict';
import course, { ITEMS, makePrompt } from '../src/courses/plotter/index.js';
import { makeRng } from '../src/drill.js';
import { COURSES } from '../src/courses/index.js';
import { TOOLS } from '../src/tools/index.js';
import plotterTool from '../src/tools/plotter/index.js';

const ids = ITEMS.map((i) => i.id);

test('plotter course is registered with its tool', () => {
  assert.ok(COURSES.includes(course));
  assert.equal(TOOLS.plotter, plotterTool);
  assert.equal(typeof plotterTool.mount, 'function');
  assert.equal(typeof plotterTool.pure.bearing, 'function');
  assert.ok(ITEMS.length >= 20 && ITEMS.length <= 40, String(ITEMS.length));
  assert.ok(course.summary.includes('Not for navigation'));
});

test('every prompt accepts its solution and rejects wrong answers', () => {
  const rng = makeRng(21);
  for (let round = 0; round < 25; round++) {
    for (const id of ids) {
      const p = makePrompt(id, rng);
      assert.equal(p.check(p.solution).correct, true, `${id} accepts its solution`);
      let wrong;
      switch (p.answer.type) {
        case 'choose': wrong = (p.solution + 1) % p.answer.options.length; break;
        case 'typed': wrong = String(Number(p.solution) + 9); break;
        case 'interactive':
          wrong = p.answer.options.task === 'measure'
            ? { ...p.solution, course: String((Number(p.solution.course) + 180) % 360) }
            : { ...p.solution, rot: p.solution.rot + 8 };
          break;
      }
      assert.equal(p.check(wrong).correct, false, `${id} rejects ${JSON.stringify(wrong)}`);
    }
  }
});

test('measure grading: tolerance and the reciprocal and scale detectors', () => {
  const rng = makeRng(5);
  const p = makePrompt('measure', rng);
  const s = p.solution;
  assert.equal(p.check({ ...s, course: String(Number(s.course) + 1) }).correct, true);
  assert.equal(p.check({ ...s, distance: String(Number(s.distance) + 0.4) }).correct, true);
  assert.equal(p.check({ ...s, distance: String(Number(s.distance) + 3) }).correct, false);
  const rec = p.check({ ...s, course: String((Number(s.course) + 180) % 360) });
  assert.match(rec.detail, /you used the wrong number \(the reciprocal\)/);
  const blank = p.check({ ...s, course: '' });
  assert.equal(blank.correct, false);
});

test('facts: variation questions follow east is least, west is best', () => {
  const rng = makeRng(9);
  for (let i = 0; i < 40; i++) {
    const p = makePrompt('variation', rng);
    const [, tc, deg, dir] = p.question.match(/True course (\d{3})°, variation (\d+)°([EW])/);
    const want = ((Number(tc) + (dir === 'W' ? 1 : -1) * Number(deg)) % 360 + 360) % 360 || 360;
    assert.equal(p.text, String(want).padStart(3, '0'));
  }
});

test('reading prompts: the right option matches the direction of flight', () => {
  const rng = makeRng(13);
  for (let i = 0; i < 30; i++) {
    for (const id of ['read', 'parallel']) {
      const p = makePrompt(id, rng);
      const picked = Number(p.answer.options[p.solution].label.slice(0, 3));
      assert.equal(String(picked).padStart(3, '0'), p.text);
      const other = Number(p.answer.options[1 - p.solution].label.slice(0, 3));
      assert.equal((picked + 180) % 360, other % 360);
    }
  }
});

test('intro cards have a scene and an example answer for every item', () => {
  for (const id of ids) {
    const intro = course.intro(id);
    assert.ok(intro.title && intro.text && intro.scene && intro.answer, id);
  }
});

test('a tolerant number reader for typed distances', () => {
  const p = makePrompt('distance', makeRng(2));
  assert.equal(p.check(`${p.solution} NM`).correct, true);
  assert.equal(p.check('').correct, false);
});
