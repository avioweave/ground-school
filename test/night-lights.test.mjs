// Night course, other airplanes' lights: the scenes use the real 3D trainer (Spindle), its light lamps sit where the handbook
// says (red left wingtip, green right wingtip, white tail, beacon on top of the fin), and from every pose a question
// can show, the steady lights a viewer sees are exactly the ones that give that answer (the hangar's own light
// coverage and airframe blocking, 14 CFR 23.1385-23.1401 sectors).
import test from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { eyeFrom, nightLights } from '../src/lib/plane3d.js';
import course, { ITEMS, DIRECTIONS, makePrompt } from '../src/courses/night/index.js';
import { makeRng } from '../src/drill.js';

const THREE_URL = new URL('../vendor/three/three.module.min.js', import.meta.url).href;
registerHooks({ resolve: (spec, ctx, next) => (spec === 'three' ? { url: THREE_URL, shortCircuit: true } : next(spec, ctx)) });
const noop = new Proxy(function () {}, { get: (_, k) => (k === Symbol.toPrimitive ? () => 0 : noop), apply: () => noop });
globalThis.document ??= { createElement: () => ({ width: 0, height: 0, style: {}, getContext: () => noop, toDataURL: () => '' }) };

const NAMES = ['navLeft', 'navRight', 'tail', 'beacon'];
async function needle() {
  const THREE = await import('three');
  const { buildSpindle } = await import('../vendor/avioweave-hangar/src/models/spindle/spindle.js');
  const { cg } = await import('../vendor/avioweave-hangar/src/models/spindle/balance.js');
  const { lightVisibility } = await import('../vendor/avioweave-hangar/src/models/spindle/visibility.js');
  const p = buildSpindle({ level: 'high', levels: ['high'], registration: false });
  p.group.updateMatrixWorld(true);
  const at = {};
  for (const n of NAMES) { const v = new THREE.Vector3(); p.lamps[n].lens.getWorldPosition(v); at[n] = v; }
  const c = cg({ occupants: 1, fuel: 'full' });
  return { p, at, CG: { x: 0, y: c.y, z: c.z }, lightVisibility };
}
const seenFrom = (m, from) => {
  const eye = eyeFrom(from, m.CG);
  return Object.fromEntries(NAMES.map((n) => [n, m.lightVisibility(n, m.at[n], eye).k]));
};

test("Spindle's light lamps: red left wingtip, green right wingtip, white tail, red beacon on the fin", async () => {
  const { p, at } = await needle();
  // model frame: nose toward -Z, the airplane's right toward +X, up +Y
  assert.ok(at.navLeft.x < -4.5, 'red lamp out on the LEFT wingtip'); assert.equal(p.lamps.navLeft.color, 0xff2a1f);
  assert.ok(at.navRight.x > 4.5, 'green lamp out on the RIGHT wingtip'); assert.equal(p.lamps.navRight.color, 0x22ff55);
  assert.ok(Math.abs(at.navLeft.z - at.navRight.z) < 1e-6 && Math.abs(at.navLeft.x + at.navRight.x) < 1e-6, 'a mirrored pair');
  assert.ok(Math.abs(at.tail.x) < 0.01 && at.tail.z > 3.5, 'white lamp at the tail'); assert.equal(p.lamps.tail.color, 0xffffff);
  assert.ok(Math.abs(at.beacon.x) < 0.01 && at.beacon.y > 2.5 && at.beacon.z > 3, 'beacon on top of the fin');
  assert.equal(p.lamps.beacon.color >> 16, 0xff, 'the beacon is red');
});

test('night scenes light the position lights and the beacon, not the strobes', () => {
  assert.deepEqual(nightLights({}), { nav: true, beacon: true, strobe: false, landing: false, taxi: false, panel: false });
});

