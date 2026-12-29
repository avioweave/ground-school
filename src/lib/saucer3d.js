// saucer3d.js - one shared three.js scene of the AvioWeave Hangar's Doily saucer (made-up fun) for the bonus saucer
// courses. Like plane3d.js for the Needle trainer: courses never draw the saucer, they describe a scene and this module
// renders the real model, with the Saucer Academy alien (AvioWeave People) in the pilot seat once it has loaded.
//
//   import { mountSaucer, saucerThumb } from '../../lib/saucer3d.js';
//   mountSaucer(container, { view: 'quarter', state: { hover: 1 }, pad: true, alt: 'The saucer hovering' }, { width, height });
//   saucerThumb(container, scene, { width, height });   // a cached still (img) from the same renderer
//
// Scene spec (plain JSON, so it can be cached and unit-tested):
//   view    camera preset (SAUCER_VIEWS below): 'quarter' | 'side' | 'front' | 'rear' | 'top' | 'low' | 'dome' | 'rim' |
//           'wide' | 'farm'
//   zoom    > 1 moves the camera back, < 1 closer
//   state   Doily's update() state (hangar doily/state.js): { hover, legs, ramp, beam, trim, move: { x, z }, ringSpin,
//           lights: 'chase' | 'pulse' | 'all-on' | 'greeting' | 'peace' | 'distress' | 'off', glyphText, cloak }
//   t       the moment a still shows (seconds; light patterns and the bob depend on it)
//   hl      parts to tint and outline in the site accent (rest dimmed): 'dome' | 'pods' | 'rim' | 'legs' | 'ramp' |
//           'emitter' | 'marquee' | 'hull' | 'trim'
//   at      [x, z] where the saucer sits (metres); yaw degrees
//   ground  true = a grass field under it; pad true = the round landing pad; barn { at: [x, z], yaw }; cows [{ at, yaw,
//           float }] (the hangar's friendly cow)
//   guests  0..4 passengers in the cabin
//   night   true = a dark sky (the rim lights and glows show)
//   loop    a short repeating motion for live scenes: 'bob' | 'lift' | 'land' | 'slide' | 'corner' | 'legs' | 'trim' |
//           'tilt-right'. Still frames (thumbnails, reduced motion, slow machines) show the loop's STILL moment.
//   arrows  [{ from: [x, y, z], to: [x, y, z], color, width }] world-frame arrows in metres (ground y = 0)
//   alt     text for screen readers (never the answer in a question)
//
// Doily's model frame: legs down = pads on y 0, x right, -z its front (the way it usually travels), 11 m across.
// Three.js and the model load lazily on the first mount. One WebGL renderer and one canvas for the page; thumbnails
// are stills copied out of it. No WebGL = a plain text note, the course still works from its words.

export const ACCENT = 0x20def2;
export const DAY_SKY = 0x24486a;
export const NIGHT_SKY = 0x060b1c;
const HANGAR = new URL('../../vendor/avioweave-hangar/src/', import.meta.url).href;
const PEOPLE = new URL('../../vendor/avioweave-people/src/index.js', import.meta.url).href;

