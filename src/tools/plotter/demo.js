// Standalone page for the plotter tool: lessons, the measuring test and
// the chart-symbol drill. Depends only on the modules in this folder.
//
// Rules this page follows: nothing is timed or scored without a key press;
// every new idea is taught before it is tested; single answers take one
// key; questions start with a visible change; it fits without scrolling.

import { chartSvg, VIEWBOX, airportSymbol, obstructionSymbol, vorSymbol, compassRose, airspaceRing, COLORS, HEIGHT, WIDTH, CHART } from './chart.js';
import { plotterSvg, attachPlotter, PLOTTER } from './plotter.js';
import { fmtCourse, localToChart } from './geometry.js';
import {
  lessons as makeLessons, nextQuestion, gradeAnswer, rng, PARK, routeInfo,
  SYMBOLS, drillStart, drillNext, drillGrade, drillChoices
} from './course.js';

const $ = (s, el = document) => el.querySelector(s);
const svg = $('#chart'), art = $('#chart-art'), overlay = $('#overlay'), overlayTop = $('#overlay-top');
const pg = $('#plotter'), side = $('#side');
const SVGNS = 'http://www.w3.org/2000/svg';

art.innerHTML = chartSvg();
pg.innerHTML = plotterSvg();
const VB = { x: VIEWBOX[0], y: VIEWBOX[1], w: VIEWBOX[2], h: VIEWBOX[3] };
svg.setAttribute('viewBox', VIEWBOX.join(' '));

const params = new URLSearchParams(location.search);
const rand = rng(Number(params.get('seed')) || Date.now());
const STORE_KEY = 'avioweave-gs-plotter-v1';
const store = (() => {
  try { return JSON.parse(localStorage.getItem(STORE_KEY)) || {}; } catch { return {}; }
})();
store.done = store.done || [];
store.stats = store.stats || { right: 0, wrong: 0, reciprocal: 0 };
const save = () => { try { localStorage.setItem(STORE_KEY, JSON.stringify(store)); } catch { /* private mode */ } };

const LESSONS = makeLessons();
const state = {
  mode: 'learn', lesson: 0, step: 0, stepDone: false, locked: false,
  q: null, history: [], graded: false, revealed: false, timers: [],
  drill: drillStart(), drillItem: null, drillIntro: false, drillChoice: null, drillAnswered: false,
  zoom: false, serial: 0, results: []
};

const plotter = attachPlotter(svg, pg, {
  pose: PARK,
  locked: () => state.locked,
  onChange: (pose) => onPlotterChange(pose)
});

// ---------- helpers ----------
function clearTimers() { state.timers.forEach(clearTimeout); state.timers = []; }
function later(fn, ms) { const t = setTimeout(fn, ms); state.timers.push(t); return t; }
function el(tag, attrs = {}, html = '') {
  const e = document.createElementNS(SVGNS, tag);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
  if (html) e.innerHTML = html;
  return e;
}
function setZoom(on, center) {
  state.zoom = !!on;
  $('#zoom-btn').setAttribute('aria-pressed', String(state.zoom));
  if (!state.zoom) { svg.setAttribute('viewBox', VIEWBOX.join(' ')); return; }
  const c = center || plotter.pose;
  const k = 2.4, w = VB.w / k, h = VB.h / k;
  const x = Math.min(Math.max(c.x - w / 2, VB.x), VB.x + VB.w - w);
  const y = Math.min(Math.max(c.y - h / 2, VB.y), VB.y + VB.h - h);
  svg.setAttribute('viewBox', `${x.toFixed(2)} ${y.toFixed(2)} ${w.toFixed(2)} ${h.toFixed(2)}`);
}
function drawRoute(route, { pulse = false } = {}) {
  overlay.innerHTML = ''; overlayTop.innerHTML = '';
  if (!route) return;
  const r = routeInfo(route[0], route[1]);
  overlay.appendChild(el('line', { class: 'course-line', x1: r.A.x, y1: r.A.y, x2: r.B.x, y2: r.B.y }));
  for (const [p, label] of [[r.A, 'FROM'], [r.B, 'TO']]) {
    const g = el('g', { transform: `translate(${p.x} ${p.y})`, 'pointer-events': 'none' });
    g.appendChild(el('circle', { r: 4.2, fill: 'none', stroke: '#ff6a00', 'stroke-width': 0.6 }));
    if (pulse) g.appendChild(el('circle', { r: 5, class: 'pulse' }));
    const t = el('text', { class: 'ring-label', x: -5, y: -5.5, 'text-anchor': 'end' }); t.textContent = label;
    g.appendChild(t);
    overlayTop.appendChild(g);
  }
}
function hiliteLine(ideal) {
  const p = ideal.protractor;
  const attrs = ideal.useParallel ? { x1: 0, y1: p.y, x2: WIDTH, y2: p.y } : { x1: p.x, y1: 0, x2: p.x, y2: HEIGHT };
  overlay.appendChild(el('line', { class: 'line-hilite', ...attrs }));
}
function choiceButtons(choices, onPick) {
  const box = document.createElement('div'); box.className = 'choices';
  choices.forEach((c, i) => {
    const b = document.createElement('button');
    b.innerHTML = `<kbd>${i + 1}</kbd><span>${c}</span>`;
    b.dataset.i = i;
    b.addEventListener('click', () => onPick(i));
    box.appendChild(b);
  });
  return box;
}

