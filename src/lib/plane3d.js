// plane3d.js - one shared three.js scene of the AvioWeave Hangar's trainers for every course that shows an airplane.
// Courses never draw cartoon airplanes: they describe a scene and this module renders the real model. The default
// airplane is Spindle (a high-wing trainer with lift struts, fixed tricycle gear and a cabin door each side); Needle
// (a low-wing trainer with retractable gear and a sliding canopy) is the second airplane, for retractable gear and for
// comparing the two types (`model: 'needle'`, or `compare: true` for both side by side).
//
//   import { mountPlane, planeThumb } from '../../lib/plane3d.js';
//   mountPlane(container, { view: 'q-front', hl: ['fuselage'], alt: 'Airplane, one part highlighted' }, { width, height });
//   planeThumb(container, scene, { width, height });   // a cached still (img) from the same renderer
//
// Scene spec (plain JSON, so it can be cached and unit-tested):
//   model   'spindle' (default: high wing, struts, fixed gear, doors) | 'needle' (low wing, retractable gear, canopy)
//   compare true = Spindle on the left half, Needle on the right half ('swap' = Needle left, Spindle right), the same camera preset on each (hl/pose apply
//           to both; arrows, labels, axes and cockpit insets are single-airplane features)
//   view    camera preset (PRESETS below): 'q-front' | 'q-rear' | 'left' | 'top' | 'front' | 'rear' | 'cockpit' |
//           'tail' | 'tail-rear' | 'tail-above' | 'wing-rear' | 'nose' | 'gear'
//   hl      course part ids (src/lib/plane3d-parts.js PART_MESHES): tinted + outlined in the site accent, rest dimmed
//   pose    the airplane's state (hangar needle/state.js; Spindle takes the same fields and ignores gear): { controls: { aileron, elevator, rudder }, flaps, trim, gear, rpm, lights }
//   loop    { surface: 'aileron' | 'elevator' | 'rudder' | 'flaps' | 'trim', amp, period }  a short back-and-forth
//   attitude { bank, pitch, yaw } degrees (bank + = right wing down, pitch + = nose up, yaw + = nose right)
//   axis    'longitudinal' | 'lateral' | 'vertical': a line through the center of gravity, with a curved arrow
//   swing   { deg, period }: rock the airplane around `axis` (its control surface moves with it)
//   flight  true = in the air: propeller turning, no ground (Needle: gear up; Spindle's gear is fixed)
//   yoke    the AvioWeave Cockpit's 3D control wheel, driving Needle's elevator and ailerons through the same loop:
//           'pitch' (pulled back, centered, pushed forward), 'roll' (left, right) or { pitch, roll } (eases from center to
//           there and back). Shown as an inset beside the airplane; `yokeOnly: true` shows the wheel alone.
//   cockpit the AvioWeave Cockpit's other 3D controls (0.4.0), drawn beside the airplane through addInset() and driving
//           it with the same hook-up as the cockpit demo (rudder from the pedals, trim, flaps, rpm from the knobs):
//           { part: 'engine' | 'pedals' | 'trim' | 'flaps', set: { ...state }, move, still, placards }
//             engine  set { throttle, mixture, carbHeat } (1 = pushed in); move 'throttle' | 'mixture' | 'carbHeat' runs
//                     that knob's Animate loop; placards: false hides THROTTLE / MIXTURE / CARB HEAT (shape + color only)
//             pedals  set { yaw, brakeLeft, brakeRight }; move 'yaw' (left, right), 'steer' (the demo loop with the toe
//                     brakes) or 'to' (eases from even to `set` and back)
//             trim    set { trim } (+ = nose up); move true = roll nose up, nose down and back
//             flaps   set { deg, command } (the switch: -1 UP, 0 center, +1 DN); move true = 0, 10, 20, 30, then up
//           `still` = the state for still frames of a moving scene (default `set`). `cockpitOnly: true` shows the part
//           alone (no airplane).
//   caption true = a one-line caption of what the controls do (cockpit explainControls / the part's own caption);
//           intros only, never questions
//   alt     text for screen readers (never the answer in a question)
//   arrows  [{ from: [x, y, z], to: [x, y, z], color, width, frame }]: 3D force arrows in metres from the center of
//           gravity (x right, y up, z toward the tail); frame 'body' (default) turns with the airplane's attitude,
//           'world' stays level (a weight arrow, the parts of a tilted lift). Drawn over the airplane.
//   labels  [{ at: [x, y, z], text, frame, align }]: words beside points (live scenes only; stills leave them out).
//           Questions must not label the answer.
//   note    a small corner caption (live scenes only), e.g. '30° bank'
//   ground  { y }: a runway under the airplane, its surface at world height y metres (the wheels touch at 0)
//   transparent  true = no background (stills to lay over a drawing)
//   night   true = a dark night sky, the airframe unlit: only Needle's own lights show (default lights: position lights
//           and the anti-collision beacon; strobes off). 'moon' = the same with a faint moonlit airframe (intros).
//           Each light shines only into its real coverage (the hangar's visibility.js): red left wingtip and green right
//           wingtip forward through 110 degrees to their own side, white tail light 140 degrees aft, beacon all round.
//   blink   with night: the beacon flashes at its real rate (live scenes; still frames show it lit)
//   from    { az, el, dist } where the viewer is, seen from the airplane: az degrees clockwise from its nose (0 = dead
//           ahead of it, 90 = off its right wingtip, 180 = behind it, 270 = off its left wingtip), el degrees above
//           (negative = below), dist metres from its center of gravity. Overrides `view`; the camera zooms so the
//           airplane fills the picture at any distance (`fit` = half-width in metres, default 7.5; `look` = [x, y, z]
//           metres from the center of gravity to aim at instead of it).
//   zoom    > 1 moves the camera back (the airplane looks smaller), < 1 closer
//
// Placing a course's drawing on the airplane: projectPoint(spec, width, height, [x, y, z]) gives the pixel where a
// model point (metres; nose toward -z, up +y, right wing +x) appears in a picture of `spec` at that size, with the
// same camera and attitude math as the renderer (pure: no three.js). planeComposite() layers a course's SVG, one or
// more airplane stills and an SVG on top, so labels and arrows can point at real parts of the model.
//
// Three.js and the model load lazily on the first mount (the landing page and other courses never fetch them). One
// WebGL renderer and one canvas for the whole page: it moves into whichever container shows a scene; thumbnails are
// stills copied out of it. Render on demand: frames only run while a scene moves, the canvas is on the page and the
// tab is visible; prefers-reduced-motion shows still frames. No WebGL = a plain text note, the course still works.
import { PART_MESHES_BY_MODEL, resolvePart, regionOf } from './plane3d-parts.js';

export const ACCENT = 0x20def2;
export const BACKGROUND = 0x1b3a52;   // between the site's card (#0d263e) and border (#214358) blues, lighter for contrast
export const NIGHT_BACKGROUND = 0x02050b;   // a clear night sky, darker than the site's darkest blue

/** Where the camera sits for a `from` spec, in the model frame (nose toward -Z, right +X, up +Y), around point `c`. */
export function eyeFrom(from, c = { x: 0, y: 0, z: 0 }) {
  const az = (from.az || 0) * Math.PI / 180, el = (from.el || 0) * Math.PI / 180, d = from.dist || 250;
  return { x: c.x + d * Math.sin(az) * Math.cos(el), y: c.y + d * Math.sin(el), z: c.z - d * Math.cos(az) * Math.cos(el) };
}
/** The lights a night scene turns on (position lights + beacon unless the pose says otherwise). */
export const nightLights = (spec) => ({ nav: true, beacon: true, strobe: false, landing: false, taxi: false, panel: false, ...(spec.pose?.lights || {}) });
const HANGAR = new URL('../../vendor/avioweave-hangar/src/', import.meta.url).href;
const COCKPIT = new URL('../../vendor/avioweave-cockpit/src/three/', import.meta.url).href;
/** Does this scene need the cockpit library's 0.4.0 parts (loaded on first use only)? */
export const needsCockpitParts = (spec) => !!(spec && spec.cockpit && spec.cockpit.part);
export const COCKPIT_PARTS = ['engine', 'pedals', 'trim', 'flaps'];

