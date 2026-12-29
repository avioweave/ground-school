// Browser test for the VOR course in the main page. Answers prompts
// with single keys (one wrong on purpose) and turns the OBS with a real
// mouse drag plus arrow keys, checks intros come first, an idle question is never scored,
// and nothing scrolls at 1440x760 or 1280x700. Saves screenshots.
//
//   npm run test:course -- vor
//   node src/courses/vor/course.browser.mjs [base-url|local] [screenshot-dir]
import { suite, standalone, appReady, selectCourse, answeredResult } from '../../../test/lib/harness.mjs';

const run = suite('vor', async (t) => {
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
  await page.goto(base + '?seed=12');
  await appReady(page);
  await selectCourse(page, 'vor');
  check('vor course opens from its route (#vor)', await page.evaluate(() => window.groundSchool.state.course.id) === 'vor');
  await page.evaluate(() => document.activeElement.blur());
  await page.click('#play');
  const introduced = new Set();
  let answered = 0, wrongDone = false, idleDone = false;
  const shotTaken = new Set();
  for (const [level, wantAll] of [['all', 14]]) {
    const want = t.quick ? Math.min(4, wantAll) : wantAll; // test:all samples; test:course walks it all
    await page.selectOption('#level', level);
    await page.evaluate(() => document.activeElement.blur());
    if ((await page.textContent('#play-label')) !== 'Pause') await page.click('#play');
    let n = 0;
    for (let i = 0; i < 25 && n < want; i++) {
      await page.waitForFunction(() => window.groundSchool.state.prompt && !window.groundSchool.state.answered, null, { timeout: 5000 }).catch(() => {});
      const st = await snap(page);
      if (st.flow === 'intro') {
        introduced.add(st.item);
        const drawn = await page.$$eval('#gauge-area svg, #gauge-area canvas', (s) => s.length);
        const needs = await page.evaluate(() => !!window.groundSchool.state.course.intro(window.groundSchool.state.prompt.items[0]).scene);
        check(`intro ${st.item} shows a picture when it has one`, !needs || drawn >= 1);
        if (shots && !shotTaken.has('intro')) { shotTaken.add('intro'); await page.screenshot({ path: `${shots}/vor-1440-intro.png` }); }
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
      if (shots && !shotTaken.has(key) && st.flow !== 'interactive') { shotTaken.add(key); await page.screenshot({ path: `${shots}/vor-1440-${level}-${st.flow}.png` }); }
      let expectRight = true;
      if (st.flow === 'interactive') {
        // One real drag around the dial (the OBS must turn), then arrow keys to the target, then Enter.
        const box = await page.$eval('#tool-area canvas', (c) => { const r = c.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, r: r.width / 2 }; });
        const before = await page.evaluate(() => window.groundSchool.state.tool.value);
        await page.mouse.move(box.x, box.y - box.r * 0.7); await page.mouse.down();
        await page.mouse.move(box.x + box.r * 0.7, box.y, { steps: 6 }); await page.mouse.up();
        const after = await page.evaluate(() => window.groundSchool.state.tool.value);
        check('OBS: a drag around the dial turns it (about 90 degrees)', Math.abs(((after - before + 540) % 360) - 180) > 60, `${before} -> ${after}`);
        await page.evaluate(() => document.activeElement.blur());
        const target = await page.evaluate(() => window.groundSchool.state.prompt.target);
        for (let k = 0; k < 200; k++) {
          const val = await page.evaluate(() => window.groundSchool.state.tool.value);
          const d = ((target - val + 540) % 360) - 180;
          if (Math.abs(d) <= 1) break;
          if (Math.abs(d) >= 10) { await page.keyboard.down('Shift'); await page.keyboard.press(d > 0 ? 'ArrowRight' : 'ArrowLeft'); await page.keyboard.up('Shift'); }
          else await page.keyboard.press(d > 0 ? 'ArrowRight' : 'ArrowLeft');
        }
        const ds = await page.$eval('#tool-area canvas', (c) => ({ ...c.dataset }));
        check('OBS at the target: needle centered with TO', ds.toFrom === 'TO' && Math.abs(Number(ds.needle)) < 0.15, JSON.stringify(ds));
        await fits(page, `${await page.evaluate(() => innerWidth)} OBS prompt`);
        const toolBottom = await page.$eval('#tool-area canvas', (c) => c.getBoundingClientRect().bottom);
        check('OBS gauge fully on screen', toolBottom <= await page.evaluate(() => innerHeight), String(toolBottom));
        if (shots && !shotTaken.has('obs')) { shotTaken.add('obs'); await page.screenshot({ path: `${shots}/vor-1440-obs.png` }); }
        await page.keyboard.press('Enter');
      } else if (st.flow === 'typed') {
        await page.waitForFunction(() => document.activeElement.id === 'answer');
        await page.keyboard.type(String(st.solution)); await page.keyboard.press('Enter');
      } else {
        const nOpt = await page.evaluate(() => window.groundSchool.state.prompt.answer.options.length);
        const k = !wrongDone && level === 'all' ? (st.solution + 1) % nOpt : st.solution;
        if (!wrongDone && level === 'all') { wrongDone = true; expectRight = false; }
        await page.keyboard.press(String(k + 1));
      }
      const { ok, right } = await answeredResult(page, 3000, st.serial);
      check(`${level}: ${st.item} (${st.flow}) graded ${expectRight ? 'right' : 'wrong'} with one ${st.flow === 'typed' ? 'Enter' : 'key'}`, ok && right === expectRight, `answered ${ok}, text ${await page.textContent('#prompt-text')}, hint ${await page.textContent('#prompt-hint')}`);
      if (!expectRight && shots) await page.screenshot({ path: `${shots}/vor-1440-miss.png` });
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
  await fits(page, '1280x700 vor');
  if (shots) await page.screenshot({ path: `${shots}/vor-1280.png` });
  // Drive prompts at 1280 until a picture-option question shows, to check its fit.
  let sawThumbs = false, obs1280 = false, obsMissDone = false;
  await page.selectOption('#level', 'all');
  await page.evaluate(() => document.activeElement.blur());
  for (let i = 0; i < 80 && !(sawThumbs && obsMissDone); i++) {
    await page.waitForFunction(() => window.groundSchool.state.prompt && !window.groundSchool.state.answered, null, { timeout: 5000 }).catch(() => {});
    const st = await snap(page);
    if (st.flow === 'intro') { await page.keyboard.press('Enter'); await page.waitForFunction((s) => window.groundSchool.state.serial > s, st.serial, { timeout: 4000 }).catch(() => {}); continue; }
    if (await page.$$eval('#choice-area .opt-pic svg', (s) => s.length) === 4) {
      sawThumbs = true;
      await fits(page, '1280x700 picture options');
      if (shots) await page.screenshot({ path: `${shots}/vor-1280-picture-options.png` });
    }
    if (st.flow === 'interactive' && !obs1280) { obs1280 = true; await sleep(300); const tb = await page.$eval('#tool-area canvas', (c) => c.getBoundingClientRect().bottom); check('1280x700: OBS gauge fully on screen', tb <= 700, String(tb)); await fits(page, '1280x700 OBS prompt'); }
    if (st.flow === 'interactive' && !obsMissDone) {
      // A miss on the OBS: the tool turns to the right setting (onResult) and the page waits for Enter.
      obsMissDone = true;
      await page.evaluate(() => { const s = window.groundSchool.state; s.tool.set((s.prompt.target + 90) % 360); document.activeElement.blur(); });
      await page.keyboard.press('Enter');
      await page.waitForFunction(() => window.groundSchool.state.answered, null, { timeout: 3000 }).catch(() => {});
      const shown = await page.$eval('#tool-area canvas', (c) => ({ answer: c.dataset.answer, value: c.dataset.value, flag: c.dataset.toFrom }));
      const target = await page.evaluate(() => window.groundSchool.state.prompt.target);
      check('OBS miss: the tool turns to the right setting with a TO flag (onResult)', shown.answer === String(target) && shown.flag === 'TO', JSON.stringify(shown) + ' ' + target);
      if (shots) await page.screenshot({ path: `${shots}/vor-1280-obs-miss.png` });
      await t.idle(page, 3500);
      check('OBS miss: the page waits for a key (untimed)', await page.evaluate((n) => window.groundSchool.state.serial === n, st.serial));
      await page.keyboard.press('Enter');
      await page.waitForFunction((s) => window.groundSchool.state.serial > s, st.serial, { timeout: 5000 }).catch(() => {});
      continue;
    }
    if (st.flow === 'interactive') { await page.evaluate(() => { window.groundSchool.state.tool.set(window.groundSchool.state.prompt.target); document.activeElement.blur(); }); await page.keyboard.press('Enter'); }
    else await page.keyboard.press(String(st.solution + 1));
    await page.waitForFunction((s) => window.groundSchool.state.serial > s, st.serial, { timeout: 5000 }).catch(() => {});
  }
  check('an OBS miss came up at 1280x700', obsMissDone);

  check('a "which map matches?" question with four map options came up and fits', sawThumbs);
  t.log('     (OBS prompt checked at 1280x700: ' + obs1280 + ')');
  check('no page errors', errors.length === 0, errors.join(' | '));
  await ctx.close();
});
export default run;
standalone(import.meta, run);
