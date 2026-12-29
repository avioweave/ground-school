// yoke.js - a generic light-trainer control wheel ("yoke") as a three.js model, part of the AvioWeave Cockpit.
//
//   import * as THREE from 'three';
//   import { buildYoke } from '@lewismoten/avioweave-cockpit/three/yoke';
//   const yoke = buildYoke(THREE, { level: 'high' });
//   scene.add(yoke.group);
//   yoke.setPitch(0.5);            // + = pulled back (nose up)
//   yoke.setRoll(-0.3);            // + = turned right (roll right)
//   needle.update({ controls: yoke.controls() });   // an AvioWeave Hangar airplane follows
//
// three.js is passed in (no import here), so the 2D dashboard never loads it and any three.js copy works (r150+).
// Model space (meters): x = the pilot's right, y = up, z = toward the pilot. The panel face is z = 0 and the column
// enters it at the origin (the columnBase anchor). Sizes, travel and signs: yoke-state.js.
//
// Parts: two molded ram's-horn grips with finger contours, a center hub with a blank placard, a push-to-talk button
// and an electric trim rocker on the left grip, a 32 mm column tube (painted, polished where it slides through the
// boot), a rubber boot and a bezel collar on the panel. Three built levels of detail (high, medium, low) share the
// same materials and colors; lower levels only drop geometric detail. A control wheel is always seen from close by
// (it lives inside a cockpit), so it has no far-outline or dot stage like the Hangar's vehicles.
import { YOKE, yokeState, surfaceControls, clamp1 } from './yoke-state.js';

export { YOKE, yokeState, surfaceControls, surfaceDirections, explainControls, yokeSequenceAt, YOKE_SEQUENCE, YOKE_SEQUENCE_LENGTH } from './yoke-state.js';

export const YOKE_LEVELS = ['high', 'medium', 'low'];
// switch distances (camera to the wheel) for level 'auto', with 10 % hysteresis
export const YOKE_LOD_DISTANCE = { medium: 1.6, low: 4 };

const DETAIL = {
  high: { segs: 90, radial: 28, grooves: true, hubCurve: 10, hubBevel: 4, column: 32, boot: 40, switches: 'full', screws: true },
  medium: { segs: 44, radial: 16, grooves: true, hubCurve: 5, hubBevel: 2, column: 16, boot: 20, switches: 'simple', screws: true },
  low: { segs: 16, radial: 8, grooves: false, hubCurve: 2, hubBevel: 1, column: 8, boot: 10, switches: 'box', screws: false },
};

// ------------------------------------------------------------------ pure-JS textures (no canvas: node tests build it)
function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
// tileable value noise on an n x n grid of `cells` cells
function valueNoise(n, cells, seed) {
  const r = rng(seed), g = Array.from({ length: cells * cells }, r), out = new Float32Array(n * n);
  const at = (i, j) => g[((j % cells) + cells) % cells * cells + ((i % cells) + cells) % cells];
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const fx = (x / n) * cells, fy = (y / n) * cells, i = Math.floor(fx), j = Math.floor(fy);
    let u = fx - i, v = fy - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v);
    out[y * n + x] = (at(i, j) * (1 - u) + at(i + 1, j) * u) * (1 - v) + (at(i, j + 1) * (1 - u) + at(i + 1, j + 1) * u) * v;
  }
  return out;
}
// height field -> tangent-space normal map (RGBA bytes)
function normalMapFrom(h, n, strength) {
  const d = new Uint8Array(n * n * 4);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const hx = h[y * n + ((x + 1) % n)] - h[y * n + ((x - 1 + n) % n)], hy = h[((y + 1) % n) * n + x] - h[((y - 1 + n) % n) * n + x];
    let nx = -hx * strength, ny = -hy * strength, nz = 1; const l = Math.hypot(nx, ny, nz); nx /= l; ny /= l; nz /= l;
    const i = (y * n + x) * 4; d[i] = (nx * 0.5 + 0.5) * 255; d[i + 1] = (ny * 0.5 + 0.5) * 255; d[i + 2] = (nz * 0.5 + 0.5) * 255; d[i + 3] = 255;
  }
  return d;
}

