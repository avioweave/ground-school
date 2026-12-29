// plane3d projectPoint: the pure projection that courses use to put labels, arrows and smoke on the 3D airplane
// must land where three.js really draws the point (same camera presets, same CG pivot and attitude order).
import test from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { PRESETS, PRESETS_BY_MODEL, NEEDLE_CG, SPINDLE_CG, CG_BY_MODEL, DEFAULT_MODEL, modelOf, projectPoint, cameraFor, labelBox } from '../src/lib/plane3d.js';

const THREE_URL = new URL('../vendor/three/three.module.min.js', import.meta.url).href;
registerHooks({ resolve: (spec, ctx, next) => (spec === 'three' ? { url: THREE_URL, shortCircuit: true } : next(spec, ctx)) });
const noop = new Proxy(function () {}, { get: (_, k) => (k === Symbol.toPrimitive ? () => 0 : noop), apply: () => noop });
globalThis.document ??= { createElement: () => ({ width: 0, height: 0, style: {}, getContext: () => noop, toDataURL: () => '' }) };

test('NEEDLE_CG matches the hangar balance model (the renderer pivots there)', async () => {
  const { cg } = await import('../vendor/avioweave-hangar/src/models/needle/balance.js');
  const c = cg({ occupants: 1, fuel: 'full' });
  assert.ok(Math.abs(c.y - NEEDLE_CG.y) < 1e-3 && Math.abs(c.z - NEEDLE_CG.z) < 1e-3, JSON.stringify(c));
});

test('SPINDLE_CG matches the hangar balance model; Spindle is the default, Needle the second airplane', async () => {
  const { cg } = await import('../vendor/avioweave-hangar/src/models/spindle/balance.js');
  const c = cg({ occupants: 1, fuel: 'full' });
  assert.ok(Math.abs(c.y - SPINDLE_CG.y) < 1e-3 && Math.abs(c.z - SPINDLE_CG.z) < 1e-3, JSON.stringify(c));
  assert.equal(DEFAULT_MODEL, 'spindle'); assert.equal(modelOf({}), 'spindle'); assert.equal(modelOf({ model: 'needle' }), 'needle');
  // every Needle preset is still there, and Spindle has the same set
  assert.deepEqual(Object.keys(PRESETS_BY_MODEL.needle), Object.keys(PRESETS)); assert.equal(PRESETS_BY_MODEL.needle, PRESETS);
  assert.deepEqual(Object.keys(PRESETS_BY_MODEL.spindle).sort(), Object.keys(PRESETS).sort());
});

test('projectPoint agrees with three.js for every preset, with and without attitude', async () => {
  const THREE = await import('three');
  const pts = [[0, 1.2, -3.5], [0, 0.08, -0.74], [0, 1.35, -1.05], [4.5, 1.1, -0.6], [0, 2.9, 3.6], [-2, 1, 1]];
  const atts = [null, { pitch: 6 }, { yaw: 180, pitch: -5 }, { bank: 20, pitch: 4, yaw: 30 }];
  for (const model of ['spindle', 'needle']) for (const view of Object.keys(PRESETS)) for (const attitude of atts) for (const [w, h] of [[322, 225], [120, 84], [200, 300]]) {
    const spec = { model, view, attitude, zoom: view === 'top' ? 1.4 : undefined }, C = CG_BY_MODEL[model];
    const cam = cameraFor(spec, w / h);
    const camera = new THREE.PerspectiveCamera(cam.fov, w / h, 0.1, 200);
    camera.position.set(...cam.eye); camera.up.set(...cam.up); camera.lookAt(...cam.target); camera.updateMatrixWorld(true);
    const a = { bank: 0, pitch: 0, yaw: 0, ...(attitude || {}) }, D = Math.PI / 180;
    const pivot = new THREE.Group(); pivot.position.set(C.x, C.y, C.z);
    const inner = new THREE.Group(); inner.position.set(-C.x, -C.y, -C.z); pivot.add(inner);
    pivot.rotation.set(a.pitch * D, -a.yaw * D, -a.bank * D, 'YXZ'); pivot.updateMatrixWorld(true);
    for (const p of pts) {
      const v = new THREE.Vector3(...p).applyMatrix4(inner.matrixWorld);
      if (v.clone().applyMatrix4(camera.matrixWorldInverse).z > -0.2) continue;   // behind the camera (cockpit view)
      v.project(camera);
      const want = { x: ((v.x + 1) / 2) * w, y: ((1 - v.y) / 2) * h }, got = projectPoint(spec, w, h, p);
      assert.ok(Math.abs(want.x - got.x) < 0.01 && Math.abs(want.y - got.y) < 0.01, `${model} ${view} ${JSON.stringify(attitude)} ${p}: ${JSON.stringify(got)} vs ${JSON.stringify(want)}`);
    }
  }
});

test('left view: nose on the left, tail on the right, wheels below the cabin', () => {
  for (const model of ['spindle', 'needle']) {
  const s = { model, view: 'left' }, at = (p) => projectPoint(s, 322, 225, p);
  assert.ok(at([0, 1.2, -3.5]).x < at([0, 1.35, -1.05]).x && at([0, 1.35, -1.05]).x < at([0, 2.9, 3.6]).x);
  assert.ok(at([0, 0.08, -0.74]).y > at([0, 1.35, -1.05]).y);
  }
});

test('3D labels stay inside the picture whatever their anchor', () => {
  // aero ground effect: a 150 px label anchored near the left edge was cut to "ss than a wingspan up"
  for (const align of ['left', 'right', 'center']) for (const [x, y] of [[-30, 100], [10, 5], [300, 220], [160, 110], [340, -20]]) {
    const b = labelBox(x, y, 150, 16, 322, 225, align);
    assert.ok(b.left >= 4 && b.left + 150 <= 318 && b.top >= 4 && b.top + 16 <= 221, `${align} ${x},${y}: ${JSON.stringify(b)}`);
  }
  assert.deepEqual(labelBox(100, 100, 50, 16, 322, 225, 'right'), { left: 50, top: 92 }, 'unclamped: ends at the point');
  assert.deepEqual(labelBox(100, 100, 50, 16, 322, 225, 'left'), { left: 100, top: 92 }, 'unclamped: starts at the point');
});
