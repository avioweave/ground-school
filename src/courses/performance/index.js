// Performance and density altitude: the standard atmosphere, pressure and
// density altitude, what weight, wind, slope and surface do to takeoff and
// landing, and reading performance charts for a FICTIONAL training airplane
// (November 123AB). Facts from the FAA Pilot's Handbook of Aeronautical
// Knowledge (FAA-H-8083-25C, chapter 11), the Aviation Weather Handbook
// (FAA-H-8083-28B, section 8.4.1.5 and Table 4-2) and the FAA density altitude
// pamphlet FAA-P-8740-2. The airplane's numbers are made up (./model.js) and
// every chart says it is not for flight planning.

import * as M from './model.js';
import { tableSvg, daChartSvg, climbChartSvg, windChartSvg, runwaySvg, runwayLayers, atmosphereSvg, cardsSvg } from './draw.js';
import { planeComposite } from '../../lib/plane3d.js';

const pick = (rng, list) => list[Math.floor(rng() * list.length)];
const shuffle = (rng, list) => { const a = list.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const uniq = (a) => [...new Set(a)];
const fmt = (n) => Math.round(n).toLocaleString('en-US');
const ft = (n) => `${fmt(n)} ft`;

// ---------------- items ----------------
const I = (id, short, label, group, title, text, scene, answer) => ({ id, short, label, group, title, text, scene, answer });
export const ITEMS = [
  // The standard atmosphere and pressure altitude
  I('isa', 'ISA', 'Standard sea level', 'atmos', 'The standard atmosphere at sea level',
    'Performance charts are built on a standard atmosphere. At sea level it is 15 °C (59 °F) with a pressure of 29.92 inches of mercury (1013.2 hPa).', { d: 'atmos' }, '15 °C and 29.92 inHg'),
  I('lapse-t', '2°', 'Temperature lapse', 'atmos', 'Standard temperature drops 2 °C per 1,000 ft',
    'In the standard atmosphere the temperature falls about 2 °C (3.5 °F) for every 1,000 ft you climb. Standard temperature at an altitude = 15 °C − 2 °C × (thousands of feet).', { d: 'atmos' }, '15 − 2 × thousands of feet'),
  I('lapse-p', '1"', 'Pressure lapse', 'atmos', 'Pressure drops about 1 inch per 1,000 ft',
    'In the lower atmosphere the pressure falls about 1 inch of mercury for every 1,000 ft of climb. That is why an altimeter setting 1 inch lower than 29.92 puts pressure altitude about 1,000 ft above the field.', { d: 'atmos' }, 'About 1 inHg per 1,000 ft'),
  I('pa-def', 'PA', 'Pressure altitude', 'atmos', 'Pressure altitude: set 29.92 and read',
    'Pressure altitude is the height above the standard datum plane, where the pressure is 29.92 inHg. Set the altimeter to 29.92 and it shows pressure altitude. It is the starting point for every performance chart.', { d: 'cards', cards: [{ big: '29.92', small: 'in the altimeter\nwindow' }, { big: 'READ', small: 'the altimeter' }, { big: '= PA', small: 'pressure\naltitude' }] }, 'The altimeter reading with 29.92 set'),
  I('pa-calc', 'PA+', 'Finding pressure altitude', 'atmos', 'Pressure altitude from the altimeter setting',
    'Without touching the altimeter: pressure altitude ≈ field elevation + (29.92 − altimeter setting) × 1,000 ft. A low setting (below 29.92) adds; a high setting subtracts. Example: field 1,200 ft, setting 29.72: 1,200 + 0.20 × 1,000 = 1,400 ft.', { d: 'cards', cards: [{ big: 'ELEV', small: 'field\nelevation' }, { big: '+', small: '(29.92 − setting)\n× 1,000' }, { big: 'PA', small: 'pressure\naltitude' }] }, 'Elevation + (29.92 − setting) × 1,000'),
  // Density altitude
  I('da-def', 'DA', 'Density altitude', 'da', 'Density altitude: how high the airplane feels',
    'Density altitude is pressure altitude corrected for nonstandard temperature: the altitude in the standard atmosphere that has the same air density. The airplane performs as if it were at its density altitude, wherever it really is.', { d: 'da', mark: { pa: 4000, t: 30 } }, 'Pressure altitude corrected for nonstandard temperature'),
  I('da-hhh', 'HHH', 'High, hot, humid', 'da', 'High, hot and humid: high density altitude',
    'High elevation, low pressure, high temperature and high humidity all thin the air and raise density altitude. Cold, dry, high-pressure air at a low field gives a low density altitude and better performance. Temperature has the biggest day-to-day effect.', { d: 'cards', cards: [{ big: 'HIGH', small: 'elevation' }, { big: 'HOT', small: 'temperature' }, { big: 'WET', small: 'humidity' }], figure: 'performance-hot-high-airport' }, 'High, hot and humid'),
  I('da-chart', 'CHRT', 'Density altitude chart', 'da', 'Reading the density altitude chart',
    'Find the outside air temperature along the bottom, go up to the line for your pressure altitude, then go left to read density altitude. Where a pressure-altitude line crosses the dashed standard-temperature line, density altitude equals pressure altitude.', { d: 'da', mark: { pa: 6000, t: 25 } }, 'OAT up to the pressure-altitude line, then across'),
  I('da-rule', '120', 'Rule of thumb', 'da', 'About 120 ft per degree above standard',
    'A quick estimate: density altitude ≈ pressure altitude + 120 ft × (OAT − standard temperature in °C). It comes from the same standard-atmosphere math as the chart and reads a little high at altitude; use the chart or a flight computer when it matters.', { d: 'cards', cards: [{ big: 'PA', small: 'pressure\naltitude' }, { big: '+120', small: 'ft per °C\nabove standard' }, { big: 'DA', small: 'density\naltitude' }] }, 'PA + 120 ft × (OAT − standard)'),
  I('da-effect', 'EFF', 'Effects of high DA', 'da', 'What high density altitude does',
    'Thin air means less engine power, less propeller thrust and less lift. Expect a longer takeoff run, a lower rate of climb, a higher true airspeed (and groundspeed) on approach and a longer landing roll.', { d: 'cards', cards: [{ big: 'TO↑', small: 'longer\ntakeoff' }, { big: 'ROC↓', small: 'less\nclimb' }, { big: 'TAS↑', small: 'faster true\nairspeed' }, { big: 'LDG↑', small: 'longer\nlanding' }] }, 'Longer takeoff and landing, less climb'),
  I('da-ias', 'IAS', 'Same indicated airspeed', 'da', 'Same indicated airspeeds, faster true airspeed',
    'You cannot see density altitude on the airspeed indicator. The airplane lifts off, climbs and lands at the same indicated airspeeds, but at those speeds the true airspeed and groundspeed are higher, so it needs more runway.', { d: 'cards', cards: [{ big: 'IAS', small: 'same as\nalways' }, { big: 'TAS↑', small: 'higher' }, { big: 'GS↑', small: 'more runway' }] }, 'Same indicated, higher true airspeed'),
  I('humid', 'WET', 'Humidity', 'da', 'Humid air is less dense',
    'Water vapor is lighter than dry air, so humid air is less dense. Humidity is usually left out of density altitude charts; the FAA density altitude pamphlet suggests adding 10 percent to the computed takeoff distance when humidity is high.', { d: 'cards', cards: [{ big: 'H₂O', small: 'lighter\nthan air' }, { big: '+10%', small: 'takeoff\ndistance' }] }, 'Add 10 percent to takeoff distance'),
  // What changes takeoff and landing
  I('weight', 'WT', 'Weight', 'factors', 'Heavier: much longer takeoff',
    'More weight needs more speed to lift off and accelerates more slowly. A 10 percent heavier airplane needs about 5 percent more takeoff speed and at least 21 percent more takeoff distance. More landing weight means a faster landing speed and a longer landing.', { d: 'cards', cards: [{ big: '+10%', small: 'weight' }, { big: '+5%', small: 'lift-off\nspeed' }, { big: '+21%', small: 'takeoff\ndistance' }] }, '+10% weight, at least +21% distance'),
  I('headwind', 'HEAD', 'Headwind', 'factors', 'A headwind shortens the takeoff',
    'Into the wind, the airplane reaches lift-off airspeed at a lower groundspeed. A headwind of 10 percent of the takeoff airspeed cuts the takeoff distance about 19 percent; a headwind of half the takeoff speed cuts it about 75 percent.', { d: 'cards', cards: [{ big: '10%', small: 'headwind of\ntakeoff speed' }, { big: '−19%', small: 'takeoff\ndistance' }] }, 'About 19 percent shorter'),
  I('tailwind', 'TAIL', 'Tailwind', 'factors', 'A tailwind lengthens takeoff and landing',
    'With a tailwind the airplane needs a higher groundspeed to reach lift-off airspeed. A tailwind of 10 percent of the takeoff airspeed adds about 21 percent to the takeoff distance, and a 10-knot tailwind adds about 21 percent to the landing distance.', { d: 'cards', cards: [{ big: '10%', small: 'tailwind of\ntakeoff speed' }, { big: '+21%', small: 'takeoff\ndistance' }] }, 'About 21 percent longer'),
  I('speed', 'FAST', 'Extra speed', 'factors', 'Too fast costs runway',
    'Takeoff distance grows with the square of the takeoff speed: 10 percent extra speed means about 21 percent more distance. Landing 10 percent fast adds about 20 percent to the landing distance and raises the risk of hydroplaning.', { d: 'cards', cards: [{ big: '+10%', small: 'speed' }, { big: '+21%', small: 'takeoff\ndistance' }, { big: '+20%', small: 'landing\ndistance' }] }, '+10% speed, about +21% takeoff distance'),
  I('slope', 'SLP', 'Runway slope', 'factors', 'Uphill takeoff is longer',
    'An upsloping runway slows the acceleration, so the takeoff run is longer; landing uphill usually shortens the roll. A downsloping runway helps the takeoff and lengthens the landing. Slope (gradient) is listed in the Chart Supplement.', { d: 'runway', kind: 'up' }, 'Uphill: longer takeoff, shorter landing'),
  I('surface', 'GRSS', 'Runway surface', 'factors', 'Grass, mud and snow add takeoff distance',
    'Charts assume a paved, level, smooth, dry runway. Any surface that is not hard and smooth (grass, gravel, mud, snow, standing water) makes the takeoff roll longer; wet or icy runways also weaken braking.', { d: 'runway', kind: 'grass' }, 'Longer takeoff roll'),
  I('hydro', '9√P', 'Hydroplaning speed', 'factors', 'Hydroplaning starts at 9 × √(tire pressure)',
    'On a wet runway the tires can ride on a film of water and stop braking and steering. The minimum hydroplaning speed in knots is about 9 times the square root of the main tire pressure in psi: 36 psi → 9 × 6 = 54 knots. Once started it can continue to lower speeds.', { d: 'cards', cards: [{ big: '36', small: 'psi' }, { big: '√ = 6', small: 'square root' }, { big: '54 kt', small: '9 × 6' }] }, '9 × √psi knots'),
  I('xdemo', 'XW', 'Demonstrated crosswind', 'factors', 'Maximum demonstrated crosswind',
    'Airplanes are tested in a 90-degree crosswind of at least 0.2 times the power-off, gear-and-flaps-down stall speed (VS0): stall speed 45 knots → a 9-knot crosswind. The demonstrated crosswind component is in the flight manual; it is a tested value, not a hard limit.', { d: 'cards', cards: [{ big: '0.2', small: '× VS0' }, { big: '45', small: 'knot stall\nspeed' }, { big: '9 kt', small: 'crosswind' }] }, '0.2 × VS0'),
  // Reading charts (fictional airplane)
  I('to-roll', 'ROLL', 'Takeoff table: ground roll', 'charts', 'Reading a takeoff table',
    'Find the row for the pressure altitude and the column for the temperature; the box where they meet is the distance. This table is the ground roll only, for a FICTIONAL airplane: not for flight planning.', { d: 'table', kind: 'to-roll' }, 'Row = pressure altitude, column = temperature'),
  I('to-total', '50FT', 'Takeoff table: over 50 ft', 'charts', 'Ground roll vs total over 50 ft',
    'Takeoff charts usually give two numbers: the ground roll, and the total distance to clear a 50-foot obstacle. The total is the one to compare with the runway when there are trees or wires at the end. Fictional table.', { d: 'table', kind: 'to-total' }, 'Total distance to clear 50 ft'),
  I('interp', '½', 'Between the columns', 'charts', 'Interpolating between two columns',
    'When the temperature falls between two columns, take the same fraction of the way between the two numbers: at 25 °C, halfway between the 20 °C and 30 °C values. Same for altitude between rows.', { d: 'table', kind: 'to-roll' }, 'Halfway between for a halfway temperature'),
  I('to-wind', 'WIND', 'Wind note', 'charts', 'Correcting the table for wind',
    'Tables assume no wind; the notes say how to correct. On this fictional chart: subtract 10 percent for each 10 knots of headwind, add 10 percent for each 2 knots of tailwind. A tailwind costs far more than the same headwind saves.', { d: 'table', kind: 'to-total' }, 'Headwind subtracts, tailwind adds more'),
  I('ldg', 'LDG', 'Landing table', 'charts', 'Reading a landing table',
    'A landing table works like the takeoff table: pressure altitude row, temperature column. It gives the ground roll or the total distance from 50 ft above the runway. Fictional table.', { d: 'table', kind: 'ldg-total' }, 'Row and column, like takeoff'),
  I('xwind', 'XWND', 'Crosswind component', 'charts', 'Crosswind component from the chart',
    'Find the angle between the wind and the runway on the radial lines and the wind speed on the arcs. From that point go straight down to read the crosswind, and straight across to read the headwind. Wind 30° off at 20 knots: crosswind 10, headwind about 17.', { d: 'wind', mark: { angle: 30, speed: 20 } }, 'Down for crosswind, across for headwind'),
  I('hwind', 'HWND', 'Headwind component', 'charts', 'Headwind component from the chart',
    'The headwind component is the part of the wind straight down the runway. At small angles it is nearly the whole wind; at 90° it is zero. Wind 60° off at 20 knots: headwind 10, crosswind about 17.', { d: 'wind', mark: { angle: 60, speed: 20 } }, 'Across to the headwind scale'),
  I('climb', 'ROC', 'Climb chart', 'charts', 'Reading a climb chart',
    'Find the pressure altitude along the bottom, go up to the line for the temperature, then left to read the rate of climb. Higher and hotter means a lower rate of climb. Fictional chart.', { d: 'climb' }, 'Altitude up to the temperature line, then across')
];
// One plain line on why, shown after a miss (the item texts' sources: PHAK FAA-H-8083-25C chapter 11, FAA-P-8740-2).
const WHY = {
  "isa": "The standard atmosphere at sea level is 15 °C and 29.92 inHg; performance charts are built on it.",
  "lapse-p": "Low in the atmosphere pressure falls about 1 inch of mercury for each 1,000 ft of climb.",
  "pa-def": "Pressure altitude is what the altimeter reads with 29.92 set: height above the standard datum plane.",
  "da-def": "Density altitude is pressure altitude corrected for nonstandard temperature; the airplane performs as if there.",
  "da-hhh": "High elevation, heat and humidity all thin the air, so density altitude goes up and performance down.",
  "da-effect": "Thin air means less power, thrust and lift: longer takeoff and landing, weaker climb.",
  "da-ias": "You fly the same indicated airspeeds, but true airspeed and groundspeed are higher, so you need more runway.",
  "humid": "Humid air is less dense; the FAA pamphlet suggests adding 10 percent to the takeoff distance.",
  "weight": "A heavier airplane needs more speed and accelerates slower: +10% weight, at least +21% takeoff distance.",
  "headwind": "A headwind means lift-off airspeed comes at a lower groundspeed, so the run is shorter.",
  "tailwind": "A tailwind means lift-off airspeed needs a higher groundspeed, so the run is much longer.",
  "speed": "Distance grows with the square of speed: 1.1 × 1.1 = 1.21, about 21 percent more.",
  "surface": "Charts assume a paved, level, dry runway; grass, gravel, mud, snow or water all lengthen the roll."
};
for (const it of ITEMS) if (WHY[it.id]) it.why = WHY[it.id];
const BY_ID = new Map(ITEMS.map((i) => [i.id, i]));

// ---------------- prompts ----------------
function choose(item, { q, right, wrong, scene = null, detail = item.text, why = detail && detail.length <= 120 ? detail : item.why, hint }, rng) {
  const opts = shuffle(rng, uniq([right, ...shuffle(rng, uniq(wrong).filter((w) => w !== right))]).slice(0, 4));
  const ans = opts.indexOf(right);
  return { label: item.label, items: [item.id], question: q, hint: hint || `Press 1-${opts.length}.`, scene,
    answer: { type: 'choose', options: opts.map((o) => ({ label: o })) }, text: right, solution: ans,
    why, check: (i) => ({ correct: Number(i) === ans, expected: right, detail }) };
}
const cases = (rng, list) => pick(rng, list);
/** Numeric options: wrong values that differ from the right one by at least `gap`. */
const spread = (right, cands, gap) => uniq(cands.filter((c) => Math.abs(c - right) >= gap));
const paLabel = (pa) => (pa ? `${fmt(pa)} ft` : '0 ft (sea level)');
const TBL = { 'to-roll': M.takeoffRoll, 'to-total': M.takeoffTotal, 'ldg-roll': M.landingRoll, 'ldg-total': M.landingTotal };

function tableQ(item, rng, kind, ask) {
  const pa = pick(rng, M.PA_ROWS), t = pick(rng, M.TEMP_COLS);
  const v = TBL[kind](pa, t);
  const r = M.PA_ROWS.indexOf(pa), c = M.TEMP_COLS.indexOf(t);
  const near = [];
  for (const [dr, dc] of [[0, 1], [0, -1], [1, 0], [-1, 0], [1, 1], [-1, -1], [2, 0], [0, 2], [-2, 0], [0, -2]]) {
    const rr = r + dr, cc = c + dc;
    if (rr >= 0 && rr < M.PA_ROWS.length && cc >= 0 && cc < M.TEMP_COLS.length) near.push(TBL[kind](M.PA_ROWS[rr], M.TEMP_COLS[cc]));
  }
  const other = { 'to-roll': 'to-total', 'to-total': 'to-roll', 'ldg-roll': 'ldg-total', 'ldg-total': 'ldg-roll' }[kind];
  const wrong = spread(v, [TBL[other](pa, t), ...near], 20).map(ft);
  return choose(item, { q: `Pressure altitude ${paLabel(pa)}, ${t} °C, no wind. ${ask}`, right: ft(v), wrong, scene: { d: 'table', kind },
    detail: `Row ${paLabel(pa)}, column ${t} °C: ${ft(v)}.` }, rng);
}

export const MAKERS = {
  isa: (item, rng) => choose(item, { q: 'What are the temperature and pressure of the standard atmosphere at sea level?', right: '15 °C and 29.92 inHg',
    wrong: ['0 °C and 29.92 inHg', '15 °C and 30.00 inHg', '20 °C and 28.92 inHg', '59 °C and 29.92 inHg'], scene: { d: 'atmos', hide: true } }, rng),
  'lapse-t': (item, rng) => {
    const k = pick(rng, [3, 4, 5, 6, 7, 8]);
    const std = 15 - 2 * k;
    return choose(item, { q: `What is the standard temperature at ${fmt(k * 1000)} ft?`, right: `${std} °C`,
      wrong: [`${15 - k} °C`, `${15 + 2 * k} °C`, `${15 - 3 * k} °C`, '15 °C'].filter((w) => w !== `${std} °C`), detail: `15 − 2 × ${k} = ${std} °C.` }, rng);
  },
  'lapse-p': (item, rng) => choose(item, cases(rng, [
    { q: 'In the lower atmosphere, about how fast does pressure drop as you climb?', right: 'About 1 inHg per 1,000 ft', wrong: ['About 1 inHg per 100 ft', 'About 0.1 inHg per 10,000 ft', 'It does not change'] },
    { q: 'Climbing from sea level to about 1,000 ft in standard air, what does the pressure become?', right: 'About 28.9 inHg', wrong: ['About 29.8 inHg', 'About 30.9 inHg', 'About 19.9 inHg'] }
  ]), rng),
  'pa-def': (item, rng) => choose(item, cases(rng, [
    { q: 'How do you read pressure altitude in the airplane?', right: 'Set 29.92 in the altimeter and read it', wrong: ['Set the local altimeter setting and read it', 'Read the field elevation from the chart', 'Add the temperature to the altimeter reading'] },
    { q: 'Pressure altitude is the height above what?', right: 'The level where pressure is 29.92 inHg', wrong: ['Mean sea level', 'The ground below', 'The highest obstacle nearby'] }
  ]), rng),
  'pa-calc': (item, rng) => {
    const elev = pick(rng, [0, 500, 1200, 2400, 3800, 5300]);
    const setting = pick(rng, [29.42, 29.62, 29.72, 30.12, 30.22, 30.42]);
    const pa = M.pressureAltitudeRule(elev, setting);
    const corr = Math.round((29.92 - setting) * 1000);
    const wrong = spread(pa, [elev - corr, elev, elev + corr * 10, elev + 1000], 60).map(ft);
    return choose(item, { q: `Field elevation ${ft(elev)}, altimeter setting ${setting.toFixed(2)}. About what is the pressure altitude?`, right: ft(pa), wrong,
      detail: `${fmt(elev)} + (29.92 − ${setting.toFixed(2)}) × 1,000 = ${fmt(elev)} ${corr >= 0 ? '+' : '−'} ${fmt(Math.abs(corr))} = ${ft(pa)}.` }, rng);
  },
  'da-def': (item, rng) => choose(item, cases(rng, [
    { q: 'What is density altitude?', right: 'Pressure altitude corrected for nonstandard temperature', wrong: ['Altitude above the ground', 'Indicated altitude corrected for wind', 'True altitude minus field elevation'] },
    { q: 'An airport at 500 ft has a density altitude of 5,000 ft today. How will the airplane perform?', right: 'As if the airport were at 5,000 ft', wrong: ['As if it were at 500 ft', 'As if it were at 2,750 ft', 'Better than usual'] }
  ]), rng),
  'da-hhh': (item, rng) => choose(item, cases(rng, [
    { q: 'Which day gives the highest density altitude?', right: 'A hot, humid afternoon at a high airport', wrong: ['A cold, dry morning at a sea-level airport', 'A cold, humid morning at a sea-level airport', 'A cool, dry evening at a low airport with high pressure'] },
    { q: 'Which change lowers density altitude?', right: 'Colder air', wrong: ['Warmer air', 'More humid air', 'Lower air pressure'] }
  ]), rng),
  'da-chart': (item, rng) => {
    const pa = pick(rng, [0, 2000, 4000, 6000, 8000]), t = pick(rng, [-10, 0, 10, 20, 30, 40]);
    const da = Math.round(M.densityAltitude(pa, t) / 100) * 100;
    const wrong = spread(da, [pa, da + 2000, da - 2000, da + 4000, Math.round(M.densityAltitude(pa + 4000, t) / 100) * 100], 1000).map(ft);
    return choose(item, { q: `Pressure altitude ${paLabel(pa)}, outside air ${t} °C. About what is the density altitude?`, right: ft(da), wrong, scene: { d: 'da' },
      detail: `From the chart: about ${ft(da)} (the standard-atmosphere math gives ${ft(M.densityAltitude(pa, t))}).` }, rng);
  },
  'da-rule': (item, rng) => {
    const pa = pick(rng, [0, 1000, 2000, 3000, 4000, 5000]);
    const std = M.stdTempRule(pa);
    const t = std + pick(rng, [10, 15, 20, 25]);
    const da = Math.round(M.densityAltitudeRule(pa, t) / 100) * 100;
    const wrong = spread(da, [pa, pa + 12 * (t - std), pa + 1200 * (t - std) / 10 + 3000, pa - 120 * (t - std), pa + 120 * t].map((x) => Math.round(x / 100) * 100), 500).map(ft);
    return choose(item, { q: `Pressure altitude ${paLabel(pa)}, outside air ${t} °C. Using the 120-ft rule, about what is the density altitude?`, right: ft(da), wrong,
      detail: `Standard at ${paLabel(pa)} is ${std} °C; ${t - std} °C above × 120 ft = ${fmt(120 * (t - std))} ft; ${fmt(pa)} + ${fmt(120 * (t - std))} ≈ ${ft(da)}.` }, rng);
  },
  'da-effect': (item, rng) => choose(item, cases(rng, [
    { q: 'Density altitude is high today. What should you expect?', right: 'A longer takeoff run and a lower rate of climb', wrong: ['A shorter takeoff run', 'A higher rate of climb', 'No change if the runway is paved'] },
    { q: 'Why does an airplane climb poorly at a high density altitude?', right: 'Less engine power, less propeller thrust and less lift', wrong: ['The airplane weighs more in thin air', 'The airspeed indicator reads too high', 'There is more drag in thin air'] }
  ]), rng),
  'da-ias': (item, rng) => choose(item, cases(rng, [
    { q: 'At a high density altitude airport, what indicated airspeed do you use to lift off?', right: 'The usual one from the flight manual', wrong: ['A higher one, by the density altitude', 'A lower one, because the air is thin', 'Whatever the groundspeed shows'] },
    { q: 'Landing at a high density altitude at the normal indicated airspeed, the groundspeed is:', right: 'Higher than usual', wrong: ['Lower than usual', 'The same as usual', 'Zero, if there is a headwind'] }
  ]), rng),
  humid: (item, rng) => choose(item, cases(rng, [
    { q: 'Compared with dry air at the same temperature and pressure, humid air is:', right: 'Less dense', wrong: ['More dense', 'Exactly as dense', 'Denser only in the morning'] },
    { q: 'The FAA density altitude pamphlet: when humidity is high, how much should you add to the computed takeoff distance?', right: '10 percent', wrong: ['1 percent', '50 percent', 'Nothing'] }
  ]), rng),
  weight: (item, rng) => choose(item, cases(rng, [
    { q: 'The airplane is 10 percent heavier than the chart weight. About how much longer is the takeoff distance?', right: 'At least 21 percent longer', wrong: ['About 5 percent longer', 'About 10 percent longer', 'No change'] },
    { q: 'A heavier airplane lifts off at:', right: 'A higher speed', wrong: ['A lower speed', 'The same speed', 'Any speed; weight does not matter'] }
  ]), rng),
  headwind: (item, rng) => choose(item, cases(rng, [
    { q: 'A headwind equal to 10 percent of the takeoff airspeed changes the takeoff distance by about:', right: '19 percent shorter', wrong: ['10 percent shorter', '21 percent longer', 'No change'] },
    { q: 'Why does a headwind shorten the takeoff?', right: 'Lift-off airspeed is reached at a lower groundspeed', wrong: ['The engine makes more power into the wind', 'The airplane is lighter into the wind', 'It does not shorten the takeoff'] }
  ]), rng),
  tailwind: (item, rng) => choose(item, cases(rng, [
    { q: 'A tailwind equal to 10 percent of the takeoff airspeed changes the takeoff distance by about:', right: '21 percent longer', wrong: ['10 percent longer', '19 percent shorter', 'No change'] },
    { q: 'About how much does a 10-knot tailwind add to the landing distance?', right: 'About 21 percent', wrong: ['About 2 percent', 'About 50 percent', 'Nothing'] }
  ]), rng),
  speed: (item, rng) => choose(item, { q: 'Lifting off 10 percent faster than the recommended speed adds about how much takeoff distance?', right: 'About 21 percent',
    wrong: ['About 5 percent', 'About 10 percent', 'Nothing; faster is shorter'] }, rng),
  slope: (item, rng) => {
    const up = rng() < 0.5;
    return choose(item, { q: `The runway slopes ${up ? 'up' : 'down'} in the takeoff direction. What does that do to the takeoff run?`, right: up ? 'Makes it longer' : 'Makes it shorter',
      wrong: [up ? 'Makes it shorter' : 'Makes it longer', 'Nothing', 'Only changes the landing'], scene: { d: 'runway', kind: up ? 'up' : 'down' },
      detail: up ? 'Uphill slows the acceleration: a longer takeoff run (but a shorter landing roll).' : 'Downhill helps the acceleration: a shorter takeoff run (but a longer landing roll).' }, rng);
  },
  surface: (item, rng) => choose(item, { q: 'The chart assumes a paved, dry runway. Today the runway is grass. What happens to the takeoff roll?', right: 'It is longer',
    wrong: ['It is shorter', 'It is the same', 'It depends only on the wind'], scene: { d: 'runway', kind: 'grass' } }, rng),
  hydro: (item, rng) => {
    const c = pick(rng, [{ psi: 36, s: 6 }, { psi: 49, s: 7 }, { psi: 64, s: 8 }, { psi: 25, s: 5 }, { psi: 81, s: 9 }]);
    const v = Math.round(M.hydroplaneSpeed(c.psi));
    return choose(item, { q: `Main tire pressure ${c.psi} psi. About at what speed can dynamic hydroplaning begin?`, right: `${v} knots`,
      wrong: [`${c.psi} knots`, `${9 * c.psi} knots`, `${v + 27} knots`, `${c.s * 2} knots`].filter((w) => w !== `${v} knots`), detail: `9 × √${c.psi} = 9 × ${c.s} = ${v} knots.` }, rng);
  },
  xdemo: (item, rng) => {
    const vs0 = pick(rng, [40, 45, 50, 55, 60]);
    const v = Math.round(0.2 * vs0);
    return choose(item, { q: `An airplane's power-off stall speed with gear and flaps down is ${vs0} knots. In certification it must be safe in a 90° crosswind of at least:`, right: `${v} knots`,
      wrong: [`${vs0} knots`, `${Math.round(vs0 / 2)} knots`, `${v * 3} knots`, `${Math.round(vs0 * 0.1)} knots`].filter((w) => w !== `${v} knots`), detail: `0.2 × ${vs0} = ${v} knots.` }, rng);
  },
  'to-roll': (item, rng) => tableQ(item, rng, 'to-roll', 'What is the ground roll?'),
  'to-total': (item, rng) => tableQ(item, rng, 'to-total', 'What is the total distance to clear a 50-ft obstacle?'),
  ldg: (item, rng) => tableQ(item, rng, 'ldg-total', 'What is the total landing distance over a 50-ft obstacle?'),
  interp: (item, rng) => {
    const pa = pick(rng, M.PA_ROWS);
    const c = Math.floor(rng() * (M.TEMP_COLS.length - 1));
    const t0 = M.TEMP_COLS[c], t1 = M.TEMP_COLS[c + 1], t = (t0 + t1) / 2;
    const a = M.takeoffRoll(pa, t0), b = M.takeoffRoll(pa, t1);
    const v = Math.round((a + b) / 2 / 5) * 5;
    const wrong = spread(v, [a, b, b + (b - a), a - (b - a), a + b], 15).map(ft);
    return choose(item, { q: `Pressure altitude ${paLabel(pa)}, ${t} °C, no wind. About what is the ground roll?`, right: ft(v), wrong, scene: { d: 'table', kind: 'to-roll' },
      detail: `${t} °C is halfway between ${t0} and ${t1} °C: halfway between ${fmt(a)} and ${fmt(b)} is about ${ft(v)}.` }, rng);
  },
  'to-wind': (item, rng) => {
    const pa = pick(rng, M.PA_ROWS), t = pick(rng, M.TEMP_COLS);
    const base = M.takeoffTotal(pa, t);
    const w = pick(rng, [{ hw: 10 }, { hw: 20 }, { hw: -2 }, { hw: -4 }]);
    const v = M.windCorrected(base, w.hw);
    const wind = w.hw > 0 ? `${w.hw}-knot headwind` : `${-w.hw}-knot tailwind`;
    const wrong = spread(v, [base, M.windCorrected(base, -w.hw), M.windCorrected(base, w.hw > 0 ? -w.hw / 5 : -w.hw * 5)], 20).map(ft);
    return choose(item, { q: `Pressure altitude ${paLabel(pa)}, ${t} °C, ${wind}. Using the wind note, what is the total distance over 50 ft?`, right: ft(v), wrong,
      scene: { d: 'table', kind: 'to-total' }, detail: `No-wind total ${ft(base)}; ${w.hw > 0 ? `−${w.hw}%` : `+${-w.hw * 5}%`} for the ${wind} → ${ft(v)}.` }, rng);
  },
  xwind: (item, rng) => {
    const angle = pick(rng, [20, 30, 40, 50, 60, 70]), speed = pick(rng, [10, 15, 20, 25, 30]);
    const { head, cross } = M.windComponents(angle, speed);
    const v = Math.round(cross);
    const wrong = spread(v, [Math.round(head), speed, Math.round(speed / 2), Math.round(cross / 2), v + 8], 2).map((x) => `${x} knots`);
    return choose(item, { q: `The wind is ${angle}° off the runway at ${speed} knots. About what is the crosswind component?`, right: `${v} knots`, wrong, scene: { d: 'wind' },
      detail: `${speed} × sin ${angle}° ≈ ${v} knots crosswind (headwind about ${Math.round(head)}).` }, rng);
  },
  hwind: (item, rng) => {
    const angle = pick(rng, [20, 30, 40, 50, 60, 70]), speed = pick(rng, [10, 15, 20, 25, 30]);
    const { head, cross } = M.windComponents(angle, speed);
    const v = Math.round(head);
    const wrong = spread(v, [Math.round(cross), speed + 5, Math.round(speed / 3), v - 6], 2).map((x) => `${x} knots`);
    return choose(item, { q: `The wind is ${angle}° off the runway at ${speed} knots. About what is the headwind component?`, right: `${v} knots`, wrong, scene: { d: 'wind' },
      detail: `${speed} × cos ${angle}° ≈ ${v} knots headwind (crosswind about ${Math.round(cross)}).` }, rng);
  },
  climb: (item, rng) => {
    const pa = pick(rng, [0, 2000, 4000, 6000, 8000]), t = pick(rng, [0, 20, 40]);
    const v = Math.round(M.climbRate(pa, t) / 10) * 10;
    const wrong = spread(v, [Math.round(M.climbRate(pa + 4000, t) / 10) * 10, Math.round(M.climbRate(Math.max(0, pa - 4000), t) / 10) * 10, v + 300, v + 150, Math.max(0, v - 150)], 100).map((x) => `${x} ft/min`);
    return choose(item, { q: `Pressure altitude ${paLabel(pa)}, ${t} °C. About what is the rate of climb?`, right: `${v} ft/min`, wrong, scene: { d: 'climb' },
      detail: `Up from ${paLabel(pa)} to the ${t} °C line, then across: about ${v} ft/min.` }, rng);
  }
};

export function makePrompt(itemId, rng) {
  return MAKERS[itemId](BY_ID.get(itemId), rng);
}

export function sceneHtml(scene, size) {
  switch (scene.d) {
    case 'atmos': return atmosphereSvg(scene, size);
    case 'da': return daChartSvg(scene, size);
    case 'table': return tableSvg(scene.kind, size);
    case 'climb': return climbChartSvg(size);
    case 'wind': return windChartSvg(scene, size);
    case 'runway': return runwaySvg(scene.kind, size);
    case 'cards': return cardsSvg(scene.cards, size);
    default: return '';
  }
}

const GROUPS = ['atmos', 'da', 'factors', 'charts'];
const POOLS = Object.fromEntries(GROUPS.map((g) => [g, ITEMS.filter((i) => i.group === g).map((i) => i.id)]));
const lv = (id, title) => ({ id, title, pool: id, single: true, make: (ctx) => makePrompt(ctx.pick(id).id, ctx.rng) });

export const course = {
  id: 'performance',
  kind: 'visual',
  title: 'Performance charts and density altitude',
  summary: 'The standard atmosphere, pressure altitude and density altitude, what weight, wind, slope and runway surface do to takeoff and landing, and reading takeoff, landing, climb and wind charts. The airplane and its charts are fictional: not for flight planning.',
  items: ITEMS,
  pools: { ...POOLS, all: ITEMS.map((i) => i.id) },
  startSet: { atmos: 3, da: 3, factors: 3, charts: 2 },
  levels: [lv('atmos', 'Standard atmosphere'), lv('da', 'Air density and performance'), lv('factors', 'Takeoff and landing factors'), lv('charts', 'Reading the charts')],
  autoLevel(cards, rng) { return this.levels[Math.floor(rng() * this.levels.length)]; },
  itemById: (id) => BY_ID.get(id) || null,
  gridLabel: (item) => ({ big: item.short, small: item.label }),
  intro(itemId) { const i = BY_ID.get(itemId); return { title: i.title, text: i.text, scene: i.scene, answer: i.answer }; },
  renderScene(container, scene, { size = 280, thumb = false } = {}) {
    container.innerHTML = '';
    if (!scene) return;
    const px = thumb ? Math.min(size, 140) : Math.round(size * 1.15);
    // Runways show the 3D trainer on its takeoff roll (the plain drawing without WebGL or as a thumbnail).
    if (scene.d === 'runway' && !thumb && planeComposite(container, runwayLayers(scene.kind, px))) return;
    container.innerHTML = sceneHtml(scene, px);
  },
  keysLine: '1-4 answer · ? shows the answer · Enter next',
  sources: [
    { title: "Pilot's Handbook of Aeronautical Knowledge, FAA-H-8083-25C, Chapter 11 Aircraft Performance: standard atmosphere and lapse rates, pressure altitude and the Figure 11-3 conversion table, density altitude and the Figure 11-4 chart, effects of pressure, temperature and humidity, runway surface and gradient, hydroplaning (Figure 11-18), weight, wind and speed effects on takeoff and landing, the crosswind and headwind component chart and the 0.2 VS0 demonstrated crosswind. The B revision covers the same topics.", url: 'https://www.faa.gov/regulations_policies/handbooks_manuals/aviation/phak' },
    { title: 'Aviation Weather Handbook, FAA-H-8083-28B: Table 4-2 (standard atmosphere constants used for the density altitude formula and chart), 8.4.1.4 Pressure Altitude, 8.4.1.5 Density Altitude', url: 'https://www.faa.gov/regulations_policies/handbooks_manuals/aviation/faa-h-8083-28-aviation-weather-handbook' },
    { title: 'Density Altitude, FAA-P-8740-2 (humidity: add 10 percent to takeoff distance; effects of high density altitude)', url: 'https://www.faasafety.gov/files/events/NM/NM07/2023/NM07120280/FAA-P-8740-02-DensityAltitude.pdf' },
    { title: 'Density altitude formula: the standard-atmosphere relations δ = (1 − h/145,442 ft)^5.2559 and DA = 145,442 ft × (1 − σ^0.23497), σ = δ × 288.15 K / T, follow from the FAA-H-8083-28B Table 4-2 constants (15 °C, 29.92 inHg, 6.5 °C per km); they reproduce the PHAK Figure 11-3 table. The 120-ft-per-degree shortcut is the slope of that formula near sea level (our arithmetic, not an FAA figure). The training airplane and its takeoff, landing and climb numbers are fictional.', url: 'https://www.faa.gov/regulations_policies/handbooks_manuals/aviation/faa-h-8083-28-aviation-weather-handbook' }
  ]
};

export default course;
