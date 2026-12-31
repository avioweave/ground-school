// Chart symbols: sectional symbol reading beyond the plotter course's
// symbol-naming drill — airport data blocks (frequencies, elevation,
// lighting, runway length), obstruction MSL/AGL numbers and lighting/UC
// marks, and maximum elevation figures (MEF). Airspace boundary line
// styles are the separate `airspace` course; not repeated here.
//
// Reuses the plotter course's fictional 1:500,000 chart data and drawing
// helpers (src/tools/plotter/chart.js) rather than inventing a new chart:
// the same AIRPORTS list, airportSymbol()/obstructionSymbol() SVG, and
// COLORS. No chart data needed extending — these helpers already carry
// enough variety (towered/non-towered, lit/unlit, with/without ATIS).
//
// Every airport, frequency and elevation is fictional. NOT FOR NAVIGATION.

import { AIRPORTS, airportSymbol, obstructionSymbol, COLORS } from '../../tools/plotter/chart.js';

const SVGNS = 'http://www.w3.org/2000/svg';
const pick = (rng, list) => list[Math.floor(rng() * list.length)];
const num = (s) => Number(String(s ?? '').replace(/[^0-9.+-]/g, ''));
const blank = (s) => String(s ?? '').trim() === '';
const shuffle = (rng, arr) => { const a = [...arr]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

// ---- parse the fictional data blocks already drawn on the plotter chart ----
// Line 1: "CT f.f[ ATIS f.f]" (towered) or "CTAF f.f" (non-towered).
// Line 2: "<elev> <L|-> [<rwy-hundreds> <advisory-freq>]"
function block(a) {
  const l1 = a.info[0] || '';
  const ct = l1.match(/CT ([\d.]+)/)?.[1] || null;
  const ctaf = l1.match(/CTAF ([\d.]+)/)?.[1] || null;
  const atis = l1.match(/ATIS ([\d.]+)/)?.[1] || null;
  const p2 = (a.info[1] || '').split(' ');
  return { ct, ctaf, atis, elev: p2[0] || null, light: p2[1] || null, rwy: p2[2] || null, freq: p2[3] || null };
}
const DATA_AIRPORTS = AIRPORTS.filter((a) => a.info && a.info.length >= 2).map((a) => ({ ...a, b: block(a) }));
const WITH_FREQ = DATA_AIRPORTS.filter((a) => a.b.freq);
const TOWERED = DATA_AIRPORTS.filter((a) => a.towered);
const UNTOWERED = DATA_AIRPORTS.filter((a) => !a.towered && a.b.ctaf);
const WITH_ATIS = DATA_AIRPORTS.filter((a) => a.b.atis);

function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;'); }

/** One airport symbol + its data block, isolated on its own small canvas. */
function blockSvg(a, { size = 280 } = {}) {
  const c = a.towered ? COLORS.blue : COLORS.magenta;
  const lines = [a.name.toUpperCase(), ...a.info];
  let s = `<svg xmlns="${SVGNS}" viewBox="-20 -14 72 34" width="${size}" height="${Math.round(size * 34 / 72)}" role="img" ` +
    `aria-label="A fictional airport chart entry" font-family="Arial, Helvetica, sans-serif" style="background:${COLORS.paper};border-radius:10px">`;
  s += `<g transform="translate(-10 0) scale(1.6)">${airportSymbol(a)}</g>`;
  s += `<text font-size="3.1" fill="${c}" x="-6" y="-7">` +
    lines.map((l, i) => `<tspan x="-6" dy="${i ? 3.6 : 0}"${i ? '' : ' font-weight="700"'}>${esc(l)}</tspan>`).join('') + '</text>';
  s += `<text x="49" y="18" text-anchor="end" font-size="2.4" font-weight="700" fill="#b01c1c">NOT FOR NAVIGATION</text></svg>`;
  return s;
}

/** One obstruction symbol with its MSL/AGL numbers (and UC if asked). */
function obstructionScene(o, { size = 220 } = {}) {
  const h = o.tall ? 6 : 3.6;
  let s = `<svg xmlns="${SVGNS}" viewBox="-14 -16 28 22" width="${size}" height="${Math.round(size * 22 / 28)}" role="img" ` +
    `aria-label="A chart obstruction symbol" font-family="Arial, Helvetica, sans-serif" style="background:${COLORS.paper};border-radius:10px">`;
  s += `<g transform="translate(0 2)">${obstructionSymbol(o)}</g>`;
  s += `<text x="2" y="${-h + 0.5}" font-size="3" font-weight="700" fill="${COLORS.blue}">${o.msl}${o.uc ? ' UC' : ''}</text>`;
  s += `<text x="2" y="${-h + 3.6}" font-size="2.7" fill="${COLORS.blue}">(${o.agl})</text>`;
  s += '</svg>';
  return s;
}

/** The marginalia-style "large thousands, small hundreds" MEF digits. */
function mefSvg(large, small, { size = 200 } = {}) {
  return `<svg xmlns="${SVGNS}" viewBox="-20 -20 40 40" width="${size}" height="${size}" role="img" aria-label="A chart quadrant maximum elevation figure" ` +
    `font-family="Arial, Helvetica, sans-serif" style="background:${COLORS.paper};border-radius:10px">` +
    `<text x="0" y="6" font-size="16" font-weight="800" fill="${COLORS.blue}" fill-opacity="0.75" text-anchor="middle">${large}` +
    `<tspan font-size="10" dy="-7">${small}</tspan></text></svg>`;
}

const airportName = (a) => a.short;

// ---------------------------------------------------------------------
// items
// ---------------------------------------------------------------------
export const ITEMS = [
  { id: 'd-towered', group: 'block', label: 'Towered or not', mode: 'choose',
    title: 'Blue or magenta: towered or not',
    text: 'Airports with a control tower (CT) and their data are printed in blue; every other airport\u2019s symbol and data print in magenta.' },
  { id: 'd-ct', group: 'block', label: 'Control tower frequency', mode: 'typed',
    title: 'Reading the tower frequency',
    text: 'CT, followed by a frequency, is the control tower\u2019s primary frequency. A star after it would mean the tower only runs part-time.' },
  { id: 'd-ctaf', group: 'block', label: 'CTAF', mode: 'typed',
    title: 'The frequency to self-announce on',
    text: 'At a non-towered airport, CTAF marks the Common Traffic Advisory Frequency \u2014 the one you use to announce your position.' },
  { id: 'd-atis', group: 'block', label: 'ATIS frequency', mode: 'typed',
    title: 'ATIS: recorded airport information',
    text: 'ATIS, followed by a frequency, is the Automatic Terminal Information Service: recorded weather and runway information you listen to before calling.' },
  { id: 'd-elev', group: 'block', label: 'Field elevation', mode: 'typed',
    title: 'Field elevation',
    text: 'The first number on the second line of an airport\u2019s data is the field elevation in feet above mean sea level (MSL): the highest point of the usable landing area.' },
  { id: 'd-light', group: 'block', label: 'Lighting code', mode: 'choose',
    title: 'The letter after the elevation',
    text: 'An L right after the elevation means runway lights operate sunset to sunrise. A dash in that spot means there are no runway edge lights.' },
  { id: 'd-rwy', group: 'block', label: 'Runway length', mode: 'typed',
    title: 'Runway length, in hundreds of feet',
    text: 'The number after the lighting code is the longest runway\u2019s length in hundreds of feet (so 46 means about 4,600 feet); the real cutoff rounds at 70 feet, but every length here is a clean multiple of 100.' },
  { id: 'd-unicom', group: 'block', label: 'UNICOM / advisory', mode: 'typed',
    title: 'The trailing frequency: UNICOM',
    text: 'The frequency at the end of the second line is the aeronautical advisory station, commonly called UNICOM; at many non-towered fields it is the same frequency as the CTAF.' },
  { id: 'o-msl', group: 'obstacle', label: 'Obstruction top, MSL', mode: 'choose',
    title: 'The bold number: height above sea level',
    text: 'An obstruction\u2019s bold number is the elevation of its TOP above mean sea level (MSL).' },
  { id: 'o-agl', group: 'obstacle', label: 'Obstruction height, AGL', mode: 'choose',
    title: 'The number in parentheses: height above ground',
    text: 'The number in parentheses under an obstruction\u2019s MSL figure is how tall the structure itself is, above ground level (AGL).' },
  { id: 'o-tall', group: 'obstacle', label: 'Tall obstruction symbol', mode: 'compare',
    title: 'Two symbols: under 1,000 ft AGL, and 1,000 ft or more',
    text: 'Obstructions 1,000 feet or more above the ground use a taller, doubled symbol; shorter ones use the plain single-peak symbol.' },
  { id: 'o-lit', group: 'obstacle', label: 'Lighted obstruction symbol', mode: 'compare',
    title: 'Rays at the top mean it is lighted',
    text: 'A lighted obstruction\u2019s symbol gets short rays near the top; an unlighted one does not.' },
  { id: 'o-uc', group: 'obstacle', label: 'UC on an obstruction', mode: 'choose',
    title: 'UC next to an obstruction',
    text: 'The letters UC next to an obstruction mean it is under construction, or reported but not yet verified for position or elevation.' },
  { id: 'm-what', group: 'mef', label: 'What an MEF is', mode: 'choose',
    title: 'Maximum Elevation Figure: what it represents',
    text: 'The large number printed in each 30-minute quadrant is the Maximum Elevation Figure (MEF): the highest elevation in that quadrant, counting terrain and obstacles, rounded up to the next 100 ft (last two digits dropped).' },
  { id: 'm-read', group: 'mef', label: 'Reading an MEF', mode: 'typed',
    title: 'Large digit, small digit',
    text: 'A big digit plus a smaller digit above it is read as thousands plus hundreds of feet MSL: a large 3 with a small 5 is 3,500 feet.' },
  { id: 'm-margin', group: 'mef', label: 'The error margin', mode: 'typed',
    title: 'Why the MEF is padded before rounding',
    text: 'For a man-made obstacle, the chart adds 100 ft for possible source error to the obstacle\u2019s MSL top, then rounds up to the next 100 ft; that padded, rounded number becomes the MEF.' }
];
const BY_ID = new Map(ITEMS.map((i) => [i.id, i]));

// ---------------------------------------------------------------------
// prompt makers
// ---------------------------------------------------------------------
function makeObstacle(rng, { forceTall = null, forceLit = null, forceUc = false } = {}) {
  const agl = 150 + Math.floor(rng() * 1400);
  const tall = forceTall === null ? agl >= 1000 : forceTall;
  const msl = 600 + agl + Math.floor(rng() * 2200);
  const lighted = forceLit === null ? rng() < 0.5 : forceLit;
  return { tall, lighted, uc: forceUc, msl, agl };
}

export const MAKERS = {
  'd-towered'(item, rng) {
    const a = pick(rng, DATA_AIRPORTS);
    const yes = a.towered;
    return {
      label: item.label, items: [item.id], question: `Look at ${airportName(a)}\u2019s symbol and data color. Does it have a control tower?`,
      hint: 'Press 1 or 2.', scene: { block: a.id },
      answer: { type: 'choose', options: [{ label: 'Yes \u2014 it has a tower' }, { label: 'No \u2014 no tower' }] },
      text: yes ? 'Yes' : 'No', solution: yes ? 0 : 1,
      check: (i) => ({ correct: Number(i) === (yes ? 0 : 1), expected: yes ? 'Yes' : 'No',
        detail: `${airportName(a)} is drawn in ${yes ? 'blue, with CT' : 'magenta, with CTAF'}: ${yes ? 'a tower' : 'no tower'}.` })
    };
  },
  'd-ct'(item, rng) {
    const a = pick(rng, TOWERED);
    return {
      label: item.label, items: [item.id], question: `What is ${airportName(a)}\u2019s control tower frequency?`,
      hint: 'Type the frequency, then press Enter.', placeholder: 'MHz', scene: { block: a.id },
      answer: { type: 'typed' }, text: a.b.ct, solution: a.b.ct,
      check(v) {
        if (blank(v)) return { correct: false, expected: a.b.ct, detail: 'Type the frequency after CT.' };
        return { correct: Math.abs(num(v) - num(a.b.ct)) < 0.005, expected: a.b.ct, detail: `CT ${a.b.ct} is the tower frequency.` };
      }
    };
  },
  'd-ctaf'(item, rng) {
    const a = pick(rng, UNTOWERED);
    return {
      label: item.label, items: [item.id], question: `Flying into ${airportName(a)} (no tower), what frequency do you self-announce on?`,
      hint: 'Type the CTAF, then press Enter.', placeholder: 'MHz', scene: { block: a.id },
      answer: { type: 'typed' }, text: a.b.ctaf, solution: a.b.ctaf,
      check(v) {
        if (blank(v)) return { correct: false, expected: a.b.ctaf, detail: 'Type the CTAF.' };
        return { correct: Math.abs(num(v) - num(a.b.ctaf)) < 0.005, expected: a.b.ctaf, detail: `CTAF ${a.b.ctaf}.` };
      }
    };
  },
  'd-atis'(item, rng) {
    const a = pick(rng, WITH_ATIS.length ? WITH_ATIS : TOWERED);
    return {
      label: item.label, items: [item.id], question: `What is ${airportName(a)}\u2019s ATIS frequency?`,
      hint: 'Type the frequency, then press Enter.', placeholder: 'MHz', scene: { block: a.id },
      answer: { type: 'typed' }, text: a.b.atis || 'none shown', solution: a.b.atis || '',
      check(v) {
        if (!a.b.atis) return { correct: blank(v), expected: 'none shown', detail: `${airportName(a)} has no ATIS printed; check ASOS/AWOS or the tower instead.` };
        if (blank(v)) return { correct: false, expected: a.b.atis, detail: 'Type the ATIS frequency.' };
        return { correct: Math.abs(num(v) - num(a.b.atis)) < 0.005, expected: a.b.atis, detail: `ATIS ${a.b.atis}.` };
      }
    };
  },
  'd-elev'(item, rng) {
    const a = pick(rng, DATA_AIRPORTS);
    return {
      label: item.label, items: [item.id], question: `What is ${airportName(a)}\u2019s field elevation, in feet MSL?`,
      hint: 'Type the number, then press Enter.', placeholder: 'ft MSL', scene: { block: a.id },
      answer: { type: 'typed' }, text: `${a.b.elev} ft`, solution: a.b.elev,
      check(v) {
        if (blank(v)) return { correct: false, expected: `${a.b.elev} ft`, detail: 'Type the first number on the second line.' };
        return { correct: Number(num(v)) === Number(a.b.elev), expected: `${a.b.elev} ft`, detail: `Field elevation is ${a.b.elev} ft MSL.` };
      }
    };
  },
  'd-light'(item, rng) {
    const a = pick(rng, DATA_AIRPORTS);
    const lit = a.b.light === 'L';
    return {
      label: item.label, items: [item.id], question: `At ${airportName(a)}, does the runway have lights operating sunset to sunrise?`,
      hint: 'Press 1 or 2.', scene: { block: a.id },
      answer: { type: 'choose', options: [{ label: 'Yes (L)' }, { label: 'No (dash)' }] },
      text: lit ? 'Yes' : 'No', solution: lit ? 0 : 1,
      check: (i) => ({ correct: Number(i) === (lit ? 0 : 1), expected: lit ? 'Yes' : 'No',
        detail: lit ? 'An L after the elevation means lights operate sunset to sunrise.' : 'A dash there means no runway edge lights.' })
    };
  },
  'd-rwy'(item, rng) {
    const a = pick(rng, DATA_AIRPORTS);
    const feet = Number(a.b.rwy) * 100;
    return {
      label: item.label, items: [item.id], question: `${airportName(a)}'s chart entry shows ${a.b.rwy} for the longest runway. About how many feet is that?`,
      hint: 'Type the number of feet, then press Enter.', placeholder: 'ft', scene: { block: a.id },
      answer: { type: 'typed' }, text: `${feet} ft`, solution: String(feet),
      check(v) {
        if (blank(v)) return { correct: false, expected: `${feet} ft`, detail: `${a.b.rwy} means ${a.b.rwy} hundred feet.` };
        return { correct: Number(num(v)) === feet, expected: `${feet} ft`, detail: `${a.b.rwy} \u00d7 100 = ${feet} ft.` };
      }
    };
  },
  'd-unicom'(item, rng) {
    const a = pick(rng, WITH_FREQ);
    return {
      label: item.label, items: [item.id], question: `What is ${airportName(a)}\u2019s UNICOM (aeronautical advisory) frequency?`,
      hint: 'Type the frequency, then press Enter.', placeholder: 'MHz', scene: { block: a.id },
      answer: { type: 'typed' }, text: a.b.freq, solution: a.b.freq,
      check(v) {
        if (blank(v)) return { correct: false, expected: a.b.freq, detail: 'Type the last frequency on the second line.' };
        return { correct: Math.abs(num(v) - num(a.b.freq)) < 0.005, expected: a.b.freq, detail: `UNICOM ${a.b.freq}.` };
      }
    };
  },
  'o-msl'(item, rng) {
    const o = makeObstacle(rng);
    return {
      label: item.label, items: [item.id], question: 'Which number is the obstruction\u2019s top, above sea level (MSL)?',
      hint: 'Press 1 or 2.', scene: { obstacle: o },
      answer: { type: 'choose', options: [{ label: `${o.msl}` }, { label: `(${o.agl})` }] },
      text: `${o.msl}`, solution: 0,
      check: (i) => ({ correct: Number(i) === 0, expected: `${o.msl}`, detail: `The bold ${o.msl} is the top above sea level; (${o.agl}) is the height above the ground.` })
    };
  },
  'o-agl'(item, rng) {
    const o = makeObstacle(rng);
    return {
      label: item.label, items: [item.id], question: 'Which number is the obstruction\u2019s height above the ground (AGL)?',
      hint: 'Press 1 or 2.', scene: { obstacle: o },
      answer: { type: 'choose', options: [{ label: `${o.msl}` }, { label: `(${o.agl})` }] },
      text: `(${o.agl})`, solution: 1,
      check: (i) => ({ correct: Number(i) === 1, expected: `(${o.agl})`, detail: `The parenthesized (${o.agl}) is the structure\u2019s height above ground; ${o.msl} is MSL.` })
    };
  },
  'o-tall'(item, rng) {
    const a = makeObstacle(rng, { forceTall: true, forceLit: false });
    const b = makeObstacle(rng, { forceTall: false, forceLit: false });
    const side = rng() < 0.5 ? 0 : 1;
    const left = side === 0 ? a : b, right = side === 0 ? b : a;
    return {
      kind: 'compare', label: item.label, items: [item.id], question: 'Which symbol is used for an obstruction 1,000 ft AGL or taller?',
      hint: 'Press 1 or 2.', scene: { compare: [{ obstacle: left }, { obstacle: right }] },
      answer: { type: 'choose', options: [{ label: 'Left' }, { label: 'Right' }] },
      text: side === 0 ? 'Left' : 'Right', solution: side,
      why: 'Obstructions 1,000 ft AGL or more get a taller, doubled symbol; shorter ones get a plain single peak.',
      check: (i) => ({ correct: Number(i) === side, expected: side === 0 ? 'Left' : 'Right' })
    };
  },
  'o-lit'(item, rng) {
    const a = makeObstacle(rng, { forceTall: false, forceLit: true });
    const b = makeObstacle(rng, { forceTall: false, forceLit: false });
    const side = rng() < 0.5 ? 0 : 1;
    const left = side === 0 ? a : b, right = side === 0 ? b : a;
    return {
      kind: 'compare', label: item.label, items: [item.id], question: 'Which symbol shows a lighted obstruction?',
      hint: 'Press 1 or 2.', scene: { compare: [{ obstacle: left }, { obstacle: right }] },
      answer: { type: 'choose', options: [{ label: 'Left' }, { label: 'Right' }] },
      text: side === 0 ? 'Left' : 'Right', solution: side,
      why: 'Short rays near the top of the symbol mean the obstruction is lighted.',
      check: (i) => ({ correct: Number(i) === side, expected: side === 0 ? 'Left' : 'Right' })
    };
  },
  'o-uc'(item, rng) {
    const o = makeObstacle(rng, { forceUc: true });
    const opts = shuffle(rng, [
      'Under construction, or reported with unverified position or elevation',
      'Under cables: a guy-wire hazard marker',
      'Unlit at night; use caution',
      'Unconfirmed: cleared for removal soon'
    ]);
    const ans = opts.indexOf('Under construction, or reported with unverified position or elevation');
    return {
      label: item.label, items: [item.id], question: 'What does "UC" next to an obstruction mean?',
      hint: 'Press 1-4.', scene: { obstacle: o },
      answer: { type: 'choose', options: opts.map((l) => ({ label: l })) },
      text: opts[ans], solution: ans,
      check: (i) => ({ correct: Number(i) === ans, expected: opts[ans] })
    };
  },
  'm-what'(item, rng) {
    const opts = shuffle(rng, [
      'The highest elevation in the quadrant, terrain and obstacles included, rounded up',
      'The floor altitude of the airspace drawn over that quadrant',
      'The recommended cruising altitude for that area',
      'The elevation of the nearest airport in that quadrant'
    ]);
    const ans = opts.indexOf('The highest elevation in the quadrant, terrain and obstacles included, rounded up');
    return {
      label: item.label, items: [item.id], question: 'What does the big number in a chart quadrant (the MEF) represent?',
      hint: 'Press 1-4.', scene: { mef: { large: 3, small: 5 } },
      answer: { type: 'choose', options: opts.map((l) => ({ label: l })) },
      text: opts[ans], solution: ans,
      check: (i) => ({ correct: Number(i) === ans, expected: opts[ans] })
    };
  },
  'm-read'(item, rng) {
    const large = 2 + Math.floor(rng() * 11);
    const small = Math.floor(rng() * 10);
    const feet = large * 1000 + small * 100;
    return {
      label: item.label, items: [item.id], question: `This quadrant shows a large ${large} and a small ${small}. What altitude does that represent, in feet MSL?`,
      hint: 'Type the altitude, then press Enter.', placeholder: 'ft MSL', scene: { mef: { large, small } },
      answer: { type: 'typed' }, text: `${feet} ft`, solution: String(feet),
      check(v) {
        if (blank(v)) return { correct: false, expected: `${feet} ft`, detail: `Large digit = thousands, small digit = hundreds: ${feet} ft.` };
        return { correct: Number(num(v)) === feet, expected: `${feet} ft`, detail: `${large} (thousands) and ${small} (hundreds) = ${feet} ft MSL.` };
      }
    };
  },
  'm-margin'(item, rng) {
    const top = 1200 + Math.floor(rng() * 9) * 500;
    const padded = top + 100;
    const mef = Math.ceil(padded / 100) * 100;
    return {
      label: item.label, items: [item.id],
      question: `An obstacle\u2019s top is ${top} ft MSL, the highest feature in its quadrant. Add the 100 ft source-error margin, then round up to the next 100 ft. What MEF would be charted?`,
      hint: 'Type the MEF in feet, then press Enter.', placeholder: 'ft MSL', scene: { mef: { large: Math.floor(mef / 1000), small: Math.round((mef % 1000) / 100) } },
      answer: { type: 'typed' }, text: `${mef} ft`, solution: String(mef),
      check(v) {
        if (blank(v)) return { correct: false, expected: `${mef} ft`, detail: `${top} + 100 = ${padded}, rounded up to ${mef}.` };
        return { correct: Number(num(v)) === mef, expected: `${mef} ft`, detail: `${top} + 100 = ${padded}, rounded up to the next 100 ft: ${mef}.` };
      }
    };
  }
};

export function makePrompt(itemId, rng) {
  const item = BY_ID.get(itemId);
  return MAKERS[itemId](item, rng);
}

// ---- intro examples: fixed, so the card always looks the same ----
const EX_TOWERED = TOWERED[0];          // Port Halden (CT + ATIS)
const EX_UNTOWERED = UNTOWERED[0];      // Millbrook (CTAF, lighted)
const EX_DASH = DATA_AIRPORTS.find((a) => a.b.light === '-') || DATA_AIRPORTS[0]; // Larkspur (no lights)
const EX_OBST_SHORT = { tall: false, lighted: false, uc: false, msl: 1449, agl: 449 };
const EX_OBST_TALL = { tall: true, lighted: false, uc: false, msl: 2449, agl: 1449 };
const EX_OBST_LIT = { tall: false, lighted: true, uc: false, msl: 1229, agl: 329 };
const EX_OBST_UC = { tall: false, lighted: false, uc: true, msl: 980, agl: 380 };

const INTRO = {
  'd-towered': { scene: { block: EX_TOWERED.id }, answer: `Yes \u2014 ${airportName(EX_TOWERED)} is blue, with CT` },
  'd-ct': { scene: { block: EX_TOWERED.id }, answer: `CT ${EX_TOWERED.b.ct}` },
  'd-ctaf': { scene: { block: EX_UNTOWERED.id }, answer: `CTAF ${EX_UNTOWERED.b.ctaf}` },
  'd-atis': { scene: { block: EX_TOWERED.id }, answer: `ATIS ${EX_TOWERED.b.atis}` },
  'd-elev': { scene: { block: EX_UNTOWERED.id }, answer: `${EX_UNTOWERED.b.elev} ft MSL` },
  'd-light': { scene: { block: EX_DASH.id }, answer: 'No lights (a dash)' },
  'd-rwy': { scene: { block: EX_UNTOWERED.id }, answer: `${EX_UNTOWERED.b.rwy} \u00d7 100 = ${Number(EX_UNTOWERED.b.rwy) * 100} ft` },
  'd-unicom': { scene: { block: EX_UNTOWERED.id }, answer: `${EX_UNTOWERED.b.freq}` },
  'o-msl': { scene: { obstacle: EX_OBST_SHORT }, answer: `${EX_OBST_SHORT.msl} (the bold number)` },
  'o-agl': { scene: { obstacle: EX_OBST_SHORT }, answer: `(${EX_OBST_SHORT.agl}) (in parentheses)` },
  'o-tall': { scene: { compare: [{ obstacle: EX_OBST_TALL }, { obstacle: EX_OBST_SHORT }] }, answer: 'Left (the taller, doubled symbol)' },
  'o-lit': { scene: { compare: [{ obstacle: EX_OBST_LIT }, { obstacle: EX_OBST_SHORT }] }, answer: 'Left (rays near the top)' },
  'o-uc': { scene: { obstacle: EX_OBST_UC }, answer: 'Under construction, or unverified' },
  'm-what': { scene: { mef: { large: 3, small: 5 } }, answer: 'The highest point in the quadrant, rounded up: 3,500 ft here' },
  'm-read': { scene: { mef: { large: 4, small: 7 } }, answer: '4,700 ft MSL' },
  'm-margin': { scene: { mef: { large: 2, small: 8 } }, answer: '2,649 + 100 = 2,749, rounded up to 2,800 ft' }
};

export const course = {
  id: 'charts',
  kind: 'visual',
  title: 'Chart symbols',
  summary: 'Read a sectional chart beyond naming symbols: airport data blocks (frequencies, elevation, lighting, runway length), obstruction MSL/AGL numbers and lighting or UC marks, and maximum elevation figures (MEF). Airspace boundary styles are their own course. Not for navigation.',
  items: ITEMS,
  pools: { block: ITEMS.filter((i) => i.group === 'block').map((i) => i.id),
    obstacle: ITEMS.filter((i) => i.group === 'obstacle').map((i) => i.id),
    mef: ITEMS.filter((i) => i.group === 'mef').map((i) => i.id),
    all: ITEMS.map((i) => i.id) },
  startSet: { block: 3, obstacle: 2, mef: 2, all: 3 },
  levels: [
    { id: 'block', title: 'Airport data blocks', pool: 'block', single: true, make: (ctx) => makePrompt(ctx.pick('block').id, ctx.rng) },
    { id: 'obstacle', title: 'Obstructions', pool: 'obstacle', single: true, make: (ctx) => makePrompt(ctx.pick('obstacle').id, ctx.rng) },
    { id: 'mef', title: 'Maximum elevation figures', pool: 'mef', single: true, make: (ctx) => makePrompt(ctx.pick('mef').id, ctx.rng) }
  ],
  autoLevel(cards, rng) { const r = rng(); return r < 0.45 ? this.levels[0] : r < 0.75 ? this.levels[1] : this.levels[2]; },
  itemById: (id) => BY_ID.get(id) || null,
  gridLabel: (item) => ({ big: item.group === 'block' ? 'DATA' : item.group === 'obstacle' ? 'OBST' : 'MEF', small: item.label }),
  intro(itemId) {
    const item = BY_ID.get(itemId);
    const ex = INTRO[itemId];
    return { title: item.title, text: item.text, scene: ex.scene, answer: ex.answer };
  },
  renderScene(container, scene, { size = 280, thumb = false } = {}) {
    container.innerHTML = '';
    if (!scene) return;
    let html = '';
    if (scene.block) {
      const a = AIRPORTS.find((x) => x.id === scene.block) || DATA_AIRPORTS[0];
      html = blockSvg(a, { size: thumb ? Math.min(size, 150) : Math.round(size * 1.3) });
    } else if (scene.obstacle) {
      html = obstructionScene(scene.obstacle, { size: thumb ? Math.min(size, 120) : Math.round(size * 0.9) });
    } else if (scene.mef) {
      html = mefSvg(scene.mef.large, scene.mef.small, { size: thumb ? Math.min(size, 110) : Math.round(size * 0.75) });
    }
    container.innerHTML = html;
  },
  keysLine: 'Press the option key · type a number and Enter · ?: show the answer',
  sources: [
    { title: "Aeronautical Chart Users' Guide (FAA), VFR terms and symbols", url: 'https://www.faa.gov/air_traffic/flight_info/aeronav/digital_products/aero_guide/' },
    { title: "Pilot's Handbook of Aeronautical Knowledge, FAA-H-8083-25B, Chapter 16 Navigation (current revision: FAA-H-8083-25C)", url: 'https://www.faa.gov/regulations_policies/handbooks_manuals/aviation/phak' }
  ]
};

export default course;
