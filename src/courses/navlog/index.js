// Flight planning: the nav log. Fill in a VFR navigation log leg by leg:
// true course (measured with the plotter) and the wind give the correction
// and true heading; variation gives the magnetic heading; the deviation card
// gives the compass heading; the ground speed (from the flight computer)
// gives the time en route and the fuel. Then ETA and total fuel with the VFR
// reserve. Facts: FAA-H-8083-25C chapter 16 (summary of the steps), 14 CFR
// 91.151 (day VFR reserve). Legs are on the fictional chart of the plotter course.

import { allRoutes } from '../../tools/plotter/course.js';
import { chartSceneSvg, viewAround } from '../../tools/plotter/scenes.js';
import { CHART } from '../../tools/plotter/chart.js';
import { windTriangle, wrap360, angleError, parseNumber } from '../../tools/flight-computer/math.js';
import { workedLevel } from '../../lib/worked.js';
import { headingProblem, timeProblem } from './worked.js';

const pick = (rng, list) => list[Math.floor(rng() * list.length)];
const between = (rng, lo, hi, step = 1) => lo + step * Math.floor(rng() * (Math.floor((hi - lo) / step) + 1));
const shuffle = (rng, list) => { const a = list.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const d3 = (n) => String(Math.round(wrap360(n)) || 360).padStart(3, '0');
const r1 = (n) => Math.round(n * 10) / 10;
const sgn = (n) => (n > 0 ? `+${n}` : n < 0 ? `−${-n}` : '0');
const lr = (n) => `${Math.round(n) >= 0 ? 'R' : 'L'}${Math.abs(Math.round(n))}`;
const VAR = CHART.variation; // 6°W on the fictional chart

/** Fictional compass deviation card: for each magnetic heading (every 30°), the compass heading to steer. */
export const DEV_CARD = [[0, -1], [30, 0], [60, 1], [90, 2], [120, 2], [150, 1], [180, 0], [210, -1], [240, -2], [270, -2], [300, -1], [330, 0]];
/** Deviation from the card: use the nearest entry. */
export const deviationFor = (mh) => DEV_CARD[Math.round(wrap360(mh) / 30) % 12][1];
/** Variation: east is least (subtract), west is best (add). */
export const magnetic = (th, deg, dir) => wrap360(th + (dir === 'W' ? deg : -deg));
/** Hours:minutes clock time plus minutes, as HHMM. */
export function addMinutes(hhmm, min) {
  const h = Math.floor(hhmm / 100), m = hhmm % 100; const t = (h * 60 + m + Math.round(min)) % 1440;
  return String(Math.floor(t / 60) * 100 + (t % 60)).padStart(4, '0');
}

/** One leg worked through, every column. */
export function workLeg({ tc, nm, tas, wd, ws, varDeg = VAR.deg, varDir = VAR.dir, burn }) {
  const t = windTriangle({ tc, tas, wd, ws });
  const th = wrap360(t.th);
  const mh = magnetic(Math.round(th), varDeg, varDir);
  const dev = deviationFor(mh);
  const ch = wrap360(mh + dev);
  const ete = (60 * nm) / t.gs;
  return { tc, nm, tas, wd, ws, wca: t.wca, th, mh, dev, ch, gs: t.gs, ete, burn, fuel: (burn * ete) / 60 };
}

const I = (id, group, short, label, title, text, answer) => ({ id, group, short, label, title, text, answer });
export const ITEMS = [
  I('n-order', 'steps', 'ORDR', 'The order of the columns', 'Course to compass heading, one step at a time',
    'A nav log turns the course on the chart into the number you fly on the compass: true course ± wind correction = true heading; ± variation = magnetic heading; ± deviation = compass heading.', 'TC → TH → MH → CH'),
  I('n-wca', 'steps', 'WCA', 'Wind correction', 'True heading = true course ± wind correction',
    'The flight computer gives the wind correction angle. A correction to the right (wind from the right) is added to the true course; to the left, subtracted.', 'Right add, left subtract'),
  I('n-var', 'steps', 'VAR', 'Variation', 'Magnetic heading: east is least, west is best',
    'Variation is printed on the chart (a dashed magenta isogonic line; 6°W on our fictional chart). Subtract east variation, add west variation: true heading 076 with 6°W is magnetic heading 082.', 'East subtract, west add'),
  I('n-dev', 'steps', 'DEV', 'Deviation', 'Compass heading from the deviation card',
    'Every compass is a little off because of the airplane around it. The deviation card by the compass says what to steer for each heading; use the nearest entry. "For 090 steer 092" means add 2.', 'Steer what the card says'),
  I('n-ete', 'time', 'ETE', 'Time en route', 'ETE = distance ÷ ground speed',
    'Each leg\'s estimated time en route is its distance divided by its ground speed (not the airspeed). Within 1 minute counts.', 'Minutes'),
  I('n-fuel', 'time', 'FUEL', 'Leg fuel', 'Leg fuel = ETE × fuel burn',
    'Multiply the leg time by the fuel burn per hour. Within 0.3 gallon counts.', 'Gallons'),
  I('n-eta', 'time', 'ETA', 'Arrival time', 'ETA = time over the last checkpoint + ETE',
    'Add each leg\'s time to the time you passed the last checkpoint (or took off) to get the estimated time of arrival. Write times as four digits, like 1522.', 'HHMM'),
  I('n-reserve', 'time', 'RSV', 'Fuel with the reserve', 'Total fuel: the legs plus the VFR reserve',
    'Add up the fuel for every leg, then add the reserve: by day under VFR, enough to fly 30 more minutes at normal cruise after the first point of intended landing (45 at night). Within 0.5 gallon counts.', 'Legs + 30 minutes'),
  I('n-heading', 'rows', 'HDG', 'A heading row', 'Fill the heading half of a leg',
    'Given the true course, the wind, the true airspeed, the variation and the deviation, fill in the wind correction (R or L), the true heading, the magnetic heading and the compass heading. Use the flight computer for the correction. Within 1 degree counts.', 'WCA, TH, MH, CH'),
  I('n-time', 'rows', 'TIME', 'A time row', 'Fill the time half of a leg',
    'Given the distance, the true course, the wind, the true airspeed and the fuel burn, fill in the ground speed, the time en route and the fuel for the leg. Within 1 knot, 1 minute and 0.3 gallon counts.', 'GS, ETE, fuel'),
  I('n-full', 'full', 'LEG', 'A whole leg', 'A whole nav log leg',
    'Everything for one leg on the fictional chart: correction, true, magnetic and compass headings, ground speed, time and fuel. Use a flight computer (the manual or electronic one from the other courses, or your own).', 'Every column')
];
const BY_ID = new Map(ITEMS.map((i) => [i.id, i]));

function choose(item, { q, right, wrong, scene = null, detail }, rng) {
  const opts = shuffle(rng, [right, ...wrong.filter((w) => w !== right)].filter((v, i, a) => a.indexOf(v) === i)).slice(0, 4);
  const ans = opts.indexOf(right);
  return { label: item.label, items: [item.id], question: q, hint: `Press 1-${opts.length}.`, scene, answer: { type: 'choose', options: opts.map((o) => ({ label: o })) },
    text: right, solution: ans, check: (i) => ({ correct: Number(i) === ans, expected: right, detail: detail || item.text }) };
}
function typed(item, { q, want, text, check, placeholder, scene = null }) {
  return { label: item.label, items: [item.id], question: q, hint: 'Type it and press Enter.', scene, answer: { type: 'typed', placeholder }, text, solution: want, check };
}

/** A leg on the fictional chart with a wind and an airplane. */
export function randomLeg(rng) {
  for (;;) {
    const r = pick(rng, allRoutes());
    const tc = Math.round(r.tc), nm = Math.round(r.nm);
    const tas = between(rng, 90, 130, 5), ws = between(rng, 8, 25, 1), wd = between(rng, 10, 360, 10), burn = between(rng, 70, 100, 5) / 10;
    const leg = workLeg({ tc, nm, tas, wd, ws, burn });
    if (Math.abs(leg.wca) >= 2) return { ...leg, from: r.A.short, to: r.B.short, route: [r.A, r.B] };
  }
}
const rowTool = (leg, given, ask, note) => ({ type: 'interactive', tool: 'navlog-row', start: null, options: { leg: `${leg.from} → ${leg.to}`, given, ask, note } });
const legGiven = (leg) => ({ tc: d3(leg.tc), wind: `${d3(leg.wd)}/${leg.ws}`, tas: String(leg.tas), var: `${VAR.deg}°${VAR.dir}`, dev: sgn(leg.dev), dist: String(leg.nm), burn: String(leg.burn) });
const CHECKS = {
  wca: (v, l) => { const w = parseNumber(v, { side: true }); return Number.isFinite(w) && Math.abs(w - l.wca) <= 1.5; },
  th: (v, l) => { const x = parseNumber(v); return Number.isFinite(x) && angleError(x, l.th) <= 1.5; },
  mh: (v, l) => { const x = parseNumber(v); return Number.isFinite(x) && angleError(x, magnetic(l.th, VAR.deg, VAR.dir)) <= 1.5; },
  ch: (v, l) => { const x = parseNumber(v); return Number.isFinite(x) && angleError(x, l.ch) <= 1.5; },
  gs: (v, l) => Math.abs(parseNumber(v) - l.gs) <= 1.5,
  ete: (v, l) => Math.abs(parseNumber(v, { clock: true }) - l.ete) <= 1,
  fuel: (v, l) => Math.abs(parseNumber(v) - l.fuel) <= 0.3
};
const SHOWN = { wca: (l) => lr(l.wca), th: (l) => d3(l.th), mh: (l) => d3(l.mh), ch: (l) => d3(l.ch), gs: (l) => String(Math.round(l.gs)), ete: (l) => String(Math.round(l.ete)), fuel: (l) => String(r1(l.fuel)) };

function rowPrompt(item, rng, ask, q) {
  const leg = randomLeg(rng);
  const all = legGiven(leg);
  const keep = item.id === 'n-time' ? ['tc', 'wind', 'tas', 'dist', 'burn'] : item.id === 'n-heading' ? ['tc', 'wind', 'tas', 'var', 'dev'] : ['tc', 'wind', 'tas', 'var', 'dev', 'dist', 'burn'];
  const given = Object.fromEntries(keep.map((k) => [k, all[k]]));
  const solution = Object.fromEntries(ask.map((k) => [k, SHOWN[k](leg)]));
  const text = ask.map((k) => `${k.toUpperCase()} ${solution[k]}`).join(', ');
  return { label: item.label, items: [item.id], question: q, hint: 'Fill every yellow box (Tab moves on), then press Enter.', scene: null,
    answer: rowTool(leg, given, ask, item.id === 'n-heading' ? null : 'Use a flight computer for the ground speed.'), text, solution, leg,
    check: (v) => { const bad = ask.filter((k) => !CHECKS[k](v?.[k], leg));
      return { correct: bad.length === 0, expected: text, detail: bad.length ? `Check ${bad.map((k) => k.toUpperCase()).join(', ')}. ${text}.` : 'Every box is right.' }; } };
}

export const MAKERS = {
  'n-order': (item, rng) => choose(item, { q: 'In which order does a nav log turn the true course into the heading you fly on the compass?', right: 'TC → TH → MH → CH',
    wrong: ['TC → MH → TH → CH', 'MC → TH → CH → MH', 'CH → MH → TH → TC'] }, rng),
  'n-wca': (item, rng) => {
    const tc = between(rng, 5, 360, 5), w = pick(rng, [-1, 1]) * between(rng, 3, 14);
    const right = d3(tc + w);
    return choose(item, { q: `True course ${d3(tc)}; the flight computer gives a wind correction of ${Math.abs(w)}° ${w > 0 ? 'right' : 'left'}. True heading?`, right, wrong: [d3(tc - w), d3(tc), d3(tc + 2 * w)],
      detail: `${w > 0 ? 'Right: add' : 'Left: subtract'}: ${d3(tc)} ${w > 0 ? '+' : '−'} ${Math.abs(w)} = ${right}.` }, rng);
  },
  'n-var': (item, rng) => {
    const th = between(rng, 5, 360, 1), deg = between(rng, 2, 16), dir = pick(rng, ['E', 'W']);
    const right = d3(magnetic(th, deg, dir));
    return choose(item, { q: `True heading ${d3(th)}, variation ${deg}°${dir}. Magnetic heading?`, right, wrong: [d3(magnetic(th, deg, dir === 'E' ? 'W' : 'E')), d3(th), d3(magnetic(th, 2 * deg, dir))],
      detail: `${dir === 'E' ? 'East is least: subtract' : 'West is best: add'}: ${right}.` }, rng);
  },
  'n-dev': (item, rng) => {
    // Only headings where the card changes something, so the answer is never the heading given.
    const [forH] = pick(rng, DEV_CARD.filter(([, d]) => d !== 0)); const mh = wrap360(forH + between(rng, -10, 10));
    const right = d3(mh + deviationFor(mh));
    return choose(item, { q: `Magnetic heading ${d3(mh)}. Using the deviation card shown, what compass heading do you steer?`, right, wrong: [d3(mh - deviationFor(mh) || mh + 3), d3(mh), d3(mh + 5)],
      scene: { card: true }, detail: `Nearest entry: for ${d3(DEV_CARD[Math.round(wrap360(mh) / 30) % 12][0])} steer ${d3(DEV_CARD[Math.round(wrap360(mh) / 30) % 12][0] + deviationFor(mh))}, so ${sgn(deviationFor(mh))}: ${right}.` }, rng);
  },
  'n-ete': (item, rng) => rowPrompt(item, rng, ['ete'], 'Time en route for this leg? (The ground speed is worked out already.)'),
  'n-fuel': (item, rng) => rowPrompt(item, rng, ['fuel'], 'Fuel for this leg?'),
  'n-eta': (item, rng) => {
    const dep = between(rng, 7, 18) * 100 + between(rng, 0, 59), ete = between(rng, 12, 95);
    const want = addMinutes(dep, ete);
    return typed(item, { q: `You passed the last checkpoint at ${String(dep).padStart(4, '0')}. The next leg takes ${ete} minutes. Estimated time of arrival?`, want, text: want, placeholder: 'HHMM',
      check: (s) => { const t = String(s).replace(/\D/g, '').padStart(4, '0'); return { correct: t === want, expected: want, detail: `${String(dep).padStart(4, '0')} + ${ete} min = ${want}.` }; } });
  },
  'n-reserve': (item, rng) => {
    const legs = [between(rng, 15, 60, 0.5), between(rng, 15, 60, 0.5), between(rng, 10, 45, 0.5)].map((x) => x / 10);
    const burn = between(rng, 70, 100, 5) / 10, night = rng() < 0.3; const res = (burn * (night ? 45 : 30)) / 60;
    const total = legs.reduce((a, b) => a + b, 0) + res;
    return typed(item, { q: `${night ? 'Night' : 'Day'} VFR. Leg fuel: ${legs.map((l) => l.toFixed(1)).join(', ')} gallons; fuel burn ${burn} gallons per hour. Least fuel the VFR fuel rule allows you to start the flight with (no taxi fuel)?`, want: String(r1(total)), text: `${r1(total)} gal`, placeholder: 'gallons',
      check: (s) => ({ correct: Math.abs(parseNumber(s) - total) <= 0.5, expected: `${r1(total)} gal`, detail: `Legs ${r1(total - res)} + ${night ? 45 : 30} min reserve ${r1(res)} = ${r1(total)} gallons.` }) });
  },
  'n-heading': (item, rng) => rowPrompt(item, rng, ['wca', 'th', 'mh', 'ch'], 'Fill in the heading boxes for this leg.'),
  'n-time': (item, rng) => rowPrompt(item, rng, ['gs', 'ete', 'fuel'], 'Fill in the ground speed, time and fuel for this leg.'),
  'n-full': (item, rng) => rowPrompt(item, rng, ['wca', 'th', 'mh', 'ch', 'gs', 'ete', 'fuel'], 'Fill in the whole leg.')
};
// n-ete and n-fuel give the ground speed (or time) so the question is only the one step.
const baseRow = rowPrompt;
MAKERS['n-ete'] = (item, rng) => { const p = baseRow(item, rng, ['ete'], 'Time en route for this leg?'); p.answer.options.given.gs = String(Math.round(p.leg.gs)); p.answer.options.note = null; return p; };
MAKERS['n-fuel'] = (item, rng) => { const p = baseRow(item, rng, ['fuel'], 'Fuel for this leg?'); p.answer.options.given.ete = String(Math.round(p.leg.ete)); p.answer.options.given.gs = String(Math.round(p.leg.gs)); p.answer.options.note = null;
  const leg = p.leg, eteR = Math.round(leg.ete); const want = (leg.burn * eteR) / 60; p.solution = { fuel: String(r1(want)) }; p.text = `FUEL ${r1(want)}`;
  p.check = (v) => ({ correct: Math.abs(parseNumber(v?.fuel) - want) <= 0.3, expected: `${r1(want)} gal`, detail: `${eteR} min × ${leg.burn} gal/h = ${r1(want)} gal.` }); return p; };

export const makePrompt = (id, rng) => MAKERS[id](BY_ID.get(id), rng);

// ---------------- pictures ----------------
export function cardSvg(size) {
  let s = `<rect width="240" height="150" rx="8" fill="#f4f1e6" stroke="#8a8270"/><text x="120" y="16" font-size="10" font-weight="800" text-anchor="middle" fill="#14202c">COMPASS DEVIATION CARD (fictional)</text>`;
  DEV_CARD.forEach(([f, d], i) => {
    const col = Math.floor(i / 6), row = i % 6, x = 14 + col * 116, y = 34 + row * 19;
    s += `<text x="${x}" y="${y}" font-size="10" fill="#14202c">FOR ${d3(f)}</text><text x="${x + 58}" y="${y}" font-size="10" font-weight="700" fill="#14202c">STEER ${d3(f + d)}</text>`;
  });
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 150" width="${size}" height="${Math.round(size * 0.625)}" role="img" aria-label="Compass deviation card" font-family="Arial, Helvetica, sans-serif" style="display:block">${s}</svg>`;
}
export function logSvg(size, leg) {
  const cols = ['TC', 'WCA', 'TH', 'Var', 'MH', 'Dev', 'CH'], vals = leg ? [d3(leg.tc), lr(leg.wca), d3(leg.th), `${VAR.deg}°${VAR.dir}`, d3(leg.mh), sgn(leg.dev), d3(leg.ch)] : cols.map(() => '');
  const cols2 = ['Dist', 'GS', 'ETE', 'Burn', 'Fuel'], vals2 = leg ? [leg.nm, Math.round(leg.gs), Math.round(leg.ete), leg.burn, r1(leg.fuel)] : cols2.map(() => '');
  let s = `<rect width="240" height="120" rx="8" fill="#f4f1e6"/>`;
  const row = (c, v, y, w) => c.map((h, i) => `<rect x="${6 + i * w}" y="${y}" width="${w}" height="40" fill="none" stroke="#8a8270"/><text x="${6 + i * w + w / 2}" y="${y + 13}" font-size="9" font-weight="700" text-anchor="middle" fill="#14202c">${h}</text><text x="${6 + i * w + w / 2}" y="${y + 31}" font-size="10" text-anchor="middle" fill="#1d5fb4">${v[i]}</text>`).join('');
  s += row(cols, vals, 12, 228 / 7) + row(cols2, vals2, 64, 228 / 5);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 120" width="${size}" height="${Math.round(size * 0.5)}" role="img" aria-label="A nav log leg" font-family="Arial, Helvetica, sans-serif" style="display:block">${s}</svg>`;
}
const EX_LEG = (() => { const r = allRoutes().find((x) => x.from === 'PHR' && x.to === 'CGP') || allRoutes()[0]; const l = workLeg({ tc: Math.round(r.tc), nm: Math.round(r.nm), tas: 110, wd: 300, ws: 18, burn: 8 }); return { ...l, from: r.A.short, to: r.B.short, route: [r.A, r.B] }; })();

const POOLS = Object.fromEntries(['steps', 'time', 'rows', 'full'].map((g) => [g, ITEMS.filter((i) => i.group === g).map((i) => i.id)]));

export const course = {
  id: 'navlog',
  kind: 'visual',
  title: 'Flight planning: the nav log',
  summary: 'Fill in a VFR navigation log leg by leg on the fictional chart: wind correction, true, magnetic and compass headings, ground speed, time, fuel, arrival time and the fuel reserve. Not for navigation.',
  items: ITEMS,
  pools: { ...POOLS, all: ITEMS.map((i) => i.id), worked: ['n-heading', 'n-time'] },
  startSet: { steps: 2, time: 2, rows: 1, full: 1 },
  levels: [
    { id: 'steps', title: 'Course to compass heading', pool: 'steps', single: true, make: (ctx) => makePrompt(ctx.pick('steps').id, ctx.rng) },
    { id: 'time', title: 'Time, fuel and arrival', pool: 'time', single: true, make: (ctx) => makePrompt(ctx.pick('time').id, ctx.rng) },
    { id: 'rows', title: 'Half rows', pool: 'rows', single: true, make: (ctx) => makePrompt(ctx.pick('rows').id, ctx.rng) },
    { id: 'full', title: 'Whole legs', pool: 'full', single: true, make: (ctx) => makePrompt(ctx.pick('full').id, ctx.rng) },
    workedLevel({ 'n-heading': (rng) => headingProblem(rng, { randomLeg, deviationFor, VAR }), 'n-time': (rng) => timeProblem(rng, { randomLeg, addMinutes }) }, { title: 'Worked examples: a leg' })
  ],
  autoLevel(cards, rng) { return this.levels[Math.floor(rng() * this.levels.length)]; },
  itemById: (id) => BY_ID.get(id) || null,
  gridLabel: (item) => ({ big: item.short, small: item.label }),
  intro(itemId) {
    const it = BY_ID.get(itemId);
    const scene = itemId === 'n-dev' ? { card: true } : itemId === 'n-full' ? { route: true } : { log: true };
    // Scene-setting picture slot (AI art, delivered later) only on the reserve card, whose lesson is a rule, never where
    // the learner reads the log's columns or the deviation card; the drawn log stays until it lands and in every question.
    if (itemId === 'n-reserve') scene.figure = 'navlog-kneeboard';
    return { title: it.title, text: it.text, scene, answer: it.answer };
  },
  renderScene(container, scene, { size = 280, thumb = false } = {}) {
    container.innerHTML = '';
    if (!scene) return;
    const s = thumb ? Math.min(size, 140) : size;
    if (scene.card) container.innerHTML = cardSvg(Math.round(s * 1.1));
    else if (scene.route) container.innerHTML = chartSceneSvg({ view: viewAround(EX_LEG.route, { margin: 14, min: 70 }), route: EX_LEG.route, size: s, label: `Fictional chart: ${EX_LEG.from} to ${EX_LEG.to}` });
    else container.innerHTML = logSvg(Math.round(s * 1.1), EX_LEG);
  },
  keysLine: 'Type in the boxes (Tab moves on); Enter checks; ? shows the answer.',
  sources: [
    { title: "Pilot's Handbook of Aeronautical Knowledge, FAA-H-8083-25C: Chapter 16 Navigation (variation, deviation, wind triangle, the summary of steps from true course to compass heading, ETE and fuel, Flight Planning)", url: 'https://www.faa.gov/regulationspolicies/handbooksmanuals/aviation/phak/chapter-16-navigation' },
    { title: 'The rule (US government, public domain): 14 CFR 91.151 Fuel requirements for flight in VFR conditions (30 minutes by day, 45 at night)', url: 'https://www.ecfr.gov/current/title-14/chapter-I/subchapter-F/part-91/subpart-B/subject-group-ECFR4b1b1a3a5e0f7ec/section-91.151' }
  ]
};

export default course;
