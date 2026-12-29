// Airspace on the fictional chart: which class each depiction shows, what
// the printed numbers mean, and what it takes to enter. Uses the fictional
// sectional-style chart from src/tools/plotter/. NOT FOR NAVIGATION.

import { airportById, AIRPORTS, COLORS } from '../../tools/plotter/chart.js';
import { mmPerMile } from '../../tools/plotter/geometry.js';
import { chartSceneSvg, symbolSvg, pointerMarkup } from '../../tools/plotter/scenes.js';
import { SYMBOLS } from '../../tools/plotter/course.js';
import { scenarioLevel, metShare } from '../../lib/scenario.js';
import { SCENARIOS } from './scenarios.js';

const NM = mmPerMile('nm');
const shuffle = (rng, list) => { const a = list.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const pick = (rng, list) => list[Math.floor(rng() * list.length)];
const ft = (n) => n.toLocaleString('en-US');

const PHR = airportById('PHR'), CGP = airportById('CGP'), MLB = airportById('MLB'), FNW = airportById('FNW');
// Numbers printed on the fictional chart (hundreds of feet MSL).
export const NUMBERS = { cTop: 5100, cShelfFloor: 2300, dTop: 3700, phrElev: 1120, cgpElev: 1240 };

/** Where a point on the chart is, for a pointer: an airport plus an offset in NM. */
const at = (a, dxNm, dyNm) => ({ x: a.x + dxNm * NM, y: a.y + dyNm * NM });
const ring = (a, rNm, deg) => at(a, Math.sin(deg * Math.PI / 180) * rNm, -Math.cos(deg * Math.PI / 180) * rNm);

// Chart scenes: a square crop around a point with an optional pointer.
const VIEWS = {
  c: { center: PHR, w: 88, ptr: ring(PHR, 10, 230), from: 200 },
  cInner: { center: PHR, w: 64, ptr: ring(PHR, 5, 40), from: 20 },
  cNumbers: { center: at(PHR, 0, 0), w: 78, ptr: null },
  d: { center: CGP, w: 50, ptr: ring(CGP, 4.4, 300), from: 280 },
  dBox: { center: at(CGP, 1.5, 1.5), w: 40, ptr: at(CGP, 2.8, 2.6), from: 135 },
  e: { center: MLB, w: 50, ptr: ring(MLB, 4.2, 120), from: 140 },
  e700: { center: FNW, w: 60, ptr: ring(FNW, 6.6, 300), from: 300 },
  g: { center: { x: 140, y: 172 }, w: 60, ptr: { x: 140, y: 172 }, from: 330 }
};

function chartScene(key, size, thumb) {
  const v = VIEWS[key];
  const view = { x: v.center.x - v.w / 2, y: v.center.y - v.w / 2, w: v.w, h: v.w };
  const extra = v.ptr ? pointerMarkup(v.ptr.x, v.ptr.y, v.from, v.w / 5) : '';
  return chartSceneSvg({ view, extra, size, label: 'A piece of the fictional chart, not for navigation' + (v.ptr ? ', with an arrow pointing at one spot' : '') });
}

// ---- items ------------------------------------------------------------------
const CLASS_OPTS = ['Class B', 'Class C', 'Class D', 'Class E (from the surface)', 'Class E (from 700 ft above ground)', 'Class G'];

export const ITEMS = [
  { id: 'cls-c', why: "Class C is drawn in solid magenta: an inner circle from the surface and an outer shelf above it.", short: 'C', label: 'Class C', title: 'Class C: solid magenta circles',
    text: 'Busy towered airports with radar have Class C: solid magenta circles. The inner circle (about 5 NM) starts at the surface; the outer ring (about 10 NM) is a shelf that starts higher up. You must talk with ATC (two-way radio contact) before you enter.',
    scene: { chart: 'c' }, answer: 'Class C', klass: 'Class C' },
  { id: 'cls-d', why: "Class D is a dashed blue circle around a towered airport, with its ceiling in a dashed box.", short: 'D', label: 'Class D', title: 'Class D: a dashed blue circle',
    text: 'An airport with a control tower but no Class B or C has Class D: a dashed blue circle, usually about 4 NM around the airport, from the surface up to a ceiling printed in a dashed box. Talk with the tower before you enter.',
    scene: { chart: 'd' }, answer: 'Class D', klass: 'Class D' },
  { id: 'cls-e', why: "A dashed magenta circle is Class E from the surface, around an airport without a tower.", short: 'E', label: 'Class E surface', title: 'Class E from the surface: dashed magenta',
    text: 'A dashed magenta circle around an airport without a tower: Class E airspace that starts right at the surface (so instrument approaches stay in controlled airspace). No radio call is required for VFR.',
    scene: { chart: 'e' }, answer: 'Class E, from the surface', klass: 'Class E (from the surface)' },
  { id: 'cls-e7', why: "Soft magenta shading marks where Class E starts 700 ft above the ground instead of higher up.", short: 'E7', label: 'Class E 700', title: 'Class E from 700 ft: soft magenta shading',
    text: 'A wide, soft magenta band, shaded on the inside: inside it, Class E starts 700 ft above the ground. Below 700 ft it is Class G.',
    scene: { chart: 'e700' }, answer: 'Class E from 700 ft above ground', klass: 'Class E (from 700 ft above ground)' },
  { id: 'cls-g', why: "No ring or shading: on this chart the layer below 1,200 ft above the ground is Class G.", short: 'G', label: 'Class G', title: 'Class G: uncontrolled, near the ground',
    text: 'Away from airports, close to the ground and with no shading or ring, the airspace is Class G (uncontrolled). On this chart Class E starts 1,200 ft above the ground over open country, so Class G is the layer below that.',
    scene: { chart: 'g' }, answer: 'Class G', klass: 'Class G' },
  { id: 'cls-b', why: "Solid blue lines mark Class B, the airspace of the busiest airports.", short: 'B', label: 'Class B', title: 'Class B: solid blue lines',
    text: 'The busiest airports have Class B, drawn with solid blue lines, often in layers like an upside-down wedding cake. You need a clearance from ATC ("cleared into the Class Bravo") before you enter. This fictional chart has none; this is the symbol.',
    scene: { symbol: 'cls-b' }, answer: 'Class B', klass: 'Class B' },
  { id: 'cls-a', why: "Class A runs from 18,000 ft MSL up to flight level 600, IFR only; charts do not draw it.", short: 'A', label: 'Class A', title: 'Class A: 18,000 ft MSL and up',
    text: 'From 18,000 ft MSL up to flight level 600 is Class A: instrument flight rules (IFR) only. It is not drawn on sectional charts; you just need to know where it starts.',
    scene: null, answer: '18,000 ft MSL and above' },
  { id: 'c-inner', why: "Class C numbers are hundreds of feet MSL, top over bottom: 51 over SFC = surface to 5,100 ft.", short: '51/SFC', label: 'C inner ring numbers', title: 'Reading "51 over SFC"',
    text: 'Numbers in a Class C circle are hundreds of feet above sea level (MSL): top over bottom. "51 over SFC" means from the surface up to 5,100 ft MSL.',
    scene: { chart: 'cNumbers' }, answer: 'Surface to 5,100 ft MSL' },
  { id: 'c-shelf', why: "Top over bottom in hundreds of feet MSL: 51 over 23 = 2,300 to 5,100 ft; under the shelf is not C.", short: '51/23', label: 'C shelf numbers', title: 'Reading "51 over 23" (the shelf)',
    text: 'In the outer ring, "51 over 23" means Class C from 2,300 ft MSL up to 5,100 ft MSL. Below 2,300 ft you are under the shelf, not in Class C.',
    scene: { chart: 'cNumbers' }, answer: '2,300 to 5,100 ft MSL' },
  { id: 'd-box', why: "The boxed number is the Class D ceiling in hundreds of feet MSL: 37 = up to 3,700 ft.", short: '[37]', label: 'D ceiling box', title: 'Reading the Class D box',
    text: 'The number in a dashed box is the Class D ceiling in hundreds of feet MSL: [37] means from the surface up to and including 3,700 ft MSL. (A minus sign, [-37], would mean up to but not including 3,700.)',
    scene: { chart: 'dBox' }, answer: 'Surface to 3,700 ft MSL' },
  { id: 'enter-cd', why: "Two-way radio communication means ATC answered using your callsign.", short: 'RADIO', label: 'Entering C or D', title: 'What it takes to enter Class C or D',
    text: 'Before entering Class C or D you must establish two-way radio communication with ATC: they answer you using your callsign. "Stand by" with your callsign counts; "aircraft calling, stand by" does not.',
    scene: null, answer: 'Two-way radio contact with ATC' },
  { id: 'enter-b', why: "Class B needs a clearance: wait for \"cleared into the Class Bravo airspace\".", short: 'CLR', label: 'Entering B', title: 'What it takes to enter Class B',
    text: 'Class B needs an ATC clearance: hear "cleared into the Class Bravo airspace" before you go in. Talking with them is not enough.',
    scene: { symbol: 'cls-b' }, answer: 'An ATC clearance' }
];
const BY_ID = new Map(ITEMS.map((i) => [i.id, i]));

// ---- prompts --------------------------------------------------------------------
function classPrompt(item, rng) {
  const reverse = item.scene && item.scene.chart && rng() < 0.35;
  const others = shuffle(rng, ITEMS.filter((i) => i.klass && i.id !== item.id && i.scene && (reverse ? i.scene.chart : true))).slice(0, 3);
  if (reverse) {
    const all = shuffle(rng, [item, ...others]);
    const ans = all.indexOf(item);
    return {
      label: item.label, items: [item.id], question: `Which picture shows ${item.klass}?`, hint: 'Look at the arrows. Press 1-4.', scene: null,
      answer: { type: 'choose', options: all.map((o, k) => ({ label: `Picture ${k + 1}`, scene: o.scene, size: 108 })) }, text: `Picture ${ans + 1} (${item.klass})`, solution: ans,
      check: (i) => ({ correct: Number(i) === ans, expected: `Picture ${ans + 1} (${item.klass})`, detail: item.text.split('. ')[0] + '.' })
    };
  }
  const opts = shuffle(rng, [item.klass, ...shuffle(rng, CLASS_OPTS.filter((c) => c !== item.klass)).slice(0, 3)]);
  const ans = opts.indexOf(item.klass);
  return {
    label: item.label, items: [item.id], question: item.scene.symbol ? 'Which airspace does this line show?' : 'Which airspace is where the arrow points?', hint: 'Press 1-4.',
    scene: item.scene, answer: { type: 'choose', options: opts.map((l) => ({ label: l })) }, text: item.klass, solution: ans,
    check: (i) => ({ correct: Number(i) === ans, expected: item.klass, detail: item.text.split('. ')[0] + '.' })
  };
}

const IN = 'Inside it', BELOW = 'Below it (not in it)', ABOVE = 'Above it (not in it)';
function altitudePrompt(item, rng, { where, lo, hi, klass }) {
  // Altitudes clearly inside, below or above, in 500 ft steps, never on a boundary.
  const zones = [];
  if (lo > 1500) zones.push('below');
  zones.push('in', 'above');
  const z = pick(rng, zones);
  const steps = (a, b) => { const out = []; for (let v = Math.ceil((a + 300) / 500) * 500; v <= b - 300; v += 500) out.push(v); return out; };
  const alt = pick(rng, z === 'in' ? steps(Math.max(lo, 1500), hi) : z === 'below' ? steps(1500, lo) : steps(hi, hi + 3000));
  const right = z === 'in' ? IN : z === 'below' ? BELOW : ABOVE;
  const opts = lo > 1500 ? [IN, BELOW, ABOVE] : [IN, ABOVE];
  const ans = opts.indexOf(right);
  const why = `This part of the ${klass} goes from ${lo <= 0 ? 'the surface' : ft(lo) + ' ft MSL'} to ${ft(hi)} ft MSL; ${ft(alt)} is ${z === 'in' ? 'inside' : z}.`;
  return {
    label: item.label, items: [item.id], question: `You fly ${where} at ${ft(alt)} ft MSL. Are you in the ${klass}?`, hint: `Press 1-${opts.length}.`,
    scene: item.scene, answer: { type: 'choose', options: opts.map((l) => ({ label: l })) }, text: right, solution: ans, altitude: alt, why,
    check: (i) => ({ correct: Number(i) === ans, expected: right, detail: why })
  };
}

export const MAKERS = {
  'cls-a'(item, rng) {
    const opts = shuffle(rng, ['18,000 ft MSL', '10,000 ft MSL', '14,500 ft MSL', '12,500 ft MSL']);
    const ans = opts.indexOf('18,000 ft MSL');
    return {
      label: item.label, items: [item.id], question: 'Class A airspace starts at what altitude?', hint: 'Press 1-4.', scene: null,
      answer: { type: 'choose', options: opts.map((l) => ({ label: l })) }, text: '18,000 ft MSL', solution: ans,
      check: (i) => ({ correct: Number(i) === ans, expected: '18,000 ft MSL', detail: 'Class A: 18,000 ft MSL up to flight level 600, IFR only.' })
    };
  },
  'c-inner'(item, rng) {
    if (rng() < 0.4) {
      const opts = shuffle(rng, ['Surface to 5,100 ft MSL', 'Surface to 51 ft', 'Surface to 5,100 ft above the ground', '2,300 to 5,100 ft MSL']);
      const ans = opts.indexOf('Surface to 5,100 ft MSL');
      return {
        label: item.label, items: [item.id], question: 'The inner Class C circle around Port Halden is labeled 51 over SFC. What does it mean?', hint: 'Press 1-4.',
        scene: item.scene, answer: { type: 'choose', options: opts.map((l) => ({ label: l })) }, text: 'Surface to 5,100 ft MSL', solution: ans,
        check: (i) => ({ correct: Number(i) === ans, expected: 'Surface to 5,100 ft MSL', detail: 'Hundreds of feet MSL, top over bottom.' })
      };
    }
    return altitudePrompt(item, rng, { where: 'over Port Halden airport (inner circle)', lo: 0, hi: NUMBERS.cTop, klass: 'Class C' });
  },
  'c-shelf'(item, rng) {
    if (rng() < 0.4) {
      const opts = shuffle(rng, ['2,300 to 5,100 ft MSL', 'Surface to 5,100 ft MSL', '2,300 to 5,100 ft above the ground', '23 to 51 ft MSL']);
      const ans = opts.indexOf('2,300 to 5,100 ft MSL');
      return {
        label: item.label, items: [item.id], question: 'The outer Class C ring is labeled 51 over 23. Where is the Class C there?', hint: 'Press 1-4.',
        scene: item.scene, answer: { type: 'choose', options: opts.map((l) => ({ label: l })) }, text: '2,300 to 5,100 ft MSL', solution: ans,
        check: (i) => ({ correct: Number(i) === ans, expected: '2,300 to 5,100 ft MSL', detail: 'The shelf starts at 2,300 ft MSL; under it you are not in Class C.' })
      };
    }
    return altitudePrompt(item, rng, { where: 'between the inner and outer Class C circles (51 over 23)', lo: NUMBERS.cShelfFloor, hi: NUMBERS.cTop, klass: 'Class C' });
  },
  'd-box'(item, rng) {
    if (rng() < 0.4) {
      const opts = shuffle(rng, ['Surface to 3,700 ft MSL', 'Surface to 3,700 ft above the ground', 'Surface to 370 ft', '3,700 ft MSL and above']);
      const ans = opts.indexOf('Surface to 3,700 ft MSL');
      return {
        label: item.label, items: [item.id], question: 'Cedar Gap\'s Class D has 37 in a dashed box. What does it mean?', hint: 'Press 1-4.',
        scene: item.scene, answer: { type: 'choose', options: opts.map((l) => ({ label: l })) }, text: 'Surface to 3,700 ft MSL', solution: ans,
        check: (i) => ({ correct: Number(i) === ans, expected: 'Surface to 3,700 ft MSL', detail: 'The ceiling in hundreds of feet MSL.' })
      };
    }
    return altitudePrompt(item, rng, { where: 'over Cedar Gap airport', lo: 0, hi: NUMBERS.dTop, klass: 'Class D' });
  },
  'enter-cd'(item, rng) {
    const cases = [
      { q: 'You call Cedar Gap Tower. They answer: "November 123AB, stand by." May you enter the Class D?', a: 'Yes: they used your callsign' },
      { q: 'You call Cedar Gap Tower. They answer: "Aircraft calling Cedar Gap Tower, stand by." May you enter the Class D?', a: 'No: they did not use your callsign' },
      { q: 'What must you have before entering Class C or Class D airspace?', a: 'Two-way radio contact with ATC' }
    ];
    const c = pick(rng, cases);
    const pool = c.a.startsWith('Yes') || c.a.startsWith('No')
      ? ['Yes: they used your callsign', 'No: they did not use your callsign', 'Only with a clearance', 'Only if you squawk 1200']
      : ['Two-way radio contact with ATC', 'An ATC clearance', 'A flight plan', 'Nothing for VFR'];
    const opts = shuffle(rng, pool);
    const ans = opts.indexOf(c.a);
    return {
      label: item.label, items: [item.id], question: c.q, hint: 'Press 1-4.', scene: null,
      answer: { type: 'choose', options: opts.map((l) => ({ label: l })) }, text: c.a, solution: ans,
      check: (i) => ({ correct: Number(i) === ans, expected: c.a, detail: 'Two-way radio communication means ATC answered using your callsign.' })
    };
  },
  'enter-b'(item, rng) {
    const opts = shuffle(rng, ['An ATC clearance', 'Two-way radio contact only', 'Nothing for VFR', 'A flight plan']);
    const ans = opts.indexOf('An ATC clearance');
    return {
      label: item.label, items: [item.id], question: 'What do you need before entering Class B airspace?', hint: 'Press 1-4.', scene: item.scene,
      answer: { type: 'choose', options: opts.map((l) => ({ label: l })) }, text: 'An ATC clearance', solution: ans,
      check: (i) => ({ correct: Number(i) === ans, expected: 'An ATC clearance', detail: 'Wait for "cleared into the Class Bravo airspace".' })
    };
  }
};

// Compare questions (docs/COURSE-API.md "Compare questions"): two look-alike pieces of the chart side by side.
export const LOOKALIKE = { 'cls-d': ['cls-e'], 'cls-e': ['cls-d', 'cls-e7'], 'cls-e7': ['cls-e', 'cls-g'], 'cls-c': ['cls-d', 'cls-e'], 'cls-g': ['cls-e7'] };
function comparePrompt(item, rng) {
  const other = BY_ID.get(pick(rng, LOOKALIKE[item.id]));
  const ans = rng() < 0.5 ? 0 : 1;
  const sides = ans === 0 ? [item, other] : [other, item];
  const text = `${ans === 0 ? 'Left' : 'Right'} (${item.klass})`;
  const why = `${item.why} The other arrow is in ${other.klass.replace(/ \(.*\)/, '')}.`.length <= 120 ? `${item.why} The other arrow is in ${other.klass.replace(/ \(.*\)/, '')}.` : item.why;
  return { kind: 'compare', label: item.label, items: [item.id], question: `Both arrows point into airspace. Which arrow points into ${item.klass}?`, hint: 'Press 1 or 2.',
    scene: { compare: sides.map((s) => s.scene) }, why, text, solution: ans,
    answer: { type: 'choose', options: [{ label: 'Left' }, { label: 'Right' }] },
    check: (i) => ({ correct: Number(i) === ans, expected: text, detail: why }) };
}

export function makePrompt(itemId, rng) {
  const item = BY_ID.get(itemId);
  if (LOOKALIKE[itemId] && rng() < 0.3) return comparePrompt(item, rng);
  return MAKERS[itemId] ? MAKERS[itemId](item, rng) : classPrompt(item, rng);
}

export const course = {
  id: 'airspace',
  kind: 'visual',
  title: 'Airspace on the chart',
  summary: 'Airspace classes on a fictional sectional-style chart: the rings, dashes and shading, the numbers printed on them, and what it takes to enter. Not for navigation.',
  items: ITEMS,
  pools: { shapes: ['cls-c', 'cls-d', 'cls-e', 'cls-e7', 'cls-g', 'cls-b', 'cls-a'], numbers: ['c-inner', 'c-shelf', 'd-box', 'enter-cd', 'enter-b'], all: ITEMS.map((i) => i.id), scenario: [...new Set(SCENARIOS.flatMap((s) => s.items))] },
  startSet: { shapes: 3, numbers: 2 },
  levels: [
    { id: 'shapes', title: 'Which class?', pool: 'shapes', single: true, make: (ctx) => makePrompt(ctx.pick('shapes').id, ctx.rng) },
    { id: 'numbers', title: 'Numbers and entry', pool: 'numbers', single: true, make: (ctx) => makePrompt(ctx.pick('numbers').id, ctx.rng) },
    scenarioLevel(SCENARIOS, { title: 'Scenarios: in or out?', pool: 'scenario' })
  ],
  autoLevel(cards, rng) {
    const met = ['cls-c', 'cls-d'].every((id) => cards[id] && cards[id].introducedAt);
    if (met && metShare(this, cards) >= 0.5 && rng() < 0.15) return this.levels[2];
    return met && rng() < 0.45 ? this.levels[1] : this.levels[0];
  },
  introPrompt: (id, ctx) => makePrompt(id, ctx.rng),
  itemById: (id) => BY_ID.get(id) || null,
  gridLabel: (item) => ({ big: item.short, small: item.label }),
  intro(itemId) {
    const item = BY_ID.get(itemId);
    return { title: item.title, text: item.text, scene: item.scene, answer: item.answer };
  },
  renderScene(container, scene, { size = 280, thumb = false } = {}) {
    container.innerHTML = '';
    if (!scene) return;
    if (scene.chart) container.innerHTML = chartScene(scene.chart, thumb ? Math.min(size, 160) : Math.round(size * 1.15), thumb);
    else if (scene.symbol) container.innerHTML = symbolSvg(SYMBOLS.find((s) => s.id === scene.symbol), thumb ? Math.min(size, 120) : Math.round(size * 0.8));
  },
  sources: [
    { title: 'Aeronautical Information Manual (FAA), Chapter 3 Airspace (classes A to G, entry and communication requirements)', url: 'https://www.faa.gov/air_traffic/publications/atpubs/aim_html/' },
    { title: "Aeronautical Chart Users' Guide (FAA), airspace depiction on sectional charts", url: 'https://www.faa.gov/air_traffic/flight_info/aeronav/digital_products/aero_guide/' },
    { title: "Pilot's Handbook of Aeronautical Knowledge, FAA-H-8083-25B, Chapter 15 Airspace (current revision: FAA-H-8083-25C)", url: 'https://www.faa.gov/regulations_policies/handbooks_manuals/aviation/phak' }
  ]
};

export { AIRPORTS, COLORS };
export default course;