// ---------- tabs ----------
for (const b of document.querySelectorAll('.pl-tabs button')) b.addEventListener('click', () => setMode(b.dataset.mode));
$('#zoom-btn').addEventListener('click', () => setZoom(!state.zoom));

function setMode(mode) {
  clearTimers();
  state.mode = mode;
  for (const b of document.querySelectorAll('.pl-tabs button')) b.setAttribute('aria-selected', String(b.dataset.mode === mode));
  state.locked = false;
  pg.style.display = mode === 'symbols' ? 'none' : '';
  setZoom(false);
  overlay.innerHTML = ''; overlayTop.innerHTML = '';
  if (mode === 'learn') startStep();
  else if (mode === 'measure') newQuestion();
  else startDrill();
}

// ---------- learn ----------
function lessonList() {
  const box = document.createElement('div'); box.className = 'lesson-list';
  LESSONS.forEach((l, i) => {
    const b = document.createElement('button');
    b.textContent = `${i + 1}`;
    b.title = l.title;
    if (store.done.includes(l.id)) b.classList.add('done');
    if (i === state.lesson) b.classList.add('current');
    b.addEventListener('click', () => { state.lesson = i; state.step = 0; startStep(); });
    box.appendChild(b);
  });
  return box;
}

function currentStep() { return LESSONS[state.lesson].steps[state.step]; }

function startStep() {
  clearTimers();
  state.stepDone = false; state.locked = false; state.serial++;
  const L = LESSONS[state.lesson], st = currentStep();
  drawRoute(st.route);
  if (st.pose) plotter.set(st.pose, 'lesson');
  if (st.zoom === 'B' && st.route) { const r = routeInfo(st.route[0], st.route[1]); setZoom(true, r.B); }
  else setZoom(!!st.zoom);
  state.locked = st.kind === 'choose' && !!st.pose; // keep a placed plotter still while reading it
  side.innerHTML = '';
  side.appendChild(lessonList());
  const card = document.createElement('div'); card.className = 'card q-start'; card.id = 'step-card';
  card.dataset.kind = st.kind;
  card.innerHTML = `<div class="step-title">Lesson ${state.lesson + 1} of ${LESSONS.length} · step ${state.step + 1} of ${L.steps.length}</div><h2>${L.title}</h2>`;
  const body = document.createElement('div'); body.style.marginTop = '8px';
  if (st.html) body.innerHTML = st.html;
  if (st.prompt) { const p = document.createElement('p'); p.innerHTML = `<b>${st.prompt}</b>`; body.appendChild(p); }
  card.appendChild(body);
  if (st.kind === 'choose') card.appendChild(choiceButtons(st.choices, (i) => pickLesson(i)));
  if (st.kind === 'type') {
    const g = document.createElement('div'); g.className = 'answer-grid';
    g.innerHTML = `<label for="lesson-input">Answer</label><input id="lesson-input" inputmode="decimal" autocomplete="off"><span>${st.unit || ''}</span>`;
    card.appendChild(g);
  }
  const fb = document.createElement('div'); fb.className = 'feedback'; fb.id = 'feedback';
  card.appendChild(fb);
  const row = document.createElement('div'); row.className = 'row';
  if (st.kind === 'card') {
    const b = document.createElement('button'); b.className = 'primary'; b.id = 'next-btn'; b.textContent = 'Next (Space)';
    b.addEventListener('click', advanceStep); row.appendChild(b);
  } else if (st.kind === 'place') {
    row.innerHTML = '<span class="hint">Press <kbd>?</kbd> to see it done.</span>';
  }
  card.appendChild(row);
  side.appendChild(card);
  if (st.kind === 'type') $('#lesson-input').focus();
  else if (st.kind === 'place') pg.focus({ preventScroll: true });
  else $('#next-btn')?.focus({ preventScroll: true });
  if (st.kind === 'place' && st.check(plotter.pose)) stepPlaced();
}

