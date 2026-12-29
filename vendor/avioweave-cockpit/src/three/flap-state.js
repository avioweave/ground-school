// flap-state.js - the wing flap control's numbers and pure state math (no three.js): the electric flap switch with its
// airfoil-shaped tab (UP / center hold / DOWN) and position indicator, and the manual floor lever with detents. The
// 3D model is flap-control.js.
//
// Positions: 0 (up), 10, 20 and 30 degrees (full), the marks on a typical light trainer's flap indicator.
// Motion and effect: 14 CFR 23.779(a)(2) (as it read before Amendment 23-64 of 2017): "forward or up for flaps up;
// rearward or down for flaps down" - the switch's tab goes UP for flaps up, DOWN for flaps down. The knob is
// airfoil-shaped, as 14 CFR 23.781(a)'s figure asks for the flap control, so a hand finds it by feel. Placement:
// 23.777(f) puts the flap control centrally or to the right of the throttle. A manual floor lever is pulled UP one
// notch at a time for more flap (a button in its end releases the detent); that is how such levers work, which the
// rule's "rearward" fits as the handle swings up and back toward the pilot's hand.
// The Pilot's Handbook of Aeronautical Knowledge (FAA-H-8083-25C, chapter 6 "Flight Controls", "Flaps") explains
// what flaps do: more lift and more drag, a steeper approach at a slower speed.
//
// Sizes and speeds are TYPICAL light-trainer figures, not one type's: an electric flap motor runs 0 -> 30 degrees in
// about 8 seconds; the switch tab is about 2.5 cm across; a floor lever handle is about 30 cm long and swings about
// 40 degrees.

export const FLAP = Object.freeze({
  positions: Object.freeze([0, 10, 20, 30]),
  maxDeg: 30,
  motorDegPerSec: 3.75,     // electric: 0 -> 30 in 8 s (typical)
  handDegPerSec: 30,        // how fast a hand moves the manual lever between notches in the demo
  // switch
  switchTiltDeg: 18,        // how far the tab tips up or down from center
  bezelWidth: 0.032, bezelHeight: 0.072, bezelDepth: 0.003,
  slotWidth: 0.0085, slotLength: 0.03,
  pivotBehind: 0.016,       // the tab's pivot sits 16 mm behind the panel face
  stemThickness: 0.004, stemReach: 0.03,     // the stem from the pivot to the tab
  tabSpan: 0.026, tabChord: 0.024, tabThickness: 0.0096,
  indicatorLength: 0.048,   // pointer travel on the indicator scale, 0 at the top, 30 at the bottom
  indicatorX: 0.036,
  // lever
  leverLength: 0.32, leverRatio: 4 / 3,  // lever angle = flap degrees x 4/3 (0 .. 40 degrees)
  leverTubeRadius: 0.0095, gripRadius: 0.0125, gripLength: 0.1,
  pivotHeight: 0.032,       // the lever's pivot above the floor cover
  coverThickness: 0.003,
});

export const clampDeg = (d) => (Number.isFinite(+d) ? Math.max(0, Math.min(FLAP.maxDeg, +d)) : 0);
/** The nearest marked position (detent). */
export const nearestDetent = (deg) => FLAP.positions.reduce((a, b) => (Math.abs(b - deg) < Math.abs(a - deg) ? b : a), 0);
/** The next position up (-1) or down (+1) from deg. */
export function nextDetent(deg, dir) {
  const d = clampDeg(deg);
  if (dir > 0) return FLAP.positions.find((p) => p > d + 0.01) ?? FLAP.maxDeg;
  return [...FLAP.positions].reverse().find((p) => p < d - 0.01) ?? 0;
}
/** The switch tab's tilt (degrees, + = tipped UP) for a command: -1 = UP, 0 = center (hold), +1 = DOWN. */
export const switchTiltFor = (command) => (command > 0 ? -FLAP.switchTiltDeg : command < 0 ? FLAP.switchTiltDeg : 0);
/** The floor lever's angle above its rest (degrees) for a flap angle. */
export const leverAngleFor = (deg) => clampDeg(deg) * FLAP.leverRatio;
/** The indicator pointer's height from the scale's center (meters): 0 at the top, 30 at the bottom. */
export const indicatorOffsetFor = (deg) => FLAP.indicatorLength / 2 - (clampDeg(deg) / FLAP.maxDeg) * FLAP.indicatorLength;

