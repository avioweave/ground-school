// yoke-state.js - the control wheel's numbers and pure state math (no three.js), so node tests can check the sign
// conventions without a browser. The 3D model (yoke.js) and the demo use these.
//
// Axes and signs, the same as a pilot feels them:
//   pitch -1 .. 1   +1 = pulled fully back (toward the pilot) = nose up,  -1 = pushed fully forward = nose down
//   roll  -1 .. 1   +1 = turned fully right (clockwise as the pilot sees it) = roll right,  -1 = left
// Airplane surfaces (the AvioWeave Hangar Needle's controls use the same signs):
//   elevator = pitch: pulled back -> elevator trailing edge UP -> tail pushed down -> nose up
//   aileron  = roll:  turned left -> LEFT aileron UP, RIGHT aileron DOWN -> left wing drops -> roll left
// Model space (meters): x = the pilot's right, y = up, z = toward the pilot (aft). The panel face is the plane z = 0;
// columnBase (0, 0, 0) is where the column's center line meets the panel face.
//
// Sizes and travel: typical light-trainer figures, not any one type's numbers. The FAA Airplane Flying Handbook
// (FAA-H-8083-3C, chapter 2 "Ground Operations" and chapter 3 "Basic Flight Maneuvers") and the Pilot's Handbook of
// Aeronautical Knowledge (FAA-H-8083-25C, chapter 6 "Flight Controls") describe the motions (pull = nose up, turn the
// wheel = bank) but give no dimensions; the sizes below are common measurements of two-seat and four-seat trainer
// control wheels (a 15 inch wheel, a 1 1/4 inch column tube, about 6 inches of column travel, a quarter turn of
// wheel each way).

export const YOKE = Object.freeze({
  wheelWidth: 0.38,        // outer edge to outer edge across the two grips (15 in)
  gripHeight: 0.125,       // how far each grip rises above the hub's center line
  gripThickness: 0.034,    // the grip's thickest cross-section (a hand closes around it)
  hubWidth: 0.13, hubHeight: 0.075, hubDepth: 0.06,
  columnDiameter: 0.032,   // the control column tube (1 1/4 in)
  neutralExtension: 0.24,  // panel face -> hub front face with the wheel centered
  travelAft: 0.09,         // pulled fully back: 9 cm toward the pilot from neutral
  travelForward: 0.07,     // pushed fully forward: 7 cm toward the panel from neutral (16 cm in all)
  rollDeg: 90,             // the wheel turns a quarter turn each way
  collarRadius: 0.045,     // the panel bezel ring around the column hole
  collarDepth: 0.025,      // how far the bezel stands proud of the panel face
  collarHole: 0.022,       // the bezel's hole radius (the rubber boot fills the gap)
  bootLip: 0.0165,         // the boot's lip radius around the column: 0.5 mm clear of the 16 mm tube radius
});

export const clamp1 = (v) => (Number.isFinite(+v) ? Math.max(-1, Math.min(1, +v)) : 0);

/** The column's offset along z (meters, + = toward the pilot) for a pitch input. */
export const travelFor = (pitch) => { const p = clamp1(pitch); return p >= 0 ? p * YOKE.travelAft : p * YOKE.travelForward; };
/** The wheel's rotation about the column (radians, three.js sense about +z). Roll right = clockwise for the pilot = negative. */
export const wheelAngleFor = (roll) => -clamp1(roll) * YOKE.rollDeg * Math.PI / 180;

/** The full yoke state record (what `yoke.state` returns). */
export function yokeState(pitch = 0, roll = 0) {
  const p = clamp1(pitch), r = clamp1(roll);
  return { pitch: p, roll: r, travel: travelFor(p), rollDeg: r * YOKE.rollDeg, wheelAngle: wheelAngleFor(r) };
}

/**
 * Cockpit inputs -> airplane control-surface inputs (-1 .. 1), the shape the Hangar models' update({ controls }) takes.
 * `yaw` belongs to rudder pedals (a later sibling of the yoke, same API shape); without them the rudder stays 0.
 */
export function surfaceControls({ pitch = 0, roll = 0, yaw = 0 } = {}) {
  return { elevator: clamp1(pitch), aileron: clamp1(roll), rudder: clamp1(yaw) };
}

/** Which way each surface's trailing edge goes: 'up', 'down' or 'neutral'. */
export function surfaceDirections({ pitch = 0, roll = 0 } = {}, deadband = 0.02) {
  const dir = (v) => (v > deadband ? 'up' : v < -deadband ? 'down' : 'neutral');
  const p = clamp1(pitch), r = clamp1(roll);
  // roll left (r < 0) raises the LEFT aileron; roll right raises the RIGHT one
  return { elevator: dir(p), aileronLeft: dir(-r), aileronRight: dir(r) };
}

/** A one-line caption of what the controls are doing now. */
export function explainControls({ pitch = 0, roll = 0 } = {}, deadband = 0.05) {
  const p = clamp1(pitch), r = clamp1(roll), out = [];
  if (p > deadband) out.push('Pulling back raises the elevator: the nose pitches up');
  else if (p < -deadband) out.push('Pushing forward lowers the elevator: the nose pitches down');
  if (r < -deadband) out.push('Turning left raises the left aileron and lowers the right: the airplane rolls left');
  else if (r > deadband) out.push('Turning right raises the right aileron and lowers the left: the airplane rolls right');
  return out.length ? out.join('. ') + '.' : 'Centered: the elevator and ailerons line up with the tail and the wings.';
}

// The demo's Animate loop: pull back -> center -> push forward -> center -> roll left -> center -> roll right -> center.
// [time s, pitch, roll]; between keys the wheel eases (smoothstep).
export const YOKE_SEQUENCE = Object.freeze([
  [0, 0, 0], [1.6, 1, 0], [2.4, 1, 0], [3.8, 0, 0], [4.4, 0, 0], [6.0, -1, 0], [6.8, -1, 0], [8.2, 0, 0],
  [8.8, 0, 0], [10.4, 0, -1], [11.2, 0, -1], [12.6, 0, 0], [13.2, 0, 0], [14.8, 0, 1], [15.6, 0, 1], [17.0, 0, 0], [17.6, 0, 0],
]);
export const YOKE_SEQUENCE_LENGTH = YOKE_SEQUENCE[YOKE_SEQUENCE.length - 1][0];

/** Where the Animate loop is at time t (seconds, loops forever): { pitch, roll, loop }. */
export function yokeSequenceAt(t) {
  const L = YOKE_SEQUENCE_LENGTH, tt = Number.isFinite(t) ? t : 0;
  const loop = Math.floor(tt / L), u = tt - loop * L;
  for (let i = 1; i < YOKE_SEQUENCE.length; i++) {
    const [t1, p1, r1] = YOKE_SEQUENCE[i];
    if (u <= t1) {
      const [t0, p0, r0] = YOKE_SEQUENCE[i - 1];
      const k = t1 > t0 ? (u - t0) / (t1 - t0) : 1, s = k * k * (3 - 2 * k);
      return { pitch: p0 + (p1 - p0) * s, roll: r0 + (r1 - r0) * s, loop };
    }
  }
  return { pitch: 0, roll: 0, loop };
}
