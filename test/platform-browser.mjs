// Platform pieces: an interactive miss waits for a key and the tool shows the
// right placement (onResult), on the dev example course; and course progress
// survives export and import (roundTripCourse, run for every course by
// test:course / test:all, here for the example).
//
//   npm run test:framework
//   node test/platform-browser.mjs [base-url|local] [shots] [course ...]
import { suite, standalone, appReady, selectCourse, meetAll } from './lib/harness.mjs';

const snap = (page) => page.evaluate(() => { const s = window.groundSchool.state; return { serial: s.serial, flow: s.flow, item: s.prompt?.items?.[0], answered: s.answered, solution: s.prompt?.solution, keys: s.prompt?.solutionKeys }; });
const nextSerial = (page, s, t = 5000) => page.waitForFunction((n) => window.groundSchool.state.serial > n, s, { timeout: t }).then(() => true, () => false);

/** Export then import in a fresh profile brings back every card of this course. */
export async function roundTripCourse(t, cid, reuse = null) {
  // reuse: a page that already shows this course (its context must accept downloads); saves a page load.
  const page = reuse || await t.newPage({ viewport: { width: 1280, height: 700 }, acceptDownloads: true }, { clock: false });
  if (!reuse) await page.goto(t.base + '?seed=2&dev');
  await appReady(page);
  await selectCourse(page, cid);
  const n = await meetAll(page, 3);
  const [download] = await Promise.all([page.waitForEvent('download'), page.click('#export')]);
  const path = await download.path();
  await page.setInputFiles('#import', path);
  await page.waitForFunction(() => /Imported \d+ cards/.test(document.getElementById('store-note').textContent), null, { timeout: 30000 }).catch(() => {});
  const note = await page.textContent('#store-note');
  const back = Number((note.match(/Imported (\d+)/) || [])[1] || 0);
  const kept = await page.evaluate((c) => Object.keys(window.groundSchool.state.allCards).filter((k) => k.startsWith(c + ':')).length, cid);
  t.check(`roundtrip ${cid}: export then import brings back all ${n} cards`, back >= n && kept === n, `${note} kept ${kept}`);
  t.check(`roundtrip ${cid}: no page errors`, page.errors.length === 0, page.errors.join(' | '));
  if (!reuse) await page.context().close();
}

const run = suite('platform', async (t) => {
  const { check, shots } = t;
  const page = await t.newPage({ viewport: { width: 1440, height: 760 } });
  // ---- interactive miss: tool shows the answer, page waits for Enter
  await page.goto(t.base + '?seed=2&dev');
  await appReady(page);
  await selectCourse(page, '_example');
  await meetAll(page);
  await page.evaluate(() => document.activeElement.blur());
  await page.click('#play');
  await page.evaluate(() => document.activeElement.blur());
  let dialSeen = false;
  for (let i = 0; i < 40 && !dialSeen; i++) {
    await page.waitForFunction(() => window.groundSchool.state.prompt && !window.groundSchool.state.answered, null, { timeout: 5000 }).catch(() => {});
    const st = await snap(page);
    if (st.flow === 'interactive') { dialSeen = true; break; }
    if (st.flow === 'intro') await page.keyboard.press('Enter');
    else if (st.flow === 'key') await page.keyboard.press(String(st.solution).toLowerCase());
    else if (st.flow === 'choose') await page.keyboard.press(String(st.solution + 1));
    else if (st.flow === 'typed') { await page.waitForFunction(() => document.activeElement.id === 'answer'); await page.keyboard.type(String(st.solution)); await page.keyboard.press('Enter'); }
    else if (st.flow === 'keys') for (const k of st.keys[0].split('+')) await page.keyboard.press(k);
    if (st.flow !== 'intro') await page.clock.fastForward(3500); // skip the pause before the next prompt
    await nextSerial(page, st.serial);
  }
  check('example reached the dial (interactive) question', dialSeen);
  const st = await snap(page);
  // Turn the dial far from the target, then check.
  const target = st.solution;
  await page.evaluate((v) => window.groundSchool.state.tool.set(v), (target + 90) % 360);
  await page.click('#tool-check');
  await page.waitForFunction(() => window.groundSchool.state.answered, null, { timeout: 3000 }).catch(() => {});
  const answerMark = await page.$eval('#tool-area canvas', (c) => c.dataset.answer);
  check('interactive miss: the tool marks the right setting (onResult)', answerMark === String(target), `${answerMark} vs ${target}`);
  check('interactive miss: Next has focus', await page.evaluate(() => document.activeElement.id === 'next'));
  if (shots) await page.screenshot({ path: `${shots}/1440-interactive-miss.png` });
  await t.idle(page, 6000);
  const still = await snap(page);
  check('interactive miss: still waiting after 6 s (no auto-advance)', still.serial === st.serial && still.answered);
  check('interactive miss: says to press Enter', /Press Enter for the next one/.test(await page.textContent('#prompt-hint')));
  await page.keyboard.press('Enter');
  check('interactive miss: Enter moves on', await nextSerial(page, st.serial, 3000));
  check('no page errors', page.errors.length === 0, page.errors.join(' | '));
  await page.context().close();

  // ---- progress: export then import brings every card back
  for (const cid of t.args.length ? t.args : ['_example', 'instruments']) await roundTripCourse(t, cid);
});
export default run;
standalone(import.meta, run);
