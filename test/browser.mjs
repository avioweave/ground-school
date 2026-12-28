// Browser test: drives the page in headless Chromium with audio and speech
// recognition mocked, answers right and wrong in every mode, checks that
// progress survives a reload, and saves screenshots at 1440x760 and 1280x700.
//
//   node test/browser.mjs http://127.0.0.1:PORT/ [screenshot-dir]
//
// Needs the playwright package (NODE_PATH may point at another checkout's
// node_modules).
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const base = process.argv[2] || 'http://127.0.0.1:8000/';
const shots = process.argv[3] || '';
if (shots) mkdirSync(shots, { recursive: true });

let passed = 0, failed = 0;
function check(name, cond, extra = '') {
  if (cond) { passed++; console.log('ok   ' + name); }
  else { failed++; console.log('FAIL ' + name + (extra ? ' :: ' + extra : '')); }
}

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
    decodeAudioData(buf){ window.__decoded = (window.__decoded||0)+1; return Promise.resolve({ duration: 0.25, bytes: buf.byteLength }); }
  }
  window.AudioContext = FakeCtx;
  window.webkitAudioContext = FakeCtx;
  if (!window.__noSpeech) {
    class FakeRec {
      start(){ setTimeout(() => {
        const t = window.__speakAnswer || '';
        const alt = { transcript: t, confidence: 0.9 };
        const res = [alt]; res.isFinal = true;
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
const NO_SPEECH = `window.__noSpeech = true; delete window.SpeechRecognition; delete window.webkitSpeechRecognition;
  Object.defineProperty(window, 'webkitSpeechRecognition', { value: undefined, configurable: true });
  Object.defineProperty(window, 'SpeechRecognition', { value: undefined, configurable: true });`;

async function fits(page) {
  return page.evaluate(() => ({
    h: document.documentElement.scrollHeight, ih: innerHeight,
    w: document.documentElement.scrollWidth, iw: innerWidth
  }));
}

async function setMode(page, mode) {
  await page.click(`#modes button[data-mode="${mode}"]`);
  await page.waitForFunction((m) => window.groundSchool.state.settings.mode === m && !window.groundSchool.state.answered, mode);
}

async function playAndWait(page) {
  const before = await page.evaluate(() => window.groundSchool.player.log.length);
  await page.click('#play');
  await page.waitForFunction((n) => window.groundSchool.player.log.length > n && !window.groundSchool.state.playing, before, { timeout: 10000 });
  return page.evaluate(() => {
    const g = window.groundSchool;
    return { played: g.player.log.at(-1), prompt: { tokens: g.prompt.tokens, text: g.prompt.text } };
  });
}

async function verdict(page) {
  await page.waitForSelector('#feedback .verdict');
  return page.$eval('#feedback .verdict', (el) => ({ ok: el.classList.contains('ok'), text: el.textContent }));
}

async function next(page) {
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => !window.groundSchool.state.answered);
}

function wrongText(text) {
  // Change one character so the answer is wrong but close.
  const chars = [...text];
  for (let i = chars.length - 1; i >= 0; i--) {
    if (/[0-9]/.test(chars[i])) { chars[i] = chars[i] === '7' ? '6' : '7'; return chars.join(''); }
    if (/[A-Z]/.test(chars[i]) && i > 0) { chars[i] = chars[i] === 'Q' ? 'K' : 'Q'; return chars.join(''); }
  }
  return text === 'Q' ? 'K' : 'Q';
}

const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
try {
  const context = await browser.newContext({ viewport: { width: 1440, height: 760 }, deviceScaleFactor: 1, acceptDownloads: true });
  await context.addInitScript(MOCKS);
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(base + '?seed=7');
  await page.evaluate(() => window.groundSchool.ready);
  check('page loads with the version', (await page.textContent('#version')) === 'v0.1.0');
  check('mastery grid shows every letter and number', (await page.$$('#grid .cell')).length === 36);
  const voices = await page.$$eval('#voice optgroup:first-child option', (o) => o.map((x) => x.value));
  check('recorded voices listed (mixed + 3-4 voices)', voices[0] === 'mixed' && voices.length >= 4 && voices.length <= 5, voices.join());

  // Real decode of one shipped clip by Chromium (no mock: OfflineAudioContext).
  const dur = await page.evaluate(async () => {
    const res = await fetch('audio/af_heart/normal/bravo.ogg');
    const ctx = new OfflineAudioContext(1, 24000, 24000);
    const buf = await ctx.decodeAudioData(await res.arrayBuffer());
    return buf.duration;
  });
  check('Chromium decodes a real Opus clip', dur > 0.2 && dur < 1.5, String(dur));

  // ---- Mode (a): listen and type
  await setMode(page, 'listen-type');
  let r = await playAndWait(page);
  check('listen: Play plays the prompt tokens', JSON.stringify(r.played.tokens) === JSON.stringify(r.prompt.tokens));
  check('listen: prompt text is hidden until answered', (await page.textContent('#prompt-text')) === 'Listen…');
  await page.fill('#answer', r.prompt.text);
  await page.keyboard.press('Enter');
  let v = await verdict(page);
  check('listen-type: correct answer accepted', v.ok, v.text);
  check('listen-type: answer revealed after checking', (await page.textContent('#prompt-text')) === r.prompt.text);
  check('streak counts up', (await page.textContent('#streak')) === '1');
  await next(page);
  r = await page.evaluate(() => ({ prompt: { text: window.groundSchool.prompt.text, tokens: window.groundSchool.prompt.tokens } }));
  const autoplayed = await page.waitForFunction((t) => JSON.stringify(window.groundSchool.player.log.at(-1).tokens) === t, JSON.stringify(r.prompt.tokens), { timeout: 5000 }).then(() => true, () => false);
  check('Enter after an answer moves on and plays the next prompt', autoplayed);
  await page.waitForFunction(() => !window.groundSchool.state.playing);
  // Space replays when the answer box is empty.
  const n0 = await page.evaluate(() => window.groundSchool.player.log.length);
  await page.focus('#answer');
  await page.keyboard.press('Space');
  const replayed = await page.waitForFunction((n) => window.groundSchool.player.log.length > n, n0, { timeout: 5000 }).then(() => true, () => false);
  check('Space replays the prompt', replayed);
  await page.waitForFunction(() => !window.groundSchool.state.playing);
  await page.fill('#answer', wrongText(r.prompt.text));
  await page.keyboard.press('Enter');
  v = await verdict(page);
  check('listen-type: wrong answer rejected', !v.ok, v.text);
  const chips = await page.$$eval('#feedback .chip', (c) => c.map((x) => x.className));
  check('listen-type: per-token feedback shown', chips.length >= 1 && chips.some((c) => /wrong|missing|extra/.test(c)), chips.join());
  check('streak resets after a miss', (await page.textContent('#streak')) === '0');
  if (shots) await page.screenshot({ path: `${shots}/1440-listen-type-feedback.png` });
  await next(page);
  await page.waitForFunction(() => !window.groundSchool.state.playing);
  // Spelled-out words also count.
  const words = await page.evaluate(async () => {
    const g = window.groundSchool;
    const mod = await import('./src/courses/phonetic.js');
    return mod.spokenText(g.prompt.tokens);
  });
  await page.fill('#answer', words);
  await page.keyboard.press('Enter');
  v = await verdict(page);
  check('listen-type: spelled-out words accepted', v.ok, words + ' / ' + v.text);

  // ---- Longer prompts: callsigns, frequencies, headings/altitudes/squawks
  for (const level of ['callsigns', 'frequencies', 'numbers']) {
    await page.selectOption('#level', level);
    await page.waitForFunction((l) => window.groundSchool.prompt.level === l && !window.groundSchool.state.answered, level);
    r = await playAndWait(page);
    await page.fill('#answer', r.prompt.text);
    await page.keyboard.press('Enter');
    v = await verdict(page);
    check(`level ${level}: "${r.prompt.text}" typed compactly is accepted`, v.ok && r.played.tokens.length >= 4, v.text);
    await next(page);
    await page.waitForFunction(() => !window.groundSchool.state.playing);
  }
  await page.selectOption('#level', 'auto');
  await page.waitForFunction(() => window.groundSchool.state.settings.level === 'auto');

  // ---- Static on
  await page.selectOption('#static-mode', 'manual');
  await page.$eval('#static', (el) => { el.value = '60'; el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); });
  await next(page);
  await page.waitForFunction(() => !window.groundSchool.state.playing);
  r = await playAndWait(page);
  check('static: level from the slider reaches the player', Math.abs(r.played.staticLevel - 0.6) < 1e-9, String(r.played.staticLevel));
  const filters = await page.evaluate(() => window.__audioMade.filter((n) => n.kind === 'biquad').map((n) => n.type + ':' + n.frequency.value));
  check('static: voice band-passed 300-3000 Hz', filters.includes('highpass:300') && filters.includes('lowpass:3000'), filters.slice(-4).join());
  check('static: output shows 60%', (await page.textContent('#static-out')) === '60%');
  if (shots) await page.screenshot({ path: `${shots}/1440-listen-type.png` });
  await page.selectOption('#static-mode', 'auto');

  // ---- Mode (b): listen and choose
  await setMode(page, 'listen-choose');
  r = await playAndWait(page);
  let opts = await page.$$eval('#choice-area button', (b) => b.map((x) => x.textContent));
  check('choose: four options including the answer', opts.length === 4 && opts.includes(r.prompt.text), opts.join());
  if (shots) await page.screenshot({ path: `${shots}/1440-listen-choose.png` });
  await page.click(`#choice-area button:text-is("${r.prompt.text}")`);
  v = await verdict(page);
  check('choose: right option accepted', v.ok, v.text);
  check('choose: right option marked', (await page.$$('#choice-area button.right')).length === 1);
  await next(page);
  await page.waitForFunction(() => !window.groundSchool.state.playing);
  r = await playAndWait(page);
  opts = await page.$$eval('#choice-area button', (b) => b.map((x) => x.textContent));
  const wrongOpt = opts.find((o) => o !== r.prompt.text);
  await page.click(`#choice-area button:text-is("${wrongOpt}")`);
  v = await verdict(page);
  check('choose: wrong option rejected and marked', !v.ok && (await page.$$('#choice-area button.wrong')).length === 1, v.text);

  // ---- Mode (c): read only
  await setMode(page, 'read');
  check('read: Play disabled before answering', await page.$eval('#play', (b) => b.disabled));
  let p = await page.evaluate(() => ({ text: window.groundSchool.prompt.text }));
  const shown = await page.textContent('#prompt-text');
  check('read: shows the spoken words', shown.length > 0 && shown !== p.text && shown !== 'Listen…', shown);
  if (shots) await page.screenshot({ path: `${shots}/1440-read.png` });
  await page.fill('#answer', p.text);
  await page.keyboard.press('Enter');
  v = await verdict(page);
  check('read (word to letter): correct accepted', v.ok, v.text);
  await next(page);
  p = await page.evaluate(() => ({ text: window.groundSchool.prompt.text }));
  await page.fill('#answer', wrongText(p.text));
  await page.keyboard.press('Enter');
  v = await verdict(page);
  check('read (word to letter): wrong rejected', !v.ok, v.text);
  await page.selectOption('#read-dir', 'letter');
  await page.waitForFunction(() => !window.groundSchool.state.answered);
  p = await page.evaluate(async () => {
    const mod = await import('./src/courses/phonetic.js');
    return { text: window.groundSchool.prompt.text, words: mod.spokenText(window.groundSchool.prompt.tokens) };
  });
  check('read (letter to word): shows the compact form', (await page.textContent('#prompt-text')) === p.text);
  await page.fill('#answer', p.words);
  await page.keyboard.press('Enter');
  v = await verdict(page);
  check('read (letter to word): spelled words accepted', v.ok, v.text);
  await next(page);
  p = await page.evaluate(() => ({ text: window.groundSchool.prompt.text }));
  await page.fill('#answer', p.text);
  await page.keyboard.press('Enter');
  v = await verdict(page);
  check('read (letter to word): bare letters rejected with a hint', !v.ok && /Spell it out/.test(v.text), v.text);
  await page.selectOption('#read-dir', 'word');

  // ---- Mode (d): speak
  await setMode(page, 'speak');
  check('speak: cloud note visible', await page.isVisible('text=Some browsers send your voice to an online service'));
  p = await page.evaluate(async () => {
    const mod = await import('./src/courses/phonetic.js');
    return { text: window.groundSchool.prompt.text, words: mod.spokenText(window.groundSchool.prompt.tokens) };
  });
  if (shots) await page.screenshot({ path: `${shots}/1440-speak.png` });
  await page.evaluate((w) => { window.__speakAnswer = w; }, p.words);
  await page.click('#listen-btn');
  v = await verdict(page);
  check('speak: correct speech accepted', v.ok, `${p.words} / ${v.text}`);
  await next(page);
  await page.evaluate(() => { window.__speakAnswer = 'hotel hotel hotel hotel hotel hotel hotel'; });
  await page.click('#listen-btn');
  v = await verdict(page);
  check('speak: wrong speech rejected', !v.ok, v.text);
  check('speak: what was heard is shown', /Heard:/.test(await page.textContent('#heard')));

  // ---- Fit at 1440x760
  let f = await fits(page);
  check('1440x760: no page scrolling', f.h <= f.ih && f.w <= f.iw, JSON.stringify(f));

  // ---- Persistence
  await page.waitForTimeout(400); // settings save is debounced
  const before = await page.evaluate(() => ({
    cards: window.groundSchool.state.allCards,
    boxes: [...document.querySelectorAll('#grid .cell')].map((c) => c.dataset.box).join(''),
    mode: window.groundSchool.state.settings.mode,
    best: window.groundSchool.state.settings.best,
    kind: window.groundSchool.state.store.kind
  }));
  check('progress stored in IndexedDB', before.kind === 'IndexedDB', before.kind);
  check('some cards were graded', Object.keys(before.cards).length >= 3, String(Object.keys(before.cards).length));
  await page.reload();
  await page.evaluate(() => window.groundSchool.ready);
  const after = await page.evaluate(() => ({
    cards: window.groundSchool.state.allCards,
    boxes: [...document.querySelectorAll('#grid .cell')].map((c) => c.dataset.box).join(''),
    mode: window.groundSchool.state.settings.mode,
    best: window.groundSchool.state.settings.best
  }));
  check('reload: every card kept', JSON.stringify(Object.keys(after.cards).sort()) === JSON.stringify(Object.keys(before.cards).sort()));
  check('reload: card contents kept', JSON.stringify(after.cards[Object.keys(before.cards)[0]]) === JSON.stringify(before.cards[Object.keys(before.cards)[0]]));
  check('reload: mastery grid identical', after.boxes === before.boxes, `${before.boxes} vs ${after.boxes}`);
  check('reload: mode and best streak kept', after.mode === before.mode && after.best === before.best, `${after.mode} ${after.best}`);

  // ---- Export
  const [download] = await Promise.all([page.waitForEvent('download'), page.click('#export')]);
  const path = await download.path();
  const { readFileSync } = await import('node:fs');
  const exported = JSON.parse(readFileSync(path, 'utf8'));
  check('export: progress file has every card', exported.format === 'avioweave-ground-school-progress' && Object.keys(exported.cards).length === Object.keys(before.cards).length);

  // ---- Import into a fresh context
  const ctx2 = await browser.newContext({ viewport: { width: 1280, height: 700 }, deviceScaleFactor: 1 });
  await ctx2.addInitScript(MOCKS);
  const page2 = await ctx2.newPage();
  page2.on('pageerror', (e) => errors.push(e.message));
  await page2.goto(base + '?seed=3');
  await page2.evaluate(() => window.groundSchool.ready);
  check('fresh browser starts empty', (await page2.evaluate(() => Object.keys(window.groundSchool.state.allCards).length)) === 0);
  await page2.setInputFiles('#import', path);
  await page2.waitForFunction((n) => Object.keys(window.groundSchool.state.allCards).length === n, Object.keys(before.cards).length);
  await page2.waitForFunction(() => /Imported/.test(document.getElementById('store-note').textContent));
  check('import: cards restored in another browser', (await page2.textContent('#store-note')).startsWith('Imported'));

  // ---- Screenshots and fit at 1280x700
  for (const mode of ['listen-type', 'listen-choose', 'read', 'speak']) {
    await setMode(page2, mode);
    if (mode.startsWith('listen')) await playAndWait(page2);
    f = await fits(page2);
    check(`1280x700 ${mode}: no page scrolling`, f.h <= f.ih && f.w <= f.iw, JSON.stringify(f));
    if (shots) await page2.screenshot({ path: `${shots}/1280-${mode}.png` });
  }
  await page2.click('#about-toggle');
  f = await fits(page2);
  check('1280x700 how-it-works: no page scrolling', f.h <= f.ih && f.w <= f.iw, JSON.stringify(f));
  if (shots) await page2.screenshot({ path: `${shots}/1280-about.png` });
  await page.click('#about-toggle');
  f = await fits(page);
  check('1440x760 how-it-works: no page scrolling', f.h <= f.ih && f.w <= f.iw, JSON.stringify(f));
  if (shots) await page.screenshot({ path: `${shots}/1440-about.png` });
  await ctx2.close();

  // ---- No speech recognition: mode hidden with an explanation
  const ctx3 = await browser.newContext({ viewport: { width: 1280, height: 700 }, deviceScaleFactor: 1 });
  await ctx3.addInitScript(NO_SPEECH);
  await ctx3.addInitScript(MOCKS);
  const page3 = await ctx3.newPage();
  await page3.goto(base);
  await page3.evaluate(() => window.groundSchool.ready);
  check('no recognition: Speak mode hidden', !(await page3.isVisible('#speak-mode')));
  check('no recognition: explanation shown', await page3.isVisible('#speak-unsupported'));
  if (shots) await page3.screenshot({ path: `${shots}/1280-no-speech.png` });
  await ctx3.close();

  check('no page errors', errors.length === 0, errors.join(' | '));
  await context.close();
} finally {
  await browser.close();
}
console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
