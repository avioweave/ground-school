// Group quizzes and the practice written test (src/exam.js + the aviation pack's exam settings).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { examRoute, examHash, historyKey, allocate, examPlan, scoreExam, areaReport, addHistory, lastResult, QUIZ_LENGTH, PASS_PERCENT } from '../src/exam.js';
import { longestRun } from '../src/review.js';
import { promptFor, makeRng } from '../src/drill.js';
import { COURSES } from '../src/courses/index.js';

const pack = JSON.parse(readFileSync(new URL('../packs/aviation/pack.json', import.meta.url)));
const catalog = JSON.parse(readFileSync(new URL('../data/catalog.json', import.meta.url)));
const groupOf = Object.fromEntries(catalog.courses.map((c) => [c.id, c.group]));
const written = pack.exams.find((e) => e.id === 'written');
const fakeMet = (c) => Object.fromEntries(c.items.map((it) => [it.id, { id: it.id, box: 2, due: 0, seen: 1, introducedAt: 1 }]));

test('routes: #/quiz/<group> and #/exam/<id>', () => {
  assert.deepEqual(examRoute('#/quiz/the-cockpit'), { kind: 'quiz', id: 'the-cockpit' });
  assert.deepEqual(examRoute('#/exam/written'), { kind: 'exam', id: 'written' });
  assert.equal(examRoute('#/review'), null);
  for (const t of [{ kind: 'quiz', id: 'a b' }, { kind: 'exam', id: 'written' }]) assert.deepEqual(examRoute(examHash(t)), t);
  assert.equal(historyKey({ kind: 'quiz', id: 'weather' }), 'quiz:weather');
});

test('allocate: splits by weight, never more than a course has, fills from the others', () => {
  const cs = [{ id: 'a', items: Array(30) }, { id: 'b', items: Array(30) }, { id: 'c', items: Array(3) }, { id: 'z', items: Array(9) }];
  const w = { a: 3, b: 1, c: 2, z: 0 };
  const n = allocate(cs, 20, (id) => w[id]);
  assert.equal(Object.values(n).reduce((s, x) => s + x, 0), 20);
  assert.equal(n.z, 0, 'weight 0 is left out');
  assert.ok(n.c <= 3, 'never more than the course has');
  assert.ok(n.a > n.b, JSON.stringify(n));
  assert.equal(Object.values(allocate([{ id: 'a', items: Array(5) }], 20)).reduce((s, x) => s + x, 0), 5, 'all if fewer');
});

test('group quiz: 20 mixed questions over the group\'s released courses (or all if fewer), met first, interleaved', () => {
  const groups = [...new Set(COURSES.map((c) => groupOf[c.id]))];
  for (const g of groups) {
    const cs = COURSES.filter((c) => groupOf[c.id] === g);
    const total = cs.reduce((s, c) => s + c.items.length, 0);
    const plan = examPlan(cs, {}, { rng: makeRng(4) });
    assert.equal(plan.length, Math.min(QUIZ_LENGTH, total), g);
    assert.ok(plan.every((e) => cs.some((c) => c.id === e.course)), g);
    assert.equal(new Set(plan.map((e) => e.course + ':' + e.id)).size, plan.length, `${g}: no item twice`);
    if (cs.length > 1) assert.ok(new Set(plan.map((e) => e.course)).size === cs.length, `${g}: every course appears`);
    if (cs.length > 1) assert.ok(longestRun(plan) <= 2, `${g}: ${plan.map((e) => e.course).join(' ')}`);
  }
  // Met items come first within a course.
  const weather = COURSES.find((c) => c.id === 'weather');
  const met = { 'weather:c-cirrus': { box: 3, seen: 2, introducedAt: 1 }, 'weather:c-stratus': { box: 3, seen: 2, introducedAt: 1 } };
  const plan = examPlan([weather], met, { length: 5, rng: makeRng(9) });
  assert.ok(['c-cirrus', 'c-stratus'].every((id) => plan.some((e) => e.id === id)), JSON.stringify(plan));
});

