// Browser test for the manual flight computer course in the main page.
// Drives the on-screen computer with real input: drags the calculator disc,
// turns it with arrow keys, works whole wind problems with arrow keys and the
// pencil (W/S, M) and types what the computer shows, which must match the
// computed wind triangle. One wrong answer on purpose (the page must wait and
// show the right setting), "?" once (learning, not a miss), an idle question
// is never scored, and nothing scrolls at 1440x760 or 1280x700.
//
//   node test/e6b-browser.mjs http://127.0.0.1:PORT/ [screenshot-dir]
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
const snap = (page) => page.evaluate(() => { const s = window.groundSchool.state; return { serial: s.serial, flow: s.flow, item: s.prompt?.items?.[0], answered: s.answered, solution: s.prompt?.solution, nOpt: s.prompt?.answer?.options?.length, problem: s.prompt?.problem }; });
const toolState = (page) => page.evaluate(() => window.groundSchool.state.tool.state);
async function fits(page, label) {
  const m = await page.evaluate(() => {
    const t = document.querySelector('#tool-area svg'); const r = t ? t.getBoundingClientRect() : null;
    return { h: document.documentElement.scrollHeight, ih: innerHeight, w: document.documentElement.scrollWidth, iw: innerWidth, toolBottom: r ? Math.round(r.bottom) : 0 };
  });
  check(`${label}: no page scrolling, computer on screen`, m.h <= m.ih && m.w <= m.iw && m.toolBottom <= m.ih, JSON.stringify(m));
}
const blur = (page) => page.evaluate(() => document.activeElement && document.activeElement.blur());
async function press(page, key, n) { for (let i = 0; i < n; i++) await page.keyboard.press(key); }
// Turn the wind side to an azimuth with page-forwarded arrow keys.
async function turnTo(page, target) {
  await blur(page);
  const az = (await toolState(page)).az;
  let d = ((target - az + 540) % 360) - 180;
  const k = d > 0 ? 'ArrowRight' : 'ArrowLeft'; d = Math.abs(d);
  await press(page, 'Shift+' + k, Math.floor(d / 10)); await press(page, k, d % 10);
}
async function slideTo(page, target) {
  await blur(page);
  const s = (await toolState(page)).slide;
  let d = Math.round(target - s);
  const k = d > 0 ? 'ArrowUp' : 'ArrowDown'; d = Math.abs(d);
  await press(page, 'Shift+' + k, Math.floor(d / 10)); await press(page, k, d % 10);
}
async function rotTo(page, target) {
  await blur(page);
  const r = (await toolState(page)).rot;
  let d = ((target - r + 540) % 360) - 180;
  const k = d > 0 ? 'ArrowRight' : 'ArrowLeft'; d = Math.abs(d);
  await press(page, 'Shift+' + k, Math.floor(d / 2.5)); await press(page, k, Math.round((d % 2.5) / 0.25));
}
async function markDot(page, h) {
  await page.focus('#tool-area svg');
  await press(page, 'w', h); await page.keyboard.press('m');
}
async function fill(page, values) {
  for (const [k, v] of Object.entries(values)) await page.fill(`#tool-answer input[data-field="${k}"]`, String(v));
  await page.focus('#tool-answer input:last-of-type');
  await page.locator('#tool-answer input').last().press('Enter');
}

