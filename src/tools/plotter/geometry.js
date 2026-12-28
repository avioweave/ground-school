// Pure geometry for the plotter and chart tool. No DOM.
//
// Chart coordinates are millimeters on paper at the chart's scale, x to the
// east and y to the south (the SVG convention). Angles called "bearing" are
// true courses: degrees clockwise from true north, 0-360. The plotter pose
// is { x, y, rot }: (x, y) is the center hole in chart millimeters and rot
// is the SVG rotation in degrees (clockwise) of the plotter's local frame.
// In the local frame the straight edge runs along the x axis through the
// center hole and the protractor arc is on the -y side.

export const MM_PER_M = 1000;
export const METERS_PER_NM = 1852;
export const METERS_PER_SM = 1609.344;
export const SM_PER_NM = METERS_PER_NM / METERS_PER_SM; // 1.15078
export const SECTIONAL_SCALE = 500000;
export const WAC_SCALE = 1000000;

export const SCALES = {
  'sectional-nm': { chart: SECTIONAL_SCALE, unit: 'nm', label: 'Sectional, nautical miles' },
  'sectional-sm': { chart: SECTIONAL_SCALE, unit: 'sm', label: 'Sectional, statute miles' },
  'wac-nm': { chart: WAC_SCALE, unit: 'nm', label: 'WAC, nautical miles' },
  'wac-sm': { chart: WAC_SCALE, unit: 'sm', label: 'WAC, statute miles' }
};

export const norm360 = (d) => ((d % 360) + 360) % 360;
export const rad = (d) => (d * Math.PI) / 180;
export const deg = (r) => (r * 180) / Math.PI;

/** Smallest difference between two bearings, 0-180. */
export function angleDiff(a, b) {
  const d = Math.abs(norm360(a) - norm360(b));
  return d > 180 ? 360 - d : d;
}

/** Smallest difference between two lines (direction does not matter), 0-90. */
export function lineAngleDiff(a, b) {
  const d = angleDiff(a, b);
  return d > 90 ? 180 - d : d;
}

/** Millimeters on paper for one mile of the given unit on a chart of the given scale. */
export function mmPerMile(unit, chartScale = SECTIONAL_SCALE) {
  const m = unit === 'sm' ? METERS_PER_SM : METERS_PER_NM;
  return (m * MM_PER_M) / chartScale;
}

export function milesToMm(miles, unit = 'nm', chartScale = SECTIONAL_SCALE) {
  return miles * mmPerMile(unit, chartScale);
}

export function mmToMiles(mm, unit = 'nm', chartScale = SECTIONAL_SCALE) {
  return mm / mmPerMile(unit, chartScale);
}

export const nmToSm = (nm) => nm * SM_PER_NM;
export const smToNm = (sm) => sm / SM_PER_NM;

/** True course (bearing) from chart point a to chart point b. */
export function bearing(a, b) {
  return norm360(deg(Math.atan2(b.x - a.x, -(b.y - a.y))));
}

export function distanceMm(a, b) {
  return Math.hypot(b.x - a.x, b.y - a.y);
}

/** Distance in nautical miles between two points on a chart of the given scale. */
export function distanceNm(a, b, chartScale = SECTIONAL_SCALE) {
  return mmToMiles(distanceMm(a, b), 'nm', chartScale);
}

/**
 * Magnetic course from a true course. Variation is positive for east and
 * negative for west, or pass a direction letter: ("east is least, west is best")
 * east variation is subtracted, west variation is added.
 */
export function trueToMagnetic(trueCourse, variation, dir) {
  let v = Number(variation);
  if (dir === 'W' || dir === 'w') v = -Math.abs(v);
  else if (dir === 'E' || dir === 'e') v = Math.abs(v);
  return norm360(trueCourse - v);
}

export function magneticToTrue(magCourse, variation, dir) {
  let v = Number(variation);
  if (dir === 'W' || dir === 'w') v = -Math.abs(v);
  else if (dir === 'E' || dir === 'e') v = Math.abs(v);
  return norm360(magCourse + v);
}

/** Round a course to whole degrees in 1-360 (pilots say 360, not 000). */
export function courseRound(d) {
  const r = Math.round(norm360(d));
  return r === 0 ? 360 : r;
}

export function fmtCourse(d) {
  return String(courseRound(d)).padStart(3, '0');
}

/**
 * Grade a typed true course. Returns { result: 'ok' | 'reciprocal' | 'wrong', error }.
 * 'reciprocal' means the answer is within tolerance of the course plus 180,
 * the classic "read the other number on the protractor" mistake.
 */
