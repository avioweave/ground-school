// flap-control.js - the wing flap control as a three.js model, part of the AvioWeave Cockpit's modular 3D controls.
//
//   import { buildFlapControl } from '@lewismoten/avioweave-cockpit/three/flap-control';
//   const flaps = buildFlapControl(THREE, { style: 'switch' });   // or 'lever'
//   flaps.setTarget(20);                 // preselect: the switch goes DOWN, the motor runs, the switch centers at 20
//   flaps.step(dt);                      // every frame: moves the flaps (the indicator follows)
//   needle.update({ flaps: flaps.flaps() });                     // 0 .. 1 for an AvioWeave Hangar airplane
//
// style 'switch' (an electric flap switch on the panel): model space has the panel face at z = 0 and the switch's slot
// centered on the origin. An airfoil-shaped tab on a stem tips UP / center (hold) / DOWN in a vertical slot; beside it
// an indicator scale (0, 10, 20, 30) with a pointer shows where the flaps are; FLAPS, UP and DN placards.
// style 'lever' (a manual floor lever between the seats): model space has the floor cover's top face at
// y = FLAP.coverThickness and the lever's pivot above the origin; the handle points aft (+z) and is pulled UP through
// detents on a notched quadrant engraved 0, 10, 20, 30, with a release button in its end.
// Positions, conventions, sizes and sources: flap-state.js.
import { FLAP, flapState, stepFlaps, nextDetent, explainFlaps } from './flap-state.js';
import { PART_LEVELS, surfaceNormals, extrude, roundedRect, roundedRectPath, cylZ, cylX, latheZ, mesh, anchor, labelPlate, lodSwitch, levelGroups, disposePart } from './part-kit.js';

export { FLAP, flapState, stepFlaps, nearestDetent, nextDetent, switchTiltFor, leverAngleFor, indicatorOffsetFor, explainFlaps, flapSequenceTarget, FLAP_SEQUENCE, FLAP_SEQUENCE_LENGTH } from './flap-state.js';

export const FLAP_LEVELS = PART_LEVELS;
export const FLAP_LOD_DISTANCE = { medium: 1.2, low: 3 };
const DETAIL = {
  high: { airfoil: 24, curve: 6, bevel: 2, radial: 32, quadrant: 64 },
  medium: { airfoil: 12, curve: 3, bevel: 1, radial: 16, quadrant: 32 },
  low: { airfoil: 6, curve: 1, bevel: 1, radial: 8, quadrant: 16 },
};
const DEG = Math.PI / 180;

function makeMaterials(THREE) {
  const { grain, fine } = surfaceNormals(THREE);
  const M = {
    tab: new THREE.MeshPhysicalMaterial({ color: 0xe6e3da, roughness: 0.4, metalness: 0, clearcoat: 0.3, clearcoatRoughness: 0.4, normalMap: grain, normalScale: new THREE.Vector2(0.1, 0.1), name: 'flap-tab' }),
    stem: new THREE.MeshStandardMaterial({ color: 0x9fa3a8, roughness: 0.3, metalness: 1, name: 'flap-stem' }),
    bezel: new THREE.MeshStandardMaterial({ color: 0x1c1d20, roughness: 0.6, metalness: 0.1, normalMap: fine, normalScale: new THREE.Vector2(0.08, 0.08), name: 'flap-bezel' }),
    slot: new THREE.MeshStandardMaterial({ color: 0x050506, roughness: 0.9, metalness: 0, name: 'flap-slot' }),
    tick: new THREE.MeshStandardMaterial({ color: 0xe9e6dc, roughness: 0.5, metalness: 0, name: 'flap-tick' }),
    pointer: new THREE.MeshStandardMaterial({ color: 0xf2f0ea, roughness: 0.35, metalness: 0, emissive: 0x222222, name: 'flap-pointer' }),
    lever: new THREE.MeshStandardMaterial({ color: 0xb9bdc2, roughness: 0.28, metalness: 1, normalMap: fine, normalScale: new THREE.Vector2(0.15, 0.15), name: 'flap-lever' }),
    grip: new THREE.MeshStandardMaterial({ color: 0x1d1e21, roughness: 0.85, metalness: 0, normalMap: grain, normalScale: new THREE.Vector2(0.5, 0.5), name: 'flap-grip' }),
    button: new THREE.MeshStandardMaterial({ color: 0xd8dbe0, roughness: 0.15, metalness: 1, name: 'flap-button' }),
    cover: new THREE.MeshStandardMaterial({ color: 0x2a2c30, roughness: 0.8, metalness: 0.05, normalMap: fine, normalScale: new THREE.Vector2(0.3, 0.3), name: 'flap-cover' }),
    quadrant: new THREE.MeshStandardMaterial({ color: 0x232428, roughness: 0.55, metalness: 0.3, name: 'flap-quadrant' }),
  };
  M.textures = [grain, fine];
  return M;
}

