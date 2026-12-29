// Mixed review: short sessions that draw from items already met, across many
// courses (everything started, one group, or one course). Pure functions: the
// page passes in the courses, the stored cards and a clock.
//
// - Only items already introduced are used: a review never tests unseen material.
// - Due items come first (most overdue and weakest first), then the weakest of
//   the rest (low box, often missed), until the session is full.
// - The order is interleaved: no two questions in a row from the same course
//   while another course still has items left.

import { isIntroduced } from './progress.js';

export const REVIEW_SIZE = 18;
export const REVIEW_MIN = 15;
export const REVIEW_HASH = '#/review';

/** '#/review' | '#/review/group/<slug>' | '#/review/course/<id>' -> scope, else null. */
export function reviewRoute(hash) {
  if (/^#\/review\/misses\/?$/.test(hash || '')) return { kind: 'list' };
  const m = /^#\/review(?:\/(group|course)\/([^/]+))?\/?$/.exec(hash || '');
  if (!m) return null;
  return m[1] ? { kind: m[1], id: decodeURIComponent(m[2]) } : { kind: 'all' };
}

export function reviewHash(scope) {
  if (!scope || scope.kind === 'all') return REVIEW_HASH;
  if (scope.kind === 'list') return `${REVIEW_HASH}/misses`;
  return `${REVIEW_HASH}/${scope.kind}/${encodeURIComponent(scope.id)}`;
}

/**
 * reviewPool(courses, allCards, scope, groupOf) -> [{course, id, card}]
 * courses: released course objects. scope: {kind: 'all'|'group'|'course', id}.
 * groupOf(courseId) -> group slug (for group scope).
 */
export function reviewPool(courses, allCards, scope = { kind: 'all' }, groupOf = () => null) {
  const out = [];
  for (const course of courses) {
    if (scope.kind === 'course' && course.id !== scope.id) continue;
    if (scope.kind === 'group' && groupOf(course.id) !== scope.id) continue;
    for (const item of course.items) {
      const card = allCards[`${course.id}:${item.id}`];
      if (isIntroduced(card)) out.push({ course: course.id, id: item.id, card });
    }
  }
  return out;
}

/** How weak a card is (bigger = weaker): low box first, then misses and lapses. */
export function weakness(card) {
  const box = Math.max(0, Math.min(7, card.box || 0));
  const missRate = (card.wrong || 0) / Math.max(1, card.seen || 0);
  return (7 - box) * 10 + missRate * 8 + Math.min(5, card.lapses || 0);
}

export function isDue(card, now = Date.now()) {
  return (card.due || 0) <= now;
}

/** Items due now in the pool. */
export function dueCount(pool, now = Date.now()) {
  return pool.filter((e) => isDue(e.card, now)).length;
}

/**
 * planReview(pool, {size, rng, now}) -> [{course, id, due}] in asking order.
 * Due first (weakest, then most overdue), then the weakest of the rest; ties
 * are broken at random so repeated sessions differ. Then interleaved by course.
 */
export function planReview(pool, { size = REVIEW_SIZE, rng = Math.random, now = Date.now() } = {}) {
  const keyed = pool.map((e) => ({ ...e, due: isDue(e.card, now), w: weakness(e.card), r: rng() }));
  const due = keyed.filter((e) => e.due).sort((a, b) => b.w - a.w || (a.card.due || 0) - (b.card.due || 0) || a.r - b.r);
  const rest = keyed.filter((e) => !e.due).sort((a, b) => b.w - a.w || a.r - b.r);
  const ranked = [...due, ...rest];
  // No course takes more than half the session while others have items, so the
  // interleave below can avoid runs; the rest is filled in priority order.
  const courses = new Set(ranked.map((e) => e.course)).size;
  const cap = courses > 1 ? Math.ceil(size / 2) : size;
  const chosen = [];
  const per = {};
  for (const e of ranked) {
    if (chosen.length >= size) break;
    if ((per[e.course] || 0) >= cap) continue;
    per[e.course] = (per[e.course] || 0) + 1;
    chosen.push(e);
  }
  for (const e of ranked) if (chosen.length < size && !chosen.includes(e)) chosen.push(e);
  return interleave(chosen).map((e) => ({ course: e.course, id: e.id, due: e.due }));
}

/**
 * interleave(list) -> same entries, reordered so no two neighbors share a
 * course while another course has entries left. Keeps priority order within
 * each course; the course with the most left goes next (ties: earliest first).
 */
export function interleave(list) {
  const queues = new Map();
  list.forEach((e, i) => {
    if (!queues.has(e.course)) queues.set(e.course, []);
    queues.get(e.course).push({ e, i });
  });
  const out = [];
  let last = null;
  while (out.length < list.length) {
    let best = null;
    for (const [c, q] of queues) {
      if (!q.length || c === last) continue;
      if (!best || q.length > queues.get(best).length || (q.length === queues.get(best).length && q[0].i < queues.get(best)[0].i)) best = c;
    }
    if (best === null) best = last; // only one course has items left
    out.push(queues.get(best).shift().e);
    last = best;
  }
  return out;
}

/** Longest run of neighbors from the same course (tests and the page's checks). */
export function longestRun(plan) {
  let best = 0, run = 0, last = null;
  for (const e of plan) {
    run = e.course === last ? run + 1 : 1;
    last = e.course;
    best = Math.max(best, run);
  }
  return best;
}

/** Short label for a scope: "Everything you've started", a group or a course title. */
export function scopeLabel(scope, { groupTitle = (s) => s, courseTitle = (s) => s } = {}) {
  if (!scope || scope.kind === 'all') return 'Everything you\u2019ve started';
  if (scope.kind === 'list') return 'Your test misses';
  return scope.kind === 'group' ? groupTitle(scope.id) : courseTitle(scope.id);
}