/** Camera presets: direction from the target (normalized), distance in metres at a 1.43 aspect, target, up. */
export const SAUCER_VIEWS = {
  quarter: { dir: [-0.78, 0.42, -0.9], dist: 31, target: [0, 3.2, 0], label: 'three-quarter view' },
  side: { dir: [-1, 0.12, 0.0001], dist: 30, target: [0, 3, 0], label: 'side view' },
  front: { dir: [0, 0.14, -1], dist: 30, target: [0, 3, 0], label: 'front view' },
  rear: { dir: [0, 0.2, 1], dist: 30, target: [0, 3, 0], label: 'view from behind' },
  top: { dir: [0, 1, 0.0001], dist: 40, target: [0, 2.5, 0], up: [0, 0, -1], label: 'view from above' },
  low: { dir: [-0.8, 0.1, -0.85], dist: 28, target: [0, 2.6, 0], label: 'low view' },
  dome: { dir: [-0.6, 0.62, -0.75], dist: 14, target: [0, 4.9, -0.2], label: 'close view of the dome' },
  rim: { dir: [-0.62, 0.5, -0.9], dist: 33, target: [0, 3.0, 0], label: 'the rim from above' },
  below: { dir: [-0.7, -0.25, -0.75], dist: 17, target: [0, 5, 0], label: 'from below' },
  wide: { dir: [-0.72, 0.5, -0.95], dist: 40, target: [1, 2.5, 3], label: 'wide view' },
  farm: { dir: [-0.35, 0.42, -1], dist: 66, target: [13, 2, 9], label: 'the farm' },
  map: { dir: [0, 1, 0.0001], dist: 52, target: [9, 0, 5], up: [0, 0, -1], label: 'map view from high above' },
};
/** Doily mesh names behind each highlight id (the vendored hangar 0.10.0 high level; unit-tested). */
export const SAUCER_PARTS = {
  dome: [/^dome-glass$/],
  pods: [/^pod-lenses$/, /^pod-housings$/],
  rim: [/^rim-band$/],
  legs: [/^leg-/],
  ramp: [/^ramp-/],
  emitter: [/^emitter$/, /^merged-emitter-ring$/],
  marquee: [/^glyph-marquee$/],
  hull: [/^hull$/],
  trim: [/^trim-ring$/],
};
export const LOOPS = ['bob', 'lift', 'land', 'slide', 'corner', 'legs', 'trim', 'tilt-right'];
/** The corner loop's path (metres, ground plane): forward along -z, a stop, then off to the right at 90 degrees. */
export const CORNER = { start: [0, 14], corner: [0, -4], end: [18, -4] };

const ease = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
const lerp = (a, b, k) => a + (b - a) * k;
/**
 * The saucer at time t (s) of a scene: { state (Doily update state), at: [x, z] } (pure, unit-tested). `still` = the
 * loop's representative moment, so a still frame of a moving scene still shows what it teaches.
 */
export function loopAt(spec, t, still = false) {
  const base = { ringSpin: 0.25, lights: 'chase', ...(spec.state || {}) };
  const at = (spec.at || [0, 0]).slice();
  const L = spec.loop;
  if (!L || !LOOPS.includes(L)) return { state: base, at };
  if (L === 'bob') return { state: { ...base, hover: 1 }, at };
  if (L === 'lift' || L === 'land') {   // 10 s: rest, rise, hover, settle (land plays it the other way round)
    let u = still ? (L === 'lift' ? 3.2 : 6.8) : t % 10;
    if (L === 'land') u = 10 - u;
    const hover = u < 1 ? 0 : u < 4 ? ease((u - 1) / 3) : u < 6 ? 1 : u < 9 ? 1 - ease((u - 6) / 3) : 0;
    return { state: { ...base, hover, legs: 1 }, at };
  }
  if (L === 'legs') {   // 8 s while hovering: legs fold up, wait, come back down
    const u = still ? 5.2 : t % 8, legs = u < 1 ? 1 : u < 3 ? 1 - ease((u - 1) / 2) : u < 4 ? 0 : u < 6 ? ease((u - 4) / 2) : 1;
    return { state: { ...base, hover: 1, legs }, at };
  }
  if (L === 'trim') {   // trim up, level, trim down, level
    const u = still ? 1.6 : t % 8, trim = Math.sin((2 * Math.PI * u) / 8);
    return { state: { ...base, hover: 1, trim: Math.round(trim * 100) / 100 }, at };
  }
  if (L === 'slide' || L === 'tilt-right') {   // lean the way it goes, slide, level off to stop; 7 s
    const u = still ? 2.2 : t % 7, k = u < 1 ? ease(u) : u < 4 ? 1 : u < 5.5 ? 1 - ease((u - 4) / 1.5) : 0;
    const dist = u < 1 ? 2 * u * u / 2 : u < 4 ? 1 + 2 * (u - 1) : u < 5.5 ? 7 + 1.5 : 8.5;   // metres along the way
    const right = L === 'tilt-right';
    const pos = right ? [at[0] - 6 + dist * 1.4, at[1]] : [at[0], at[1] + 6 - dist * 1.4];
    return { state: { ...base, hover: 1, move: right ? { x: k, z: 0 } : { x: 0, z: -k } }, at: still ? at : pos };
  }
  // corner: forward, stop square on the corner, then off to the right; 12 s
  const u = still ? 4.6 : t % 12, [sx, sz] = CORNER.start, [cx, cz] = CORNER.corner, [ex, ez] = CORNER.end;
  let x = sx, z = sz, mv = { x: 0, z: 0 };
  if (u < 4.5) { const k = ease(u / 4.5); z = lerp(sz, cz, k); mv = { x: 0, z: -Math.sin(Math.PI * Math.min(1, u / 4.5)) }; }
  else if (u < 6) { x = cx; z = cz; }
  else if (u < 10.5) { const k = ease((u - 6) / 4.5); x = lerp(cx, ex, k); z = cz; mv = { x: Math.sin(Math.PI * Math.min(1, (u - 6) / 4.5)), z: 0 }; }
  else { x = ex; z = ez; }
  if (still) { x = cx; z = cz + 2.5; mv = { x: 0, z: -0.8 }; }
  return { state: { ...base, hover: 1, move: { x: Math.round(mv.x * 100) / 100, z: Math.round(mv.z * 100) / 100 } }, at: [x, z] };
}

