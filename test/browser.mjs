// Browser test: drives the page in headless Chromium with audio and speech
// recognition mocked. Covers intro cards for new items, the quick-fire flow
// (one keystroke per letter, audio plays by itself after Start), the
// no-answer reveal, the cheat sheet, typed, choose, read and speak modes,
// pause, persistence across a reload, export/import, the fit at 1440x760,
// 1280x700 and phone width, and saves screenshots.
//
//   npm run test:framework   (also part of npm run test:course -- phonetic)
//   node test/browser.mjs [base-url|local] [screenshot-dir]
//
// Needs the playwright package (NODE_PATH may point at another checkout's
// node_modules).
import { readFileSync } from 'node:fs';
import { suite, standalone, appReady, selectCourse, answeredResult } from './lib/harness.mjs';

const run = suite('drill', async (t) => {
const { base, shots, check, sleep } = t;

const VERSION = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8')).version;

// Replaces Web Audio with a recorder and SpeechRecognition with a stub that
// "hears" window.__speakAnswer.
const MOCKS = `
(() => {
  const made = [];
  window.__audioMade = made;
  class Param { constructor(v=0){ this.value=v; } setValueAtTime(){} linearRampToValueAtTime(){} exponentialRampToValueAtTime(){} }
  class Node { constructor(kind){ this.kind=kind; made.push(this); } connect(){} disconnect(){} }
  class FakeCtx {
    constructor(){ this.state='running'; this.sampleRate=48000; this.destination=new Node('destination'); }
    get currentTime(){ return performance.now()/1000; }
    resume(){ return Promise.resolve(); }
    createGain(){ const n=new Node('gain'); n.gain=new Param(1); return n; }
    createBiquadFilter(){ const n=new Node('biquad'); n.frequency=new Param(); n.Q=new Param(); n.type=''; return n; }
    createWaveShaper(){ return new Node('shaper'); }
    createBufferSource(){ const n=new Node('source'); n.start=(t)=>{ n.startedAt=t; }; n.stop=()=>{}; return n; }
    createBuffer(ch, len, rate){ const d=new Float32Array(len); return { duration: len/rate, getChannelData: () => d }; }
    decodeAudioData(buf){ return Promise.resolve({ duration: 0.25, bytes: buf.byteLength }); }
  }
  window.AudioContext = FakeCtx;
  window.webkitAudioContext = FakeCtx;
  if (!window.__noSpeech) {
    class FakeRec {
      start(){ setTimeout(() => {
        const said = window.__speakAlts || [window.__speakAnswer || ''];
        const res = said.map((transcript) => ({ transcript, confidence: 0.9 })); res.isFinal = true;
        this.onresult && this.onresult({ results: [res] });
        this.onend && this.onend();
      }, 30); }
      stop(){} abort(){}
    }
    window.SpeechRecognition = FakeRec;
    window.webkitSpeechRecognition = FakeRec;
  }
})();
`;
const NO_SPEECH = `window.__noSpeech = true;
  Object.defineProperty(window, 'webkitSpeechRecognition', { value: undefined, configurable: true });
  Object.defineProperty(window, 'SpeechRecognition', { value: undefined, configurable: true });`;

const snap = (page) => page.evaluate(() => {
  const s = window.groundSchool.state;
  return {
    serial: s.serial, answered: s.answered, flow: s.flow, paused: s.paused, started: s.started,
    text: s.prompt.text, items: s.prompt.items, tokens: s.prompt.tokens, streak: s.streak,
    promptPlays: s.plays.filter((p) => p.serial === s.serial && p.kind === 'prompt').length,
    otherPlays: s.plays.filter((p) => p.kind !== 'prompt').length,
    reveals: s.plays.filter((p) => p.serial === s.serial && p.kind === 'reveal').length
  };
});
const waitPlay = (page, serial, n = 1) => page.waitForFunction(([sr, k]) =>
  window.groundSchool.state.plays.filter((p) => p.serial === sr && p.kind === 'prompt').length >= k, [serial, n], { timeout: 5000 }).then(() => true, () => false);
const waitSerial = (page, after, timeout = 5000) => page.waitForFunction((n) => window.groundSchool.state.serial > n, after, { timeout }).then(() => true, () => false);

async function fits(page) {
  return page.evaluate(() => ({ h: document.documentElement.scrollHeight, ih: innerHeight, w: document.documentElement.scrollWidth, iw: innerWidth }));
}
async function inView(page, sel) {
  return page.$eval(sel, (el) => { const r = el.getBoundingClientRect(); return r.width > 0 && r.top >= 0 && r.bottom <= innerHeight && r.left >= 0 && r.right <= innerWidth; });
}
async function setMode(page, mode) {
  await page.click(`#modes button[data-mode="${mode}"]`);
  await page.waitForFunction((m) => window.groundSchool.state.settings.mode === m && !window.groundSchool.state.answered, mode);
  await page.evaluate(() => { if (document.activeElement.tagName === 'BUTTON') document.activeElement.blur(); });
}
async function setLevel(page, level) {
  await page.selectOption('#level', level);
  await page.waitForFunction((l) => window.groundSchool.state.settings.level === l && !window.groundSchool.state.answered, level);
  await page.evaluate(() => { if (document.activeElement.tagName === 'SELECT') document.activeElement.blur(); });
}
async function verdict(page) {
  await page.waitForSelector('#feedback .verdict', { timeout: 15000 });
  return page.$eval('#feedback .verdict', (el) => ({ ok: el.classList.contains('ok'), text: el.textContent }));
}
// Practice through intro cards (press each one's key) until a prompt asks something.
async function skipIntros(page) {
  for (let i = 0; i < 12; i++) {
    const s = await snap(page);
    if (s.flow !== 'intro') return s;
    await page.keyboard.press(s.text.toLowerCase());
    await waitSerial(page, s.serial, 4000);
  }
  return snap(page);
}
// Answer until the prompt is an item that has been answered before (not a first test).
async function untilSeenBefore(page) {
  for (let i = 0; i < 20; i++) {
    const s = await skipIntros(page);
    const seen = await page.evaluate((id) => (window.groundSchool.state.cards[id]?.seen || 0) > 0, s.items[0]);
    if (seen && s.flow === 'quick') return s;
    await waitPlay(page, s.serial);
    await page.keyboard.press(s.text.toLowerCase());
    await waitSerial(page, s.serial, 3000);
  }
  return snap(page);
}
const noMisses = (page) => page.evaluate(() => Object.values(window.groundSchool.state.cards).filter((c) => c.wrong || c.lapses).map((c) => c.id));
// Mark every item as met, so long prompts can use any letter or digit.
async function knowAll(page) {
  await page.evaluate(() => {
    const s = window.groundSchool.state;
    for (const item of s.course.items) {
      const c = { id: item.id, box: 2, due: 0, seen: 3, right: 3, wrong: 0, lapses: 0, streak: 3, avgMs: 900, last: 0, introducedAt: 1 };
      s.cards[item.id] = c;
      s.allCards[`${s.course.id}:${item.id}`] = c;
    }
    s.pendingSaves += 1;
    s.store.saveCards(s.course.id, Object.values(s.cards)).finally(() => { s.pendingSaves -= 1; });
  });
}
function wrongKey(text) {
  if (/^[0-9]$/.test(text)) return text === '7' ? '6' : '7';
  return text === 'Q' ? 'k' : 'q';
}
function wrongText(text) {
  const chars = [...text];
  for (let i = chars.length - 1; i >= 0; i--) {
    if (/[0-9]/.test(chars[i])) { chars[i] = chars[i] === '7' ? '6' : '7'; return chars.join(''); }
    if (/[A-Z]/.test(chars[i]) && i > 0) { chars[i] = chars[i] === 'Q' ? 'K' : 'Q'; return chars.join(''); }
  }
  return text + '7';
}
const words = (page) => page.evaluate(async () => (await import('./src/courses/phonetic.js')).spokenText(window.groundSchool.prompt.tokens));

const errors = [];
  const context = await t.newContext({ viewport: { width: 1440, height: 760 }, deviceScaleFactor: 1, acceptDownloads: true });
  await context.addInitScript(MOCKS);
  const page = await context.newPage();
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(base + '?seed=7');
  await appReady(page);
  check('page loads with the version', (await page.textContent('#version')) === 'v' + VERSION);
  check('mastery grid shows every letter and number', (await page.$$('#grid .cell')).length === 36);
  const voices = await page.$$eval('#voice optgroup:first-child option', (o) => o.map((x) => x.value));
  check('recorded voices listed (mixed + 4)', voices[0] === 'mixed' && voices.length === 5, voices.join());
  const dur = await page.evaluate(async () => {
    const res = await fetch('audio/af_heart/normal/bravo.ogg');
    const ctx = new OfflineAudioContext(1, 24000, 24000);
    return (await ctx.decodeAudioData(await res.arrayBuffer())).duration;
  });
  check('Chromium decodes a real Opus clip', dur > 0.2 && dur < 1.5, String(dur));

  // ---- Start
  let s = await snap(page);
  check('before Start: nothing plays, button says Start', s.promptPlays === 0 && !s.started && (await page.textContent('#play-label')) === 'Start');
  await page.keyboard.press('a');
  check('before Start: letter keys do not answer', !(await snap(page)).answered);
  check('new profile: first prompt is an intro card for A', s.flow === 'intro' && s.text === 'A');
  await page.click('#play');
  check('Start plays the first prompt', await waitPlay(page, s.serial));
  check('desktop: no touch answer box', !(await page.isVisible('#quick-key')));
  const intro = await page.evaluate(() => ({ text: document.getElementById('prompt-text').textContent, cls: document.getElementById('prompt-text').className, hint: document.getElementById('prompt-hint').textContent, kind: document.getElementById('prompt-kind').textContent }));
  check('intro card: "Alfa = A", press A', intro.text === 'Alfa = A' && intro.cls.includes('intro') && /Press A/.test(intro.hint) && intro.kind === 'New letter', JSON.stringify(intro));
  if (shots) await page.screenshot({ path: `${shots}/1440-intro.png` });
  await t.idle(page, 2500);
  check('intro card: no timer, still waiting after 2.5 s', (await snap(page)).serial === s.serial);
  await page.keyboard.press('b');
  const nudged = await page.evaluate(() => document.getElementById('prompt-hint').textContent);
  check('intro card: a wrong key points at the right one, no score', /That was B\. Press A/.test(nudged) && (await snap(page)).serial === s.serial && (await noMisses(page)).length === 0, nudged);
  check('intro card: the right letter is highlighted in the grid', (await page.$$('#grid .cell.hint-flash[data-id="A"]')).length === 1);
  await page.keyboard.press('a');
  check('intro card: its key moves on', await waitSerial(page, s.serial, 2000));
  check('intro: A introduced, not scored', await page.evaluate(() => { const c = window.groundSchool.state.cards.A; return !!c.introducedAt && c.seen === 0 && c.wrong === 0; }));

  // ---- New profile: intros first, then 10 tests answered with one keystroke each
  const introduced = new Set();
  let tests = 0, autoplayed = true, oneKey = true, beforeIntro = [], stuck = '', introsInOrder = [];
  introduced.add('A'); introsInOrder.push('A');
  let questionSeen = null;
  for (let i = 0; i < 40 && tests < 10; i++) {
    s = await snap(page);
    if (!(await waitPlay(page, s.serial))) { autoplayed = false; stuck += ` no play ${s.serial}`; }
    if (s.flow === 'intro') {
      introduced.add(s.items[0]);
      introsInOrder.push(s.items[0]);
      await page.keyboard.press(s.text.toLowerCase());
      if (!(await waitSerial(page, s.serial, 4000))) { stuck += ` intro ${s.text} stuck`; break; }
      continue;
    }
    if (!questionSeen) {
      const q = await page.evaluate(() => ({ text: document.getElementById('prompt-text').textContent, kind: document.getElementById('prompt-kind').textContent, hint: document.getElementById('prompt-hint').textContent }));
      questionSeen = q;
      if (shots) await page.screenshot({ path: `${shots}/1440-question.png` });
    }
    if (s.flow !== 'quick') { oneKey = false; stuck += ` flow ${s.flow}`; break; }
    for (const id of s.items) if (!introduced.has(id)) beforeIntro.push(id);
    await page.keyboard.press(s.text.toLowerCase());
    tests++;
    if (!(await waitSerial(page, s.serial, 3000))) { stuck += ` stuck on ${s.text}`; break; }
  }
  check('new profile: never tested on an item before its intro card', beforeIntro.length === 0, beforeIntro.join());
  check('new profile: starts with A-E', introsInOrder.slice(0, 5).join('') === 'ABCDE', introsInOrder.join(''));
  check('quick-fire: 10 answered with single keystrokes, no clicks', tests === 10 && oneKey && !stuck, stuck);
  check('quick-fire: every prompt played by itself after Start', autoplayed, stuck);
  s = await snap(page);
  check('quick-fire: streak counts all 10', s.streak === 10, String(s.streak));
  check('a test looks like a question: "?" and "Which letter?"', questionSeen && questionSeen.text === '?' && questionSeen.kind === 'Question' && /Which (letter|number)\?/.test(questionSeen.hint), JSON.stringify(questionSeen));
  check('fresh profile: intros and right answers record no miss anywhere', (await noMisses(page)).length === 0, (await noMisses(page)).join());
  const timed = await page.evaluate(() => Object.values(window.groundSchool.state.cards).filter((c) => c.seen > 0 && c.avgMs > 0).length);
  check('quick-fire: response time saved on graded cards', timed >= 3, String(timed) + ' ' + JSON.stringify(await page.evaluate(() => Object.values(window.groundSchool.state.cards).map((c) => [c.id, c.seen, c.avgMs]))));

  // ---- Wrong key: "Word = X" in red, word said again, then on
  s = await skipIntros(page);
  await waitPlay(page, s.serial);
  await page.keyboard.press(wrongKey(s.text));
  await page.waitForFunction(() => { if (!window.groundSchool.state.answered) return false; window.__answeredAt ??= performance.now(); return true; });
  const miss = await page.$eval('#prompt-text', (el) => ({ cls: el.className, text: el.textContent }));
  check('wrong key: shows "Word = X" big in red', miss.cls.includes('miss') && miss.text.endsWith(`= ${s.text}`), JSON.stringify(miss));
  check('wrong key: says "Not quite", names the key pressed', /^Not quite: you pressed /.test(await page.textContent('#prompt-hint')));
  check('wrong key: grid cell flashes red', (await page.$$(`#grid .cell.bad-flash[data-id="${s.text}"]`)).length === 1);
  if (shots) await page.screenshot({ path: `${shots}/1440-quick-miss.png` });
  check('wrong key: the word is said once more', (await page.evaluate((n) => window.groundSchool.state.plays.filter((p) => p.serial === n && p.kind === 'reveal').length, s.serial)) === 1);
  check('wrong key: moves on by itself', await waitSerial(page, s.serial, 3000));
  // Page time from the answer to the next prompt (not wall time: the checks above take a while under load).
  const waited = await page.evaluate(() => Math.round(window.groundSchool.state.shownAt - window.__answeredAt));
  check('wrong key: waits about 0.7 s, not much longer', waited >= 300 && waited < 2000, `${waited} ms`);
  check('streak resets after a miss', (await snap(page)).streak === 0);

  // ---- Timed practice (opt-in): answer shown after 6 s, time's up 4 s later
  check('timed practice is off by default', !(await page.isChecked('#timed')));
  await page.check('#timed');
  await page.evaluate(() => document.activeElement.blur());
  s = await untilSeenBefore(page);
  await waitPlay(page, s.serial);
  await page.waitForFunction(() => !window.groundSchool.state.playing);
  // The page clock is paused and run forward in 250 ms steps: when does the answer show, when is time up?
  await t.pause(page);
  const at = { reveal: null, up: null };
  let upHint = '';
  for (let ms = 250; ms <= 12000 && at.up == null; ms += 250) {
    await page.clock.runFor(250);
    const st = await page.evaluate(() => ({ r: document.getElementById('prompt-text').classList.contains('reveal'), a: window.groundSchool.state.answered }));
    if (st.r && at.reveal == null) {
      at.reveal = ms;
      const rev = await page.evaluate(() => ({ text: document.getElementById('prompt-text').textContent, hint: document.getElementById('prompt-hint').textContent }));
      check('timed: the answer appears after about 6 s, without saying miss', rev.text.endsWith(`= ${s.text}`) && ms >= 4000 && ms <= 6500 && !/miss|wrong/i.test(rev.hint), `${JSON.stringify(rev)} at ${ms} ms`);
      if (shots) await page.screenshot({ path: `${shots}/1440-no-key-reveal.png` });
    }
    if (st.a) { at.up = ms; upHint = await page.textContent('#prompt-hint'); }
  }
  await page.clock.resume();
  const upAfter = at.up - at.reveal;
  check('timed: time\'s up about 4 s after the reveal', at.reveal != null && upAfter >= 3750 && upAfter <= 4250 && /^Time's up — it was .+ = /.test(upHint), `${upAfter} ms: ${upHint}`);
  check('no key: then moves on by itself', await waitSerial(page, s.serial, 5000));
  const lastCard = await page.evaluate((id) => window.groundSchool.state.cards[id], s.items[0]);
  check('no key: a true time-out goes back to box 1 as a miss', lastCard.box === 1 && lastCard.wrong >= 1, JSON.stringify(lastCard));
  await page.uncheck('#timed');
  await page.evaluate(() => document.activeElement.blur());

  // ---- Space replays; Esc and leaving the tab pause
  s = await skipIntros(page);
  await waitPlay(page, s.serial);
  await page.waitForFunction(() => !window.groundSchool.state.playing);
  await page.keyboard.press('Space');
  check('Space replays the prompt', await waitPlay(page, s.serial, 2));
  await page.keyboard.press('Escape');
  check('Esc pauses', (await snap(page)).paused && (await page.textContent('#play-label')) === 'Resume');
  await t.idle(page, 4500);
  check('paused: the no-key timer does not fire', !(await snap(page)).answered && (await snap(page)).serial === s.serial);
  await page.keyboard.press(s.text.toLowerCase());
  check('paused: answers are ignored', !(await snap(page)).answered);
  await page.keyboard.press('Escape');
  check('Esc again resumes and replays', !(await snap(page)).paused && await waitPlay(page, s.serial, 3));
  await page.evaluate(() => {
    Object.defineProperty(document, 'visibilityState', { value: 'hidden', configurable: true });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  check('leaving the tab pauses', (await snap(page)).paused);
  await page.evaluate(() => Object.defineProperty(document, 'visibilityState', { value: 'visible', configurable: true }));
  await page.click('#play');
  check('Resume button continues', !(await snap(page)).paused);
  await page.evaluate(() => document.activeElement.blur());

  // ---- Cheat sheet
  await page.click('#help-toggle');
  check('Help opens the cheat sheet with all 36', await page.isVisible('#help-view') && (await page.$$('#help-grid .help-item')).length === 36);
  check('cheat sheet pauses the drill', (await snap(page)).paused);
  const othersBefore = (await snap(page)).otherPlays;
  await page.click('#help-grid .help-item:nth-child(30)');
  check('cheat sheet: selecting an entry plays it', await page.waitForFunction((n) => window.groundSchool.state.plays.filter((p) => p.kind !== 'prompt').length > n, othersBefore, { timeout: 3000 }).then(() => true, () => false));
  let f = await fits(page);
  check('1440x760 cheat sheet: no page scrolling', f.h <= f.ih && f.w <= f.iw, JSON.stringify(f));
  if (shots) await page.screenshot({ path: `${shots}/1440-cheat-sheet.png` });
  await page.evaluate(() => document.activeElement.blur());
  await page.keyboard.press('Escape');
  check('Esc closes the cheat sheet and resumes', await page.isVisible('#drill-view') && !(await snap(page)).paused);
  await page.keyboard.press('?');
  check('? on a waiting question shows its answer (not the cheat sheet)', await page.isVisible('#drill-view') && (await page.$eval('#prompt-text', (el) => el.className)).includes('reveal'));
  await page.click('#help-toggle');
  check('Help button opens the cheat sheet again', await page.isVisible('#help-view'));
  await page.click('#help-close');
  check('Back to the drill closes it', await page.isVisible('#drill-view'));

  // ---- Longer prompts: type, Enter, and it moves on by itself
  await knowAll(page);
  await setLevel(page, 'callsigns');
  s = await snap(page);
  check('callsigns use the typed flow and play by themselves', s.flow === 'typed' && await waitPlay(page, s.serial), s.flow);
  check('typed: the answer box has focus', await page.waitForFunction(() => document.activeElement.id === 'answer', null, { timeout: 2000 }).then(() => true, () => false));
  await page.keyboard.type(s.text);
  await page.keyboard.press('Enter');
  let v = await verdict(page);
  check(`typed: "${s.text}" accepted`, v.ok, v.text);
  check('typed: moves on without a second Enter', await waitSerial(page, s.serial, 3000));
  s = await snap(page);
  check('typed: next one plays by itself', await waitPlay(page, s.serial));
  await page.waitForFunction(() => document.activeElement.id === 'answer');
  await page.keyboard.type(wrongText(s.text));
  await page.keyboard.press('Enter');
  v = await verdict(page);
  check('typed: wrong answer rejected', !v.ok, v.text);
  const chips = await page.$$eval('#feedback .chip', (c) => c.map((x) => x.className));
  check('typed: word-by-word feedback', chips.some((c) => /wrong|missing|extra/.test(c)), chips.join());
  check('typed: small Next fallback visible', await page.isVisible('#next'));
  f = await fits(page);
  check('1440x760 typed feedback: no page scrolling', f.h <= f.ih && f.w <= f.iw, JSON.stringify(f));
  if (shots) await page.screenshot({ path: `${shots}/1440-typed-feedback.png` });
  const t1 = Date.now();
  await page.click('#next');
  check('typed: Next skips the wait', await waitSerial(page, s.serial, 1000) && Date.now() - t1 < 1000);
  for (const level of ['frequencies', 'numbers']) {
    await setLevel(page, level);
    s = await snap(page);
    await waitPlay(page, s.serial);
    await page.click('#answer');
    await page.keyboard.type(s.text);
    await page.keyboard.press('Enter');
    v = await verdict(page);
    // Multi-token prompts; an altitude such as 15,000 is only 3 tokens (one fife thousand).
    check(`level ${level}: "${s.text}" accepted`, v.ok && s.tokens.length >= 2, `${v.text} (${s.tokens.length} tokens)`);
  }

  // ---- Static level from the slider
  await page.selectOption('#static-mode', 'manual');
  await page.$eval('#static', (el) => { el.value = '60'; el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); });
  await setLevel(page, 'letters');
  s = await snap(page);
  await waitPlay(page, s.serial);
  // player.log gets its entry only after the clips are fetched: wait for this prompt's play.
  await page.waitForFunction((t) => JSON.stringify(window.groundSchool.player.log.at(-1)?.tokens) === t, JSON.stringify(s.tokens), { timeout: 10000 }).catch(() => {});
  const lastPlay = await page.evaluate(() => window.groundSchool.player.log.at(-1));
  check('static: slider level reaches the player', Math.abs(lastPlay.staticLevel - 0.6) < 1e-9, String(lastPlay.staticLevel));
  const filters = await page.evaluate(() => window.__audioMade.filter((n) => n.kind === 'biquad').map((n) => n.type + ':' + n.frequency.value));
  check('static: voice band-passed 300-3000 Hz', filters.includes('highpass:300') && filters.includes('lowpass:3000'));
  await page.selectOption('#static-mode', 'auto');
  await page.evaluate(() => document.activeElement.blur());

  // ---- Choose: 1-4 answers and moves on
  await setMode(page, 'listen-choose');
  for (const right of [true, false]) {
    s = await snap(page);
    await waitPlay(page, s.serial);
    const opts = await page.$$eval('#choice-area button', (b) => b.map((x) => x.textContent));
    if (right) check('choose: four options including the answer', opts.length === 4 && opts.includes(s.text), opts.join());
    const idx = right ? opts.indexOf(s.text) : opts.findIndex((o) => o !== s.text);
    await page.keyboard.press(String(idx + 1));
    v = await verdict(page);
    check(`choose: key ${idx + 1} ${right ? 'right answer accepted' : 'wrong answer rejected and marked'}`,
      right ? v.ok && (await page.$$('#choice-area button.right')).length === 1 : !v.ok && (await page.$$('#choice-area button.wrong')).length === 1, v.text);
    if (shots && !right) await page.screenshot({ path: `${shots}/1440-listen-choose.png` });
    check(`choose: moves on by itself after a ${right ? 'right' : 'wrong'} answer`, await waitSerial(page, s.serial, 3000));
  }

  // ---- Read: word shown, one keystroke answers
  await setMode(page, 'read');
  s = await snap(page);
  const shown = await page.textContent('#prompt-text');
  check('read: shows the word, quick flow', s.flow === 'quick' && shown !== s.text && shown.length > 1, `${s.flow} ${shown}`);
  if (shots) await page.screenshot({ path: `${shots}/1440-read.png` });
  await page.keyboard.press(s.text.toLowerCase());
  check('read: one keystroke answers and moves on', await waitSerial(page, s.serial, 2000));
  s = await snap(page);
  await page.keyboard.press(wrongKey(s.text));
  check('read: wrong key shows the letter, then moves on', (await page.$eval('#prompt-text', (el) => el.className)).includes('miss') && await waitSerial(page, s.serial, 3000));
  await page.selectOption('#read-dir', 'letter');
  await page.waitForFunction(() => window.groundSchool.state.flow === 'typed' && !window.groundSchool.state.answered);
  s = await snap(page);
  await page.fill('#answer', await words(page));
  await page.keyboard.press('Enter');
  v = await verdict(page);
  check('read (letter to word): spelled word accepted', v.ok, v.text);
  await waitSerial(page, s.serial, 3000);
  s = await snap(page);
  await page.fill('#answer', s.text);
  await page.keyboard.press('Enter');
  v = await verdict(page);
  check('read (letter to word): bare letter rejected with a hint', !v.ok && /Spell it out/.test(v.text), v.text);
  await page.selectOption('#read-dir', 'word');

  // ---- Speak
  await setMode(page, 'speak');
  check('speak: cloud note visible', await page.isVisible('text=Some browsers send your voice to an online service'));
  if (shots) await page.screenshot({ path: `${shots}/1440-speak.png` });
  s = await snap(page);
  await page.evaluate((w) => { window.__speakAnswer = w; }, await words(page));
  await page.click('#listen-btn');
  v = await verdict(page);
  check('speak: correct speech accepted', v.ok, v.text);
  check('speak: moves on by itself', await waitSerial(page, s.serial, 3000));
  await page.evaluate(() => { window.__speakAnswer = 'hotel hotel hotel hotel hotel hotel'; });
  await page.click('#listen-btn');
  v = await verdict(page);
  check('speak: wrong speech rejected, heard text shown', !v.ok && /Heard:/.test(await page.textContent('#heard')), v.text);
  check('speak: intro says radio or plain word counts', await page.isVisible('text=Say the radio word (fower) or the plain word (four); either counts.'));
  // The recognizer writes "fower" as a dictionary word: "flower" must count for 4.
  const askFour = async () => {
    const before = (await snap(page)).serial;
    await waitSerial(page, before, 5000);
    await page.waitForFunction(() => window.groundSchool.state.flow === 'speak' && !window.groundSchool.state.answered);
    await page.evaluate(() => {
      const st = window.groundSchool.state;
      st.prompt = { ...st.prompt, kind: 'digit', label: 'Number', display: '4', tokens: ['4'], items: ['4'], alternatives: [] };
    });
  };
  await askFour();
  await page.evaluate(() => { window.__speakAlts = ['flower']; });
  await page.click('#listen-btn');
  v = await verdict(page);
  let heard = await page.textContent('#heard');
  check('speak: "flower" counts as fower (4)', v.ok && heard.includes('Heard: "flower" → counted as fower (4)'), `${v.text} | ${heard}`);
  await askFour();
  await page.evaluate(() => { window.__speakAlts = ['hotel', 'for', 'four']; });
  await page.click('#listen-btn');
  v = await verdict(page);
  heard = await page.textContent('#heard');
  check('speak: first alternative that scores correct is used', v.ok && heard.includes('Heard: "for"'), `${v.text} | ${heard}`);
  await page.evaluate(() => { window.__speakAlts = null; });
  f = await fits(page);
  check('1440x760: no page scrolling', f.h <= f.ih && f.w <= f.iw, JSON.stringify(f));

  // ---- Persistence
  await setMode(page, 'listen-type');
  await page.waitForTimeout(300); // settings saves are debounced
  await page.waitForFunction(() => window.groundSchool.state.pendingSaves === 0, null, { timeout: 30000 });
  const before = await page.evaluate(() => ({
    cards: window.groundSchool.state.allCards,
    boxes: Object.entries(window.groundSchool.state.allCards).sort().map(([k, c]) => k + c.box).join(),
    best: window.groundSchool.state.settings.best,
    kind: window.groundSchool.state.store.kind
  }));
  check('progress stored in IndexedDB', before.kind === 'IndexedDB', before.kind);
  await page.reload();
  await appReady(page);
  const after = await page.evaluate(() => ({
    cards: window.groundSchool.state.allCards,
    boxes: Object.entries(window.groundSchool.state.allCards).sort().map(([k, c]) => k + c.box).join(),
    grid: [...document.querySelectorAll('#grid .cell')].map((c) => c.dataset.box).join(''),
    want: window.groundSchool.state.course.items.map((i) => window.groundSchool.state.cards[i.id]?.box ?? 0).join(''),
    best: window.groundSchool.state.settings.best
  }));
  check('reload: all 36 cards kept with their contents', Object.keys(after.cards).length === 36 && JSON.stringify(after.cards['phonetic:B']) === JSON.stringify(before.cards['phonetic:B']));
  check('reload: boxes, mastery grid and best streak kept', after.boxes === before.boxes && after.grid === after.want && after.best === before.best && after.best >= 10, JSON.stringify({ diff: before.boxes.split(',').filter((x) => !after.boxes.split(',').includes(x)).join(' ') + ' | ' + after.boxes.split(',').filter((x) => !before.boxes.split(',').includes(x)).join(' '), grid: after.grid, want: after.want, best: [before.best, after.best] }));
  check('reload: asks for Start again before playing', !(await snap(page)).started && (await snap(page)).promptPlays === 0);
  const [download] = await Promise.all([page.waitForEvent('download'), page.click('#export')]);
  const path = await download.path();
  const exported = JSON.parse(readFileSync(path, 'utf8'));
  check('export: progress file has every card', exported.format === 'avioweave-ground-school-progress' && Object.keys(exported.cards).length === 36);

  // ---- 1280x700: import, every mode, typed feedback, cheat sheet, about
  const ctx2 = await t.newContext({ viewport: { width: 1280, height: 700 }, deviceScaleFactor: 1 });
  await ctx2.addInitScript(MOCKS);
  const page2 = await ctx2.newPage();
  page2.on('pageerror', (e) => errors.push(e.message));
  await page2.goto(base + '?seed=3');
  await appReady(page2);
  check('fresh browser starts empty', (await page2.evaluate(() => Object.keys(window.groundSchool.state.allCards).length)) === 0);
  await page2.setInputFiles('#import', path);
  await page2.waitForFunction(() => /Imported/.test(document.getElementById('store-note').textContent));
  check('import: cards restored in another browser', (await page2.evaluate(() => Object.keys(window.groundSchool.state.allCards).length)) === 36);
  await page2.click('#play');
  for (const mode of ['listen-type', 'listen-choose', 'read', 'speak']) {
    await setMode(page2, mode);
    f = await fits(page2);
    check(`1280x700 ${mode}: no page scrolling`, f.h <= f.ih && f.w <= f.iw, JSON.stringify(f));
    const rowH = await page2.evaluate(() => document.querySelector('.settings').getBoundingClientRect().height);
    check(`1280x700 ${mode}: settings stay on one line`, rowH < 60, String(rowH));
    if (shots) await page2.screenshot({ path: `${shots}/1280-${mode}.png` });
  }
  await setMode(page2, 'listen-type');
  await setLevel(page2, 'callsigns');
  s = await snap(page2);
  await page2.click('#answer');
  await page2.keyboard.type(wrongText(s.text));
  await page2.keyboard.press('Enter');
  await verdict(page2);
  f = await fits(page2);
  check('1280x700 typed feedback: no scrolling, Next fallback in view', f.h <= f.ih && await inView(page2, '#next'), JSON.stringify(f));
  if (shots) await page2.screenshot({ path: `${shots}/1280-typed-feedback.png` });
  await page2.evaluate(() => document.activeElement.blur());
  await page2.keyboard.press('?');
  f = await fits(page2);
  check('1280x700 cheat sheet: no page scrolling', f.h <= f.ih && f.w <= f.iw, JSON.stringify(f));
  if (shots) await page2.screenshot({ path: `${shots}/1280-cheat-sheet.png` });
  await page2.click('#about-toggle');
  f = await fits(page2);
  check('1280x700 how-it-works: no page scrolling', f.h <= f.ih && f.w <= f.iw, JSON.stringify(f));
  check('1280x700 how-it-works: settings stay on one line', (await page2.evaluate(() => document.querySelector('.settings').getBoundingClientRect().height)) < 60);
  if (shots) await page2.screenshot({ path: `${shots}/1280-about.png` });
  await ctx2.close();
  await page.click('#about-toggle');
  f = await fits(page);
  check('1440x760 how-it-works: no page scrolling', f.h <= f.ih && f.w <= f.iw, JSON.stringify(f));
  if (shots) await page.screenshot({ path: `${shots}/1440-about.png` });
  await context.close();

  // ---- Phone width
  const ctx4 = await t.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
  await ctx4.addInitScript(MOCKS);
  const page4 = await ctx4.newPage();
  page4.on('pageerror', (e) => errors.push(e.message));
  await page4.goto(base + '?seed=5');
  await appReady(page4);
  check('phone: Start button in view without scrolling', await inView(page4, '#play'));
  await page4.tap('#play');
  check('phone: intro card in view', await inView(page4, '#prompt-text'));
  if (shots) await page4.screenshot({ path: `${shots}/phone-intro.png` });
  check('phone: one-letter answer box shown and focused', await page4.isVisible('#quick-key') && await page4.evaluate(() => document.activeElement.id === 'quick-key'));
  s = await skipIntros(page4);
  await waitPlay(page4, s.serial);
  await page4.fill('#quick-key', s.text.toLowerCase()); // what an on-screen keyboard sends
  check('phone: typing in the box answers and moves on', await waitSerial(page4, s.serial, 3000));
  s = await skipIntros(page4);
  await waitPlay(page4, s.serial);
  await page4.fill('#quick-key', wrongKey(s.text));
  await page4.waitForFunction(() => window.groundSchool.state.answered);
  check('phone: miss ("Word = X") in view', await inView(page4, '#prompt-text'));
  f = await fits(page4);
  check('phone: no sideways scrolling', f.w <= f.iw, JSON.stringify(f));
  if (shots) await page4.screenshot({ path: `${shots}/phone-quick-miss.png` });
  await ctx4.close();

  // ---- Untimed default: a fresh profile left idle for 30 s on a question
  const ctx5 = await t.newContext({ viewport: { width: 1280, height: 700 }, deviceScaleFactor: 1 });
  await ctx5.addInitScript(MOCKS);
  const page5 = await ctx5.newPage();
  page5.on('pageerror', (e) => errors.push(e.message));
  await page5.goto(base + '?seed=11');
  await appReady(page5);
  await page5.click('#play');
  s = await skipIntros(page5);
  check('fresh profile: the first question shows "?"', s.flow === 'quick' && (await page5.textContent('#prompt-text')) === '?');
  await waitPlay(page5, s.serial);
  // The quiet spell (6 s replay, 12 s hint) starts after the word has PLAYED, and the clip
  // fetch is real network time outside the page clock. Idling as soon as playback started
  // ran the 30 s before the nudge timers existed (live/slow boots: 1 play, no hint).
  check('question: the word plays out and the quiet-spell timers start',
    await page5.waitForFunction((sr) => window.groundSchool.state.waitingSerial === sr, s.serial, { timeout: 20000 }).then(() => true, () => false));
  await t.idle(page5, 30000);
  const idle = await snap(page5);
  const idleHint = await page5.textContent('#prompt-hint');
  check('idle 30 s: still waiting on the same question, nothing scored', idle.serial === s.serial && !idle.answered && (await noMisses(page5)).length === 0
    && await page5.evaluate((id) => !window.groundSchool.state.cards[id].seen, s.items[0]), JSON.stringify(idle));
  check('idle 30 s: the word was said once more (one nudge replay)', idle.promptPlays === 2, String(idle.promptPlays));
  check('idle 30 s: hint "Press ? for the answer", no wrong/miss/time words', /Press \? for the answer/.test(idleHint) && !/wrong|miss|time/i.test(idleHint), idleHint);
  check('idle 30 s: the question still shows "?"', (await page5.textContent('#prompt-text')) === '?');
  if (shots) await page5.screenshot({ path: `${shots}/1280-idle-question.png` });
  await page5.keyboard.press('?');
  const shownAns = await page5.textContent('#prompt-text');
  check('? shows the answer', shownAns.endsWith(`= ${s.text}`), shownAns);
  await page5.keyboard.press(wrongKey(s.text));
  check('after ?, a wrong key only points at the right one', !(await snap(page5)).answered && /^That was /.test(await page5.textContent('#prompt-hint')) && (await noMisses(page5)).length === 0);
  await page5.keyboard.press(s.text.toLowerCase());
  await page5.waitForFunction(() => window.groundSchool.state.answered);
  const learnCard = await page5.evaluate((id) => window.groundSchool.state.cards[id], s.items[0]);
  check('after ?, its key is a learning result, not a miss', learnCard.wrong === 0 && learnCard.box === 1 && learnCard.seen === 1 && /Got it/.test(await page5.textContent('#prompt-hint')), JSON.stringify(learnCard));
  check('no miss recorded anywhere in the idle profile', (await noMisses(page5)).length === 0);
  check('then moves on by itself', await waitSerial(page5, s.serial, 3000));
  await ctx5.close();

  // ---- The example course (?dev): every answer mode of the course contract
  const ctx6 = await t.newContext({ viewport: { width: 1440, height: 760 }, deviceScaleFactor: 1 });
  await ctx6.addInitScript(MOCKS);
  const page6 = await ctx6.newPage();
  page6.on('pageerror', (e) => errors.push(e.message));
  await page6.goto(base + '?seed=2');
  await appReady(page6);
  await page6.evaluate(() => { location.hash = '#_example'; });
  await page6.waitForFunction(() => location.hash === '#_example');
  await page6.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
  check('example course is hidden without ?dev (#_example does not open it)', (await page6.evaluate(() => window.groundSchool.state.course.id)) !== '_example');
  await page6.goto(base + '?seed=2&dev');
  await appReady(page6);
  await selectCourse(page6, '_example');
  await page6.evaluate(() => document.activeElement.blur());
  check('example: picture layout, audio settings hidden', await page6.evaluate(() => document.body.classList.contains('visual')) && !(await page6.isVisible('#voice')));
  await page6.click('#play');
  const modesDone = new Set();
  let exIntros = 0, exStuck = '';
  for (let i = 0; i < 40 && modesDone.size < 5; i++) {
    const st = await page6.evaluate(() => { const s = window.groundSchool.state; return { serial: s.serial, flow: s.flow, item: s.prompt.items[0], solution: s.prompt.solution, keys: s.prompt.solutionKeys, target: s.prompt.target, start: s.prompt.answer?.start }; });
    if (st.flow === 'intro') {
      exIntros++;
      if (shots && exIntros === 1) await page6.screenshot({ path: `${shots}/1440-example-intro.png` });
      await page6.waitForTimeout(150);
      await page6.keyboard.press('Enter');
    } else {
      const q = await page6.textContent('#prompt-text');
      await page6.waitForTimeout(350);
      if (!modesDone.has(st.flow) && shots) await page6.screenshot({ path: `${shots}/1440-example-${st.flow}.png` });
      if (st.flow === 'key') await page6.keyboard.press(String(st.solution).toLowerCase());
      else if (st.flow === 'choose') await page6.keyboard.press(String(st.solution + 1));
      else if (st.flow === 'typed') { await page6.waitForFunction(() => document.activeElement.id === 'answer'); await page6.keyboard.type(String(st.solution)); await page6.keyboard.press('Enter'); }
      else if (st.flow === 'keys') {
        const combo = st.keys[0].split('+');
        for (const k of combo) await page6.keyboard.press(k);
      } else if (st.flow === 'interactive') {
        // One real drag (the value must change), then arrow keys to the target.
        const box = await page6.$eval('#tool-area canvas', (c) => { const r = c.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, r: r.width / 2 }; });
        const before = await page6.evaluate(() => window.groundSchool.state.tool.value);
        await page6.mouse.move(box.x, box.y - box.r * 0.7);
        await page6.mouse.down();
        await page6.mouse.move(box.x + box.r * 0.7, box.y, { steps: 6 });
        await page6.mouse.up();
        const afterDrag = await page6.evaluate(() => window.groundSchool.state.tool.value);
        check('example dial: a drag turns the card (about 90 degrees)', Math.abs(((before - afterDrag + 540) % 360) - 180) > 60, `${before} -> ${afterDrag}`);
        await page6.evaluate(() => document.activeElement.blur());
        for (let n = 0; n < 400; n++) {
          const v = await page6.evaluate(() => window.groundSchool.state.tool.value);
          const d = ((st.target - v + 540) % 360) - 180;
          if (Math.abs(d) <= 2) break;
          if (Math.abs(d) >= 10) { await page6.keyboard.down('Shift'); await page6.keyboard.press(d > 0 ? 'ArrowRight' : 'ArrowLeft'); await page6.keyboard.up('Shift'); }
          else await page6.keyboard.press(d > 0 ? 'ArrowRight' : 'ArrowLeft');
        }
        await page6.keyboard.press('Enter');
      }
      const { ok, right } = await answeredResult(page6, 3000, st.serial);
      if (right) modesDone.add(st.flow); else exStuck += ` ${st.flow}:${st.item}(${q})`;
    }
    await page6.waitForFunction((n) => window.groundSchool.state.serial > n, st.serial, { timeout: 4000 }).catch(() => { exStuck += ` stuck ${st.flow}`; });
  }
  check('example: all five answer modes answered correctly with keys (plus one drag)', modesDone.size === 5, [...modesDone].join() + exStuck);
  check('example: intro cards came first (Enter = Got it)', exIntros >= 5, String(exIntros));
  check('example: no miss recorded', (await noMisses(page6)).length === 0);
  f = await fits(page6);
  check('1440x760 example course: no page scrolling', f.h <= f.ih && f.w <= f.iw, JSON.stringify(f));
  await page6.setViewportSize({ width: 1280, height: 700 });
  await page6.waitForTimeout(200);
  f = await fits(page6);
  check('1280x700 example course: no page scrolling', f.h <= f.ih && f.w <= f.iw, JSON.stringify(f));
  if (shots) await page6.screenshot({ path: `${shots}/1280-example.png` });
  await ctx6.close();

  // ---- No speech recognition: mode hidden with an explanation
  const ctx3 = await t.newContext({ viewport: { width: 1280, height: 700 }, deviceScaleFactor: 1 });
  await ctx3.addInitScript(NO_SPEECH);
  await ctx3.addInitScript(MOCKS);
  const page3 = await ctx3.newPage();
  await page3.goto(base + '?seed=1'); // ?seed opens the course view, not the landing page
  await appReady(page3);
  check('no recognition: Speak mode hidden, explanation shown', !(await page3.isVisible('#speak-mode')) && await page3.isVisible('#speak-unsupported'));
  if (shots) await page3.screenshot({ path: `${shots}/1280-no-speech.png` });
  await ctx3.close();

  check('no page errors', errors.length === 0, errors.join(' | '));
});
export default run;
standalone(import.meta, run);
