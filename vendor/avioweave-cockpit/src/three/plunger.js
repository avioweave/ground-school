// plunger.js - a push-pull engine control (throttle, propeller, mixture or carburetor heat) as a three.js model, part
// of the AvioWeave Cockpit's modular 3D controls.
//
//   import * as THREE from 'three';
//   import { buildPlunger } from '@lewismoten/avioweave-cockpit/three/plunger';
//   const mixture = buildPlunger(THREE, { kind: 'mixture' });
//   panel.add(mixture.group);          // its panel face is the plane z = 0 of its model space
//   mixture.set(0.4);                  // 1 = pushed in (full rich), 0 = pulled out (idle cutoff)
//
// Model space (meters): x = the pilot's right, y = up, z = toward the pilot; the panel face is z = 0 and the shaft's
// center line meets it at the origin (the panelMount anchor). The knob, shaft and its vernier collar slide along z;
// the threaded bushing, panel nut and engraved placard stay on the panel. Each kind is told apart by SHAPE and COLOR
// (pilots find these knobs by feel): throttle = black smooth round knob, prop = blue scalloped knob, mixture = red
// serrated knob with a center lock button and a knurled vernier collar, carb heat = a smaller gray square knob.
// Sizes, conventions and sources: plunger-state.js. Three built levels (high, medium, low) keep the shape cues; lower
// levels drop segments and small details only.
import { PLUNGER, PLUNGER_KINDS, kindOf, plungerState, explainPlunger } from './plunger-state.js';
import { PART_LEVELS, surfaceNormals, extrude, cylZ, latheZ, mesh, anchor, labelPlate, lodSwitch, levelGroups, disposePart } from './part-kit.js';

export { PLUNGER, PLUNGER_KINDS, PLUNGER_KIND_NAMES, ENGINE_ORDER, ENGINE_ORDER_WITH_CARB_HEAT, plungerState, plungerOut, knobBackZ, engineRpm, explainPlunger, plungerSequenceAt, PLUNGER_SEQUENCE_LENGTH } from './plunger-state.js';

export const PLUNGER_LEVELS = PART_LEVELS;
export const PLUNGER_LOD_DISTANCE = { medium: 1.2, low: 3 };
const DETAIL = {
  high: { lathe: 48, ring: 96, edge: 6, threads: true, lock: 'full' },
  medium: { lathe: 24, ring: 48, edge: 3, threads: false, lock: 'simple' },
  low: { lathe: 12, ring: 24, edge: 1, threads: false, lock: 'simple' },
};

// a closed outline sampled from r(theta), as a three.js Shape
function radialShape(THREE, n, r) {
  const s = new THREE.Shape();
  for (let i = 0; i <= n; i++) { const a = (i / n) * Math.PI * 2, rr = r(a), x = Math.cos(a) * rr, y = Math.sin(a) * rr; if (i === 0) s.moveTo(x, y); else s.lineTo(x, y); }
  return s;
}

