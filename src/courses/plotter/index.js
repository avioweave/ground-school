// Plotter & sectional chart: measure true course and distance on a
// fictional 1:500,000 chart with an on-screen plotter, read the right
// protractor number, pick the right scale, turn true course into magnetic,
// and name chart symbols. Every chart, airport and frequency is fictional.
// NOT FOR NAVIGATION.
//
// The geometry, chart and plotter live in src/tools/plotter/ (also a
// standalone page there, index.html).

import { allRoutes, gradeAnswer, holeOnMeridian, holeOnParallel, SYMBOLS, COURSE_TOL, DIST_TOL } from '../../tools/plotter/course.js';
import { CHART, airportById } from '../../tools/plotter/chart.js';
import { PLOTTER } from '../../tools/plotter/plotter.js';
import {
  fmtCourse, edgeAlignment, meridianReadings, parallelReadings, classifyDistance, trueToMagnetic, angleDiff
} from '../../tools/plotter/geometry.js';
import { chartSceneSvg, symbolSvg, variationSvg, viewAround } from '../../tools/plotter/scenes.js';
import { startPose, routeView } from '../../tools/plotter/index.js';

const pick = (rng, list) => list[Math.floor(rng() * list.length)];
const num = (s) => Number(String(s ?? '').replace(/[^0-9.+-]/g, ''));
const blank = (s) => String(s ?? '').trim() === '';
const ROUTES = allRoutes();
const ROUTES_EW = ROUTES.filter((r) => !r.nearNS);
const ROUTES_NS = ROUTES.filter((r) => r.nearNS);

// ---- items: plotter skills in teaching order, then chart symbols ----------
const SKILLS = [
  { id: 'edge', short: 'EDGE', label: 'Edge on the line', mode: 'interactive',
    title: 'Lay the edge along the course line',
    text: 'The first step is always the same: drag the plotter (turn it with a round handle) until its straight edge, the one with the center hole, lies right along the pencil line between the two airports. Then press Enter.' },
  { id: 'meridian', short: 'HOLE', label: 'Hole on a meridian', mode: 'interactive',
    title: 'Center hole on a meridian',
    text: 'Meridians (the vertical grid lines) run true north and south. Keep the edge on the course line and slide (Shift+drag) until the center hole sits on a meridian; for a course near north or south use a parallel (horizontal line) instead. Then press Enter.' },
  { id: 'read', short: 'READ', label: 'Read the number', mode: 'choose',
    title: 'The reciprocal trap',
    text: 'Where the meridian crosses the arc there are two numbers, 180° apart: the outer one (0-180) and the inner one (180-360). One is the course, the other is the way back. Eastbound courses are 001-179, westbound 181-359.' },
  { id: 'parallel', short: 'N/S', label: 'Near north/south', mode: 'choose',
    title: 'North or south: the inner scale',
    text: 'When a course runs close to north or south, put the center hole on a parallel (a horizontal grid line) and read the small inner scale next to the hole, where the parallel crosses it. Again pick the number that matches the direction of flight.' },
  { id: 'scale', short: 'SCALE', label: 'Which scale', mode: 'choose',
    title: 'Match the scale to the chart',
    text: 'A sectional is 1:500,000, so use a SECTIONAL scale; a WAC scale (1:1,000,000) on a sectional doubles every distance. Aviation distances are in nautical miles (1 NM = 1.15 statute miles).' },
  { id: 'distance', short: 'NM', label: 'Distance', mode: 'typed',
    title: 'Measure the distance',
    text: 'Put the zero of the sectional nautical-mile scale on the departure airport, edge along the line, and read the scale at the destination. Long ticks every 10 NM, short ones every 1 NM. Within 1 NM counts.' },
  { id: 'variation', short: 'MAG', label: 'True to magnetic', mode: 'choose',
    title: 'True course to magnetic course',
    text: 'Magnetic course = true course minus east variation, plus west variation: "East is least, west is best." The dashed magenta isogonic line shows the variation; on this fictional chart it is 6°W.' },
  { id: 'measure', short: 'PLOT', label: 'Measure a course', mode: 'interactive',
    title: 'Measure true course and distance',
    text: 'Now all of it: place the plotter, read the true course (within 2°) and the distance in nautical miles (within 1 NM), type both and press Enter. Sometimes it also asks for the magnetic course.' }
];

export const ITEMS = [
  ...SKILLS,
  ...SYMBOLS.map((s) => ({ id: 'sym-' + s.id, short: shortFor(s), label: s.name, mode: 'choose', title: s.name, text: s.note, symbol: s }))
];
const BY_ID = new Map(ITEMS.map((i) => [i.id, i]));

