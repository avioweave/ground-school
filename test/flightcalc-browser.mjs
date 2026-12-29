// Browser test for the electronic flight computer course in the main page.
// Works every question on the on-screen computer with real clicks and keys
// (function key, digits, Up/Down between inputs), checks the display shows
// the right answer, types what it shows. One wrong answer on purpose (the
// page waits and the computer shows the right setup), "?" once (learning),
// an idle question is never scored, and nothing scrolls at 1440x760 or 1280x700.
//
//   node test/flightcalc-browser.mjs http://127.0.0.1:PORT/ [screenshot-dir]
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
const snap = (page) => page.evaluate(() => { const s = window.groundSchool.state; return { serial: s.serial, flow: s.flow, item: s.prompt?.items?.[0], answered: s.answered, solution: s.prompt?.solution, show: s.prompt?.show }; });
const blur = (page) => page.evaluate(() => document.activeElement && document.activeElement.blur());
async function fits(page, label) {
  const m = await page.evaluate(() => {
    const t = document.querySelector('.tool-flight-calculator'); const r = t ? t.getBoundingClientRect() : null;
    return { h: document.documentElement.scrollHeight, ih: innerHeight, w: document.documentElement.scrollWidth, iw: innerWidth, toolBottom: r ? Math.round(r.bottom) : 0 };
  });
  check(`${label}: no page scrolling, computer on screen`, m.h <= m.ih && m.w <= m.iw && m.toolBottom <= m.ih, JSON.stringify(m));
}
const clock = (min) => `${Math.floor(Math.round(min) / 60)}:${String(Math.round(min) % 60).padStart(2, '0')}`;
const ORDER = { time: ['dist', 'gs'], dist: ['gs', 'time'], speed: ['dist', 'time'], fuel: ['burn', 'time'], endur: ['fuel', 'burn'], wind: ['tc', 'tas', 'wd', 'ws'], nmsm: ['nm', 'sm'], temp: ['c', 'f'], weight: ['gal', 'lb'], palt: ['elev', 'set'] };

// Enter the setup on the computer the way a learner does: function key, then digits and Down.
async function workOnComputer(page, show) {
  await page.click(`.tool-flight-calculator button[data-fn="${show.fn}"]`);
  const ids = ORDER[show.fn];
  for (let i = 0; i < ids.length; i++) {
    const v = show.entries[ids[i]];
    if (v !== undefined) await page.keyboard.type(String(v).replace(/^0+(?=\d)/, ''));
    if (i < ids.length - 1) await page.keyboard.press('ArrowDown');
  }
  return page.evaluate(() => window.groundSchool.state.tool.readout());
}