/** Height field of the grips' pebble grain (molded texture), tileable, values 0..1. Exported for tests. */
export function grainHeight(n = 128) {
  const a = valueNoise(n, 32, 5), b = valueNoise(n, 64, 9), h = new Float32Array(n * n);
  for (let i = 0; i < h.length; i++) h[i] = Math.pow(0.65 * a[i] + 0.35 * b[i], 1.5);
  return h;
}

/**
 * The column tube's paint, as rows along its length (v = 0 at the hub .. 1 at the far end inside the panel):
 * satin dark paint, worn through to polished steel over the stretch that slides through the boot, with fine scratches
 * along the direction of travel. Returns { color, rm } RGBA bytes (rm: G = roughness, B = metalness, three.js layout).
 */
export function columnPaint(w = 16, h = 512, length = 0.45, wear = [0.14, 0.31]) {
  const color = new Uint8Array(w * h * 4), rm = new Uint8Array(w * h * 4), r = rng(21);
  const scratch = Array.from({ length: w }, () => r());
  for (let y = 0; y < h; y++) {
    const s = ((y + 0.5) / h) * length;
    // wear: 0 outside the sliding stretch, rising to ~0.8 in its middle, soft at both ends
    const t = (s - wear[0]) / (wear[1] - wear[0]);
    const band = t <= 0 || t >= 1 ? 0 : Math.pow(Math.sin(Math.PI * t), 0.6) * 0.8;
    for (let x = 0; x < w; x++) {
      const k = Math.min(1, band * (0.75 + 0.5 * scratch[x]) * (0.85 + 0.3 * r()));
      const i = (y * w + x) * 4;
      const paint = [58, 61, 66], steel = [168, 172, 177];
      for (let c = 0; c < 3; c++) color[i + c] = paint[c] + (steel[c] - paint[c]) * k;
      color[i + 3] = 255;
      rm[i] = 255; rm[i + 1] = (0.48 - 0.2 * k) * 255; rm[i + 2] = (0.15 + 0.8 * k) * 255; rm[i + 3] = 255;
    }
  }
  return { color, rm, w, h };
}

// ------------------------------------------------------------------ geometry helpers
const smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// The right half's center line in the wheel's plane (x right, y up), from inside the hub out and up into the grip.
const ARM_PATH = [[0.035, 0], [0.07, -0.004], [0.105, -0.012], [0.14, -0.011], [0.161, 0.006], [0.171, 0.04], [0.173, 0.075], [0.169, 0.108]];
const GRIP = { arm: [0.012, 0.011], grip: [0.0172, 0.015], groove: [0.025, 0.105], fingers: 4, depth: 0.0022 };

/**
 * A swept tube along a planar path with an elliptic cross-section that may change along the way; round caps at both
 * ends. section(center, theta) -> [a, b] = radius toward the path's left (in plane) and along +z.
 */
