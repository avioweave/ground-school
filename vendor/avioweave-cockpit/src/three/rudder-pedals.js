// rudder-pedals.js - a pair of rudder pedals with toe brakes as a three.js model, part of the AvioWeave Cockpit's
// modular 3D controls.
//
//   import { buildRudderPedals } from '@lewismoten/avioweave-cockpit/three/rudder-pedals';
//   const pedals = buildRudderPedals(THREE);
//   pedals.set({ yaw: -0.5, brakeLeft: 0.7 });   // left pedal forward (nose left), left toe brake on
//   needle.update({ controls: pedals.controls(yoke.controls()) });   // adds the rudder to the yoke's controls
//
// Model space (meters): x = the pilot's right, y = up from the floor (y = 0), z = toward the pilot from the firewall
// (z = 0); the pair is centered on x = 0. Two arms hang from a cross tube on brackets off the firewall; each arm swings
// fore and aft (linked: one forward, the other back), and each pedal face tips on its own bottom hinge for its toe
// brake, pushing a small brake cylinder. Sizes, signs and sources: pedal-state.js.
import { PEDALS, pedalState, rudderControls, explainPedals } from './pedal-state.js';
import { PART_LEVELS, surfaceNormals, extrude, roundedRect, cylX, mesh, anchor, lodSwitch, levelGroups, disposePart } from './part-kit.js';

export { PEDALS, pedalState, pedalSwingFor, pedalCenterAtRest, rudderControls, explainPedals, pedalSequenceAt, PEDAL_SEQUENCE, PEDAL_SEQUENCE_LENGTH } from './pedal-state.js';

export const PEDAL_LEVELS = PART_LEVELS;
export const PEDAL_LOD_DISTANCE = { medium: 1.6, low: 4 };
const DETAIL = { high: { radial: 24, curve: 6, bevel: 2, ridges: 7 }, medium: { radial: 12, curve: 3, bevel: 1, ridges: 4 }, low: { radial: 6, curve: 1, bevel: 0, ridges: 0 } };
const DEG = Math.PI / 180;

function makeMaterials(THREE) {
  const { grain, fine } = surfaceNormals(THREE);
  const M = {
    pedal: new THREE.MeshStandardMaterial({ color: 0x34373c, roughness: 0.45, metalness: 0.7, normalMap: fine, normalScale: new THREE.Vector2(0.25, 0.25), name: 'pedal-plate' }),
    tread: new THREE.MeshStandardMaterial({ color: 0x141414, roughness: 0.9, metalness: 0, normalMap: grain, normalScale: new THREE.Vector2(0.6, 0.6), name: 'pedal-tread' }),
    arm: new THREE.MeshStandardMaterial({ color: 0x55595f, roughness: 0.5, metalness: 0.6, name: 'pedal-arm' }),
    tube: new THREE.MeshStandardMaterial({ color: 0x6d7177, roughness: 0.4, metalness: 0.85, normalMap: fine, normalScale: new THREE.Vector2(0.15, 0.15), name: 'pedal-tube' }),
    cylinder: new THREE.MeshStandardMaterial({ color: 0xa0a4a9, roughness: 0.3, metalness: 1, name: 'brake-cylinder' }),
    rod: new THREE.MeshStandardMaterial({ color: 0xd7dadf, roughness: 0.15, metalness: 1, name: 'brake-rod' }),
  };
  M.textures = [grain, fine];
  return M;
}

