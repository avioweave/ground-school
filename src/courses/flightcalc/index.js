// Electronic flight computer (generic): how to work the flight-planning
// arithmetic on a pocket electronic flight computer, on an on-screen one
// (src/tools/flight-calculator). Pick the function, enter what you know in
// the right units, read the answer, and know which numbers go in (ground
// speed, not airspeed, for time and fuel; true directions for the wind).
// Facts: FAA-H-8083-25C chapters 10, 11, 13 and 16. No maker's device.

import * as M from '../../tools/flight-calculator/math.js';
import { windTriangle, wrap360, angleError, parseNumber, pctError } from '../../tools/flight-computer/math.js';
import { workedLevel } from '../../lib/worked.js';
import { tripFuelProblem } from './worked.js';

const pick = (rng, list) => list[Math.floor(rng() * list.length)];
const between = (rng, lo, hi, step = 1) => lo + step * Math.floor(rng() * (Math.floor((hi - lo) / step) + 1));
const shuffle = (rng, list) => { const a = list.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const d3 = (n) => String(Math.round(wrap360(n)) || 360).padStart(3, '0');
const clock = (min) => `${Math.floor(Math.round(min) / 60)}:${String(Math.round(min) % 60).padStart(2, '0')}`;
const r1 = (n) => Math.round(n * 10) / 10;
const near = (got, want, pct, abs) => Number.isFinite(got) && (Math.abs(got - want) <= abs || pctError(got, want) <= pct);

const I = (id, group, short, label, title, text, answer) => ({ id, group, short, label, title, text, answer });
export const ITEMS = [
  I('f-pick', 'basics', 'FN', 'Pick the function', 'One function key per question',
    'An electronic flight computer has a key for each job: time en route, distance, ground speed, fuel, the wind, unit conversions and pressure altitude. Press the key for what you want to find; the display then asks for each input in turn.', 'The key for what you want to find'),
  I('f-gs', 'basics', 'GS!', 'Ground speed, not airspeed', 'Time and fuel use ground speed',
    'How long a leg takes depends on your speed over the ground, so time en route and fuel use the ground speed (true airspeed corrected for wind), not the airspeed.', 'Ground speed'),
  I('f-true', 'basics', 'TRUE', 'True directions for the wind', 'Forecast winds are true: use the true course',
    'Winds aloft forecasts give the direction the wind blows from in degrees TRUE. Enter them with your TRUE course; the computer gives a true heading. Convert to magnetic afterwards.', 'True course with true wind'),
  I('f-time', 'tsd', 'TIME', 'Time en route', 'TIME: distance and ground speed in, time out',
    'Press TIME, enter the distance in nautical miles and the ground speed in knots. The display shows hours:minutes and minutes. Type either one; within 1 minute counts.', 'Hours:minutes'),
  I('f-dist', 'tsd', 'DIST', 'Distance flown', 'DIST: ground speed and time in, distance out',
    'Press DIST, enter the ground speed and the time in minutes; read the nautical miles. Within 1 NM counts.', 'Nautical miles'),
  I('f-speed', 'tsd', 'SPD', 'Ground speed', 'SPD: distance and time in, ground speed out',
    'Press SPD, enter the distance flown and the minutes it took; read the ground speed. Within 1 knot counts.', 'Knots'),
  I('f-fuel', 'tsd', 'FUEL', 'Fuel used', 'FUEL: burn and time in, gallons out',
    'Press FUEL, enter the fuel burn in gallons per hour and the time in minutes; read the gallons. Within 0.2 gallon counts.', 'Gallons'),
  I('f-endur', 'tsd', 'ENDR', 'Endurance', 'ENDR: fuel and burn in, time out',
    'Press ENDR, enter the usable fuel and the burn; read how long it lasts (no reserve). Within 1 minute counts.', 'Hours:minutes'),
  I('f-wind', 'wind', 'WIND', 'Heading and ground speed', 'WIND: course, airspeed and wind in; heading and ground speed out',
    'Press WIND and enter the true course, the true airspeed, the direction the wind blows from (true) and its speed. Read the true heading, the correction (R or L) and the ground speed. Within 1 degree and 1 knot counts.', 'True heading and ground speed'),
  I('f-nmsm', 'conv', 'NM', 'Nautical and statute miles', 'NM↔SM: 1 nautical mile = 1.15 statute miles',
    'A nautical mile is 6,076.1 feet and a statute mile 5,280 feet, so multiply nautical miles (or knots) by 1.15 for statute miles (or miles per hour). Type into either line; the computer fills the other. Within 1 percent counts.', '× 1.15'),
  I('f-temp', 'conv', '°F', 'Celsius and Fahrenheit', '°C↔°F: the standard sea-level 15 °C is 59 °F',
    'Weather reports give temperatures in Celsius; some manuals use Fahrenheit. °F = °C × 9/5 + 32. Type into either line. Within 1 degree counts.', '°F = °C × 9/5 + 32'),
  I('f-weight', 'conv', 'LB', 'Fuel weight', 'GAL↔LB: gasoline weighs 6 pounds per gallon',
    'For weight and balance, fuel is counted in pounds: aviation gasoline weighs 6 pounds per US gallon. Type gallons or pounds. Within 1 percent counts.', '6 lb per gallon'),
  I('f-palt', 'conv', 'PA', 'Finding pressure altitude', 'P ALT: field elevation and altimeter setting in',
    'Pressure altitude is what the altimeter reads with 29.92 set. Press P ALT and enter the field elevation and the altimeter setting: a setting below 29.92 makes the pressure altitude higher than the field, about 1,000 feet per inch. Within 25 feet counts.', 'Feet')
];
const BY_ID = new Map(ITEMS.map((i) => [i.id, i]));

const tool = (fields) => ({ type: 'interactive', tool: 'flight-calculator', start: null, options: { fields } });
function typedPrompt(item, { q, fields, want, show, text, check, hint }) {
  const solution = { fn: show.fn, entries: show.entries, ...want };
  return { label: item.label, items: [item.id], question: q, hint: hint || 'Pick the function, type the inputs on the computer, then type the answer and press Enter.',
    scene: null, answer: tool(fields), text, show, solution, check };
}

function choose(item, { q, right, wrong, detail }, rng) {
  const opts = shuffle(rng, [right, ...wrong]).slice(0, 4);
  const ans = opts.indexOf(right);
  return { label: item.label, items: [item.id], question: q, hint: `Press 1-${opts.length}.`, scene: { device: true }, answer: { type: 'choose', options: opts.map((o) => ({ label: o })) },
    text: right, solution: ans, check: (i) => ({ correct: Number(i) === ans, expected: right, detail: detail || item.text }) };
}

export const MAKERS = {
  'f-pick': (item, rng) => {
    const c = pick(rng, [
      { q: 'You know the distance and your ground speed. Which key finds how long the leg takes?', right: 'TIME' },
      { q: 'You flew a known distance in a known number of minutes. Which key finds your ground speed?', right: 'SPD' },
      { q: 'You know your true course, true airspeed and the forecast wind. Which key finds your heading?', right: 'WIND' },
      { q: 'You know your usable fuel and your fuel burn. Which key finds how long you can fly?', right: 'ENDR' },
      { q: 'You know the field elevation and the altimeter setting. Which key finds the pressure altitude?', right: 'P ALT' }
    ]);
    return choose(item, { q: c.q, right: c.right, wrong: ['TIME', 'SPD', 'WIND', 'ENDR', 'P ALT', 'DIST'].filter((k) => k !== c.right).slice(0, 3), detail: `Use ${c.right}.` }, rng);
  },
  'f-gs': (item, rng) => choose(item, { q: 'True airspeed 120 knots, a headwind makes your ground speed 104 knots. Which speed do you enter to find the time en route?', right: 'The ground speed, 104 knots',
    wrong: ['The true airspeed, 120 knots', 'The average of the two, 112 knots', 'The indicated airspeed'] }, rng),
  'f-true': (item, rng) => choose(item, { q: 'The winds aloft forecast says the wind is from 250 at 20 knots. Which course do you enter with it on the WIND function?', right: 'The true course',
    wrong: ['The magnetic course', 'The compass heading', 'The runway heading'] }, rng),
  'f-time': (item, rng) => {
    const gs = between(rng, 80, 170, 1), d = between(rng, 15, 260, 1); const t = (60 * d) / gs;
    return typedPrompt(item, { q: `How long to fly ${d} NM at a ground speed of ${gs} knots?`, fields: [{ id: 'time', label: 'Time', unit: '', placeholder: 'h:mm' }],
      want: { time: clock(t) }, show: { fn: 'time', entries: { dist: String(d), gs: String(gs) } }, text: `${clock(t)} (${Math.round(t)} min)`,
      check: (v) => { const got = parseNumber(v.time, { clock: true }); const ok = near(got, t, 0, 1); return { correct: ok, expected: `${clock(t)}`, detail: `TIME: ${d} NM at ${gs} kt = ${clock(t)}. A bare number counts as minutes.` }; } });
  },
  'f-dist': (item, rng) => {
    const gs = between(rng, 80, 170, 1), m = between(rng, 6, 150, 1); const d = (gs * m) / 60;
    return typedPrompt(item, { q: `Ground speed ${gs} knots for ${m} minutes. How far?`, fields: [{ id: 'dist', label: 'Distance', unit: 'NM' }],
      want: { dist: String(r1(d)) }, show: { fn: 'dist', entries: { gs: String(gs), time: String(m) } }, text: `${r1(d)} NM`,
      check: (v) => ({ correct: near(parseNumber(v.dist), d, 0, 1), expected: `${r1(d)} NM`, detail: `DIST: ${gs} kt for ${m} min = ${r1(d)} NM.` }) });
  },
  'f-speed': (item, rng) => {
    const m = between(rng, 8, 60, 1), d = between(rng, 10, 140, 1); const s = (60 * d) / m;
    if (s < 50 || s > 220) return MAKERS['f-speed'](item, rng);
    return typedPrompt(item, { q: `You flew ${d} NM in ${m} minutes. What is your ground speed?`, fields: [{ id: 'gs', label: 'GS', unit: 'kt' }],
      want: { gs: String(Math.round(s)) }, show: { fn: 'speed', entries: { dist: String(d), time: String(m) } }, text: `${Math.round(s)} kt`,
      check: (v) => ({ correct: near(parseNumber(v.gs), s, 0, 1), expected: `${Math.round(s)} kt`, detail: `SPD: ${d} NM in ${m} min = ${Math.round(s)} kt.` }) });
  },
  'f-fuel': (item, rng) => {
    const b = between(rng, 55, 160, 1) / 10, m = between(rng, 20, 240, 1); const g = (b * m) / 60;
    return typedPrompt(item, { q: `Fuel burn ${b} gallons per hour for ${m} minutes. How much fuel?`, fields: [{ id: 'fuel', label: 'Fuel', unit: 'gal' }],
      want: { fuel: String(r1(g)) }, show: { fn: 'fuel', entries: { burn: String(b), time: String(m) } }, text: `${r1(g)} gal`,
      check: (v) => ({ correct: near(parseNumber(v.fuel), g, 0, 0.2), expected: `${r1(g)} gal`, detail: `FUEL: ${b} gal/h for ${m} min = ${r1(g)} gal.` }) });
  },
  'f-endur': (item, rng) => {
    const b = between(rng, 55, 160, 1) / 10, f = between(rng, 12, 60, 1); const t = (60 * f) / b;
    return typedPrompt(item, { q: `${f} gallons usable at ${b} gallons per hour. How long until the tanks are dry (no reserve)?`, fields: [{ id: 'time', label: 'Time', unit: '', placeholder: 'h:mm' }],
      want: { time: clock(t) }, show: { fn: 'endur', entries: { fuel: String(f), burn: String(b) } }, text: `${clock(t)} (${Math.round(t)} min)`,
      check: (v) => ({ correct: near(parseNumber(v.time, { clock: true }), t, 0, 1), expected: clock(t), detail: `ENDR: ${f} gal at ${b} gal/h = ${clock(t)}.` }) });
  },
  'f-wind': (item, rng) => {
    let p;
    do {
      const tc = between(rng, 5, 360, 1), tas = between(rng, 85, 170, 1), ws = between(rng, 6, 40, 1), wd = between(rng, 10, 360, 10);
      p = { tc, tas, wd, ws, ...windTriangle({ tc, tas, wd, ws }) };
    } while (Math.abs(p.wca) < 2);
    const txt = `TH ${d3(p.th)}, GS ${Math.round(p.gs)} kt`;
    return typedPrompt(item, { q: `True course ${d3(p.tc)}, true airspeed ${p.tas} knots, forecast wind from ${d3(p.wd)} true at ${p.ws} knots. True heading and ground speed?`,
      fields: [{ id: 'th', label: 'TH', unit: '°' }, { id: 'gs', label: 'GS', unit: 'kt' }], want: { th: d3(p.th), gs: String(Math.round(p.gs)) },
      show: { fn: 'wind', entries: { tc: String(p.tc), tas: String(p.tas), wd: String(p.wd), ws: String(p.ws) } }, text: txt,
      check: (v) => { const th = parseNumber(v.th), gs = parseNumber(v.gs); const ok = Number.isFinite(th) && angleError(th, p.th) <= 1 && near(gs, p.gs, 0, 1);
        return { correct: ok, expected: txt, detail: `WIND: correction ${Math.round(p.wca) >= 0 ? 'R' : 'L'}${Math.abs(Math.round(p.wca))}°, ${txt}.` }; } });
  },
  'f-nmsm': (item, rng) => {
    const toSm = rng() < 0.6; const x = between(rng, 12, 240, 1); const y = toSm ? x * M.NM_TO_SM : x / M.NM_TO_SM;
    const [from, to] = toSm ? ['NM', 'SM'] : ['SM', 'NM'];
    const q = toSm ? (rng() < 0.5 ? `A wind of ${x} knots is how many miles per hour (statute)?` : `${x} nautical miles is how many statute miles?`) : `${x} statute miles is how many nautical miles?`;
    return typedPrompt(item, { q, fields: [{ id: 'v', label: to === 'SM' ? 'SM or mph' : 'NM', unit: '' }], want: { v: String(r1(y)) },
      show: { fn: 'nmsm', entries: { [from.toLowerCase()]: String(x) }, last: from.toLowerCase() }, text: `${r1(y)} ${to}`,
      check: (v) => ({ correct: near(parseNumber(v.v), y, 1, 0.5), expected: `${r1(y)} ${to}`, detail: `${toSm ? 'Multiply' : 'Divide'} by 1.15: ${x} ${from} = ${r1(y)} ${to}.` }) });
  },
  'f-temp': (item, rng) => {
    const toF = rng() < 0.6; const x = toF ? between(rng, -20, 40, 1) : between(rng, -4, 104, 1); const y = toF ? M.cToF(x) : M.fToC(x);
    return typedPrompt(item, { q: toF ? `The report says ${x} °C. What is that in °F?` : `The manual says ${x} °F. What is that in °C?`, fields: [{ id: 'v', label: toF ? '°F' : '°C', unit: '' }],
      want: { v: String(Math.round(y)) }, show: { fn: 'temp', entries: { [toF ? 'c' : 'f']: String(x) }, last: toF ? 'c' : 'f' }, text: `${Math.round(y)} ${toF ? '°F' : '°C'}`,
      check: (v) => ({ correct: near(parseNumber(v.v), y, 0, 1), expected: `${Math.round(y)} ${toF ? '°F' : '°C'}`, detail: `°F = °C × 9/5 + 32: ${x} ${toF ? '°C' : '°F'} = ${Math.round(y)} ${toF ? '°F' : '°C'}.` }) });
  },
  'f-weight': (item, rng) => {
    const toLb = rng() < 0.6; const x = toLb ? between(rng, 8, 60, 1) : between(rng, 48, 360, 6); const y = toLb ? x * 6 : x / 6;
    return typedPrompt(item, { q: toLb ? `${x} gallons of aviation gasoline weigh how many pounds?` : `${x} pounds of aviation gasoline is how many gallons?`, fields: [{ id: 'v', label: toLb ? 'lb' : 'gal', unit: '' }],
      want: { v: String(r1(y)) }, show: { fn: 'weight', entries: { [toLb ? 'gal' : 'lb']: String(x) }, last: toLb ? 'gal' : 'lb' }, text: `${r1(y)} ${toLb ? 'lb' : 'gal'}`,
      check: (v) => ({ correct: near(parseNumber(v.v), y, 1, 0.2), expected: `${r1(y)} ${toLb ? 'lb' : 'gal'}`, detail: `Gasoline weighs 6 lb per gallon: ${x} ${toLb ? 'gal' : 'lb'} = ${r1(y)} ${toLb ? 'lb' : 'gal'}.` }) });
  },
  'f-palt': (item, rng) => {
    const elev = between(rng, 0, 6000, 10), set = between(rng, 2950, 3050, 1) / 100; const pa = M.pressureAltitude(elev, set);
    return typedPrompt(item, { q: `Field elevation ${elev.toLocaleString('en-US')} ft, altimeter ${set.toFixed(2)}. What is the pressure altitude?`, fields: [{ id: 'v', label: 'PA', unit: 'ft' }],
      want: { v: String(Math.round(pa)) }, show: { fn: 'palt', entries: { elev: String(elev), set: set.toFixed(2) } }, text: `${Math.round(pa).toLocaleString('en-US')} ft`,
      check: (v) => ({ correct: near(parseNumber(v.v), pa, 0, 25), expected: `${Math.round(pa).toLocaleString('en-US')} ft`, detail: `P ALT: setting ${set < 29.92 ? 'below' : 'above'} 29.92, so the pressure altitude is ${set < 29.92 ? 'above' : 'below'} the field: ${Math.round(pa).toLocaleString('en-US')} ft.` }) });
  }
};

export const makePrompt = (id, rng) => MAKERS[id](BY_ID.get(id), rng);

// A drawing of the computer for intro cards (the same layout as the tool, not interactive).
export function deviceSvg(size, fnId = null, entries = {}, last = null) {
  const keys = M.FUNCTION_ORDER.map((id) => M.FUNCTIONS[id].key);
  let s = `<rect x="2" y="2" width="236" height="296" rx="16" fill="#1e2329" stroke="#3a434d" stroke-width="2"/>`;
  keys.forEach((k, i) => { const x = 10 + (i % 5) * 44.5, y = 10 + Math.floor(i / 5) * 24; s += `<rect x="${x}" y="${y}" width="41" height="20" rx="4" fill="${M.FUNCTION_ORDER[i] === fnId ? '#3b6a96' : '#24425f'}" stroke="${M.FUNCTION_ORDER[i] === fnId ? '#ffb000' : '#4a5561'}"/><text x="${x + 20.5}" y="${y + 14}" font-size="8.5" font-weight="700" text-anchor="middle" fill="#e6edf3">${k.replace('&', '&amp;').replace('<', '&lt;')}</text>`; });
  s += `<rect x="10" y="60" width="220" height="100" rx="6" fill="#c9d6b3"/>`;
  let lines = ['ELECTRONIC FLIGHT COMPUTER', 'Pick a function key.'];
  if (fnId) {
    const f = M.FUNCTIONS[fnId]; const r = M.compute(fnId, entries, last);
    lines = [`${f.key} ${f.title}`.slice(0, 34), ...f.inputs.map((i) => `${i.label}: ${r.computed === i.id ? '= ' + r.outputs[0].text : (entries[i.id] ?? '___') + ' ' + i.unit}`), ...(f.two ? [] : r.outputs.map((o) => `${o.label} = ${o.text}`))];
  }
  lines.slice(0, 7).forEach((l, i) => { s += `<text x="16" y="${76 + i * 12.5}" font-size="9.5" font-family="ui-monospace,Menlo,Consolas,monospace" font-weight="${i === 0 ? 700 : 400}" fill="#14200d">${l.replace('&', '&amp;').replace('<', '&lt;')}</text>`; });
  ['7', '8', '9', '▲', 'CLR', '4', '5', '6', '▼', '⌫', '1', '2', '3', '−', '.', '0'].forEach((k, i) => {
    const x = 10 + (i % 5) * 44.5, y = 170 + Math.floor(i / 5) * 30, w = k === '0' ? 219 : 41;
    s += `<rect x="${x}" y="${y}" width="${w}" height="25" rx="4" fill="#2d353e" stroke="#4a5561"/><text x="${x + w / 2}" y="${y + 17}" font-size="11" font-weight="700" text-anchor="middle" fill="#e6edf3">${k}</text>`;
  });
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 300" width="${Math.round(size * 0.8)}" height="${size}" role="img" aria-label="Electronic flight computer${fnId ? ', ' + M.FUNCTIONS[fnId].title : ''}" font-family="Arial, Helvetica, sans-serif" style="display:block">${s}</svg>`;
}

const INTRO = {
  'f-pick': [null], 'f-gs': ['time', { dist: '52', gs: '104' }], 'f-true': ['wind', { tc: '090', tas: '120', wd: '045', ws: '40' }],
  'f-time': ['time', { dist: '210', gs: '140' }], 'f-dist': ['dist', { gs: '120', time: '105' }], 'f-speed': ['speed', { dist: '270', time: '180' }],
  'f-fuel': ['fuel', { burn: '8', time: '150' }], 'f-endur': ['endur', { fuel: '40', burn: '8' }], 'f-wind': ['wind', { tc: '090', tas: '120', wd: '045', ws: '40' }],
  'f-nmsm': ['nmsm', { nm: '20' }, 'nm'], 'f-temp': ['temp', { c: '15' }, 'c'], 'f-weight': ['weight', { gal: '30' }, 'gal'], 'f-palt': ['palt', { elev: '0', set: '29.70' }]
};

const POOLS = Object.fromEntries(['basics', 'tsd', 'wind', 'conv'].map((g) => [g, ITEMS.filter((i) => i.group === g).map((i) => i.id)]));

export const course = {
  id: 'flightcalc',
  kind: 'visual',
  title: 'Electronic flight computer',
  summary: 'A generic pocket electronic flight computer, on screen: time, distance, ground speed, fuel, endurance, heading and ground speed from the wind, unit conversions and pressure altitude, and which numbers to put in. Not any one maker\'s device.',
  items: ITEMS,
  pools: { ...POOLS, all: ITEMS.map((i) => i.id), worked: ['f-fuel'] },
  startSet: { basics: 2, tsd: 2, wind: 1, conv: 2 },
  levels: [
    { id: 'basics', title: 'What goes in', pool: 'basics', single: true, make: (ctx) => makePrompt(ctx.pick('basics').id, ctx.rng) },
    { id: 'tsd', title: 'Time, distance, speed, fuel', pool: 'tsd', single: true, make: (ctx) => makePrompt(ctx.pick('tsd').id, ctx.rng) },
    { id: 'wind', title: 'Heading and ground speed', pool: 'wind', single: true, make: (ctx) => makePrompt(ctx.pick('wind').id, ctx.rng) },
    { id: 'conv', title: 'Conversions and pressure altitude', pool: 'conv', single: true, make: (ctx) => makePrompt(ctx.pick('conv').id, ctx.rng) },
    workedLevel({ 'f-fuel': tripFuelProblem }, { title: 'Worked examples: trip fuel' })
  ],
  autoLevel(cards, rng) { return this.levels[Math.floor(rng() * this.levels.length)]; },
  itemById: (id) => BY_ID.get(id) || null,
  gridLabel: (item) => ({ big: item.short, small: item.label }),
  intro(itemId) {
    const it = BY_ID.get(itemId), [fn, entries, last] = INTRO[itemId];
    // Scene-setting picture slot (AI art, delivered later) only on the ground-speed idea card, never where the learner
    // reads the display or presses keys: the code-drawn computer stays the working tool.
    const figure = itemId === 'f-gs' ? { figure: 'flightcalc-planning' } : {};
    return { title: it.title, text: it.text, scene: { device: true, fn, entries, last, ...figure }, answer: it.answer };
  },
  renderScene(container, scene, { size = 280, thumb = false } = {}) {
    container.innerHTML = '';
    if (!scene) return;
    container.innerHTML = deviceSvg(thumb ? Math.min(size, 140) : size, scene.fn || null, scene.entries || {}, scene.last || null);
  },
  keysLine: 'Click the computer keys (or focus it and type); Up/Down move between inputs, Left/Right change function; Enter checks; ? shows the answer.',
  sources: [
    { title: "Pilot's Handbook of Aeronautical Knowledge, FAA-H-8083-25C: Chapter 16 Navigation (Basic Calculations, converting knots to miles per hour, fuel consumption, Flight Computers, Wind Triangle)", url: 'https://www.faa.gov/regulationspolicies/handbooksmanuals/aviation/phak/chapter-16-navigation' },
    { title: "Pilot's Handbook of Aeronautical Knowledge, FAA-H-8083-25C: Chapter 10 Weight and Balance (gasoline 6 lb/US gal), Chapter 11 Aircraft Performance (pressure altitude, standard temperature 15 °C / 59 °F), Chapter 13 Aviation Weather Services (winds aloft directions are true)", url: 'https://www.faa.gov/regulations_policies/handbooks_manuals/aviation/phak' }
  ]
};

export default course;