export function classifyCourse(answer, correct, tol = 2) {
  const a = Number(answer);
  if (!Number.isFinite(a)) return { result: 'wrong', error: null };
  const err = angleDiff(a, correct);
  if (err <= tol + 1e-9) return { result: 'ok', error: err };
  if (angleDiff(a, correct + 180) <= tol + 1e-9) return { result: 'reciprocal', error: err };
  return { result: 'wrong', error: err };
}

/**
 * Grade a typed distance in nautical miles. Besides 'ok' and 'wrong' it
 * recognizes answers read off the wrong scale of the plotter:
 * 'statute' (sectional SM scale), 'wac' (WAC NM scale used on a sectional),
 * 'wac-statute' (WAC SM scale).
 */
export function classifyDistance(answer, correctNm, tol = 1) {
  const a = Number(answer);
  if (!Number.isFinite(a)) return { result: 'wrong', error: null };
  const err = Math.abs(a - correctNm);
  if (err <= tol + 1e-9) return { result: 'ok', error: err };
  const alts = [
    ['statute', nmToSm(correctNm)],
    ['wac', correctNm * (WAC_SCALE / SECTIONAL_SCALE)],
    ['wac-statute', nmToSm(correctNm) * (WAC_SCALE / SECTIONAL_SCALE)]
  ];
  for (const [name, v] of alts) {
    if (Math.abs(a - v) <= tol + 1e-9 && Math.abs(v - correctNm) > 2 * tol) return { result: name, error: err };
  }
  return { result: 'wrong', error: err };
}

// ---- plotter pose math ----

/** Chart point of a point given in the plotter's local frame. */
export function localToChart(pose, p) {
  const c = Math.cos(rad(pose.rot)), s = Math.sin(rad(pose.rot));
  return { x: pose.x + p.x * c - p.y * s, y: pose.y + p.x * s + p.y * c };
}

/** Local-frame point of a chart point. */
export function chartToLocal(pose, p) {
  const c = Math.cos(rad(pose.rot)), s = Math.sin(rad(pose.rot));
  const dx = p.x - pose.x, dy = p.y - pose.y;
  return { x: dx * c + dy * s, y: -dx * s + dy * c };
}

/** True bearing the plotter's +x direction (toward the high end of the scales) points to. */
export function edgeBearing(pose) {
  return norm360(pose.rot + 90);
}

/** Rotation that points the plotter's +x direction along a true bearing. */
export function rotForBearing(b) {
  return norm360(b - 90);
}

/** Move by a chart-space delta. */
export function moveBy(pose, dx, dy) {
  return { ...pose, x: pose.x + dx, y: pose.y + dy };
}

/** Rotate the plotter by `delta` degrees about a chart point (default: the center hole). */
export function rotateAbout(pose, delta, pivot = null) {
  const pv = pivot || { x: pose.x, y: pose.y };
  const c = Math.cos(rad(delta)), s = Math.sin(rad(delta));
  const dx = pose.x - pv.x, dy = pose.y - pv.y;
  return { x: pv.x + dx * c - dy * s, y: pv.y + dx * s + dy * c, rot: norm360(pose.rot + delta) };
}

/**
 * Drag-to-rotate: the pointer went from `start` to `now` (chart points) while
 * grabbing a rotate handle; the plotter turns about `pivot` by the change in
 * the pointer's angle around it.
 */
export function rotateDrag(startPose, start, now, pivot = null) {
  const pv = pivot || { x: startPose.x, y: startPose.y };
  const a0 = deg(Math.atan2(start.y - pv.y, start.x - pv.x));
  const a1 = deg(Math.atan2(now.y - pv.y, now.x - pv.x));
  let d = a1 - a0;
  if (d > 180) d -= 360;
  if (d < -180) d += 360;
  return rotateAbout(startPose, d, pv);
}

/** Drag-to-move: the plotter follows the pointer delta. */
export function moveDrag(startPose, start, now) {
  return moveBy(startPose, now.x - start.x, now.y - start.y);
}

/**
 * Keyboard nudges for accessibility. Arrow keys move (1 mm, Shift 5 mm,
 * Alt 0.2 mm); Q/E, [ ], or , . rotate counterclockwise/clockwise
 * (1 degree, Shift 10, Alt 0.2). Returns null for keys it doesn't handle.
 */
