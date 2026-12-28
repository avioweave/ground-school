// The math behind the on-screen manual flight computer: the calculator side
// (two log scales, one turning) and the wind side (a turning azimuth disc with
// a grommet over a sliding card of speed arcs and wind-correction lines).
// Pure functions, no DOM, unit tested against computed wind triangles.

export const wrap360 = (d) => ((d % 360) + 360) % 360;
const rad = (d) => (d * Math.PI) / 180;
const deg = (r) => (r * 180) / Math.PI;
/** Smallest difference between two directions, 0-180. */
export const angleError = (a, b) => Math.abs(wrap360(a - b + 180) - 180);

// ---------------- the wind triangle ----------------
/**
 * Solve the wind triangle. tc = true course, tas = true airspeed, wd = the
 * direction the wind blows FROM (true), ws = wind speed (same units as tas).
 * Returns { wca, th, gs }: wind correction angle (+ right, - left), true
 * heading and ground speed; null when the wind is too strong to hold course.
 */
export function windTriangle({ tc, tas, wd, ws }) {
  const rel = rad(wd - tc);
  const s = (ws * Math.sin(rel)) / tas;
  if (Math.abs(s) > 1) return null;
  const wca = deg(Math.asin(s));
  const gs = tas * Math.cos(rad(wca)) - ws * Math.cos(rel);
  return { wca, th: wrap360(tc + wca), gs };
}

/** The other way round, by adding vectors: fly heading th at tas in a wind; where do you go, how fast? */
export function groundTrack({ th, tas, wd, ws }) {
  // East and north components; the wind blows toward wd + 180.
  const e = tas * Math.sin(rad(th)) + ws * Math.sin(rad(wd + 180));
  const n = tas * Math.cos(rad(th)) + ws * Math.cos(rad(wd + 180));
  return { track: wrap360(deg(Math.atan2(e, n))), gs: Math.hypot(e, n) };
}

// ---------------- the wind side ----------------
// State: { az, slide, dot }
//   az    = the azimuth (compass rose) value under the TRUE INDEX at the top
//   slide = the speed arc under the grommet (the center of the disc)
//   dot   = null, or { angle, h }: a pencil dot on the disc, marked h knots
//           straight above the grommet while `angle` was under the TRUE INDEX
// The card's arcs are circles around a point O far below the grommet (speed =
// distance from O) and its correction lines are rays from O (angle = WCA).
// Positions are in knots, x to the right, y up, grommet at (0, 0).

/** Where the dot is now, relative to the grommet. */
export function dotPosition(state) {
  if (!state.dot) return null;
  const a = rad(state.dot.angle - state.az); // the rose turns with az; numbers go clockwise
  return { x: state.dot.h * Math.sin(a), y: state.dot.h * Math.cos(a) };
}

/** Speed arc and correction line under a point (relative to the grommet). */
export function cardAt(state, p) {
  const yO = p.y + state.slide; // distance above O
  return { speed: Math.hypot(p.x, yO), angle: deg(Math.atan2(p.x, yO)) };
}

/** What the wind side shows: speed under the grommet, and the arc and line under the dot. */
export function windSideReadout(state) {
  const p = dotPosition(state);
  const under = p ? cardAt(state, p) : null;
  return { grommet: state.slide, dotSpeed: under ? under.speed : null, dotAngle: under ? under.angle : null };
}

/** The finished setting for a problem (wind-up method): course under the index, dot on the TAS arc. */
export function solvedWindSide({ tc, tas, wd, ws }) {
  const t = windTriangle({ tc, tas, wd, ws });
  return { az: wrap360(tc), slide: t.gs, dot: { angle: wrap360(wd), h: ws } };
}

// ---------------- the calculator side ----------------
// Both scales are one log decade around the circle, 10 at the top, numbers
// increasing clockwise. The inner disc turns by `rot` degrees (clockwise).

/** Angle (0-360, clockwise from the top) of a number on either scale. */
export function scaleAngle(v) {
  const m = Math.log10(v);
  return 360 * (m - Math.floor(m));
}
/** The two-digit reading (10 to 100) of an angle on a scale. */
export const angleToReading = (a) => 10 * 10 ** (wrap360(a) / 360);

/** Outer-scale reading over inner value u when the inner disc is turned by rot. */
export function outerOver(rot, u) {
  return angleToReading(scaleAngle(u) + rot);
}

/** The turn that puts inner value `inner` (default the 60 speed index) under outer value `outer`. */
export function rotFor(outer, inner = 60) {
  return wrap360(scaleAngle(outer) - scaleAngle(inner));
}

/** Put a 10-100 reading into the decade nearest an expected size (the computer gives digits, you place the decimal). */
export function placeDecimal(reading, expected) {
  let best = reading, err = Infinity;
  for (let p = -3; p <= 3; p++) {
    const v = reading * 10 ** p;
    const e = Math.abs(Math.log10(v / expected));
    if (e < err) { err = e; best = v; }
  }
  return best;
}

/** Relative error of a reading in percent (both positive). */
export const pctError = (got, want) => (Math.abs(got - want) / Math.abs(want)) * 100;

/** Read a typed number leniently: "1:15" = 75 minutes when minutes are asked, "4,500", "R7" / "L7". */
export function parseNumber(s, { clock = false, side = false } = {}) {
  let t = String(s ?? '').trim().toUpperCase().replace(/,/g, '').replace(/\s+/g, '');
  if (!t) return NaN;
  if (clock) {
    const m = t.match(/^(\d+):(\d{1,2})$/);
    if (m) return Number(m[1]) * 60 + Number(m[2]);
  }
  if (side) {
    const m = t.match(/^([LR])(\d+(?:\.\d+)?)$/) || t.match(/^(\d+(?:\.\d+)?)([LR])$/);
    if (m) { const n = Number(/\d/.test(m[1]) ? m[1] : m[2]); const lr = /[LR]/.test(m[1]) ? m[1] : m[2]; return lr === 'L' ? -n : n; }
  }
  t = t.replace(/(KTS?|KNOTS?|NM|MIN|GAL|°)$/, '');
  if (!/^[+-]?\d*\.?\d+$/.test(t)) return NaN;
  return Number(t);
}
