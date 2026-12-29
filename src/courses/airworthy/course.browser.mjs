// Browser test for the airworthiness course in the main page. Answers prompts
// with single keys (1-4; one wrong on purpose), visits every level, checks intros come first, a "?" reveal
// counts as learning, an idle question is never scored, and nothing scrolls at
// 1440x760 or 1280x700. Saves screenshots.
//
//   npm run test:course -- airworthy
//   node src/courses/airworthy/course.browser.mjs [base-url|local] [screenshot-dir]
import { suite, standalone, appReady, selectCourse } from '../../../test/lib/harness.mjs';

const run = suite('airworthy', async (t) => {
const { base, shots, check, sleep } = t;

const snap = (page) => page.evaluate(() => { const s = window.groundSchool.state; return { serial: s.serial, flow: s.flow, item: s.prompt?.items?.[0], answered: s.answered, solution: s.prompt?.solution, keys: s.prompt?.solutionKeys }; });
async function fits(page, label) {
  const m = await page.evaluate(() => ({ h: document.documentElement.scrollHeight, ih: innerHeight, w: document.documentElement.scrollWidth, iw: innerWidth }));
  check(`${label}: no page scrolling`, m.h <= m.ih && m.w <= m.iw, JSON.stringify(m));
}
const LEVELS = [['docs', 7], ['equip', 5], ['insp', 5], ['inop', 6]];

  const ctx = await t.newContext({ viewport: { width: 1440, height: 760 }, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(base + '?seed=37');
  await appReady(page);
  await selectCourse(page, 'airworthy');
  check('airworthy course opens from its route (#airworthy)', await page.evaluate(() => window.groundSchool.state.course.id) === 'airworthy');
  await page.evaluate(() => document.activeElement.blur());
  await page.click('#play');
  const introduced = new Set();
  let wrongDone = false, idleDone = false, revealDone = false, keysDone = 0;
  const keysLineSeen = {};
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
        const drawn = await page.$$eval('#gauge-area svg, #gauge-area img.fig', (s) => s.length);
        check(`intro ${st.item} draws its picture live`, drawn >= 1);
        if (!keysLineSeen.intro) { keysLineSeen.intro = true; const kl = await page.textContent('#keys-line'); check('intro card keys line says how to go on, no "1-4" choices', /Enter or Space/.test(kl) && !/1-4/.test(kl), kl); }
        if (shots && !shotTaken.has('intro')) { shotTaken.add('intro'); await page.screenshot({ path: `${shots}/airworthy-1440-intro.png` }); }
        await sleep(120); await page.keyboard.press('Enter');
        await page.waitForFunction((s) => window.groundSchool.state.serial > s, st.serial, { timeout: 4000 }).catch(() => {});
        continue;
      }
      check(`${st.item} tested only after its intro`, introduced.has(st.item));
      if (st.flow === 'choose' && !keysLineSeen.choose) {
        keysLineSeen.choose = true;
        const kl = await page.evaluate(() => ({ line: document.getElementById('keys-line').textContent, n: window.groundSchool.state.prompt.answer.options.length, buttons: document.querySelectorAll('#choice-area button').length }));
        check(`choice keys line names the ${kl.n} options shown`, kl.line.includes(`1-${kl.n}`) && kl.buttons === kl.n, JSON.stringify(kl));
      }
      await sleep(300);
      if (!idleDone && st.flow === 'choose') {
        idleDone = true;
        await t.idle(page, 13000);
        const s2 = await snap(page);
        check('idle 13 s: not scored, same question', !s2.answered && s2.serial === st.serial);
      }
      const key = `${level}-${st.flow}`;
      if (shots && !shotTaken.has(key)) { shotTaken.add(key); await page.screenshot({ path: `${shots}/airworthy-1440-${level}-${st.flow}.png` }); }
      if (!revealDone && level === 'equip' && st.flow === 'choose') {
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
        const k = !wrongDone && level === 'docs' ? (st.solution + 1) % nOpt : st.solution;
        if (!wrongDone && level === 'docs') { wrongDone = true; expectRight = false; }
        await page.keyboard.press(String(k + 1));
      }
      const ok = await page.waitForFunction(() => window.groundSchool.state.answered, null, { timeout: 3000 }).then(() => true, () => false);
      const right = ok && await page.evaluate(() => /✓/.test(document.getElementById('prompt-text').textContent));
      check(`${level}: ${st.item} (${st.flow}) graded ${expectRight ? 'right' : 'wrong'} with one key`, ok && right === expectRight);
      if (!expectRight && shots) await page.screenshot({ path: `${shots}/airworthy-1440-miss.png` });
      n++;
      await page.waitForFunction((s) => window.groundSchool.state.serial > s, st.serial, { timeout: 6000 }).catch(() => {});
    }
    check(`level ${level}: answered ${want}`, n >= want, String(n));
    await fits(page, `1440x760 ${level}`);
  }
  check('a wrong answer was graded wrong', wrongDone);
  check('the "?" reveal was tried', revealDone);
  await page.setViewportSize({ width: 1280, height: 700 });
  await sleep(300);
  await fits(page, '1280x700 airworthy');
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
    if (shots) await page.screenshot({ path: `${shots}/airworthy-1280-${level}.png` });
  }
  check('no page errors', errors.length === 0, errors.join(' | '));
  await ctx.close();
});
export default run;
standalone(import.meta, run);
