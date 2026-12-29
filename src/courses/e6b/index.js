// Manual flight computer: the calculator side (time, speed, distance and fuel
// on two log scales) and the wind side (true heading and ground speed from a
// wind triangle), worked on an on-screen computer (src/tools/flight-computer).
// The arithmetic follows FAA-H-8083-25C chapter 16 (Basic Calculations, Wind
// Triangle or Vector Analysis); the computer is our own drawing and design.

import fc from '../../tools/flight-computer/index.js';
import * as M from '../../tools/flight-computer/math.js';
import { workedLevel } from '../../lib/worked.js';
import { legFuelProblem } from './worked.js';

const { calcSvgInner, windSvgInner } = fc.pure;
const pick = (rng, list) => list[Math.floor(rng() * list.length)];
const between = (rng, lo, hi, step = 1) => lo + step * Math.floor(rng() * (Math.floor((hi - lo) / step) + 1));
const shuffle = (rng, list) => { const a = list.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const d3 = (n) => String(Math.round(M.wrap360(n)) === 0 ? 360 : Math.round(M.wrap360(n))).padStart(3, '0');
const clock = (min) => `${Math.floor(Math.round(min) / 60)}:${String(Math.round(min) % 60).padStart(2, '0')}`;
const r1 = (n) => Math.round(n * 10) / 10;
const sideOf = (wca) => (Math.round(wca) === 0 ? '0' : `${Math.round(wca) > 0 ? 'R' : 'L'}${Math.abs(Math.round(wca))}`);

// ---------------- items ----------------
const I = (id, group, short, label, title, text, answer) => ({ id, group, short, label, title, text, answer });
export const ITEMS = [
  I('c-index', 'calc-basics', '60▲', 'The speed index', 'The speed index: 60 minutes = one hour',
    'The calculator side has two log scales: the outer one is fixed (miles, gallons, knots) and the inner one turns (minutes). The red arrow at 60 on the inner scale is the speed index: an hour. Turn the inner disc to put it under a speed on the outer scale. Within about 1 percent counts.', 'Index under the speed'),
  I('c-decimal', 'calc-basics', '1.2', 'Placing the decimal', 'The computer gives digits; you place the decimal point',
    'Each scale is one cycle of numbers that repeats: "12" can mean 1.2, 12, 120 or 1,200. Estimate first (half an hour at 150 knots is about 75 miles), then place the decimal point so the answer makes sense.', 'Estimate, then place the decimal'),
  I('c-time', 'calc', 'TIME', 'Time en route', 'Time = distance ÷ ground speed',
    'Put the speed index (60) under the ground speed on the outer scale. Find the distance on the outer scale; the time in minutes is under it on the inner scale. Within 2 percent counts. You may type minutes (75) or hours:minutes (1:15).', 'Minutes under the distance'),
  I('c-dist', 'calc', 'DIST', 'Distance flown', 'Distance = ground speed × time',
    'Put the speed index under the ground speed. Find the time in minutes on the inner scale; the distance is over it on the outer scale. Within 2 percent counts.', 'Miles over the minutes'),
  I('c-speed', 'calc', 'GS', 'Ground speed', 'Ground speed = distance ÷ time',
    'Turn the inner disc until the minutes flown sit under the distance flown. The speed index (60) now points at the ground speed on the outer scale. Within 2 percent counts.', 'Speed over the index'),
  I('c-fuel', 'calc', 'GAL', 'Fuel used', 'Fuel = gallons per hour × time',
    'Same as distance: put the speed index under the fuel burn in gallons per hour, then read the gallons over the minutes. Use the time at your ground speed, not your airspeed, when there is wind. Within 3 percent counts.', 'Gallons over the minutes'),
  I('c-endur', 'calc', 'END', 'Endurance', 'How long the fuel lasts',
    'Put the speed index under the fuel burn (gallons per hour). Find the gallons on board on the outer scale; the minutes of flying are under it. Within 2 percent counts.', 'Minutes under the gallons'),
  I('w-rule', 'wind-steps', 'R+', 'Which way to correct', 'Wind from the right: add; from the left: subtract',
    'To hold a course in a crosswind, point the nose a little into the wind. Wind from the right of your course: turn right, so the true heading is the course plus the wind correction angle. Wind from the left: subtract.', 'Turn into the wind'),
  I('w-set', 'wind-steps', 'W→I', 'Wind under the index', 'Step 1: the wind direction under the TRUE INDEX',
    'On the wind side, turn the clear azimuth disc until the direction the wind blows from sits under the TRUE INDEX at the top. Drag the ring, or press Left and Right (Shift for 10 degrees).', 'Wind direction at the top'),
  I('w-dot', 'wind-steps', 'DOT', 'Mark the wind dot', 'Step 2: mark the wind dot above the grommet',
    'With the grommet (the center hole) on any arc, mark a pencil dot straight up from it by the wind speed: grommet on 100 and a 20-knot wind means a dot on the 120 arc. Tap Pencil and then the disc, or press W and S to move the pencil and M to mark.', 'Dot at the wind speed above the grommet'),
  I('w-course', 'wind-steps', 'TC→I', 'Course under the index', 'Step 3: the true course under the TRUE INDEX',
    'Turn the disc until your true course sits under the TRUE INDEX. The wind dot turns with the disc and moves off to the side the wind comes from.', 'True course at the top'),
  I('w-slide', 'wind-steps', 'TAS', 'Dot on the airspeed arc', 'Step 4: slide the dot onto the true airspeed arc',
    'Slide the card up or down (drag inside the disc, or Up and Down) until the dot sits on the arc for your true airspeed. Within about 1.5 knots counts.', 'Dot on the TAS arc'),
  I('w-read', 'wind-steps', 'RD', 'Read the answer', 'Step 5: ground speed at the grommet, correction at the dot',
    'Now the grommet sits on your ground speed. The dot sits on a wind correction line: count the degrees from the center line. A dot right of center means correct right (R); left means correct left (L).', 'Ground speed and correction angle'),
  I('w-heading', 'wind-steps', 'TH', 'True heading', 'True heading = true course ± correction',
    'Add a right correction to the true course; subtract a left one. True course 090 with 14 degrees left makes a true heading of 076.', 'Course plus right, minus left'),
  I('w-full', 'wind', 'ALL', 'A whole wind problem', 'The whole wind problem',
    'All the steps: wind direction under the index, dot up by the wind speed, true course under the index, dot onto the true airspeed arc, then read the ground speed and the correction and work out the true heading. Within 2 degrees and 3 knots counts.', 'True heading and ground speed')
];
const BY_ID = new Map(ITEMS.map((i) => [i.id, i]));

// ---------------- prompts ----------------
const tool = (side, start, fields = []) => ({ type: 'interactive', tool: 'flight-computer', start, options: { side, start, fields } });

/** A typed-answer check: within pct percent or abs units. */
function near(got, want, pct, abs) { return Number.isFinite(got) && (Math.abs(got - want) <= abs || M.pctError(got, want) <= pct); }

function calcPrompt(item, rng) {
  let q, want, unit, field, rot, opts = {}, pct = 2, abs = 1, txt;
  switch (item.id) {
    case 'c-time': {
      const gs = between(rng, 80, 170, 5), d = between(rng, 18, 240, 1);
      want = (60 * d) / gs; rot = M.rotFor(gs); unit = 'min'; field = { id: 'min', label: 'Time', unit: 'min', placeholder: 'min' }; opts.clock = true;
      q = `Ground speed ${gs} knots. How long to fly ${d} NM?`; txt = `${Math.round(want)} min (${clock(want)})`;
      break;
    }
    case 'c-dist': {
      const gs = between(rng, 80, 170, 5), t = between(rng, 8, 95, 1);
      want = (gs * t) / 60; rot = M.rotFor(gs); unit = 'NM'; field = { id: 'nm', label: 'Distance', unit: 'NM' };
      q = `Ground speed ${gs} knots for ${t} minutes. How far?`; txt = `${Math.round(want)} NM`;
      break;
    }
    case 'c-speed': {
      const t = between(rng, 10, 50, 1), gsTrue = between(rng, 75, 165, 1), d = Math.max(5, Math.round((gsTrue * t) / 60));
      want = (60 * d) / t; rot = M.rotFor(want); unit = 'kt'; field = { id: 'gs', label: 'Ground speed', unit: 'kt' };
      q = `You flew ${d} NM in ${t} minutes. What is your ground speed?`; txt = `${Math.round(want)} kt`;
      break;
    }
    case 'c-fuel': {
      const gph = between(rng, 60, 140, 5) / 10, t = between(rng, 20, 200, 5);
      want = (gph * t) / 60; rot = M.rotFor(gph * 10); unit = 'gal'; field = { id: 'gal', label: 'Fuel', unit: 'gal' }; pct = 3; abs = 0.3;
      q = `Fuel burn ${gph} gallons per hour. How much fuel for ${t} minutes (${clock(t)})?`; txt = `${r1(want)} gal`;
      break;
    }
    case 'c-endur': {
      const gph = between(rng, 60, 140, 5) / 10, gal = between(rng, 15, 50, 1);
      want = (60 * gal) / gph; rot = M.rotFor(gph * 10); unit = 'min'; field = { id: 'min', label: 'Endurance', unit: 'min', placeholder: 'min' }; opts.clock = true;
      q = `${gal} gallons usable at ${gph} gallons per hour. How long can you fly (no reserve)?`; txt = `${Math.round(want)} min (${clock(want)})`;
      break;
    }
  }
  const answerStr = unit === 'gal' ? String(r1(want)) : String(Math.round(want));
  return {
    label: item.label, items: [item.id], question: q, hint: 'Turn the inner disc (drag or arrow keys), read the answer, type it and press Enter.',
    scene: null, answer: tool('calc', { rot: 0 }, [field]), text: txt, show: { rot },
    solution: { rot, [field.id]: answerStr },
    check: (v) => {
      const got = M.parseNumber(v?.[field.id], opts);
      return { correct: near(got, want, pct, abs), expected: txt, detail: `${item.title}: ${txt}. Set the index ${item.id === 'c-speed' ? 'by putting the minutes under the miles' : 'under ' + (item.id === 'c-fuel' || item.id === 'c-endur' ? 'the gallons per hour' : 'the speed')}.` };
    }
  };
}

function indexPrompt(item, rng) {
  const s = between(rng, 70, 180, 5);
  const rot = M.rotFor(s);
  return { label: item.label, items: [item.id], question: `Set the speed index (the red 60 arrow) under ${s} knots on the outer scale, then press Enter.`,
    hint: 'Drag the inner disc or use the arrow keys (Shift for bigger steps).', scene: null, answer: tool('calc', { rot: M.wrap360(between(rng, 0, 359)) }),
    text: `Index under ${s}`, show: { rot }, solution: { rot },
    check: (v) => { const got = M.outerOver(v?.rot ?? 0, 60); const ok = M.pctError(M.placeDecimal(got, s), s) <= 1.2;
      return { correct: ok, expected: `Index under ${s}`, detail: ok ? 'The index points at the speed.' : `The index pointed at about ${Math.round(M.placeDecimal(got, s))}; within 1 percent of ${s} counts.` }; } };
}

function decimalPrompt(item, rng) {
  // The scale shows only digits: 7.5, 75 and 750 all read "75". Use answers with two clean digits.
  const digits = (v) => Math.round(10 * 10 ** (Math.log10(v) - Math.floor(Math.log10(v))) * 1000) / 1000;
  const clean = (v) => Number.isInteger(digits(v)) && digits(v) < 100;
  const cases = [
    () => { const gs = pick(rng, [90, 100, 120, 130, 140, 150, 160]), t = pick(rng, [6, 12, 18, 24, 30, 36, 42, 48]); const v = (gs * t) / 60; return { q: `Index under ${gs} knots. Over ${t} minutes the outer scale reads "${digits(v)}". How far is it?`, right: v, unit: 'NM', rot: M.rotFor(gs) }; },
    () => { const gph = pick(rng, [6, 7, 8, 9, 10, 12]), t = pick(rng, [10, 20, 30, 40, 45, 50, 90, 120, 150]); const v = (gph * t) / 60; return { q: `Index under ${gph} gallons per hour. Over ${t} minutes the outer scale reads "${digits(v)}". How much fuel?`, right: v, unit: 'gal', rot: M.rotFor(gph * 10) }; }
  ];
  let c;
  do c = pick(rng, cases)(); while (!clean(c.right));
  const fmt = (n) => `${n >= 100 ? Math.round(n).toLocaleString('en-US') : String(Math.round(n * 100) / 100)} ${c.unit}`;
  const opts = shuffle(rng, [c.right / 10, c.right, c.right * 10]);
  const ans = opts.indexOf(c.right);
  const right = fmt(c.right);
  return { label: item.label, items: [item.id], question: c.q, hint: 'Press 1-3.', scene: { calc: c.rot }, answer: { type: 'choose', options: opts.map((o) => ({ label: fmt(o) })) },
    text: right, solution: ans, check: (i) => ({ correct: Number(i) === ans, expected: right, detail: 'Estimate first, then place the decimal point.' }) };
}

/** A wind problem with whole-number inputs and a sensible correction. */
export function windProblem(rng) {
  for (;;) {
    const tc = between(rng, 5, 360, 5), tas = between(rng, 90, 160, 5), ws = between(rng, 8, 30, 1);
    const wd = M.wrap360(tc + pick(rng, [-1, 1]) * between(rng, 20, 160, 10));
    const t = M.windTriangle({ tc, tas, wd: wd === 0 ? 360 : wd, ws });
    if (t && Math.abs(t.wca) >= 2) return { tc, tas, wd: wd === 0 ? 360 : wd, ws, ...t };
  }
}

function windPrompt(item, rng) {
  const p = windProblem(rng);
  const W = `Wind from ${d3(p.wd)} at ${p.ws} knots`;
  const solved = M.solvedWindSide(p);
  const base = { label: item.label, items: [item.id], scene: null, problem: p };
  const hintTurn = 'Drag the ring or press Left and Right (Shift for 10°). Enter checks.';
  switch (item.id) {
    case 'w-rule': {
      const fromRight = p.wca > 0;
      const opts = ['Right: heading more than the course', 'Left: heading less than the course', 'No correction: fly the course'];
      const ans = fromRight ? 0 : 1;
      return { ...base, question: `True course ${d3(p.tc)}. ${W}. Which way do you correct?`, hint: 'Press 1-3.', scene: { wind: { az: p.tc, slide: 100, dot: null }, arrow: p.wd },
        answer: { type: 'choose', options: opts.map((o) => ({ label: o })) }, text: opts[ans], solution: ans,
        check: (i) => ({ correct: Number(i) === ans, expected: opts[ans], detail: `The wind is from the ${fromRight ? 'right' : 'left'} of ${d3(p.tc)}: turn ${fromRight ? 'right' : 'left'} into it.` }) };
    }
    case 'w-heading': {
      const w = Math.round(p.wca), th = M.wrap360(p.tc + w);
      const opts = shuffle(rng, [th, M.wrap360(p.tc - w), p.tc].map(d3));
      const right = d3(th); const ans = opts.indexOf(right);
      return { ...base, question: `True course ${d3(p.tc)}. The wind correction is ${Math.abs(w)}° ${w > 0 ? 'right' : 'left'}. What is the true heading?`, hint: 'Press 1-3.',
        answer: { type: 'choose', options: opts.map((o) => ({ label: o })) }, text: right, solution: ans,
        check: (i) => ({ correct: Number(i) === ans, expected: right, detail: `${w > 0 ? 'Right: add' : 'Left: subtract'}. ${d3(p.tc)} ${w > 0 ? '+' : '−'} ${Math.abs(w)} = ${right}.` }) };
    }
    case 'w-set': {
      const start = { az: M.wrap360(p.wd + pick(rng, [-1, 1]) * between(rng, 40, 140, 10)), slide: 100, dot: null };
      return { ...base, question: `${W}. Step 1: turn the wind direction under the TRUE INDEX.`, hint: hintTurn, answer: tool('wind', start),
        text: `${d3(p.wd)} under the index`, show: { ...start, az: p.wd }, solution: { ...start, az: p.wd },
        check: (v) => ({ correct: M.angleError(v.az, p.wd) <= 1, expected: `${d3(p.wd)} under the index`, detail: `The disc showed ${d3(v.az)}.` }) };
    }
    case 'w-dot': {
      const slide = pick(rng, [60, 80, 100, 120]);
      const start = { az: p.wd, slide, dot: null };
      const sol = { ...start, dot: { angle: p.wd, h: p.ws } };
      return { ...base, question: `${W}. The wind direction is under the index and the grommet is on ${slide}. Step 2: mark the wind dot.`, hint: 'Pencil, then tap above the grommet; or W/S and M. Enter checks.',
        answer: tool('wind', start), text: `Dot ${p.ws} knots above the grommet`, show: sol, solution: sol,
        check: (v) => { const ok = !!v.dot && M.angleError(v.dot.angle, p.wd) <= 1 && Math.abs(v.dot.h - p.ws) <= 1;
          return { correct: ok, expected: `Dot on the ${slide + p.ws} arc`, detail: v.dot ? `Your dot was ${v.dot.h} knots up${M.angleError(v.dot.angle, p.wd) > 1 ? `, marked with ${d3(v.dot.angle)} at the index` : ''}; the wind is ${p.ws} knots.` : 'No dot was marked.' }; } };
    }
    case 'w-course': {
      const start = { az: p.wd, slide: 100, dot: { angle: p.wd, h: p.ws } };
      return { ...base, question: `${W}, dot marked. True course ${d3(p.tc)}. Step 3: turn the course under the TRUE INDEX.`, hint: hintTurn,
        answer: tool('wind', start), text: `${d3(p.tc)} under the index`, show: { ...start, az: p.tc }, solution: { ...start, az: p.tc },
        check: (v) => ({ correct: M.angleError(v.az, p.tc) <= 1 && !!v.dot, expected: `${d3(p.tc)} under the index`, detail: `The disc showed ${d3(v.az)}.` }) };
    }
    case 'w-slide': {
      const start = { az: p.tc, slide: Math.round(p.gs + pick(rng, [-1, 1]) * between(rng, 15, 35)), dot: { angle: p.wd, h: p.ws } };
      return { ...base, question: `${W}, course ${d3(p.tc)} at the index. True airspeed ${p.tas} knots. Step 4: put the dot on the airspeed arc.`, hint: 'Drag inside the disc or press Up and Down (Shift for 10). Enter checks.',
        answer: tool('wind', start), text: `Dot on the ${p.tas} arc`, show: solved, solution: { ...start, slide: Math.round(p.gs * 2) / 2 },
        check: (v) => { const r = M.windSideReadout({ ...start, ...v, dot: start.dot }); const ok = Math.abs(r.dotSpeed - p.tas) <= 1.5;
          return { correct: ok, expected: `Dot on the ${p.tas} arc`, detail: `The dot was on about ${Math.round(r.dotSpeed)}.` }; } };
    }
    case 'w-read': {
      const start = { ...solved, slide: Math.round(p.gs * 2) / 2 };
      const txt = `GS ${Math.round(p.gs)} kt, correction ${sideOf(p.wca)}`;
      return { ...base, question: `The computer is set for a true airspeed of ${p.tas} knots. Step 5: read the ground speed and the wind correction (L or R).`, hint: 'Type both (R7 or L7) and press Enter.',
        answer: tool('wind', start, [{ id: 'gs', label: 'GS', unit: 'kt' }, { id: 'wca', label: 'WCA', unit: '°', text: true, placeholder: 'R/L' }]), text: txt, show: start,
        solution: { ...start, gs: String(Math.round(p.gs)), wca: sideOf(p.wca) },
        check: (v) => { const gs = M.parseNumber(v.gs), w = M.parseNumber(v.wca, { side: true });
          const ok = near(gs, p.gs, 0, 2) && Number.isFinite(w) && Math.abs(w - p.wca) <= 1.5;
          return { correct: ok, expected: txt, detail: `Ground speed is under the grommet; the dot is ${p.wca > 0 ? 'right' : 'left'} of center, ${Math.abs(Math.round(p.wca))}°.` }; } };
    }
    case 'w-full': {
      const start = { az: 0, slide: 100, dot: null };
      const txt = `TH ${d3(p.th)}, GS ${Math.round(p.gs)} kt`;
      return { ...base, question: `True course ${d3(p.tc)}, true airspeed ${p.tas} knots, ${W.toLowerCase()}. Find the true heading and ground speed.`,
        hint: 'Set the wind, mark the dot, set the course, slide to the airspeed, read. Type both and press Enter.',
        answer: tool('wind', start, [{ id: 'th', label: 'TH', unit: '°' }, { id: 'gs', label: 'GS', unit: 'kt' }]), text: txt, show: solved,
        solution: { ...start, th: d3(p.th), gs: String(Math.round(p.gs)) },
        check: (v) => { const th = M.parseNumber(v.th), gs = M.parseNumber(v.gs);
          const ok = Number.isFinite(th) && M.angleError(th, p.th) <= 2 && near(gs, p.gs, 0, 3);
          return { correct: ok, expected: txt, detail: `Correction ${sideOf(p.wca)}: ${d3(p.tc)} ${p.wca > 0 ? '+' : '−'} ${Math.abs(Math.round(p.wca))} = ${d3(p.th)}; ground speed ${Math.round(p.gs)}.` }; } };
    }
  }
  return null;
}

export function makePrompt(itemId, rng) {
  const item = BY_ID.get(itemId);
  if (item.id === 'c-index') return indexPrompt(item, rng);
  if (item.id === 'c-decimal') return decimalPrompt(item, rng);
  if (item.group === 'calc') return calcPrompt(item, rng);
  return windPrompt(item, rng);
}

// ---------------- pictures ----------------
const SVGNS = 'http://www.w3.org/2000/svg';
export function sceneHtml(scene, size) {
  let inner = '', label = 'Manual flight computer';
  if (scene.calc !== undefined) { inner = calcSvgInner(scene.calc); label = 'Manual flight computer, calculator side'; }
  else if (scene.wind) {
    inner = windSvgInner(scene.wind);
    label = 'Manual flight computer, wind side';
    if (scene.arrow !== undefined) {
      // An arrow showing where the wind comes from, relative to the course at the top.
      const a = M.wrap360(scene.arrow - scene.wind.az) * Math.PI / 180;
      const x1 = 92 * Math.sin(a), y1 = -92 * Math.cos(a), x2 = 40 * Math.sin(a), y2 = -40 * Math.cos(a);
      inner += `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="#1d5fb4" stroke-width="3"/><circle cx="${x2.toFixed(1)}" cy="${y2.toFixed(1)}" r="4" fill="#1d5fb4"/>`;
      label += ', with an arrow from the wind direction';
    }
  }
  return `<svg xmlns="${SVGNS}" viewBox="-100 -100 200 200" width="${size}" height="${size}" role="img" aria-label="${label}" font-family="Arial, Helvetica, sans-serif" style="display:block;border-radius:50%">${inner}</svg>`;
}

const EX = { tc: 90, tas: 120, wd: 45, ws: 40 }; // FAA-H-8083-25C, Figure 16-21: TH 076, GS 88
function introScene(id) {
  const t = M.windTriangle(EX);
  switch (id) {
    case 'c-index': case 'c-time': case 'c-dist': return { calc: M.rotFor(140) };
    case 'c-speed': return { calc: M.rotFor(120) };
    case 'c-fuel': case 'c-endur': return { calc: M.rotFor(80) };
    // scene-setting picture slot (AI art, delivered later): only on this card, whose lesson is estimating, never
    // on a card where the learner reads a scale; the code-drawn computer stays until it lands and in every question
    case 'c-decimal': return { calc: M.rotFor(150), figure: 'e6b-planning-table' };
    case 'w-rule': return { wind: { az: 90, slide: 100, dot: null }, arrow: 135 };
    case 'w-set': return { wind: { az: EX.wd, slide: 100, dot: null } };
    case 'w-dot': return { wind: { az: EX.wd, slide: 100, dot: { angle: EX.wd, h: EX.ws } } };
    case 'w-course': return { wind: { az: EX.tc, slide: 100, dot: { angle: EX.wd, h: EX.ws } } };
    default: return { wind: { az: EX.tc, slide: Math.round(t.gs), dot: { angle: EX.wd, h: EX.ws } } };
  }
}

const POOLS = Object.fromEntries(['calc-basics', 'calc', 'wind-steps', 'wind'].map((g) => [g, ITEMS.filter((i) => i.group === g).map((i) => i.id)]));

export const course = {
  id: 'e6b',
  kind: 'visual',
  title: 'Manual flight computer',
  summary: 'The round slide-rule flight computer, on screen: time, speed, distance and fuel on the calculator side, and true heading and ground speed from the wind on the wind side. Generic, not any one maker\'s computer.',
  items: ITEMS,
  pools: { ...POOLS, all: ITEMS.map((i) => i.id), worked: ['c-fuel'] },
  startSet: { 'calc-basics': 2, calc: 2, 'wind-steps': 3, wind: 1 },
  levels: [
    { id: 'calc-basics', title: 'Calculator side: the scales', pool: 'calc-basics', single: true, make: (ctx) => makePrompt(ctx.pick('calc-basics').id, ctx.rng) },
    { id: 'calc', title: 'Time, speed, distance, fuel', pool: 'calc', single: true, make: (ctx) => makePrompt(ctx.pick('calc').id, ctx.rng) },
    { id: 'wind-steps', title: 'Wind side, step by step', pool: 'wind-steps', single: true, make: (ctx) => makePrompt(ctx.pick('wind-steps').id, ctx.rng) },
    { id: 'wind', title: 'Whole wind problems', pool: 'wind', single: true, make: (ctx) => makePrompt(ctx.pick('wind').id, ctx.rng) },
    workedLevel({ 'c-fuel': legFuelProblem }, { title: 'Worked examples: time and fuel' })
  ],
  autoLevel(cards, rng) { return this.levels[Math.floor(rng() * this.levels.length)]; },
  itemById: (id) => BY_ID.get(id) || null,
  gridLabel: (item) => ({ big: item.short, small: item.label }),
  intro(itemId) { const it = BY_ID.get(itemId); return { title: it.title, text: it.text, scene: introScene(itemId), answer: it.answer }; },
  renderScene(container, scene, { size = 280, thumb = false } = {}) {
    container.innerHTML = '';
    if (!scene) return;
    container.innerHTML = sceneHtml(scene, thumb ? Math.min(size, 140) : size);
  },
  keysLine: 'Drag the computer or use the arrow keys; type answers in the boxes; Enter checks; ? shows the answer.',
  sources: [
    { title: "Pilot's Handbook of Aeronautical Knowledge, FAA-H-8083-25C: Chapter 16 Navigation: Basic Calculations (time, distance, ground speed, fuel consumption), Flight Computers, Wind Triangle or Vector Analysis (Figures 16-19 to 16-22)", url: 'https://www.faa.gov/regulationspolicies/handbooksmanuals/aviation/phak/chapter-16-navigation' },
    { title: 'The on-screen computer is our own design and drawing: its wind side does the same vector arithmetic as the wind triangle in Chapter 16, and its results are tested against computed wind triangles', url: 'https://github.com/lewismoten/avioweave-ground-school' }
  ]
};

export default course;