function shortFor(s) {
  const m = { 'twr-hard': 'TWR', 'nt-hard': 'NON-T', large: 'LARGE', soft: 'SOFT', private: 'PVT', heli: 'HELI', sea: 'SEA', fuel: 'FUEL', beacon: 'BCN',
    obst: 'OBST', 'obst-tall': '1000+', 'obst-lit': 'LIT', vor: 'VOR', iso: 'ISO', 'cls-b': 'B', 'cls-c': 'C', 'cls-d': 'D', 'cls-e': 'E', 'cls-e7': 'E700', 'cls-e12': 'E1200' };
  return m[s.id] || s.id.toUpperCase();
}

const routeName = (r) => `${r.A.short} to ${r.B.short}`;
const zoomOn = (pt, w = 70) => ({ x: pt.x - w / 2, y: pt.y - w * 0.62, w, h: w });

// ---- prompt makers ------------------------------------------------------------
export const MAKERS = {
  edge(item, rng) {
    const r = pick(rng, ROUTES);
    const view = routeView(r.A, r.B, r.ideal);
    return {
      label: item.label, items: [item.id], question: `Lay the straight edge along the course line, ${routeName(r)}.`,
      hint: 'Drag the plotter; round handles turn it. Then press Enter.',
      scene: null, answer: { type: 'interactive', tool: 'plotter', start: startPose(view), options: { task: 'edge', from: r.from, to: r.to } },
      text: 'Edge along the line', solution: r.ideal.protractor,
      check(pose) {
        const a = edgeAlignment(pose, r.A, r.B, 2, 1.5);
        if (!a.aligned && pose && pose.showAnswer) pose.showAnswer();
        return { correct: a.aligned, expected: 'Edge along the line',
          detail: a.aligned ? '' : a.angle > 2 ? `The edge is ${a.angle.toFixed(0)}° off the line's direction.` : 'Right angle, but the edge is beside the line, not on it.' };
      }
    };
  },
  meridian(item, rng) {
    const r = pick(rng, ROUTES);
    const view = routeView(r.A, r.B, r.ideal);
    const lineWord = r.nearNS ? 'a parallel (this course is near north-south)' : 'a meridian';
    return {
      label: item.label, items: [item.id], question: `${routeName(r)}: edge on the line, center hole on ${lineWord}.`,
      hint: 'Shift+drag slides along the edge. Then press Enter.',
      scene: null, answer: { type: 'interactive', tool: 'plotter', start: r.ideal.measure, options: { task: 'meridian', from: r.from, to: r.to } },
      text: r.nearNS ? 'Hole on the parallel' : 'Hole on a meridian', solution: r.ideal.protractor,
      check(pose) {
        const a = edgeAlignment(pose, r.A, r.B, 2, 1.5);
        const on = r.nearNS ? holeOnParallel(pose, 1.5) : holeOnMeridian(pose, 1.5);
        const ok = a.aligned && on;
        if (!ok && pose && pose.showAnswer) pose.showAnswer();
        return { correct: ok, expected: r.nearNS ? 'Hole on the parallel' : 'Hole on a meridian',
          detail: ok ? '' : !a.aligned ? 'Keep the edge on the course line while you slide.' : `Slide along the edge until the hole sits on ${r.nearNS ? 'the parallel' : 'a vertical grid line'}.` };
      }
    };
  },
  read(item, rng) {
    const r = pick(rng, ROUTES_EW);
    const rd = meridianReadings(r.ideal.protractor);
    const opts = [rd.outer, rd.inner];
    const ans = angleDiff(rd.outer, r.tc) < angleDiff(rd.inner, r.tc) ? 0 : 1;
    return {
      label: item.label, items: [item.id], question: `The plotter is placed for ${routeName(r)}. Which is the true course?`,
      hint: 'Look at the general direction of flight. Press 1 or 2.',
      scene: { chart: { route: [r.from, r.to], pose: r.ideal.protractor, line: { kind: 'meridian', v: r.ideal.protractor.x }, zoom: 'hole' } },
      answer: { type: 'choose', options: [{ label: `${fmtCourse(opts[0])} (outer)` }, { label: `${fmtCourse(opts[1])} (inner)` }] },
      text: fmtCourse(r.tc), solution: ans,
      check: (i) => ({ correct: Number(i) === ans, expected: fmtCourse(r.tc),
        detail: `${r.A.short} to ${r.B.short} heads ${r.tc < 180 ? 'east-ish (001-179)' : 'west-ish (181-359)'}: ${fmtCourse(r.tc)}°. ${fmtCourse(opts[1 - ans])}° is the way back.` })
    };
  },
  parallel(item, rng) {
    const r = pick(rng, ROUTES_NS);
    const rd = parallelReadings(r.ideal.protractor);
    const opts = [rd.north, rd.south];
    const ans = angleDiff(rd.north, r.tc) < angleDiff(rd.south, r.tc) ? 0 : 1;
    return {
      label: item.label, items: [item.id], question: `Near north-south: ${routeName(r)}, hole on the parallel. Which is the true course?`,
      hint: 'Read the small inner scale where the parallel crosses it. Press 1 or 2.',
      scene: { chart: { route: [r.from, r.to], pose: r.ideal.protractor, line: { kind: 'parallel', v: r.ideal.protractor.y }, zoom: 'hole' } },
      answer: { type: 'choose', options: opts.map((o) => ({ label: fmtCourse(o) })) },
      text: fmtCourse(r.tc), solution: ans,
      check: (i) => ({ correct: Number(i) === ans, expected: fmtCourse(r.tc), detail: `${r.tc > 270 || r.tc < 90 ? 'Northbound' : 'Southbound'}: ${fmtCourse(r.tc)}°.` })
    };
  },
  scale(item, rng) {
    const cases = [
      { q: 'You are measuring on a sectional chart, in nautical miles. Which scale?', a: 0 },
      { q: 'A friend wants the distance in statute miles on this sectional. Which scale?', a: 1 },
      { q: 'You are measuring on a WAC chart (1:1,000,000), in nautical miles. Which scale?', a: 2 },
      { q: 'On this sectional you read 74 on the WAC nautical scale for a 37 NM leg. Which scale should you have used?', a: 0 }
    ];
    const c = rng() < 0.55 ? cases[0] : pick(rng, cases);
    const names = ['Sectional, nautical miles', 'Sectional, statute miles', 'WAC, nautical miles', 'WAC, statute miles'];
    return {
      label: item.label, items: [item.id], question: c.q, hint: 'Press 1-4.', scene: null,
      answer: { type: 'choose', options: names.map((n) => ({ label: n })) },
      text: names[c.a], solution: c.a,
      check: (i) => ({ correct: Number(i) === c.a, expected: names[c.a], detail: 'Match the chart (sectional 1:500,000 or WAC 1:1,000,000) and the unit (nautical for aviation).' })
    };
  },
  distance(item, rng) {
    const r = pick(rng, ROUTES);
    const nm = r.nm;
    return {
      label: item.label, items: [item.id], question: `Zero is on ${r.A.short}. How many nautical miles to ${r.B.short}?`,
      hint: 'Read the sectional NM scale (the bottom edge) at the TO ring. Type it, then press Enter.', placeholder: 'NM',
      scene: { chart: { route: [r.from, r.to], pose: r.ideal.measure, zoom: 'to' } },
      answer: { type: 'typed' }, text: `${Math.round(nm)} NM`, solution: String(Math.round(nm)),
      check(input) {
        if (blank(input)) return { correct: false, expected: `${Math.round(nm)} NM`, detail: 'Type the number of nautical miles.' };
        const d = classifyDistance(num(input), nm, DIST_TOL);
        const detail = { statute: 'That is statute miles; use the nautical scale.', wac: 'That is the WAC scale; use the sectional scale.', 'wac-statute': 'That is the WAC statute scale; use sectional nautical.' }[d.result] || `It is ${Math.round(nm)} NM; within 1 counts.`;
        return { correct: d.result === 'ok', expected: `${Math.round(nm)} NM`, detail };
      }
    };
  },
  variation(item, rng) {
    const tc = 5 + Math.floor(rng() * 350);
    const deg = 3 + Math.floor(rng() * 13);
    const dir = rng() < 0.5 ? 'E' : 'W';
    const mc = trueToMagnetic(tc, deg, dir);
    const wrongWay = trueToMagnetic(tc, deg, dir === 'E' ? 'W' : 'E');
    const opts = [mc, wrongWay, (tc + 180) % 360, tc].map((d) => fmtCourse(d));
    const order = [0, 1, 2, 3].sort(() => rng() - 0.5);
    const shown = order.map((k) => opts[k]);
    const ans = order.indexOf(0);
    return {
      label: item.label, items: [item.id], question: `True course ${fmtCourse(tc)}°, variation ${deg}°${dir}. Magnetic course?`,
      hint: 'East is least, west is best. Press 1-4.', scene: { variation: { deg, dir } },
      answer: { type: 'choose', options: shown.map((l) => ({ label: l })) },
      text: opts[0], solution: ans,
      check: (i) => ({ correct: Number(i) === ans, expected: opts[0], detail: `${dir === 'E' ? 'East is least: subtract' : 'West is best: add'}. ${fmtCourse(tc)} ${dir === 'E' ? '-' : '+'} ${deg} = ${opts[0]}.` })
    };
  },
  measure(item, rng) {
    const r = pick(rng, ROUTES);
    const askMagnetic = rng() < 0.33;
    const view = routeView(r.A, r.B, r.ideal);
    const q = { ...r, askMagnetic };
    const sol = { course: fmtCourse(r.tc), distance: String(Math.round(r.nm)), ...(askMagnetic ? { magnetic: fmtCourse(r.mc) } : {}) };
    return {
      label: item.label, items: [item.id],
      question: `Measure the true course and distance from ${r.A.short} to ${r.B.short}.${askMagnetic ? ` Then the magnetic course (${CHART.variation.deg}°${CHART.variation.dir}).` : ''}`,
      hint: 'Place the plotter, type what you read, press Enter.',
      scene: null, answer: { type: 'interactive', tool: 'plotter', start: startPose(view), options: { task: 'measure', from: r.from, to: r.to, askMagnetic } },
      text: `${sol.course}°, ${sol.distance} NM${askMagnetic ? `, ${sol.magnetic}° magnetic` : ''}`, solution: sol,
      check(v) {
        const res = gradeAnswer(q, { course: v?.course, distance: v?.distance, magnetic: v?.magnetic });
        if (!res.ok && v && v.showAnswer) v.showAnswer();
        return { correct: res.ok, expected: `${sol.course}°, ${sol.distance} NM`, detail: res.messages.join(' ') };
      }
    };
  },
  symbol(item, rng) {
    const s = item.symbol;
    const same = SYMBOLS.filter((x) => x.group === s.group && x.id !== s.id);
    const other = SYMBOLS.filter((x) => x.group !== s.group);
    const pool = [...same];
    const picks = [];
    while (picks.length < 3 && pool.length) picks.push(pool.splice(Math.floor(rng() * pool.length), 1)[0]);
    while (picks.length < 3) picks.push(other.splice(Math.floor(rng() * other.length), 1)[0]);
    const all = [...picks, s].sort(() => rng() - 0.5);
    const ans = all.indexOf(s);
    return {
      label: 'Chart symbol', items: [item.id], question: 'What does this chart symbol mean?', hint: 'Press 1-4.',
      scene: { symbol: s.id }, answer: { type: 'choose', options: all.map((x) => ({ label: x.name })) },
      text: s.name, solution: ans,
      check: (i) => ({ correct: Number(i) === ans, expected: s.name, detail: s.note })
    };
  }
};

