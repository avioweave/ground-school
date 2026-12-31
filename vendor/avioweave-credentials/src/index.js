// @avioweave/credentials — a tiny shared-origin storage protocol + helper, NOT a backend.
//
// All AvioWeave school demo sites publish under one real origin as different paths
// (avioweave.github.io/ground-school/, avioweave.github.io/boating-school/, ...). Browser
// storage (localStorage/IndexedDB) is scoped to the ORIGIN, not the path, so a value written
// by one school's page is already readable by any other school's page on load — zero backend,
// zero accounts, zero sync code. This module just gives that fact a frozen key format and a
// tiny, stable read/write API other school repos can import instead of hand-rolling keys.
//
// See README.md for the full protocol spec and a real worked example.

/** Namespace version. Bump only with a migration path; v1 keys are frozen. */
export const NAMESPACE_VERSION = 'v1';

/** Prefix every key lives under. */
export const STORAGE_PREFIX = `avioweave.schools.${NAMESPACE_VERSION}`;

/**
 * The exact localStorage key for one school's course completion record.
 * avioweave.schools.v1.<schoolRepo>.<courseId>
 * schoolRepo/courseId must be non-empty strings with no '.' (keeps the key unambiguous to split).
 */
export function keyFor(schoolRepo, courseId) {
  assertId('schoolRepo', schoolRepo);
  assertId('courseId', courseId);
  return `${STORAGE_PREFIX}.${schoolRepo}.${courseId}`;
}

function assertId(label, v) {
  if (typeof v !== 'string' || v.length === 0) throw new TypeError(`${label} must be a non-empty string`);
  if (v.includes('.')) throw new TypeError(`${label} must not contain '.' (got ${JSON.stringify(v)})`);
}

/** The localStorage-like object to use: explicit store > globalThis.localStorage > null (no-op). */
function store(explicit) {
  if (explicit) return explicit;
  if (typeof globalThis !== 'undefined' && globalThis.localStorage) return globalThis.localStorage;
  return null;
}

/**
 * recordCompletion(schoolRepo, courseId, { score, completedAt }) -> the record written, or null
 * if no storage is available (SSR/tests with no localStorage and no store option).
 * - schoolRepo: the repo that owns the course, e.g. 'ground-school'.
 * - courseId: that repo's own course id, e.g. 'written-test'.
 * - score: optional 0-1 fraction (or any school-defined number); not required.
 * - completedAt: ms epoch; defaults to Date.now().
 * Overwrites any prior record for the same key (callers decide whether to keep the earliest or
 * the latest completion; this module just stores what it's given).
 */
export function recordCompletion(schoolRepo, courseId, { score = null, completedAt = Date.now() } = {}, options = {}) {
  const s = store(options.store);
  if (!s) return null;
  const record = { v: 1, schoolRepo, courseId, score, completedAt };
  s.setItem(keyFor(schoolRepo, courseId), JSON.stringify(record));
  return record;
}

/**
 * getCompletion(schoolRepo, courseId) -> the stored record ({v, schoolRepo, courseId, score,
 * completedAt}) or null if never completed (or no storage, or the record is corrupt JSON).
 * Safe to call from ANY school's page for ANY other school's repo/course id — that's the point.
 */
export function getCompletion(schoolRepo, courseId, options = {}) {
  const s = store(options.store);
  if (!s) return null;
  const raw = s.getItem(keyFor(schoolRepo, courseId));
  if (!raw) return null;
  try {
    const rec = JSON.parse(raw);
    if (!rec || typeof rec !== 'object') return null;
    return rec;
  } catch {
    return null;
  }
}

/**
 * isCompletedAnywhere(satisfiedBy, options) -> the first matching completion record found
 * (with `label` from the satisfiedBy entry attached), or null.
 * satisfiedBy: array of { repo, courseId, label } per the catalog.json schema addition (see
 * README "Catalog schema addition"). Checks each entry in order and returns on the first hit.
 */
export function isCompletedAnywhere(satisfiedBy = [], options = {}) {
  for (const entry of satisfiedBy) {
    if (!entry || !entry.repo || !entry.courseId) continue;
    const rec = getCompletion(entry.repo, entry.courseId, options);
    if (rec) return { ...rec, label: entry.label || `${entry.repo}/${entry.courseId}` };
  }
  return null;
}