let webglOk = null;
/** Can this browser make a WebGL context? (cached) */
export function webglAvailable() {
  if (webglOk !== null) return webglOk;
  try { const c = document.createElement('canvas'); webglOk = !!(c.getContext('webgl2') || c.getContext('webgl')); } catch { webglOk = false; }
  return webglOk;
}
export const NO_WEBGL_TEXT = 'The 3D view of the saucer needs WebGL, which this browser has turned off or does not support. The questions still work from the words alone.';
const reducedMotion = () => !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

// ------------------------------------------------------------------ the engine (one per page)
let enginePromise = null, engine = null;
const stats = { loads: 0, renders: 0, stills: 0, mounts: 0, loadMs: null, error: null, software: null, slow: false, alien: 'none', alienMs: null, alienError: null, rebuilds: 0 };
export const saucer3dStats = () => ({ ...stats, ready: !!engine, live: engine?.liveKey() || null, highlighted: engine?.highlighted() || [] });

/** Load three.js + Doily and build the shared scene (once). Resolves to the engine API. */
export function loadSaucer3d() {
  if (enginePromise) return enginePromise;
  const t0 = performance.now();
  stats.loads++;
  enginePromise = (async () => {
    const [THREE, doily, cow] = await Promise.all([import('three'), import(HANGAR + 'models/doily/doily.js'), import(HANGAR + 'models/doily/cow.js')]);
    engine = makeEngine(THREE, doily, cow);
    stats.loadMs = Math.round(performance.now() - t0);
    return engine;
  })().catch((e) => { stats.error = String(e?.message || e); enginePromise = null; throw e; });
  return enginePromise;
}
export const getSaucer3d = () => engine;