// a thick symmetric airfoil (NACA 4-digit thickness form) in (u, v): u = 0 leading edge .. chord, v = thickness
function airfoilShape(THREE, chord, thick, n) {
  const t = thick / chord, s = new THREE.Shape(), top = [];
  for (let i = 0; i <= n; i++) {
    const x = 0.96 * (1 - Math.cos((i / n) * Math.PI)) / 2;
    const yt = 5 * t * (0.2969 * Math.sqrt(x) - 0.126 * x - 0.3516 * x * x + 0.2843 * x ** 3 - 0.1015 * x ** 4);
    top.push([x * chord, yt * chord]);
  }
  s.moveTo(top[0][0], 0);
  for (const [u, v] of top) s.lineTo(u, v);
  for (let i = top.length - 1; i >= 0; i--) s.lineTo(top[i][0], -top[i][1]);
  return s;
}

function buildSwitchLevel(THREE, M, D, L) {
  const F = FLAP;
  // bezel plate with its slot
  const plate = roundedRect(THREE, F.bezelWidth, F.bezelHeight, 0.004);
  plate.holes.push(roundedRectPath(THREE, F.slotWidth, F.slotLength, F.slotWidth / 2 - 0.0002));
  mesh(THREE, extrude(THREE, plate, F.bezelDepth, { bevel: D.bevel > 1 ? 0.0006 : 0, curveSegments: D.curve, bevelSegments: 1 }), M.bezel, L.fixed, 'bezel');
  // the dark slot floor a little behind the panel face
  const floor = new THREE.PlaneGeometry(F.slotWidth, F.slotLength); floor.translate(0, 0, -0.006);
  mesh(THREE, floor, M.slot, L.fixed, 'slot');
  // stem and the airfoil tab (on the tab pivot, which sits pivotBehind behind the face)
  const st = F.stemThickness, reach = F.stemReach;
  const stem = new THREE.BoxGeometry(st, st, reach); stem.translate(0, 0, reach / 2);
  mesh(THREE, stem, M.stem, L.tab, 'stem');
  const af = extrude(THREE, airfoilShape(THREE, F.tabChord, F.tabThickness, D.airfoil), F.tabSpan, { bevel: 0.0008, curveSegments: D.curve, bevelSegments: D.bevel, z0: -F.tabSpan / 2 });
  // shape u (chord) -> -z so the leading edge faces the pilot; shape v -> y; extrusion -> x
  af.rotateY(Math.PI / 2);
  // after rotateY(+90): shape x -> -z, extrusion z -> +x. Leading edge (u = 0) goes to the tab's aft end:
  af.translate(0, 0, reach + F.tabChord * 0.96 - 0.004);
  mesh(THREE, af, M.tab, L.tab, 'tab');
  // indicator: ticks and the pointer (the numbers are placards, shared by all levels)
  const ix = F.indicatorX;
  const scale = roundedRect(THREE, 0.024, F.indicatorLength + 0.018, 0.003, ix, 0);
  mesh(THREE, extrude(THREE, scale, 0.002, { curveSegments: D.curve }), M.bezel, L.fixed, 'indicator-scale');
  for (const p of F.positions) {
    const t = new THREE.BoxGeometry(0.004, 0.0009, 0.0006); t.translate(ix - 0.0045, F.indicatorLength / 2 - (p / F.maxDeg) * F.indicatorLength, 0.0022);
    mesh(THREE, t, M.tick, L.fixed, 'indicator-tick');
  }
  const groove = new THREE.BoxGeometry(0.0016, F.indicatorLength + 0.004, 0.0004); groove.translate(ix - 0.008, 0, 0.0021);
  mesh(THREE, groove, M.slot, L.fixed, 'indicator-groove');
  const tri = new THREE.Shape(); tri.moveTo(-0.0035, 0.0022); tri.lineTo(0.0015, 0); tri.lineTo(-0.0035, -0.0022); tri.lineTo(-0.0035, 0.0022);
  const ptr = extrude(THREE, tri, 0.0014, { z0: 0.0022 }); ptr.translate(ix - 0.007, 0, 0);
  mesh(THREE, ptr, M.pointer, L.pointer, 'indicator-pointer');
}