test('practice written: 60 questions from the real courses, weighted, never the made-up ones or the practice test itself', () => {
  assert.equal(written.length, 60);
  assert.equal(written.pass, 70);
  // "real" content courses: not the made-up bonus course, and not a course that wraps the exam
  // engine itself (practice: src/courses/practice/index.js, { exam: 'written' }) — it has no
  // items of its own and must never draw from itself.
  const real = COURSES.filter((c) => !c.fiction && !c.exam);
  for (const c of COURSES.filter((x) => x.fiction)) assert.ok(!(written.weights[c.id] > 0), `${c.id} is made up: no weight`);
  for (const c of COURSES.filter((x) => x.exam)) assert.ok(!(written.weights?.[c.id] > 0), `${c.id} wraps the exam engine: it must not sample itself`);
  for (const c of real) assert.ok(c.id in written.weights, `${c.id} has a weight (0 to leave it out)`);
  // Every weight key names a real, currently registered course: no stray/renamed id sits unused,
  // and nothing is silently double-counted by appearing twice (object keys are unique by construction).
  for (const id of Object.keys(written.weights)) assert.ok(real.some((c) => c.id === id), `written.weights has a stray id: ${id}`);
  assert.equal(Object.keys(written.weights).length, real.length, 'every real course has exactly one weight entry');
  for (const seed of [1, 2, 3]) {
    const plan = examPlan(real, {}, { length: written.length, weights: written.weights, rng: makeRng(seed) });
    assert.equal(plan.length, 60);
    assert.ok(plan.every((e) => !COURSES.find((c) => c.id === e.course).fiction), 'no saucer');
    const per = {};
    for (const e of plan) per[e.course] = (per[e.course] || 0) + 1;
    assert.ok((per.weather || 0) > (per.phonetic || 0), JSON.stringify(per));
    assert.ok(Object.values(per).every((n) => n <= per.weather), `weather weighs most: ${JSON.stringify(per)}`);
    assert.ok(longestRun(plan) <= 2, plan.map((e) => e.course).join(' '));
    // Every planned item can be asked without touching the learner's cards.
    for (const e of plan) {
      const c = COURSES.find((x) => x.id === e.course);
      const p = promptFor(c, fakeMet(c), e.id, { rng: makeRng(seed) });
      assert.ok(p && p.items.includes(e.id), `${e.course}:${e.id}`);
    }
  }
});

test('the practice written test states the real test format from the FAA testing matrix (PAR: 60 questions, 2.0 h, 70%)', () => {
  assert.match(written.info, /60 questions/);
  assert.match(written.info, /2 hours/);
  assert.match(written.info, /70%/);
  assert.match(written.info, /Airman Knowledge Testing Matrix, revised 9\/25\/26/);
  assert.match(written.info, /no clock/i, 'untimed here');
  assert.doesNotMatch(written.info, /2\.5|two and a half/, 'the PAR allotted time has been 2.0 hours since April 24, 2023');
});

test('the practice written test lists the real test subjects still coming soon (honest coverage), all real catalog ids', () => {
  // Once every curriculum course is released, there is nothing left to list as a gap: pack.json
  // may omit `gaps`/`gapsNote` entirely rather than carry a stale, always-empty array.
  if (written.gaps === undefined) { assert.equal(written.gapsNote, undefined); return; }
  assert.ok(Array.isArray(written.gaps));
  for (const id of written.gaps) assert.ok(catalog.courses.some((c) => c.id === id), `${id} is a catalog entry`);
  if (written.gaps.length) assert.match(written.gapsNote, /overstates/);
});

test('score: rounded down, 70% passes (42 of 60), 41 of 60 does not', () => {
  const mk = (right, n) => Array.from({ length: n }, (_, i) => ({ correct: i < right }));
  assert.deepEqual(scoreExam(mk(42, 60)), { correct: 42, total: 60, percent: 70, pass: true, passMark: PASS_PERCENT });
  assert.equal(scoreExam(mk(41, 60)).pass, false);
  assert.equal(scoreExam(mk(41, 60)).percent, 68);
  assert.equal(scoreExam(mk(14, 20)).pass, true);
  assert.equal(scoreExam(mk(13, 20)).pass, false);
  assert.equal(scoreExam([]).pass, false);
});

test('subject-area report: misses grouped by group, then course, areas with misses first', () => {
  const answers = [
    { course: 'weather', correct: false }, { course: 'weather', correct: true }, { course: 'vfr', correct: false },
    { course: 'airport', correct: true }, { course: 'aero', correct: true }
  ];
  const r = areaReport(answers, { groupOf: (c) => groupOf[c], groupTitle: (g) => g.toUpperCase(), courseTitle: (c) => c });
  assert.deepEqual(r.map((a) => [a.group, a.missed, a.total]).slice(0, 2).sort(), [['airports', 1, 2], ['weather', 1, 2]].sort());
  assert.equal(r.at(-1).missed, 0);
  const airports = r.find((a) => a.group === 'airports');
  assert.deepEqual(airports.courses.map((c) => [c.course, c.missed, c.total]), [['vfr', 1, 1], ['airport', 0, 1]]);
});

test('history: newest first, kept per test, a limit per test', () => {
  let h = [];
  for (let i = 0; i < 25; i++) h = addHistory(h, { key: 'exam:written', percent: i });
  h = addHistory(h, { key: 'quiz:weather', percent: 80 });
  assert.equal(h.filter((x) => x.key === 'exam:written').length, 20);
  assert.equal(lastResult(h, 'exam:written').percent, 24);
  assert.equal(lastResult(h, 'quiz:weather').percent, 80);
  assert.equal(lastResult(h, 'quiz:none'), null);
});
