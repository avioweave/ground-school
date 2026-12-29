// plane3d: the part table resolves on the real vendored Needle model, scene specs are valid, and every caption in
// the parts course is true of Needle as rendered (low wing, retractable tricycle gear, sliding canopy, no struts).
import test from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { PART_MESHES, NOT_ON_NEEDLE, NEEDLE_FACTS, resolvePart } from '../src/lib/plane3d-parts.js';
import { PRESETS, SURFACES, COCKPIT_PARTS } from '../src/lib/plane3d.js';
import course, { ITEMS, MISS, makePrompt } from '../src/courses/parts/index.js';
import { makeRng } from '../src/drill.js';

// The vendored hangar imports the bare name 'three' (the page's import map); point node at the vendored copy too.
const THREE_URL = new URL('../vendor/three/three.module.min.js', import.meta.url).href;
registerHooks({ resolve: (spec, ctx, next) => (spec === 'three' ? { url: THREE_URL, shortCircuit: true } : next(spec, ctx)) });
// building the model draws a few canvas textures: a do-nothing document is enough in node
const noop = new Proxy(function () {}, { get: (_, k) => (k === Symbol.toPrimitive ? () => 0 : noop), apply: () => noop });
globalThis.document ??= { createElement: () => ({ width: 0, height: 0, style: {}, getContext: () => noop, toDataURL: () => '' }) };

async function needleRecords() {
  const THREE = await import('three');
  const { buildNeedle } = await import('../vendor/avioweave-hangar/src/models/needle/needle.js');
  const p = buildNeedle({ level: 'high', levels: ['high'], jacks: false });
  const level = p.levels.high.group; p.group.updateMatrixWorld(true);
  const records = [];
  level.traverse((m) => {
    if (!m.isMesh || m.name === 'prop-disc' || m.name === 'prop-heat-ring') return;
    const names = []; for (let o = m; o && o !== level; o = o.parent) if (o.name) names.push(o.name);
    const b = new THREE.Box3().setFromObject(m), c = new THREE.Vector3(), s = new THREE.Vector3(); b.getCenter(c); b.getSize(s);
    records.push({ names, named: !!m.name, parentName: m.parent?.name || '', center: c, size: s });
  });
  return { records, p };
}

test('every course part id resolves to at least one Needle mesh, in the right place', async () => {
  const { records } = await needleRecords();
  const at = (id) => resolvePart(id, records).map(({ index }) => records[index]);
  for (const id of Object.keys(PART_MESHES)) assert.ok(at(id).length >= 1, `${id} resolves to no mesh`);
  // spot checks of geometry, so a renamed mesh cannot silently point at the wrong part
  assert.ok(at('aileron').every((r) => Math.abs(r.center.x) > 2.5), 'ailerons are outboard');
  assert.ok(at('flaps').every((r) => Math.abs(r.center.x) < 2.6), 'flaps are inboard');
  assert.equal(at('aileron').length, 2); assert.equal(at('flaps').length, 2); assert.equal(at('elevator').length, 2);
  assert.ok(at('hstab').some((r) => r.center.x < -0.5) && at('hstab').some((r) => r.center.x > 0.5), 'both stabilizer halves');
  assert.ok(at('vstab').every((r) => Math.abs(r.center.x) < 0.1 && r.center.z > 2), 'fin on the centerline at the tail');
  assert.ok(at('rudder').every((r) => r.center.z > 3.5), 'rudder at the back of the fin');
  assert.ok(at('trimtab').length === 1 && at('trimtab')[0].center.z > 3.5, 'one trim tab on the elevator');
  assert.ok(at('gear').filter((r) => r.names.includes('wheel-left') || r.names.includes('wheel-right') || r.names.includes('wheel-nose')).length >= 3, 'three wheels');
  assert.ok(at('wing').some((r) => r.names.includes('deice-boot')) && !at('wing').some((r) => r.names.includes('deice-boot') && r.center.z > 1), 'only the wing boots');
  assert.ok(at('control-wheel').length >= 2, 'the cabin\'s control wheels');
});