function makeEngine(THREE, { buildDoily, buildLandingPad }, { buildCow }) {
  const canvas = document.createElement('canvas');
  canvas.className = 'saucer3d-canvas';
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  const scene = new THREE.Scene();
  const daySky = new THREE.Color(DAY_SKY), nightSky = new THREE.Color(NIGHT_SKY);
  const hemi = new THREE.HemisphereLight(0xe8f2ff, 0x4a5a3a, 1.5);
  const sun = new THREE.DirectionalLight(0xfff6e8, 2.6); sun.position.set(-20, 30, -12);
  const fill = new THREE.DirectionalLight(0xdfe9ff, 0.8); fill.position.set(18, 10, 20);
  scene.add(hemi, sun, fill);
  const LIGHT = [[hemi, 1.5, 0.55], [sun, 2.6, 0.25], [fill, 0.8, 0.2]];   // [light, day, night (moonlight)]
  const camera = new THREE.PerspectiveCamera(28, 1.43, 0.5, 600);
  let software = false;
  try {
    const gl = renderer.getContext(), info = gl.getExtension('WEBGL_debug_renderer_info');
    software = /swiftshader|llvmpipe|software|basic render/i.test(info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : '');
  } catch { /* unknown: assume a GPU */ }
  let slow = software, frameMs = [];
  stats.software = software;

  // the field, the pad, a barn and cows (scenery only: the saucer itself is always the hangar's Doily)
  const own = [];
  const geo = (g) => { own.push(g); return g; };
  const mat = (m) => { own.push(m); return m; };
  const field = new THREE.Mesh(geo(new THREE.CircleGeometry(160, 64)), mat(new THREE.MeshStandardMaterial({ color: 0x4f7d3a, roughness: 1 })));
  field.rotation.x = -Math.PI / 2; field.position.y = -0.01; scene.add(field);
  const pad = buildLandingPad({ radius: 7.5 }); scene.add(pad);
  // a clear night's stars: points on a big dome (night scenes only)
  const stars = (() => {
    const n = 900, pos = new Float32Array(n * 3);
    let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < n; i++) {
      const a = rnd() * Math.PI * 2, el = Math.asin(0.04 + 0.96 * rnd()), r = 400;
      pos.set([r * Math.cos(el) * Math.sin(a), r * Math.sin(el), r * Math.cos(el) * Math.cos(a)], i * 3);
    }
    const g = geo(new THREE.BufferGeometry()); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const p = new THREE.Points(g, mat(new THREE.PointsMaterial({ color: 0xfff6dd, size: 1.6, sizeAttenuation: false, toneMapped: false })));
    p.visible = false; scene.add(p); return p;
  })();
  const barn = (() => {
    const g = new THREE.Group(); g.name = 'barn';
    const red = mat(new THREE.MeshStandardMaterial({ color: 0x9c3b2e, roughness: 0.9 })), white = mat(new THREE.MeshStandardMaterial({ color: 0xeeeae0, roughness: 0.8 }));
    const roofM = mat(new THREE.MeshStandardMaterial({ color: 0x4a4f57, roughness: 0.8 }));
    const W = 10, D = 14, H = 6, R = 4;
    const walls = new THREE.Mesh(geo(new THREE.BoxGeometry(W, H, D)), red); walls.position.y = H / 2; g.add(walls);
    const gable = new THREE.Shape(); gable.moveTo(-W / 2, 0); gable.lineTo(W / 2, 0); gable.lineTo(0, R); gable.closePath();
    const end = geo(new THREE.ExtrudeGeometry(gable, { depth: D, bevelEnabled: false })); end.translate(0, H, -D / 2);
    g.add(new THREE.Mesh(end, red));
    const slope = Math.hypot(W / 2, R), ang = Math.atan2(R, W / 2);
    for (const s of [-1, 1]) {
      const r = new THREE.Mesh(geo(new THREE.BoxGeometry(slope + 0.6, 0.25, D + 0.8)), roofM);
      r.position.set(s * W / 4, H + R / 2 + 0.1, 0); r.rotation.z = -s * ang; g.add(r);
    }
    const door = new THREE.Mesh(geo(new THREE.BoxGeometry(4, 4.4, 0.1)), white); door.position.set(0, 2.2, -D / 2 - 0.05); g.add(door);
    const doorIn = new THREE.Mesh(geo(new THREE.BoxGeometry(3.4, 3.8, 0.14)), red); doorIn.position.set(0, 2.2, -D / 2 - 0.06); g.add(doorIn);
    for (const s of [-1, 1]) { const x = new THREE.Mesh(geo(new THREE.BoxGeometry(0.3, 5, 0.16)), white); x.position.set(0, 2.2, -D / 2 - 0.08); x.rotation.z = s * 0.72; g.add(x); }
    scene.add(g); return g;
  })();
  const cowPool = [];
  function cowAt(i) { while (cowPool.length <= i) { const c = buildCow(); scene.add(c.group); cowPool.push(c); } return cowPool[i]; }

  // the saucer: Doily at its high level, rebuilt once when the Academy alien arrives (it sits in the pilot seat)
  let saucer = null, guestsNow = 0, alienHolder = null, alien = null;
  const records = [];   // { mesh, names } for the highlight table
  function buildSaucer() {
    if (saucer) {   // (only ever rebuilt once, for the alien; the old build never held it)
      scene.remove(saucer.group);
      for (const o of overlays) o.parent?.remove(o);
      overlays = [];
      saucer.group.traverse((m) => { if (m.isMesh || m.isSprite || m.isPoints) m.geometry?.dispose?.(); });
    }
    saucer = buildDoily({ level: 'high', levels: ['high'], mode: 'sim', pilot: alienHolder || true, guests: guestsNow });
    scene.add(saucer.group);
    records.length = 0;
    saucer.levels.high.group.traverse((m) => {
      if (!m.isMesh || m.userData.overlay) return;
      const names = []; for (let o = m; o && o !== saucer.levels.high.group; o = o.parent) if (o.name) names.push(o.name);
      records.push({ mesh: m, names });
    });
    stats.rebuilds++;
    hlKey = null;
  }

  // highlight: a translucent accent fill and an accent outline (back faces pushed out along the normal)
  const outlineW = { value: 0.05 };
  const fillMat = mat(new THREE.MeshBasicMaterial({ color: ACCENT, transparent: true, opacity: 0.5, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4, toneMapped: false }));
  const lineMat = mat(new THREE.MeshBasicMaterial({ color: ACCENT, side: THREE.BackSide, toneMapped: false }));
  lineMat.onBeforeCompile = (sh) => {
    sh.uniforms.outlineW = outlineW;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float outlineW;').replace('#include <begin_vertex>', 'vec3 transformed = vec3(position) + normalize(normal) * outlineW;');
  };
  lineMat.customProgramCacheKey = () => 'saucer3d-outline';
  let overlays = [], hlIds = [], hlKey = null, hlDim = 1;
  /** The meshes behind a highlight id (by name on the mesh or a parent). */
  const meshesFor = (id) => records.filter((r) => (SAUCER_PARTS[id] || []).some((re) => r.names.some((n) => re.test(n)))).map((r) => r.mesh);
  function highlight(ids = []) {
    const key = ids.join(',');
    if (key === hlKey) return;
    hlKey = key;
    for (const o of overlays) o.parent?.remove(o);
    overlays = []; hlIds = [...ids];
    for (const id of ids) for (const m of meshesFor(id)) {
      if (!m.geometry?.attributes?.normal) continue;
      for (const mm of [lineMat, fillMat]) {
        const o = new THREE.Mesh(m.geometry, mm); o.renderOrder = mm === lineMat ? 7 : 8; o.userData.overlay = true; o.raycast = () => {};
        m.add(o); overlays.push(o);
      }
    }
    hlDim = ids.length ? 0.7 : 1;
  }

  buildSaucer();

  // arrows (world frame, drawn over everything)
  const arrowGroup = new THREE.Group(); scene.add(arrowGroup);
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
      const w = a.width || 0.35, head = Math.min(len * 0.45, w * 5);
      const m = new THREE.MeshBasicMaterial({ color: new THREE.Color(a.color || '#ffd25a'), toneMapped: false, depthTest: false, transparent: true });
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(w, w, Math.max(0.01, len - (a.noHead ? 0 : head)), 12), m);
      const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize());
      shaft.quaternion.copy(q); shaft.position.copy(from).addScaledVector(d, (len - (a.noHead ? 0 : head)) / 2 / len);
      const parts = [shaft];
      if (!a.noHead) { const cone = new THREE.Mesh(new THREE.ConeGeometry(w * 2.6, head, 16), m.clone()); cone.quaternion.copy(q); cone.position.copy(from).addScaledVector(d, (len - head / 2) / len); parts.push(cone); }
      for (const p of parts) { p.renderOrder = 9; arrowGroup.add(p); arrowJunk.push(p); }
    }
  }

  // ---- applying a scene at time t
  let live = null, liveHolder = null, liveKey = null, t0 = 0, lastT = 0, raf = 0;
  function apply(spec, t, dt, still) {
    if ((spec.guests || 0) !== guestsNow) { guestsNow = spec.guests || 0; saucer.setGuests(guestsNow); }
    const { state, at } = loopAt(spec, t, still);
    saucer.update({ ...state, instant: true }, still ? 0 : dt);   // the loop already eases; jump to its state
    saucer.group.position.set(at[0], 0, at[1]);
    saucer.group.rotation.y = -(spec.yaw || 0) * Math.PI / 180;
    if (alien && dt > 0) alien.update(dt);
    highlight(spec.hl || []);
    const night = !!spec.night;
    scene.background = night ? nightSky : daySky;
    stars.visible = night;
    field.material.color.setHex(night ? 0x1d3320 : 0x4f7d3a);
    for (const [l, day, n] of LIGHT) l.intensity = (night ? n : day) * hlDim;
    field.visible = !!(spec.ground || spec.pad || spec.barn || spec.cows);
    pad.visible = !!spec.pad;
    barn.visible = !!spec.barn;
    if (spec.barn) { barn.position.set(spec.barn.at[0], 0, spec.barn.at[1]); barn.rotation.y = -(spec.barn.yaw || 0) * Math.PI / 180; }
    const cows = spec.cows || [];
    cowPool.forEach((c, i) => { c.group.visible = i < cows.length; });
    cows.forEach((c, i) => { const cw = cowAt(i); cw.group.visible = true; cw.group.position.set(c.at[0], 0, c.at[1]); cw.group.rotation.y = -(c.yaw || 0) * Math.PI / 180; cw.setFloat(c.float || 0, t); });
    setArrows(spec.arrows || []);
  }
  function aim(spec, aspect) {
    const p = SAUCER_VIEWS[spec.view] || SAUCER_VIEWS.quarter;
    const d = new THREE.Vector3(...p.dir).normalize(), dist = p.dist * Math.max(1, 1.43 / aspect) * (spec.zoom || 1);
    const tgt = new THREE.Vector3(...p.target);
    if (spec.follow !== false && !p.fixed && spec.at && !['farm', 'map', 'wide'].includes(spec.view)) tgt.add(new THREE.Vector3(spec.at[0], 0, spec.at[1]));
    camera.fov = 28; camera.aspect = aspect;
    camera.position.copy(tgt).addScaledVector(d, dist);
    camera.up.set(...(p.up || [0, 1, 0])); camera.lookAt(tgt);
    camera.near = Math.max(0.3, dist - 120); camera.far = dist + 520;
    stars.position.copy(camera.position);
    camera.updateProjectionMatrix();
    outlineW.value = Math.max(0.03, dist * 0.0022);
  }
  function draw(w, h) { renderer.setViewport(0, 0, w, h); renderer.render(scene, camera); stats.renders++; }
  let size = { w: 0, h: 0 };
  function setSize(w, h) { renderer.setPixelRatio(Math.min(2, globalThis.devicePixelRatio || 1)); renderer.setSize(w, h, true); size = { w, h }; }
  const animated = (spec) => !!(spec && (spec.loop || (spec.state?.lights && spec.state.lights !== 'off' && spec.state.lights !== 'all-on') || spec.cows?.some((c) => c.float)));
  const stillOnly = () => reducedMotion() || slow;
  function frame(now) {
    raf = 0;
    if (!live || !liveHolder?.isConnected || document.hidden) return;
    const t = (now - t0) / 1000, dt = Math.min(0.1, Math.max(0, t - lastT)); lastT = t;
    const a = performance.now();
    apply(live, t, dt, stillOnly());
    aim(live, size.w / size.h);
    draw(size.w, size.h);
    if (frameMs.length < 8) { frameMs.push(performance.now() - a); if (frameMs.length === 8 && frameMs.reduce((x, y) => x + y) / 8 > 40) { slow = true; stats.slow = true; } }
    if (animated(live) && !stillOnly()) raf = requestAnimationFrame(frame);
  }
  function requestRender() { if (!raf && live) raf = requestAnimationFrame(frame); }
  document.addEventListener('visibilitychange', () => { if (!document.hidden) requestRender(); });

  function show(holder, spec, w, h) {
    if (raf) { cancelAnimationFrame(raf); raf = 0; }
    live = spec; liveHolder = holder; liveKey = JSON.stringify(spec);
    holder.textContent = ''; holder.append(canvas);
    setSize(w, h);
    t0 = performance.now(); lastT = 0;
    const still = stillOnly();
    apply(spec, spec.t ?? 0, 0, still);
    aim(spec, w / h);
    draw(w, h);
    if (animated(spec) && !still) raf = requestAnimationFrame(frame);
  }
  function still(spec, w, h) {
    const keep = { ...size };
    setSize(w, h);
    apply(spec, spec.t ?? 0.4, 0, true);
    aim(spec, w / h);
    draw(w, h);
    const url = canvas.toDataURL('image/png');
    stats.stills++;
    if (live) { setSize(keep.w || w, keep.h || h); apply(live, lastT, 0, stillOnly()); aim(live, (keep.w || w) / (keep.h || h)); draw(keep.w || w, keep.h || h); }
    return url;
  }
  /** Seat the Academy alien (AvioWeave People) in the pilot seat: rebuilds the saucer with it and redraws. */
  function seatAlien(character) {
    alien = character;
    // the people characters face +Z; Doily's seatMount faces -Z (the way it flies): turn it round inside a holder
    alienHolder = new THREE.Group(); alienHolder.name = 'academy-alien-pilot';
    character.root.rotation.y = Math.PI; alienHolder.add(character.root);
    character.play('sit', { fade: 0 });
    character.update(0.5);   // settle the pose and the antenna springs before it is first seen
    buildSaucer();
    if (live) { apply(live, lastT, 0, stillOnly()); aim(live, size.w / size.h); draw(size.w, size.h); }
  }
  return {
    THREE, renderer, canvas, scene, camera, get saucer() { return saucer; }, show, still, highlight, requestRender, seatAlien,
    meshesFor, liveKey: () => liveKey, highlighted: () => [...hlIds], animating: () => !!raf,
    get stillOnly() { return stillOnly(); }, get software() { return software; }, get alienAboard() { return !!alienHolder && saucer.pilotObject === alienHolder; },
  };
}

