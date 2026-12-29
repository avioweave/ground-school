// The math behind the on-screen electronic flight computer (generic): each
// function takes named inputs and returns named outputs. Pure, unit tested.
// Facts: FAA-H-8083-25C chapter 16 (time, distance, ground speed, fuel, wind
// triangle, 1 knot = 1.15 mph), chapter 10 (gasoline 6 lb/US gal) and
// chapter 11 (pressure altitude; standard 15 °C = 59 °F).

import { windTriangle, wrap360 } from '../flight-computer/math.js';

export const NM_TO_SM = 6076.1 / 5280; // 1.1508
export const AVGAS_LB_PER_GAL = 6;

/** Pressure altitude from field elevation and altimeter setting (standard atmosphere). */
export function pressureAltitude(elev, setting) {
  return elev + 145442.16 * (1 - (setting / 29.92) ** 0.190263);
}
export const cToF = (c) => (c * 9) / 5 + 32;
export const fToC = (f) => ((f - 32) * 5) / 9;

const fmtClock = (min) => { const m = Math.round(min); return `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`; };

/**
 * The functions. inputs: [{ id, label, unit }]; outputs(values) -> [{ id, label, value, text }] or null
 * while an input is missing. Two-way conversions list both sides as inputs and fill the empty one.
 */
export const FUNCTIONS = {
  time: { key: 'TIME', title: 'Time en route', inputs: [{ id: 'dist', label: 'Distance', unit: 'NM' }, { id: 'gs', label: 'Ground speed', unit: 'kt' }],
    outputs: (v) => { const t = (60 * v.dist) / v.gs; return [{ id: 'time', label: 'Time', value: t, text: `${fmtClock(t)} (${Math.round(t)} min)` }]; } },
  dist: { key: 'DIST', title: 'Distance', inputs: [{ id: 'gs', label: 'Ground speed', unit: 'kt' }, { id: 'time', label: 'Time', unit: 'min' }],
    outputs: (v) => { const d = (v.gs * v.time) / 60; return [{ id: 'dist', label: 'Distance', value: d, text: `${d.toFixed(1)} NM` }]; } },
  speed: { key: 'SPD', title: 'Ground speed', inputs: [{ id: 'dist', label: 'Distance', unit: 'NM' }, { id: 'time', label: 'Time', unit: 'min' }],
    outputs: (v) => { const s = (60 * v.dist) / v.time; return [{ id: 'gs', label: 'Ground speed', value: s, text: `${Math.round(s)} kt` }]; } },
  fuel: { key: 'FUEL', title: 'Fuel used', inputs: [{ id: 'burn', label: 'Fuel burn', unit: 'gal/h' }, { id: 'time', label: 'Time', unit: 'min' }],
    outputs: (v) => { const g = (v.burn * v.time) / 60; return [{ id: 'fuel', label: 'Fuel', value: g, text: `${g.toFixed(1)} gal` }]; } },
  endur: { key: 'ENDR', title: 'Endurance', inputs: [{ id: 'fuel', label: 'Fuel', unit: 'gal' }, { id: 'burn', label: 'Fuel burn', unit: 'gal/h' }],
    outputs: (v) => { const t = (60 * v.fuel) / v.burn; return [{ id: 'time', label: 'Endurance', value: t, text: `${fmtClock(t)} (${Math.round(t)} min)` }]; } },
  wind: { key: 'WIND', title: 'Heading and ground speed', inputs: [{ id: 'tc', label: 'True course', unit: '°' }, { id: 'tas', label: 'True airspeed', unit: 'kt' }, { id: 'wd', label: 'Wind from (true)', unit: '°' }, { id: 'ws', label: 'Wind speed', unit: 'kt' }],
    outputs: (v) => {
      const t = windTriangle({ tc: v.tc, tas: v.tas, wd: v.wd, ws: v.ws });
      if (!t) return [{ id: 'err', label: 'Error', value: NaN, text: 'wind too strong' }];
      const th = Math.round(wrap360(t.th)) || 360;
      return [{ id: 'th', label: 'True heading', value: t.th, text: `${String(th).padStart(3, '0')}°` },
        { id: 'wca', label: 'Correction', value: t.wca, text: `${Math.round(t.wca) >= 0 ? 'R' : 'L'}${Math.abs(Math.round(t.wca))}°` },
        { id: 'gs', label: 'Ground speed', value: t.gs, text: `${Math.round(t.gs)} kt` }];
    } },
  nmsm: { key: 'NM↔SM', title: 'Nautical and statute miles', two: true, inputs: [{ id: 'nm', label: 'Nautical', unit: 'NM' }, { id: 'sm', label: 'Statute', unit: 'SM' }],
    convert: { nm: (x) => ({ sm: x * NM_TO_SM }), sm: (x) => ({ nm: x / NM_TO_SM }) } },
  temp: { key: '°C↔°F', title: 'Celsius and Fahrenheit', two: true, inputs: [{ id: 'c', label: 'Celsius', unit: '°C' }, { id: 'f', label: 'Fahrenheit', unit: '°F' }],
    convert: { c: (x) => ({ f: cToF(x) }), f: (x) => ({ c: fToC(x) }) } },
  weight: { key: 'GAL↔LB', title: 'Fuel gallons and pounds (gasoline)', two: true, inputs: [{ id: 'gal', label: 'Gallons', unit: 'gal' }, { id: 'lb', label: 'Pounds', unit: 'lb' }],
    convert: { gal: (x) => ({ lb: x * AVGAS_LB_PER_GAL }), lb: (x) => ({ gal: x / AVGAS_LB_PER_GAL }) } },
  palt: { key: 'P ALT', title: 'Pressure altitude', inputs: [{ id: 'elev', label: 'Field elevation', unit: 'ft' }, { id: 'set', label: 'Altimeter', unit: 'inHg' }],
    outputs: (v) => { const p = pressureAltitude(v.elev, v.set); return [{ id: 'palt', label: 'Pressure altitude', value: p, text: `${Math.round(p).toLocaleString('en-US')} ft` }]; } }
};
export const FUNCTION_ORDER = ['time', 'dist', 'speed', 'fuel', 'endur', 'wind', 'nmsm', 'temp', 'weight', 'palt'];

/**
 * What the display shows for a function and its typed entries ({ id: string }).
 * For two-way conversions, `last` is the field typed last; the other one is computed.
 */
export function compute(fnId, entries, last = null) {
  const fn = FUNCTIONS[fnId];
  const num = (s) => (s === undefined || s === null || String(s).trim() === '' || String(s) === '-' ? NaN : Number(s));
  if (fn.two) {
    const src = last && Number.isFinite(num(entries[last])) ? last : fn.inputs.map((i) => i.id).find((id) => Number.isFinite(num(entries[id])));
    if (!src) return { values: {}, outputs: [] };
    const out = fn.convert[src](num(entries[src]));
    const [id, value] = Object.entries(out)[0];
    const inp = fn.inputs.find((i) => i.id === id);
    return { values: { [src]: num(entries[src]), [id]: value }, outputs: [{ id, label: inp.label, value, text: `${(Math.round(value * 10) / 10).toLocaleString('en-US')} ${inp.unit}` }], computed: id };
  }
  const values = Object.fromEntries(fn.inputs.map((i) => [i.id, num(entries[i.id])]));
  if (Object.values(values).some((x) => !Number.isFinite(x)) || fn.inputs.some((i) => i.unit !== '°' && values[i.id] === 0 && ['gs', 'time', 'burn', 'tas'].includes(i.id))) return { values, outputs: [] };
  return { values, outputs: fn.outputs(values) };
}