/** Camera presets: direction from the target (normalized here), distance in metres at a 1.43 aspect, target, up. */
export const PRESETS = {
  'q-front': { dir: [-0.78, 0.42, -0.9], dist: 13.5, target: [0, 1.1, 0.1], label: 'three-quarter front view' },
  'q-rear': { dir: [-0.8, 0.5, 0.95], dist: 14, target: [0, 1.3, 0.6], label: 'three-quarter rear view' },
  left: { dir: [-1, 0.06, 0], dist: 15, target: [0, 1.4, 0.1], label: 'left side view' },
  top: { dir: [0, 1, 0.0001], dist: 19, target: [0, 1.2, 0.2], up: [0, 0, -1], label: 'view from above' },
  front: { dir: [0, 0.12, -1], dist: 12.5, target: [0, 1.3, 0], label: 'front view' },
  rear: { dir: [0, 0.16, 1], dist: 12.5, target: [0, 1.3, 0], label: 'view from behind' },
  cockpit: { eye: [-0.21, 1.86, -0.86], target: [-0.21, 1.55, -3.2], fov: 62, label: "pilot's view" },
  'left-close': { dir: [-1, 0.14, 0.05], dist: 10.5, target: [0, 1.45, 0.9], label: 'left side, closer' },
  tail: { dir: [-0.85, 0.55, 0.75], dist: 8.5, target: [0, 1.75, 3.1], label: 'close view of the tail' },
  'tail-rear': { dir: [0, 0.3, 1], dist: 8, target: [0, 1.75, 3.3], label: 'the tail from behind' },
  'tail-above': { dir: [0, 1, 0.42], dist: 5.2, target: [0, 1.7, 3.4], label: 'the tail from behind and above' },
  'wing-rear': { dir: [-0.55, 0.95, 1], dist: 13, target: [0, 1.1, -0.4], label: 'the wings from behind and above' },
  nose: { dir: [-0.85, 0.35, -1], dist: 7.5, target: [0, 1.2, -2.9], label: 'close view of the nose' },
  gear: { dir: [-0.8, 0.12, -1], dist: 10.5, target: [0, 0.75, -1.4], label: 'low front view' },
};
export const SURFACES = ['aileron', 'elevator', 'rudder', 'flaps', 'trim'];
const AXIS_SURFACE = { longitudinal: 'aileron', lateral: 'elevator', vertical: 'rudder' };
/** Needle's center of gravity (hangar balance.js, one occupant, full fuel): the pivot for `attitude`. */
export const NEEDLE_CG = { x: 0, y: 1.1557, z: -1.2216 };
/** Spindle's center of gravity (hangar spindle/balance.js, one occupant, full fuel). */
export const SPINDLE_CG = { x: 0, y: 1.6634, z: -1.6717 };
export const MODELS3D = ['spindle', 'needle'];
export const DEFAULT_MODEL = 'spindle';
export const CG_BY_MODEL = { spindle: SPINDLE_CG, needle: NEEDLE_CG };
/** Which airplane a spec draws ('spindle' unless it asks for 'needle'). */
export const modelOf = (spec) => (spec && spec.model === 'needle' ? 'needle' : DEFAULT_MODEL);
/** Spindle sits higher (its wing is on top of the cabin) and its tail is farther aft: the presets aimed for it. */
const SPINDLE_AIM = {   // Spindle: 11 m span (Needle 10 m), the wing 1 m higher, the tail 0.5 m farther aft
  'q-front': { target: [0, 1.4, -0.1], dist: 16.5 }, 'q-rear': { target: [0, 1.6, 0.4], dist: 17 }, left: { target: [0, 1.5, 0.15] },
  top: { target: [0, 1.4, 0.15], dist: 20 }, front: { target: [0, 1.45, 0], dist: 13.5 }, rear: { target: [0, 1.5, 0], dist: 13.5 },
  cockpit: { eye: [-0.27, 2.05, -1.3], target: [-0.27, 1.72, -3.8] },
  'left-close': { target: [0, 1.6, 0.6], dist: 12.5 }, tail: { target: [0, 1.95, 3.5], dist: 10 }, 'tail-rear': { target: [0, 2.0, 3.8], dist: 9 },
  'tail-above': { target: [0, 1.9, 3.8], dist: 7.2 }, 'wing-rear': { target: [0, 1.8, -0.8], dist: 17 }, nose: { target: [0, 1.4, -2.9], dist: 9.5 },
  gear: { target: [0, 0.95, -1.7], dist: 14 },
};
export const PRESETS_BY_MODEL = { needle: PRESETS, spindle: Object.fromEntries(Object.entries(PRESETS).map(([k, v]) => [k, { ...v, ...(SPINDLE_AIM[k] || {}) }])) };
/** The camera preset for a spec on its airplane. */
export const presetFor = (spec) => { const P = PRESETS_BY_MODEL[modelOf(spec)]; return P[spec && spec.view] || P['q-front']; };

// ------------------------------------------------------------------ projection (pure, unit-tested)
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a) => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
/** The camera for `spec` at an aspect ratio: { eye, target, up, fov } (same numbers the renderer uses; preset views only, not `from`). */
export function cameraFor(spec, aspect) {
  const p = presetFor(spec);
  if (p.eye) return { eye: p.eye, target: p.target, up: [0, 1, 0], fov: p.fov || 28 };
  const d = norm(p.dir), dist = p.dist * Math.max(1, 1.43 / aspect) * (spec.zoom || 1);
  return { eye: [p.target[0] + d[0] * dist, p.target[1] + d[1] * dist, p.target[2] + d[2] * dist], target: p.target, up: p.up || [0, 1, 0], fov: p.fov || 28 };
}
/** A model point turned by spec.attitude about the CG (three.js Euler 'YXZ', as the renderer's pivot). */
export function attitudePoint(spec, pt) {
  const a = { bank: 0, pitch: 0, yaw: 0, ...(spec.attitude || {}) }, r = Math.PI / 180;
  const ax = a.pitch * r, ay = -a.yaw * r, az = -a.bank * r;
  const C = CG_BY_MODEL[modelOf(spec)];
  let [x, y, z] = sub(pt, [C.x, C.y, C.z]);
  [x, y] = [x * Math.cos(az) - y * Math.sin(az), x * Math.sin(az) + y * Math.cos(az)];   // Rz first
  [y, z] = [y * Math.cos(ax) - z * Math.sin(ax), y * Math.sin(ax) + z * Math.cos(ax)];   // then Rx
  [x, z] = [x * Math.cos(ay) + z * Math.sin(ay), -x * Math.sin(ay) + z * Math.cos(ay)];  // then Ry
  return [x + C.x, y + C.y, z + C.z];
}
/** Where model point `pt` ([x, y, z] metres) appears in a width x height picture of `spec`: { x, y } pixels. */
export function projectPoint(spec, width, height, pt) {
  const cam = cameraFor(spec, width / height);
  const f = norm(sub(cam.target, cam.eye)), r = norm(cross(f, cam.up)), u = cross(r, f);
  const v = sub(attitudePoint(spec, pt), cam.eye);
  const t = Math.tan((cam.fov * Math.PI) / 360), depth = dot(v, f);
  const nx = dot(v, r) / (depth * t * (width / height)), ny = dot(v, u) / (depth * t);
  return { x: ((nx + 1) / 2) * width, y: ((1 - ny) / 2) * height };
}

let webglOk = null;
/** Can this browser make a WebGL context? (cached) */
export function webglAvailable() {
  if (webglOk !== null) return webglOk;
  try {
    const c = document.createElement('canvas');
    webglOk = !!(c.getContext('webgl2') || c.getContext('webgl'));
  } catch { webglOk = false; }
  return webglOk;
}
export const NO_WEBGL_TEXT = 'The 3D view of the airplane needs WebGL, which this browser has turned off or does not support. The questions still work from the words alone.';
const reducedMotion = () => !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

// ------------------------------------------------------------------ the engine (one per page)
let enginePromise = null, engine = null, loadError = null;
const stats = { loads: 0, renders: 0, stills: 0, mounts: 0, loadMs: null, firstRenderMs: null, error: null, software: null, slow: false };
export const plane3dStats = () => ({ ...stats, ready: !!engine, canvases: engine ? 1 : 0, live: engine?.liveKey() || null, highlighted: engine?.highlighted() || [] });