function advanceStep() {
  clearTimers();
  const L = LESSONS[state.lesson];
  if (state.step + 1 < L.steps.length) { state.step++; startStep(); return; }
  if (!store.done.includes(L.id)) { store.done.push(L.id); save(); }
  if (state.lesson + 1 < LESSONS.length) { state.lesson++; state.step = 0; startStep(); return; }
  // All lessons done.
  side.innerHTML = '';
  side.appendChild(lessonList());
  const card = document.createElement('div'); card.className = 'card q-start'; card.id = 'step-card'; card.dataset.kind = 'finished';
  card.innerHTML = '<h2>Lessons done</h2><p>Ready to measure on your own? The test asks for true course and distance between two airports; you place the plotter and type what you read.</p>';
  const b = document.createElement('button'); b.className = 'primary'; b.id = 'next-btn'; b.textContent = 'Start the Measure test (Enter)';
  b.addEventListener('click', () => setMode('measure'));
  card.appendChild(b); side.appendChild(card); b.focus();
  state.finishedLessons = true;
}

function onPlotterChange(pose) {
  if (state.mode !== 'learn' || state.stepDone) return;
  const st = currentStep();
  if (st.kind === 'place' && st.check(pose)) stepPlaced();
}

function stepPlaced() {
  const st = currentStep();
  state.stepDone = true;
  const fb = $('#feedback'); fb.className = 'feedback ok'; fb.textContent = '✓ ' + (st.done || 'Done.');
  later(advanceStep, 1100);
}

function pickLesson(i) {
  const st = currentStep();
  if (st.kind !== 'choose' || state.stepDone) return;
  state.stepDone = true;
  const btns = side.querySelectorAll('.choices button');
  btns[st.answer].classList.add('right');
  const fb = $('#feedback');
  if (i === st.answer) { fb.className = 'feedback ok'; fb.textContent = '✓ ' + st.explain; later(advanceStep, 1800); }
  else {
    btns[i].classList.add('wrong');
    fb.className = 'feedback bad'; fb.innerHTML = `Not quite. ${st.explain} <span class="hint">Space to go on.</span>`;
    later(advanceStep, 6000);
  }
}

function typeLesson() {
  const st = currentStep();
  const inp = $('#lesson-input');
  if (state.stepDone) { advanceStep(); return; }
  const v = parseFloat(inp.value);
  if (!Number.isFinite(v)) return;
  state.stepDone = true;
  const fb = $('#feedback');
  if (Math.abs(v - st.answer) <= st.tol) { inp.classList.add('right'); fb.className = 'feedback ok'; fb.textContent = '✓ ' + st.explain; later(advanceStep, 1800); }
  else { inp.classList.add('wrong'); fb.className = 'feedback bad'; fb.innerHTML = `${st.explain} <span class="hint">Enter to go on.</span>`; later(advanceStep, 8000); }
}

function revealLesson() {
  const st = currentStep();
  if (st.kind === 'place' && st.show && !state.stepDone) plotter.animateTo(st.show, 700);
}