// one pedal's arm (on the swing pivot) and face (on the brake hinge)
function buildPedal(THREE, M, D, arm, face, side) {
  const P = PEDALS, r = P.armRakeDeg * DEG, L = P.armLength;
  mesh(THREE, cylX(THREE, 0.02, 0.034, D.radial), M.arm, arm, `boss-${side}`);
  const a = new THREE.BoxGeometry(0.02, L, 0.012); a.rotateX(-r); a.translate(0, -L / 2 * Math.cos(r), L / 2 * Math.sin(r));
  mesh(THREE, a, M.arm, arm, `arm-${side}`);
  const hy = -L * Math.cos(r), hz = L * Math.sin(r);
  const foot = new THREE.BoxGeometry(0.03, 0.012, P.plateOffset + 0.006); foot.translate(0, hy, hz + P.plateOffset / 2);
  mesh(THREE, foot, M.arm, arm, `arm-foot-${side}`);
  mesh(THREE, cylX(THREE, 0.006, P.pedalWidth * 0.8, Math.max(6, D.radial / 2), hy, hz + P.plateOffset), M.tube, arm, `hinge-${side}`);
  // the pedal face: a rounded plate rising from its hinge, a rubber tread on the pilot's side
  const pb = D.bevel ? 0.0015 : 0;
  const plate = extrude(THREE, roundedRect(THREE, P.pedalWidth - 2 * pb, P.pedalHeight - 2 * pb, 0.012 - pb, 0, P.pedalHeight / 2), P.pedalThickness, { bevel: pb, curveSegments: D.curve, bevelSegments: D.bevel || 1, z0: 0.004 });
  mesh(THREE, plate, M.pedal, face, `pedal-${side}`);
  for (let i = 0; i < D.ridges; i++) {
    const y = 0.02 + (i / Math.max(1, D.ridges - 1)) * (P.pedalHeight - 0.04);
    const g = new THREE.BoxGeometry(P.pedalWidth - 0.016, 0.006, 0.003); g.translate(0, y, 0.004 + P.pedalThickness + 0.0012);
    mesh(THREE, g, M.tread, face, `tread-${side}`);
  }
  // the brake cylinder (on the arm) and its rod (stretched to the pedal's top in pose())
  const body = new THREE.CylinderGeometry(0.008, 0.008, 1, Math.max(6, D.radial / 2)); body.translate(0, 0.5, 0);
  const rod = new THREE.CylinderGeometry(0.003, 0.003, 1, Math.max(6, D.radial / 3)); rod.translate(0, 0.5, 0);
  const cyl = mesh(THREE, body, M.cylinder, arm, `brake-cylinder-${side}`), rd = mesh(THREE, rod, M.rod, arm, `brake-rod-${side}`);
  return { cyl, rod: rd };
}

