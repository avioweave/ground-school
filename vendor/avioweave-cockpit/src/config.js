// config.js - checks a dashboard config and fills in the defaults.
//
// A config is plain JSON (see README, "Dashboard config"):
//   {
//     "size":    { "width": 900, "height": 600 }   or { "aspect": "3:2" } (fill the page width)
//     "columns": 3,                                  how many gauges side by side
//     "rows":    2,                                  optional; grows to fit when left out
//     "gap": 12, "padding": 12, "background": "#16191d",
//     "gauges":  [ "airspeed", { "type": "attitude", "span": [2, 2], "cell": [2, 1], "options": { ... } } ]
//   }
// normalizeConfig() returns a NEW object in one fixed shape, or throws a ConfigError whose message says
// exactly what is wrong (the demo shows that message under the JSON editor).

import { GAUGES } from './gauges/registry.js';

export class ConfigError extends Error {
  constructor(message) { super(message); this.name = 'ConfigError'; }
}

const fail = (msg) => { throw new ConfigError(msg); };
const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const isCount = (v) => Number.isInteger(v) && v >= 1;

// "16:9", "16/9", "1.5" or 1.5 -> 1.777..., 1.5. Width divided by height.
export function parseAspect(aspect) {
  if (typeof aspect === 'number') return aspect > 0 ? aspect : fail('size.aspect must be more than 0');
  if (typeof aspect === 'string') {
    const m = aspect.trim().match(/^(\d+(?:\.\d+)?)\s*(?:[:/x]\s*(\d+(?:\.\d+)?))?$/);
    if (m) {
      const value = m[2] === undefined ? Number(m[1]) : Number(m[1]) / Number(m[2]);
      if (value > 0 && Number.isFinite(value)) return value;
    }
  }
  return fail(`size.aspect "${aspect}" is not a ratio like "16:9", "4/3" or 1.5`);
}

function normalizeSize(size = {}) {
  if (!isObject(size)) fail('size must be an object like { "width": 900, "height": 600 } or { "aspect": "3:2" }');
  const out = {};
  for (const key of ['width', 'height', 'maxWidth', 'maxHeight']) {
    if (size[key] === undefined) continue;
    if (typeof size[key] !== 'number' || !(size[key] > 0)) fail(`size.${key} must be a number of pixels above 0`);
    out[key] = size[key];
  }
  if (size.aspect !== undefined) out.aspect = parseAspect(size.aspect);
  if (out.width && out.height && out.aspect) fail('size: give width and height, or an aspect, not all three');
  return out;
}

function pair(value, what, i) {
  if (!Array.isArray(value) || value.length !== 2 || !value.every(isCount)) {
    fail(`gauges[${i}].${what} must be two whole numbers from 1 up, like [2, 1] (columns, rows)`);
  }
  return [value[0], value[1]];
}

function normalizeGauge(g, i) {
  if (typeof g === 'string') g = { type: g };       // "airspeed" is short for { "type": "airspeed" }
  if (!isObject(g)) fail(`gauges[${i}] must be a gauge name or an object with a "type"`);
  if (typeof g.type !== 'string' || !GAUGES[g.type]) {
    const known = Object.keys(GAUGES);
    fail(`gauges[${i}]: unknown gauge type "${g.type}". ` + (known.length
      ? `Known types: ${known.join(', ')}`
      : 'No gauges are registered yet: import the gauges you use and registerGauge() them (or import gauges/all.js)'));
  }
  if (g.options !== undefined && !isObject(g.options)) fail(`gauges[${i}].options must be an object`);
  const out = { type: g.type, span: g.span === undefined ? [1, 1] : pair(g.span, 'span', i), options: { ...(g.options || {}) } };
  if (g.cell !== undefined) out.cell = pair(g.cell, 'cell', i);
  return out;
}

export function normalizeConfig(input) {
  let config = input;
  if (typeof input === 'string') {
    try { config = JSON.parse(input); } catch (e) { fail(`not valid JSON: ${e.message}`); }
  }
  if (!isObject(config)) fail('a config must be an object with a "gauges" list');
  if (!Array.isArray(config.gauges)) fail('"gauges" must be a list, like ["airspeed", "attitude"]');
  const columns = config.columns ?? Math.min(3, Math.max(1, config.gauges.length));
  if (!isCount(columns)) fail('"columns" must be a whole number from 1 up');
  if (config.rows !== undefined && !isCount(config.rows)) fail('"rows" must be a whole number from 1 up');
  for (const key of ['gap', 'padding']) {
    if (config[key] !== undefined && !(typeof config[key] === 'number' && config[key] >= 0)) fail(`"${key}" must be a number of pixels, 0 or more`);
  }
  return {
    name: typeof config.name === 'string' ? config.name : '',
    size: normalizeSize(config.size),
    columns,
    rows: config.rows,
    gap: config.gap ?? 12,
    padding: config.padding ?? 12,
    background: typeof config.background === 'string' ? config.background : '#16191d',
    gauges: config.gauges.map(normalizeGauge),
  };
}

// A copy of the config with gauges i and j trading places. Each keeps the place (cell and span) it moves
// into, so the layout stays the same and only what is drawn where changes. Used by drag-to-swap in the demo.
export function swapGauges(config, i, j) {
  const gauges = config.gauges.map((g) => ({ ...g }));
  if (!gauges[i] || !gauges[j] || i === j) return { ...config, gauges };
  const a = gauges[i], b = gauges[j];
  gauges[i] = { ...b, span: a.span, ...(a.cell ? { cell: a.cell } : {}) };
  gauges[j] = { ...a, span: b.span, ...(b.cell ? { cell: b.cell } : {}) };
  if (!a.cell) delete gauges[i].cell;
  if (!b.cell) delete gauges[j].cell;
  return { ...config, gauges };
}