/** Load three.js + the hangar's trainers and build the shared scene (once). Resolves to the engine API. */
export function loadPlane3d() {
  if (enginePromise) return enginePromise;
  const t0 = performance.now();
  stats.loads++;
  enginePromise = (async () => {
    const [THREE, { buildNeedle }, { cg }, { buildSpindle }, { cg: spindleCg }, yokeMod] = await Promise.all([
      import('three'), import(HANGAR + 'models/needle/needle.js'), import(HANGAR + 'models/needle/balance.js'),
      import(HANGAR + 'models/spindle/spindle.js'), import(HANGAR + 'models/spindle/balance.js'), import(COCKPIT + 'yoke.js')]);
    engine = makeEngine(THREE, {
      spindle: { build: () => buildSpindle({ level: 'high', levels: ['high'], mode: 'sim', registration: false }), cg: spindleCg({ occupants: 1, fuel: 'full' }) },
      needle: { build: () => buildNeedle({ level: 'high', levels: ['high'], mode: 'sim', jacks: false }), cg: cg({ occupants: 1, fuel: 'full' }) },
    }, yokeMod);
    stats.loadMs = Math.round(performance.now() - t0);
    return engine;
  })().catch((e) => { loadError = e; stats.error = String(e?.message || e); enginePromise = null; throw e; });
  return enginePromise;
}
export const getPlane3d = () => engine;