// ---------- measure test ----------
function newQuestion() {
  clearTimers();
  state.graded = false; state.revealed = false; state.locked = false;
  state.q = nextQuestion(rand, state.history);
  state.history.push(state.q);
  state.serial++;
  const q = state.q;
  setZoom(false);
  plotter.set(PARK, 'park');
  drawRoute([q.from, q.to], { pulse: true });
  side.innerHTML = '';
  const card = document.createElement('div'); card.className = 'card q-start'; card.id = 'q-card'; card.dataset.serial = q.serial;
  card.innerHTML = `
    <div class="qhead"><div class="qmark" id="qmark">?</div><div><div class="step-title">Question ${q.serial}</div>
    <div class="route-big">${q.A.short} → ${q.B.short}</div></div></div>
    <p style="margin-top:8px">Measure the <b>true course</b> and <b>distance</b> from <b>${q.A.short}</b> to <b>${q.B.short}</b>.${q.askMagnetic ? ` Then give the <b>magnetic course</b> (variation ${CHART.variation.deg}°${CHART.variation.dir}).` : ''}</p>
    <div class="answer-grid">
      <label for="ans-tc">True course</label><input id="ans-tc" inputmode="numeric" autocomplete="off" maxlength="3"><span>°</span>
      <label for="ans-nm">Distance</label><input id="ans-nm" inputmode="decimal" autocomplete="off" maxlength="5"><span>NM</span>
      ${q.askMagnetic ? '<label for="ans-mc">Magnetic course</label><input id="ans-mc" inputmode="numeric" autocomplete="off" maxlength="3"><span>°</span>' : ''}
    </div>
    <div class="feedback" id="feedback"></div>
    <div class="row"><button class="primary" id="check-btn">Check (Enter)</button><span class="hint" id="q-hint">Tab moves between boxes. <kbd>?</kbd> shows the answer.</span></div>
    <div class="bar" id="next-bar" hidden><i></i></div>`;
  side.appendChild(card);
  const s = store.stats;
  const t = document.createElement('div'); t.className = 'tally'; t.id = 'tally';
  t.textContent = `This session: ${state.results.filter((r) => r).length} right of ${state.results.length}. All time: ${s.right} right, ${s.wrong} to review.`;
  side.appendChild(t);
  const tip = document.createElement('div'); tip.className = 'card muted'; tip.id = 'q-tip';
  tip.innerHTML = 'Edge on the line, hole on a meridian (near north or south: a parallel and the inner scale), pick the number that matches the direction, sectional NM for distance. <b>Z</b> zooms around the plotter.';
  side.appendChild(tip);
  $('#check-btn').addEventListener('click', submitMeasure);
  $('#ans-tc').focus({ preventScroll: true });
}

function fieldsOf() { return ['ans-tc', 'ans-nm', 'ans-mc'].map((id) => $('#' + id)).filter(Boolean); }

function submitMeasure() {
  if (state.graded) { newQuestion(); return; }
  const fields = fieldsOf();
  const empty = fields.find((f) => f.value.trim() === '');
  if (empty) { empty.focus(); return; } // never grade an unfinished answer
  const q = state.q;
  const res = gradeAnswer(q, { course: $('#ans-tc').value, distance: $('#ans-nm').value, magnetic: $('#ans-mc')?.value });
  state.graded = true;
  $('#q-tip').hidden = true; $('#q-hint').hidden = true;
  state.results.push(res.ok);
  store.stats[res.ok ? 'right' : 'wrong']++;
  if (res.course.result === 'reciprocal') store.stats.reciprocal++;
  save();
  $('#ans-tc').classList.add(res.course.result === 'ok' ? 'right' : 'wrong');
  $('#ans-nm').classList.add(res.distance.result === 'ok' ? 'right' : 'wrong');
  if ($('#ans-mc')) $('#ans-mc').classList.add(res.magnetic && res.magnetic.result === 'ok' ? 'right' : 'wrong');
  const mark = $('#qmark'); mark.textContent = res.ok ? '✓' : '✗'; mark.className = 'qmark ' + (res.ok ? 'ok' : 'bad');
  const fb = $('#feedback');
  fb.dataset.result = res.ok ? 'ok' : 'wrong';
  fb.dataset.course = res.course.result; fb.dataset.distance = res.distance.result;
  $('#check-btn').textContent = 'Next (Enter)';
  if (res.ok) {
    fb.className = 'feedback ok';
    fb.textContent = `✓ ${fmtCourse(q.tc)}° true, ${q.nm.toFixed(0)} NM${q.askMagnetic ? `, ${fmtCourse(q.mc)}° magnetic` : ''}.`;
    later(newQuestion, 1600);
  } else {
    fb.className = 'feedback bad';
    fb.innerHTML = res.messages.map((m) => `<div>${m}</div>`).join('') + '<div class="hint">The plotter shows the right placement.</div>';
    showPlacement(q, res.distance.result !== 'ok' && res.course.result === 'ok');
    autoNext(10000);
  }
}

function showPlacement(q, distanceFirst = false) {
  state.locked = true;
  hiliteLine(q.ideal);
  const a = distanceFirst ? q.ideal.measure : q.ideal.protractor;
  const b = distanceFirst ? q.ideal.protractor : q.ideal.measure;
  plotter.animateTo(a, 700).then(() => later(() => plotter.animateTo(b, 700), 3500));
}

function autoNext(ms) {
  const bar = $('#next-bar'); bar.hidden = false;
  const i = bar.querySelector('i');
  i.style.transition = 'none'; i.style.width = '0';
  requestAnimationFrame(() => { i.style.transition = `width ${ms}ms linear`; i.style.width = '100%'; });
  later(newQuestion, ms);
}

