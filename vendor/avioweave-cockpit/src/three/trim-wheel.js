// trim-wheel.js - an elevator trim wheel in a pedestal cover as a three.js model, part of the AvioWeave Cockpit's
// modular 3D controls.
//
//   import { buildTrimWheel } from '@lewismoten/avioweave-cockpit/three/trim-wheel';
//   const trim = buildTrimWheel(THREE);
//   trim.set(0.3);                       // + = nose up (the wheel's top rolls aft, the pointer moves aft)
//   needle.update({ trim: trim.value }); // an AvioWeave Hangar airplane's trim tab follows
//
// Model space (meters): x = the pilot's right, y = up (out of the cover), z = toward the pilot. The cover's top face is
// the plane y = 0 (its "panel"); the wheel's axle runs along x under the slot's center, so a little more than the
// top quarter of the ridged wheel stands out of the slot. Beside it, a pointer in a groove between NOSE DN (forward)
// and NOSE UP (aft) marks. Tilt the whole group to sit on a sloped pedestal. Sizes, signs and sources: trim-state.js.
import { TRIM, trimState, explainTrim } from './trim-state.js';
import { PART_LEVELS, surfaceNormals, extrude, roundedRect, roundedRectPath, mesh, anchor, labelPlate, lodSwitch, levelGroups, disposePart } from './part-kit.js';

export { TRIM, trimState, trimWheelAngleFor, trimIndicatorFor, trimTabDirection, explainTrim, trimSequenceAt, TRIM_SEQUENCE, TRIM_SEQUENCE_LENGTH } from './trim-state.js';

export const TRIM_LEVELS = PART_LEVELS;
export const TRIM_LOD_DISTANCE = { medium: 1.2, low: 3 };
const DETAIL = { high: { perRidge: 8, curve: 6, bevel: 2 }, medium: { perRidge: 4, curve: 3, bevel: 1 }, low: { perRidge: 2, curve: 1, bevel: 0 } };
/** The axle's height below the cover face (meters, negative). */
export const TRIM_AXLE_Y = -(TRIM.wheelDiameter / 2 + TRIM.ridgeHeight - TRIM.exposure);

function makeMaterials(THREE) {
  const { grain, fine } = surfaceNormals(THREE);
  const M = {
    wheel: new THREE.MeshStandardMaterial({ color: 0x1e1f22, roughness: 0.6, metalness: 0, normalMap: grain, normalScale: new THREE.Vector2(0.35, 0.35), name: 'trim-wheel' }),
    mark: new THREE.MeshStandardMaterial({ color: 0xe9e6dc, roughness: 0.5, metalness: 0, name: 'trim-mark' }),
    cover: new THREE.MeshStandardMaterial({ color: 0x2b2d31, roughness: 0.75, metalness: 0.05, normalMap: fine, normalScale: new THREE.Vector2(0.3, 0.3), name: 'trim-cover' }),
    slot: new THREE.MeshStandardMaterial({ color: 0x060607, roughness: 0.9, metalness: 0, name: 'trim-slot' }),
    pointer: new THREE.MeshStandardMaterial({ color: 0xf2f0ea, roughness: 0.35, metalness: 0, emissive: 0x222222, name: 'trim-pointer' }),
  };
  M.textures = [grain, fine];
  return M;
}

function buildLevel(THREE, M, D, L) {
  const T = TRIM, R = T.wheelDiameter / 2, w = T.wheelWidth;
  // cover plate with the wheel slot
  const cover = roundedRect(THREE, T.coverWidth, T.coverLength, 0.01);
  cover.holes.push(roundedRectPath(THREE, T.slotWidth, T.slotLength, 0.006));
  const cg = extrude(THREE, cover, T.coverThickness, { bevel: D.bevel ? 0.001 : 0, curveSegments: D.curve, bevelSegments: 1, z0: -T.coverThickness });
  // shape (x, y) -> (x, -z) on the cover, extrusion z -> y: rotateX(-90) maps y -> -z and z -> y
  cg.rotateX(-Math.PI / 2);
  mesh(THREE, cg, M.cover, L.fixed, 'cover');
  // a dark well under the slot: two strips beside the wheel (nothing crosses the wheel's path)
  for (const side of [-1, 1]) {
    const sw = (T.slotWidth - w) / 2 - 0.0015, strip = new THREE.PlaneGeometry(sw, T.slotLength - 0.004);
    strip.rotateX(-Math.PI / 2); strip.translate(side * (w / 2 + 0.0015 + sw / 2), -T.coverThickness - 0.004, 0);
    mesh(THREE, strip, M.slot, L.fixed, 'slot-well');
  }
  // the indicator groove and its neutral tick
  const groove = new THREE.BoxGeometry(0.0022, 0.0005, 2 * T.indicatorTravel + 0.008); groove.translate(T.indicatorX, 0.0002, 0);
  mesh(THREE, groove, M.slot, L.fixed, 'indicator-groove');
  const tick = new THREE.BoxGeometry(0.006, 0.0005, 0.0009); tick.translate(T.indicatorX + 0.0055, 0.0003, 0);
  mesh(THREE, tick, M.mark, L.fixed, 'indicator-tick');
  // the ridged wheel: an extruded outline r(theta) with T.ridges ridges across the rim, axle along x
  const n = T.ridges * D.perRidge, s = new THREE.Shape(), bevel = D.bevel ? 0.0015 : 0;
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * Math.PI * 2, r = R - bevel + T.ridgeHeight * Math.pow(0.5 + 0.5 * Math.cos(T.ridges * a), 2.5);
    if (i === 0) s.moveTo(Math.cos(a) * r, Math.sin(a) * r); else s.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  const wg = extrude(THREE, s, w, { bevel, curveSegments: D.curve, bevelSegments: D.bevel || 1, z0: -w / 2 });
  // shape (x, y) = the wheel's plane -> (z, y); extrusion z -> x: rotateY(+90) maps x -> -z and z -> +x
  wg.rotateY(Math.PI / 2);
  mesh(THREE, wg, M.wheel, L.wheel, 'wheel');
  // a white index stripe on each side face, so the turning shows
  for (const side of [-1, 1]) {
    const st = new THREE.BoxGeometry(0.0006, R * 0.26, 0.004); st.translate(side * (w / 2 + 0.0003), R * 0.84, 0);
    mesh(THREE, st, M.mark, L.wheel, 'wheel-mark');
  }
  // the pointer that rides in the groove
  const p = new THREE.BoxGeometry(0.0085, 0.0018, 0.0028); p.translate(T.indicatorX, 0.0009, 0);
  mesh(THREE, p, M.pointer, L.pointer, 'indicator-pointer');
}