function makeEngine(THREE, builders, yokeMod) {
  const canvas = document.createElement('canvas');
  canvas.className = 'plane3d-canvas';
  // alpha: so a `transparent` still can sit on a course drawing (every other scene paints its own background)
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.localClippingEnabled = true;
  const scene = new THREE.Scene();
  const dayBg = new THREE.Color(BACKGROUND), nightBg = new THREE.Color(NIGHT_BACKGROUND);
  scene.background = dayBg;
  const hemi = new THREE.HemisphereLight(0xe8f2ff, 0x5a5648, 1.5);
  const sun = new THREE.DirectionalLight(0xfff6e8, 2.6); sun.position.set(-7, 12, -5);
  const fill = new THREE.DirectionalLight(0xdfe9ff, 0.8); fill.position.set(8, 4, 9);
  scene.add(hemi, sun, fill);
  const LIGHT = [[hemi, 1.5], [sun, 2.6], [fill, 0.8]];
  const camera = new THREE.PerspectiveCamera(28, 1.43, 0.1, 200);
  // A software renderer (no GPU) or slow frames: show still frames instead of loops, so the page stays responsive.
  let software = false;
  try {
    const gl = renderer.getContext(), info = gl.getExtension('WEBGL_debug_renderer_info');
    software = /swiftshader|llvmpipe|software|basic render/i.test(info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : '');
  } catch { /* unknown: assume a GPU */ }
  let slow = software, frameMs = [];
  stats.software = software;

  // Each airplane at the high level only (realistic 'sim' mode), hung from its own pivot at its center of gravity so
  // attitude and the axes turn about the CG. Spindle is built at load; Needle the first time a scene asks for it.
  const rigs = {};
  const SKIP = new Set(['prop-disc', 'prop-heat-ring']);   // the blur disc and heater ring: not the part's outline
  function rigFor(model) {
    if (rigs[model]) return rigs[model];
    const b = builders[model], plane = b.build();
    const CG = new THREE.Vector3(0, b.cg.y, b.cg.z);
    const pivot = new THREE.Group(); pivot.position.copy(CG); scene.add(pivot);
    const inner = new THREE.Group(); inner.position.copy(CG).negate(); pivot.add(inner);
    inner.add(plane.group);
    const level = plane.levels.high.group;
    level.traverse((m) => { if (m.name === 'registration') m.visible = false; });   // plain paint: no tail number on either airplane
    // every mesh of the high level, with its names (own + ancestors) and rest-pose box, for the part table
    scene.updateMatrixWorld(true);
    const meshes = [], records = [];
    level.traverse((m) => {
      if (!m.isMesh || SKIP.has(m.name)) return;
      const names = [];
      for (let o = m; o && o !== level; o = o.parent) if (o.name) names.push(o.name);
      const box = new THREE.Box3().setFromObject(m), c = new THREE.Vector3(), s = new THREE.Vector3();
      box.getCenter(c); box.getSize(s);
      meshes.push(m);
      records.push({ names, named: !!m.name, parentName: m.parent?.name || '', center: { x: c.x, y: c.y, z: c.z }, size: { x: s.x, y: s.y, z: s.z } });
    });
    pivot.visible = false;
    return (rigs[model] = { model, plane, CG, pivot, inner, level, meshes, records, dark: false, keep: new Map(), hidden: [] });
  }
  let rig = rigFor(DEFAULT_MODEL);   // the airplane the current scene draws
  const plane = rig.plane;
  const ground = new THREE.Mesh(new THREE.CircleGeometry(7.5, 48), new THREE.MeshBasicMaterial({ color: 0x163246 }));
  ground.rotation.x = -Math.PI / 2; ground.position.set(0, (plane.groundY ?? 0) - 0.005, 0.2); scene.add(ground);

  // night (lights only): every part of the airframe drawn in the sky's own color (it still hides the lights behind it),
  // the clear light covers and the propeller blur hidden; the lamps and their halos are left as they are
  const nightMat = new THREE.MeshBasicMaterial({ color: NIGHT_BACKGROUND, toneMapped: false });
  const lampPart = (m) => /-lens$/.test(m.name);
  function setDark(on) {
    for (const r of Object.values(rigs)) {
      if (on && r.dark) { for (const m of r.hidden) m.visible = false; continue; }   // update() may show the blur again
      if (on === r.dark) continue;
      r.dark = on; r.hidden.length = 0;
      if (on) {
        r.level.traverse((m) => {
          if (!m.isMesh || lampPart(m) || m.userData.overlay) return;
          r.keep.set(m, { material: m.material, visible: m.visible });
          if (/-cover$/.test(m.name) || /prop-(disc|heat-ring)/.test(m.name) || m.material?.transparent) { m.visible = false; r.hidden.push(m); }
          else m.material = nightMat;
        });
      } else {
        for (const [m, k] of r.keep) { m.material = k.material; m.visible = k.visible; }
        r.keep.clear();
      }
    }
  }

  // highlight materials: a translucent accent fill and an accent outline (back faces pushed out along the normal)
  const outlineW = { value: 0.05 };
  const clipPlanes = [];   // { local, world } updated to the level's world matrix before each render
  const fillMats = new Map(), lineMats = new Map();
  const clipFor = (clip) => {
    if (!clip) return null;
    const local = new THREE.Plane(new THREE.Vector3(0, 0, clip.z === '<' ? -1 : 1), clip.z === '<' ? clip.at : -clip.at);
    const rec = { local, world: local.clone() }; clipPlanes.push(rec); return [rec.world];
  };
  const keyOf = (clip) => (clip ? clip.z + clip.at : '');
  function fillMat(clip) {
    const k = keyOf(clip);
    if (!fillMats.has(k)) fillMats.set(k, new THREE.MeshBasicMaterial({ color: ACCENT, transparent: true, opacity: 0.55, depthWrite: false,
      polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4, clippingPlanes: clipFor(clip), toneMapped: false }));
    return fillMats.get(k);
  }
  function lineMat(clip) {
    const k = keyOf(clip);
    if (!lineMats.has(k)) {
      const m = new THREE.MeshBasicMaterial({ color: ACCENT, side: THREE.BackSide, clippingPlanes: clipFor(clip), toneMapped: false });
      m.onBeforeCompile = (sh) => {
        sh.uniforms.outlineW = outlineW;
        sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float outlineW;')
          .replace('#include <begin_vertex>', 'vec3 transformed = vec3(position) + normalize(normal) * outlineW;');
      };
      m.customProgramCacheKey = () => 'plane3d-outline';
      lineMats.set(k, m);
    }
    return lineMats.get(k);
  }
  let overlays = [], hlIds = [], hlDim = 1, nightDim = 1;
  function highlight(ids = [], models = [rig.model]) {
    for (const o of overlays) o.parent?.remove(o);
    overlays = [];
    hlIds = [...ids];
    const names = [];
    for (const model of models) {
    const { meshes, records } = rigFor(model);
    const hits = new Map();
    for (const id of ids) if (PART_MESHES_BY_MODEL[model][id]) for (const h of resolvePart(id, records, model)) hits.set(h.index + keyOf(h.clip), h);   // compare: a part only one airplane has
    for (const { index, clip } of hits.values()) {
      const m = meshes[index];
      if (!m.geometry.attributes.normal) continue;
      for (const mat of [lineMat(clip), fillMat(clip)]) {
        const o = new THREE.Mesh(m.geometry, mat);
        o.renderOrder = mat.side === THREE.BackSide ? 5 : 6;
        o.userData.overlay = true; o.raycast = () => {};
        m.add(o); overlays.push(o);
      }
    }
    names.push(...[...hits.values()].map((h) => meshes[h.index].name || meshes[h.index].parent?.name || '(unnamed)'));
    }
    hlDim = ids.length ? 0.68 : 1;
    for (const [l, v] of LIGHT) l.intensity = v * hlDim * nightDim;
    return names;
  }

  // axes through the CG (they turn with the airplane: body axes), with a double-headed curved arrow
  const axisGroup = new THREE.Group(); rig.pivot.add(axisGroup);
  const axisMat = new THREE.MeshBasicMaterial({ color: ACCENT, toneMapped: false, depthTest: false, transparent: true, opacity: 0.95 });
  const arcMat = new THREE.MeshBasicMaterial({ color: 0xffd25a, toneMapped: false });
  const own = [];   // geometries made here, disposed with the engine
  const geo = (g) => { own.push(g); return g; };
  function rod(len, along) {
    const g = new THREE.Group();
    const m = new THREE.Mesh(geo(new THREE.CylinderGeometry(0.06, 0.06, len, 10)), axisMat); m.renderOrder = 8; g.add(m);
    if (along === 'x') g.rotation.z = Math.PI / 2; if (along === 'z') g.rotation.x = Math.PI / 2;
    return g;
  }
  function arcArrow(radius, spanDeg, startDeg) {
    const g = new THREE.Group(), span = spanDeg * Math.PI / 180, a0 = startDeg * Math.PI / 180;
    const tor = new THREE.Mesh(geo(new THREE.TorusGeometry(radius, 0.05, 8, 40, span)), arcMat); tor.rotation.z = a0; g.add(tor);
    for (const [a, dir] of [[a0, -1], [a0 + span, 1]]) {
      const cone = new THREE.Mesh(geo(new THREE.ConeGeometry(0.16, 0.42, 12)), arcMat);
      cone.position.set(radius * Math.cos(a), radius * Math.sin(a), 0);
      cone.rotation.z = a + (dir > 0 ? 0 : Math.PI);   // cone points along +y; tangent at angle a is a + 90 deg
      g.add(cone);
    }
    return g;
  }
  const AXES = {};
  {
    const dot = () => new THREE.Mesh(geo(new THREE.SphereGeometry(0.13, 16, 12)), axisMat);
    const lon = new THREE.Group(); lon.add(rod(10.5, 'z'), dot());
    const rollArc = arcArrow(1.7, 70, 55); rollArc.position.z = 4.9; lon.add(rollArc);   // behind the tail, around z
    const lat = new THREE.Group(); lat.add(rod(12, 'x'), dot());
    const pitchArc = arcArrow(2.6, 60, 150); pitchArc.rotation.y = Math.PI / 2; pitchArc.position.x = -5.6; lat.add(pitchArc);   // left, at the nose
    const ver = new THREE.Group(); ver.add(rod(4.2, 'y'), dot());
    const yawArc = arcArrow(4.9, 60, 60); yawArc.rotation.x = Math.PI / 2; ver.add(yawArc);   // flat, ahead of the nose
    for (const m of [lon, lat, ver]) m.children.forEach((c) => (c.renderOrder = 8));
    Object.assign(AXES, { longitudinal: lon, lateral: lat, vertical: ver });
    for (const g of Object.values(AXES)) { g.visible = false; axisGroup.add(g); }
  }

  // force arrows (spec.arrows): a shaft and a cone head, drawn over the airplane; body arrows ride on the pivot
  const arrowBody = new THREE.Group(), arrowWorld = new THREE.Group();
  rig.pivot.add(arrowBody); arrowWorld.position.copy(rig.CG); scene.add(arrowWorld);
  let arrowKey = '', arrowJunk = [];
  function setArrows(list = []) {
    const key = JSON.stringify(list);
    if (key === arrowKey) return;
    arrowKey = key;
    for (const o of arrowJunk) { o.parent?.remove(o); o.geometry?.dispose(); o.material?.dispose(); }
    arrowJunk = [];
    for (const a of list) {
      const from = new THREE.Vector3(...a.from), to = new THREE.Vector3(...a.to), d = to.clone().sub(from), len = d.length();
      if (len < 1e-3) continue;
      const w = a.width || 0.12, head = Math.min(len * 0.45, w * 5);
      const mat = new THREE.MeshBasicMaterial({ color: new THREE.Color(a.color || '#4aa3ff'), toneMapped: false, depthTest: false, transparent: true });
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(w, w, len - head, 12), mat);
      const cone = new THREE.Mesh(new THREE.ConeGeometry(w * 2.6, head, 16), mat.clone());
      const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize());
      shaft.quaternion.copy(q); cone.quaternion.copy(q);
      shaft.position.copy(from).addScaledVector(d, (len - head) / 2 / len);
      cone.position.copy(from).addScaledVector(d, (len - head / 2) / len);
      for (const m of [shaft, cone]) { m.renderOrder = 9; m.raycast = () => {}; (a.frame === 'world' ? arrowWorld : arrowBody).add(m); arrowJunk.push(m); }
    }
  }
  // a runway under the airplane (spec.ground): dark pavement with a dashed white centerline, along the airplane
  let runway = null;
  function ensureRunway() {
    if (runway) return runway;
    runway = new THREE.Group();
    const pave = new THREE.Mesh(geo(new THREE.PlaneGeometry(70, 120)), new THREE.MeshStandardMaterial({ color: 0x4a4e54, roughness: 0.95 }));
    pave.rotation.x = -Math.PI / 2; runway.add(pave); own.push(pave.material);
    const dashMat = new THREE.MeshBasicMaterial({ color: 0xe8e8e8 }); own.push(dashMat);
    for (let z = -57; z < 60; z += 9) { const d = new THREE.Mesh(geo(new THREE.PlaneGeometry(0.45, 4.5)), dashMat); d.rotation.x = -Math.PI / 2; d.position.set(0, 0.01, z); runway.add(d); }
    runway.visible = false; scene.add(runway);
    return runway;
  }

  // optional second objects (e.g. the cockpit library's yoke) in an inset, driven by the same pose loop
  const insets = new Set();
  /** addInset({ object, camera, rect: { x, y, w, h } (0..1 of the canvas, from the bottom left), drive(state, view) }) */
  //   aim(camera, aspect) (optional) places the camera for the inset's aspect before each render
  function addInset({ object, camera: cam, rect = { x: 0.68, y: 0.04, w: 0.3, h: 0.42 }, drive = null, aim: aimFn = null, background = 0x10263a }) {
    const s = new THREE.Scene(); s.background = new THREE.Color(background);
    s.add(new THREE.HemisphereLight(0xffffff, 0x444444, 2), object);
    const c = cam || new THREE.PerspectiveCamera(35, 1, 0.01, 50);
    const inset = { scene: s, object, camera: c, rect, drive, aim: aimFn };
    insets.add(inset); requestRender();
    return () => { insets.delete(inset); s.remove(object); requestRender(); };
  }

  // ---- the cockpit library's control wheel (built on first use), in its own small scene with a dark panel behind it
  let yoke = null, yokeScene = null, yokeCam = null, yokeNow = { pitch: 0, roll: 0 };
  function ensureYoke() {
    if (yoke || !yokeMod) return yoke;
    yoke = yokeMod.buildYoke(THREE, { level: 'high' });
    yokeScene = new THREE.Scene(); yokeScene.background = new THREE.Color(0x10263a);
    const panel = new THREE.Mesh(geo(new THREE.PlaneGeometry(3, 2)), new THREE.MeshStandardMaterial({ color: 0x59616b, roughness: 0.85 }));
    panel.position.z = -0.002; own.push(panel.material);
    const key = new THREE.DirectionalLight(0xffffff, 2.2); key.position.set(-0.6, 1, 1.2);
    yokeScene.add(new THREE.HemisphereLight(0xeef4ff, 0x404040, 1.6), key, panel, yoke.group);
    yokeCam = new THREE.PerspectiveCamera(34, 1, 0.02, 10);
    return yoke;
  }
  // the wheel seen from the left seat, a little above: farther back when the view is narrow, so it always fits
  function aimYoke(aspect) {
    // fit a 0.25 m sphere round the wheel's hub (it travels 0.17 .. 0.33 m from the panel) in the narrower field of view
    const half = Math.min(17 * DEG, Math.atan(Math.tan(17 * DEG) * aspect));
    const d = new THREE.Vector3(-0.45, 0.25, 0.86).normalize(), dist = 0.3 / Math.sin(half);
    yokeCam.aspect = aspect; yokeCam.position.set(0, 0, 0.22).addScaledVector(d, dist); yokeCam.lookAt(0, 0, 0.22);
    yokeCam.updateProjectionMatrix();
  }
  /** The wheel's position at time t for a spec.yoke setting (the cockpit's own animate loop for 'pitch' / 'roll'). */
  function yokeAt(set, t, still) {
    const half = (yokeMod?.YOKE_SEQUENCE_LENGTH || 17.6) / 2;
    if (set === 'pitch') return still ? { pitch: 1, roll: 0 } : yokeMod.yokeSequenceAt(t % half);
    if (set === 'roll') return still ? { pitch: 0, roll: -1 } : yokeMod.yokeSequenceAt(half + (t % half));
    const k = still ? 1 : 0.5 - 0.5 * Math.cos((2 * Math.PI * t) / 3);
    return { pitch: (set.pitch || 0) * k, roll: (set.roll || 0) * k };
  }

  // ---- the cockpit library's 0.4.0 parts (engine knobs, rudder pedals, trim wheel, flap switch): built once on first
  // use, each with its own backdrop and lights, shown through addInset() beside the airplane (or alone)
  let cockpitMods = null, cockpitPromise = null;
  const parts = {};   // part name -> { api, rig, fit: { center, radius }, dir }
  function loadCockpitParts() {
    if (cockpitMods) return Promise.resolve(cockpitMods);
    cockpitPromise ||= Promise.all(['engine-controls', 'rudder-pedals', 'trim-wheel', 'flap-control', 'plunger-state', 'pedal-state', 'trim-state', 'flap-state']
      .map((f) => import(COCKPIT + f + '.js'))).then(([eng, ped, trim, flap, plS, peS, trS, flS]) => (cockpitMods = { ...eng, ...ped, ...trim, ...flap, ...plS, ...peS, ...trS, ...flS }));
    return cockpitPromise;
  }
  const PANEL_GRAY = 0x59616b;
  function backdrop(rig, w, h, at) {   // a matte panel / floor / firewall behind a part
    const m = new THREE.Mesh(geo(new THREE.PlaneGeometry(w, h)), new THREE.MeshStandardMaterial({ color: PANEL_GRAY, roughness: 0.85 }));
    own.push(m.material); at(m); rig.add(m); return m;
  }
  function ensurePart(name) {
    if (parts[name] || !cockpitMods) return parts[name] || null;
    const M = cockpitMods, rig = new THREE.Group();
    const key = new THREE.DirectionalLight(0xffffff, 2.4); key.position.set(-0.6, 1, 1.2);
    const rim = new THREE.DirectionalLight(0xdfe9ff, 1.1); rim.position.set(0.8, 0.6, 0.4);
    rig.add(new THREE.HemisphereLight(0xeef4ff, 0x404040, 1.2), key, rim);
    let api, dir;
    const opts = { level: 'high', levels: ['high'] };
    if (name === 'engine') {
      // a fixed-pitch trainer: carb heat, throttle, mixture (14 CFR 23.777(d) order); no propeller control
      api = M.buildEngineControls(THREE, { ...opts, carbHeat: true, prop: false });
      backdrop(rig, 3, 2, (m) => { m.position.set(0, 0, -0.0015); });
      dir = [-0.3, 0.3, 1];
    } else if (name === 'pedals') {
      api = M.buildRudderPedals(THREE, opts);
      backdrop(rig, 4, 4, (m) => { m.rotation.x = -Math.PI / 2; m.position.set(0, -0.001, 1); });   // floor
      backdrop(rig, 4, 3, (m) => { m.material.color.set(0x3b4148); m.position.set(0, 1, -0.001); });   // firewall
      dir = [-0.62, 0.5, 0.8];   // from behind and to the left, where the pilot sits: one pedal ahead of the other reads clearly
    } else if (name === 'trim') {
      api = M.buildTrimWheel(THREE, opts);
      backdrop(rig, 4, 4, (m) => { m.rotation.x = -Math.PI / 2; m.position.set(0, -0.0065, 0); });
      dir = [-0.75, 0.75, 0.5];
    } else if (name === 'flaps') {
      api = M.buildFlapControl(THREE, { ...opts, style: 'switch' });
      backdrop(rig, 3, 2, (m) => { m.position.set(0, 0, -0.0035); });
      dir = [-0.3, 0.25, 1];
    } else return null;
    rig.add(api.group);
    // what to frame (metres, the part's model space): the visible part, not shafts behind the panel or the wheel under
    // the cover (a bounding box of the whole group framed them far too small)
    const FIT = { engine: [[0, 0.012, 0.03], 0.1], pedals: [[0, 0.2, 0.14], 0.27], trim: [[0, 0.01, 0.005], 0.105], flaps: [[0.008, 0, 0.012], 0.055] }[name];
    const sphere = new THREE.Sphere(new THREE.Vector3(...FIT[0]), FIT[1]);
    const labels = [api.label, ...Object.values(api.labels || {}), ...Object.values(api.parts || {}).map((p) => p.label)].filter(Boolean);
    parts[name] = { api, rig, center: sphere.center.clone(), radius: sphere.radius, dir: new THREE.Vector3(...dir).normalize(), labels };
    return parts[name];
  }
  /** The part's state at time t for a spec.cockpit setting (still = the still frame). */
  function partStateAt(c, t, still) {
    const M = cockpitMods, set = c.set || {};
    const ease = still ? 1 : 0.5 - 0.5 * Math.cos((2 * Math.PI * t) / 3);
    if (still || !c.move) return { ...(still && c.still ? c.still : set) };
    if (c.part === 'engine') return { ...set, [c.move]: M.plungerSequenceAt(c.move, t).value };
    if (c.part === 'pedals') {
      if (c.move === 'steer') { const p = M.pedalSequenceAt(t); return { yaw: p.yaw, brakeLeft: p.brakeLeft, brakeRight: p.brakeRight }; }
      if (c.move === 'yaw') return { yaw: Math.sin((2 * Math.PI * t) / 4), brakeLeft: 0, brakeRight: 0 };
      return { yaw: (set.yaw || 0) * ease, brakeLeft: (set.brakeLeft || 0) * ease, brakeRight: (set.brakeRight || 0) * ease };
    }
    if (c.part === 'trim') return { trim: M.trimSequenceAt(t).trim };
    if (c.part === 'flaps') {   // the demo's preselect loop, replayed from the start of the cycle (the motor is stateful)
      const L = M.FLAP_SEQUENCE_LENGTH, u = t % L, step = 0.05;
      let st = M.flapState({ style: 'switch', deg: 0 });
      for (let x = 0; x < u; x += step) { const goal = M.flapSequenceTarget(x).target; if (goal !== st.target && Math.abs(goal - st.deg) > 1e-6) st = M.flapState({ ...st, target: goal, command: 0 }); st = M.stepFlaps(st, Math.min(step, u - x)); }
      return { deg: st.deg, command: st.command, target: st.target };
    }
    return { ...set };
  }
  let partNow = null, partCaption = '';
  /** Pose the part for a spec at t and fold it into Needle's state (the cockpit demo's hook-up). */
  function driveParts(spec, st, t, still) {
    const c = spec.cockpit, P = ensurePart(c.part);
    if (!P) return;
    const s = partStateAt(c, t, still), api = P.api, M = cockpitMods;
    for (const l of P.labels) l.mesh.visible = c.placards !== false;
    if (c.part === 'engine') {
      api.set({ throttle: 0, mixture: 1, carbHeat: 1, ...s });
      st.rpm = api.rpm();
      partCaption = M.explainPlunger(c.move || c.focus || 'throttle', api.state[c.move || c.focus || 'throttle']);
    } else if (c.part === 'pedals') {
      api.set({ yaw: 0, brakeLeft: 0, brakeRight: 0, ...s });
      st.controls = api.controls(st.controls);   // pedals.controls(yoke.controls())
      partCaption = api.caption();
    } else if (c.part === 'trim') {
      api.set(s.trim ?? 0);
      st.trim = api.value;
      partCaption = api.caption();
    } else if (c.part === 'flaps') {
      api.set({ deg: s.deg ?? 0, command: s.command ?? 0, target: s.target ?? null });
      st.flaps = api.flaps();
      partCaption = api.caption();
    }
    partNow = c.part;
  }
  // the one inset showing the current scene's part: right `PART_SHARE` of the canvas, or all of it (cockpitOnly)
  const PART_SHARE = { engine: 0.46, pedals: 0.44, trim: 0.42, flaps: 0.38 };
  let partInset = null, partInsetKey = null;
  function syncPartInset(spec) {
    const c = spec?.cockpit, P = c && ensurePart(c.part);
    const key = P ? c.part + (spec.cockpitOnly ? ':only' : ':side') : null;
    if (key === partInsetKey) return;
    partInset?.remove(); partInset = null; partInsetKey = key;
    if (!P) return;
    const f = spec.cockpitOnly ? 1 : PART_SHARE[c.part] || 0.42;
    const cam = new THREE.PerspectiveCamera(30, 1, 0.01, 20);
    const remove = addInset({ object: P.rig, camera: cam, rect: { x: 1 - f, y: 0, w: f, h: 1 }, background: 0x10263a,
      aim: (camera, aspect) => {
        const half = Math.min(15 * DEG, Math.atan(Math.tan(15 * DEG) * aspect)), dist = (P.radius * 1.04) / Math.sin(half);
        camera.aspect = aspect; camera.position.copy(P.center).addScaledVector(P.dir, dist); camera.lookAt(P.center);
        camera.near = Math.max(0.005, dist - P.radius * 3); camera.far = dist + P.radius * 6; camera.updateProjectionMatrix();
      } });
    partInset = { remove, rect: { x: 1 - f, y: 0, w: f, h: 1 } };
  }

  // ---- applying a scene spec at time t (seconds)
  let live = null, liveHolder = null, liveKey = null, t0 = 0, lastT = 0, raf = 0;
  const DEG = Math.PI / 180;
  function stateAt(spec, t, still) {
    const base = spec.flight ? { gear: { nose: 0, left: 0, right: 0 }, rpm: 2400 } : { gear: { nose: 1, left: 1, right: 1 }, rpm: 0 };
    const p = spec.pose || {};
    const st = { ...base, ...p, controls: { aileron: 0, elevator: 0, rudder: 0, ...(p.controls || {}) }, instant: true };
    if (spec.night) { st.lights = nightLights(spec); st.blink = !!(spec.blink && !still); }
    const att = { bank: 0, pitch: 0, yaw: 0, ...(spec.attitude || {}) };
    const wave = (period) => (still ? 1 : Math.sin((2 * Math.PI * t) / (period || 2.6)));
    if (spec.loop && SURFACES.includes(spec.loop.surface)) {
      const amp = spec.loop.amp ?? 0.85, s = wave(spec.loop.period);
      if (spec.loop.surface === 'flaps') st.flaps = amp * (still ? 1 : 0.5 - 0.5 * Math.cos((2 * Math.PI * t) / (spec.loop.period || 3.2)));
      else if (spec.loop.surface === 'trim') st.trim = amp * s;
      else st.controls[spec.loop.surface] = amp * s;
    }
    if (spec.yoke && ensureYoke()) {
      yokeNow = yokeAt(spec.yoke, t, still);
      yoke.setPitch(yokeNow.pitch); yoke.setRoll(yokeNow.roll);
      Object.assign(st.controls, yoke.controls());   // the airplane follows the wheel
    }
    if (needsCockpitParts(spec) && cockpitMods) driveParts(spec, st, t, still);
    if (spec.swing && spec.axis) {
      const per = spec.swing.period || 3, deg = spec.swing.deg ?? 14;
      const s = still ? 0.8 : Math.sin((2 * Math.PI * t) / per), rate = still ? 0.8 : Math.cos((2 * Math.PI * t) / per);
      const surf = AXIS_SURFACE[spec.axis];
      st.controls[surf] = 0.75 * rate;   // the surface leads the motion (it sets the rate)
      if (spec.axis === 'longitudinal') att.bank += deg * s;
      if (spec.axis === 'lateral') att.pitch += deg * s;
      if (spec.axis === 'vertical') att.yaw += deg * s;
    }
    return { st, att };
  }
  /** The airplanes a spec draws: [model] or both for compare. */
  const modelsOf = (spec) => (spec?.compare ? ['spindle', 'needle'] : [modelOf(spec)]);
  function useRig(model) {
    rig = rigFor(model);
    for (const r of Object.values(rigs)) r.pivot.visible = r === rig;
    if (axisGroup.parent !== rig.pivot) rig.pivot.add(axisGroup);
    if (arrowBody.parent !== rig.pivot) rig.pivot.add(arrowBody);
    arrowWorld.position.copy(rig.CG);
  }
  function apply(spec, t, dt, still) {
    drawSpec = spec;
    const { st, att } = stateAt(spec, t, still);
    let view = null;
    for (const model of modelsOf(spec)) {
      const r = rigFor(model);
      view = r.plane.update(st, dt);
      // three.js: nose -z; bank right = right wing (+x) down = rotate about z negative; nose up = +x rotation; nose right = -y
      r.pivot.rotation.set(att.pitch * DEG, -att.yaw * DEG, -att.bank * DEG, 'YXZ');
    }
    useRig(modelsOf(spec)[0]);
    ground.visible = false;   // a ground disc read as a dark half-moon behind the model; the plain background is cleaner
    // night: a dark sky and an unlit airframe (only its own lights show); 'moon' leaves a faint silhouette
    scene.background = spec.transparent ? null : spec.night ? nightBg : dayBg;
    setArrows(spec.arrows || []);
    if (spec.ground) { const r = ensureRunway(); r.visible = true; r.position.set(0, spec.ground.y ?? -1, 0.2); }
    else if (runway) runway.visible = false;
    setDark(spec.night === true);
    nightDim = spec.night === 'moon' ? 0.09 : spec.night ? 0 : 1;
    for (const [l, v] of LIGHT) l.intensity = v * hlDim * nightDim;
    for (const [k, g] of Object.entries(AXES)) g.visible = spec.axis === k;
    syncPartInset(needsCockpitParts(spec) ? spec : null);
    for (const i of insets) i.drive?.(st, view);
    if (captionEl && spec === live && spec.caption) {
      if (needsCockpitParts(spec)) captionEl.textContent = partCaption;
      else if (spec.yoke && yokeMod) captionEl.textContent = yokeMod.explainControls(yokeNow);
    }
  }
  let captionEl = null;
  function aim(spec, aspect) {
    const p = presetFor({ ...spec, model: rig.model });
    const CG = rig.CG;
    camera.fov = p.fov || 28; camera.aspect = aspect; camera.near = 0.1; camera.far = 200;
    if (spec.from) {   // a viewer somewhere around the airplane (any distance): zoom so it fills the picture
      const look = spec.from.look || [0, 0, 0], tgt = new THREE.Vector3(CG.x + look[0], CG.y + look[1], CG.z + look[2]);
      const dist = spec.from.dist || 250, e = eyeFrom(spec.from, tgt), fit = spec.from.fit || 7.5;
      camera.position.set(e.x, e.y, e.z); camera.up.set(0, 1, 0); camera.lookAt(tgt);
      camera.fov = 2 * Math.atan(fit / (dist * Math.min(aspect, 1.43))) * 180 / Math.PI;
      camera.near = Math.max(0.1, dist - 40); camera.far = dist + 40;
      outlineW.value = Math.max(0.012, dist * 0.0028);
    } else if (p.eye) { camera.position.set(...p.eye); camera.up.set(0, 1, 0); camera.lookAt(...p.target); }
    else {
      const d = new THREE.Vector3(...p.dir).normalize();
      const dist = p.dist * Math.max(1, 1.43 / aspect) * (spec.zoom || 1);
      camera.position.set(...p.target).addScaledVector(d, dist);
      camera.up.set(...(p.up || [0, 1, 0])); camera.lookAt(...p.target);
      outlineW.value = Math.max(0.012, dist * 0.0028);
    }
    camera.updateProjectionMatrix();
  }
  let drawSpec = null;
  function draw(w, h) {
    rig.level.updateMatrixWorld(true);
    for (const c of clipPlanes) c.world.copy(c.local).applyMatrix4(rig.level.matrixWorld);
    if (drawSpec?.compare) {   // Spindle on the left half, Needle on the right half, the same preset on each
      const half = Math.round(w / 2);
      renderer.setScissorTest(true);
      const sides = drawSpec.compare === 'swap' ? ['needle', 'spindle'] : ['spindle', 'needle'];   // 'swap': Needle on the left
      for (const [model, x, pw] of [[sides[0], 0, half], [sides[1], half, w - half]]) {
        useRig(model);
        aim(drawSpec, pw / h);
        renderer.setScissor(x, 0, pw, h); renderer.setViewport(x, 0, pw, h);
        renderer.render(scene, camera);
      }
      // a thin darker line between the two pictures
      const keep = renderer.getClearColor(new THREE.Color()), keepA = renderer.getClearAlpha();
      renderer.setScissor(half - 1, 0, 2, h); renderer.setViewport(half - 1, 0, 2, h);
      renderer.setClearColor(0x0b1e2c, 1); renderer.clear(true, false, false); renderer.setClearColor(keep, keepA);
      renderer.setViewport(0, 0, w, h);
      renderer.setScissorTest(false);
      useRig('spindle');
      stats.renders++;
      return;
    }
    renderer.setScissorTest(false);
    renderer.setViewport(0, 0, w, h);
    const withYoke = drawSpec?.yoke && yoke;
    if (withYoke && drawSpec.yokeOnly) { aimYoke(w / h); renderer.render(yokeScene, yokeCam); stats.renders++; return; }
    const side = partInset && needsCockpitParts(drawSpec) ? partInset : null;
    if (side && !drawSpec.cockpitOnly) {   // the airplane on the left, the cockpit part (an inset) on the right
      const pw = w - Math.round(side.rect.w * w);
      aim(drawSpec, pw / h);
      renderer.setScissorTest(true); renderer.setScissor(0, 0, pw, h); renderer.setViewport(0, 0, pw, h);
      renderer.render(scene, camera);
      renderer.setScissorTest(false);
    } else if (side) { /* the part alone: only its inset below */ } else if (withYoke) {   // side by side: the airplane on the left 60 %, the control wheel on the right 40 %
      const pw = Math.round(w * 0.6), yw = w - pw;
      aim(drawSpec, pw / h);
      renderer.setScissorTest(true);
      renderer.setScissor(0, 0, pw, h); renderer.setViewport(0, 0, pw, h);
      renderer.render(scene, camera);
      renderer.setScissor(pw, 0, yw, h); renderer.setViewport(pw, 0, yw, h);
      aimYoke(yw / h);
      renderer.render(yokeScene, yokeCam);
      renderer.setScissorTest(false);
    } else renderer.render(scene, camera);
    for (const i of insets) {
      const r = i.rect, x = Math.round(r.x * w), y = Math.round(r.y * h), iw = Math.round(r.w * w), ih = Math.round(r.h * h);
      renderer.setScissorTest(true); renderer.setScissor(x, y, iw, ih); renderer.setViewport(x, y, iw, ih);
      if (i.aim) i.aim(i.camera, iw / ih); else { i.camera.aspect = iw / ih; i.camera.updateProjectionMatrix(); }
      renderer.render(i.scene, i.camera);
      renderer.setScissorTest(false);
    }
    stats.renders++;
  }
  let size = { w: 0, h: 0 };
  function setSize(w, h) {
    renderer.setPixelRatio(Math.min(2, globalThis.devicePixelRatio || 1));
    renderer.setSize(w, h, true);
    size = { w, h };
  }
  const animated = (spec) => !!(spec && (spec.loop || spec.swing || spec.yoke || spec.cockpit?.move || (spec.night && spec.blink)));
  const stillOnly = () => reducedMotion() || slow;
  function frame(now) {
    raf = 0;
    if (!live || !liveHolder?.isConnected || document.hidden) return;
    const t = (now - t0) / 1000, dt = Math.min(0.1, Math.max(0, t - lastT)); lastT = t;
    const a = performance.now();
    apply(live, t, dt, stillOnly());
    aim(live, size.w / size.h);
    draw(size.w, size.h);
    // the first frames of a loop decide: slower than ~25 fps on average = still frames from now on
    if (frameMs.length < 8) { frameMs.push(performance.now() - a); if (frameMs.length === 8 && frameMs.reduce((x, y) => x + y) / 8 > 40) { slow = true; stats.slow = true; } }
    if (animated(live) && !stillOnly()) raf = requestAnimationFrame(frame);
  }
  function requestRender() { if (!raf && live) raf = requestAnimationFrame(frame); }
  document.addEventListener('visibilitychange', () => { if (!document.hidden) requestRender(); });

  /** Show `spec` live in `holder` (a sized element); moves the one canvas there. */
  function show(holder, spec, w, h) {
    if (raf) { cancelAnimationFrame(raf); raf = 0; }
    live = spec; liveHolder = holder; liveKey = JSON.stringify(spec);
    holder.textContent = '';
    holder.append(canvas);
    captionEl = null;
    if (spec.caption && (spec.yoke || needsCockpitParts(spec))) { captionEl = document.createElement('div'); captionEl.className = 'plane3d-caption'; holder.append(captionEl); }
    setSize(w, h);
    highlight(spec.hl || [], modelsOf(spec));
    t0 = performance.now(); lastT = 0;
    const still = stillOnly();
    apply(spec, 0, 0, still);
    aim(spec, w / h);
    draw(w, h);
    placeLabels(holder, spec, w, h);
    if (animated(spec) && !still) raf = requestAnimationFrame(frame);
  }
  /** Words beside 3D points and a corner note, as page text over the canvas (projected with the current camera). */
  function placeLabels(holder, spec, w, h) {
    for (const el of holder.querySelectorAll('.plane3d-label, .plane3d-note')) el.remove();
    rig.pivot.updateMatrixWorld(true);
    for (const l of spec.labels || []) {
      const v = new THREE.Vector3(...l.at);
      if (l.frame === 'world') v.add(rig.CG); else v.applyMatrix4(rig.pivot.matrixWorld);
      v.project(camera);
      const el = document.createElement('span');
      el.className = 'plane3d-label';
      el.textContent = l.text;
      const x = (v.x + 1) / 2 * w, y = (1 - v.y) / 2 * h;
      Object.assign(el.style, { position: 'absolute', left: '0px', top: '0px' });
      holder.append(el);
      // keep the words inside the picture: measure, then clamp the box (align = which side of the point it sits on)
      const { left, top } = labelBox(x, y, el.offsetWidth || l.text.length * 7, el.offsetHeight || 16, w, h, l.align);
      Object.assign(el.style, { left: `${left}px`, top: `${top}px` });
    }
    if (spec.note) { const n = document.createElement('span'); n.className = 'plane3d-note'; n.textContent = spec.note; holder.append(n); }
  }
  /** A still of `spec` at w x h CSS px as a data URL; the live scene is put back afterwards. */
  function still(spec, w, h) {
    const keep = { ...size };
    setSize(w, h);
    highlight(spec.hl || [], modelsOf(spec));
    apply(spec, 0, 0, true);
    aim(spec, w / h);
    draw(w, h);
    const url = canvas.toDataURL('image/png');
    stats.stills++;
    if (live) {
      setSize(keep.w || w, keep.h || h);
      highlight(live.hl || [], modelsOf(live));
      apply(live, lastT, 0, stillOnly());
      setArrows(live.arrows || []);
      aim(live, (keep.w || w) / (keep.h || h));
      draw(keep.w || w, keep.h || h);
    }
    return url;
  }
  function dispose() {
    if (raf) cancelAnimationFrame(raf);
    highlight([]);
    setDark(false); setArrows([]);
    for (const m of [...fillMats.values(), ...lineMats.values(), axisMat, arcMat, ground.material, nightMat]) m.dispose();
    for (const g of own) g.dispose();
    yoke?.dispose();
    for (const P of Object.values(parts)) P.api.dispose();
    ground.geometry.dispose();
    for (const r of Object.values(rigs)) r.level.traverse((m) => {
      if (!m.isMesh && !m.isSprite) return;
      m.geometry?.dispose?.();
      for (const mat of [].concat(m.material || [])) { for (const v of Object.values(mat)) if (v?.isTexture) v.dispose(); mat.dispose(); }
    });
    renderer.dispose();
    renderer.forceContextLoss?.();
    canvas.remove();
    live = null; liveHolder = null;
  }
  /** The part table resolved against a model: part id -> mesh names (tests and the report). */
  function partTable(model = DEFAULT_MODEL) {
    const out = {}, { meshes, records } = rigFor(model);
    for (const id of Object.keys(PART_MESHES_BY_MODEL[model])) out[id] = [...new Set(resolvePart(id, records, model).map(({ index, clip }) => {
      const m = meshes[index]; return (m.name || `${m.parent?.name}/(unnamed)`) + (clip ? ` (z ${clip.z} ${clip.at})` : '');
    }))];
    return out;
  }
  return {
    THREE, renderer, canvas, scene, camera, plane, get pivot() { return rig.pivot; }, get CG() { return rig.CG; }, get records() { return rig.records; },
    planeFor: (model) => rigFor(model).plane, recordsFor: (model) => rigFor(model).records, activeModel: () => rig.model,
    show, still, highlight, addInset, requestRender, dispose, partTable,
    loadCockpitParts, partsLoaded: () => !!cockpitMods, cockpitPart: (name) => parts[name]?.api || null, partInsetKey: () => partInsetKey, partCaption: () => partCaption,
    pose(state) { if (!live) return; live = { ...live, pose: state }; liveKey = JSON.stringify(live); requestRender(); },
    view(name) { if (!live) return; live = { ...live, view: name }; requestRender(); },
    liveKey: () => liveKey,
    animating: () => !!raf,
    get stillOnly() { return stillOnly(); },
    get yoke() { return yoke; },
    yokeState: () => ({ ...yokeNow }),
    highlighted: () => [...hlIds],
    /** How much of each outside light the last frame's camera saw (0..1), e.g. { navLeft: 1, tail: 0 }. */
    lightsSeen: () => ({ ...(rig.plane.levels?.high?.view?.lightSeen || rig.plane.view?.lightSeen || {}) }),
    regionOf,
  };
}