test('Needle facts the captions rely on match the model', async () => {
  const { records, p } = await needleRecords();
  const has = (n) => records.some((r) => r.names.includes(n));
  assert.equal(NEEDLE_FACTS.wing, 'low');
  // low wing: the wing's top is below the cabin floor line + canopy; fuselage sits between the wing roots
  const wing = records.find((r) => r.names[0] === 'wing-left'), fus = records.find((r) => r.names[0] === 'fuselage');
  assert.ok(wing.center.y < fus.center.y, 'wing below the fuselage center: a low wing');
  assert.ok(!has('wing-strut') && !records.some((r) => /strut/.test(r.names[0]) && r.size.y > 0.5 && Math.abs(r.center.x) > 0.6 && r.center.y > 1), 'no wing struts');
  assert.ok(has('nose-steer') && has('wheel-left') && has('wheel-right'), 'tricycle gear');
  assert.ok(has('wheel-well') && has('main-door'), 'retractable: wheel wells and gear doors');
  assert.ok(has('canopy-hood') && has('canopy-rail'), 'sliding canopy');
  assert.ok(has('seat-left') && has('seat-right'), 'two front seats side by side');
  assert.ok(!has('throttle') && !has('mixture') && !has('rudder-pedal'), 'no engine knobs or pedals modeled (NOT_ON_NEEDLE)');
  assert.equal(p.paint ? 'needle' : 'needle', p.model);
});

test('scene specs: known presets, part ids and surfaces', () => {
  const rng = makeRng(3);
  const scenes = [];
  for (const it of ITEMS) {
    scenes.push(course.intro(it.id).scene);
    for (let i = 0; i < 40; i++) scenes.push(makePrompt(it.id, rng).scene);
  }
  for (const s of scenes) {
    if (!s) continue;
    assert.ok(s.plane, 'every picture is the 3D model (no SVG airplanes)');
    const sp = s.plane;
    assert.ok(PRESETS[sp.view], sp.view);
    for (const id of sp.hl || []) assert.ok(PART_MESHES[id], id);
    if (sp.loop) assert.ok(SURFACES.includes(sp.loop.surface), sp.loop.surface);
    if (sp.cockpit) assert.ok(COCKPIT_PARTS.includes(sp.cockpit.part), sp.cockpit.part);
    assert.ok(!('labels' in sp) && !('label' in sp), 'no labels on the model');
  }
});

// ---- captions must be true of Needle as rendered
const KNOWN_FALSE = [
  /as drawn here/i, /drawn here/i, /shown here/i, /high wing,? as (drawn|shown)/i, /\bthe strut\b/i, /this (trainer|airplane) has fixed/i,
  /this (trainer|airplane) has (a )?(high|mid) wing/i, /\b(two|both|cabin|side) doors?\b/i, /\bthe yoke\b/i, /bright (rudder )?pedal/i,
  /the dot marks/i, /as the arrow shows/i, /highlighted control\b(?! surface)/i, /schematic/i,
];
function allText() {
  const out = [];
  for (const it of ITEMS) {
    const intro = course.intro(it.id);
    out.push([`${it.id} intro`, `${intro.title} ${intro.text} ${intro.answer}`]);
    out.push([`${it.id} miss`, MISS[it.id]]);
  }
  const rng = makeRng(17);
  for (let r = 0; r < 60; r++) for (const it of ITEMS) {
    const p = makePrompt(it.id, rng);
    const wrong = p.answer.type === 'choose' ? (p.solution + 1) % p.answer.options.length : p.answer.choices.find((c) => c.id !== p.solution).id;
    out.push([`${it.id} question`, `${p.question} ${p.hint} ${(p.answer.options || p.answer.choices).map((o) => o.label).join(' ')} ${p.check(wrong).detail} ${p.scene?.plane?.alt || ''}`]);
  }
  out.push(['summary', course.summary]);
  return out;
}

test('no caption claims something Needle does not show', () => {
  for (const [where, text] of allText()) for (const re of KNOWN_FALSE) assert.ok(!re.test(text), `${where}: ${re} in "${text}"`);
});

test('captions say how Needle differs from common trainers, in words', () => {
  const by = Object.fromEntries(ITEMS.map((i) => [i.id, course.intro(i.id).text]));
  assert.match(by.wing, /low wing, like this trainer/);
  assert.match(by.wing, /high wing/); assert.match(by.wing, /strut/);
  assert.match(by.gear, /retractable/); assert.match(by.gear, /fixed gear/);
  // Needle's cabin has no engine knobs or pedals: the cockpit library's parts are drawn beside it, and the intro says so
  for (const id of ['throttle', 'mixture', 'carb', 'pedals', 'trim']) {
    assert.ok(course.intro(id).scene.plane.cockpit, `${id}: the cockpit part, not a fake on the model`);
    assert.match(by[id], /no (engine knobs|rudder pedals|trim wheel) modeled; .*shown as a cockpit part/);
  }
  for (const s of Object.values(NOT_ON_NEEDLE)) assert.ok(s.length < 140 && /this trainer/i.test(s), s);
});