function revealMeasure() {
  if (state.graded || state.mode !== 'measure') return;
  const q = state.q;
  state.graded = true; state.revealed = true;
  $('#q-tip').hidden = true; $('#q-hint').hidden = true;
  const fb = $('#feedback'); fb.className = 'feedback info'; fb.dataset.result = 'revealed';
  fb.innerHTML = `Answer: ${fmtCourse(q.tc)}° true, ${q.nm.toFixed(0)} NM${q.askMagnetic ? `, ${fmtCourse(q.mc)}° magnetic` : ''}. Not scored. <span class="hint">Enter for the next one.</span>`;
  $('#check-btn').textContent = 'Next (Enter)';
  showPlacement(q);
}

// ---------- chart-symbol drill ----------
function symbolSvg(item) {
  const s = item.sym;
  let vb = '-14 -14 28 28', inner = '';
  if (s.airport) inner = `<g transform="scale(2.4)">${airportSymbol({ runways: [], ...s.airport })}</g>`;
  else if (s.obstruction) { vb = '-10 -13 20 20'; inner = `<g transform="scale(1.6)">${obstructionSymbol(s.obstruction)}</g><text x="4" y="-6" font-size="3" font-weight="700">1549</text><text x="4" y="-2" font-size="2.8">(${s.obstruction.tall ? 1049 : 449})</text>`; }
  else if (s.vor) inner = `<g>${compassRose(12, 6, 'W')}${vorSymbol(2.4)}</g>`;
  else if (s.iso) inner = `<line x1="-6" y1="-13" x2="4" y2="13" stroke="${COLORS.magenta}" stroke-width="0.7" stroke-dasharray="3 1.6"/><text x="1" y="0" font-size="4" font-weight="700" fill="${COLORS.magenta}">6°W</text>`;
  else if (s.ring) {
    inner = airspaceRing(s.ring, 11);
    if (s.ring === 'D') inner += `<g transform="translate(5 6)"><rect x="-2.6" y="-2.8" width="5.2" height="3.8" fill="none" stroke="${COLORS.blue}" stroke-width="0.3" stroke-dasharray="0.8 0.5"/><text y="0.3" font-size="2.8" text-anchor="middle" fill="${COLORS.blue}" font-weight="700">25</text></g>`;
    if (s.ring === 'C') inner += airspaceRing('C', 6);
  }
  return `<svg xmlns="${SVGNS}" viewBox="${vb}" font-family="Arial, sans-serif">${inner}</svg>`;
}

function startDrill() {
  clearTimers();
  overlay.innerHTML = ''; overlayTop.innerHTML = '';
  nextDrill();
}

function nextDrill() {
  clearTimers();
  const n = drillNext(state.drill, rand);
  state.drill = n.state; state.drillItem = n.item; state.drillIntro = n.intro; state.drillAnswered = false; state.serial++;
  side.innerHTML = '';
  const card = document.createElement('div'); card.className = 'card q-start'; card.id = 'drill-card';
  card.dataset.kind = n.intro ? 'intro' : 'question'; card.dataset.item = n.item.id;
  if (n.intro) {
    card.innerHTML = `<div class="step-title">New symbol</div><div class="sym-box">${symbolSvg(n.item)}</div>
      <p class="big-name" style="margin-top:8px">${n.item.name}</p><p>${n.item.note}</p>
      <div class="row"><button class="primary" id="next-btn">Got it (Space)</button></div>`;
    side.appendChild(card);
    $('#next-btn').addEventListener('click', nextDrill);
    $('#next-btn').focus({ preventScroll: true });
  } else {
    const ch = drillChoices(n.item, rand, SYMBOLS, state.drill.unlocked);
    state.drillChoice = ch;
    card.innerHTML = `<div class="qhead"><div class="qmark" id="qmark">?</div><div><div class="step-title">Which symbol is this?</div><div class="hint">Press 1-4.</div></div></div>
      <div class="sym-box" style="margin-top:8px">${symbolSvg(n.item)}</div>`;
    card.appendChild(choiceButtons(ch.choices.map((c) => c.name), (i) => pickDrill(i)));
    const fb = document.createElement('div'); fb.className = 'feedback'; fb.id = 'feedback'; card.appendChild(fb);
    side.appendChild(card);
    later(() => { if (!state.drillAnswered) $('#feedback').innerHTML = '<span class="hint">Press <kbd>?</kbd> for the answer.</span>'; }, 12000);
  }
  const t = document.createElement('div'); t.className = 'tally';
  t.textContent = `${state.drill.unlocked} of ${SYMBOLS.length} symbols introduced.`;
  side.appendChild(t);
}