/** Build the trim wheel. Options: trim (start, -1 .. 1), level, levels, labels (default true). */
export function buildTrimWheel(THREE, options = {}) {
  if (!THREE || !THREE.Group) throw new Error('buildTrimWheel(THREE, options): pass the three.js module as the first argument');
  const T = TRIM, M = makeMaterials(THREE);
  const group = new THREE.Group(); group.name = 'trim-wheel';
  const fixed = new THREE.Group(); fixed.name = 'trim-fixed';
  const wheel = new THREE.Group(); wheel.name = 'trim-wheel-axle'; wheel.position.y = TRIM_AXLE_Y;
  const pointer = new THREE.Group(); pointer.name = 'trim-pointer';
  group.add(fixed, wheel, pointer);
  const built = (options.levels || TRIM_LEVELS).filter((k) => DETAIL[k]);
  const levels = levelGroups(THREE, built, { fixed, wheel, pointer }, 'trim');
  for (const k of built) buildLevel(THREE, M, DETAIL[k], levels[k]);

  const textures = [...M.textures], materials = Object.values(M).filter((m) => m && m.isMaterial), labels = {};
  if (options.labels !== false) {
    const place = (key, text, cap, x, z) => {
      const P = labelPlate(THREE, text, { capHeight: cap, name: `label-${key}` });
      // lying on the cover, reading left to right for the pilot, letters' tops toward the panel (-z)
      P.mesh.rotation.x = -Math.PI / 2; P.mesh.position.set(x, 0.0006, z);
      fixed.add(P.mesh); textures.push(...P.textures); materials.push(...P.materials);
      labels[key] = { text, width: P.width, height: P.height, mesh: P.mesh };
    };
    place('noseDown', 'NOSE DN', 0.0035, T.indicatorX, -(T.indicatorTravel + 0.013));
    place('noseUp', 'NOSE UP', 0.0035, T.indicatorX, T.indicatorTravel + 0.013);
    place('trim', 'TRIM', 0.0045, -T.indicatorX, 0);
  }
  const anchors = {
    panelMount: anchor(THREE, 'panelMount', group, 0, 0, 0),
    wheelTop: anchor(THREE, 'wheelTop', wheel, 0, T.wheelDiameter / 2, 0),        // turns with the wheel
    axle: anchor(THREE, 'axle', group, 0, TRIM_AXLE_Y, 0),
    indicator: anchor(THREE, 'indicator', pointer, T.indicatorX, 0.002, 0),
  };
  const lod = lodSwitch(THREE, { group, built, levels, distances: TRIM_LOD_DISTANCE, center: anchors.panelMount });
  let state = trimState(options.trim ?? 0);
  const pose = () => { wheel.rotation.x = state.wheelAngle; pointer.position.z = state.indicator; };
  lod.setLevel(options.level || 'high');
  pose();
  const api = {
    kind: 'trim-wheel', axes: ['trim'], group, anchors, levels, builtLevels: built.slice(), materials: M, dims: T, labels,
    get state() { return { ...state }; },
    get value() { return state.trim; },
    get level() { return lod.level; }, get levelChoice() { return lod.levelChoice; },
    /** -1 (full nose down) .. 1 (full nose up). */
    set(v) { state = trimState(typeof v === 'object' && v ? v.trim : v); pose(); return api.state; },
    caption() { return explainTrim(state.trim); },
    setLevel: lod.setLevel, update: lod.update, lodStats: lod.lodStats,
    dispose() { disposePart(group, materials, textures); },
  };
  return api;
}
