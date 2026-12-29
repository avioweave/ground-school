// engine-controls.js - the engine plungers lined up the usual way: throttle, propeller, mixture from left to right
// (14 CFR 23.777(d)), with an optional carburetor heat knob to the left of the throttle (the same rule's panel
// placement). Each one is a buildPlunger part (plunger.js); this only places them and reads the engine rpm the demo
// derives from them.
//
//   const engine = buildEngineControls(THREE, { prop: true, carbHeat: true });
//   engine.set({ throttle: 1, mixture: 0.8 });
//   engine.rpm();                       // the demo's teaching rpm (plunger-state.js engineRpm)
//   needle.update({ rpm: engine.rpm() });
//
// Model space: like the plungers (panel face z = 0); the throttle's shaft is at the origin, the others at
// PLUNGER.spacing steps along x.
import { buildPlunger } from './plunger.js';
import { PLUNGER, ENGINE_ORDER, engineRpm, explainPlunger } from './plunger-state.js';

export function buildEngineControls(THREE, options = {}) {
  if (!THREE || !THREE.Group) throw new Error('buildEngineControls(THREE, options): pass the three.js module as the first argument');
  const spacing = options.spacing ?? PLUNGER.spacing;
  const order = [...(options.carbHeat ? ['carbHeat'] : []), ...ENGINE_ORDER.filter((k) => k !== 'prop' || options.prop !== false)];
  const group = new THREE.Group(); group.name = 'engine-controls';
  const parts = {}, ti = order.indexOf('throttle');
  order.forEach((kind, i) => {
    const p = buildPlunger(THREE, { kind, level: options.level, levels: options.levels, value: options.values?.[kind] });
    p.group.position.x = (i - ti) * spacing;
    group.add(p.group); parts[kind] = p;
  });
  const hasProp = !!parts.prop;
  const api = {
    kind: 'engine-controls', group, parts, order: order.slice(), hasProp,
    get state() { return Object.fromEntries(order.map((k) => [k, parts[k].value])); },
    /** { throttle, prop, mixture, carbHeat } (any subset), each 0 .. 1 with 1 = in. */
    set(s = {}) { for (const k of order) if (s[k] != null) parts[k].set(s[k]); return api.state; },
    rpm(running = true) { return engineRpm({ ...api.state, hasProp, running }); },
    captions() { return Object.fromEntries(order.map((k) => [k, explainPlunger(k, parts[k].value)])); },
    setLevel(k) { for (const p of Object.values(parts)) p.setLevel(k); return k; },
    update(camera) { for (const p of Object.values(parts)) p.update(camera); },
    lodStats() {
      const out = {};
      for (const p of Object.values(parts)) for (const [k, s] of Object.entries(p.lodStats())) { out[k] ??= { triangles: 0, drawCalls: 0 }; out[k].triangles += s.triangles; out[k].drawCalls += s.drawCalls; }
      return out;
    },
    dispose() { for (const p of Object.values(parts)) p.dispose(); group.parent?.remove(group); },
  };
  return api;
}
