// Course completion, computed from the scheduler's Leitner boxes (0-7:
// 0-5 learning up to mastered, 6-7 = mastered and kept fresh).
// Pure functions: no page, no storage. The page, the landing cards, the
// catalog and the Progress view all read their numbers from here.
//
// Stages of one course:
//   not-started  no item introduced yet
//   learning     some items introduced
//   learned      every item introduced
//   practiced    every item in box 3 or higher
//   mastered     every item in box 5 or higher (6 and 7 wait 2 and 6 weeks)
// percent = weighted box progress: the sum of every item's box (capped at 5)
// over (items x 5), so each right answer that moves an item up shows.
// A mastered course also reports when its next "still remember?" refresh is
// due (refreshAt) and how many items are due for one now (refreshDue).

export const MAX_BOX = 5;       // the mastered box (scheduler MASTERED_BOX)
export const TOP_BOX = 7;       // the last keep-it-fresh box (scheduler TOP_BOX)
export const PRACTICED_BOX = 3;
export const STAGES = ['not-started', 'learning', 'learned', 'practiced', 'mastered'];
export const STAGE_LABELS = {
  'not-started': 'Not started',
  learning: 'Learning',
  learned: 'Learned',
  practiced: 'Practiced',
  mastered: 'Mastered'
};

/** True once the learner has been shown or asked this item (same rule as scheduler.needsIntro). */
export function isIntroduced(card) {
  return !!(card && (card.introducedAt || card.seen));
}

/** The cards of one course, keyed by item id, from the store's '<course>:<item>' keys. */
export function cardsForCourse(allCards, courseId) {
  const prefix = courseId + ':';
  const out = {};
  for (const [k, c] of Object.entries(allCards || {})) if (k.startsWith(prefix)) out[k.slice(prefix.length)] = c;
  return out;
}

/**
 * courseProgress(itemIds, cards, now) -> {total, introduced, practiced, mastered,
 *   fresh, due, nextDue, percent (0-100, whole number), fraction (0-1), stage,
 *   label, completedAt, refreshAt, refreshDue}
 * cards: keyed by item id. completedAt: for a mastered course, the time of
 * its latest review (ms), else null. fresh: items in the keep-it-fresh boxes
 * (6-7). due: introduced items due now; nextDue: the soonest due time of an
 * introduced item (ms) or null. refreshAt/refreshDue: the same two for a
 * mastered course (null/0 otherwise).
 */
export function courseProgress(itemIds, cards = {}, now = Date.now()) {
  const ids = [...itemIds];
  const total = ids.length;
  let introduced = 0, practiced = 0, mastered = 0, fresh = 0, boxSum = 0, latest = 0, due = 0, nextDue = null;
  for (const id of ids) {
    const c = cards[id];
    if (!isIntroduced(c)) continue;
    introduced += 1;
    const raw = Math.max(0, Math.min(TOP_BOX, Math.round(c.box || 0)));
    const box = Math.min(MAX_BOX, raw);
    boxSum += box;
    if (box >= PRACTICED_BOX) practiced += 1;
    if (box >= MAX_BOX) mastered += 1;
    if (raw > MAX_BOX) fresh += 1;
    const d = c.due || 0;
    if (d <= now) due += 1;
    if (nextDue === null || d < nextDue) nextDue = d;
    latest = Math.max(latest, c.last || 0, c.introducedAt || 0);
  }
  const fraction = total ? boxSum / (total * MAX_BOX) : 0;
  let stage = 'not-started';
  if (total && introduced) {
    if (introduced < total) stage = 'learning';
    else if (practiced < total) stage = 'learned';
    else if (mastered < total) stage = 'practiced';
    else stage = 'mastered';
  }
  return {
    total, introduced, practiced, mastered, fresh, due, nextDue, fraction,
    percent: stage === 'mastered' ? 100 : Math.min(99, Math.floor(fraction * 100)),
    stage, label: STAGE_LABELS[stage],
    completedAt: stage === 'mastered' ? latest || null : null,
    refreshAt: stage === 'mastered' ? nextDue : null,
    refreshDue: stage === 'mastered' ? due : 0
  };
}

/** Progress of a course object ({id, items}) from all stored cards. */
export function progressOf(course, allCards, now = Date.now()) {
  return courseProgress(course.items.map((i) => i.id), cardsForCourse(allCards, course.id), now);
}

/**
 * refreshText(p, now) -> short line for a mastered course, '' otherwise:
 * "3 due for a refresh" when items are due, else "Refresh Jan 12".
 */
export function refreshText(p, now = Date.now()) {
  if (!p || p.stage !== 'mastered' || p.refreshAt == null) return '';
  if (p.refreshDue > 0) return `${p.refreshDue} due for a refresh`;
  const days = Math.max(1, Math.round((p.refreshAt - now) / 864e5));
  return days === 1 ? 'Refresh due tomorrow' : `Refresh in ${days} days`;
}

export function stageAtLeast(stage, min) {
  return STAGES.indexOf(stage) >= STAGES.indexOf(min);
}

/**
 * overallProgress(courses, allCards) -> {courses, started, mastered, percent}
 * percent = the average course percent over the released courses given.
 */
export function overallProgress(courses, allCards) {
  const list = courses.map((c) => progressOf(c, allCards));
  const n = list.length;
  return {
    courses: n,
    started: list.filter((p) => p.stage !== 'not-started').length,
    mastered: list.filter((p) => p.stage === 'mastered').length,
    percent: n ? Math.round(list.reduce((s, p) => s + p.fraction, 0) / n * 100) : 0
  };
}

/**
 * pathProgress(path, coursesById, allCards) -> {id, title, line, total,
 *   released, mastered, percent, text, rows: [{id, released, progress}]}
 * Courses not released yet show as coming soon and do not count against the
 * percent. coursesById: Map of released course id -> course.
 */
export function pathProgress(path, coursesById, allCards) {
  const rows = path.courses.map((id) => {
    const course = coursesById.get(id);
    return { id, released: !!course, course: course || null, progress: course ? progressOf(course, allCards) : null };
  });
  const rel = rows.filter((r) => r.released);
  const mastered = rel.filter((r) => r.progress.stage === 'mastered').length;
  const percent = rel.length ? Math.round(rel.reduce((s, r) => s + r.progress.fraction, 0) / rel.length * 100) : 0;
  return {
    id: path.id, title: path.title, line: path.line || '',
    total: rows.length, released: rel.length, mastered, percent,
    text: `${mastered} of ${rel.length} released course${rel.length === 1 ? '' : 's'} mastered`,
    rows
  };
}

/**
 * nextUp(order, coursesById, allCards, requiresOf) -> course id | null
 * The first released course, in teaching order, that is not mastered and
 * whose released prerequisites are at least practiced. When every candidate
 * waits on a prerequisite, the first course that is not mastered. null when
 * every released course is mastered.
 * requiresOf(id) -> [ids] (optional).
 */
export function nextUp(order, coursesById, allCards, requiresOf = () => []) {
  const prog = new Map();
  const p = (id) => {
    if (!prog.has(id)) prog.set(id, progressOf(coursesById.get(id), allCards));
    return prog.get(id);
  };
  const ids = order.filter((id) => coursesById.has(id));
  for (const id of coursesById.keys()) if (!ids.includes(id)) ids.push(id);
  const open = ids.filter((id) => p(id).stage !== 'mastered');
  const ready = open.find((id) => (requiresOf(id) || []).filter((r) => coursesById.has(r)).every((r) => stageAtLeast(p(r).stage, 'practiced')));
  return ready || open[0] || null;
}