function buildLeverLevel(THREE, M, D, L) {
  const F = FLAP, py = F.coverThickness + F.pivotHeight;
  // floor cover (the lever's "panel") and the two pivot brackets
  const cover = new THREE.BoxGeometry(0.075, F.coverThickness, 0.36); cover.translate(0, F.coverThickness / 2, 0.13);
  mesh(THREE, cover, M.cover, L.fixed, 'cover');
  for (const x of [-0.0125, 0.0125]) {
    const s = new THREE.Shape(); s.moveTo(-0.022, 0); s.lineTo(0.022, 0); s.lineTo(0.012, py); s.absarc(0, py, 0.012, 0, Math.PI, false); s.lineTo(-0.022, 0);
    const g = extrude(THREE, s, 0.003, { curveSegments: D.curve, z0: -0.0015 }); g.rotateY(Math.PI / 2); g.translate(x, F.coverThickness, 0);
    mesh(THREE, g, M.quadrant, L.fixed, 'bracket');
  }
  // the notched quadrant on the pilot's side (-x), centered on the pivot: notches at the four detents
  const R = 0.07, q = new THREE.Shape(), a0 = -8, a1 = 50, n = D.quadrant;
  q.moveTo(0, 0);
  for (let i = 0; i <= n; i++) {
    const a = a0 + (a1 - a0) * (i / n), notch = F.positions.some((p) => Math.abs(a - p * F.leverRatio) < 1.6);
    const r = notch ? R - 0.005 : R;
    q.lineTo(Math.cos(a * DEG) * r, Math.sin(a * DEG) * r);
  }
  q.lineTo(0, 0);
  const qg = extrude(THREE, q, 0.003, { curveSegments: D.curve });
  // shape x -> +z (aft), shape y -> +y, extrusion -> -x: rotateY(-90) maps local x -> +z and local z -> -x
  qg.rotateY(-Math.PI / 2); qg.translate(-0.019, py, 0);
  mesh(THREE, qg, M.quadrant, L.fixed, 'quadrant');
  // the lever: hub, tube, rubber grip, release button (on the lever pivot)
  mesh(THREE, cylX(THREE, 0.012, 0.021, D.radial), M.lever, L.lever, 'hub');
  mesh(THREE, cylZ(THREE, F.leverTubeRadius, F.leverTubeRadius, -0.015, F.leverLength - F.gripLength + 0.01, D.radial), M.lever, L.lever, 'lever');
  const g0 = F.leverLength - F.gripLength, gr = F.gripRadius, pts = [[0, g0], [gr - 0.001, g0], [gr, g0 + 0.003]];
  const ribs = D.radial >= 32 ? 8 : 0;
  for (let i = 1; i <= ribs * 2; i++) pts.push([gr - (i % 2 ? 0.0007 : 0), g0 + 0.003 + (i / (ribs * 2)) * (F.gripLength - 0.012)]);
  pts.push([gr, F.leverLength - 0.006], [gr - 0.003, F.leverLength], [0.007, F.leverLength]);
  mesh(THREE, latheZ(THREE, pts, D.radial), M.grip, L.lever, 'grip');
  mesh(THREE, cylZ(THREE, 0.0055, 0.005, F.leverLength - 0.002, F.leverLength + 0.006, Math.max(8, D.radial / 2)), M.button, L.lever, 'release-button');
}

/**
 * Build the flap control. Options:
 *   style  'switch' (default) | 'lever'
 *   deg    the starting flap angle (default 0)
 *   level  'high' | 'medium' | 'low' | 'auto';  levels: which to build
 */