function sweep(THREE, path, { segs, radial, section, uvScale = 0.02 }) {
  const curve = new THREE.CatmullRomCurve3(path.map(([x, y]) => new THREE.Vector3(x, y, 0)), false, 'centripetal');
  const len = curve.getLength(), rings = [];
  const ring = (c, T, scale, s) => rings.push({ c, T, scale, s });
  const capSteps = Math.max(2, Math.round(radial / 4));
  const t0 = curve.getTangentAt(0), t1 = curve.getTangentAt(1), p0 = curve.getPointAt(0), p1 = curve.getPointAt(1);
  const r0 = section(p0, 0)[0], r1 = section(p1, 0)[0];
  for (let k = capSteps; k >= 1; k--) { const f = (k / capSteps) * Math.PI / 2; ring(p0.clone().addScaledVector(t0, -r0 * Math.sin(f)), t0, Math.cos(f), -r0 * Math.sin(f)); }
  for (let i = 0; i <= segs; i++) { const u = i / segs; ring(curve.getPointAt(u), curve.getTangentAt(u), 1, u * len); }
  for (let k = 1; k <= capSteps; k++) { const f = (k / capSteps) * Math.PI / 2; ring(p1.clone().addScaledVector(t1, r1 * Math.sin(f)), t1, Math.cos(f), len + r1 * Math.sin(f)); }
  const pos = [], uv = [], idx = [], cols = radial + 1;
  for (const { c, T, scale, s } of rings) {
    const N = new THREE.Vector3(-T.y, T.x, 0).normalize();
    for (let j = 0; j <= radial; j++) {
      const th = (j / radial) * Math.PI * 2, [a, b] = section(c, th);
      const ca = Math.cos(th), sa = Math.sin(th);
      pos.push(c.x + N.x * a * ca * scale, c.y + N.y * a * ca * scale, c.z + b * sa * scale);
      uv.push((th / (Math.PI * 2)) * (Math.PI * (a + b)) / uvScale, s / uvScale);
    }
  }
  for (let i = 0; i < rings.length - 1; i++) for (let j = 0; j < radial; j++) {
    const a = i * cols + j, b = a + cols;
    idx.push(a, a + 1, b, b, a + 1, b + 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  // the seam (theta 0 = 2 pi) shares positions but not vertices: average its normals so no crease shows
  const n = g.attributes.normal;
  for (let i = 0; i < rings.length; i++) {
    const a = i * cols, b = a + radial, v = new THREE.Vector3(n.getX(a) + n.getX(b), n.getY(a) + n.getY(b), n.getZ(a) + n.getZ(b)).normalize();
    n.setXYZ(a, v.x, v.y, v.z); n.setXYZ(b, v.x, v.y, v.z);
  }
  return g;
}

function mirrorX(THREE, g) {
  const m = g.clone();
  m.applyMatrix4(new THREE.Matrix4().makeScale(-1, 1, 1));
  const ix = m.index.array;
  for (let i = 0; i < ix.length; i += 3) { const t = ix[i + 1]; ix[i + 1] = ix[i + 2]; ix[i + 2] = t; }
  m.computeVertexNormals();
  return m;
}

function gripGeometry(THREE, D) {
  const section = (c, th) => {
    const g = smooth(-0.004, 0.04, c.y);
    let a = GRIP.arm[0] + (GRIP.grip[0] - GRIP.arm[0]) * g, b = GRIP.arm[1] + (GRIP.grip[1] - GRIP.arm[1]) * g;
    if (D.grooves && c.y > GRIP.groove[0] && c.y < GRIP.groove[1]) {
      // finger contours on the forward face (-z, where the fingers wrap around), one per finger
      const f = (c.y - GRIP.groove[0]) / (GRIP.groove[1] - GRIP.groove[0]);
      const ridge = 0.5 - 0.5 * Math.cos(f * GRIP.fingers * Math.PI * 2);           // 0 at the ridges, 1 in a groove
      const fade = Math.sin(f * Math.PI) ** 0.5, w = Math.max(0, -Math.sin(th)) ** 1.5;
      const cut = GRIP.depth * ridge * fade * w;
      a -= cut * Math.abs(Math.cos(th)) * 0.4; b -= cut;
    }
    return [a, b];
  };
  return sweep(THREE, ARM_PATH, { segs: D.segs, radial: D.radial, section });
}

function roundedRect(THREE, w, h, r) {
  const s = new THREE.Shape(), x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
  return s;
}
// a rounded slab centered on the origin, depth along z
function slab(THREE, w, h, d, r, bevel, curveSegments, bevelSegments) {
  const g = new THREE.ExtrudeGeometry(roundedRect(THREE, w - 2 * bevel, h - 2 * bevel, Math.max(0.0005, r - bevel)),
    { depth: Math.max(0.0002, d - 2 * bevel), bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelSegments, curveSegments });
  g.translate(0, 0, -(d - 2 * bevel) / 2);
  // ExtrudeGeometry's uv is in meters: 1 texture tile per 2 cm, the same grain size as the grips
  const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 0.02, uv.getY(i) / 0.02);
  return g;
}
const tubeZ = (THREE, r, len, radial) => { const g = new THREE.CylinderGeometry(r, r, len, radial, 1, false); g.rotateX(Math.PI / 2); return g; };

// ------------------------------------------------------------------ materials (shared by every level)
function makeMaterials(THREE, colors) {
  const tex = (data, w, h, repeat = true) => {
    const t = new THREE.DataTexture(data, w, h, THREE.RGBAFormat);
    if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true;
    t.needsUpdate = true; return t;
  };
  const grain = tex(normalMapFrom(grainHeight(128), 128, 6), 128, 128);
  const fine = tex(normalMapFrom(valueNoise(64, 32, 3), 64, 2), 64, 64);
  const paint = columnPaint();
  const colMap = tex(paint.color, paint.w, paint.h, false); colMap.colorSpace = THREE.SRGBColorSpace;
  const colRM = tex(paint.rm, paint.w, paint.h, false);
  const M = {
    // textured matte plastic grips (molded pebble grain)
    grip: new THREE.MeshStandardMaterial({ color: colors.grip, roughness: 0.78, metalness: 0, normalMap: grain, normalScale: new THREE.Vector2(0.5, 0.5) }),
    // satin plastic hub
    hub: new THREE.MeshStandardMaterial({ color: colors.hub, roughness: 0.5, metalness: 0, normalMap: grain, normalScale: new THREE.Vector2(0.15, 0.15) }),
    // a blank placard plate (brushed metal look, no text, no brand)
    placard: new THREE.MeshStandardMaterial({ color: colors.placard, roughness: 0.38, metalness: 0.85, normalMap: fine, normalScale: new THREE.Vector2(0.1, 0.1) }),
    switchBody: new THREE.MeshStandardMaterial({ color: 0x18191b, roughness: 0.6, metalness: 0 }),
    button: new THREE.MeshStandardMaterial({ color: colors.button, roughness: 0.7, metalness: 0 }),
    rocker: new THREE.MeshStandardMaterial({ color: 0x2c2e31, roughness: 0.55, metalness: 0 }),
    // painted steel column, polished where the boot rubs (map + roughness/metalness from columnPaint)
    column: new THREE.MeshStandardMaterial({ color: 0xffffff, map: colMap, roughnessMap: colRM, metalnessMap: colRM, roughness: 1, metalness: 1 }),
    ferrule: new THREE.MeshStandardMaterial({ color: 0x8c9196, roughness: 0.35, metalness: 0.9 }),
    boot: new THREE.MeshStandardMaterial({ color: 0x161616, roughness: 0.92, metalness: 0, side: THREE.DoubleSide, normalMap: fine, normalScale: new THREE.Vector2(0.3, 0.3) }),
    collar: new THREE.MeshStandardMaterial({ color: colors.collar, roughness: 0.55, metalness: 0.3, side: THREE.DoubleSide }),
    screw: new THREE.MeshStandardMaterial({ color: 0x9a9ea3, roughness: 0.3, metalness: 1 }),
  };
  M.textures = [grain, fine, colMap, colRM];
  return M;
}

// ------------------------------------------------------------------ one level of detail
function buildLevel(THREE, M, D, key) {
  const wheel = new THREE.Group(); wheel.name = `yoke-wheel-${key}`;
  const fixed = new THREE.Group(); fixed.name = `yoke-fixed-${key}`;
  const mesh = (g, m, parent, name) => { const o = new THREE.Mesh(g, m); o.name = name; parent.add(o); return o; };
  const { hubWidth: hw, hubHeight: hh, hubDepth: hd } = YOKE, colR = YOKE.columnDiameter / 2;

  // grips (right built, left mirrored)
  const right = gripGeometry(THREE, D);
  mesh(right, M.grip, wheel, 'grip-right');
  mesh(mirrorX(THREE, right), M.grip, wheel, 'grip-left');

  // hub and its blank placard on the pilot's side
  mesh(slab(THREE, hw, hh, hd, 0.022, 0.008, D.hubCurve, D.hubBevel), M.hub, wheel, 'hub');
  const plate = slab(THREE, 0.082, 0.036, 0.0016, 0.004, D.hubBevel > 1 ? 0.0006 : 0, Math.max(2, D.hubCurve / 2), 1);
  plate.translate(0, 0.004, hd / 2 + 0.0006);
  mesh(plate, M.placard, wheel, 'placard');

  // column tube from the hub's front face forward through the panel, with a metal ferrule at the hub
  const colLen = YOKE.neutralExtension + YOKE.travelAft + 0.12, colGeo = tubeZ(THREE, colR, colLen, D.column);
  // uv v: 0 at the hub .. 1 at the far end (columnPaint rows)
  { const p = colGeo.attributes.position, uv = colGeo.attributes.uv; for (let i = 0; i < p.count; i++) uv.setY(i, (colLen / 2 - p.getZ(i)) / colLen); }
  colGeo.translate(0, 0, -hd / 2 - colLen / 2);
  mesh(colGeo, M.column, wheel, 'column');
  const fer = tubeZ(THREE, colR + 0.005, 0.02, D.column); fer.translate(0, 0, -hd / 2 - 0.01 + 0.002);
  mesh(fer, M.ferrule, wheel, 'ferrule');

  // left grip: electric trim rocker on the pilot's side near the top (thumb), push-to-talk on the outboard side
  if (D.switches) {
    const top = new THREE.Vector3(-0.1715, 0.094, GRIP.grip[1] - 0.001);       // pilot-side face of the left grip
    const housing = slab(THREE, 0.016, 0.026, 0.006, 0.004, D.switches === 'full' ? 0.0012 : 0, D.switches === 'full' ? 6 : 2, 1);
    housing.translate(top.x, top.y, top.z + 0.002);
    mesh(housing, M.switchBody, wheel, 'trim-switch');
    if (D.switches === 'full') {
      const rock = slab(THREE, 0.009, 0.018, 0.004, 0.003, 0.001, 6, 2); rock.translate(top.x, top.y, top.z + 0.006);
      mesh(rock, M.rocker, wheel, 'trim-rocker');
      for (const dy of [-0.0045, 0, 0.0045]) { const r = new THREE.BoxGeometry(0.0075, 0.0011, 0.0012); r.translate(top.x, top.y + dy, top.z + 0.0085); mesh(r, M.rocker, wheel, 'trim-rocker-ridge'); }
    } else if (D.switches === 'simple') {
      const rock = new THREE.BoxGeometry(0.009, 0.018, 0.003); rock.translate(top.x, top.y, top.z + 0.006); mesh(rock, M.rocker, wheel, 'trim-rocker');
    }
    const side = new THREE.Vector3(-0.173 - GRIP.grip[0] + 0.002, 0.068, -0.002);   // outboard face of the left grip
    const seg = D.switches === 'full' ? 20 : D.switches === 'simple' ? 10 : 6;
    const bezel = new THREE.CylinderGeometry(0.0085, 0.0085, 0.004, seg); bezel.rotateZ(Math.PI / 2); bezel.translate(side.x - 0.001, side.y, side.z);
    mesh(bezel, M.switchBody, wheel, 'ptt-bezel');
    if (D.switches !== 'box') {
      const btn = new THREE.CylinderGeometry(0.0058, 0.006, 0.004, seg); btn.rotateZ(Math.PI / 2); btn.translate(side.x - 0.004, side.y, side.z);
      mesh(btn, M.button, wheel, 'ptt-button');
    }
  }

  // collar (bezel ring on the panel) and the rubber boot inside it: they stay put while the column slides
  const cr = YOKE.collarRadius, cd = YOKE.collarDepth, hole = YOKE.collarHole, lip = YOKE.bootLip;
  const ringPts = [[hole, -0.004], [hole, cd - 0.004], [hole + 0.003, cd], [cr - 0.008, cd], [cr - 0.002, cd - 0.006], [cr, cd - 0.014], [cr, 0], [cr, -0.004]]
    .map(([r, z]) => new THREE.Vector2(r, z));
  const collar = new THREE.LatheGeometry(ringPts, D.boot); collar.rotateX(Math.PI / 2);
  // LatheGeometry spins around y; rotateX(+90) turns its height (y) into +z, the pilot's side of the panel face
  mesh(collar, M.collar, fixed, 'collar');
  // boot: a short rubber bellows from the bezel's hole down to a lip around the tube
  const folds = D.boot >= 20 ? 3 : 1, bootPts = [];
  const steps = folds * 4;
  for (let i = 0; i <= steps; i++) {
    const f = i / steps, rr = hole - 0.0002 - (hole - 0.0002 - lip) * f, bump = folds > 1 ? 0.0012 * Math.sin(f * folds * Math.PI * 2) : 0;
    bootPts.push(new THREE.Vector2(Math.max(lip, rr + bump), cd - 0.003 - f * 0.012));
  }
  bootPts.push(new THREE.Vector2(lip, cd - 0.003 - 0.014));
  const boot = new THREE.LatheGeometry(bootPts, D.boot); boot.rotateX(Math.PI / 2);
  mesh(boot, M.boot, fixed, 'boot');
  if (D.screws) for (let k = 0; k < 3; k++) {
    const a = Math.PI / 2 + (k * Math.PI * 2) / 3, sc = new THREE.CylinderGeometry(0.0035, 0.0038, 0.0016, D.boot >= 40 ? 14 : 8);
    sc.rotateX(Math.PI / 2); sc.translate(Math.cos(a) * (cr - 0.0085), Math.sin(a) * (cr - 0.0085), cd + 0.0004);
    mesh(sc, M.screw, fixed, 'collar-screw');
  }
  return { key, wheel, fixed };
}

function countTriangles(root) {
  let triangles = 0, drawCalls = 0;
  root.traverse((o) => {
    if (!o.isMesh) return;
    const g = o.geometry; drawCalls++;
    triangles += (g.index ? g.index.count : g.attributes.position.count) / 3;
  });
  return { triangles: Math.round(triangles), drawCalls };
}

/**
 * Build the control wheel. Options:
 *   level   'high' | 'medium' | 'low' | 'auto' (default 'high'; 'auto' picks by camera distance in update(camera))
 *   levels  which levels to build (default all three)
 *   colors  { grip, hub, placard, button, collar } hex numbers
 *   pitch, roll  the starting position (-1 .. 1)
 */
export function buildYoke(THREE, options = {}) {
  if (!THREE || !THREE.Group) throw new Error('buildYoke(THREE, options): pass the three.js module as the first argument');
  const colors = { grip: 0x232427, hub: 0x2a2b2e, placard: 0xb9bcc0, button: 0x101010, collar: 0x26282c, ...(options.colors || {}) };
  const M = makeMaterials(THREE, colors);
  const group = new THREE.Group(); group.name = 'yoke';
  const slide = new THREE.Group(); slide.name = 'yoke-slide';            // moves along z with pitch
  const wheel = new THREE.Group(); wheel.name = 'yoke-turn';             // turns about z with roll
  const wheelZ = YOKE.neutralExtension + YOKE.hubDepth / 2;              // the hub's center at neutral
  wheel.position.z = wheelZ;
  slide.add(wheel); group.add(slide);

  const built = (options.levels || YOKE_LEVELS).filter((k) => DETAIL[k]);
  const levels = {};
  for (const k of built) {
    const L = buildLevel(THREE, M, DETAIL[k], k);
    wheel.add(L.wheel); group.add(L.fixed);
    levels[k] = L;
  }

  // named anchors: hands go on the grips, a panel lines up with columnBase
  const anchor = (name, parent, x, y, z) => { const o = new THREE.Object3D(); o.name = name; o.position.set(x, y, z); parent.add(o); return o; };
  const anchors = {
    gripLeft: anchor('gripLeft', wheel, -0.172, 0.065, 0),
    gripRight: anchor('gripRight', wheel, 0.172, 0.065, 0),
    hub: anchor('hub', wheel, 0, 0, YOKE.hubDepth / 2),
    columnBase: anchor('columnBase', group, 0, 0, 0),
  };

  let state = yokeState(options.pitch, options.roll), choice = 'high', current = built[0];
  function pose() { slide.position.z = state.travel; wheel.rotation.z = state.wheelAngle; }
  function show(k) { current = k; for (const key of built) { levels[key].wheel.visible = key === k; levels[key].fixed.visible = key === k; } }
  function setLevel(k) {
    choice = k === 'auto' ? 'auto' : built.includes(k) ? k : built[0];
    if (choice !== 'auto') show(choice);
    return choice;
  }
  const tmp = new THREE.Vector3();
  /** For level 'auto': pick the level from the camera's distance to the hub (10 % hysteresis). */
  function update(camera) {
    if (choice !== 'auto' || !camera) return current;
    group.updateWorldMatrix(true, true);
    const d = camera.getWorldPosition(tmp).distanceTo(anchors.hub.getWorldPosition(new THREE.Vector3()));
    const order = built, i = order.indexOf(current);
    const limit = (k) => YOKE_LOD_DISTANCE[k] ?? 0;
    let want = order[0];
    for (const k of order) if (d >= limit(k) * (order.indexOf(k) <= i ? 0.9 : 1.1)) want = k;
    if (want !== current) show(want);
    return current;
  }

  setLevel(options.level || 'high');
  pose();

  const api = {
    kind: 'yoke', axes: ['pitch', 'roll'], group, anchors, levels, builtLevels: built.slice(), materials: M, dims: YOKE,
    get state() { return { ...state }; },
    get level() { return current; }, get levelChoice() { return choice; },
    setPitch(v) { state = yokeState(v, state.roll); pose(); return api.state; },
    setRoll(v) { state = yokeState(state.pitch, v); pose(); return api.state; },
    /** Set both at once: { pitch, roll } (missing ones keep their value). */
    set(s = {}) { state = yokeState(s.pitch ?? state.pitch, s.roll ?? state.roll); pose(); return api.state; },
    /** The airplane control inputs this position makes: { elevator, aileron, rudder } (Hangar update({ controls })). */
    controls() { return surfaceControls(state); },
    setLevel, update,
    /** Triangles and draw calls per built level, and the distance where 'auto' switches to it. */
    lodStats() {
      return Object.fromEntries(built.map((k) => {
        const a = countTriangles(levels[k].wheel), b = countTriangles(levels[k].fixed);
        return [k, { triangles: a.triangles + b.triangles, drawCalls: a.drawCalls + b.drawCalls, distance: YOKE_LOD_DISTANCE[k] ?? 0 }];
      }));
    },
    dispose() {
      group.parent?.remove(group);
      group.traverse((o) => { if (o.isMesh) o.geometry.dispose(); });
      for (const m of Object.values(M)) if (m && m.isMaterial) m.dispose();
      for (const t of M.textures) t.dispose();
    },
  };
  return api;
}

export { clamp1 };
