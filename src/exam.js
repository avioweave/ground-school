// Mock written tests: a short "group quiz" per catalog group and a full-length
// practice written test across the pack's real courses. Pure functions: the
// page passes in courses, stored cards, the pack's exam settings and a clock.
//
// - Questions come from the courses' own levels (drill.promptFor), asked with
//   a stand-in "met" card for every item, so a test never changes a box.
// - Items the learner has met are drawn first in each course, then the rest.
// - The order is interleaved across courses (review.interleave).
// - Scored only at the end; pass mark like the FAA knowledge test (70%).

import { interleave } from './review.js';
import { isIntroduced } from './progress.js';

export const QUIZ_LENGTH = 20;
export const PASS_PERCENT = 70;
export const HISTORY_KEEP = 20;

/** '#/quiz/<group>' -> {kind: 'quiz', id}; '#/exam/<id>' -> {kind: 'exam', id}; else null. */
export function examRoute(hash) {
  let m = /^#\/quiz\/([^/]+)\/?$/.exec(hash || '');
  if (m) return { kind: 'quiz', id: decodeURIComponent(m[1]) };
  m = /^#\/exam\/([^/]+)\/?$/.exec(hash || '');
  return m ? { kind: 'exam', id: decodeURIComponent(m[1]) } : null;
}
export const examHash = (t) => (t.kind === 'quiz' ? `#/quiz/${encodeURIComponent(t.id)}` : `#/exam/${encodeURIComponent(t.id)}`);
export const historyKey = (t) => `${t.kind}:${t.id}`;

function shuffled(list, rng) {
  const a = list.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Items of one course in drawing order: met ones first (shuffled), then the rest (shuffled). */
function drawOrder(course, allCards, rng) {
  const met = [], rest = [];
  for (const it of course.items) (isIntroduced(allCards[`${course.id}:${it.id}`]) ? met : rest).push(it.id);
  return [...shuffled(met, rng), ...shuffled(rest, rng)];
}

/**
 * allocate(courses, length, weightOf) -> {courseId: count}
 * Splits `length` questions by weight (largest remainder), never more than a
 * course has items; what a full course cannot take goes to the others.
 */
export function allocate(courses, length, weightOf = () => 1) {
  const out = Object.fromEntries(courses.map((c) => [c.id, 0]));
  let left = Math.min(length, courses.reduce((s, c) => s + c.items.length, 0));
  let open = courses.filter((c) => weightOf(c.id) > 0 && c.items.length > 0);
  while (left > 0 && open.length) {
    const total = open.reduce((s, c) => s + weightOf(c.id), 0);
    const shares = open.map((c) => ({ c, exact: (left * weightOf(c.id)) / total }));
    let given = 0;
    for (const s of shares) {
      const room = s.c.items.length - out[s.c.id];
      const n = Math.min(room, Math.floor(s.exact));
      out[s.c.id] += n;
      given += n;
    }
    // Remainders: largest first, one each, while there is room.
    const rem = shares.filter((s) => out[s.c.id] < s.c.items.length).sort((a, b) => (b.exact % 1) - (a.exact % 1) || weightOf(b.c.id) - weightOf(a.c.id));
    for (const s of rem) {
      if (given >= left) break;
      out[s.c.id] += 1;
      given += 1;
    }
    if (given === 0) break;
    left -= given;
    open = open.filter((c) => out[c.id] < c.items.length);
  }
  return out;
}

/**
 * examPlan(courses, allCards, {length, weights, rng}) -> [{course, id}]
 * courses: the released courses in scope. weights: {courseId: number}
 * (missing = 1, 0 = left out). Interleaved by course.
 */
export function examPlan(courses, allCards, { length = QUIZ_LENGTH, weights = null, rng = Math.random } = {}) {
  const weightOf = (id) => (weights ? (weights[id] ?? 0) : 1);
  const counts = allocate(courses, length, weightOf);
  const picked = [];
  for (const c of courses) {
    const n = counts[c.id] || 0;
    if (!n) continue;
    for (const id of drawOrder(c, allCards, rng).slice(0, n)) picked.push({ course: c.id, id });
  }
  return interleave(shuffled(picked, rng));
}

/** {correct, total, percent (whole, rounded down), pass}. */
export function scoreExam(answers, pass = PASS_PERCENT) {
  const total = answers.length;
  const correct = answers.filter((a) => a.correct).length;
  const percent = total ? Math.floor((correct / total) * 100) : 0;
  return { correct, total, percent, pass: total > 0 && percent >= pass, passMark: pass };
}

/**
 * areaReport(answers, {groupOf, groupTitle, courseTitle, groupOrder}) ->
 *   [{group, title, total, missed, courses: [{course, title, total, missed}]}]
 * Like the subject list on a knowledge test report, with our group and course
 * names in place of ACS codes. Areas with a miss come first, then by order.
 */
export function areaReport(answers, { groupOf = () => 'all', groupTitle = (g) => g, courseTitle = (c) => c, groupOrder = () => 0 } = {}) {
  const areas = new Map();
  for (const a of answers) {
    const g = groupOf(a.course) || 'other';
    if (!areas.has(g)) areas.set(g, { group: g, title: groupTitle(g), total: 0, missed: 0, courses: new Map() });
    const area = areas.get(g);
    area.total += 1;
    if (!a.correct) area.missed += 1;
    if (!area.courses.has(a.course)) area.courses.set(a.course, { course: a.course, title: courseTitle(a.course), total: 0, missed: 0 });
    const c = area.courses.get(a.course);
    c.total += 1;
    if (!a.correct) c.missed += 1;
  }
  return [...areas.values()]
    .map((a) => ({ ...a, courses: [...a.courses.values()].sort((x, y) => y.missed - x.missed || x.title.localeCompare(y.title)) }))
    .sort((a, b) => (b.missed > 0) - (a.missed > 0) || groupOrder(a.group) - groupOrder(b.group));
}

/** history (array, newest first) with entry added, at most `keep` kept per key. */
export function addHistory(history, entry, keep = HISTORY_KEEP) {
  const list = [entry, ...(Array.isArray(history) ? history : [])];
  const seen = {};
  return list.filter((h) => (seen[h.key] = (seen[h.key] || 0) + 1) <= keep);
}

/** The latest result for one test key, or null. */
export const lastResult = (history, key) => (Array.isArray(history) ? history.find((h) => h.key === key) || null : null);