export function buildFlapControl(THREE, options = {}) {
  if (!THREE || !THREE.Group) throw new Error('buildFlapControl(THREE, options): pass the three.js module as the first argument');
  const style = options.style === 'lever' ? 'lever' : 'switch', F = FLAP;
  const M = makeMaterials(THREE);
  const group = new THREE.Group(); group.name = `flap-${style}`;
  const fixed = new THREE.Group(); fixed.name = 'flap-fixed'; group.add(fixed);
  const pivots = { fixed };
  if (style === 'switch') {
    const tab = new THREE.Group(); tab.name = 'flap-tab-pivot'; tab.position.z = -F.pivotBehind; group.add(tab); pivots.tab = tab;
    const pointer = new THREE.Group(); pointer.name = 'flap-pointer'; group.add(pointer); pivots.pointer = pointer;
  } else {
    const lever = new THREE.Group(); lever.name = 'flap-lever-pivot'; lever.position.y = F.coverThickness + F.pivotHeight; group.add(lever); pivots.lever = lever;
  }
  const built = (options.levels || FLAP_LEVELS).filter((k) => DETAIL[k]);
  const levels = levelGroups(THREE, built, pivots, `flap-${style}`);
  for (const k of built) (style === 'switch' ? buildSwitchLevel : buildLeverLevel)(THREE, M, DETAIL[k], levels[k]);

  // engraved placards (one set, shared by the levels)
  const textures = [...M.textures], materials = Object.values(M).filter((m) => m && m.isMaterial), labels = {};
  const place = (key, text, cap, setPos) => {
    const P = labelPlate(THREE, text, { capHeight: cap, name: `label-${key}` });
    setPos(P.mesh, P); fixed.add(P.mesh); textures.push(...P.textures); materials.push(...P.materials);
    labels[key] = { text, width: P.width, height: P.height, mesh: P.mesh };
  };
  if (style === 'switch') {
    place('flaps', 'FLAPS', 0.0045, (m, P) => m.position.set(F.indicatorX / 2, F.bezelHeight / 2 + 0.004 + P.height / 2, 0.0006));
    place('up', 'UP', 0.0035, (m) => m.position.set(-F.bezelWidth / 2 - 0.009, F.slotLength / 2 - 0.002, 0.0006));
    place('down', 'DN', 0.0035, (m) => m.position.set(-F.bezelWidth / 2 - 0.009, -F.slotLength / 2 + 0.002, 0.0006));
    for (const p of F.positions) place(`deg${p}`, String(p), 0.0032, (m) => m.position.set(F.indicatorX + 0.0055, F.indicatorLength / 2 - (p / F.maxDeg) * F.indicatorLength, 0.0026));
  } else {
    const py = F.coverThickness + F.pivotHeight;
    for (const p of F.positions) {
      const a = p * F.leverRatio * DEG, r = 0.05;
      place(`deg${p}`, String(p), 0.0038, (m) => { m.rotation.y = -Math.PI / 2; m.position.set(-0.0228, py + Math.sin(a) * r, Math.cos(a) * r); });
    }
    place('flaps', 'FLAPS', 0.0034, (m) => { m.rotation.y = -Math.PI / 2; m.position.set(-0.0228, py - 0.0015, 0.024); });
  }

  const anchors = { panelMount: anchor(THREE, 'panelMount', group, 0, 0, 0) };
  if (style === 'switch') {
    anchors.tab = anchor(THREE, 'tab', pivots.tab, 0, 0, F.stemReach + F.tabChord * 0.5);
    anchors.indicator = anchor(THREE, 'indicator', pivots.pointer, F.indicatorX - 0.007, 0, 0.003);
  } else {
    anchors.grip = anchor(THREE, 'grip', pivots.lever, 0, 0, F.leverLength - F.gripLength / 2);
    anchors.button = anchor(THREE, 'button', pivots.lever, 0, 0, F.leverLength + 0.006);
  }
  const lod = lodSwitch(THREE, { group, built, levels, distances: FLAP_LOD_DISTANCE, center: anchors.tab || anchors.grip });

  let state = flapState({ style, deg: options.deg ?? 0 });
  function pose() {
    if (style === 'switch') { pivots.tab.rotation.x = -state.switchTilt * DEG; pivots.pointer.position.y = state.indicator; }
    else pivots.lever.rotation.x = -state.leverDeg * DEG;
  }
  lod.setLevel(options.level || 'high');
  pose();

  const api = {
    kind: 'flap-control', style, axes: ['deg'], group, anchors, levels, builtLevels: built.slice(), materials: M, dims: FLAP, labels,
    get state() { return { ...state }; },
    get deg() { return state.deg; },
    get level() { return lod.level; }, get levelChoice() { return lod.levelChoice; },
    /** Set directly: { deg, target, command } (missing ones keep their value; deg jumps there). */
    set(s = {}) { state = flapState({ style, deg: s.deg ?? state.deg, target: s.target !== undefined ? s.target : state.target, command: s.command ?? state.command }); pose(); return api.state; },
    /** Go to a position: the switch runs the motor there (preselect), the lever is moved to that notch. */
    setTarget(deg) { state = flapState({ ...state, target: deg, command: 0 }); return api.state; },
    /** Switch only: -1 = UP, 0 = center (hold), +1 = DOWN; it stays where put and clears any preselect. */
    command(c) { state = flapState({ ...state, target: null, command: c }); pose(); return api.state; },
    /** One notch down (+1) or up (-1) from where the flaps are or are going. */
    notch(dir) { return api.setTarget(nextDetent(state.target ?? state.deg, dir)); },
    /** Advance the motor / the hand by dt seconds. */
    step(dt) { state = stepFlaps(state, dt); pose(); return api.state; },
    /** 0 .. 1 for an AvioWeave Hangar airplane's update({ flaps }). */
    flaps() { return state.flaps; },
    caption() { return explainFlaps(state); },
    setLevel: lod.setLevel, update: lod.update, lodStats: lod.lodStats,
    dispose() { disposePart(group, materials, textures); },
  };
  return api;
}