const browser = await chromium.launch();
try {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 760 }, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(base + '?seed=31');
  await page.evaluate(() => window.groundSchool.ready);
  check('e6b course is in the picker', (await page.$$eval('#course option', (o) => o.map((x) => x.value))).includes('e6b'));
  const pickerText = await page.$eval('#course', (s) => [...s.options].find((o) => o.value === 'e6b').textContent);
  check('the picker calls it a manual flight computer', /manual flight computer/i.test(pickerText) && !/E6B/i.test(pickerText), pickerText);
  await page.selectOption('#course', 'e6b');
  await page.waitForFunction(() => window.groundSchool.state.course.id === 'e6b');
  await blur(page);
  await page.click('#play');
  const introduced = new Set();
  let wrongDone = false, idleDone = false, revealDone = false, dragDone = false, fullDone = 0;
  const shotTaken = new Set();
  for (const [level, want] of [['calc-basics', 3], ['calc', 5], ['wind-steps', 8], ['wind', 2]]) {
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
        if (shots && !shotTaken.has('intro-' + level)) { shotTaken.add('intro-' + level); await page.screenshot({ path: `${shots}/e6b-1440-intro-${level}.png` }); }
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
      const key = `${level}-${st.item}`;
      if (shots && !shotTaken.has(key)) { shotTaken.add(key); await page.screenshot({ path: `${shots}/e6b-1440-${st.item}.png` }); }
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
        const sol = st.solution;
        if (st.item === 'c-index') {
          if (!dragDone) {
            const box = await page.$eval('#tool-area svg', (s) => { const r = s.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width }; });
            const before = (await toolState(page)).rot;
            const c = { x: box.x + box.w / 2, y: box.y + box.w / 2 };
            await page.mouse.move(c.x, c.y - box.w * 0.3); await page.mouse.down();
            await page.mouse.move(c.x + box.w * 0.2, c.y - box.w * 0.22, { steps: 6 }); await page.mouse.move(c.x + box.w * 0.3, c.y, { steps: 6 }); await page.mouse.up();
            const after = (await toolState(page)).rot;
            check('a real drag turns the calculator disc clockwise', ((after - before + 360) % 360) > 30 && ((after - before + 360) % 360) < 150, `${before} -> ${after}`);
            dragDone = true;
          }
          await rotTo(page, sol.rot); await page.keyboard.press('Enter');
        } else if (/^c-/.test(st.item)) {
          await rotTo(page, sol.rot);
          const fld = Object.keys(sol).find((k) => k !== 'rot');
          let v = sol[fld];
          if (!wrongDone) { wrongDone = true; expect = 'wrong'; v = String(Math.round(Number(v) * 1.5 + 9)); }
          await fill(page, { [fld]: v });
        } else if (st.item === 'w-set' || st.item === 'w-course') {
          await turnTo(page, sol.az); await page.keyboard.press('Enter');
        } else if (st.item === 'w-dot') {
          await markDot(page, sol.dot.h); await blur(page); await page.keyboard.press('Enter');
        } else if (st.item === 'w-slide') {
          await slideTo(page, sol.slide); await page.keyboard.press('Enter');
        } else if (st.item === 'w-read') {
          await fill(page, { gs: sol.gs, wca: sol.wca });
        } else if (st.item === 'w-full') {
          // Work it on the computer and type what the computer shows.
          const p = st.problem;
          await turnTo(page, p.wd);
          await markDot(page, p.ws);
          await turnTo(page, p.tc);
          const solvedSlide = Math.round(p.gs);
          await slideTo(page, solvedSlide);
          const r = await page.evaluate(() => window.groundSchool.state.tool.readout());
          const th = Math.round((p.tc + r.dotAngle + 360) % 360), gs = Math.round(r.grommet);
          check(`whole wind problem: the computer's reading matches the wind triangle (TC ${p.tc}, TAS ${p.tas}, wind ${p.wd}/${p.ws})`,
            Math.abs(r.dotSpeed - p.tas) <= 1.5 && Math.abs(((th - p.th + 540) % 360) - 180) <= 1.5 && Math.abs(gs - p.gs) <= 1.5, JSON.stringify({ r, p }));
          if (shots && !shotTaken.has('worked')) { shotTaken.add('worked'); await page.screenshot({ path: `${shots}/e6b-1440-wind-worked.png` }); }
          await fill(page, { th: String(th === 0 ? 360 : th).padStart(3, '0'), gs });
          fullDone++;
        }
      }
      const ok = await page.waitForFunction(() => window.groundSchool.state.answered, null, { timeout: 4000 }).then(() => true, () => false);
      const fb = ok ? await page.evaluate(() => document.getElementById('prompt-text').textContent + ' | ' + document.getElementById('feedback').textContent) : '';
      const got = !ok ? 'none' : /learning/.test(fb) ? 'learning' : /✓/.test(fb) ? 'right' : 'wrong';
      check(`${level}: ${st.item} (${st.flow}) graded ${expect}`, got === expect, `${got}: ${fb}`);
      if (expect === 'wrong') {
        const s0 = await snap(page);
        await sleep(3500);
        const s1 = await snap(page);
        const ans = await page.$eval('#tool-area svg', (s) => s.dataset.answer || '');
        check('after a miss the page waits and the computer shows the right setting', s1.serial === s0.serial && !!ans, ans);
        if (shots) await page.screenshot({ path: `${shots}/e6b-1440-miss.png` });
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
  check('whole wind problems were worked on the computer', fullDone >= 1);
  await page.setViewportSize({ width: 1280, height: 700 });
  await sleep(300);
  for (const level of ['calc-basics', 'calc', 'wind-steps', 'wind']) {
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
    if (shots) await page.screenshot({ path: `${shots}/e6b-1280-${level}.png` });
  }
  const text = await page.evaluate(() => document.body.innerText);
  check('no brand names on the page', !/\bE-?6-?B\b/i.test(text));
  check('no page errors', errors.length === 0, errors.join(' | '));
  await ctx.close();
} finally {
  await browser.close();
}
console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
