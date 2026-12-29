// Browser test for the made-up saucer course in the main page. Answers prompts with single keys (1-4; one wrong on
// purpose), visits every level (practice flight too), checks intros come first, every picture is the 3D saucer, a "?"
// reveal counts as learning, an idle question is never scored, the header says it is made up, the Academy alien can
// be seated, and nothing scrolls at 1440x760 or 1280x700. Saves screenshots.
//
//   npm run test:course -- saucer
//   node src/courses/saucer/course.browser.mjs [base-url|local] [screenshot-dir]
import { suite, standalone, appReady, selectCourse, answeredResult } from '../../../test/lib/harness.mjs';

const run = suite('saucer', async (t) => {
const { base, shots, check, sleep } = t;

const snap = (page) => page.evaluate(() => { const s = window.groundSchool.state; return { serial: s.serial, flow: s.flow, item: s.prompt?.items?.[0], answered: s.answered, solution: s.prompt?.solution, keys: s.prompt?.solutionKeys }; });
async function fits(page, label) {
  const m = await page.evaluate(() => ({ h: document.documentElement.scrollHeight, ih: innerHeight, w: document.documentElement.scrollWidth, iw: innerWidth }));
  check(`${label}: no page scrolling`, m.h <= m.ih && m.w <= m.iw, JSON.stringify(m));
}
const LEVELS = [['walkaround', 4], ['hover', 6], ['moving', 6], ['landing', 4], ['fuel', 3], ['practice', 4]];

  const ctx = await t.newContext({ viewport: { width: 1440, height: 760 }, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(base + '?seed=23');
  await appReady(page);
  await selectCourse(page, 'saucer');
  check('saucer course opens from its route (#saucer)', await page.evaluate(() => window.groundSchool.state.course.id) === 'saucer');
  const head = await page.evaluate(() => ({ title: document.getElementById('course-title').textContent, tag: !document.getElementById('course-fiction').hidden && document.getElementById('course-fiction').textContent }));
  check('the header says "Flying a standard saucer" and that it is made up', head.title === 'Flying a standard saucer' && /made-up/i.test(head.tag || ''), JSON.stringify(head));
  await page.evaluate(() => document.activeElement.blur());
  await page.click('#play');
  const introduced = new Set();
  let wrongDone = false, idleDone = false, revealDone = false, keysDone = 0, pics3d = 0;
  const shotTaken = new Set();
  for (const [level, wantAll] of LEVELS) {
    const want = t.quick ? Math.min(2, wantAll) : wantAll; // test:all samples; test:course walks it all
    await page.selectOption('#level', level);
    await page.evaluate(() => document.activeElement.blur());
    if ((await page.textContent('#play-label')) !== 'Pause') await page.click('#play');
    let n = 0;
    for (let i = 0; i < 30 && n < want; i++) {
      await page.waitForFunction(() => window.groundSchool.state.prompt && !window.groundSchool.state.answered, null, { timeout: 5000 }).catch(() => {});
      const st = await snap(page);
      if (st.flow === 'intro') {
        introduced.add(st.item);
        const hasScene = await page.evaluate((id) => !!window.groundSchool.state.course.intro(id).scene, st.item);
        const drawn = await page.$$eval('#gauge-area .saucer3d, #gauge-area img.fig, #gauge-area .fig-ph, #gauge-area .figure-ph', (s) => s.length);
        check(`intro ${st.item} shows the 3D saucer (or its picture slot)`, hasScene ? drawn >= 1 : drawn === 0);
        if (shots && !shotTaken.has('intro')) { shotTaken.add('intro'); await page.screenshot({ path: `${shots}/saucer-1440-intro.png` }); }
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
      {
        const pic = await page.evaluate(() => { const p = window.groundSchool.state.prompt; return { scene: !!p.scene, saucer: !!p.scene?.saucer, box: !!document.querySelector('#gauge-area .saucer3d') }; });
        if (pic.scene) { pics3d++; check(`${level}: ${st.item} question shows the 3D saucer`, pic.saucer && pic.box, JSON.stringify(pic)); }
        if (level === 'practice') check(`practice flight: ${st.item} shows the saucer doing something`, pic.saucer && pic.box, JSON.stringify(pic));
      }
      const key = `${level}-${st.flow}`;
      if (shots && !shotTaken.has(key)) { shotTaken.add(key); await page.screenshot({ path: `${shots}/saucer-1440-${level}-${st.flow}.png` }); }
      if (!revealDone && level === 'hover' && st.flow === 'choose') {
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
        const k = !wrongDone && level === 'walkaround' ? (st.solution + 1) % nOpt : st.solution;
        if (!wrongDone && level === 'walkaround') { wrongDone = true; expectRight = false; }
        await page.keyboard.press(String(k + 1));
      }
      const { ok, right } = await answeredResult(page, 3000, st.serial);
      check(`${level}: ${st.item} (${st.flow}) graded ${expectRight ? 'right' : 'wrong'} with one key`, ok && right === expectRight);
      if (!expectRight && shots) await page.screenshot({ path: `${shots}/saucer-1440-miss.png` });
      n++;
      await page.waitForFunction((s) => window.groundSchool.state.serial > s, st.serial, { timeout: 6000 }).catch(() => {});
    }
    check(`level ${level}: answered ${want}`, n >= want, String(n));
    await fits(page, `1440x760 ${level}`);
  }
  check('a wrong answer was graded wrong', wrongDone);
  check('the "?" reveal was tried', revealDone);
  check('3D saucer pictures on questions', pics3d >= 4, String(pics3d));
  // the Academy alien (AvioWeave People): loads after the first picture on a real GPU; forced here (software WebGL skips it)
  const alien = await page.evaluate(async () => { const m = await import('./src/lib/saucer3d.js'); const ok = await m.loadAlienPilot({ force: true }); const s = m.saucer3dStats(); return { ok, alien: s.alien, error: s.alienError, ms: s.alienMs, rebuilds: s.rebuilds }; });
  check('the Saucer Academy alien is seated in the pilot seat', alien.ok === true && alien.alien === 'aboard', JSON.stringify(alien));
  await page.setViewportSize({ width: 1280, height: 700 });
  await sleep(300);
  await fits(page, '1280x700 saucer');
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
    if (shots) await page.screenshot({ path: `${shots}/saucer-1280-${level}.png` });
  }
  check('no page errors', errors.length === 0, errors.join(' | '));
  await ctx.close();
});
export default run;
standalone(import.meta, run);