/**
 * Where a label box of bw x bh px goes for a point (x, y) in a w x h picture: left / top in px. align 'left' (default)
 * starts the words at the point, 'right' ends them there, 'center' centers them; then the box is clamped `pad` px
 * inside the picture so no letter is cut off at an edge (pure, unit-tested).
 */
export function labelBox(x, y, bw, bh, w, h, align = 'left', pad = 4) {
  const f = align === 'right' ? 1 : align === 'center' ? 0.5 : 0;
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  return { left: Math.round(clamp(x - f * bw, pad, Math.max(pad, w - pad - bw))), top: Math.round(clamp(y - bh / 2, pad, Math.max(pad, h - pad - bh))) };
}

/** Free the renderer, the model and every texture (tests; a page never needs it). */
export function disposePlane3d() { engine?.dispose(); engine = null; enginePromise = null; }

// ------------------------------------------------------------------ what courses call
let mountSerial = 0;
function holderFor(container, spec, width, height, cls) {
  const box = document.createElement('div');
  box.className = cls + (spec.transparent ? ' plane3d-clear' : '');
  box.style.width = width + 'px'; box.style.height = height + 'px'; box.style.position = 'relative';
  box.setAttribute('role', 'img');
  box.setAttribute('aria-label', spec.alt || '3D airplane');
  container.append(box);
  return box;
}
function fallback(box, text = NO_WEBGL_TEXT) {
  box.classList.add('plane3d-fallback');
  box.textContent = text;
}