/**
 * The state record. style 'switch' | 'lever'; deg = where the flaps are (what the indicator shows); target = where
 * they are going (null = the switch runs until released or the end stop); command = the switch position.
 */
export function flapState({ style = 'switch', deg = 0, target = null, command = 0 } = {}) {
  const d = clampDeg(deg), t = target == null ? null : clampDeg(target);
  const c = style === 'switch' ? Math.sign(command || 0) : 0;
  return { style: style === 'lever' ? 'lever' : 'switch', deg: d, target: t, command: c, notch: nearestDetent(d), atNotch: Math.abs(nearestDetent(d) - d) < 0.05,
    switchTilt: switchTiltFor(c), leverDeg: leverAngleFor(d), indicator: indicatorOffsetFor(d), flaps: d / FLAP.maxDeg };
}

/**
 * Advance the flaps by dt seconds. Switch: with a target the switch is held toward it and returns to center (hold)
 * on arrival (a preselect, as a pilot does it); without one it runs while held (command) until an end stop.
 * Lever: the hand moves it toward the target notch (a lever always rests in a detent).
 */
export function stepFlaps(s, dt) {
  const st = flapState(s), step = Math.max(0, Number.isFinite(dt) ? dt : 0);
  if (st.style === 'lever') {
    const goal = nearestDetent(st.target ?? st.deg), max = FLAP.handDegPerSec * step;
    const deg = st.deg + Math.max(-max, Math.min(max, goal - st.deg));
    return flapState({ style: 'lever', deg, target: Math.abs(goal - deg) < 1e-6 ? null : goal });
  }
  let command = st.command;
  if (st.target != null) command = Math.abs(st.target - st.deg) < 1e-6 ? 0 : Math.sign(st.target - st.deg);
  let deg = st.deg + command * FLAP.motorDegPerSec * step;
  if (st.target != null && (command > 0 ? deg >= st.target : deg <= st.target)) { deg = st.target; command = 0; }
  deg = clampDeg(deg);
  return flapState({ style: 'switch', deg, target: st.target != null && command !== 0 ? st.target : null, command });
}

const WHAT = {
  0: 'Flaps up (0\u00b0): the wing\u2019s clean shape for cruise.',
  10: 'Flaps 10\u00b0: a little more lift, for some takeoffs and the start of an approach.',
  20: 'Flaps 20\u00b0: more lift and more drag, a steeper approach at a slower speed.',
  30: 'Flaps 30\u00b0 (full): the most drag, for a steep, slow final approach and landing.',
};
/** One line: what the flap control and the flaps are doing. */
export function explainFlaps(s) {
  const st = flapState(s), d = Math.round(st.deg);
  if (st.style === 'switch' && st.command > 0) return `Flap switch DOWN: the flaps run down, ${d}\u00b0 now.`;
  if (st.style === 'switch' && st.command < 0) return `Flap switch UP: the flaps run up, ${d}\u00b0 now.`;
  if (st.style === 'lever' && st.target != null) return `Flap lever moving to ${st.target}\u00b0: ${d}\u00b0 now.`;
  if (st.atNotch) return WHAT[st.notch];
  return `Flaps ${d}\u00b0: the switch is centered, so they hold between the marks.`;
}

// Animate: down a notch at a time to full, then all the way up. [time s, target degrees]
export const FLAP_SEQUENCE = Object.freeze([[0, 0], [0.6, 10], [4.4, 20], [8.2, 30], [12.0, 0], [21.0, 0]]);
export const FLAP_SEQUENCE_LENGTH = 21.0;
/** The target the Animate loop asks for at time t (a step function: the motor or the hand does the moving). */
export function flapSequenceTarget(t) {
  const L = FLAP_SEQUENCE_LENGTH, tt = Number.isFinite(t) ? t : 0, n = Math.floor(tt / L), u = tt - n * L;
  let target = 0;
  for (const [k, d] of FLAP_SEQUENCE) if (u >= k) target = d;
  return { target, loop: n };
}
