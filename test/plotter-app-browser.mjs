// Browser test for the plotter course inside the main page (course API).
// Picks the course, answers prompts with real mouse drags on the plotter
// tool, checks intros come first, a reciprocal miss shows the right
// placement, an idle question is never scored, and nothing scrolls at
// 1440x760 or 1280x700.
//
//   node test/plotter-app-browser.mjs http://127.0.0.1:PORT/ [screenshot-dir]
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import { localToChart, angleDiff, meridianReadings, parallelReadings, pickByDirection, scaleReading } from '../src/tools/plotter/geometry.js';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const base = process.argv[2] || 'http://127.0.0.1:8000/';
const shots = process.argv[3] || '';
if (shots) mkdirSync(shots, { recursive: true });
let passed = 0, failed = 0;
const check = (n, c, x = '') => { if (c) { passed++; console.log('ok   ' + n); } else { failed++; console.log('FAIL ' + n + (x ? ' :: ' + x : '')); } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const snap = (page) => page.evaluate(() => { const s = window.groundSchool.state; return { serial: s.serial, flow: s.flow, item: s.prompt?.items?.[0], answered: s.answered, solution: s.prompt?.solution, task: s.prompt?.answer?.options?.task }; });
const toolPose = (page) => page.evaluate(() => window.groundSchool.state.tool.pose);
const scr = (page, p) => page.evaluate(([x, y]) => window.groundSchool.state.tool.toScreen(x, y), [p.x, p.y]);
async function fits(page, label) {
  const m = await page.evaluate(() => ({ h: document.documentElement.scrollHeight, ih: innerHeight, w: document.documentElement.scrollWidth, iw: innerWidth }));
  check(`${label}: no page scrolling`, m.h <= m.ih && m.w <= m.iw, JSON.stringify(m));
}
async function drag(page, a, b, steps = 8) {
  await page.mouse.move(a.x, a.y); await page.mouse.down();
  for (let i = 1; i <= steps; i++) await page.mouse.move(a.x + ((b.x - a.x) * i) / steps, a.y + ((b.y - a.y) * i) / steps);
  await page.mouse.up();
}
/** Real mouse: center, turn with a handle, then move the body to the target pose. */
async function mousePlace(page, target) {
  const view = await page.evaluate(() => window.groundSchool.state.tool.view);
  const H = { x: 76, y: -40 }, G = { x: -30, y: -25 };
  let cur = await toolPose(page);
  await drag(page, await scr(page, localToChart(cur, G)), await scr(page, localToChart({ x: view.x + view.w / 2, y: view.y + view.h * 0.62, rot: cur.rot }, G)), 6);
  cur = await toolPose(page);
  const d = ((target.rot - cur.rot) % 360 + 540) % 360 - 180;
  const steps = Math.max(6, Math.ceil(Math.abs(d) / 6));
  await page.mouse.move(...Object.values(await scr(page, localToChart(cur, H))));
  await page.mouse.down();
  for (let i = 1; i <= steps; i++) { const p = await scr(page, localToChart({ ...cur, rot: cur.rot + (d * i) / steps }, H)); await page.mouse.move(p.x, p.y); }
  await page.mouse.up();
  cur = await toolPose(page);
  await drag(page, await scr(page, localToChart(cur, G)), await scr(page, localToChart({ ...target, rot: cur.rot }, G)));
  return toolPose(page);
}

const browser = await chromium.launch();
try {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 700 }, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(base + '?seed=4');
  await page.evaluate(() => window.groundSchool.ready);
  check('plotter course is in the picker', (await page.$$eval('#course option', (o) => o.map((x) => x.value))).includes('plotter'));
  await page.selectOption('#course', 'plotter');
  await page.waitForFunction(() => window.groundSchool.state.course.id === 'plotter');
  await page.selectOption('#level', 'skills');
  await page.evaluate(() => document.activeElement.blur());
  await page.click('#play');

  const introduced = new Set();
  let answered = 0, wrongDone = false, interactiveRight = 0, idleDone = false;
  for (let i = 0; i < 30 && answered < 7; i++) {
    const st = await snap(page);
    if (st.flow === 'intro') {
      introduced.add(st.item);
      if (shots && introduced.size === 1) await page.screenshot({ path: `${shots}/app-1280-intro.png` });
      await sleep(150); await page.keyboard.press('Enter');
      await page.waitForFunction((n) => window.groundSchool.state.serial > n, st.serial, { timeout: 4000 }).catch(() => {});
      continue;
    }
    check(`prompt ${answered + 1} (${st.item}) only after its intro`, introduced.has(st.item));
    await sleep(400);
    if (!idleDone && st.flow === 'choose') {
      idleDone = true;
      await sleep(15000);
      const s2 = await snap(page);
      check('idle 15 s on a question: not scored, same question', !s2.answered && s2.serial === st.serial);
    }
    let expectRight = true;
    if (st.flow === 'interactive') {
      const pr = await page.evaluate(() => { const t = window.groundSchool.state.tool; return t.ideal; });
      if (shots && interactiveRight === 0) await page.screenshot({ path: `${shots}/app-1280-plotter-${st.task}.png` });
      const placed = await mousePlace(page, pr.protractor);
      check(`${st.item}: mouse placed the plotter`, Math.hypot(placed.x - pr.protractor.x, placed.y - pr.protractor.y) < 1.4 && angleDiff(placed.rot, pr.protractor.rot) < 1.2, JSON.stringify([placed, pr.protractor]));
      await page.evaluate(() => document.activeElement.blur());
      await page.keyboard.press('Enter');
    } else if (st.flow === 'choose') {
      const n = await page.evaluate(() => window.groundSchool.state.prompt.answer.options.length);
      const key = !wrongDone ? (st.solution + 1) % n : st.solution;
      expectRight = wrongDone; wrongDone = true;
      if (shots && !expectRight) await page.screenshot({ path: `${shots}/app-1280-choose.png` });
      await page.keyboard.press(String(key + 1));
    } else if (st.flow === 'typed') {
      await page.waitForFunction(() => document.activeElement.id === 'answer');
      if (shots) await page.screenshot({ path: `${shots}/app-1280-typed.png` });
      await page.keyboard.type(String(st.solution)); await page.keyboard.press('Enter');
    }
    const ok = await page.waitForFunction(() => window.groundSchool.state.answered, null, { timeout: 3000 }).then(() => true, () => false);
    const right = ok && await page.evaluate(() => /✓/.test(document.getElementById('prompt-text').textContent));
    check(`prompt ${answered + 1} (${st.item}, ${st.flow}) graded ${expectRight ? 'right' : 'wrong'}`, ok && right === expectRight);
    if (st.flow === 'interactive' && right) interactiveRight++;
    answered++;
    await page.keyboard.press('Enter').catch(() => {});
    await page.waitForFunction((n) => window.groundSchool.state.serial > n, st.serial, { timeout: 5000 }).catch(() => {});
  }
  check('answered 7 prompts in a row', answered >= 7, String(answered));
  check('at least one plotter placement graded right', interactiveRight >= 1, String(interactiveRight));
  await fits(page, '1280x700 plotter course');

  // ---- Measure: bring every earlier skill to box 3 so the measuring item comes up.
  const now = Date.now();
  const cards = {};
  for (const id of ['edge', 'meridian', 'read', 'parallel', 'scale', 'distance', 'variation']) cards[`plotter:${id}`] = { id, box: 5, due: now + 86400000 * 9, seen: 9, right: 9, wrong: 0, lapses: 0, streak: 9, avgMs: 2000, last: now, introducedAt: now - 600000 };
  // The measuring item: already introduced and due, so it comes up next.
  cards['plotter:measure'] = { id: 'measure', box: 1, due: now - 1000, seen: 1, right: 0, wrong: 1, lapses: 1, streak: 0, avgMs: 0, last: now - 60000, introducedAt: now - 120000 };
  // The page's progress import only accepts single-letter item ids (phonetic), so set the cards through the test hook.
  await page.setViewportSize({ width: 1440, height: 760 });
  await page.evaluate((cs) => { const s = window.groundSchool.state; for (const [k, c] of Object.entries(cs)) { s.allCards[k] = c; s.cards[k.split(':')[1]] = c; } }, cards);
  await page.selectOption('#level', 'symbols');
  await page.selectOption('#level', 'skills');
  await page.evaluate(() => document.activeElement.blur());
  const st0 = await snap(page);
  if (!st0.flow || (await page.textContent('#play-label')) !== 'Pause') await page.click('#play');
  let measured = 0, sawReciprocal = false;
  for (let i = 0; i < 14 && measured < 2; i++) {
    await page.waitForFunction(() => window.groundSchool.state.prompt && !window.groundSchool.state.answered, null, { timeout: 5000 }).catch(() => {});
    const st = await snap(page);
    if (process.env.DEBUG) console.log('measure loop', JSON.stringify(st), await page.textContent('#play-label'));
    if (st.flow === 'intro') { await sleep(150); await page.keyboard.press('Enter'); await page.waitForFunction((n) => window.groundSchool.state.serial > n, st.serial, { timeout: 4000 }).catch(() => {}); continue; }
    if (st.item !== 'measure') {
      if (st.flow === 'choose') await page.keyboard.press(String(st.solution + 1));
      else if (st.flow === 'typed') { await page.keyboard.type(String(st.solution)); await page.keyboard.press('Enter'); }
      else { await page.evaluate(() => { window.groundSchool.state.tool.set(window.groundSchool.state.tool.ideal.protractor); document.activeElement.blur(); }); await page.keyboard.press('Enter'); }
      await page.waitForFunction((n) => window.groundSchool.state.serial > n, st.serial, { timeout: 6000 }).catch(() => {});
      continue;
    }
    const q = await page.evaluate(() => { const t = window.groundSchool.state.tool; return { ideal: t.ideal, opts: window.groundSchool.state.prompt.answer.options }; });
    const A = await page.evaluate((id) => import('./src/tools/plotter/chart.js').then((m) => { const a = m.airportById(id); return { x: a.x, y: a.y }; }), q.opts.from);
    const B = await page.evaluate((id) => import('./src/tools/plotter/chart.js').then((m) => { const a = m.airportById(id); return { x: a.x, y: a.y }; }), q.opts.to);
    const pc = await mousePlace(page, q.ideal.protractor);
    const rd = q.ideal.useParallel ? parallelReadings(pc) : meridianReadings(pc);
    let course = Math.round(pickByDirection(q.ideal.useParallel ? [rd.north, rd.south] : [rd.outer, rd.inner], A, B));
    const pm = await mousePlace(page, q.ideal.measure);
    const dist = Math.round(scaleReading(pm, B, 'sectional-nm', -120));
    check(`measure ${measured + 1}: the mouse-placed plotter reads within tolerance`, angleDiff(course, q.ideal.tc) <= 2, `${course} vs ${q.ideal.tc}`);
    const wrong = measured === 0;
    if (wrong) course = (course + 180) % 360;
    if (shots && measured === 0) await page.screenshot({ path: `${shots}/app-1440-measure.png` });
    await page.fill('.tool-plotter input[data-field=course]', String(course).padStart(3, '0'));
    await page.fill('.tool-plotter input[data-field=distance]', String(dist));
    if (q.opts.askMagnetic) await page.fill('.tool-plotter input[data-field=magnetic]', String((course + 6) % 360));
    await page.focus('.tool-plotter input[data-field=distance]');
    await page.keyboard.press('Enter'); // Enter in the tool's box checks
    const ok = await page.waitForFunction(() => window.groundSchool.state.answered, null, { timeout: 3000 }).then(() => true, () => false);
    const right = ok && await page.evaluate(() => /✓/.test(document.getElementById('prompt-text').textContent));
    check(`measure ${measured + 1}: Enter in the answer box grades it ${wrong ? 'wrong' : 'right'}`, ok && right === !wrong);
    if (wrong) {
      const hint = await page.textContent('#prompt-hint');
      sawReciprocal = /wrong number \(the reciprocal\)/.test(hint);
      check('measure: reciprocal detector message', sawReciprocal, hint);
      await sleep(800);
      const shown = await toolPose(page);
      check('measure: tool shows the right placement after a miss', Math.hypot(shown.x - q.ideal.protractor.x, shown.y - q.ideal.protractor.y) < 0.5, JSON.stringify(shown));
      if (shots) await page.screenshot({ path: `${shots}/app-1440-measure-miss.png` });
      await fits(page, '1440x760 measure miss');
      // Untimed: after an interactive miss the page waits for a key, so the placement can be studied.
      await sleep(3500);
      check('measure miss: still waiting after 4 s (no auto-advance)', await page.evaluate((n) => window.groundSchool.state.serial === n && window.groundSchool.state.answered, st.serial));
      await page.keyboard.press('Enter');
    }
    measured++;
    await page.waitForFunction((n) => window.groundSchool.state.serial > n, st.serial, { timeout: 6000 }).catch(() => {});
  }
  check('measured twice in the app (one reciprocal miss, one right)', measured === 2, String(measured));
  await fits(page, '1440x760 plotter course');
  check('no page errors', errors.length === 0, errors.join(' | '));
  await ctx.close();
} finally {
  await browser.close();
}
console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