/** Show a live scene in `container` (appends a sized box). Returns the box. Safe to call before three.js has loaded. */
export function mountPlane(container, spec, { width = 320, height = 224 } = {}) {
  const box = holderFor(container, spec, width, height, 'plane3d');
  const serial = ++mountSerial;
  stats.mounts++;
  if (!webglAvailable()) { fallback(box); return box; }
  const go = (e) => {
    if (serial !== mountSerial || !box.isConnected) return;   // a newer scene took over
    try {
      const t = performance.now();
      e.show(box, spec, width, height);
      if (stats.firstRenderMs == null) stats.firstRenderMs = Math.round(performance.now() - t + (stats.loadMs || 0));
    } catch (err) { stats.error = String(err?.message || err); fallback(box); }
  };
  const ready = (e) => (needsCockpitParts(spec) ? e.loadCockpitParts().then(() => e) : e);
  if (engine && (!needsCockpitParts(spec) || engine.cockpitPart(spec.cockpit.part) || engine.partsLoaded?.())) go(engine);
  else {
    box.classList.add('plane3d-loading');
    box.textContent = 'Loading the 3D airplane…';
    loadPlane3d().then(ready).then((e) => { box.classList.remove('plane3d-loading'); go(e); }, () => fallback(box));
  }
  return box;
}

