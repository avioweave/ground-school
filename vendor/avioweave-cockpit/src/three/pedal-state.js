// pedal-state.js - the rudder pedals' numbers and pure state math (no three.js). The 3D model is rudder-pedals.js.
//
// State: yaw -1 .. 1 (+1 = right pedal fully forward = nose right) and two toe brakes, brakeLeft / brakeRight 0 .. 1.
// Motion and effect: 14 CFR 23.779(a)(1) (as it read before Amendment 23-64 of 2017): "Rudder: right pedal forward for
// nose right". The pedals are linked, so one goes forward as the other comes back by the same amount. The Pilot's
// Handbook of Aeronautical Knowledge (FAA-H-8083-25C, chapter 6 "Flight Controls", "Rudder") explains the yaw; the
// toe brakes (the top of each pedal tips forward under the toes) brake the main wheel on their own side, so one brake
// alone turns the airplane on the ground (differential braking, Airplane Flying Handbook FAA-H-8083-3C, chapter 2
// "Ground Operations", "Taxiing"). The AvioWeave Hangar Needle's controls use rudder + = nose right, so
// controls() feeds it directly (and its nose wheel steers with the rudder).
//
// Sizes are TYPICAL light-trainer figures, not one type's: pedals about 8.5 cm wide and 15 cm tall, 32 cm apart center
// to center, about 8 cm of travel each way, toe brakes tipping about 16 degrees. Model space: x = the pilot's right,
// y = up from the floor (y = 0), z = toward the pilot from the firewall (z = 0); the pedals hang from a cross tube.

export const PEDALS = Object.freeze({
  spacing: 0.32,            // center to center
  pedalWidth: 0.085, pedalHeight: 0.15, pedalThickness: 0.008,
  travel: 0.08,             // each way, measured at the pedal's center along z
  brakeDeg: 16,             // a toe brake tips the pedal's top forward this far
  tubeY: 0.40, tubeZ: 0.13, tubeRadius: 0.014,     // the cross tube the pedal arms hang from
  armLength: 0.3, armRakeDeg: 15,                  // arms rake aft at the bottom
  plateRakeDeg: 20,                                // pedal faces lean back (top forward) at rest
  plateOffset: 0.02,                               // the pedal's hinge sits this far aft of the arm's end
  faceOffset: 0.012,                               // the tread face stands this far off the hinge line
});

export const clamp1 = (v) => (Number.isFinite(+v) ? Math.max(-1, Math.min(1, +v)) : 0);
export const clamp01 = (v) => (Number.isFinite(+v) ? Math.max(0, Math.min(1, +v)) : 0);
const DEG = Math.PI / 180;

/** The pedal face's center (on its tread) relative to the cross tube at rest, in (y, z) (meters). */
export function pedalCenterAtRest() {
  const P = PEDALS, r = P.armRakeDeg * DEG, t = P.plateRakeDeg * DEG;
  const hy = -P.armLength * Math.cos(r), hz = P.armLength * Math.sin(r) + P.plateOffset;
  return { y: hy + (P.pedalHeight / 2) * Math.cos(t) + P.faceOffset * Math.sin(t), z: hz - (P.pedalHeight / 2) * Math.sin(t) + P.faceOffset * Math.cos(t) };
}
/**
 * The arm's swing (radians, three.js sense about +x: + = the pedal swings FORWARD) that moves the pedal's center
 * `forward` meters toward the firewall.
 */
export function pedalSwingFor(forward) {
  const c = pedalCenterAtRest(), rho = Math.hypot(c.y, c.z), psi0 = Math.atan2(c.z, -c.y);
  const s = Math.max(-1, Math.min(1, Math.sin(psi0) - forward / rho));
  return psi0 - Math.asin(s);
}

