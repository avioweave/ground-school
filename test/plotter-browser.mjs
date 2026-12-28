// Browser test for the plotter tool's standalone page. Drives the plotter
// with real mouse drags (and one touch drag), walks the first lessons,
// answers five Measure questions in a row (right and wrong), runs the
// symbol drill, checks that an idle question is never scored, asserts no
// page scrolling at 1440x760 and 1280x700, and saves screenshots.
//
//   node test/plotter-browser.mjs http://127.0.0.1:PORT/src/tools/plotter/ [screenshot-dir]
//
// Needs the playwright package (NODE_PATH may point at another checkout's node_modules).
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import { meridianReadings, parallelReadings, pickByDirection, scaleReading, rotForBearing, angleDiff, chartToLocal, localToChart } from '../src/tools/plotter/geometry.js';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const base = process.argv[2] || 'http://127.0.0.1:8000/src/tools/plotter/';
const shots = process.argv[3] || '';
if (shots) mkdirSync(shots, { recursive: true });

let passed = 0, failed = 0;
function check(name, cond, extra = '') {
  if (cond) { passed++; console.log('ok   ' + name); }
  else { failed++; console.log('FAIL ' + name + (extra ? ' :: ' + extra : '')); }
}
const shot = async (page, name) => { if (shots) await page.screenshot({ path: `${shots}/${name}.png` }); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const pose = (page) => page.evaluate(() => window.plotterTool.plotter.pose);
const toScreen = (page, p) => page.evaluate(([x, y]) => window.plotterTool.toScreen(x, y), [p.x, p.y]);

async function fits(page, label) {
  const m = await page.evaluate(() => {
    const side = document.querySelector('#side').getBoundingClientRect();
    const kids = [...document.querySelectorAll('#side > *')].map((e) => e.getBoundingClientRect().bottom);
    return { sh: document.documentElement.scrollHeight, sw: document.documentElement.scrollWidth, ih: innerHeight, iw: innerWidth, sideBottom: side.bottom, kidBottom: Math.max(0, ...kids) };
  });
  check(`${label}: no page scrolling`, m.sh <= m.ih && m.sw <= m.iw, JSON.stringify(m));
  check(`${label}: side panel content not cut off`, m.kidBottom <= m.sideBottom + 1, JSON.stringify(m));
}

/** Real mouse: rotate with a handle to `rot`, then drag the body so the pose matches `target`. */
async function mousePlace(page, target) {
  const P = await page.evaluate(() => window.plotterTool.PLOTTER);
  let cur = await pose(page);
  // 0) bring the center hole to the middle of the chart so the handles stay on screen while turning.
  {
    const g = { x: -70, y: -30 };
    const a = await toScreen(page, localToChart(cur, g));
    const b = await toScreen(page, localToChart({ x: 145, y: 111, rot: cur.rot }, g));
    await page.mouse.move(a.x, a.y); await page.mouse.down();
    for (let i = 1; i <= 6; i++) await page.mouse.move(a.x + ((b.x - a.x) * i) / 6, a.y + ((b.y - a.y) * i) / 6);
    await page.mouse.up();
    cur = await pose(page);
  }
  // 1) rotate: grab the right handle and swing it around the center hole.
  let d = ((target.rot - cur.rot) % 360 + 540) % 360 - 180;
  const handle = { x: P.handleX, y: P.handleY };
  const start = await toScreen(page, localToChart(cur, handle));
  await page.mouse.move(start.x, start.y);
  await page.mouse.down();
  const steps = Math.max(6, Math.ceil(Math.abs(d) / 6));
  for (let i = 1; i <= steps; i++) {
    const p = await toScreen(page, localToChart({ ...cur, rot: cur.rot + (d * i) / steps }, handle));
    await page.mouse.move(p.x, p.y);
  }
  await page.mouse.up();
  // 2) move: grab a point on the body and drop it where that point belongs in the target pose.
  cur = await pose(page);
  const grab = { x: -70, y: -30 };
  const a = await toScreen(page, localToChart(cur, grab));
  const b = await toScreen(page, localToChart({ ...target, rot: cur.rot }, grab));
  await page.mouse.move(a.x, a.y);
  await page.mouse.down();
  for (let i = 1; i <= 8; i++) await page.mouse.move(a.x + ((b.x - a.x) * i) / 8, a.y + ((b.y - a.y) * i) / 8);
  await page.mouse.up();
  return pose(page);
}

/** What a learner reads off the plotter in its current pose. */
function readCourse(p, q) {
  const r = q.nearNS ? parallelReadings(p) : meridianReadings(p);
  const pair = q.nearNS ? [r.north, r.south] : [r.outer, r.inner];
  return pickByDirection(pair, q.A, q.B);
}

const browser = await chromium.launch();
try {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 760 }, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });

  // ---------- Learn ----------
  await page.goto(base + '?seed=11');
  await page.waitForSelector('#step-card');
  check('chart drawn with NOT FOR NAVIGATION', await page.locator('text=NOT FOR NAVIGATION').count() > 0);
  check('lesson 1 opens on a teaching card', (await page.getAttribute('#step-card', 'data-kind')) === 'card');
  await fits(page, '1440x760 learn');
  await shot(page, '1440-learn');
  await page.keyboard.press('Space');
  check('Space moves to the try-it step', (await page.getAttribute('#step-card', 'data-kind')) === 'place');
  const p0 = await pose(page);
  // Real mouse: drag the body, then turn with a handle.
  const placed = await mousePlace(page, { x: p0.x - 20, y: p0.y - 60, rot: 25 });
  check('mouse drag moved the plotter', Math.hypot(placed.x - (p0.x - 20), placed.y - (p0.y - 60)) < 1.5, JSON.stringify(placed));
  check('mouse drag on a handle turned the plotter about the hole', angleDiff(placed.rot, 25) < 0.6, String(placed.rot));
  await page.waitForFunction(() => window.plotterTool.state.lesson === 1, null, { timeout: 4000 }).catch(() => {});
  check('moving and turning finished lesson 1 by itself', await page.evaluate(() => window.plotterTool.state.lesson === 1));

  // Lesson 2: lay the edge along the course line, by mouse.
  await page.keyboard.press('Space');
  const L = await page.evaluate(() => window.plotterTool.lessons.map((l) => l.steps.map((s) => ({ kind: s.kind, show: s.show || null, answer: s.answer ?? null }))));
  await mousePlace(page, L[1][1].show);
  await page.waitForFunction(() => window.plotterTool.state.lesson === 2, null, { timeout: 4000 }).catch(() => {});
  check('edge laid along the course line by mouse finished lesson 2', await page.evaluate(() => window.plotterTool.state.lesson === 2));

  // Lesson 3: slide along the edge with Shift+drag until the hole is on a meridian.
  await page.keyboard.press('Space');
  await sleep(150);
  const s3 = await pose(page), want = L[2][1].show;
  const dx = chartToLocal(s3, want).x;
  const grab = { x: 60, y: -30 };
  const a = await toScreen(page, localToChart(s3, grab));
  const b = await toScreen(page, localToChart(s3, { x: grab.x + dx, y: grab.y + 8 })); // a sloppy drag: Shift keeps it on the edge
  await page.keyboard.down('Shift');
  await page.mouse.move(a.x, a.y); await page.mouse.down();
  for (let i = 1; i <= 8; i++) await page.mouse.move(a.x + ((b.x - a.x) * i) / 8, a.y + ((b.y - a.y) * i) / 8);
  await page.mouse.up(); await page.keyboard.up('Shift');
  const s3b = await pose(page);
  check('Shift+drag slid along the edge without turning', angleDiff(s3b.rot, s3.rot) < 1e-6 && Math.abs(chartToLocal(s3, s3b).y) < 0.01);
  await page.waitForFunction(() => window.plotterTool.state.lesson === 3, null, { timeout: 4000 }).catch(() => {});
  check('hole on the meridian finished lesson 3', await page.evaluate(() => window.plotterTool.state.lesson === 3));

  // Lesson 4: read the right number. Wrong key first, then right.
  await page.keyboard.press('Space');
  await shot(page, '1440-learn-read');
  await page.keyboard.press(String(L[3][1].answer === 0 ? 2 : 1));
  check('wrong pick in a lesson explains (not scored)', (await page.getAttribute('#feedback', 'class')).includes('bad'));
  await page.keyboard.press('Space');
  await page.keyboard.press(String(L[3][2].answer + 1));
  check('right pick in a lesson says so', (await page.getAttribute('#feedback', 'class')).includes('ok'));
  await fits(page, '1440x760 lesson choose');

  // Keyboard accessibility on the plotter.
  await page.click('.pl-tabs button[data-mode=measure]');
  await page.waitForSelector('#q-card');
  await page.focus('#plotter');
  const k0 = await pose(page);
  for (const k of ['ArrowRight', 'ArrowRight', 'ArrowDown', 'e']) await page.keyboard.press(k);
  const k1 = await pose(page);
  check('arrow keys move 1 mm and E turns 1 degree', Math.abs(k1.x - k0.x - 2) < 0.05 && Math.abs(k1.y - k0.y - 1) < 0.05 && angleDiff(k1.rot, k0.rot + 1) < 1e-6, JSON.stringify([k0, k1]));

  // ---------- Measure: five in a row ----------
  await page.setViewportSize({ width: 1280, height: 700 });
  await page.click('.pl-tabs button[data-mode=measure]');
  await page.waitForSelector('#q-card');
  await fits(page, '1280x700 measure');
  await shot(page, '1280-measure-question');
  // Enter with empty boxes never grades.
  await page.focus('#ans-tc'); await page.keyboard.press('Enter');
  check('Enter with empty boxes does not grade', await page.evaluate(() => !window.plotterTool.state.graded && window.plotterTool.state.results.length === 0));

  const plan = ['right', 'reciprocal', 'right', 'statute', 'right'];
  for (let i = 0; i < plan.length; i++) {
    const q = await page.evaluate(() => { const q = window.plotterTool.state.q; return { serial: q.serial, tc: q.tc, nm: q.nm, mc: q.mc, askMagnetic: q.askMagnetic, nearNS: q.nearNS, A: { x: q.A.x, y: q.A.y }, B: { x: q.B.x, y: q.B.y }, ideal: q.ideal }; });
    check(`Q${i + 1}: new question shows a big ? and flashes`, await page.evaluate(() => document.querySelector('#qmark').textContent === '?' && document.querySelector('#q-card').classList.contains('q-start')));
    check(`Q${i + 1}: route pulses on the chart`, await page.locator('#overlay-top .pulse').count() === 2);
    // Place with the mouse for the course reading, then for the distance.
    const pc = await mousePlace(page, q.ideal.protractor);
    let course = Math.round(readCourse(pc, q));
    const pm = await mousePlace(page, q.ideal.measure);
    let dist = Math.round(scaleReading(pm, q.B, 'sectional-nm', -120));
    check(`Q${i + 1}: the mouse-placed plotter reads within tolerance`, angleDiff(course, q.tc) <= 2 && Math.abs(dist - q.nm) <= 1, `${course} vs ${q.tc.toFixed(1)}, ${dist} vs ${q.nm.toFixed(1)}`);
    if (plan[i] === 'reciprocal') course = (course + 180) % 360;
    if (plan[i] === 'statute') dist = Math.round(q.nm * 1.15078);
    await page.fill('#ans-tc', String(course).padStart(3, '0'));
    await page.fill('#ans-nm', String(dist));
    if (q.askMagnetic) await page.fill('#ans-mc', String((course + 6) % 360));
    await page.focus('#ans-nm');
    await page.keyboard.press('Enter');
    const fb = await page.evaluate(() => ({ ...document.querySelector('#feedback').dataset, text: document.querySelector('#feedback').textContent }));
    if (plan[i] === 'right') {
      check(`Q${i + 1}: right answer graded right`, fb.result === 'ok', JSON.stringify(fb));
      await page.waitForFunction((s) => window.plotterTool.state.q.serial === s + 1, q.serial, { timeout: 4000 }).catch(() => {});
      check(`Q${i + 1}: auto-advances after a right answer`, await page.evaluate((s) => window.plotterTool.state.q.serial === s + 1, q.serial));
    } else {
      check(`Q${i + 1}: wrong answer graded wrong`, fb.result === 'wrong', JSON.stringify(fb));
      if (plan[i] === 'reciprocal') check(`Q${i + 1}: reciprocal detector message`, /You read \d{3}°, the answer is \d{3}°: you used the wrong number/.test(fb.text), fb.text);
      if (plan[i] === 'statute') check(`Q${i + 1}: wrong-scale (statute) message`, fb.distance === 'statute' && /statute/i.test(fb.text), fb.text);
      await sleep(900);
      const shown = await pose(page);
      const ok = (p, t) => Math.hypot(p.x - t.x, p.y - t.y) < 0.5 && angleDiff(p.rot, t.rot) < 0.5;
      check(`Q${i + 1}: shows the right placement`, ok(shown, q.ideal.protractor) || ok(shown, q.ideal.measure), JSON.stringify(shown));
      check(`Q${i + 1}: highlights the meridian or parallel`, await page.locator('#overlay .line-hilite').count() === 1);
      await fits(page, `1280x700 Q${i + 1} wrong feedback`);
      if (plan[i] === 'reciprocal') await shot(page, '1280-measure-reciprocal');
      await page.keyboard.press('Enter');
      check(`Q${i + 1}: Enter goes on after a wrong answer`, await page.evaluate((s) => window.plotterTool.state.q.serial === s + 1, q.serial));
    }
  }
  check('five answers recorded: 3 right, 2 wrong', await page.evaluate(() => JSON.stringify(window.plotterTool.state.results) === JSON.stringify([true, false, true, false, true])));

  // Zoomed reading view.
  const qz = await page.evaluate(() => window.plotterTool.state.q.ideal.protractor);
  await mousePlace(page, qz);
  await page.click('#zoom-btn');
  await shot(page, '1280-measure-zoom');
  check('zoom narrows the view around the plotter', await page.evaluate(() => Number(document.querySelector('#chart').getAttribute('viewBox').split(' ')[2]) < 200));
  await page.click('#zoom-btn');

  // Idle: no score without a key press.
  const before = await page.evaluate(() => ({ s: window.plotterTool.state.q.serial, n: window.plotterTool.state.results.length }));
  await sleep(20000);
  const after = await page.evaluate(() => ({ s: window.plotterTool.state.q.serial, n: window.plotterTool.state.results.length, g: window.plotterTool.state.graded }));
  check('idle 20 s: same question, nothing scored', after.s === before.s && after.n === before.n && !after.g, JSON.stringify([before, after]));

  // ---------- Symbols ----------
  await page.click('.pl-tabs button[data-mode=symbols]');
  await page.waitForSelector('#drill-card');
  check('symbol drill starts with an intro card', (await page.getAttribute('#drill-card', 'data-kind')) === 'intro');
  check('plotter hidden in the symbol drill', !(await page.locator('#plotter').isVisible()));
  await fits(page, '1280x700 symbols intro');
  const introduced = new Set();
  let qs = 0, wrongDone = false;
  for (let i = 0; i < 14 && qs < 5; i++) {
    const kind = await page.getAttribute('#drill-card', 'data-kind');
    const item = await page.getAttribute('#drill-card', 'data-item');
    if (kind === 'intro') { introduced.add(item); await page.keyboard.press('Space'); await sleep(100); continue; }
    check(`symbol question ${qs + 1} only after its intro`, introduced.has(item), item);
    if (qs === 0) { await shot(page, '1280-symbols-question'); await fits(page, '1280x700 symbols question'); }
    const ans = await page.evaluate(() => window.plotterTool.state.drillChoice.answer);
    const key = !wrongDone ? (ans + 1) % 4 : ans;
    await page.keyboard.press(String(key + 1));
    const res = await page.getAttribute('#feedback', 'data-result');
    check(`symbol question ${qs + 1}: one key grades it (${!wrongDone ? 'wrong' : 'right'})`, res === (!wrongDone ? 'wrong' : 'ok'), res);
    wrongDone = true; qs++;
    await page.waitForFunction((it) => { const c = document.querySelector('#drill-card'); return c && (c.dataset.item !== it || c.querySelector('#qmark')?.textContent === '?'); }, item, { timeout: 4000 }).catch(() => {});
    await sleep(150);
  }
  check('answered five symbol questions', qs >= 5, String(qs));

  // ---------- 1440x760 fit for every mode ----------
  await page.setViewportSize({ width: 1440, height: 760 });
  for (const m of ['learn', 'measure', 'symbols']) { await page.click(`.pl-tabs button[data-mode=${m}]`); await sleep(200); await fits(page, `1440x760 ${m}`); }
  await page.click('.pl-tabs button[data-mode=measure]');
  await shot(page, '1440-measure-question');
  check('no page errors', errors.length === 0, errors.join(' | '));
  await ctx.close();

  // ---------- touch drag ----------
  const tctx = await browser.newContext({ viewport: { width: 1280, height: 700 }, hasTouch: true, isMobile: false });
  const tp = await tctx.newPage();
  await tp.goto(base + '?seed=3&mode=measure');
  await tp.waitForSelector('#q-card');
  const t0 = await pose(tp);
  const from = await tp.evaluate(() => window.plotterTool.localToScreen(-70, -30));
  const cdp = await tctx.newCDPSession(tp);
  const touch = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
  await touch('touchStart', from.x, from.y);
  for (let i = 1; i <= 6; i++) await touch('touchMove', from.x - 10 * i, from.y - 12 * i);
  await touch('touchEnd');
  const t1 = await pose(tp);
  check('touch drag moves the plotter', Math.hypot(t1.x - t0.x, t1.y - t0.y) > 10, JSON.stringify([t0, t1]));
  check('page did not scroll during the touch drag', await tp.evaluate(() => scrollY === 0 && document.documentElement.scrollHeight <= innerHeight));
  await tctx.close();
} finally {
  await browser.close();
}
console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
