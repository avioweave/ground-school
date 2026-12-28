// Browser test for the radio course in the main page. Speech recognition is
// mocked (it "hears" window.__speakAlts). Speaks calls with Enter, types one
// call in the fallback box, uses "?" once (a learning result, not a miss),
// answers choices with one key (one wrong on purpose), checks intros come
// first, an idle question is never scored, the page without speech
// recognition still works by typing, and nothing scrolls at 1440x760 or
// 1280x700. Saves screenshots.
//
//   node test/radio-browser.mjs http://127.0.0.1:PORT/ [screenshot-dir]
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
const MIC = `(() => { class FakeRec { start(){ setTimeout(() => { const said = window.__speakAlts || ['']; const res = said.map((transcript) => ({ transcript, confidence: 0.9 })); res.isFinal = true; window.__listens = (window.__listens || 0) + 1; this.onresult && this.onresult({ results: [res] }); this.onend && this.onend(); }, 60); } stop(){} abort(){} }
  window.SpeechRecognition = FakeRec; window.webkitSpeechRecognition = FakeRec; })();`;
const NO_SPEECH = `Object.defineProperty(window, 'webkitSpeechRecognition', { value: undefined, configurable: true }); Object.defineProperty(window, 'SpeechRecognition', { value: undefined, configurable: true });`;
const snap = (page) => page.evaluate(() => { const s = window.groundSchool.state; return { serial: s.serial, flow: s.flow, item: s.prompt?.items?.[0], answered: s.answered, solution: s.prompt?.solution, text: s.prompt?.text }; });
async function fits(page, label) {
  const m = await page.evaluate(() => ({ h: document.documentElement.scrollHeight, ih: innerHeight, w: document.documentElement.scrollWidth, iw: innerWidth }));
  check(`${label}: no page scrolling`, m.h <= m.ih && m.w <= m.iw, JSON.stringify(m));
}
const waitNext = (page, s, ms = 6000) => page.waitForFunction((n) => window.groundSchool.state.serial > n, s, { timeout: ms }).catch(() => {});
const result = async (page) => {
  const ok = await page.waitForFunction(() => window.groundSchool.state.answered, null, { timeout: 3000 }).then(() => true, () => false);
  const txt = ok ? await page.textContent('#prompt-text') : '';
  const fb = ok ? await page.textContent('#feedback') : '';
  return { ok, right: /✓/.test(txt), learning: /learning/.test(fb), txt, fb };
};

