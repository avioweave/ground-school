// plunger-state.js - push-pull engine control plungers (throttle, propeller, mixture, carburetor heat): sizes, the
// in/out convention, the engine rpm the demo derives from them, captions and the Animate loops. Pure math, no
// three.js, so node tests check it without a browser. The 3D model is plunger.js; buildEngineControls (in
// engine-controls.js) lines them up.
//
// Value convention (one number per plunger, 0 .. 1): 1 = pushed fully IN (toward the panel), 0 = pulled fully OUT.
//   throttle  in = full throttle (open)       out = idle (closed)
//   prop      in = high rpm                   out = low rpm
//   mixture   in = full rich                  out = lean, all the way out = idle cutoff (the engine stops)
//   carbHeat  in = cold (carb heat off)       out = hot (carb heat on)
// Source: 14 CFR 23.779(b)(1) "Motion and effect of cockpit controls" (as it read before Amendment 23-64 of 2017;
// most trainers were certificated to it): power forward to increase thrust, propeller forward to increase rpm,
// mixture forward or upward for rich, carburetor heat forward or upward for cold. A panel plunger's "forward" is IN.
// The Pilot's Handbook of Aeronautical Knowledge (FAA-H-8083-25C, chapter 7 "Aircraft Systems") explains the
// controls: full rich, leaning, the idle cutoff that stops the engine, and the rpm drop when carburetor heat is
// applied with a fixed-pitch propeller.
//
// Knob shapes: 14 CFR 23.781(b) (same edition) gives the general shapes pilots feel for: power = a smooth round knob,
// rpm (propeller) = a fluted/scalloped knob, mixture = a round knob with points/serrations, carburetor heat or
// alternate air = a square-cornered knob. Colors (black throttle, blue propeller, red mixture) are the long-standing
// industry convention, not a Part 23 rule. Order left to right: 14 CFR 23.777(d), power, propeller, mixture; the
// carburetor heat control to the left of the throttle (or 8 inches from the mixture) when it is not on a pedestal.
//
// Sizes are TYPICAL light-trainer figures (not one type's numbers): a 1/4 inch control shaft through a 5/8 inch
// threaded panel bushing and nut, knobs about 1 1/4 to 1 1/2 inches across, about 3 inches of travel.

export const PLUNGER = Object.freeze({
  shaftDiameter: 0.00635,   // 1/4 in control shaft (typical)
  bushingDiameter: 0.016,   // 5/8 in threaded panel bushing (typical)
  bushingDepth: 0.009,      // how far the bushing stands proud of the panel face
  nutAcross: 0.0222,        // 7/8 in across the flats of the panel nut (typical)
  nutDepth: 0.005,
  holeRadius: 0.0042,       // the bushing's bore: 1 mm clear of the shaft's 3.2 mm radius
  restGap: 0.012,           // the knob's back stays 12 mm off the bushing when fully in (room for a fingertip)
  spacing: 0.07,            // center to center when arranged (typical panel spacing)
  shaftBehind: 0.03,        // shaft length still behind the panel face at full out
  labelGap: 0.008,          // placard edge above the knob's rim
});

const K = (o) => Object.freeze(o);
/**
 * The kinds. diameter/length = the knob, travel = in-to-out stroke (meters), color = hex, colorName = the convention,
 * shape = what the fingers feel (23.781 figure), label = the engraved placard, inWord/outWord = what in and out mean.
 */
export const PLUNGER_KINDS = K({
  throttle: K({ label: 'THROTTLE', colorName: 'black', color: 0x18191b, shape: 'smooth', diameter: 0.038, length: 0.026, travel: 0.08, inWord: 'full throttle', outWord: 'idle', rest: 0 }),
  prop: K({ label: 'PROP', colorName: 'blue', color: 0x1d4fa3, shape: 'scalloped', diameter: 0.035, length: 0.024, travel: 0.075, inWord: 'high rpm', outWord: 'low rpm', rest: 1 }),
  mixture: K({ label: 'MIXTURE', colorName: 'red', color: 0xb3221c, shape: 'ribbed', diameter: 0.032, length: 0.024, travel: 0.075, inWord: 'full rich', outWord: 'idle cutoff', rest: 1, lock: true }),
  carbHeat: K({ label: 'CARB HEAT', colorName: 'gray', color: 0x8d9095, shape: 'square', diameter: 0.025, length: 0.02, travel: 0.06, inWord: 'cold', outWord: 'hot', rest: 1 }),
});
export const PLUNGER_KIND_NAMES = Object.keys(PLUNGER_KINDS);
/** 14 CFR 23.777(d): left to right. Carburetor heat goes to the left of the throttle on a panel. */
export const ENGINE_ORDER = Object.freeze(['throttle', 'prop', 'mixture']);
export const ENGINE_ORDER_WITH_CARB_HEAT = Object.freeze(['carbHeat', 'throttle', 'prop', 'mixture']);

export const clamp01 = (v) => (Number.isFinite(+v) ? Math.max(0, Math.min(1, +v)) : 0);
export const kindOf = (kind) => { const k = PLUNGER_KINDS[kind]; if (!k) throw new Error(`unknown plunger kind ${JSON.stringify(kind)} (${PLUNGER_KIND_NAMES.join(', ')})`); return k; };