// ---- the cockpit library's 0.4.0 parts drawn beside Needle (spec.cockpit): built in node, captions true of them
test('cockpit parts: the vendored builders make the parts the course uses, and their state matches the course', async () => {
  const THREE = await import('three');
  const C = '../vendor/avioweave-cockpit/src/three/';
  const { buildEngineControls } = await import(C + 'engine-controls.js');
  const { buildRudderPedals } = await import(C + 'rudder-pedals.js');
  const { buildTrimWheel } = await import(C + 'trim-wheel.js');
  const { buildFlapControl } = await import(C + 'flap-control.js');
  const { explainPlunger, engineRpm, PLUNGER_KINDS } = await import(C + 'plunger-state.js');
  const { explainPedals } = await import(C + 'pedal-state.js');
  const opts = { level: 'high', levels: ['high'] };
  const engine = buildEngineControls(THREE, { ...opts, carbHeat: true, prop: false });
  assert.deepEqual(engine.order, ['carbHeat', 'throttle', 'mixture'], 'fixed-pitch trainer: no propeller knob');
  assert.ok(Object.values(engine.parts).every((p) => p.label?.mesh), 'placards exist (hidden for which-knob questions)');
  // the knob looks the course teaches (KNOB_LOOK) are the library's shapes and colors
  assert.equal(PLUNGER_KINDS.throttle.shape, 'smooth'); assert.equal(PLUNGER_KINDS.throttle.colorName, 'black');
  assert.equal(PLUNGER_KINDS.mixture.shape, 'ribbed'); assert.equal(PLUNGER_KINDS.mixture.colorName, 'red');
  assert.equal(PLUNGER_KINDS.carbHeat.shape, 'square');
  // rpm the intros feed Needle: idle turns, full throttle more, idle cutoff stops it, carb heat drops it a little
  engine.set({ throttle: 0, mixture: 1, carbHeat: 1 }); const idle = engine.rpm();
  engine.set({ throttle: 1 }); const full = engine.rpm();
  engine.set({ mixture: 0 }); assert.equal(engine.rpm(), 0, 'idle cutoff stops the engine');
  engine.set({ mixture: 1, carbHeat: 0 }); assert.ok(engine.rpm() < full && engine.rpm() > full - 150, 'carb heat: a small rpm drop');
  assert.ok(idle > 0 && full > idle);
  assert.match(explainPlunger('throttle', 1), /full power/); assert.match(explainPlunger('mixture', 0), /engine stops/);
  assert.match(explainPlunger('carbHeat', 0), /hot air/); assert.equal(engineRpm({ throttle: 1, hasProp: false }), full);
  // pedals: + yaw = right pedal forward = rudder right (Needle's + rudder = nose right); toe brakes tip only their pedal
  const ped = buildRudderPedals(THREE, opts);
  ped.set({ yaw: 1 });
  assert.deepEqual(ped.controls({ elevator: 0.2, aileron: -0.3 }), { elevator: 0.2, aileron: -0.3, rudder: 1 });
  assert.ok(ped.state.rightForward > 0 && ped.state.leftForward < 0);
  ped.set({ yaw: 0, brakeLeft: 1 }); assert.ok(ped.state.leftBrakeDeg > 0 && ped.state.rightBrakeDeg === 0);
  assert.match(explainPedals({ yaw: -1 }), /nose yaws left/); assert.match(explainPedals({ brakeRight: 1 }), /turns the airplane right/);
  // trim: + = nose up, tab trailing edge down; Needle's elevator follows trim a little (its trimElevatorDeg), so the caption is true
  const trim = buildTrimWheel(THREE, opts);
  trim.set(1); assert.equal(trim.value, 1); assert.equal(trim.state.tab, 'down');
  assert.match(trim.caption(), /tab goes down/);
  const { LIMITS } = await import('../vendor/avioweave-hangar/src/models/needle/state.js');
  assert.ok(LIMITS.trimElevatorDeg > 0, 'Needle holds the elevator up with nose-up trim (caption: "it holds the elevator up")');
  assert.equal(LIMITS.flapDeg, 30, 'Needle flaps 0..1 = 0..30 degrees, as the flap switch indicator reads');
  // flap switch: DOWN with the flaps still up is the "move down together" question picture (nothing moved yet)
  const flaps = buildFlapControl(THREE, { ...opts, style: 'switch' });
  flaps.set({ deg: 0, command: 1 }); assert.equal(flaps.flaps(), 0); assert.ok(flaps.state.switchTilt < 0, 'tab tipped down');
  flaps.set({ deg: 20, command: 0 }); assert.match(flaps.caption(), /Flaps 20/); assert.ok(Math.abs(flaps.flaps() - 2 / 3) < 1e-9);
  for (const p of [engine, ped, trim, flaps]) p.dispose();
});
