// Course content for the plotter tool: lessons (teach before test), the
// measuring test and the chart-symbol drill. Pure data and functions; the
// page in demo.js renders them.

import { AIRPORTS, ROUTE_AIRPORTS, airportById, CHART, MERIDIANS, PARALLELS, ALL_MERIDIANS, ALL_PARALLELS } from './chart.js';
import {
  bearing, distanceNm, classifyCourse, classifyDistance, trueToMagnetic, fmtCourse, edgeAlignment,
  nearestLine, chartToLocal, idealPose, meridianReadings, parallelReadings, lineAngleDiff, angleDiff
} from './geometry.js';
import { PLOTTER } from './plotter.js';

export const COURSE_TOL = 2;   // degrees
export const DIST_TOL = 1;     // nautical miles
export const PARK = { x: 145, y: 232, rot: 0 }; // along the bottom of the chart, ready to pick up

/** Every pair of route airports that fits on the plotter (5-60 NM), with answers. */
export function allRoutes() {
  const out = [];
  for (const a of ROUTE_AIRPORTS) for (const b of ROUTE_AIRPORTS) {
    if (a === b) continue;
    const A = airportById(a), B = airportById(b);
    const d = distanceNm(A, B);
    if (d < 8 || d > 60) continue;
    out.push(routeInfo(a, b));
  }
  return out;
}

export function routeInfo(a, b) {
  const A = airportById(a), B = airportById(b);
  const tc = bearing(A, B);
  const nm = distanceNm(A, B);
  const mc = trueToMagnetic(tc, CHART.variation.deg, CHART.variation.dir);
  const ideal = idealPose(A, B, { meridians: ALL_MERIDIANS, parallels: ALL_PARALLELS, zeroX: PLOTTER.zeroX });
  return { from: a, to: b, A, B, tc, nm, mc, ideal, nearNS: ideal.useParallel };
}

