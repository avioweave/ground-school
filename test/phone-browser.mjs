// Phone-width check for picture courses: 390x844 with touch. Selects the
// course, starts, and answers several prompts (intro cards with a tap on Got
// it, choices with a tap, typed answers with the keyboard, interactive answers
// through the tool's value). Checks that nothing is wider than the screen, that
// the question, the scene and every answer control fit the width, and that taps
// answer. Vertical scrolling is allowed at this width.
//
//   npm run test:course -- <id>
//   node test/phone-browser.mjs [base-url|local] [shots] course [course ...]
import { suite, standalone, appReady, selectCourse, answeredResult, frames } from './lib/harness.mjs';
import { pickerCourses } from './fit-browser.mjs';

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

/** Phone check for one picture course (the audio course has its own phone check in test/browser.mjs). */
export async function phoneCourse(t, cid, { answers = t.quick ? 4 : 6 } = {}) {
  const page = await t.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, hasTouch: true, isMobile: true }, { clock: true });
  await page.goto(t.base + '?seed=3&dev');
  await appReady(page);
  await selectCourse(page, cid);
  await page.evaluate(() => document.getElementById('play').click()); // Start (taps are tested on the answers)
  let answered = 0, intros = 0, worst = null, shot = 0;
  const flows = new Set();
  for (let i = 0; i < 24 && answered < answers; i++) {
    await page.waitForFunction(() => window.groundSchool.state.prompt && !window.groundSchool.state.answered, null, { timeout: 5000 }).catch(() => {});
    const st = await snap(page);
    await frames(page);
    const w = await tooWide(page);
    if (w.docW > w.iw + 1 || w.out.length) worst ||= { item: st.item, flow: st.flow, ...w };
    if (t.shots && shot < 3) { shot++; await page.screenshot({ path: `${t.shots}/phone-${cid}-${shot}.png`, fullPage: true }); }
    flows.add(st.flow);
    if (st.flow === 'intro') {
      intros++;
      await page.locator('#next').scrollIntoViewIfNeeded();
      await page.tap('#next'); // "Got it"
    } else if (st.flow === 'choose' || st.flow === 'keys') {
      const sel = `#choice-area button[data-choice="${st.solution}"]`;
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
      const res = await answeredResult(page, 4000, st.serial);
      const right = res.right || res.learning;
      if (right) answered++;
      await page.clock.fastForward(3500); // the pause before the next prompt
    }
    await page.waitForFunction((n) => window.groundSchool.state.serial > n, st.serial, { timeout: 6000 }).catch(() => {});
  }
  t.check(`phone ${cid}: intro cards then ${answered} answers by tap or keyboard`, intros >= 1 && answered >= answers, `${intros} intros, ${answered} answered, flows ${[...flows].join()}`);
  t.check(`phone ${cid}: nothing wider than the 390 px screen`, !worst, JSON.stringify(worst));
  const clipped = await page.$$eval('#grid .cell', (cells) => cells.filter((c) => { const big = c.querySelector('b'); return big && (big.scrollWidth > c.clientWidth + 1 || big.getBoundingClientRect().left < c.getBoundingClientRect().left - 1); }).map((c) => c.dataset.id));
  if (clipped.length) t.log(`phone ${cid}: mastery big labels wider than their square (cosmetic): ${clipped.join(', ')}`);
  t.check(`phone ${cid}: no page errors`, page.errors.length === 0, page.errors.join(' | '));
  await page.context().close();
}

const run = suite('phone', async (t) => {
  for (const cid of t.args.length ? t.args : (await pickerCourses()).filter((c) => c !== 'phonetic')) await phoneCourse(t, cid);
});
export default run;
standalone(import.meta, run);