// ------------------------------------------------------------------ the Academy alien pilot (loaded after the first picture)
let alienPromise = null;
const thumbs = new Map();   // key -> data URL
/**
 * Load the Saucer Academy alien (vendored AvioWeave People, low detail GLB, ~2.5 MB) and seat it in the pilot seat.
 * Called after the first saucer picture is on screen, so it never delays it; until it lands Doily's own placeholder
 * pilot (the same colors) flies. `force` loads it on a software renderer too (tests). Resolves true when aboard.
 */
export function loadAlienPilot({ force = false } = {}) {
  if (alienPromise) return alienPromise;
  alienPromise = loadSaucer3d().then(async (e) => {
    const saveData = !!globalThis.navigator?.connection?.saveData;
    if ((e.software || saveData) && !force) { stats.alien = 'skipped'; alienPromise = null; return false; }
    stats.alien = 'loading';
    const t = performance.now();
    const { loadAcademyAlien } = await import(PEOPLE);
    const character = await loadAcademyAlien({ lod: 'low' });
    e.seatAlien(character);
    thumbs.clear();   // stills drawn with the placeholder pilot are redrawn with the alien when next shown
    stats.alien = e.alienAboard ? 'aboard' : 'error';
    stats.alienMs = Math.round(performance.now() - t);
    return e.alienAboard;
  }).catch((err) => { stats.alien = 'error'; stats.alienError = String(err?.message || err); return false; });
  return alienPromise;
}