/** Seeded generator (mulberry32). */
export function rng(seed = Date.now()) {
  let t = seed >>> 0;
  return () => {
    t += 0x6d2b79f5; let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Pick the next test question. Mixes directions so both protractor numbers
 * and the near north-south case come up, never repeats the last route, and
 * every third question also asks for the magnetic course.
 */
export function nextQuestion(rand, history = []) {
  const routes = allRoutes();
  const last = history[history.length - 1];
  const n = history.length;
  let pool = routes.filter((r) => !last || !(r.from === last.from && r.to === last.to) && !(r.from === last.to && r.to === last.from));
  // Every fourth question is a near north-south course; otherwise alternate east-ish and west-ish.
  if (n % 4 === 3) pool = pool.filter((r) => r.nearNS);
  else pool = pool.filter((r) => !r.nearNS && ((n % 2 === 0) === (r.tc < 180)));
  if (!pool.length) pool = routes;
  const r = pool[Math.floor(rand() * pool.length)];
  return { ...r, askMagnetic: n % 3 === 2, serial: n + 1 };
}

/**
 * Grade a test answer. Returns { ok, course, distance, magnetic, messages[] }.
 */
export function gradeAnswer(q, { course, distance, magnetic }) {
  const c = classifyCourse(course, q.tc, COURSE_TOL);
  const d = classifyDistance(distance, q.nm, DIST_TOL);
  const msgs = [];
  if (c.result === 'reciprocal') {
    msgs.push(`You read ${fmtCourse(Number(course))}°, the answer is ${fmtCourse(q.tc)}°: you used the wrong number (the reciprocal). Check the direction of flight before you pick a number.`);
  } else if (c.result === 'wrong') {
    msgs.push(`True course is ${fmtCourse(q.tc)}°; you typed ${String(course).trim() || 'nothing'}.`);
  }
  const dn = q.nm.toFixed(0);
  if (d.result === 'statute') msgs.push(`${Number(distance)} is statute miles. In nautical miles it is ${dn} NM: use the NAUTICAL scale.`);
  else if (d.result === 'wac') msgs.push(`${Number(distance)} came off the WAC scale. This is a sectional (1:500,000): use the SECTIONAL scale, ${dn} NM.`);
  else if (d.result === 'wac-statute') msgs.push(`${Number(distance)} came off the WAC statute scale. Use SECTIONAL NAUTICAL: ${dn} NM.`);
  else if (d.result === 'wrong') msgs.push(`Distance is ${dn} NM; you typed ${String(distance).trim() || 'nothing'}.`);
  let m = null;
  if (q.askMagnetic) {
    m = classifyCourse(magnetic, q.mc, COURSE_TOL);
    if (m.result !== 'ok') {
      const wrongWay = trueToMagnetic(q.tc, CHART.variation.deg, CHART.variation.dir === 'W' ? 'E' : 'W');
      const usedTc = Number(course);
      const expectFromTyped = Number.isFinite(usedTc) ? trueToMagnetic(usedTc, CHART.variation.deg, CHART.variation.dir) : null;
      if (angleDiff(Number(magnetic), wrongWay) <= COURSE_TOL) msgs.push(`Magnetic course is ${fmtCourse(q.mc)}°: west variation is ADDED ("west is best"), not subtracted.`);
      else if (expectFromTyped !== null && c.result !== 'ok' && angleDiff(Number(magnetic), expectFromTyped) <= COURSE_TOL) {
        msgs.push(`Your variation step was right (+6° for 6°W); it started from the wrong true course. Magnetic course is ${fmtCourse(q.mc)}°.`);
        m = { result: 'ok-from-typed', error: m.error };
      } else msgs.push(`Magnetic course is ${fmtCourse(q.mc)}° (true ${fmtCourse(q.tc)}° + 6° west variation).`);
    }
  }
  const ok = c.result === 'ok' && d.result === 'ok' && (!q.askMagnetic || (m && m.result === 'ok'));
  return { ok, course: c, distance: d, magnetic: m, messages: msgs };
}

// ---------------- lessons ----------------

const r1 = () => routeInfo('MLB', 'PHR'); // east-southeast
const r2 = () => routeInfo('FNW', 'CGP'); // west-northwest
const r3 = () => routeInfo('LKS', 'TLD'); // north-northwest
const r4 = () => routeInfo('CGP', 'PHR'); // northeast

/** Has the plotter been moved and turned from its parked pose? */
export function hasMovedAndTurned(pose, start) {
  return Math.hypot(pose.x - start.x, pose.y - start.y) >= 15 && angleDiff(pose.rot, start.rot) >= 15;
}

export function holeOnMeridian(pose, tol = 1.2) {
  const m = nearestLine(pose.x, ALL_MERIDIANS);
  return m && m.d <= tol;
}

export function holeOnParallel(pose, tol = 1.2) {
  const p = nearestLine(pose.y, ALL_PARALLELS);
  return p && p.d <= tol;
}

/** Is the sectional NM scale zero on point a (along the edge)? */
export function zeroOn(pose, a, tol = 1.4) {
  const l = chartToLocal(pose, a);
  return Math.abs(l.x - PLOTTER.zeroX) <= tol && Math.abs(l.y) <= tol;
}

/**
 * Lessons are lists of steps. Step kinds:
 *  card   - read, then Space/Enter (or the Next button) to go on
 *  place  - move the plotter until check(pose) is true; it then moves on by itself
 *  choose - press 1-4 (one key); practice, never scored
 *  type   - type a number and Enter; practice, never scored
 * route: [from, to] draws that course line. pose: put the plotter there first.
 */
export function lessons() {
  const a = r1(), b = r2(), c = r3(), d = r4();
  const ro = meridianReadings(a.ideal.protractor);
  const rb = meridianReadings(b.ideal.protractor);
  const rc = parallelReadings(c.ideal.protractor);
  return [
    { id: 'meet', title: 'Meet the plotter', steps: [
      { kind: 'card', html: `<p>A <b>plotter</b> is a clear ruler with a protractor printed on it. Pilots use it on a paper chart to find two things for a planned flight: the <b>true course</b> (the direction, in degrees from true north) and the <b>distance</b>.</p>
        <ul><li><b>Straight edge</b> with mile scales along both long edges</li><li><b>Protractor</b>: the half circle of numbers</li><li><b>Center hole</b>: the small hole on the edge, the middle of the protractor</li></ul><p>The chart here is <b>fictional</b>, drawn at sectional scale (1:500,000). Not for navigation.</p>` },
      { kind: 'place', pose: PARK, html: `<p><b>Try it.</b> Drag the plotter onto the chart by its body. Turn it by dragging one of the round handles at either end.</p><p class="muted">Keyboard: click the plotter, then arrow keys move it, Q and E turn it, A and D slide it along its edge (Shift = bigger steps, Alt = finer).</p>`,
        check: (pose) => hasMovedAndTurned(pose, PARK), done: 'You moved and turned it.', show: { x: 130, y: 120, rot: 30 } }
    ] },
    { id: 'edge', title: 'Lay the edge along the course line', steps: [
      { kind: 'card', route: ['MLB', 'PHR'], html: `<p>The pencil line from <b>Millbrook</b> to <b>Port Halden</b> is the planned <b>course line</b>. The first step is always the same: lay the plotter's <b>straight edge</b> right along that line.</p><p>Either long edge works for direction. The edge with the center hole is the one to use, so the hole can sit on the line.</p>` },
      { kind: 'place', route: ['MLB', 'PHR'], pose: PARK, html: `<p>Lay the straight edge (the edge with the center hole) exactly along the line from Millbrook to Port Halden. Both airports should touch the edge.</p><p class="muted">Tip: turn first with a round handle, then drag.</p>`,
        check: (pose) => edgeAlignment(pose, a.A, a.B).aligned, done: 'The edge lies along the course line.', show: a.ideal.protractor }
    ] },
    { id: 'meridian', title: 'Center hole on a meridian', steps: [
      { kind: 'card', route: ['MLB', 'PHR'], html: `<p>The thin vertical lines on the chart are <b>meridians</b> (lines of longitude). Every meridian runs exactly true north and south, so it is the reference for a <b>true</b> course.</p><p>Keep the edge on the course line and <b>slide</b> the plotter along it until the <b>center hole</b> sits on a meridian. If the course line doesn't cross one, imagine the line continued: sliding past the airports is fine.</p>` },
      { kind: 'place', route: ['MLB', 'PHR'], pose: a.ideal.measure, html: `<p>Slide the plotter along the line until the center hole is on a meridian (a vertical grid line), with the edge still on the course line.</p><p class="muted">Shift+drag, or keys A and D, slide along the edge without turning.</p>`,
        check: (pose) => edgeAlignment(pose, a.A, a.B, 1.5, 1.5).aligned && holeOnMeridian(pose), done: 'Hole on the meridian, edge on the course line.', show: a.ideal.protractor }
    ] },
    { id: 'read', title: 'Read the right number (the reciprocal trap)', steps: [
      { kind: 'card', route: ['MLB', 'PHR'], pose: a.ideal.protractor, zoom: true, html: `<p>Follow the meridian up from the center hole to where it crosses the protractor's arc. There are <b>two numbers</b> there: the outer scale shows <b>${fmtCourse(ro.outer)}</b>, the inner scale <b>${fmtCourse(ro.inner)}</b>. They are 180° apart: one is the course, the other is the way back (the <b>reciprocal</b>).</p><p>Decide with a quick look at the chart: is the flight going generally <b>east</b> (course 001-179) or <b>west</b> (181-359)?</p>` },
      { kind: 'choose', route: ['MLB', 'PHR'], pose: a.ideal.protractor, zoom: true, prompt: 'Millbrook to Port Halden heads east-southeast. Which is the true course?',
        choices: [fmtCourse(ro.outer), fmtCourse(ro.inner)], answer: 0, explain: `Eastbound means a course between 001 and 179: ${fmtCourse(ro.outer)}°.` },
      { kind: 'choose', route: ['FNW', 'CGP'], pose: b.ideal.protractor, zoom: true, prompt: 'Now Fenwick to Cedar Gap. The plotter is placed for you. Which is the true course?',
        choices: [fmtCourse(rb.outer), fmtCourse(rb.inner)], answer: 1, explain: `Fenwick to Cedar Gap goes west-northwest, so the course is between 181 and 359: ${fmtCourse(rb.inner)}°.` }
    ] },
    { id: 'parallel', title: 'North or south: a parallel and the inner scale', steps: [
      { kind: 'card', route: ['LKS', 'TLD'], html: `<p>When a course runs close to north or south, the meridian crosses the arc at a shallow angle, near the ends where it is hard to read. Use a <b>parallel</b> (a horizontal line of latitude) instead.</p><p>Put the center hole on the parallel and read the <b>small inner scale</b> near the hole, where the parallel crosses it. It is printed for exactly this case, with numbers near <b>360</b> and <b>180</b>.</p>` },
      { kind: 'place', route: ['LKS', 'TLD'], pose: PARK, html: `<p>Lay the edge along Larkspur to Tolland and slide until the center hole is on the <b>parallel</b> (the horizontal line at 38°30'N).</p>`,
        check: (pose) => edgeAlignment(pose, c.A, c.B, 1.5, 1.5).aligned && holeOnParallel(pose), done: 'Hole on the parallel.', show: c.ideal.protractor },
      { kind: 'choose', route: ['LKS', 'TLD'], pose: c.ideal.protractor, zoom: true, prompt: 'The inner scale shows two numbers where the parallel crosses it. Larkspur to Tolland heads north-northwest. Which is the true course?',
        choices: [fmtCourse(rc.south), fmtCourse(rc.north)], answer: 1, explain: `Northbound: ${fmtCourse(rc.north)}°. ${fmtCourse(rc.south)}° would be the way back.` }
    ] },
    { id: 'distance', title: 'Measure distance with the right scale', steps: [
      { kind: 'card', route: ['CGP', 'PHR'], html: `<p>The edges carry four scales. This chart is a <b>sectional</b> (1:500,000), so use a <b>SECTIONAL</b> scale. A WAC scale (1:1,000,000) on a sectional would make every distance look twice as long.</p><p>Aviation distances and speeds are in <b>nautical miles</b> (NM, 1 NM = 1.15 statute miles). The bottom edge has sectional NM; the row just inside it is sectional statute miles (SM).</p>` },
      { kind: 'choose', route: ['CGP', 'PHR'], prompt: 'Which scale measures nautical miles on this chart?', choices: ['Sectional nautical miles', 'Sectional statute miles', 'WAC nautical miles', 'WAC statute miles'], answer: 0,
        explain: 'Sectional chart, nautical miles: the scale right along the bottom edge.' },
      { kind: 'place', route: ['CGP', 'PHR'], pose: PARK, html: `<p>Lay the bottom edge along Cedar Gap to Port Halden with the scale's <b>0</b> (left end) on <b>Cedar Gap</b>.</p>`,
        check: (pose) => edgeAlignment(pose, d.A, d.B, 1.5, 1.5).aligned && zeroOn(pose, d.A), done: 'Zero on Cedar Gap.', show: d.ideal.measure },
      { kind: 'type', route: ['CGP', 'PHR'], pose: d.ideal.measure, zoom: 'B', prompt: 'Read the sectional NM scale at Port Halden. How many nautical miles?', answer: d.nm, tol: DIST_TOL, unit: 'NM',
        explain: `${d.nm.toFixed(0)} NM. Count the long ticks (every 10) then the short ones (every 1).` }
    ] },
    { id: 'magnetic', title: 'True course to magnetic course', steps: [
      { kind: 'card', html: `<p>The compass points to <b>magnetic</b> north, not true north. The angle between them is <b>variation</b>. The dashed magenta <b>isogonic line</b> on the chart shows it: <b>6°W</b> on this whole fictional chart. The compass roses around the VORs are turned by the same amount.</p><p>Magnetic course = true course <b>minus east</b>, <b>plus west</b> variation. The saying: <b>"East is least, west is best."</b></p>` },
      { kind: 'choose', prompt: 'True course 077°, variation 6°W. Magnetic course?', choices: ['071', '083', '257', '077'], answer: 1, explain: 'West is best: add. 077 + 6 = 083.' },
      { kind: 'choose', prompt: 'True course 250°, variation 8°E (a different chart). Magnetic course?', choices: ['258', '070', '242', '250'], answer: 2, explain: 'East is least: subtract. 250 - 8 = 242.' },
      { kind: 'choose', prompt: 'True course 356°, variation 6°W. Magnetic course?', choices: ['350', '002', '362', '176'], answer: 1, explain: '356 + 6 = 362, which wraps past 360 to 002.' }
    ] },
    { id: 'together', title: 'Put it together', steps: [
      { kind: 'card', html: `<p>The whole routine:</p><ol><li>Edge along the course line.</li><li>Center hole on a meridian (near north or south: a parallel, inner scale).</li><li>Read both numbers; pick the one that matches the direction of flight.</li><li>Distance: sectional, nautical miles, zero on the departure airport.</li><li>Magnetic course: add west variation, subtract east.</li></ol><p>Next, the <b>Measure</b> test: you place the plotter yourself and type the answers.</p>` }
    ] }
  ];
}

// ---------------- chart-symbol drill ----------------

export const SYMBOLS = [
  { id: 'twr-hard', group: 'airport', name: 'Towered airport, hard runway', note: 'Blue = control tower. A filled circle with the runway shown in white: a hard runway 1,500 to 8,069 ft.', sym: { airport: { towered: true, kind: 'hard', runways: [[30, 0]] } } },
  { id: 'nt-hard', group: 'airport', name: 'Non-towered airport, hard runway', note: 'Magenta = no control tower.', sym: { airport: { towered: false, kind: 'hard', runways: [[120, 0]] } } },
  { id: 'large', group: 'airport', name: 'Large airport, runway over 8,069 ft', note: 'No circle: the runway layout itself is drawn.', sym: { airport: { towered: true, kind: 'large', runways: [[-20, 9.4], [70, 6.5]] } } },
  { id: 'soft', group: 'airport', name: 'Airport, other than hard surface', note: 'An open circle: grass, dirt or gravel.', sym: { airport: { towered: false, kind: 'soft' } } },
  { id: 'private', group: 'airport', name: 'Private (restricted) airport', note: 'An R in the circle. Not for public use without permission.', sym: { airport: { towered: false, kind: 'private' } } },
  { id: 'heli', group: 'airport', name: 'Heliport', note: 'An H in the circle.', sym: { airport: { towered: false, kind: 'heliport' } } },
  { id: 'sea', group: 'airport', name: 'Seaplane base', note: 'An anchor.', sym: { airport: { towered: false, kind: 'seaplane' } } },
  { id: 'fuel', group: 'airport', name: 'Fuel available', note: 'Small tick marks around the airport symbol.', sym: { airport: { towered: false, kind: 'hard', runways: [[90, 0]], fuel: true } } },
  { id: 'beacon', group: 'airport', name: 'Rotating beacon', note: 'A small star by the airport symbol: a beacon that operates sunset to sunrise.', sym: { airport: { towered: false, kind: 'soft', beacon: true } } },
  { id: 'obst', group: 'obstruction', name: 'Obstruction under 1,000 ft above ground', note: 'Bold number = top in feet above sea level (MSL); number in parentheses = height above ground (AGL).', sym: { obstruction: { tall: false } } },
  { id: 'obst-tall', group: 'obstruction', name: 'Obstruction 1,000 ft or more above ground', note: 'The taller, doubled symbol.', sym: { obstruction: { tall: true } } },
  { id: 'obst-lit', group: 'obstruction', name: 'Lighted obstruction', note: 'Short rays at the top mean it is lit.', sym: { obstruction: { tall: false, lighted: true } } },
  { id: 'vor', group: 'navaid', name: 'VOR', note: 'A hexagon with a dot, usually inside a compass rose turned to magnetic north.', sym: { vor: true } },
  { id: 'iso', group: 'navaid', name: 'Isogonic line (magnetic variation)', note: 'A dashed magenta line labeled with the variation, such as 6°W.', sym: { iso: true } },
  { id: 'cls-b', group: 'airspace', name: 'Class B airspace', note: 'Solid blue lines.', sym: { ring: 'B' } },
  { id: 'cls-c', group: 'airspace', name: 'Class C airspace', note: 'Solid magenta lines.', sym: { ring: 'C' } },
  { id: 'cls-d', group: 'airspace', name: 'Class D airspace', note: 'A dashed blue line. The ceiling (hundreds of feet MSL) is in a dashed box.', sym: { ring: 'D' } },
  { id: 'cls-e', group: 'airspace', name: 'Class E from the surface', note: 'A dashed magenta line.', sym: { ring: 'E' } },
  { id: 'cls-e7', group: 'airspace', name: 'Class E from 700 ft above ground', note: 'A soft magenta band, shaded on the inside.', sym: { ring: 'E700' } },
  { id: 'cls-e12', group: 'airspace', name: 'Class E from 1,200 ft above ground', note: 'A soft blue band; the side with the shading has the 1,200 ft floor.', sym: { ring: 'E1200' } }
];

/**
 * Tiny Leitner-style drill state: items unlock three at a time; an item
 * is "known" after two right answers in a row. Pure: returns new state.
 */
export function drillStart() {
  return { unlocked: 0, streak: {}, seen: {}, last: null, turn: 0 };
}

export function drillNext(state, rand, items = SYMBOLS) {
  const s = { ...state, streak: { ...state.streak }, seen: { ...state.seen } };
  const known = (id) => (s.streak[id] || 0) >= 2;
  const active = items.slice(0, s.unlocked);
  // Unlock a new item (intro first) when everything unlocked is known, or at the start.
  if (s.unlocked < items.length && (s.unlocked < 3 || active.every((it) => known(it.id)) || active.filter((it) => !known(it.id)).length < 2)) {
    const it = items[s.unlocked];
    s.unlocked += 1;
    s.last = it.id;
    return { state: s, item: it, intro: true };
  }
  let pool = active.filter((it) => it.id !== s.last);
  const weak = pool.filter((it) => !known(it.id));
  if (weak.length && rand() < 0.75) pool = weak;
  if (!pool.length) pool = active;
  const it = pool[Math.floor(rand() * pool.length)];
  s.last = it.id;
  return { state: s, item: it, intro: false };
}

export function drillGrade(state, id, right) {
  const s = { ...state, streak: { ...state.streak }, seen: { ...state.seen }, turn: state.turn + 1 };
  s.streak[id] = right ? (s.streak[id] || 0) + 1 : 0;
  s.seen[id] = (s.seen[id] || 0) + 1;
  return s;
}

/** Four choices: the answer plus three from the same group when possible. Returns {choices, answer}. */
export function drillChoices(item, rand, items = SYMBOLS, unlocked = items.length) {
  const pool = items.slice(0, Math.max(unlocked, 4)).filter((it) => it.id !== item.id);
  const same = pool.filter((it) => it.group === item.group);
  const other = pool.filter((it) => it.group !== item.group);
  const pick = [];
  const take = (arr) => { while (arr.length && pick.length < 3) pick.push(arr.splice(Math.floor(rand() * arr.length), 1)[0]); };
  take([...same]); take([...other]);
  const all = [...pick, item];
  for (let i = all.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [all[i], all[j]] = [all[j], all[i]]; }
  return { choices: all, answer: all.indexOf(item) };
}

export { AIRPORTS, MERIDIANS, PARALLELS, lineAngleDiff };