/** How far the knob is pulled out from its fully-in rest (meters, + = toward the pilot). */
export const plungerOut = (kind, value) => (1 - clamp01(value)) * kindOf(kind).travel;
/** The z of the knob's back face (panel face z = 0). */
export const knobBackZ = (kind, value) => PLUNGER.bushingDepth + PLUNGER.restGap + plungerOut(kind, value);

/** The plunger state record. value 1 = in. */
export function plungerState(kind, value) {
  const k = kindOf(kind), v = clamp01(value ?? k.rest);
  return { kind, value: v, pulled: 1 - v, out: (1 - v) * k.travel, outCm: (1 - v) * k.travel * 100, word: v > 0.97 ? k.inWord : v < 0.03 ? k.outWord : `${Math.round(v * 100)} % in` };
}

// ---- the engine the demo pretends to have (a made-up teaching curve, not any engine's numbers)
export const ENGINE = Object.freeze({ idleRpm: 700, fullStaticRpm: 2400, governorLow: 2100, governorHigh: 2700, fullRpmWithProp: 2700, carbHeatDrop: 100, cutoffBelow: 0.05 });
/**
 * Propeller rpm from the plungers. Mixture all the way out (idle cutoff) stops the engine; a lean mixture loses a
 * little power; carburetor heat costs about 100 rpm at full heat (PHAK ch7: the drop you see when applying it);
 * with a propeller control the governor caps the rpm between 2,100 (out) and 2,700 (in).
 */
export function engineRpm({ throttle = 0, prop = 1, mixture = 1, carbHeat = 1, hasProp = true, running = true } = {}) {
  const t = clamp01(throttle), p = clamp01(prop), m = clamp01(mixture), heat = 1 - clamp01(carbHeat);
  if (!running || m < ENGINE.cutoffBelow) return 0;
  const top = hasProp ? ENGINE.fullRpmWithProp : ENGINE.fullStaticRpm;
  let rpm = ENGINE.idleRpm + (top - ENGINE.idleRpm) * Math.pow(t, 0.9);
  if (hasProp) rpm = Math.min(rpm, ENGINE.governorLow + (ENGINE.governorHigh - ENGINE.governorLow) * p);
  if (m < 0.35) rpm *= 0.8 + 0.2 * ((m - ENGINE.cutoffBelow) / (0.35 - ENGINE.cutoffBelow));
  rpm -= ENGINE.carbHeatDrop * heat * (0.4 + 0.6 * t);
  return Math.max(0, Math.round(rpm));
}

const PLUNGER_CUTOFF = ENGINE.cutoffBelow;

/** One line: what this plunger's position does. */
export function explainPlunger(kind, value) {
  const k = kindOf(kind), v = clamp01(value ?? k.rest), pct = Math.round(v * 100);
  const inFull = v > 0.97, outFull = v < 0.03;
  switch (kind) {
    case 'throttle':
      return inFull ? 'Throttle in: full power, the propeller at full rpm.'
        : outFull ? 'Throttle out: idle, the propeller turning slowly.'
          : `Throttle ${pct} % in: push for more power, pull for less.`;
    case 'prop':
      return inFull ? 'Propeller control in: high rpm (fine pitch) for takeoff and climb.'
        : outFull ? 'Propeller control out: low rpm (coarse pitch) for cruise.'
          : `Propeller control ${pct} % in: the governor holds the rpm it sets.`;
    case 'mixture':
      return inFull ? 'Mixture in: full rich, the most fuel for the air.'
        : v < PLUNGER_CUTOFF ? 'Mixture out: idle cutoff, no fuel reaches the cylinders and the engine stops.'
          : `Mixture ${pct} % in: leaned, less fuel for the thinner air higher up.`;
    case 'carbHeat':
      return inFull ? 'Carb heat in: cold, the engine breathes filtered outside air.'
        : outFull ? 'Carb heat out: hot air melts carburetor ice; the rpm drops a little.'
          : `Carb heat ${100 - pct} % out: some heated air goes to the carburetor.`;
    default: return '';
  }
}

// ---- Animate loops: from the kind's usual setting to the other end and back, holding at each end.
// [time s, value]; smoothstep between keys.
const loop = (rest) => Object.freeze([[0, rest], [0.8, rest], [2.6, 1 - rest], [3.6, 1 - rest], [5.4, rest], [6.0, rest]]);
export const PLUNGER_SEQUENCES = Object.freeze(Object.fromEntries(PLUNGER_KIND_NAMES.map((k) => [k, loop(PLUNGER_KINDS[k].rest)])));
export const PLUNGER_SEQUENCE_LENGTH = 6.0;

/** A keyed sequence's value at time t (loops). keys: [[t, v...], ...]. Returns the values array and the loop count. */
export function sequenceAt(keys, t) {
  const L = keys[keys.length - 1][0], tt = Number.isFinite(t) ? t : 0, n = Math.floor(tt / L), u = tt - n * L;
  for (let i = 1; i < keys.length; i++) {
    if (u <= keys[i][0]) {
      const a = keys[i - 1], b = keys[i], k = b[0] > a[0] ? (u - a[0]) / (b[0] - a[0]) : 1, s = k * k * (3 - 2 * k);
      return { values: a.slice(1).map((v, j) => v + (b[j + 1] - v) * s), loop: n };
    }
  }
  return { values: keys[0].slice(1), loop: n };
}
export const plungerSequenceAt = (kind, t) => { const r = sequenceAt(PLUNGER_SEQUENCES[kindOf(kind) && kind], t); return { value: r.values[0], loop: r.loop }; };
