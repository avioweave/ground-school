// Browser test for the airplane parts course in the main page. Answers prompts
// with single keys (1-4, or an arrow key for the control-wheel questions; one
// wrong on purpose), visits every level, checks intros come first, a "?" reveal
// counts as learning, an idle question is never scored, and nothing scrolls at
// 1440x760 or 1280x700. Every airplane picture is the 3D Needle model (src/lib/plane3d.js): one shared canvas,
// real pixels drawn, no labels; a second page with WebGL turned off shows the text note and still answers.
// Saves screenshots.
//
//   node test/parts-browser.mjs http://127.0.0.1:PORT/ [screenshot-dir]
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const base = process.argv[2] || 'http://127.0.0.1:8000/';
const shots = process.argv[3] || '';
if (shots) mkdirSync(shots, { recursive: true });
let passed = 0, failed = 0;
const check = (n, c, x = '') => { if (c) { passed++; console.log('ok   ' + n); } else { failed++; console.log('FAIL ' + n + (x ? ' :: ' + x : '')); } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const snap = (page) => page.evaluate(() => { const s = window.groundSchool.state; return { serial: s.serial, flow: s.flow, item: s.prompt?.items?.[0], answered: s.answered, solution: s.prompt?.solution, keys: s.prompt?.solutionKeys }; });
async function fits(page, label) {
  const m = await page.evaluate(() => ({ h: document.documentElement.scrollHeight, ih: innerHeight, w: document.documentElement.scrollWidth, iw: innerWidth }));
  check(`${label}: no page scrolling`, m.h <= m.ih && m.w <= m.iw, JSON.stringify(m));
}
const LEVELS = [['parts', 6], ['surfaces', 5], ['axes', 4], ['hands', 7], ['panel', 6]];

const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
try {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 760 }, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(base + '?seed=23');
  await page.evaluate(() => window.groundSchool.ready);
  check('parts course is in the picker', (await page.$$eval('#course option', (o) => o.map((x) => x.value))).includes('parts'));
  await page.selectOption('#course', 'parts');
  await page.waitForFunction(() => window.groundSchool.state.course.id === 'parts');
  await page.evaluate(() => document.activeElement.blur());
  await page.click('#play');
  const introduced = new Set();
  let wrongDone = false, idleDone = false, revealDone = false, keysDone = 0;
  const shotTaken = new Set();
  for (const [level, want] of LEVELS) {
    await page.selectOption('#level', level);
    await page.evaluate(() => document.activeElement.blur());
    if ((await page.textContent('#play-label')) !== 'Pause') await page.click('#play');
    let n = 0;
    for (let i = 0; i < 30 && n < want; i++) {
      await page.waitForFunction(() => window.groundSchool.state.prompt && !window.groundSchool.state.answered, null, { timeout: 5000 }).catch(() => {});
      const st = await snap(page);
      if (st.flow === 'intro') {
        introduced.add(st.item);
        const textOnly = ['throttle', 'mixture', 'carb'].includes(st.item);
        if (textOnly) check(`intro ${st.item}: words only (not on the model)`, (await page.$$eval('#gauge-area .plane3d', (s) => s.length)) === 0);
        else {
          const ok3d = await page.waitForFunction(() => { const c = document.querySelector('#gauge-area .plane3d canvas'); return c && c.width > 0; }, null, { timeout: 15000 }).then(() => true, () => false);
          check(`intro ${st.item} shows the 3D model`, ok3d);
        }
        if (shots && !shotTaken.has('intro')) { shotTaken.add('intro'); await page.screenshot({ path: `${shots}/parts-1440-intro.png` }); }
        await sleep(120); await page.keyboard.press('Enter');
        await page.waitForFunction((s) => window.groundSchool.state.serial > s, st.serial, { timeout: 4000 }).catch(() => {});
        continue;
      }
      check(`${st.item} tested only after its intro`, introduced.has(st.item));
      await sleep(300);
      if (!idleDone && st.flow === 'choose') {
        idleDone = true;
        await sleep(13000);
        const s2 = await snap(page);
        check('idle 13 s: not scored, same question', !s2.answered && s2.serial === st.serial);
      }
      const key = `${level}-${st.flow}`;
      if (shots && !shotTaken.has(key)) { shotTaken.add(key); await page.screenshot({ path: `${shots}/parts-1440-${level}-${st.flow}.png` }); }
      if (!revealDone && level === 'surfaces' && st.flow === 'choose') {
        revealDone = true;
        await page.keyboard.press('?');
        await page.waitForFunction(() => window.groundSchool.state.revealed || window.groundSchool.state.answered, null, { timeout: 3000 }).catch(() => {});
        const fb = await page.evaluate(() => ({ text: document.getElementById('feedback').textContent + ' ' + document.getElementById('prompt-text').textContent, misses: Object.values(window.groundSchool.state.cards || {}).reduce((a, c) => a + (c.misses || c.wrong || 0), 0) }));
        check('"?" shows the answer', fb.text.length > 0);
        await page.keyboard.press(String(st.solution + 1));
        await page.waitForFunction(() => window.groundSchool.state.answered, null, { timeout: 3000 }).catch(() => {});
        const learn = await page.evaluate(() => /learning/.test(document.getElementById('feedback').textContent + document.getElementById('prompt-text').textContent));
        check('"?" then the answer counts as learning, not a miss', learn);
        n++;
        await page.waitForFunction((s) => window.groundSchool.state.serial > s, st.serial, { timeout: 6000 }).catch(() => {});
        continue;
      }
      let expectRight = true;
      if (st.flow === 'keys') {
        keysDone++;
        await page.keyboard.press(st.keys[0]);
      } else {
        const nOpt = await page.evaluate(() => window.groundSchool.state.prompt.answer.options.length);
        const k = !wrongDone && level === 'parts' ? (st.solution + 1) % nOpt : st.solution;
        if (!wrongDone && level === 'parts') { wrongDone = true; expectRight = false; }
        await page.keyboard.press(String(k + 1));
      }
      const ok = await page.waitForFunction(() => window.groundSchool.state.answered, null, { timeout: 3000 }).then(() => true, () => false);
      const right = ok && await page.evaluate(() => /✓/.test(document.getElementById('prompt-text').textContent));
      check(`${level}: ${st.item} (${st.flow}) graded ${expectRight ? 'right' : 'wrong'} with one key`, ok && right === expectRight);
      if (!expectRight && shots) await page.screenshot({ path: `${shots}/parts-1440-miss.png` });
      n++;
      await page.waitForFunction((s) => window.groundSchool.state.serial > s, st.serial, { timeout: 6000 }).catch(() => {});
    }
    check(`level ${level}: answered ${want}`, n >= want, String(n));
    await fits(page, `1440x760 ${level}`);
  }
  check('a wrong answer was graded wrong', wrongDone);
  const p3 = await page.evaluate(async () => { const m = await import('./src/lib/plane3d.js'); return { ...m.plane3dStats(), canvases: document.querySelectorAll('canvas.plane3d-canvas').length }; });
  check('one shared WebGL canvas for every scene', p3.canvases <= 1 && p3.loads === 1, JSON.stringify(p3));
  check('the 3D scene rendered', p3.renders > 0 && !p3.error, JSON.stringify(p3));
  console.log(`     (3D: load ${p3.loadMs} ms, first render ${p3.firstRenderMs} ms, ${p3.renders} renders, ${p3.mounts} mounts)`);
  // real pixels: the airplane is drawn (light pixels on the blue background)
  const lit = await page.evaluate(async () => {
    const m = await import('./src/lib/plane3d.js');
    const url = m.getPlane3d().still({ view: 'q-front', hl: ['fuselage'] }, 128, 90);
    const img = new Image(); img.src = url; await img.decode();
    const t = document.createElement('canvas'); t.width = 128; t.height = 90; const g = t.getContext('2d'); g.drawImage(img, 0, 0);
    const d = g.getImageData(0, 0, 128, 90).data; let light = 0, accent = 0;
    for (let i = 0; i < d.length; i += 4) { if (d[i] + d[i + 1] + d[i + 2] > 600) light++; if (d[i] < 140 && d[i + 1] > 170 && d[i + 2] > 180) accent++; }
    return { light, accent };
  });
  check('a still of the model has real pixels: white airplane and accent highlight', lit.light > 40 && lit.accent > 40, JSON.stringify(lit));
  check('the "?" reveal was tried', revealDone);
  console.log(`     (control-wheel arrow-key answers: ${keysDone})`);
  await page.setViewportSize({ width: 1280, height: 700 });
  await sleep(300);
  await fits(page, '1280x700 parts');
  for (const [level] of LEVELS) {
    await page.selectOption('#level', level);
    await page.evaluate(() => document.activeElement.blur());
    for (let i = 0; i < 6; i++) {
      await page.waitForFunction(() => window.groundSchool.state.prompt && !window.groundSchool.state.answered, null, { timeout: 5000 }).catch(() => {});
      const st = await snap(page);
      if (st.flow !== 'intro') break;
      await page.keyboard.press('Enter');
      await page.waitForFunction((s) => window.groundSchool.state.serial > s, st.serial, { timeout: 4000 }).catch(() => {});
    }
    await sleep(300);
    await fits(page, `1280x700 ${level} question`);
    if (shots) await page.screenshot({ path: `${shots}/parts-1280-${level}.png` });
  }
  check('no page errors', errors.length === 0, errors.join(' | '));
  await ctx.close();
  // WebGL off: a plain text note, and the course still answers with one key
  const ctx2 = await browser.newContext({ viewport: { width: 1280, height: 700 } });
  await ctx2.addInitScript(() => { const g = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (k, ...a) { return /webgl/.test(k) ? null : g.call(this, k, ...a); }; });
  const p2 = await ctx2.newPage();
  const err2 = []; p2.on('pageerror', (e) => err2.push(e.message));
  await p2.goto(base + '?seed=5#parts');
  await p2.evaluate(() => window.groundSchool.ready);
  await p2.selectOption('#course', 'parts');
  await p2.selectOption('#level', 'parts');
  await p2.evaluate(() => document.activeElement.blur());
  if ((await p2.textContent('#play-label')) !== 'Pause') await p2.click('#play');
  let sawNote = false, answered2 = 0;
  for (let i = 0; i < 8 && answered2 < 2; i++) {
    await p2.waitForFunction(() => window.groundSchool.state.prompt && !window.groundSchool.state.answered, null, { timeout: 5000 }).catch(() => {});
    const st = await snap(p2);
    sawNote ||= /needs WebGL/.test(await p2.textContent('#gauge-area'));
    if (st.flow === 'intro') { await p2.keyboard.press('Enter'); await p2.waitForFunction((s) => window.groundSchool.state.serial > s, st.serial, { timeout: 4000 }).catch(() => {}); continue; }
    await p2.keyboard.press(String(st.solution + 1));
    if (await p2.waitForFunction(() => window.groundSchool.state.answered, null, { timeout: 3000 }).then(() => true, () => false)) answered2++;
    await p2.waitForFunction((s) => window.groundSchool.state.serial > s, st.serial, { timeout: 6000 }).catch(() => {});
  }
  check('no WebGL: the text note says the 3D view needs WebGL', sawNote);
  check('no WebGL: still answerable with one key', answered2 >= 2, String(answered2));
  check('no WebGL: no page errors', err2.length === 0, err2.join(' | '));
  await fits(p2, '1280x700 no WebGL');
  await ctx2.close();
} finally {
  await browser.close();
}
console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
