// trim-state.js - the elevator trim wheel's numbers and pure state math (no three.js). The 3D model is trim-wheel.js.
//
// State: trim -1 .. 1, + = nose up, - = nose down (the same sign as the AvioWeave Hangar Needle's `trim` and as the
// yoke's pitch). Motion and effect: 14 CFR 23.779(a)(2) (as it read before Amendment 23-64 of 2017), trim controls
// rotate "to produce similar rotation of the airplane about an axis parallel to the axis of the control": the wheel's
// axle runs left-right like the pitch axis, so rolling its top AFT (toward the pilot) trims nose up and rolling it
// forward trims nose down. The tab moves the OTHER way to the elevator it trims: nose-up trim puts the trim tab's
// trailing edge DOWN, which pushes the elevator's trailing edge up (Pilot's Handbook of Aeronautical Knowledge,
// FAA-H-8083-25C, chapter 6 "Flight Controls", "Trim Tabs").
// Sizes are TYPICAL light-trainer figures, not one type's: a wheel about 22 cm across and 2.5 cm wide, a little more
// than its top quarter showing through a slot in the pedestal cover, about one turn from stop to stop, and a small
// pointer beside it between NOSE DN and NOSE UP marks.

export const TRIM = Object.freeze({
  wheelDiameter: 0.22, wheelWidth: 0.025,
  exposure: 0.036,          // how far the wheel's top stands above the cover
  ridges: 36, ridgeHeight: 0.0022,
  maxDeg: 180,              // half a turn each way from neutral (about one turn stop to stop)
  slotWidth: 0.032, slotLength: 0.182,
  coverWidth: 0.12, coverLength: 0.27, coverThickness: 0.006,
  indicatorTravel: 0.04,    // the pointer moves 4 cm each way, aft for nose up
  indicatorX: -0.034,      // on the pilot's (left) side of the wheel
  tabDeg: 20,               // the Needle's trim tab travel at full trim (its LIMITS.trimTabDeg)
});

export const clamp1 = (v) => (Number.isFinite(+v) ? Math.max(-1, Math.min(1, +v)) : 0);
/** The wheel's rotation about its axle (radians, three.js sense about +x): + = top rolls aft = nose up. */
export const trimWheelAngleFor = (trim) => clamp1(trim) * TRIM.maxDeg * Math.PI / 180;
/** The pointer's z (meters, + = aft): aft for nose up. */
export const trimIndicatorFor = (trim) => clamp1(trim) * TRIM.indicatorTravel;
/** Which way the tab's trailing edge goes: nose-up trim = tab DOWN (it pushes the elevator up). */
export const trimTabDirection = (trim, deadband = 0.02) => { const t = clamp1(trim); return t > deadband ? 'down' : t < -deadband ? 'up' : 'neutral'; };

export function trimState(trim = 0) {
  const t = clamp1(trim);
  return { trim: t, wheelDeg: t * TRIM.maxDeg, wheelAngle: trimWheelAngleFor(t), indicator: trimIndicatorFor(t), tab: trimTabDirection(t), tabDownDeg: t * TRIM.tabDeg };   // tabDownDeg: + = trailing edge down (the Needle's view.tabDeg)
}

/** One line: what the trim setting does. */
export function explainTrim(trim, deadband = 0.03) {
  const t = clamp1(trim), pct = Math.round(Math.abs(t) * 100);
  if (t > deadband) return `Nose-up trim ${pct} %: the tab goes down, it holds the elevator up, so the pull on the wheel goes away.`;
  if (t < -deadband) return `Nose-down trim ${pct} %: the tab goes up, it holds the elevator down, so the push on the wheel goes away.`;
  return 'Trim neutral: the tab lines up with the elevator.';
}

// Animate: roll to full nose up, back through neutral to full nose down, back to neutral. [time s, trim]
export const TRIM_SEQUENCE = Object.freeze([[0, 0], [0.6, 0], [2.6, 1], [3.4, 1], [6.4, -1], [7.2, -1], [9.2, 0], [9.8, 0]]);
export const TRIM_SEQUENCE_LENGTH = 9.8;
export function trimSequenceAt(t) {
  const K = TRIM_SEQUENCE, L = TRIM_SEQUENCE_LENGTH, tt = Number.isFinite(t) ? t : 0, n = Math.floor(tt / L), u = tt - n * L;
  for (let i = 1; i < K.length; i++) if (u <= K[i][0]) { const [t0, v0] = K[i - 1], [t1, v1] = K[i], k = t1 > t0 ? (u - t0) / (t1 - t0) : 1, s = k * k * (3 - 2 * k); return { trim: v0 + (v1 - v0) * s, loop: n }; }
  return { trim: 0, loop: n };
}