/** Build the rudder pedals. Options: yaw, brakeLeft, brakeRight (start), level, levels. */
export function buildRudderPedals(THREE, options = {}) {
  if (!THREE || !THREE.Group) throw new Error('buildRudderPedals(THREE, options): pass the three.js module as the first argument');
  const P = PEDALS, M = makeMaterials(THREE);
  const group = new THREE.Group(); group.name = 'rudder-pedals';
  const fixed = new THREE.Group(); fixed.name = 'pedals-fixed'; group.add(fixed);
  const r = P.armRakeDeg * DEG, hy = -P.armLength * Math.cos(r), hz = P.armLength * Math.sin(r) + P.plateOffset;
  const pivots = { fixed }, sides = {};
  for (const [side, sx] of [['left', -1], ['right', 1]]) {
    const arm = new THREE.Group(); arm.name = `pedal-${side}-swing`; arm.position.set(sx * P.spacing / 2, P.tubeY, P.tubeZ); group.add(arm);
    const face = new THREE.Group(); face.name = `pedal-${side}-brake`; face.position.set(0, hy, hz); arm.add(face);
    pivots[`${side}Arm`] = arm; pivots[`${side}Face`] = face; sides[side] = { arm, face };
  }
  const built = (options.levels || PEDAL_LEVELS).filter((k) => DETAIL[k]);
  const levels = levelGroups(THREE, built, pivots, 'pedals');
  const cylinders = [];
  for (const k of built) {
    const D = DETAIL[k], Lv = levels[k];
    mesh(THREE, cylX(THREE, P.tubeRadius, P.spacing + 0.15, D.radial, P.tubeY, P.tubeZ), M.tube, Lv.fixed, 'cross-tube');
    for (const sx of [-1, 1]) {
      const b = new THREE.BoxGeometry(0.012, 0.05, P.tubeZ + 0.02); b.translate(sx * (P.spacing / 2 + 0.07), P.tubeY, (P.tubeZ + 0.02) / 2);
      mesh(THREE, b, M.arm, Lv.fixed, 'tube-bracket');
    }
    for (const side of ['left', 'right']) cylinders.push({ side, ...buildPedal(THREE, M, D, Lv[`${side}Arm`], Lv[`${side}Face`], side) });
  }
  const anchors = { firewall: anchor(THREE, 'firewall', group, 0, 0, 0), crossTube: anchor(THREE, 'crossTube', group, 0, P.tubeY, P.tubeZ) };
  for (const side of ['left', 'right']) {
    anchors[`pedal${side === 'left' ? 'Left' : 'Right'}`] = anchor(THREE, `pedal-${side}`, sides[side].face, 0, P.pedalHeight / 2, P.faceOffset);
    anchors[`toe${side === 'left' ? 'Left' : 'Right'}`] = anchor(THREE, `toe-${side}`, sides[side].face, 0, P.pedalHeight * 0.85, P.faceOffset);
  }
  const lod = lodSwitch(THREE, { group, built, levels, distances: PEDAL_LOD_DISTANCE, center: anchors.crossTube });

  let state = pedalState(options.yaw, options.brakeLeft, options.brakeRight);
  const A = new THREE.Vector3(0, -P.armLength * Math.cos(r) * 0.35, P.armLength * Math.sin(r) * 0.35 + 0.012), Y = new THREE.Vector3(0, 1, 0);
  const B = new THREE.Vector3(), dir = new THREE.Vector3();
  function pose() {
    sides.left.arm.rotation.x = state.leftSwing; sides.right.arm.rotation.x = state.rightSwing;
    sides.left.face.rotation.x = -(P.plateRakeDeg + state.leftBrakeDeg) * DEG;
    sides.right.face.rotation.x = -(P.plateRakeDeg + state.rightBrakeDeg) * DEG;
    for (const c of cylinders) {
      const face = sides[c.side].face; face.updateMatrix();
      B.set(0, P.pedalHeight * 0.78, 0.002).applyMatrix4(face.matrix);      // the rod's eye on the pedal's back
      dir.subVectors(B, A); const len = dir.length(); dir.normalize();
      c.cyl.position.copy(A); c.cyl.quaternion.setFromUnitVectors(Y, dir); c.cyl.scale.set(1, Math.min(0.05, len * 0.55), 1);
      c.rod.position.copy(A); c.rod.quaternion.copy(c.cyl.quaternion); c.rod.scale.set(1, len, 1);
    }
  }
  lod.setLevel(options.level || 'high');
  pose();

  const api = {
    kind: 'rudder-pedals', axes: ['yaw', 'brakeLeft', 'brakeRight'], group, anchors, levels, builtLevels: built.slice(), materials: M, dims: P,
    get state() { return { ...state }; },
    get level() { return lod.level; }, get levelChoice() { return lod.levelChoice; },
    setYaw(v) { state = pedalState(v, state.brakeLeft, state.brakeRight); pose(); return api.state; },
    setBrakes(left, right = left) { state = pedalState(state.yaw, left, right); pose(); return api.state; },
    /** { yaw, brakeLeft, brakeRight } (missing ones keep their value). */
    set(s = {}) { state = pedalState(s.yaw ?? state.yaw, s.brakeLeft ?? state.brakeLeft, s.brakeRight ?? state.brakeRight); pose(); return api.state; },
    /** The yoke's controls shape with the rudder added: controls(yoke.controls()) -> { elevator, aileron, rudder }. */
    controls(base = {}) { return rudderControls(state.yaw, base); },
    brakes() { return { left: state.brakeLeft, right: state.brakeRight }; },
    caption() { return explainPedals(state); },
    setLevel: lod.setLevel, update: lod.update, lodStats: lod.lodStats,
    dispose() { disposePart(group, Object.values(M).filter((m) => m && m.isMaterial), M.textures); },
  };
  return api;
}