const thumbs = new Map();   // key -> data URL
let thumbQueue = Promise.resolve();
/** A small still of `spec` (cached) in `container`, rendered by the same renderer. Returns the box. */
export function planeThumb(container, spec, { width = 120, height = 84 } = {}) {
  const box = holderFor(container, spec, width, height, 'plane3d plane3d-thumb');
  if (!webglAvailable()) { fallback(box, '3D view needs WebGL'); return box; }
  const key = JSON.stringify(spec) + `@${width}x${height}`;
  const put = (url) => { const img = new Image(width, height); img.alt = ''; img.src = url; box.textContent = ''; box.append(img); };
  if (thumbs.has(key)) { put(thumbs.get(key)); return box; }
  const render = () => {
    thumbQueue = thumbQueue.then(() => loadPlane3d()).then((e) => (needsCockpitParts(spec) ? e.loadCockpitParts().then(() => e) : e)).then((e) => new Promise((r) => setTimeout(r, 0)).then(() => {
      if (!box.isConnected) return;
      if (!thumbs.has(key)) thumbs.set(key, e.still(spec, width, height));
      put(thumbs.get(key));
    })).catch(() => fallback(box, '3D view needs WebGL'));
  };
  // only when it is on screen (a hidden help list never loads three.js or renders 26 stills)
  if (typeof IntersectionObserver === 'function') {
    const io = new IntersectionObserver((es) => { if (es.some((x) => x.isIntersecting)) { io.disconnect(); render(); } });
    io.observe(box);
  } else render();
  return box;
}
export const thumbCacheSize = () => thumbs.size;