const browser = await chromium.launch();
try {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 760 }, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(base + '?seed=41');
  await page.evaluate(() => window.groundSchool.ready);
  check('flightcalc course is in the picker', (await page.$$eval('#course option', (o) => o.map((x) => x.value))).includes('flightcalc'));
  await page.selectOption('#course', 'flightcalc');
  await page.waitForFunction(() => window.groundSchool.state.course.id === 'flightcalc');
  await blur(page);
  await page.click('#play');
  const introduced = new Set();
  let wrongDone = false, idleDone = false, revealDone = false, worked = 0;
  const shotTaken = new Set();
  for (const [level, want] of [['basics', 3], ['tsd', 6], ['wind', 3], ['conv', 6]]) {
    await page.selectOption('#level', level);
    await blur(page);
    if ((await page.textContent('#play-label')) !== 'Pause') await page.click('#play');
    let n = 0;
    for (let i = 0; i < 40 && n < want; i++) {
      await page.waitForFunction(() => window.groundSchool.state.prompt && !window.groundSchool.state.answered, null, { timeout: 6000 }).catch(() => {});
      const st = await snap(page);
      if (st.flow === 'intro') {
        introduced.add(st.item);
        check(`intro ${st.item} shows the computer`, (await page.$$eval('#gauge-area svg', (s) => s.length)) >= 1);
        if (shots && !shotTaken.has('intro-' + level)) { shotTaken.add('intro-' + level); await page.screenshot({ path: `${shots}/flightcalc-1440-intro-${level}.png` }); }
        await blur(page); await sleep(100); await page.keyboard.press('Enter');
        await page.waitForFunction((s) => window.groundSchool.state.serial > s, st.serial, { timeout: 4000 }).catch(() => {});
        continue;
      }
      check(`${st.item} tested only after its intro`, introduced.has(st.item));
      await sleep(350);
      if (!idleDone && st.flow === 'interactive') {
        idleDone = true; await sleep(13000);
        const s2 = await snap(page);
        check('idle 13 s on the computer: not scored, same question', !s2.answered && s2.serial === st.serial);
      }
      if (shots && !shotTaken.has(st.item)) { shotTaken.add(st.item); await page.screenshot({ path: `${shots}/flightcalc-1440-${st.item}.png` }); }
      let expect = 'right';
      if (st.flow === 'choose') {
        if (!revealDone) {
          revealDone = true; expect = 'learning';
          await blur(page); await page.keyboard.press('?'); await sleep(200);
          const r = await page.evaluate(() => ({ rev: window.groundSchool.state.revealed, ans: window.groundSchool.state.answered }));
          check('"?" shows the answer without scoring', r.rev && !r.ans, JSON.stringify(r));
        }
        await page.keyboard.press(String(st.solution + 1));
      } else {
        const r = await workOnComputer(page, st.show);
        const fields = Object.keys(st.solution).filter((k) => k !== 'fn' && k !== 'entries');
        const values = {};
        if (st.show.fn === 'wind') {
          const th = Math.round(r.outputs[0].value + 360) % 360 || 360; values.th = String(th).padStart(3, '0'); values.gs = String(Math.round(r.outputs[2].value));
        } else {
          const v = r.outputs[0].value;
          values[fields[0]] = ['time', 'endur'].includes(st.show.fn) ? clock(v) : String(Math.round(v * 10) / 10);
        }
        const matches = fields.every((f) => {
          const a = String(values[f]).includes(':') ? values[f] : Number(values[f]), b = String(st.solution[f]).includes(':') ? st.solution[f] : Number(st.solution[f]);
          return typeof a === 'string' ? a === b : Math.abs(a - b) <= Math.max(1, Math.abs(b) * 0.01);
        });
        check(`${st.item}: the computer's display matches the right answer`, matches, JSON.stringify({ values, sol: st.solution }));
        worked++;
        if (!wrongDone) { wrongDone = true; expect = 'wrong'; values[fields[0]] = String(Number(String(values[fields[0]]).replace(':', '')) * 2 + 50); }
        for (const [k, v] of Object.entries(values)) await page.fill(`#tool-answer input[data-field="${k}"]`, String(v));
        await page.locator('#tool-answer input').last().press('Enter');
      }
      const ok = await page.waitForFunction(() => window.groundSchool.state.answered, null, { timeout: 4000 }).then(() => true, () => false);
      const fb = ok ? await page.evaluate(() => document.getElementById('prompt-text').textContent + ' | ' + document.getElementById('feedback').textContent) : '';
      const got = !ok ? 'none' : /learning/.test(fb) ? 'learning' : /✓/.test(fb) ? 'right' : 'wrong';
      check(`${level}: ${st.item} (${st.flow}) graded ${expect}`, got === expect, `${got}: ${fb}`);
      if (expect === 'wrong') {
        const s0 = await snap(page); await sleep(3500); const s1 = await snap(page);
        const ans = await page.$eval('.tool-flight-calculator', (s) => s.dataset.answer || '');
        check('after a miss the page waits and the computer shows the right setup', s1.serial === s0.serial && !!ans, ans);
        if (shots) await page.screenshot({ path: `${shots}/flightcalc-1440-miss.png` });
        await fits(page, '1440x760 after a miss');
        await blur(page); await page.keyboard.press('Enter');
      }
      n++;
      await page.waitForFunction((s) => window.groundSchool.state.serial > s, st.serial, { timeout: 8000 }).catch(() => {});
    }
    check(`level ${level}: answered ${want}`, n >= want, String(n));
    await fits(page, `1440x760 ${level}`);
  }
  check('a wrong answer was graded wrong', wrongDone);
  check('"?" was tried', revealDone);
  check('questions were worked on the computer', worked >= 8, String(worked));
  await page.setViewportSize({ width: 1280, height: 700 });
  await sleep(300);
  for (const level of ['basics', 'tsd', 'wind', 'conv']) {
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
    if (shots) await page.screenshot({ path: `${shots}/flightcalc-1280-${level}.png` });
  }
  check('no page errors', errors.length === 0, errors.join(' | '));
  await ctx.close();
} finally {
  await browser.close();
}
console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
