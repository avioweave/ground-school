// Browser test for the light-gun signals course in the main page. Answers
// prompts with single keys (one wrong on purpose), uses "?" once (must count
// as learning, not a miss), visits every level, checks intros come first, an
// idle question is never scored, the lamp pictures carry the pattern strip,
// and nothing scrolls at 1440x760 or 1280x700. Saves screenshots.
//
//   node test/lightgun-browser.mjs http://127.0.0.1:PORT/ [screenshot-dir]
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
const snap = (page) => page.evaluate(() => { const s = window.groundSchool.state; return { serial: s.serial, flow: s.flow, item: s.prompt?.items?.[0], answered: s.answered, solution: s.prompt?.solution, nOpt: s.prompt?.answer?.options?.length }; });
const card = (page, id) => page.evaluate((i) => { const c = window.groundSchool.state.cards[i]; return c ? { wrong: c.wrong, right: c.right } : null; }, id);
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
  await page.goto(base + '?seed=23');
  await page.evaluate(() => window.groundSchool.ready);
  check('lightgun course is in the picker', (await page.$$eval('#course option', (o) => o.map((x) => x.value))).includes('lightgun'));
  await page.selectOption('#course', 'lightgun');
  await page.waitForFunction(() => window.groundSchool.state.course.id === 'lightgun');
  await page.evaluate(() => document.activeElement.blur());
  await page.click('#play');
  const introduced = new Set();
  let wrongDone = false, idleDone = false, revealDone = false, sawPictures = false;
  const shotTaken = new Set();
  for (const [level, want] of [['ground', 5], ['air', 5], ['mixed', 8], ['radio', 4]]) {
    await page.selectOption('#level', level);
    await page.evaluate(() => document.activeElement.blur());
    if ((await page.textContent('#play-label')) !== 'Pause') await page.click('#play');
    let n = 0;
    for (let i = 0; i < 30 && n < want; i++) {
      await page.waitForFunction(() => window.groundSchool.state.prompt && !window.groundSchool.state.answered, null, { timeout: 5000 }).catch(() => {});
      const st = await snap(page);
      if (st.flow === 'intro') {
        introduced.add(st.item);
        const svg = await page.$$eval('#gauge-area svg', (s) => s.length);
        check(`intro ${st.item} shows a picture`, svg >= 1);
        if (shots && !shotTaken.has('intro')) { shotTaken.add('intro'); await page.screenshot({ path: `${shots}/lightgun-1440-intro.png` }); }
        await sleep(120); await page.keyboard.press('Enter');
        await page.waitForFunction((s) => window.groundSchool.state.serial > s, st.serial, { timeout: 4000 }).catch(() => {});
        continue;
      }
      check(`${st.item} tested only after its intro`, introduced.has(st.item));
      check(`${st.item}: a choose question`, st.flow === 'choose', st.flow);
      await sleep(300);
      // Signal questions show the tower scene with the 8-dot pattern strip, or four lamp pictures.
      const pics = await page.$$eval('#choice-area .opt-pic svg', (s) => s.length);
      if (pics) { sawPictures = true; check(`${st.item}: four lamp pictures with pattern dots`, pics === st.nOpt && await page.$$eval('#choice-area .opt-pic svg', (s) => s.every((x) => x.querySelectorAll('circle').length >= 9))); }
      if (!idleDone) {
        idleDone = true;
        await sleep(13000);
        const s2 = await snap(page);
        check('idle 13 s: not scored, same question', !s2.answered && s2.serial === st.serial);
      }
      const key = `${level}-${pics ? 'pics' : 'text'}`;
      if (shots && !shotTaken.has(key)) { shotTaken.add(key); await page.screenshot({ path: `${shots}/lightgun-1440-${key}.png` }); }
      let expect = 'right';
      if (!revealDone && level === 'air') {
        revealDone = true; expect = 'learning';
        const before = await card(page, st.item);
        await page.keyboard.press('?');
        await sleep(200);
        const r = await page.evaluate(() => ({ rev: window.groundSchool.state.revealed, ans: window.groundSchool.state.answered, t: document.getElementById('prompt-text').textContent }));
        check('"?" shows the answer without scoring', r.rev && !r.ans && /^Answer:/.test(r.t), JSON.stringify(r));
        await page.keyboard.press(String(st.solution + 1));
        await page.waitForFunction(() => window.groundSchool.state.answered, null, { timeout: 3000 }).catch(() => {});
        const after = await card(page, st.item);
        check('"?" then the right key = learning, not a miss', /learning/.test(await page.textContent('#feedback')) && (after?.wrong ?? 0) === (before?.wrong ?? 0), JSON.stringify({ before, after }));
      } else {
        const k = !wrongDone && level === 'ground' ? (st.solution + 1) % st.nOpt : st.solution;
        if (!wrongDone && level === 'ground') { wrongDone = true; expect = 'wrong'; }
        await page.keyboard.press(String(k + 1));
        const ok = await page.waitForFunction(() => window.groundSchool.state.answered, null, { timeout: 3000 }).then(() => true, () => false);
        const right = ok && await page.evaluate(() => /✓/.test(document.getElementById('prompt-text').textContent));
        check(`${level}: ${st.item} graded ${expect} with one key`, ok && right === (expect === 'right'));
        if (expect === 'wrong') {
          if (shots) await page.screenshot({ path: `${shots}/lightgun-1440-miss.png` });
          await fits(page, '1440x760 after a miss');
        }
      }
      n++;
      await page.waitForFunction((s) => window.groundSchool.state.serial > s, st.serial, { timeout: 8000 }).catch(() => {});
    }
    check(`level ${level}: answered ${want}`, n >= want, String(n));
    await fits(page, `1440x760 ${level}`);
  }
  check('a wrong answer was graded wrong', wrongDone);
  check('"?" was tried', revealDone);
  check('the mixed level asked with lamp pictures', sawPictures);
  await page.setViewportSize({ width: 1280, height: 700 });
  await sleep(300);
  await fits(page, '1280x700 lightgun');
  for (const level of ['ground', 'air', 'mixed', 'radio']) {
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
    if (shots) await page.screenshot({ path: `${shots}/lightgun-1280-${level}.png` });
  }
  check('no page errors', errors.length === 0, errors.join(' | '));
  await ctx.close();
} finally {
  await browser.close();
}
console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