// ------------------------------------------------------------------ what courses call
let mountSerial = 0;
function holderFor(container, spec, width, height, cls) {
  const box = document.createElement('div');
  box.className = cls;
  box.style.width = width + 'px'; box.style.height = height + 'px'; box.style.position = 'relative';
  box.setAttribute('role', 'img');
  box.setAttribute('aria-label', spec.alt || '3D saucer');
  container.append(box);
  return box;
}
function fallback(box, text = NO_WEBGL_TEXT) { box.classList.add('saucer3d-fallback'); box.textContent = text; }

/** Show a live scene in `container` (appends a sized box). Returns the box. Safe to call before three.js has loaded. */
export function mountSaucer(container, spec, { width = 320, height = 224 } = {}) {
  const box = holderFor(container, spec, width, height, 'saucer3d');
  const serial = ++mountSerial;
  stats.mounts++;
  if (!webglAvailable()) { fallback(box); return box; }
  const go = (e) => {
    if (serial !== mountSerial || !box.isConnected) return;
    try { e.show(box, spec, width, height); } catch (err) { stats.error = String(err?.message || err); fallback(box); return; }
    if (!alienPromise) setTimeout(() => loadAlienPilot(), 0);   // after the first picture: never in its way
  };
  if (engine) go(engine);
  else {
    box.classList.add('saucer3d-loading');
    box.textContent = 'Loading the 3D saucer…';
    loadSaucer3d().then((e) => { box.classList.remove('saucer3d-loading'); go(e); }, () => fallback(box));
  }
  return box;
}

