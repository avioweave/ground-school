// nav.js - small, pure navigation math shared by the compass, heading, VOR, HSI and PFD gauges (and handy for a
// simulator feeding them). No drawing, no DOM: unit tested on its own.

const num = (v, f = 0) => (Number.isFinite(v) ? v : f);
export const wrap360 = (deg) => ((num(deg) % 360) + 360) % 360;
export const angleDiff = (a, b) => ((num(a) - num(b) + 540) % 360) - 180;   // a - b, -180..180
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

// ---- VOR / course deviation indicator
// course: the course set with the OBS/CRS knob; bearing: magnetic bearing FROM the airplane TO the station
// (null = no signal). fullScale: degrees off course for a needle all the way over (10 for a VOR).
// Returns { needle: -1..1 (+ = needle right = the course is to your right, fly right), toFrom: 'TO' | 'FROM' | null,
//           degrees: signed degrees off course }.
export function cdi(course, bearing, fullScale = 10) {
  if (!Number.isFinite(bearing) || !Number.isFinite(course)) return { needle: 0, toFrom: null, degrees: 0 };
  const off = angleDiff(bearing, course);                  // station to the right of the course -> +
  const to = Math.abs(off) <= 90;
  const degrees = to ? off : -angleDiff(bearing + 180, course);
  return { needle: clamp(degrees / fullScale, -1, 1), toFrom: to ? 'TO' : 'FROM', degrees };
}

// ---- the heading indicator (directional gyro)
// It is a free gyro: it does not know where north is. state.dgError = how far its card is off (degrees); the pilot
// turns the align knob until it matches the magnetic compass.
export const headingIndicatorReading = (state = {}) => wrap360(num(state.heading) + num(state.dgError));

// Drift of a free gyro: degrees per minute it wanders (precession, plus the Earth turning under it). Real ones may
// drift a few degrees in 15 minutes, which is why the FAA handbooks say to check it about every 15 minutes.
export const driftGyro = (dgError, minutes, ratePerMinute = 0.25) => num(dgError) + minutes * ratePerMinute;

// ---- the magnetic compass
// A deviation card lists, for headings every 30 degrees, what the compass shows ("STEER") when the airplane flies a
// magnetic heading ("FOR"). table = { 0: 2, 30: 1, ... } = degrees to ADD to the magnetic heading. Linear in
// between, as pilots read it.
export const DEFAULT_DEVIATION = { 0: 2, 30: 3, 60: 2, 90: 0, 120: -2, 150: -3, 180: -2, 210: -1, 240: 1, 270: 2, 300: 3, 330: 2 };

export function compassDeviation(heading, table = DEFAULT_DEVIATION) {
  const keys = Object.keys(table).map(Number).filter(Number.isFinite).sort((a, b) => a - b);
  if (!keys.length) return 0;
  const h = wrap360(heading);
  let lo = keys[keys.length - 1], hi = keys[0];
  for (let i = 0; i < keys.length; i++) {
    if (keys[i] <= h) lo = keys[i];
    if (keys[i] > h) { hi = keys[i]; break; }
    if (i === keys.length - 1) hi = keys[0];
  }
  const span = wrap360(hi - lo) || 360, t = wrap360(h - lo) / span;
  return table[lo] + (table[hi] - table[lo]) * t;
}

// What a magnetic compass shows, before its fluid damps it (a simulator should smooth this over a second or two).
//   heading: magnetic heading; bank: degrees, + = right; acceleration: knots per second, + = speeding up;
//   electrical: 0..1, how much of the airplane's own magnetism is "on" compared with the day the card was made
//     (the card is made with the engine running and the radios on, so 1 = card exact; engine and radios off on
//     the ramp = a smaller value and the reading is off by part of the card's correction);
//   latitude: degrees north (turning errors grow toward the poles; negative = southern hemisphere).
// Turning error (PHAK ch8): in turns near north the compass falls behind the turn (stop the turn early), near south
// it runs ahead (let it pass). Acceleration error on east/west headings: ANDS, Accelerate North, Decelerate South.
export function compassReading({ heading = 0, bank = 0, acceleration = 0, electrical = 1, latitude = 40, table = DEFAULT_DEVIATION } = {}) {
  const h = wrap360(heading), rad = (h * Math.PI) / 180;
  const dip = clamp(num(latitude), -80, 80) / 40;              // 1 at 40 degrees north
  const turnError = clamp(-1.6 * dip * clamp(num(bank), -45, 45) * Math.cos(rad), -40, 40);
  const accelError = clamp(-6 * dip * num(acceleration) * Math.sin(rad), -20, 20);
  const deviation = compassDeviation(h, table) * clamp(num(electrical, 1), 0, 1.5);
  return wrap360(h + deviation + turnError + accelError);
}

// ---- small helpers for maps
// Bearing (degrees, 0 = north/up) and distance from point a to point b, both { x: east, y: north } in the same unit.
export function bearingTo(a, b) {
  const dx = num(b.x) - num(a.x), dy = num(b.y) - num(a.y);
  return { bearing: wrap360((Math.atan2(dx, dy) * 180) / Math.PI), distance: Math.hypot(dx, dy) };
}
