// Guess before the lesson (intro.pretest): shape, no self-answering, keys.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { COURSES } from '../src/courses/index.js';
import { keyAction, keysLineFor } from '../src/keys.js';
import { hasAnswer } from './leak-rule.mjs';

const all = [];
for (const c of COURSES) for (const it of c.items) {
  const intro = c.intro ? c.intro(it.id) : null;
  if (intro?.pretest) all.push({ course: c, item: it, intro, pt: intro.pretest });
}

test('pretests are wired into at least three courses as examples', () => {
  const courses = new Set(all.map((x) => x.course.id));
  for (const id of ['parts', 'weather', 'aero']) assert.ok(courses.has(id), id);
});

test('every pretest: a short question, 2-4 distinct options, a valid answer, only on picture courses', () => {
  for (const { course, item, pt } of all) {
    const where = `${course.id}:${item.id}`;
    assert.equal(course.kind, 'visual', `${where}: pretests run on picture courses`);
    assert.equal(typeof pt.question, 'string', where);
    assert.ok(pt.question.length > 10 && pt.question.length <= 140, `${where}: question length ${pt.question.length}`);
    assert.ok(Array.isArray(pt.options) && pt.options.length >= 2 && pt.options.length <= 4, `${where}: 2-4 options`);
    assert.equal(new Set(pt.options).size, pt.options.length, `${where}: options distinct`);
    for (const o of pt.options) assert.ok(typeof o === 'string' && o.trim() && o.length <= 60, `${where}: option "${o}"`);
    assert.ok(Number.isInteger(pt.answer) && pt.answer >= 0 && pt.answer < pt.options.length, `${where}: answer index`);
  }
});

test('a pretest question never contains its own answer', () => {
  for (const { course, item, pt } of all) {
    const right = pt.options[pt.answer];
    assert.ok(!hasAnswer(pt.question, right), `${course.id}:${item.id}: "${pt.question}" contains "${right}"`);
  }
});

test('keys: 1-N guess, Enter or Space is "no idea", other keys do nothing; never a reveal', () => {
  const k = (key, extra = {}) => keyAction({ key, visual: true, flow: 'pretest', choices: 3, ...extra });
  assert.equal(k('1'), 'choose:1');
  assert.equal(k('3'), 'choose:3');
  assert.equal(k('4'), null, 'only as many as there are options');
  assert.equal(k('Enter'), 'pretest-skip');
  assert.equal(k(' '), 'pretest-skip');
  assert.equal(k('x'), null);
  assert.equal(k('?'), 'help', 'nothing to reveal: ? opens help');
  assert.equal(k('Escape'), 'pause');
  assert.equal(k('1', { started: false }), null, 'waits for Start');
  assert.match(keysLineFor('base', { visual: true, flow: 'pretest', choices: 3 }), /1-3.*Not scored/);
});
