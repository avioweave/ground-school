// Weight and balance: the terms (datum, arm, moment, CG, stations, empty
// weight, useful load), what too much weight or a CG too far forward or aft
// does, and the arithmetic (fuel weight, moments, loaded CG, limits, useful
// load left for fuel, weight shift). Plain-language summary of PHAK chapter 10
// and the Weight & Balance Handbook. The airplane November 123AB and all its
// numbers are fictional: never use them for a real airplane. The side view is the
// 3D trainer (Spindle, high wing); its arms are example numbers placed at Spindle's
// real seats, rear bench, baggage area and wing, measured from a datum on the engine
// cowling 10 inches ahead of the firewall (the arms and limits are unchanged from
// the low-wing version; only the datum moved so they land on this airplane's seats).

import { sceneHtml, profileSvg, PROFILE_VIEW } from './draw.js';
import { planeComposite } from '../../lib/plane3d.js';
import { workedLevel } from '../../lib/worked.js';
import { cgProblem } from './worked.js';

const shuffle = (rng, list) => { const a = list.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const pick = (rng, list) => list[Math.floor(rng() * list.length)];
const uniq = (a) => [...new Set(a)];
const int = (rng, lo, hi, step = 1) => lo + step * Math.floor(rng() * (Math.floor((hi - lo) / step) + 1));
const fmt = (n, d = 0) => Number(n).toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
const r1 = (n) => Math.round(n * 10) / 10;

// ---------------- the pure math (unit-tested) ----------------
/** Standard weights, pounds per US gallon (PHAK ch. 10). */
export const LB_PER_GAL = { avgas: 6, jet: 6.8, oil: 7.5, water: 8.35 };
export const moment = (weight, arm) => weight * arm;
/** Rows [{ weight, arm }] -> { weight, moment, cg } (CG = total moment / total weight). */
export function loaded(rows) {
  const weight = rows.reduce((a, r) => a + r.weight, 0);
  const m = rows.reduce((a, r) => a + r.weight * r.arm, 0);
  return { weight, moment: m, cg: m / weight };
}
/** CG change when `w` pounds move `dist` inches in an airplane weighing `total` (PHAK weight-shift formula). */
export const cgShift = (w, dist, total) => (w * dist) / total;

/**
 * The trainer used in every problem: example numbers, not real figures. Datum = a line through the engine cowling,
 * 10 in ahead of the firewall. The arms sit where the 3D model (Spindle) has them: front seats 66 in, rear bench 98 in,
 * baggage behind the bench 115 in, fuel 63 in (inside the wing's chord, over the cabin).
 */
export const PLANE = {
  name: 'November 123AB', emptyWeight: 1500, emptyArm: 57.0, maxWeight: 2400, cgFwd: 56.0, cgAft: 64.0,
  stations: { front: 66, rear: 98, fuel: 63, baggage: 115 }, fuelMaxGal: 40, baggageMax: 120
};
/** within | over | aft | fwd for a loading. Weight is checked first. */
export function limitsVerdict({ weight, cg }, plane = PLANE) {
  if (weight > plane.maxWeight) return 'over';
  if (cg > plane.cgAft) return 'aft';
  if (cg < plane.cgFwd) return 'fwd';
  return 'within';
}

// ---------------- items ----------------
const I = (id, short, label, group, title, text, answer, scene, extra = {}) => ({ id, short, label, group, title, text, answer, scene, ...extra });
const ST = PLANE.stations, RANGE = [PLANE.cgFwd, PLANE.cgAft];
const FULL_PROFILE = { view: 'profile', items: [{ arm: ST.fuel, label: 'fuel', y: 2.38 }, { arm: ST.front, label: 'front seats' }, { arm: ST.rear, label: 'rear bench' }, { arm: ST.baggage, label: 'baggage' }] };
const STD_CARDS = [{ big: '6', small: 'lb per gallon\navgas' }, { big: '6.8', small: 'lb per gallon\njet fuel' }, { big: '7.5', small: 'lb per gallon\noil' }, { big: '8.35', small: 'lb per gallon\nwater' }];
export const ITEMS = [
  // terms
  I('datum', 'DTM', 'Datum', 'terms', 'The datum: where measuring starts',
    'The datum is an imaginary vertical line (or plane) that every arm is measured from. The manufacturer chooses it, so it differs between airplanes; it may be at the nose or even ahead of it. On this trainer the example datum is a line through the engine cowling, 10 inches ahead of the firewall.', 'The line all arms are measured from',
    FULL_PROFILE),
  I('arm', 'ARM', 'Arm', 'terms', 'Arm: distance from the datum',
    'An arm is the horizontal distance, in inches, from the datum to an item\'s center of gravity. It is plus (+) aft of the datum and minus (−) forward of it.', 'Inches from the datum; + aft, − forward',
    { view: 'profile', items: [{ arm: ST.rear, label: 'rear bench, arm +98', hl: true }] }),
  I('station', 'STA', 'Station', 'terms', 'Stations are arms with a name',
    'A station is a place in the airplane named by its distance in inches from the datum. The datum is station 0, so an item at station 115 has an arm of 115 inches.', 'Station 115 = arm of 115 inches',
    { view: 'profile', items: [{ arm: ST.baggage, label: 'station 115', hl: true }] }),
  I('moment', 'MOM', 'Moment', 'terms', 'Moment = weight × arm',
    'A moment is an item\'s weight multiplied by its arm, in pound-inches (in-lb). A 50 lb weight 100 inches from the datum has a moment of 5,000 in-lb, the same as 100 lb at 50 inches.', 'Weight × arm, in pound-inches',
    { view: 'beam', loads: [{ at: 100, w: 50, label: '50 lb' }, { at: 50, w: 100, label: '100 lb', row: 1 }], note: 'equal moments: 5,000 in-lb each' }),
  I('cg', 'CG', 'Center of gravity', 'terms', 'CG: the balance point',
    'The center of gravity (CG) is the point where the airplane would balance if you could hang it there. Find it by dividing the total moment by the total weight.', 'Total moment ÷ total weight',
    { view: 'profile', items: [], cg: 60 }),
  I('range', 'RNG', 'CG limits', 'terms', 'CG limits: forward and aft',
    'The CG must stay between the forward and aft CG limits; the distance between them is the CG range. The manufacturer sets them, and they are in the flight manual (and the type certificate data sheet).', 'Between the forward and aft limits',
    { view: 'profile', items: [], range: RANGE, cg: 60 }),
  // weights
  I('bew', 'BEW', 'Basic empty weight', 'weights', 'Basic empty weight',
    'Basic empty weight is the standard empty weight plus any optional equipment installed. It includes unusable fuel and full engine oil, but no people, baggage or usable fuel.', 'Empty airplane with its equipment, unusable fuel and full oil',
    { view: 'cards', cards: [{ big: '1,500', small: 'lb basic empty\nweight' }, { big: '+ oil', small: 'full oil and\nunusable fuel' }, { big: '− you', small: 'no people,\nbags or fuel' }] }),
  I('useful', 'USE', 'Useful load', 'weights', 'Useful load = maximum weight − basic empty weight',
    'Useful load is what you may add: pilot, passengers, baggage, usable fuel (and drainable oil). It is the maximum weight minus the basic empty weight.', 'Maximum weight − basic empty weight',
    { view: 'cards', cards: [{ big: '2,400', small: 'lb maximum\nweight' }, { big: '− 1,500', small: 'lb basic empty\nweight' }, { big: '= 900', small: 'lb useful\nload' }] }),
  I('ramp', 'RAMP', 'Ramp weight', 'weights', 'Ramp weight: before taxi',
    'Maximum ramp (taxi) weight is the loaded weight with all fuel aboard. It is more than the takeoff weight because some fuel is burned during taxi and the run-up.', 'Takeoff weight + taxi and run-up fuel',
    { view: 'cards', cards: [{ big: 'RAMP', small: 'all fuel\naboard' }, { big: '− TAXI', small: 'fuel for taxi\nand run-up' }, { big: '= T/O', small: 'takeoff\nweight' }] }),
  I('standard', 'LBS', 'Standard weights', 'weights', 'Fuel and oil weigh a lot',
    'Use actual weights when you have them; otherwise the standard weights: aviation gasoline 6 lb per gallon, jet fuel 6.8, oil 7.5, water 8.35. Thirty gallons of gasoline can weigh more than a passenger.', 'Avgas 6 · jet fuel 6.8 · oil 7.5 lb per gallon',
    { view: 'cards', cards: STD_CARDS }),
  I('overweight', 'HEVY', 'Too heavy', 'weights', 'What extra weight costs',
    'An overloaded airplane may not leave the ground. If it does: higher takeoff speed, longer takeoff run, less climb, lower ceiling, shorter range, higher stall and landing speeds, longer landing roll. The first sign is usually on takeoff.', 'Longer takeoff, weaker climb, higher stall speed',
    { view: 'beam', loads: [{ at: 40, w: 200, label: 'too much' }, { at: 75, w: 160, label: 'load', row: 1 }], note: 'over the maximum weight', figure: 'weight-loading' }),
  // balance
  I('fwd', 'FWD', 'CG too far forward', 'balance', 'Nose heavy: CG ahead of the limit',
    'A CG ahead of the forward limit makes the airplane nose heavy: the nose is hard to raise for takeoff and the landing flare, control forces are high, stall speed rises, and the nosewheel carries extra load.', 'Hard to raise the nose; higher stall speed',
    { view: 'profile', items: [], range: RANGE, cg: 52 }),
  I('aft', 'AFT', 'CG too far aft', 'balance', 'Tail heavy: CG behind the limit',
    'A CG behind the aft limit makes the airplane less stable, makes stall and spin recovery harder, and gives very light control forces, so it is easy to overstress the airplane.', 'Less stable, poor stall recovery, light controls',
    { view: 'profile', items: [], range: RANGE, cg: 68 }),
  I('fix', 'FIX', 'Fixing the CG', 'balance', 'Out of limits? Move the load',
    'If the CG is out of limits, move or remove load before flight: shift baggage or change who sits where. If the airplane is tail heavy, put heavier passengers in front.', 'Move baggage or passengers before flight',
    { view: 'profile', items: [{ arm: ST.baggage, label: 'bags', hl: true }, { arm: ST.front, label: 'front' }], range: RANGE, arrow: { from: ST.baggage, to: ST.front }, cg: 66, cgTo: 62 }),
  I('burn', 'BURN', 'Fuel burn', 'balance', 'Burning fuel changes weight',
    'In flight, burning fuel is normally the only weight change, and the airplane gets lighter and performs better. Most small airplanes carry fuel in the wings near the CG, so burning it moves the CG only a little.', 'Lighter; CG moves only a little',
    { view: 'profile', items: [{ arm: ST.fuel, label: 'wing fuel', hl: true, y: 2.38 }], range: RANGE, cg: 60 }),
  I('lateral', 'SIDE', 'Side-to-side balance', 'balance', 'Uneven fuel: a heavy wing',
    'Weight should match left and right. Feeding the engine from one side\'s tanks only makes that side lighter and the other wing heavy; holding it level with trim or pressure adds drag.', 'One wing heavy; trim or hold it, more drag',
    { view: 'lateral' }),
  // arithmetic
  I('fuelcalc', 'GAL', 'Fuel weight', 'math', 'Fuel weight: gallons × 6',
    'Multiply gallons of aviation gasoline by 6 to get pounds: 40 gallons weigh 240 lb. Divide pounds by 6 to get gallons. Oil is heavier: 7.5 lb per gallon.', '40 gal × 6 = 240 lb',
    { view: 'cards', cards: STD_CARDS, hl: 0 }),
  I('momentcalc', 'W×A', 'Finding a moment', 'math', 'Work out a moment',
    'Multiply the weight by its arm. A 170 lb pilot at arm 66 has a moment of 170 × 66 = 11,220 in-lb. Items forward of the datum have negative moments.', '170 × 66 = 11,220 in-lb',
    { view: 'profile', items: [{ arm: ST.front, label: '170 lb at 66', hl: true }] }),
  I('cgcalc', 'CALC', 'Finding the CG', 'math', 'Loaded CG: add up, then divide',
    'List each item with its weight and arm, work out each moment, add the weights and the moments, then divide the total moment by the total weight. The answer is the CG in inches from the datum.', 'Total moment ÷ total weight',
    { view: 'table', rows: [{ item: 'Empty airplane', weight: 1500, arm: 57, moment: 85500 }, { item: 'Front seats', weight: 340, arm: 66, moment: 22440 }, { item: 'Fuel (40 gal)', weight: 240, arm: 63, moment: 15120 }, { item: 'Baggage', weight: 50, arm: 115, moment: 5750 }, { item: 'Total', weight: 2130, moment: 128810, total: true }], foot: 'CG = 128,810 ÷ 2,130 = 60.5 in' }),
  I('limits', 'LIM', 'Within limits?', 'math', 'Check weight first, then CG',
    'Compare the total weight with the maximum weight, and the CG with the forward and aft limits. Both must be within limits; an airplane can be in CG limits and still be too heavy, or light enough and out of CG limits.', 'Weight ≤ maximum and CG inside the range',
    { view: 'profile', items: [], range: RANGE, cg: 62 }),
  I('usefulcalc', 'LEFT', 'Room for fuel', 'math', 'How much fuel fits by weight',
    'Useful load minus people and baggage is what is left for fuel. With 900 lb of useful load and 390 lb of people and bags, 510 lb is left: 85 gallons by weight (then check the tanks hold it).', '900 − 390 = 510 lb = 85 gal',
    { view: 'cards', cards: [{ big: '900', small: 'lb useful\nload' }, { big: '− 390', small: 'lb people\nand bags' }, { big: '= 510', small: 'lb for fuel\n(85 gal)' }] }),
  I('shift', 'SHFT', 'Weight shift', 'math', 'Moving weight moves the CG',
    'Weight moved ÷ total weight = CG change ÷ distance moved. So CG change = weight moved × distance ÷ total weight. Moving it aft moves the CG aft; total weight stays the same.', 'CG change = weight moved × distance ÷ total weight',
    { view: 'profile', items: [{ arm: ST.baggage, label: 'bags', hl: true }, { arm: ST.front, label: 'front' }], arrow: { from: ST.baggage, to: ST.front }, cg: 62, cgTo: 60 })
];
const BY_ID = new Map(ITEMS.map((i) => [i.id, i]));
// One short line after a miss (fits a 1280x700 miss screen).
export const MISS = {
  datum: 'The datum is the imaginary vertical line all arms are measured from; the manufacturer picks it.',
  arm: 'An arm is the distance in inches from the datum: plus aft of it, minus forward of it.',
  station: 'A station is named by its inches from the datum: station 115 = arm 115. The datum is station 0.',
  moment: 'Moment = weight × arm, in pound-inches.',
  cg: 'The CG is the balance point: total moment ÷ total weight.',
  range: 'The CG must be between the forward and aft limits the manufacturer sets.',
  bew: 'Basic empty weight: the airplane and its equipment, with unusable fuel and full oil.',
  useful: 'Useful load = maximum weight − basic empty weight: people, bags, usable fuel, drainable oil.',
  ramp: 'Ramp weight is takeoff weight plus the fuel burned in taxi and run-up.',
  standard: 'Avgas 6 lb per gallon, jet fuel 6.8, oil 7.5, water 8.35.',
  overweight: 'Too heavy: higher takeoff speed, longer run, weaker climb, higher stall speed, longer landing.',
  fwd: 'CG too far forward: nose heavy, hard to raise the nose, high control forces, higher stall speed.',
  aft: 'CG too far aft: less stable, hard stall and spin recovery, very light controls.',
  fix: 'Out of limits: move baggage or passengers before flight; heavier people forward if tail heavy.',
  burn: 'Burning fuel is the usual in-flight change: lighter, and wing tanks keep the CG shift small.',
  lateral: 'Uneven fuel makes one wing heavy; trim or control pressure holds it, with more drag.',
  fuelcalc: 'Avgas: gallons × 6 = pounds; pounds ÷ 6 = gallons.',
  momentcalc: 'Moment = weight × arm.',
  cgcalc: 'Add the weights, add the moments, then CG = total moment ÷ total weight.',
  limits: 'Weight must not exceed the maximum, and the CG must sit between the forward and aft limits.',
  usefulcalc: 'Fuel by weight = useful load − people and bags; ÷ 6 for gallons of avgas.',
  shift: 'CG change = weight moved × distance moved ÷ total weight, in the direction it moved.'
};

// ---------------- prompts ----------------
// Question pictures are opt-in: several intro pictures carry their answer in words.
function choose(item, { q, right, wrong, scene = null, detail }, rng) {
  const opts = shuffle(rng, uniq([right, ...wrong.filter((w) => w !== right)]).slice(0, 4));
  const ans = opts.indexOf(right);
  return {
    label: item.label, items: [item.id], question: q, hint: `Press 1-${opts.length}.`, scene,
    answer: { type: 'choose', options: opts.map((o) => ({ label: o })) }, text: right, solution: ans,
    why: detail || MISS[item.id], check: (i) => ({ correct: Number(i) === ans, expected: right, detail: detail || MISS[item.id] })
  };
}
/** Number options: the right one plus distinct wrong ones, all formatted the same way. */
function numbers(right, wrongs, f) {
  const R = f(right);
  return { right: R, wrong: uniq(wrongs.map(f).filter((w) => w !== R)) };
}

const TERM_DEFS = {
  datum: 'The imaginary vertical line all arms are measured from',
  arm: 'The distance from the datum to an item',
  moment: 'Weight multiplied by arm',
  cg: 'The point where the airplane would balance',
  range: 'The distance between the forward and aft CG limits',
  station: 'A place named by its inches from the datum'
};
const TERM_NAMES = { datum: 'Datum', arm: 'Arm', moment: 'Moment', cg: 'Center of gravity', range: 'CG range', station: 'Station' };
function termPrompt(item, rng) {
  const others = shuffle(rng, Object.keys(TERM_DEFS).filter((k) => k !== item.id)).slice(0, 3);
  const k = rng();
  if (k < 0.35) return choose(item, { q: 'Which term matches this meaning?  “' + TERM_DEFS[item.id] + '”', right: TERM_NAMES[item.id], wrong: others.map((o) => TERM_NAMES[o]) }, rng);
  if (k < 0.65) return choose(item, { q: `What does “${TERM_NAMES[item.id].replace(/^(?!CG)\w/, (c) => c.toLowerCase())}” mean?`, right: TERM_DEFS[item.id], wrong: others.map((o) => TERM_DEFS[o]) }, rng);
  return MORE[item.id](item, rng);
}
const MORE = {
  datum: (item, rng) => choose(item, { q: 'Who decides where the datum is?', right: 'The manufacturer', wrong: ['The pilot, before each flight', 'The FAA, the same for every airplane', 'The mechanic at each weighing'], scene: item.scene }, rng),
  arm: (item, rng) => choose(item, { q: 'An item sits 20 inches forward of the datum. What is its arm?', right: '−20 in', wrong: ['+20 in', '0 in', '+40 in'],
    scene: { view: 'profile', items: [{ arm: -20, label: '20 in forward', hl: true }] } }, rng),
  station: (item, rng) => { const st = pick(rng, [ST.fuel, ST.front, ST.rear, ST.baggage]); return choose(item, { q: `An item is at station ${st}. What is its arm?`, right: `${st} inches aft of the datum`, wrong: [`${st} inches forward of the datum`, `${st} pounds`, `${st} in-lb`], scene: { view: 'profile', items: [{ arm: st, label: 'station ' + st, hl: true }] } }, rng); },
  moment: (item, rng) => choose(item, { q: 'What unit is a moment given in?', right: 'Pound-inches (in-lb)', wrong: ['Pounds', 'Inches', 'Gallons'] }, rng),
  cg: (item, rng) => choose(item, { q: 'How do you find the CG from a loading table?', right: 'Total moment ÷ total weight', wrong: ['Total weight ÷ total moment', 'Add up all the arms', 'Average of the arms'], scene: item.scene }, rng),
  range: (item, rng) => choose(item, { q: 'Where do you find a particular airplane\'s CG limits?', right: 'In its flight manual (and type certificate data sheet)', wrong: ['On the sectional chart', 'In the airport directory', 'They are the same for every airplane'] }, rng)
};

const WEIGHTS = {
  bew: (item, rng) => choose(item, { q: 'What does basic empty weight include?', right: 'The airplane, its installed equipment, unusable fuel and full oil',
    wrong: ['The airplane plus the pilot', 'The airplane with full usable fuel', 'Everything except the oil'] }, rng),
  useful: (item, rng) => {
    if (rng() < 0.5) {
      const max = int(rng, 2200, 2600, 50), empty = int(rng, 1350, 1650, 10);
      const n = numbers(max - empty, [max + empty, max - empty - 100, empty], (v) => fmt(v) + ' lb');
      return choose(item, { q: `Maximum weight ${fmt(max)} lb; basic empty weight ${fmt(empty)} lb. What is the useful load?`, ...n, scene: null }, rng);
    }
    return choose(item, { q: 'Which of these is part of the useful load?', right: 'Usable fuel', wrong: ['Unusable fuel', 'Installed radios', 'The engine'] }, rng);
  },
  ramp: (item, rng) => choose(item, { q: 'Why is the maximum ramp weight more than the maximum takeoff weight?', right: 'Fuel is burned during taxi and the run-up',
    wrong: ['Passengers get out before takeoff', 'Air in the tires weighs more on the ramp', 'Baggage is moved to the wings'] }, rng),
  standard: (item, rng) => {
    const k = pick(rng, ['avgas', 'oil', 'jet']);
    const q = { avgas: 'What is the standard weight of aviation gasoline?', oil: 'What is the standard weight of oil?', jet: 'What is the standard weight of jet fuel?' }[k];
    const all = ['6 lb per gallon', '6.8 lb per gallon', '7.5 lb per gallon', '8.35 lb per gallon'];
    const right = { avgas: all[0], jet: all[1], oil: all[2] }[k];
    return choose(item, { q, right, wrong: all, scene: { view: 'cards', cards: [{ big: '?', small: 'lb per gallon\navgas' }, { big: '?', small: 'lb per gallon\njet fuel' }, { big: '?', small: 'lb per gallon\noil' }] } }, rng);
  },
  overweight: (item, rng) => choose(item, { q: 'Which is an effect of loading over the maximum weight?', right: pick(rng, ['A longer takeoff run', 'A higher stall speed', 'A lower rate of climb']),
    wrong: ['A shorter landing roll', 'A lower takeoff speed', 'A better rate of climb'], scene: item.scene }, rng)
};

const BALANCE = {
  fwd: (item, rng) => choose(item, { q: 'The CG is ahead of the forward limit. What can happen?', right: pick(rng, ['It is hard to raise the nose for the landing flare', 'Stall speed and control forces go up']),
    wrong: ['Very light control forces, easy to overstress', 'Stall and spin recovery become harder', 'Nothing; forward is always safer'], scene: item.scene }, rng),
  aft: (item, rng) => choose(item, { q: 'The CG is behind the aft limit. What can happen?', right: pick(rng, ['Less stability and harder stall and spin recovery', 'Very light control forces, easy to overstress']),
    wrong: ['It is hard to raise the nose for the flare', 'The airplane becomes more stable', 'Nothing while the weight is under maximum'], scene: item.scene }, rng),
  fix: (item, rng) => choose(item, { q: 'After loading, the CG is behind the aft limit. What is the best fix before flight?', right: 'Move heavy baggage or a heavier passenger forward',
    wrong: ['Add baggage at the very back', 'Fly anyway and use trim', 'Burn off fuel during the flight'], scene: { view: 'profile', items: [{ arm: ST.front, label: 'front' }, { arm: ST.rear, label: 'rear' }, { arm: ST.baggage, label: 'bags' }], range: RANGE, cg: 67 } }, rng),
  burn: (item, rng) => {
    if (rng() < 0.5) return choose(item, { q: 'During a normal flight, what is usually the only change in weight?', right: 'Fuel being burned', wrong: ['Oil being burned', 'Passengers moving around', 'Ice on the wings'] }, rng);
    return choose(item, { q: 'Fuel is in the wings near the CG. As it burns, the CG:', right: 'Moves only a little', wrong: ['Moves far aft', 'Moves far forward', 'Goes out of limits'], scene: item.scene }, rng);
  },
  lateral: (item, rng) => choose(item, { q: 'The engine was fed from the left tank only for an hour. What happens?', right: 'The right wing gets heavy',
    wrong: ['The left wing gets heavy', 'The CG moves far forward', 'Nothing changes'], scene: { view: 'lateral' } }, rng)
};

// ---- arithmetic prompts ----
const usefulScene = (useful, people, bags) => ({ view: 'cards', cards: [{ big: fmt(useful), small: 'lb useful\nload' }, { big: '− ' + fmt(people), small: 'lb people' }, { big: '− ' + fmt(bags), small: 'lb baggage' }] });
const MATH = {
  fuelcalc: (item, rng) => {
    if (rng() < 0.6) {
      const gal = int(rng, 12, 50);
      const n = numbers(gal * 6, [gal * 7.5, gal * 8.35, gal * 6 + 60, gal * 5], (v) => fmt(Math.round(v)) + ' lb');
      return choose(item, { q: `How much do ${gal} gallons of aviation gasoline weigh?`, ...n }, rng);
    }
    const gal = int(rng, 10, 45);
    const n = numbers(gal, [gal * 6 / 7.5, gal + 6, gal * 2, gal * 6 / 8.35], (v) => fmt(Math.round(v)) + ' gallons');
    return choose(item, { q: `You can carry ${fmt(gal * 6)} lb of aviation gasoline. How many gallons is that?`, ...n }, rng);
  },
  momentcalc: (item, rng) => {
    const [where, arm] = pick(rng, [['front seat', ST.front], ['rear seat', ST.rear], ['baggage area', ST.baggage], ['front seat', ST.front - 2], ['rear seat', ST.rear - 2]]);
    const w = int(rng, where === 'baggage area' ? 20 : 120, where === 'baggage area' ? 120 : 220, where === 'baggage area' ? 5 : 10);
    const m = moment(w, arm);
    const n = numbers(m, [m * 10, Math.round(m / 10), moment(w, arm + 10), moment(w + 10, arm)], (v) => fmt(v) + ' in-lb');
    return choose(item, { q: `What is the moment of ${w} lb in the ${where} (arm ${arm} in)?`, ...n,
      scene: { view: 'profile', items: [{ arm, label: `${w} lb`, hl: true }] } }, rng);
  },
  cgcalc: (item, rng) => {
    for (;;) {
      const front = int(rng, 280, 400, 10), rear = pick(rng, [0, 0, int(rng, 120, 340, 10)]), gal = int(rng, 20, 40, 2), bag = int(rng, 0, 100, 10);
      const rows = [
        { item: 'Empty airplane', weight: PLANE.emptyWeight, arm: PLANE.emptyArm },
        { item: 'Front seats', weight: front, arm: PLANE.stations.front },
        ...(rear ? [{ item: 'Rear seats', weight: rear, arm: PLANE.stations.rear }] : []),
        { item: `Fuel (${gal} gal)`, weight: gal * 6, arm: PLANE.stations.fuel },
        ...(bag ? [{ item: 'Baggage', weight: bag, arm: PLANE.stations.baggage }] : [])
      ];
      const t = loaded(rows);
      const avgArm = rows.reduce((a, r) => a + r.arm, 0) / rows.length;
      const n = numbers(r1(t.cg), [r1(avgArm), r1(t.cg + 2.4), r1(t.cg - 1.8), r1(t.moment / PLANE.maxWeight)], (v) => fmt(v, 1) + ' in');
      if (n.wrong.length < 3) continue;
      const shown = rows.map((r) => ({ ...r, moment: moment(r.weight, r.arm) }));
      return choose(item, { q: 'Work out the loaded CG from the table.', ...n,
        scene: { view: 'table', rows: [...shown, { item: 'Total', weight: t.weight, moment: t.moment, total: true }], foot: 'CG = total moment ÷ total weight' },
        detail: `CG = ${fmt(t.moment)} ÷ ${fmt(t.weight)} = ${fmt(r1(t.cg), 1)} in.` }, rng);
    }
  },
  limits: (item, rng) => {
    const want = pick(rng, ['within', 'over', 'aft']);
    for (let tries = 0; ; tries++) {
      let front, rear, gal, bag;
      if (want === 'within') { front = int(rng, 300, 380, 10); rear = int(rng, 0, 200, 10); gal = int(rng, 24, 40, 2); bag = int(rng, 0, 60, 10); }
      else if (want === 'over') { front = int(rng, 360, 420, 10); rear = int(rng, 300, 380, 10); gal = int(rng, 34, 40, 2); bag = int(rng, 40, 120, 10); }
      else { front = int(rng, 160, 200, 10); rear = int(rng, 320, 400, 10); gal = int(rng, 8, 14, 2); bag = int(rng, 100, 120, 10); }
      const rows = [
        { item: 'Empty airplane', weight: PLANE.emptyWeight, arm: PLANE.emptyArm }, { item: 'Front seats', weight: front, arm: PLANE.stations.front },
        { item: 'Rear seats', weight: rear, arm: PLANE.stations.rear }, { item: `Fuel (${gal} gal)`, weight: gal * 6, arm: PLANE.stations.fuel },
        { item: 'Baggage', weight: bag, arm: PLANE.stations.baggage }
      ].filter((r) => r.weight > 0);
      const t = loaded(rows);
      const v = limitsVerdict(t);
      if (v !== want && tries < 50) continue;
      const LABEL = { within: 'Within limits', over: 'Over the maximum weight', aft: 'CG behind the aft limit', fwd: 'CG ahead of the forward limit' };
      return choose(item, { q: `Maximum weight ${fmt(PLANE.maxWeight)} lb; CG limits ${fmt(PLANE.cgFwd, 1)} to ${fmt(PLANE.cgAft, 1)} in. This loading is:`, right: LABEL[v], wrong: Object.values(LABEL),
        scene: { view: 'table', rows: [{ item: 'Total weight', weight: t.weight }, { item: 'Total moment', moment: t.moment }, { item: 'CG', arm: r1(t.cg) }], foot: 'Check the weight first, then the CG.' },
        detail: `${fmt(t.weight)} lb, CG ${fmt(r1(t.cg), 1)} in: ${LABEL[v].toLowerCase()}.` }, rng);
    }
  },
  usefulcalc: (item, rng) => {
    const useful = PLANE.maxWeight - PLANE.emptyWeight;
    const people = int(rng, 300, 600, 10);
    const bags = int(rng, 0, 120, 10);
    let left = useful - people - bags;
    left -= left % 6;
    if (left === bags || left === useful - bags - left) left -= 6; // never equal to a number in the question
    const adjPeople = useful - bags - left; // keep the fuel a whole number of gallons
    const gal = left / 6;
    if (rng() < 0.5) {
      const n = numbers(left, [left + 60, useful - adjPeople, left - 120, PLANE.maxWeight - adjPeople - bags], (v) => fmt(v) + ' lb');
      return choose(item, { q: `Useful load ${fmt(useful)} lb. People ${fmt(adjPeople)} lb, baggage ${fmt(bags)} lb. How many pounds are left for fuel?`, ...n, scene: usefulScene(useful, adjPeople, bags) }, rng);
    }
    const n = numbers(gal, [left, Math.round(left / 7.5), gal + 10, Math.round(gal / 2)], (v) => fmt(v) + ' gallons');
    return choose(item, { q: `Useful load ${fmt(useful)} lb. People ${fmt(adjPeople)} lb, baggage ${fmt(bags)} lb. By weight, how many gallons of avgas can you add?`, ...n, scene: usefulScene(useful, adjPeople, bags) }, rng);
  },
  shift: (item, rng) => {
    for (;;) {
      const total = int(rng, 1900, 2400, 50), w = int(rng, 20, 120, 10);
      const { front: F, rear: Rr, baggage: B } = ST;
      const [from, to] = pick(rng, [[B, F], [F, B], [Rr, F], [F, Rr], [B, Rr], [Rr, B]]);
      const d = r1(cgShift(w, Math.abs(to - from), total));
      const dir = to > from ? 'aft' : 'forward', other = dir === 'aft' ? 'forward' : 'aft';
      const opts = [`${fmt(d, 1)} in ${dir}`, `${fmt(d, 1)} in ${other}`, `${fmt(r1(d * 2), 1)} in ${dir}`, `${fmt(r1(w * Math.abs(to - from) / PLANE.maxWeight + 0.3), 1)} in ${dir}`];
      if (d < 0.3 || new Set(opts).size < 4) continue;
      return choose(item, { q: `The airplane weighs ${fmt(total)} lb. You move ${w} lb from station ${from} to station ${to}. How does the CG move?`, right: opts[0], wrong: opts.slice(1),
        scene: { view: 'profile', items: [{ arm: from, label: `${w} lb`, hl: true }, { arm: to, label: `station ${to}` }], arrow: { from, to } },
        detail: `${w} × ${Math.abs(to - from)} ÷ ${fmt(total)} = ${fmt(d, 1)} in, ${dir}.` }, rng);
    }
  }
};

export function makePrompt(itemId, rng) {
  const item = BY_ID.get(itemId);
  if (!item) throw new Error('unknown item ' + itemId);
  if (item.group === 'terms') return termPrompt(item, rng);
  if (item.group === 'weights') return WEIGHTS[itemId](item, rng);
  if (item.group === 'balance') return BALANCE[itemId](item, rng);
  return MATH[itemId](item, rng);
}

const GROUP_IDS = ['terms', 'weights', 'balance', 'math'];
const POOLS = Object.fromEntries(GROUP_IDS.map((g) => [g, ITEMS.filter((i) => i.group === g).map((i) => i.id)]));

export const course = {
  id: 'weight',
  kind: 'visual',
  title: 'Weight and balance',
  summary: 'Datum, arm, moment and CG; empty weight and useful load; what too much weight or a CG too far forward or aft does; and the arithmetic: fuel weight, moments, the loaded CG, limits, fuel by weight and weight shift. The side view is the 3D trainer; its arms are example numbers for this trainer, not real figures, and every weight is fictional. Use your own airplane\'s flight manual for real loading.',
  items: ITEMS,
  pools: { ...POOLS, all: ITEMS.map((i) => i.id), worked: ['cgcalc'] },
  startSet: { terms: 3, weights: 2, balance: 2, math: 2 },
  levels: [
    { id: 'terms', title: 'Terms', pool: 'terms', single: true, make: (ctx) => makePrompt(ctx.pick('terms').id, ctx.rng) },
    { id: 'weights', title: 'Weights', pool: 'weights', single: true, make: (ctx) => makePrompt(ctx.pick('weights').id, ctx.rng) },
    { id: 'balance', title: 'Balance', pool: 'balance', single: true, make: (ctx) => makePrompt(ctx.pick('balance').id, ctx.rng) },
    { id: 'math', title: 'Work it out', pool: 'math', single: true, make: (ctx) => makePrompt(ctx.pick('math').id, ctx.rng) },
    workedLevel({ cgcalc: (rng) => cgProblem(rng, PLANE) }, { title: 'Worked examples: loaded CG' })
  ],
  autoLevel(cards, rng) { return this.levels[Math.floor(rng() * this.levels.length)]; },
  itemById: (id) => BY_ID.get(id) || null,
  gridLabel: (item) => ({ big: item.short, small: item.label }),
  intro(itemId) { const i = BY_ID.get(itemId); return { title: i.title, text: i.text, scene: i.scene, answer: i.answer }; },
  renderScene(container, scene, { size = 280, thumb = false } = {}) {
    container.innerHTML = '';
    if (!scene) return;
    const px = thumb ? Math.min(size, 140) : Math.round(size * 1.15);
    // The side view: the 3D trainer with the stations drawn on it (plain strip without WebGL).
    if (scene.view === 'profile' && !thumb) {
      const W = Math.round(px), H = Math.round(px * 0.7);
      if (planeComposite(container, { width: W, height: H, planes: [{ spec: PROFILE_VIEW, rect: [0, 0, W, H] }], fg: profileSvg(scene, px, { overlay: true }), label: 'Side view of the trainer over an inch scale' })) return;
    }
    container.innerHTML = sceneHtml(scene, px);
  },
  keysLine: 'Choices: 1-4 · ?: show the answer · Esc: pause · a calculator is fine for the arithmetic',
  sources: [
    { title: "Pilot's Handbook of Aeronautical Knowledge, FAA-H-8083-25C: Chapter 10 Weight and Balance (effects of weight, balance and CG, terms, standard weights, computational method, weight shifting). The B revision teaches the same.", url: 'https://www.faa.gov/regulations_policies/handbooks_manuals/aviation/phak' },
    { title: 'Aircraft Weight and Balance Handbook, FAA-H-8083-1B (with its 2025 addendum): Chapter 1 Weight and Balance Control, Chapter 2 Weight and Balance Theory and Documentation', url: 'https://www.faa.gov/regulations_policies/handbooks_manuals/aviation' }
  ]
};

export default course;
