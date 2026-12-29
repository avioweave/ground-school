// Browser test for the nav log course in the main page: intros first, one-key
// choices, typed times, and nav log rows filled box by box with Tab and Enter
// (one wrong on purpose: the page waits and the row shows the right values),
// "?" once (learning), an idle question is never scored, and nothing scrolls
// at 1440x760 or 1280x700.
//
//   node test/navlog-browser.mjs http://127.0.0.1:PORT/ [screenshot-dir]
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
const snap = (page) => page.evaluate(() => { const s = window.groundSchool.state; return { serial: s.serial, flow: s.flow, item: s.prompt?.items?.[0], answered: s.answered, solution: s.prompt?.solution }; });
const blur = (page) => page.evaluate(() => document.activeElement && document.activeElement.blur());
async function fits(page, label) {
  const m = await page.evaluate(() => { const t = document.querySelector('.tool-navlog'); const r = t ? t.getBoundingClientRect() : null;
    return { h: document.documentElement.scrollHeight, ih: innerHeight, w: document.documentElement.scrollWidth, iw: innerWidth, toolBottom: r ? Math.round(r.bottom) : 0 }; });
  check(`${label}: no page scrolling`, m.h <= m.ih && m.w <= m.iw && m.toolBottom <= m.ih, JSON.stringify(m));
}

const browser = await chromium.launch();
try {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 760 }, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(base + '?seed=51');
  await page.evaluate(() => window.groundSchool.ready);
  check('navlog course is in the picker', (await page.$$eval('#course option', (o) => o.map((x) => x.value))).includes('navlog'));
  await page.selectOption('#course', 'navlog');
  await page.waitForFunction(() => window.groundSchool.state.course.id === 'navlog');
  await blur(page);
  await page.click('#play');
  const introduced = new Set();
  let wrongDone = false, idleDone = false, revealDone = false, rows = 0;
  const shotTaken = new Set();
  for (const [level, want] of [['steps', 4], ['time', 4], ['rows', 2], ['full', 2]]) {
    await page.selectOption('#level', level);
    await blur(page);
    if ((await page.textContent('#play-label')) !== 'Pause') await page.click('#play');
    let n = 0;
    for (let i = 0; i < 30 && n < want; i++) {
      await page.waitForFunction(() => window.groundSchool.state.prompt && !window.groundSchool.state.answered, null, { timeout: 6000 }).catch(() => {});
      const st = await snap(page);
      if (st.flow === 'intro') {
        introduced.add(st.item);
        check(`intro ${st.item} shows a picture`, (await page.$$eval('#gauge-area svg', (s) => s.length)) >= 1);
        if (shots && !shotTaken.has('intro')) { shotTaken.add('intro'); await page.screenshot({ path: `${shots}/navlog-1440-intro.png` }); }
        await blur(page); await sleep(100); await page.keyboard.press('Enter');
        await page.waitForFunction((s) => window.groundSchool.state.serial > s, st.serial, { timeout: 4000 }).catch(() => {});
        continue;
      }
      check(`${st.item} tested only after its intro`, introduced.has(st.item));
      await sleep(300);
      if (!idleDone && st.flow === 'interactive') {
        idleDone = true; await sleep(13000);
        const s2 = await snap(page);
        check('idle 13 s on a row: not scored, same question', !s2.answered && s2.serial === st.serial);
      }
      if (shots && !shotTaken.has(st.item)) { shotTaken.add(st.item); await page.screenshot({ path: `${shots}/navlog-1440-${st.item}.png` }); }
      let expect = 'right';
      if (st.flow === 'choose') {
        if (!revealDone) {
          revealDone = true; expect = 'learning';
          await blur(page); await page.keyboard.press('?'); await sleep(200);
          check('"?" shows the answer without scoring', await page.evaluate(() => window.groundSchool.state.revealed && !window.groundSchool.state.answered));
        }
        await page.keyboard.press(String(st.solution + 1));
      } else if (st.flow === 'typed') {
        await page.waitForFunction(() => document.activeElement.id === 'answer');
        await page.keyboard.type(String(st.solution)); await page.keyboard.press('Enter');
      } else {
        // Fill the row as a learner does: click the first box, type, Tab to the next.
        const keys = Object.keys(st.solution);
        await page.click(`.tool-navlog input[data-field="${keys[0]}"]`);
        for (let k = 0; k < keys.length; k++) {
          let v = st.solution[keys[k]];
          if (!wrongDone && k === keys.length - 1) { wrongDone = true; expect = 'wrong'; v = String(Number(v) + 20); }
          await page.keyboard.type(v);
          if (k < keys.length - 1) await page.keyboard.press('Tab');
        }
        await page.keyboard.press('Enter');
        rows++;
      }
      const ok = await page.waitForFunction(() => window.groundSchool.state.answered, null, { timeout: 4000 }).then(() => true, () => false);
      const fb = ok ? await page.evaluate(() => document.getElementById('prompt-text').textContent + ' | ' + document.getElementById('feedback').textContent) : '';
      const got = !ok ? 'none' : /learning/.test(fb) ? 'learning' : /✓/.test(fb) ? 'right' : 'wrong';
      check(`${level}: ${st.item} (${st.flow}) graded ${expect}`, got === expect, `${got}: ${fb}`);
      if (expect === 'wrong') {
        const s0 = await snap(page); await sleep(3000); const s1 = await snap(page);
        const shown = await page.$$eval('.tool-navlog .nl-right', (d) => d.filter((x) => x.textContent).length);
        check('after a miss the page waits and the row shows the right values', s1.serial === s0.serial && shown >= 1, String(shown));
        if (shots) await page.screenshot({ path: `${shots}/navlog-1440-miss.png` });
        await fits(page, '1440x760 after a miss');
        await blur(page); await page.keyboard.press('Enter');
      }
      n++;
      await page.waitForFunction((s) => window.groundSchool.state.serial > s, st.serial, { timeout: 8000 }).catch(() => {});
    }
    check(`level ${level}: answered ${want}`, n >= want, String(n));
    await fits(page, `1440x760 ${level}`);
  }
  check('a wrong row was graded wrong', wrongDone);
  check('"?" was tried', revealDone);
  check('rows were filled', rows >= 3, String(rows));
  await page.setViewportSize({ width: 1280, height: 700 });
  await sleep(300);
  for (const level of ['steps', 'full']) {
    await page.selectOption('#level', level);
    await blur(page);
    for (let i = 0; i < 6; i++) {
      await page.waitForFunction(() => window.groundSchool.state.prompt && !window.groundSchool.state.answered, null, { timeout: 5000 }).catch(() => {});
      const st = await snap(page);
      if (st.flow !== 'intro') break;
      await blur(page); await page.keyboard.press('Enter');
      await page.waitForFunction((s) => window.groundSchool.state.serial > s, st.serial, { timeout: 4000 }).catch(() => {});
    }
    await sleep(300);
    await fits(page, `1280x700 ${level} question`);
    if (shots) await page.screenshot({ path: `${shots}/navlog-1280-${level}.png` });
  }
  check('no page errors', errors.length === 0, errors.join(' | '));
  await ctx.close();
} finally {
  await browser.close();
}
console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