// the knob of each kind, from z0 (its back) toward the pilot; returns geometries [{ g, part }]
function knobGeometries(THREE, kind, spec, D, z0) {
  const R = spec.diameter / 2, L = spec.length, out = [];
  const neckR = 0.0062, neck = 0.004, edge = Math.min(0.004, R * 0.25);
  const push = (g, part) => out.push({ g, part });
  if (spec.shape === 'smooth') {
    // 23.781 power knob: smooth and round, a short neck, rounded edges, a slightly domed face
    const pts = [[0, z0], [neckR, z0], [neckR, z0 + neck]];
    const arc = (cx, cz, a0, a1) => { for (let i = 0; i <= D.edge + 2; i++) { const a = a0 + (a1 - a0) * (i / (D.edge + 2)); pts.push([cx + edge * Math.cos(a), cz + edge * Math.sin(a)]); } };
    arc(R - edge, z0 + neck + edge, -Math.PI / 2, 0);
    arc(R - edge, z0 + L - edge, 0, Math.PI / 2);
    for (let i = 1; i <= 4; i++) { const f = i / 4; pts.push([(R - edge) * (1 - f), z0 + L + 0.0018 * Math.sin(f * Math.PI / 2)]); }
    push(latheZ(THREE, pts, D.lathe), 'knob');
    return out;
  }
  // the other kinds: an extruded outline (what the fingers feel) on a short neck
  push(cylZ(THREE, neckR, neckR, z0, z0 + neck + 0.001, Math.max(8, D.lathe / 2)), 'knob');
  const bevel = spec.shape === 'square' ? 0.0022 : 0.0016;
  let shape;
  if (spec.shape === 'scalloped') {
    // 23.781 rpm knob: fluted, six scallops cut into the rim
    shape = radialShape(THREE, D.ring, (a) => R - bevel - 0.0042 * Math.pow(Math.max(0, Math.cos(6 * a)), 1.6));
  } else if (spec.shape === 'ribbed') {
    // 23.781 mixture knob: round with points around the rim (serrations here, 18 at high/medium, 12 at low)
    const ribs = D.ring >= 48 ? 18 : 12;
    shape = radialShape(THREE, D.ring, (a) => R - bevel - 0.0016 * (0.5 - 0.5 * Math.cos(ribs * a)));
  } else {
    // 23.781 carburetor heat knob: square-cornered
    const s = spec.diameter - 2 * bevel, r = 0.003;
    shape = new THREE.Shape(); const h = s / 2;
    shape.moveTo(-h + r, -h); shape.lineTo(h - r, -h); shape.quadraticCurveTo(h, -h, h, -h + r); shape.lineTo(h, h - r); shape.quadraticCurveTo(h, h, h - r, h);
    shape.lineTo(-h + r, h); shape.quadraticCurveTo(-h, h, -h, h - r); shape.lineTo(-h, -h + r); shape.quadraticCurveTo(-h, -h, -h + r, -h);
  }
  push(extrude(THREE, shape, L - neck, { bevel, curveSegments: Math.max(2, D.edge), bevelSegments: Math.max(1, D.edge), z0: z0 + neck }), 'knob');
  if (spec.lock) {
    // vernier mixture: a push-to-release lock button in the face's center and a knurled collar behind the knob
    const f = z0 + L;
    push(cylZ(THREE, 0.0072, 0.0072, f - 0.001, f + (D.lock === 'full' ? 0.0028 : 0.0025), D.lathe / 2), 'lock');
    if (D.lock === 'full') push(latheZ(THREE, [[0, f + 0.0034], [0.0055, f + 0.0034], [0.0068, f + 0.0028]], D.lathe / 2), 'lock');
    const cz = z0 - 0.0005, n = D.ring >= 48 ? 40 : 20;
    const collar = extrude(THREE, radialShape(THREE, n * 4, (a) => 0.0088 + 0.0005 * Math.sign(Math.sin(n * a))), 0.007, { z0: cz - 0.007 });
    push(collar, 'collar');
  }
  return out;
}

function makeMaterials(THREE, spec, colors) {
  const { fine } = surfaceNormals(THREE);
  const M = {
    // molded knob plastic with a light clear coat (PBR)
    knob: new THREE.MeshPhysicalMaterial({ color: colors.knob ?? spec.color, roughness: 0.42, metalness: 0, clearcoat: 0.35, clearcoatRoughness: 0.4, name: 'plunger-knob' }),
    shaft: new THREE.MeshStandardMaterial({ color: 0xd4d7db, roughness: 0.18, metalness: 1, name: 'plunger-shaft' }),
    bushing: new THREE.MeshStandardMaterial({ color: 0xa8acb0, roughness: 0.35, metalness: 1, normalMap: fine, normalScale: new THREE.Vector2(0.2, 0.2), name: 'plunger-bushing' }),
    nut: new THREE.MeshStandardMaterial({ color: 0x8f9398, roughness: 0.4, metalness: 1, name: 'plunger-nut' }),
    lock: new THREE.MeshStandardMaterial({ color: 0x1a1a1c, roughness: 0.5, metalness: 0, name: 'plunger-lock' }),
    collar: new THREE.MeshStandardMaterial({ color: 0xb9bcc0, roughness: 0.3, metalness: 1, normalMap: fine, normalScale: new THREE.Vector2(0.4, 0.4), name: 'plunger-collar' }),
  };
  M.textures = [fine];
  return M;
}

function buildLevel(THREE, M, D, spec, kind, L) {
  const R = PLUNGER.bushingDiameter / 2, depth = PLUNGER.bushingDepth, hole = PLUNGER.holeRadius;
  // the threaded bushing: a tube with its bore, thread ridges at the high level
  const bp = [[hole, -0.004], [hole, depth], [R - 0.0008, depth], [R, depth - 0.0008]];
  const steps = D.threads ? 12 : 1;
  for (let i = 1; i <= steps; i++) { const z = depth - 0.0008 - (i / steps) * (depth - 0.0008); bp.push([R - (D.threads && i % 2 ? 0.00035 : 0), z]); }
  bp.push([R, -0.004]);
  mesh(THREE, latheZ(THREE, bp, D.lathe), M.bushing, L.fixed, 'bushing');
  // the panel nut: a hex ring on the bushing, flush on the panel face
  const nr = PLUNGER.nutAcross / 2 / Math.cos(Math.PI / 6), hex = new THREE.Shape();
  for (let i = 0; i <= 6; i++) { const a = (i / 6) * Math.PI * 2 + Math.PI / 6; if (i === 0) hex.moveTo(Math.cos(a) * nr, Math.sin(a) * nr); else hex.lineTo(Math.cos(a) * nr, Math.sin(a) * nr); }
  const ring = new THREE.Path(); ring.absarc(0, 0, R + 0.0002, 0, Math.PI * 2, true); hex.holes.push(ring);
  mesh(THREE, extrude(THREE, hex, PLUNGER.nutDepth, { bevel: D.threads ? 0.0004 : 0, curveSegments: Math.max(8, D.lathe / 2), bevelSegments: 1, z0: 0 }), M.nut, L.fixed, 'panel-nut');
  // the moving parts: shaft and knob (on the slide)
  const z0 = depth + PLUNGER.restGap, sr = PLUNGER.shaftDiameter / 2;
  const shaftBack = -(spec.travel + PLUNGER.shaftBehind);
  mesh(THREE, cylZ(THREE, sr, sr, shaftBack, z0 + 0.003, Math.max(8, D.lathe / 3)), M.shaft, L.slide, 'shaft');
  for (const { g, part } of knobGeometries(THREE, kind, spec, D, z0)) mesh(THREE, g, M[part], L.slide, part === 'knob' ? 'knob' : part);
}

