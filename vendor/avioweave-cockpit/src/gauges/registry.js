// registry.js - the list of known gauges, one function to draw any of them, and the knobs-and-buttons helpers.
// It imports NO gauge, so a page that wants only two gauges pays only for those two (see README, "Import only
// what you use"). gauges/all.js registers the whole set.
//
// A gauge is a plain object:
//   {
//     type: 'airspeed',          // the name used in dashboard configs
//     title: 'Airspeed',         // a short name for people
//     reads: ['airspeed'],       // which state fields it uses (for documentation and the demo)
//     about: '...',              // plain-words explanation shown by the demo
//     options: { ... },          // defaults; a config's "options" are merged over these
//     draw(ctx, w, h, state, options) { ... }   // paint the box (0, 0, w, h)
//
//     // optional, added in 0.2.0:
//     frame: { width, height },  // drawing units of a rectangular gauge (see dial.startPanel); round gauges
//                                // leave it out and use dial units (middle = 0, 0; rim = 100). May also be a
//                                // function (options) => { width, height } when the size depends on options.
//     controls: [ ... ] or (options) => [ ... ]    // knobs, buttons and switches you can click (below)
//   }
//
// A control:
//   { id: 'baro', label: 'Pressure setting', kind: 'knob' | 'button' | 'switch',
//     x, y,                      // middle of its hit area, in the gauge's units (dial units or frame units)
//     r,                         // radius of a round hit area ... or
//     w, h,                      // ... width and height of a rectangular one
//     // what it changes, either declared:
//     field: 'baro', step: 0.01, bigStep: 0.1, min: 28.1, max: 31, wrap: 360, toggle: true, values: [0, 1, 2],
//     // or computed (wins when given): returns the state fields to change
//     action(state, input, options) { return { baro: ... }; },
//     lit(state) -> boolean      // optional: a button's light / a switch's position, for drawing
//   }
// input = { delta: -1 | +1 (knob turned left/right, or a button press = +1), big: true for the coarse step }.

import { RIM, setUnitPx } from '../draw/dial.js';

export const GAUGES = {};

export function registerGauge(gauge) {
  if (!gauge || typeof gauge.type !== 'string' || typeof gauge.draw !== 'function') {
    throw new TypeError('a gauge needs a string `type` and a `draw(ctx, w, h, state, options)` function');
  }
  GAUGES[gauge.type] = gauge;
  return gauge;
}

const isPlainObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);

// Config options over gauge defaults. Nested objects merge key by key; arrays (like `arcs`) are replaced
// whole, so a config's arcs list is exactly the arcs you get.
export function mergeOptions(defaults = {}, overrides = {}) {
  const out = { ...defaults };
  for (const [k, v] of Object.entries(overrides || {})) {
    out[k] = isPlainObject(v) && isPlainObject(defaults[k]) ? mergeOptions(defaults[k], v) : v;
  }
  return out;
}

// Draw one gauge into the box (0, 0, w, h) of a 2D context. An unknown type draws a labeled empty box
// instead of throwing, so one typo in a config doesn't blank the whole dashboard.
export function drawGauge(ctx, w, h, type, state = {}, options = {}) {
  const gauge = typeof type === 'object' && type ? type : GAUGES[type];
  ctx.save();
  try {
    if (!gauge) {
      ctx.strokeStyle = '#e03030'; ctx.lineWidth = 2;
      ctx.strokeRect(1, 1, w - 2, h - 2);
      ctx.fillStyle = '#e03030';
      ctx.font = '600 13px system-ui, sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(`unknown gauge "${type}"`, w / 2, h / 2);
    } else {
      setUnitPx(1);
      gauge.draw(ctx, w, h, state || {}, mergeOptions(gauge.options, options));
    }
  } finally {
    ctx.restore();
  }
}

// ---- knobs, buttons and switches

const gaugeOf = (g) => (typeof g === 'string' ? GAUGES[g] : g);

// The controls of a gauge for some options (merged over its defaults), or [] when it has none.
export function controlsOf(type, options = {}) {
  const g = gaugeOf(type);
  if (!g || !g.controls) return [];
  const list = typeof g.controls === 'function' ? g.controls(mergeOptions(g.options, options)) : g.controls;
  return Array.isArray(list) ? list : [];
}

// The frame { width, height } of a rectangular gauge for some options, or null for a round (dial) gauge.
export function frameOf(type, options = {}) {
  const g = gaugeOf(type);
  const f = typeof g?.frame === 'function' ? g.frame(mergeOptions(g.options, options)) : g?.frame;
  return f && f.width > 0 && f.height > 0 ? f : null;
}

// Pixels inside a w x h gauge box -> the gauge's own units. Returns [x, y, pixelsPerUnit].
export function toGaugeUnits(type, w, h, px, py, options = {}) {
  const f = frameOf(type, options);
  if (f) {
    const s = Math.min(w / f.width, h / f.height);
    return [(px - w / 2) / s + f.width / 2, (py - h / 2) / s + f.height / 2, s];
  }
  const s = Math.min(w, h) / 2 / (RIM + 8);
  return [(px - w / 2) / s, (py - h / 2) / s, s];
}

// Which control is under the pixel (px, py) of a w x h gauge box, or null.
// Returns { control, x, y, delta }: delta = -1 on the left half of a knob, +1 on its right half (a click on
// the left of a real knob's face turns it left), +1 for buttons and switches.
export function controlAt(type, w, h, px, py, options = {}) {
  const [x, y] = toGaugeUnits(type, w, h, px, py, options);
  for (const c of controlsOf(type, options)) {
    const inside = c.w !== undefined
      ? Math.abs(x - c.x) <= c.w / 2 && Math.abs(y - c.y) <= (c.h ?? c.w) / 2
      : Math.hypot(x - c.x, y - c.y) <= (c.r ?? 10);
    if (inside) return { control: c, x, y, delta: c.kind === 'knob' ? (x < c.x ? -1 : 1) : 1 };
  }
  return null;
}

const wrapTo = (v, m) => ((v % m) + m) % m;
const round6 = (v) => Math.round(v * 1e6) / 1e6;

// What pressing/turning a control does: returns the state fields to change (an object; {} for nothing).
// `control` is a control object or its id.
export function applyControl(type, control, state = {}, input = {}, options = {}) {
  const g = gaugeOf(type);
  const c = typeof control === 'string' ? controlsOf(g, options).find((k) => k.id === control) : control;
  if (!c) return {};
  const delta = Math.sign(input.delta ?? 1) || 1;
  if (typeof c.action === 'function') return c.action(state || {}, { ...input, delta }, mergeOptions(g?.options, options)) || {};
  if (!c.field) return {};
  const cur = Number.isFinite(state?.[c.field]) ? state[c.field] : (c.min ?? 0);
  if (c.toggle) return { [c.field]: cur ? 0 : 1 };
  if (Array.isArray(c.values)) {
    const i = c.values.indexOf(cur);
    const next = Math.min(c.values.length - 1, Math.max(0, (i < 0 ? 0 : i) + delta));
    return { [c.field]: c.values[next] };
  }
  let v = cur + delta * (input.big && c.bigStep ? c.bigStep : (c.step ?? 1));
  if (c.wrap) v = wrapTo(v, c.wrap);
  if (c.min !== undefined) v = Math.max(c.min, v);
  if (c.max !== undefined) v = Math.min(c.max, v);
  return { [c.field]: round6(v) };
}