test('every direction pose shows exactly the steady lights that give its answer', async () => {
  const m = await needle();
  for (const [key, d] of Object.entries(DIRECTIONS)) {
    for (const az of d.az) for (const el of d.el) for (const dist of [160, 220, 260, 320]) {
      const k = seenFrom(m, { az, el, dist });
      for (const n of ['navLeft', 'navRight', 'tail']) {
        const want = d.seen.includes(n);
        assert.ok(want ? k[n] >= 0.45 : k[n] === 0,   // 0.45: close and high ahead, Spindle's wingtip lights fade to half (0.498 at 160 m, 12°)
           `${key} az ${az} el ${el} dist ${dist}: ${n} seen ${k[n].toFixed(2)}`);
      }
      // the beacon shows all round, unless the airframe is in the way (from low ahead, the cabin hides the fin top)
      if (el >= 0) assert.ok(k.beacon > 0.5, `${key} az ${az} el ${el}: beacon ${k.beacon}`);
    }
  }
});

test('each answer is true of the geometry: where the nose points as the viewer sees it', () => {
  // independent of the light table: the airplane flies toward its nose (-Z); the viewer at eyeFrom() looks at it
  for (const [key, d] of Object.entries(DIRECTIONS)) for (const az of d.az) for (const el of d.el) {
    const e = eyeFrom({ az, el, dist: 260 });
    const fwd = { x: -e.x, y: -e.y, z: -e.z }, n = Math.hypot(fwd.x, fwd.y, fwd.z);
    const right = { x: -fwd.z / n, z: fwd.x / n };   // viewer's right = forward x up
    const vel = { x: 0, z: -1 };
    const across = vel.x * right.x + vel.z * right.z, closing = -(vel.x * e.x + vel.z * e.z) / n;
    const want = { toward: closing < -0.95, away: closing > 0.5, l2r: across > 0.9, r2l: across < -0.9 }[key];
    assert.ok(want, `${key} az ${az}: across ${across.toFixed(2)} closing ${closing.toFixed(2)}`);
  }
});

test('question and intro scenes are the 3D airplane at night; questions show only its lights', async () => {
  const m = await needle();
  const rng = makeRng(5);
  const KEY = { 'see-toward': 'toward', 'see-away': 'away', 'see-l2r': 'l2r', 'see-r2l': 'r2l' };
  let pictures = 0;
  for (let round = 0; round < 80; round++) for (const id of Object.keys(KEY)) {
    const p = makePrompt(id, rng);
    if (!p.scene) continue;
    pictures++;
    const sp = p.scene.plane;
    assert.equal(sp.night, true, 'questions: airframe unlit, lights only');
    assert.ok(sp.from && !sp.hl, id);
    assert.equal(p.text, DIRECTIONS[KEY[id]].answer);
    const k = seenFrom(m, sp.from);
    const lit = ['navLeft', 'navRight', 'tail'].filter((n) => k[n] > 0);
    assert.deepEqual(lit.sort(), [...DIRECTIONS[KEY[id]].seen].sort(), `${id} ${JSON.stringify(sp.from)}`);
    assert.ok(!/toward|away|left|right|crossing/i.test(sp.alt), `alt names no answer: ${sp.alt}`);
  }
  assert.ok(pictures > 150, String(pictures));
  for (const id of [...Object.keys(KEY), 'see-beacon']) {
    const sc = course.intro(id).scene;
    assert.equal(sc.plane.night, 'moon', `${id}: intro shows a faint airframe so the lights have a place`);
  }
});

test('the traffic level: 5 items, one-key answers, sources cite AFH figure 11-4 and AIM 4-3-24', () => {
  const lv = course.levels.find((l) => l.id === 'traffic');
  assert.ok(lv);
  assert.equal(course.pools.traffic.length, 5);
  assert.ok(course.sources.some((s) => /11-4/.test(s.title) && /8083-3C/.test(s.title)));
  assert.ok(course.sources.some((s) => /4-3-24 Use of Aircraft Lights/.test(s.title)));
  assert.ok(course.sources.some((s) => /25C/.test(s.title)));
  for (const i of ITEMS.filter((x) => x.group === 'traffic')) assert.ok(course.intro(i.id).text.length <= 280, i.id);
});