/**
 * Build a plunger. Options:
 *   kind    'throttle' | 'prop' | 'mixture' | 'carbHeat' (default 'throttle')
 *   value   0 .. 1, 1 = fully in (default: the kind's usual setting: throttle idle, the others in)
 *   level   'high' | 'medium' | 'low' | 'auto';  levels: which to build
 *   label   true (default) adds the engraved placard above the knob; a string replaces its text
 *   colors  { knob } to override the convention color (keep the convention unless you have a reason)
 */
export function buildPlunger(THREE, options = {}) {
  if (!THREE || !THREE.Group) throw new Error('buildPlunger(THREE, options): pass the three.js module as the first argument');
  const kind = options.kind || 'throttle', spec = kindOf(kind);
  const M = makeMaterials(THREE, spec, options.colors || {});
  const group = new THREE.Group(); group.name = `plunger-${kind}`;
  const fixed = new THREE.Group(); fixed.name = `plunger-${kind}-fixed`;
  const slide = new THREE.Group(); slide.name = `plunger-${kind}-slide`;
  group.add(fixed, slide);
  const built = (options.levels || PLUNGER_LEVELS).filter((k) => DETAIL[k]);
  const levels = levelGroups(THREE, built, { fixed, slide }, `plunger-${kind}`);
  for (const k of built) buildLevel(THREE, M, DETAIL[k], spec, kind, levels[k]);

  // the engraved placard above the knob (shared by every level: it is one box)
  const textures = [...M.textures], materials = Object.values(M).filter((m) => m && m.isMaterial);
  let label = null;
  if (options.label !== false) {
    const P = labelPlate(THREE, typeof options.label === 'string' ? options.label : spec.label, { capHeight: 0.0045, name: `label-${kind}` });
    P.mesh.position.set(0, spec.diameter / 2 + PLUNGER.labelGap + P.height / 2, 0.0006);
    fixed.add(P.mesh); textures.push(...P.textures); materials.push(...P.materials);
    label = { text: P.mesh.userData.label, width: P.width, height: P.height, mesh: P.mesh };
  }

  const z0 = PLUNGER.bushingDepth + PLUNGER.restGap;
  const anchors = {
    panelMount: anchor(THREE, 'panelMount', group, 0, 0, 0),
    knob: anchor(THREE, 'knob', slide, 0, 0, z0 + spec.length),       // the knob's face (where a fingertip pushes)
    grip: anchor(THREE, 'grip', slide, 0, 0, z0 + spec.length / 2),
  };
  if (label) anchors.label = anchor(THREE, 'label', fixed, 0, label.mesh.position.y, 0.0012);
  const lod = lodSwitch(THREE, { group, built, levels, distances: PLUNGER_LOD_DISTANCE, center: anchors.grip });

  let state = plungerState(kind, options.value);
  const pose = () => { slide.position.z = state.out; };
  lod.setLevel(options.level || 'high');
  pose();

  const api = {
    kind, spec, axes: ['value'], group, anchors, levels, builtLevels: built.slice(), materials: M, dims: PLUNGER, label,
    get state() { return { ...state }; },
    get value() { return state.value; },
    get level() { return lod.level; }, get levelChoice() { return lod.levelChoice; },
    /** 1 = fully in, 0 = fully out. */
    set(v) { state = plungerState(kind, typeof v === 'object' && v ? v.value : v); pose(); return api.state; },
    setValue(v) { return api.set(v); },
    caption() { return explainPlunger(kind, state.value); },
    setLevel: lod.setLevel, update: lod.update, lodStats: lod.lodStats,
    dispose() { disposePart(group, materials, textures); },
  };
  return api;
}
