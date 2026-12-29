// plane3d-parts.js - which meshes of the AvioWeave Hangar's Needle model (vendor/avioweave-hangar) make up each part a
// course can name. Pure data and pure functions (no three.js), so node tests can check that every part id resolves.
//
// Needle, as the hangar builds it (the facts every course caption must match; test/plane3d.test.mjs lists them):
export const NEEDLE_FACTS = {
  wing: 'low',                 // the wings sit below the cabin; the fuselage separates the left and right wing
  struts: false,               // cantilever wing: no brace struts
  gear: 'retractable tricycle', // two main wheels + a steerable nosewheel, folding up into wheel wells
  wheelFairings: true,         // small fairings on the wheels, which retract with them
  canopy: 'sliding',           // a bubble canopy that slides back; no cabin side doors
  doors: false,
  frontSeats: 'two side by side', // plus a rear bench
  tail: 'conventional',        // fixed horizontal stabilizer with an elevator (not a stabilator), fin and rudder
  trimTab: 'left elevator',
  propeller: 'two-blade',
  engineControls: false,       // the cabin has no throttle, mixture or carburetor heat knobs modeled (courses show the
                               // avioweave-cockpit plungers as a separate 3D part beside the airplane: spec.cockpit)
  rudderPedals: false,         // not modeled in the cabin (the cockpit library's pedals are shown as a separate part)
  trimWheel: false,            // likewise; the trim tab on the elevator is modeled
  flapSwitch: false,           // likewise
  controlWheels: 'static',     // two control wheels in the cabin, not animated (they do not follow the controls)
};

/**
 * Part id -> how to find its meshes in Needle's high level. Each entry is a list of selectors:
 *   'name'                    every mesh whose own name (or an ancestor's name) is exactly `name`
 *   { name, where }           the same, only meshes in a region: 'wing' | 'hstab' | 'vstab' (the de-ice boots are
 *                             one name for all five leading-edge boots)
 *   { name, clip }            a part of one big mesh, cut by a station: { z: '<' | '>', at: metres } (the fuselage
 *                             mesh runs from the spinner to the tail, so the engine cowling is its front part)
 *   { parent, unnamed: true } unnamed meshes directly under the named group
 * Model frame: nose toward -z, up +y, right wing +x, metres.
 */
export const NOSE_END = -2.735;   // the engine cowling's aft edge (hangar livery-uv.js NOSE_END)
export const PART_MESHES = {
  fuselage: [{ name: 'fuselage', clip: { z: '>', at: NOSE_END } }, 'canopy-frame', 'windscreen-bow', 'canopy-bow', 'canopy-sill', 'canopy-rail'],
  wing: ['wing-left', 'wing-right', 'wingtip-left', 'wingtip-right', 'flap-left', 'flap-right', 'aileron-left', 'aileron-right', { name: 'deice-boot', where: 'wing' }],
  empennage: ['stabilizer', 'elevator', 'trim-tab', 'fin', 'rudder', { name: 'deice-boot', where: 'hstab' }, { name: 'deice-boot', where: 'vstab' }],
  hstab: ['stabilizer', { name: 'deice-boot', where: 'hstab' }],
  vstab: ['fin', { name: 'deice-boot', where: 'vstab' }],
  gear: ['strut-left', 'strut-right', 'wheel-left', 'wheel-right', 'fairing-left', 'fairing-right', 'axle', 'leg-door', 'strut-nose', 'nose-steer'],
  nosewheel: ['nose-steer'],
  powerplant: [{ name: 'fuselage', clip: { z: '<', at: NOSE_END } }, 'cowl-lip', 'cowl-inlet', 'cowl-inlet-lip', 'cowl-flap', 'cowl-exit', 'propeller', 'spinner'],
  propeller: ['propeller', 'spinner'],
  aileron: ['aileron-left', 'aileron-right'],
  elevator: ['elevator'],
  rudder: ['rudder'],
  flaps: ['flap-left', 'flap-right'],
  trimtab: ['trim-tab'],
  canopy: ['canopy-glass', 'windscreen'],
  cabin: ['seats', 'instrument-panel', 'panel-face', 'glareshield'],
  'control-wheel': [{ parent: 'cabin', unnamed: true }],
};

/** Parts a course might name that Needle does not have, with the plain sentence to say instead of drawing a fake. */
export const NOT_ON_NEEDLE = {
  'wing-strut': 'This trainer has a low cantilever wing with no strut; many high-wing trainers brace each wing with a strut.',
  'fixed-gear': 'This trainer has retractable gear that folds up in flight; many trainers have fixed gear that stays down.',
  'wheel-pants': 'Fixed-gear trainers often have streamlined wheel fairings; this trainer has small fairings that fold up with the wheels.',
  tailwheel: 'This trainer has tricycle gear (a nosewheel); conventional gear has a small wheel at the tail instead.',
  'cabin-door': 'This trainer has a sliding canopy; many trainers have a door on each side of the cabin.',
  stabilator: 'This trainer has a fixed horizontal stabilizer with an elevator; some airplanes pivot the whole tail (a stabilator).',
  'rudder-pedals': 'This trainer\'s cabin has no rudder pedals modeled; the pedals are shown as a cockpit part beside it.',
  throttle: 'This trainer\'s cabin has no engine knobs modeled; they are shown as a cockpit part beside it.',
  mixture: 'This trainer\'s cabin has no engine knobs modeled; they are shown as a cockpit part beside it.',
  'carb-heat': 'This trainer\'s cabin has no engine knobs modeled; they are shown as a cockpit part beside it.',
  'trim-wheel': 'This trainer\'s cabin has no trim wheel modeled; it is shown as a cockpit part beside the trim tab it moves.',
  'flap-switch': 'This trainer\'s cabin has no flap switch modeled; it is shown as a cockpit part beside the wings.',
  'control-wheel-motion': 'The control wheels in this trainer\'s cabin do not move yet; the surfaces they move are shown instead.',
};

/** Region of a de-ice boot from its world box center/size (model at rest). */
export function regionOf(center, size) {
  if (center.z < 1) return 'wing';
  return size.x > 0.5 ? 'hstab' : 'vstab';
}

/**
 * Resolve a part id against a list of mesh records [{ names: [own, ...ancestors], center, size, parentName, named }].
 * Returns [{ index, clip }] (index into the list). Pure, so node tests and the browser share it.
 */
export function resolvePart(partId, meshes) {
  const sel = PART_MESHES[partId];
  if (!sel) throw new Error('unknown part id ' + partId);
  const out = [], seen = new Set();
  const add = (i, clip = null) => { const k = i + (clip ? JSON.stringify(clip) : ''); if (!seen.has(k)) { seen.add(k); out.push({ index: i, clip }); } };
  for (const s of sel) {
    const o = typeof s === 'string' ? { name: s } : s;
    meshes.forEach((m, i) => {
      if (o.parent) { if (o.unnamed && !m.named && m.parentName === o.parent) add(i); return; }
      if (!m.names.includes(o.name)) return;
      if (o.where && regionOf(m.center, m.size) !== o.where) return;
      add(i, o.clip || null);
    });
  }
  return out;
}

/** Center of gravity used for the axes (hangar balance.js cg({ occupants: 1, fuel: 'full' }) is computed at load). */
export const AXIS_IDS = ['longitudinal', 'lateral', 'vertical'];