let thumbQueue = Promise.resolve();
/** A small still of `spec` (cached) in `container`, rendered by the same renderer. Returns the box. */
export function saucerThumb(container, spec, { width = 120, height = 84 } = {}) {
  const box = holderFor(container, spec, width, height, 'saucer3d saucer3d-thumb');
  if (!webglAvailable()) { fallback(box, '3D view needs WebGL'); return box; }
  const key = JSON.stringify(spec) + `@${width}x${height}`;
  const put = (url) => { const img = new Image(width, height); img.alt = ''; img.src = url; box.textContent = ''; box.append(img); };
  if (thumbs.has(key)) { put(thumbs.get(key)); return box; }
  const render = () => {
    thumbQueue = thumbQueue.then(() => loadSaucer3d()).then((e) => new Promise((r) => setTimeout(r, 0)).then(() => {
      if (!box.isConnected) return;
      if (!thumbs.has(key)) thumbs.set(key, e.still(spec, width, height));
      put(thumbs.get(key));
    })).catch(() => fallback(box, '3D view needs WebGL'));
  };
  if (typeof IntersectionObserver === 'function') {
    const io = new IntersectionObserver((es) => { if (es.some((x) => x.isIntersecting)) { io.disconnect(); render(); } });
    io.observe(box);
  } else render();
  return box;
}
export const thumbCacheSize = () => thumbs.size;