export function makePrompt(itemId, rng) {
  const item = BY_ID.get(itemId);
  return item.symbol ? MAKERS.symbol(item, rng) : MAKERS[itemId](item, rng);
}

// Intro examples: a fixed, easy route so the card always looks the same.
const EX = ROUTES.find((r) => r.from === 'MLB' && r.to === 'PHR');
const EX_NS = ROUTES_NS[0];
const INTRO_SCENES = {
  edge: { chart: { route: ['MLB', 'PHR'], pose: EX.ideal.protractor, zoom: 'route' } },
  meridian: { chart: { route: ['MLB', 'PHR'], pose: EX.ideal.protractor, line: { kind: 'meridian', v: EX.ideal.protractor.x }, zoom: 'route' } },
  read: { chart: { route: ['MLB', 'PHR'], pose: EX.ideal.protractor, line: { kind: 'meridian', v: EX.ideal.protractor.x }, zoom: 'hole' } },
  parallel: { chart: { route: [EX_NS.from, EX_NS.to], pose: EX_NS.ideal.protractor, line: { kind: 'parallel', v: EX_NS.ideal.protractor.y }, zoom: 'hole' } },
  scale: { chart: { route: ['MLB', 'PHR'], pose: EX.ideal.measure, zoom: 'from' } },
  distance: { chart: { route: ['MLB', 'PHR'], pose: EX.ideal.measure, zoom: 'to' } },
  variation: { variation: { deg: 6, dir: 'W' } },
  measure: { chart: { route: ['MLB', 'PHR'], pose: EX.ideal.protractor, zoom: 'route' } }
};
const INTRO_ANSWERS = {
  edge: 'Edge along the line', meridian: 'Hole on the 101°00\' meridian', read: `${fmtCourse(EX.tc)}° (eastbound)`,
  parallel: `${fmtCourse(EX_NS.tc)}°`, scale: 'Sectional, nautical miles', distance: `${Math.round(EX.nm)} NM`,
  variation: `${fmtCourse(EX.tc)}° true + 6 = ${fmtCourse(EX.mc)}° magnetic`, measure: `${fmtCourse(EX.tc)}°, ${Math.round(EX.nm)} NM`
};