export function keyNudge(pose, key, mods = {}) {
  const step = mods.shift ? 5 : mods.alt ? 0.2 : 1;
  const turn = mods.shift ? 10 : mods.alt ? 0.2 : 1;
  switch (key) {
    case 'ArrowLeft': return moveBy(pose, -step, 0);
    case 'ArrowRight': return moveBy(pose, step, 0);
    case 'ArrowUp': return moveBy(pose, 0, -step);
    case 'ArrowDown': return moveBy(pose, 0, step);
    case 'q': case 'Q': case '[': case ',': case '<': case '{':
      return rotateAbout(pose, -turn);
    case 'e': case 'E': case ']': case '.': case '>': case '}':
      return rotateAbout(pose, turn);
    default: return null;
  }
}

// ---- reading the protractor ----

/**
 * The two numbers printed where a meridian through the center hole crosses
 * the protractor arc: the outer scale (0-180) and the inner scale (180-360).
 * One of them is the true course; the other is its reciprocal.
 */
export function meridianReadings(pose) {
  const b = edgeBearing(pose);
  const outer = norm360(b) % 180;
  return { outer: outer, inner: outer + 180 };
}

/**
 * The two numbers on the small inner (parallel) scale when a parallel of
 * latitude runs through the center hole: one in 330-030 and one in 150-210.
 * Only meaningful when the edge is within about 30 degrees of north-south.
 */
export function parallelReadings(pose) {
  const b = norm360(edgeBearing(pose));
  const near = angleDiff(b, 0) <= 90 ? b : norm360(b + 180); // the one near north
  return { north: near, south: norm360(near + 180), usable: lineAngleDiff(b, 0) <= 30 + 1e-9 };
}

/** Pick the protractor number that matches the general direction of flight (from a to b). */
export function pickByDirection(readings, a, b) {
  const tc = bearing(a, b);
  const [x, y] = readings;
  return angleDiff(x, tc) <= angleDiff(y, tc) ? x : y;
}

/**
 * How well the straight edge lies along the course line a-b:
 * { angle: line-angle difference in degrees, offA, offB: millimeters of each
 * end off the edge line, aligned: within tolerance }.
 */
export function edgeAlignment(pose, a, b, tolDeg = 1.5, tolMm = 1.2) {
  const la = chartToLocal(pose, a), lb = chartToLocal(pose, b);
  const angle = lineAngleDiff(edgeBearing(pose), bearing(a, b));
  const offA = Math.abs(la.y), offB = Math.abs(lb.y);
  return { angle, offA, offB, aligned: angle <= tolDeg && offA <= tolMm && offB <= tolMm };
}

/** Distance from the center hole to the nearest line x = value (meridians) or y = value (parallels). */
export function nearestLine(value, lines) {
  let best = null;
  for (const v of lines) {
    const d = Math.abs(value - v);
    if (!best || d < best.d) best = { at: v, d };
  }
  return best;
}

/**
 * Reading on a straight-edge scale: how many miles from the scale's zero
 * (at local x = zeroX) a chart point lies along the edge.
 */
export function scaleReading(pose, point, scaleId, zeroX) {
  const s = SCALES[scaleId];
  const l = chartToLocal(pose, point);
  return mmToMiles(l.x - zeroX, s.unit, s.chart);
}

/**
 * The pose a careful pilot would use to measure a -> b: edge along the line,
 * scale zero on a, center hole on a meridian (or a parallel for near
 * north-south courses) where the line crosses one, protractor on the side
 * that makes the outer/inner numbers line up with the direction of flight.
 * meridians: x values; parallels: y values. zeroX: local x of the sectional
 * NM scale's zero.
 */
export function idealPose(a, b, { meridians = [], parallels = [], zeroX = -120 } = {}) {
  const tc = bearing(a, b);
  const rot = rotForBearing(tc);
  const useParallel = lineAngleDiff(tc, 0) <= 30;
  const dx = b.x - a.x, dy = b.y - a.y;
  const pts = [];
  if (!useParallel) {
    for (const mx of meridians) if (dx !== 0) { const t = (mx - a.x) / dx; pts.push({ t, x: mx, y: a.y + t * dy }); }
  } else {
    for (const py of parallels) if (dy !== 0) { const t = (py - a.y) / dy; pts.push({ t, x: a.x + t * dx, y: py }); }
  }
  pts.sort((p, q) => Math.abs(p.t - 0.5) - Math.abs(q.t - 0.5));
  const hole = pts[0] || { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
  return { measure: { x: a.x - zeroX * Math.cos(rad(rot)), y: a.y - zeroX * Math.sin(rad(rot)), rot }, protractor: { x: hole.x, y: hole.y, rot }, useParallel, tc };
}
