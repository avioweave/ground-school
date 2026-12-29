// Browser test for the emergencies course in the main page. Answers prompts
// with single keys (one wrong on purpose), visits every level, checks intros come first, an idle question is never scored,
// and nothing scrolls at 1440x760 or 1280x700. Saves screenshots.
//
//   npm run test:course -- emergencies
//   node src/courses/emergencies/course.browser.mjs [base-url|local] [screenshot-dir]
import { suite, standalone, appReady, selectCourse, answeredResult } from '../../../test/lib/harness.mjs';

const run = suite('emergencies', async (t) => {
const { base, shots, check, sleep } = t;

const snap = (page) => page.evaluate(() => { const s = window.groundSchool.state; return { serial: s.serial, flow: s.flow, item: s.prompt?.items?.[0], answered: s.answered, solution: s.prompt?.solution, label: s.prompt?.label }; });
async function fits(page, label) {
  const m = await page.evaluate(() => ({ h: document.documentElement.scrollHeight, ih: innerHeight, w: document.documentElement.scrollWidth, iw: innerWidth }));
  check(`${label}: no page scrolling`, m.h <= m.ih && m.w <= m.iw, JSON.stringify(m));
}

  const ctx = await t.newContext({ viewport: { width: 1440, height: 760 }, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(base + '?seed=21');
  await appReady(page);
  await selectCourse(page, 'emergencies');
  check('emergencies course opens from its route (#emergencies)', await page.evaluate(() => window.groundSchool.state.course.id) === 'emergencies');
  await page.evaluate(() => document.activeElement.blur());
  await page.click('#play');
  const introduced = new Set();
  let answered = 0, wrongDone = false, idleDone = false;
  const shotTaken = new Set();
  for (const [level, wantAll] of [['engine', 5], ['fire', 5], ['help', 4], ['lost', 4]]) {
    const want = t.quick ? Math.min(2, wantAll) : wantAll; // test:all samples; test:course walks it all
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
        if (shots && !shotTaken.has('intro')) { shotTaken.add('intro'); await page.screenshot({ path: `${shots}/emergencies-1440-intro.png` }); }
        await sleep(120); await page.keyboard.press('Enter');
        await page.waitForFunction((s) => window.groundSchool.state.serial > s, st.serial, { timeout: 4000 }).catch(() => {});
        continue;
      }
      check(`${st.item} tested only after its intro`, introduced.has(st.item));
      await sleep(300);
      if (!idleDone && st.flow === 'choose') {
        idleDone = true;
        await t.idle(page, 13000);
        const s2 = await snap(page);
        check('idle 13 s: not scored, same question', !s2.answered && s2.serial === st.serial);
      }
      const key = `${level}-${st.item}`;
      if (shots && !shotTaken.has(key)) { shotTaken.add(key); await page.screenshot({ path: `${shots}/emergencies-1440-${level}-${st.flow}.png` }); }
      let expectRight = true;
      if (st.flow === 'typed') {
        await page.waitForFunction(() => document.activeElement.id === 'answer');
        await page.keyboard.type(String(st.solution)); await page.keyboard.press('Enter');
      } else {
        const nOpt = await page.evaluate(() => window.groundSchool.state.prompt.answer.options.length);
        const k = !wrongDone && level === 'fire' ? (st.solution + 1) % nOpt : st.solution;
        if (!wrongDone && level === 'fire') {
          wrongDone = true; expectRight = false;
          const pre = await page.evaluate(() => ({ why: window.groundSchool.state.prompt.why || '', seen: document.querySelector('#drill-view, main, body').innerText }));
          check('the why line is not on screen before the answer', !!pre.why && !pre.seen.includes(pre.why), pre.why);
        }
        await page.keyboard.press(String(k + 1));
      }
      const { ok, right } = await answeredResult(page, 3000, st.serial);
      check(`${level}: ${st.item} (${st.flow}) graded ${expectRight ? 'right' : 'wrong'} with one ${st.flow === 'typed' ? 'Enter' : 'key'}`, ok && right === expectRight, `answered ${ok}, text ${await page.textContent('#prompt-text')}, hint ${await page.textContent('#prompt-hint')}`);
      if (!expectRight) {
        const w = await page.evaluate(() => ({ why: window.groundSchool.state.prompt.why || '', hint: document.getElementById('prompt-hint').textContent, text: document.getElementById('prompt-text').textContent, answer: window.groundSchool.state.prompt.text }));
        check('after a miss: the right answer plus its why line', w.why && w.hint.includes(w.why) && w.text.includes(w.answer), JSON.stringify(w));
        if (shots) await page.screenshot({ path: `${shots}/emergencies-1440-miss.png` });
      }
      n++; answered++;
      await page.waitForFunction((s) => window.groundSchool.state.serial > s, st.serial, { timeout: 5000 }).catch(() => {});
    }
    check(`level ${level}: answered ${want}`, n >= want, String(n));
    await fits(page, `1440x760 ${level}`);
  }
  check('a wrong answer was graded wrong', wrongDone);
  // Picture options (reverse questions) render their thumbnails when they come up.
  const thumbs = await page.$$eval('#choice-area .opt-pic svg', (s) => s.length);
  t.log('     (option thumbnails on the last prompt: ' + thumbs + ')');
  await page.setViewportSize({ width: 1280, height: 700 });
  await sleep(300);
  await fits(page, '1280x700 emergencies');
  if (shots) await page.screenshot({ path: `${shots}/emergencies-1280.png` });
  // At 1280x700, one prompt per level must fit (reports and pictures are the tallest).
  for (const level of ['engine', 'fire', 'help', 'lost']) {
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
    if (shots) await page.screenshot({ path: `${shots}/emergencies-1280-${level}.png` });
  }
  check('no page errors', errors.length === 0, errors.join(' | '));
  await ctx.close();
});
export default run;
standalone(import.meta, run);