/** The pedal state record. */
export function pedalState(yaw = 0, brakeLeft = 0, brakeRight = 0) {
  const y = clamp1(yaw), bl = clamp01(brakeLeft), br = clamp01(brakeRight), P = PEDALS;
  // right pedal forward for nose right: yaw + pushes the right pedal forward (toward the firewall, -z), the left aft
  const rightForward = y * P.travel, leftForward = -y * P.travel;
  return {
    yaw: y, brakeLeft: bl, brakeRight: br,
    leftForward, rightForward,                       // meters toward the firewall
    leftSwing: pedalSwingFor(leftForward), rightSwing: pedalSwingFor(rightForward),
    leftBrakeDeg: bl * P.brakeDeg, rightBrakeDeg: br * P.brakeDeg,
    rudder: y > 0.02 ? 'right' : y < -0.02 ? 'left' : 'neutral',
  };
}

/** Add the rudder to another control's surface inputs (the yoke's { elevator, aileron, rudder } shape). */
export function rudderControls(yaw, base = {}) {
  return { elevator: 0, aileron: 0, ...base, rudder: clamp1(yaw) };
}

/** One line: what the pedals and brakes do now. */
export function explainPedals({ yaw = 0, brakeLeft = 0, brakeRight = 0 } = {}, deadband = 0.05) {
  const y = clamp1(yaw), bl = clamp01(brakeLeft), br = clamp01(brakeRight), out = [];
  if (y < -deadband) out.push('Left pedal forward: the rudder swings left and the nose yaws left (on the ground the nose wheel steers left)');
  else if (y > deadband) out.push('Right pedal forward: the rudder swings right and the nose yaws right (on the ground the nose wheel steers right)');
  if (bl > deadband && br > deadband) out.push(`Both toe brakes (${Math.round(bl * 100)} / ${Math.round(br * 100)} %): both main wheels brake and the airplane slows`);
  else if (bl > deadband) out.push(`Left toe brake ${Math.round(bl * 100)} %: the left main wheel brakes, which turns the airplane left on the ground`);
  else if (br > deadband) out.push(`Right toe brake ${Math.round(br * 100)} %: the right main wheel brakes, which turns the airplane right on the ground`);
  return out.length ? out.join('. ') + '.' : 'Pedals even: the rudder lines up with the fin; brakes off.';
}

// Animate: left, center, right, center, left brake, right brake, both, release. [time s, yaw, brakeLeft, brakeRight]
export const PEDAL_SEQUENCE = Object.freeze([
  [0, 0, 0, 0], [0.6, 0, 0, 0], [2.0, -1, 0, 0], [2.8, -1, 0, 0], [4.2, 0, 0, 0], [4.6, 0, 0, 0], [6.0, 1, 0, 0], [6.8, 1, 0, 0], [8.2, 0, 0, 0],
  [8.6, 0, 0, 0], [9.6, 0, 1, 0], [10.4, 0, 1, 0], [11.2, 0, 0, 0], [11.6, 0, 0, 1], [12.6, 0, 0, 1], [13.4, 0, 0, 0], [14.4, 0, 1, 1], [15.2, 0, 1, 1], [16.0, 0, 0, 0], [16.6, 0, 0, 0],
]);
export const PEDAL_SEQUENCE_LENGTH = 16.6;
export function pedalSequenceAt(t) {
  const K = PEDAL_SEQUENCE, L = PEDAL_SEQUENCE_LENGTH, tt = Number.isFinite(t) ? t : 0, n = Math.floor(tt / L), u = tt - n * L;
  for (let i = 1; i < K.length; i++) if (u <= K[i][0]) {
    const a = K[i - 1], b = K[i], k = b[0] > a[0] ? (u - a[0]) / (b[0] - a[0]) : 1, s = k * k * (3 - 2 * k), f = (j) => a[j] + (b[j] - a[j]) * s;
    return { yaw: f(1), brakeLeft: f(2), brakeRight: f(3), loop: n };
  }
  return { yaw: 0, brakeLeft: 0, brakeRight: 0, loop: n };
}