function sceneView(c, routes) {
  const [A, B] = routes;
  if (c.zoom === 'hole') return zoomOn(c.pose, 74);
  if (c.zoom === 'to') return { x: B.x - 40, y: B.y - 40, w: 80, h: 80 };
  if (c.zoom === 'from') return { x: A.x - 40, y: A.y - 40, w: 80, h: 80 };
  return viewAround([A, B, c.pose], { margin: 14, min: 110 });
}


export const course = {
  id: 'plotter',
  kind: 'visual',
  title: 'Plotter & sectional chart',
  summary: 'Measure true course and distance on a fictional sectional chart with an on-screen plotter, read the right protractor number, pick the right scale, turn true course into magnetic, and name chart symbols. Not for navigation.',
  items: ITEMS,
  pools: { skills: SKILLS.map((i) => i.id), symbols: ITEMS.filter((i) => i.symbol).map((i) => i.id), all: ITEMS.map((i) => i.id) },
  startSet: { skills: 2, symbols: 3, all: 3 },
  levels: [
    { id: 'skills', title: 'Plotter skills', pool: 'skills', single: true, make: (ctx) => makePrompt(ctx.pick('skills').id, ctx.rng) },
    { id: 'symbols', title: 'Chart symbols', pool: 'symbols', single: true, make: (ctx) => makePrompt(ctx.pick('symbols').id, ctx.rng) }
  ],
  autoLevel(cards, rng) { return rng() < 0.65 ? this.levels[0] : this.levels[1]; },
  itemById: (id) => BY_ID.get(id) || null,
  gridLabel: (item) => ({ big: item.short, small: item.symbol ? 'Symbol' : item.label }),
  intro(itemId) {
    const item = BY_ID.get(itemId);
    if (item.symbol) return { title: item.title, text: item.text, scene: { symbol: item.symbol.id }, answer: item.title };
    return { title: item.title, text: item.text, scene: INTRO_SCENES[itemId], answer: INTRO_ANSWERS[itemId] };
  },
  renderScene(container, scene, { size = 280, thumb = false } = {}) {
    container.innerHTML = '';
    if (!scene) return;
    let html = '';
    if (scene.symbol) {
      const s = SYMBOLS.find((x) => x.id === scene.symbol);
      html = symbolSvg(s, thumb ? Math.min(size, 110) : Math.round(size * 0.8));
    } else if (scene.variation) {
      html = variationSvg({ ...scene.variation, size: thumb ? Math.min(size, 110) : size });
    } else if (scene.chart) {
      const c = scene.chart;
      const A = airportById(c.route[0]), B = airportById(c.route[1]);
      html = chartSceneSvg({ view: sceneView(c, [A, B]), route: [A, B], pose: c.pose, line: c.line, size: Math.round(thumb ? size : size * 1.25),
        label: `Fictional chart, ${A.short} to ${B.short}, with a plotter on it. Not for navigation.` });
    }
    container.innerHTML = html;
  },
  keysLine: 'Drag the plotter · round handles turn it · Shift+drag slides · arrows move · Q/E turn (plotter focused) · Z zoom · Enter: check · ?: show the answer',
  sources: [
    { title: "Pilot's Handbook of Aeronautical Knowledge, FAA-H-8083-25B, Chapter 16 Navigation (current revision: FAA-H-8083-25C)", url: 'https://www.faa.gov/regulations_policies/handbooks_manuals/aviation/phak' },
    { title: "Aeronautical Chart Users' Guide (FAA), VFR terms and symbols", url: 'https://www.faa.gov/air_traffic/flight_info/aeronav/digital_products/aero_guide/' },
    { title: 'Aeronautical Information Manual (FAA), Chapter 3 Airspace', url: 'https://www.faa.gov/air_traffic/publications/atpubs/aim_html/' }
  ]
};

export { COURSE_TOL, DIST_TOL, PLOTTER };
export default course;