/** A cached still of `spec` as a data URL (resolves; rejects with no WebGL). For pictures a course lays inside its own
 * drawing (with `transparent: true` the drawing shows around the airplane). */
export function planeStillUrl(spec, { width = 160, height = 112 } = {}) {
  if (!webglAvailable()) return Promise.reject(new Error('no WebGL'));
  const key = JSON.stringify(spec) + `@${width}x${height}`;
  if (thumbs.has(key)) return Promise.resolve(thumbs.get(key));
  const job = thumbQueue.then(() => loadPlane3d()).then((e) => {
    if (!thumbs.has(key)) thumbs.set(key, e.still(spec, width, height));
    return thumbs.get(key);
  });
  thumbQueue = job.catch(() => {});
  return job;
}

/**
 * A course picture with the airplane in it: `bg` (an SVG string drawn first), `planes` ([{ spec, rect: [x, y, w, h] }]
 * in pixels: cached stills, use `transparent: true` to see the drawing around the airplane) and `fg` (an SVG string
 * drawn on top: labels, arrows, smoke). Returns the box, or null when this browser has no WebGL (the course then
 * draws its plain picture instead).
 */
export function planeComposite(container, { width, height, bg = '', fg = '', planes = [], label = '' }) {
  if (!webglAvailable()) return null;
  const box = document.createElement('div');
  box.className = 'plane3d-composite';
  box.style.cssText = `position:relative;width:${width}px;height:${height}px;flex:none`;
  box.setAttribute('role', 'img');
  if (label) box.setAttribute('aria-label', label);
  const layer = (html) => { const d = document.createElement('div'); d.style.cssText = 'position:absolute;inset:0;pointer-events:none'; d.setAttribute('aria-hidden', 'true'); d.innerHTML = html; box.append(d); return d; };
  if (bg) layer(bg);
  for (const { spec, rect: [x, y, w, h] } of planes) {
    const d = layer('');
    d.style.inset = 'auto'; d.style.left = x + 'px'; d.style.top = y + 'px'; d.style.width = w + 'px'; d.style.height = h + 'px';
    planeThumb(d, spec, { width: Math.round(w), height: Math.round(h) });
  }
  if (fg) layer(fg);
  container.append(box);
  return box;
}
