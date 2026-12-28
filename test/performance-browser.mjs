// Browser test for the performance course in the main page. Answers prompts
// with single keys (one wrong on purpose), visits every level, checks intros come first, an idle question is never scored,
// and nothing scrolls at 1440x760 or 1280x700. Saves screenshots.
//
//   node test/performance-browser.mjs http://127.0.0.1:PORT/ [screenshot-dir]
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
const snap = (page) => page.evaluate(() => { const s = window.groundSchool.state; return { serial: s.serial, flow: s.flow, item: s.prompt?.items?.[0], answered: s.answered, solution: s.prompt?.solution, label: s.prompt?.label }; });
async function fits(page, label) {
  const m = await page.evaluate(() => ({ h: document.documentElement.scrollHeight, ih: innerHeight, w: document.documentElement.scrollWidth, iw: innerWidth }));
  check(`${label}: no page scrolling`, m.h <= m.ih && m.w <= m.iw, JSON.stringify(m));
}

const browser = await chromium.launch();
try {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 760 }, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(base + '?seed=21');
  await page.evaluate(() => window.groundSchool.ready);
  check('performance course is in the picker', (await page.$$eval('#course option', (o) => o.map((x) => x.value))).includes("performance"));
  await page.selectOption("#course", "performance");
  await page.waitForFunction(() => window.groundSchool.state.course.id === "performance");
  await page.evaluate(() => document.activeElement.blur());
  await page.click('#play');
  const introduced = new Set();
  let answered = 0, wrongDone = false, idleDone = false;
  const shotTaken = new Set();
  for (const [level, want] of [['atmos', 5], ['da', 6], ['factors', 5], ['charts', 6]]) {
    await page.selectOption('#level', level);
    await page.evaluate(() => document.activeElement.blur());
    if ((await page.textContent('#play-label')) !== 'Pause') await page.click('#play');
    let n = 0;
    for (let i = 0; i < 25 && n < want; i++) {
      await page.waitForFunction(() => window.groundSchool.state.prompt && !window.groundSchool.state.answered, null, { timeout: 5000 }).catch(() => {});
      const st = await snap(page);
      if (st.flow === 'intro') {
        introduced.add(st.item);
        const drawn = await page.$$eval('#gauge-area > *', (s) => s.length);
        const needs = await page.evaluate(() => !!window.groundSchool.state.course.intro(window.groundSchool.state.prompt.items[0]).scene);
        check(`intro ${st.item} shows a picture when it has one`, !needs || drawn >= 1);
        if (shots && !shotTaken.has('intro')) { shotTaken.add('intro'); await page.screenshot({ path: `${shots}/performance-1440-intro.png` }); }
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
      const key = `${level}-${st.item}`;
      if (shots && !shotTaken.has(key)) { shotTaken.add(key); await page.screenshot({ path: `${shots}/performance-1440-${level}-${st.flow}.png` }); }
      let expectRight = true;
      if (st.flow === 'typed') {
        await page.waitForFunction(() => document.activeElement.id === 'answer');
        await page.keyboard.type(String(st.solution)); await page.keyboard.press('Enter');
      } else {
        const nOpt = await page.evaluate(() => window.groundSchool.state.prompt.answer.options.length);
        const k = !wrongDone && level === 'charts' ? (st.solution + 1) % nOpt : st.solution;
        if (!wrongDone && level === 'charts') { wrongDone = true; expectRight = false; }
        await page.keyboard.press(String(k + 1));
      }
      const ok = await page.waitForFunction(() => window.groundSchool.state.answered, null, { timeout: 3000 }).then(() => true, () => false);
      const right = ok && await page.evaluate(() => /✓/.test(document.getElementById('prompt-text').textContent));
      check(`${level}: ${st.item} (${st.flow}) graded ${expectRight ? 'right' : 'wrong'} with one ${st.flow === 'typed' ? 'Enter' : 'key'}`, ok && right === expectRight);
      if (!expectRight && shots) await page.screenshot({ path: `${shots}/performance-1440-miss.png` });
      n++; answered++;
      await page.waitForFunction((s) => window.groundSchool.state.serial > s, st.serial, { timeout: 5000 }).catch(() => {});
    }
    check(`level ${level}: answered ${want}`, n >= want, String(n));
    await fits(page, `1440x760 ${level}`);
  }
  check('a wrong answer was graded wrong', wrongDone);
  // Picture options (reverse questions) render their thumbnails when they come up.
  const thumbs = await page.$$eval('#choice-area .opt-pic svg', (s) => s.length);
  console.log('     (option thumbnails on the last prompt: ' + thumbs + ')');
  await page.setViewportSize({ width: 1280, height: 700 });
  await sleep(300);
  await fits(page, '1280x700 performance');
  if (shots) await page.screenshot({ path: `${shots}/performance-1280.png` });
  // At 1280x700, one prompt per level must fit (reports and pictures are the tallest).
  for (const level of ['atmos', 'da', 'factors', 'charts']) {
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
    if (shots) await page.screenshot({ path: `${shots}/performance-1280-${level}.png` });
  }
  check('no page errors', errors.length === 0, errors.join(' | '));
  await ctx.close();
} finally {
  await browser.close();
}
console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