const browser = await chromium.launch();
try {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 760 }, deviceScaleFactor: 1 });
  await ctx.addInitScript(MIC);
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(base + '?seed=3');
  await page.evaluate(() => window.groundSchool.ready);
  check('radio course is in the picker', (await page.$$eval('#course option', (o) => o.map((x) => x.value))).includes('radio'));
  await page.selectOption('#course', 'radio');
  await page.waitForFunction(() => window.groundSchool.state.course.id === 'radio');
  await page.evaluate(() => document.activeElement.blur());
  await page.click('#play');
  const introduced = new Set();
  const shot = new Set();
  let wrongChoice = false, wrongSpeak = false, typedOnce = false, revealed = false, idle = false, spokenRight = 0;
  for (const [level, want] of [['pattern', 9], ['wx', 6], ['readback', 7]]) {
    await page.selectOption('#level', level);
    await page.evaluate(() => document.activeElement.blur());
    if ((await page.textContent('#play-label')) !== 'Pause') await page.click('#play');
    let n = 0;
    for (let i = 0; i < 30 && n < want; i++) {
      await page.waitForFunction(() => window.groundSchool.state.prompt && !window.groundSchool.state.answered, null, { timeout: 6000 }).catch(() => {});
      const st = await snap(page);
      if (st.flow === 'intro') {
        introduced.add(st.item);
        if (shots && !shot.has('intro-' + level)) { shot.add('intro-' + level); await page.screenshot({ path: `${shots}/radio-1440-intro-${level}.png` }); }
        await sleep(120); await page.keyboard.press('Enter'); await waitNext(page, st.serial, 4000); continue;
      }
      check(`${st.item} tested only after its intro`, introduced.has(st.item));
      await sleep(300);
      const key = `${level}-${st.flow}`;
      if (shots && !shot.has(key)) { shot.add(key); await page.screenshot({ path: `${shots}/radio-1440-${key}.png` }); }
      let expect = 'right';
      if (st.flow === 'interactive') {
        const model = st.solution.alternatives[0];
        if (!idle) {
          idle = true; await sleep(13000);
          const s2 = await snap(page);
          check('idle 13 s on a spoken call: not scored, same prompt', !s2.answered && s2.serial === st.serial);
        }
        if (!revealed && level === 'readback') {
          revealed = true; expect = 'learning';
          await page.keyboard.press('?');
          check('"?" shows the model call', (await page.textContent('#prompt-text')).includes('Answer:'));
          await page.focus('.mic-btn');
          await page.evaluate((m) => { window.__speakAlts = [m]; }, model);
          await page.keyboard.press('Enter');
        } else if (!typedOnce && level === 'pattern' && spokenRight >= 1) {
          typedOnce = true;
          await page.fill('.mic-typed', model.toLowerCase().replace(/[,.]/g, ''));
          await page.focus('.mic-typed'); await page.keyboard.press('Enter');
        } else if (!wrongSpeak && level === 'pattern') {
          wrongSpeak = true; expect = 'wrong';
          // Forget the airport name at the end, the way new pilots do.
          await page.evaluate((m) => { window.__speakAlts = [m.replace(/,[^,]*\.$/, '.'), 'mill brook traffic']; }, model);
          await page.keyboard.press('Enter');
        } else {
          // Recognizer style: alternatives, with plain numbers and "alpha".
          const heard = model.replace(/ alfa/gi, ' alpha').replace(/tree/g, 'three').replace(/niner/g, 'nine').replace(/[,.]/g, '');
          await page.evaluate((h) => { window.__speakAlts = ['something else entirely', h]; }, heard);
          await page.keyboard.press('Enter');
        }
      } else {
        const nOpt = await page.evaluate(() => window.groundSchool.state.prompt.answer.options.length);
        let k = st.solution;
        if (!wrongChoice && level === 'wx') { wrongChoice = true; k = (k + 1) % nOpt; expect = 'wrong'; }
        await page.keyboard.press(String(k + 1));
      }
      const r = await result(page);
      const got = r.learning ? 'learning' : r.right ? 'right' : 'wrong';
      check(`${level}: ${st.item} (${st.flow}) graded ${expect}`, r.ok && got === expect, `${got} :: ${r.txt} :: ${r.fb}`);
      if (st.flow === 'interactive' && got === 'right') spokenRight++;
      if (expect === 'wrong' && st.flow === 'interactive') {
        const hint = await page.textContent('#prompt-hint');
        check('a missed call names what was missing', /Missing: .*again at the end/.test(hint), hint);
        if (shots) await page.screenshot({ path: `${shots}/radio-1440-miss-call.png` });
        await sleep(2500);
        check('after a missed call the page waits for Enter', await page.evaluate((s) => window.groundSchool.state.serial === s, st.serial));
        await page.keyboard.press('Enter'); // Next is focused
      }
      n++;
      await waitNext(page, st.serial);
    }
    check(`level ${level}: answered ${want}`, n >= want, String(n));
    await fits(page, `1440x760 ${level}`);
  }
  check('typed fallback used once and graded', typedOnce);
  check('a spoken call was graded wrong once', wrongSpeak);
  check('"?" then speaking it counted as learning', revealed);
  check('mocked recognizer was used', (await page.evaluate(() => window.__listens || 0)) >= 5);
  await page.setViewportSize({ width: 1280, height: 700 });
  await page.selectOption('#level', 'wx');
  await page.evaluate(() => document.activeElement.blur());
  await sleep(400);
  await fits(page, '1280x700 recording');
  if (shots) await page.screenshot({ path: `${shots}/radio-1280-wx.png` });
  await page.selectOption('#level', 'readback');
  await page.evaluate(() => document.activeElement.blur());
  for (let i = 0; i < 6; i++) {
    const st = await snap(page);
    if (st.flow === 'interactive') break;
    if (st.flow === 'intro') await page.keyboard.press('Enter'); else await page.keyboard.press(String((st.solution ?? 0) + 1));
    await waitNext(page, st.serial);
  }
  await sleep(300);
  await fits(page, '1280x700 readback');
  const micBottom = await page.$eval('.tool-radio-mic', (e) => e.getBoundingClientRect().bottom).catch(() => 9999);
  check('1280x700: mic tool fully on screen', micBottom <= 700, String(micBottom));
  if (shots) await page.screenshot({ path: `${shots}/radio-1280-readback.png` });
  check('no page errors', errors.length === 0, errors.join(' | '));
  await ctx.close();

  // No speech recognition: the tool offers only typing, and it still works.
  const c2 = await browser.newContext({ viewport: { width: 1280, height: 700 }, deviceScaleFactor: 1 });
  await c2.addInitScript(NO_SPEECH);
  const p2 = await c2.newPage();
  await p2.goto(base + '?seed=9');
  await p2.evaluate(() => window.groundSchool.ready);
  await p2.selectOption('#course', 'radio');
  await p2.selectOption('#level', 'readback');
  await p2.evaluate(() => document.activeElement.blur());
  await p2.click('#play');
  let typedRight = false;
  for (let i = 0; i < 8 && !typedRight; i++) {
    await p2.waitForFunction(() => window.groundSchool.state.prompt && !window.groundSchool.state.answered, null, { timeout: 6000 }).catch(() => {});
    const st = await snap(p2);
    if (st.flow === 'intro') { await p2.keyboard.press('Enter'); await waitNext(p2, st.serial, 4000); continue; }
    check('no speech: no Say-it button', await p2.$$eval('.mic-btn', (b) => b.length) === 0);
    await p2.waitForFunction(() => document.activeElement?.classList.contains('mic-typed'));
    await p2.keyboard.type(st.solution.alternatives[0]);
    await p2.keyboard.press('Enter');
    const r = await result(p2);
    typedRight = r.right;
    check('no speech: typed readback graded right', r.right, r.txt);
    if (shots) await p2.screenshot({ path: `${shots}/radio-1280-no-speech.png` });
  }
  await fits(p2, '1280x700 no speech');
  await c2.close();
} finally {
  await browser.close();
}
console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