function pickDrill(i, reveal = false) {
  if (state.drillIntro || state.drillAnswered) return;
  clearTimers();
  state.drillAnswered = true;
  const ch = state.drillChoice, item = state.drillItem;
  const right = !reveal && i === ch.answer;
  state.drill = drillGrade(state.drill, item.id, right);
  const btns = side.querySelectorAll('.choices button');
  btns[ch.answer].classList.add('right');
  if (!right && !reveal) btns[i].classList.add('wrong');
  const mark = $('#qmark'); mark.textContent = right ? '✓' : reveal ? '!' : '✗'; mark.className = 'qmark ' + (right ? 'ok' : 'bad');
  const fb = $('#feedback'); fb.dataset.result = right ? 'ok' : reveal ? 'revealed' : 'wrong';
  fb.className = 'feedback ' + (right ? 'ok' : 'bad');
  fb.textContent = right ? '✓ ' + item.name : `${item.name}. ${item.note}`;
  later(nextDrill, right ? 700 : 2600);
}

// ---------- keyboard ----------
const PLOTTER_KEYS = new Set(['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'q', 'Q', 'e', 'E', '[', ']', 'a', 'A', 'd', 'D']);

document.addEventListener('keydown', (ev) => {
  const t = ev.target;
  const inInput = t && t.tagName === 'INPUT';
  if (ev.ctrlKey || ev.metaKey) return;
  if (inInput) {
    if (ev.key === 'Enter') { ev.preventDefault(); if (state.mode === 'measure') submitMeasure(); else if (state.mode === 'learn') typeLesson(); }
    else if (ev.key === '?') { ev.preventDefault(); if (state.mode === 'measure') revealMeasure(); }
    return;
  }
  if (ev.key === 'z' || ev.key === 'Z') { setZoom(!state.zoom); ev.preventDefault(); return; }
  if (PLOTTER_KEYS.has(ev.key) && t !== pg && state.mode !== 'symbols') {
    pg.dispatchEvent(new KeyboardEvent('keydown', { key: ev.key, shiftKey: ev.shiftKey, altKey: ev.altKey, bubbles: true }));
    ev.preventDefault(); return;
  }
  const isNext = ev.key === ' ' || ev.key === 'Enter';
  const digit = /^[1-9]$/.test(ev.key) ? Number(ev.key) - 1 : -1;
  if (state.mode === 'learn') {
    if (state.finishedLessons && $('#step-card')?.dataset.kind === 'finished') { if (isNext) { ev.preventDefault(); setMode('measure'); } return; }
    const st = currentStep();
    if (st.kind === 'card' && isNext) { ev.preventDefault(); advanceStep(); }
    else if (st.kind === 'choose') {
      if (digit >= 0 && digit < st.choices.length) { ev.preventDefault(); pickLesson(digit); }
      else if (isNext && state.stepDone) { ev.preventDefault(); advanceStep(); }
    } else if (st.kind === 'place' && ev.key === '?') revealLesson();
  } else if (state.mode === 'measure') {
    if (isNext && state.graded) { ev.preventDefault(); newQuestion(); }
    else if (ev.key === '?') revealMeasure();
  } else if (state.mode === 'symbols') {
    if (state.drillIntro) { if (isNext || digit >= 0) { ev.preventDefault(); nextDrill(); } }
    else if (digit >= 0 && digit < 4) { ev.preventDefault(); pickDrill(digit); }
    else if (ev.key === '?') pickDrill(-1, true);
    else if (isNext && state.drillAnswered) { ev.preventDefault(); nextDrill(); }
  }
});

// ---------- test hook ----------
window.plotterTool = {
  state, plotter, lessons: LESSONS, PLOTTER,
  setMode,
  /** Screen (client) coordinates of a chart point. */
  toScreen(x, y) {
    const pt = svg.createSVGPoint(); pt.x = x; pt.y = y;
    const q = pt.matrixTransform(svg.getScreenCTM());
    return { x: q.x, y: q.y };
  },
  /** Screen coordinates of a point in the plotter's local frame. */
  localToScreen(lx, ly) { const p = localToChart(plotter.pose, { x: lx, y: ly }); return this.toScreen(p.x, p.y); }
};

const startMode = params.get('mode');
setMode(['learn', 'measure', 'symbols'].includes(startMode) ? startMode : 'learn');
