// Phone-width check for picture courses: 390x844 with touch. For each course
// named on the command line, select it, start, and answer several prompts
// (intro cards with a tap on Got it, choices with a tap, typed answers with
// the keyboard, interactive answers through the tool's value). Checks that
// nothing is wider than the screen, that the question, the scene and every
// answer control fit the width, and that taps answer. Vertical scrolling is
// allowed at this width. Saves screenshots.
//
//   node test/phone-browser.mjs http://127.0.0.1:PORT/ [screenshot-dir] course [course ...]
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const [base = 'http://127.0.0.1:8000/', shots = '', ...courses] = process.argv.slice(2);
if (shots) mkdirSync(shots, { recursive: true });
let passed = 0, failed = 0;
const check = (n, c, x = '') => { if (c) { passed++; console.log('ok   ' + n); } else { failed++; console.log('FAIL ' + n + (x ? ' :: ' + x : '')); } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const snap = (page) => page.evaluate(() => { const s = window.groundSchool.state; return { serial: s.serial, flow: s.flow, item: s.prompt?.items?.[0], answered: s.answered, solution: s.prompt?.solution }; });
// Elements (visible) whose right edge is past the screen.
const tooWide = (page) => page.evaluate(() => {
  const out = [];
  for (const el of document.querySelectorAll('#drill-view *')) {
    if (el.closest('svg') && el.tagName.toLowerCase() !== 'svg') continue; // drawings clip their own content
    const r = el.getBoundingClientRect();
    if (r.width && r.height && getComputedStyle(el).visibility !== 'hidden' && (r.right > innerWidth + 1 || r.left < -1)) out.push(`${el.tagName.toLowerCase()}${el.id ? '#' + el.id : ''}.${el.className}`.slice(0, 60));
  }
  return { docW: document.documentElement.scrollWidth, iw: innerWidth, out: out.slice(0, 5) };
});

const browser = await chromium.launch();
try {
  for (const cid of courses) {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto(base + '?seed=3');
    await page.evaluate(() => window.groundSchool.ready);
    await page.selectOption('#course', cid);
    await page.waitForFunction((c) => window.groundSchool.state.course.id === c, cid);
    await page.tap('#play');
    let answered = 0, intros = 0, worst = null, shot = 0;
    const flows = new Set();
    for (let i = 0; i < 24 && answered < 6; i++) {
      await page.waitForFunction(() => window.groundSchool.state.prompt && !window.groundSchool.state.answered, null, { timeout: 5000 }).catch(() => {});
      const st = await snap(page);
      await sleep(250);
      const w = await tooWide(page);
      if (w.docW > w.iw + 1 || w.out.length) worst ||= { item: st.item, flow: st.flow, ...w };
      if (shots && shot < 3) { shot++; await page.screenshot({ path: `${shots}/phone-${cid}-${shot}.png`, fullPage: true }); }
      flows.add(st.flow);
      if (st.flow === 'intro') {
        intros++;
        await page.locator('#next').scrollIntoViewIfNeeded();
        await page.tap('#next'); // "Got it"
      } else if (st.flow === 'choose' || st.flow === 'keys') {
        const sel = st.flow === 'choose' ? `#choice-area button[data-choice="${st.solution}"]` : `#choice-area button[data-choice="${st.solution}"]`;
        await page.locator(sel).scrollIntoViewIfNeeded();
        await page.tap(sel);
      } else if (st.flow === 'typed') {
        await page.fill('#answer', String(st.solution));
        await page.press('#answer', 'Enter');
      } else if (st.flow === 'interactive') {
        await page.evaluate(() => { const s = window.groundSchool.state; s.tool.set(s.prompt.solution); });
        const btn = await page.$('#tool-check:visible');
        if (btn) { await btn.scrollIntoViewIfNeeded(); await btn.tap(); } else await page.keyboard.press('Enter');
      } else if (st.flow === 'key') {
        await page.evaluate(() => document.activeElement?.blur());
        await page.keyboard.press(String(st.solution).toLowerCase());
      }
      if (st.flow !== 'intro') {
        const ok = await page.waitForFunction(() => window.groundSchool.state.answered, null, { timeout: 4000 }).then(() => true, () => false);
        const right = ok && await page.evaluate(() => /✓/.test(document.getElementById('prompt-text').textContent) || /learning/.test(document.getElementById('feedback').textContent));
        if (right) answered++;
      }
      await page.waitForFunction((n) => window.groundSchool.state.serial > n, st.serial, { timeout: 6000 }).catch(() => {});
    }
    check(`${cid} phone: intro cards then ${answered} answers by tap or keyboard`, intros >= 1 && answered >= 6, `${intros} intros, ${answered} answered, flows ${[...flows].join()}`);
    check(`${cid} phone: nothing wider than the 390 px screen`, !worst, JSON.stringify(worst));
    const clipped = await page.$$eval('#grid .cell', (cells) => cells.filter((c) => { const big = c.querySelector('b'); return big && (big.scrollWidth > c.clientWidth + 1 || big.getBoundingClientRect().left < c.getBoundingClientRect().left - 1); }).map((c) => c.dataset.id));
    console.log(`     ${cid} phone: mastery big labels wider than their square (cosmetic): ${clipped.length ? clipped.join(', ') : 'none'}`);
    check(`${cid} phone: no page errors`, errors.length === 0, errors.join(' | '));
    await ctx.close();
  }
} finally {
  await browser.close();
}
console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
