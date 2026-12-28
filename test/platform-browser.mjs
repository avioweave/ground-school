// Browser test for platform pieces: an interactive miss waits for a key and the
// tool shows the right placement (onResult), and picture-course progress
// survives export and import.
//
//   node test/platform-browser.mjs http://127.0.0.1:PORT/ [screenshot-dir]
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
const snap = (page) => page.evaluate(() => { const s = window.groundSchool.state; return { serial: s.serial, flow: s.flow, item: s.prompt?.items?.[0], answered: s.answered, solution: s.prompt?.solution, keys: s.prompt?.solutionKeys }; });
const nextSerial = (page, s, t = 5000) => page.waitForFunction((n) => window.groundSchool.state.serial > n, s, { timeout: t }).then(() => true, () => false);

const browser = await chromium.launch();
try {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 760 }, deviceScaleFactor: 1, acceptDownloads: true });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));

  // ---- interactive miss: tool shows the answer, page waits for Enter
  await page.goto(base + '?seed=2&dev');
  await page.evaluate(() => window.groundSchool.ready);
  await page.selectOption('#course', '_example');
  await page.waitForFunction(() => window.groundSchool.state.course.id === '_example');
  await page.evaluate(() => {
    const s = window.groundSchool.state;
    for (const item of s.course.items) {
      const c = { id: item.id, box: 2, due: 0, seen: 3, right: 3, wrong: 0, lapses: 0, streak: 3, avgMs: 900, last: 0, introducedAt: 1 };
      s.cards[item.id] = c; s.allCards[`${s.course.id}:${item.id}`] = c;
    }
    document.activeElement.blur();
  });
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
    await nextSerial(page, st.serial);
  }
  check('example reached the dial (interactive) question', dialSeen);
  const st = await snap(page);
  // Turn the dial far from the target with the keyboard, then check.
  const target = st.solution;
  await page.evaluate((v) => window.groundSchool.state.tool.set(v), (target + 90) % 360);
  await page.click('#tool-check');
  await page.waitForFunction(() => window.groundSchool.state.answered, null, { timeout: 3000 }).catch(() => {});
  const answerMark = await page.$eval('#tool-area canvas', (c) => c.dataset.answer);
  check('interactive miss: the tool marks the right setting (onResult)', answerMark === String(target), `${answerMark} vs ${target}`);
  check('interactive miss: Next has focus', await page.evaluate(() => document.activeElement.id === 'next'));
  if (shots) await page.screenshot({ path: `${shots}/1440-interactive-miss.png` });
  await sleep(6000);
  const still = await snap(page);
  check('interactive miss: still waiting after 6 s (no auto-advance)', still.serial === st.serial && still.answered);
  check('interactive miss: says to press Enter', /Press Enter for the next one/.test(await page.textContent('#prompt-hint')));
  await page.keyboard.press('Enter');
  check('interactive miss: Enter moves on', await nextSerial(page, st.serial, 3000));

  // ---- picture-course progress: export then import brings every card back
  const courses = await page.$$eval('#course option', (o) => o.map((x) => x.value).filter((v) => v !== 'phonetic' && v !== '_example'));
  for (const cid of courses) {
    await page.selectOption('#course', cid);
    await page.waitForFunction((c) => window.groundSchool.state.course.id === c, cid);
    const n = await page.evaluate(() => {
      const s = window.groundSchool.state;
      for (const item of s.course.items) {
        const c = { id: item.id, box: 3, due: 0, seen: 4, right: 4, wrong: 0, lapses: 0, streak: 4, avgMs: 900, last: 0, introducedAt: 1 };
        s.cards[item.id] = c; s.allCards[`${s.course.id}:${item.id}`] = c;
      }
      return s.course.items.length;
    });
    const [download] = await Promise.all([page.waitForEvent('download'), page.click('#export')]);
    const path = await download.path();
    await page.setInputFiles('#import', path);
    // Each import rewrites the whole store; with ten picture courses on a loaded machine it can take well over 8 s.
    await page.waitForFunction(() => /Imported \d+ cards/.test(document.getElementById('store-note').textContent), null, { timeout: 30000 }).catch(() => {});
    const note = await page.textContent('#store-note');
    const back = Number((note.match(/Imported (\d+)/) || [])[1] || 0);
    const kept = await page.evaluate((c) => Object.keys(window.groundSchool.state.allCards).filter((k) => k.startsWith(c + ':')).length, cid);
    check(`${cid}: export then import brings back all ${n} picture-course cards`, back >= n && kept === n, `${note} kept ${kept}`);
    await page.evaluate(() => { document.getElementById('store-note').textContent = ''; });
  }
  check('no page errors', errors.length === 0, errors.join(' | '));
  await ctx.close();
} finally {
  await browser.close();
}
console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
