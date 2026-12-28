// Browser check that no question makes the page scroll. For every course it
// walks every level and, on levels that test one item, every item (an
// on-screen tool question three times, since routes and recordings vary):
// the intro card, the question while it waits, the answer shown after "?"
// and the feedback after a wrong answer. Each screen is measured at 1280x700
// and at 1440x760; the page fails if it can scroll either way. The audio
// course is walked in every answer mode.
//
// The landing page (the course catalog at the bare URL) is exempt: it may
// scroll. This test loads ?seed=N, which starts in the course view;
// test/landing-browser.mjs checks the landing page's widths instead.
//
//   node test/fit-browser.mjs http://127.0.0.1:PORT/ [screenshot-dir] [course ...]
//   FIT_SEED=5 node test/fit-browser.mjs ...   (other routes and recordings; default 11)
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const [base = 'http://127.0.0.1:8000/', shots = '', ...only] = process.argv.slice(2);
if (shots) mkdirSync(shots, { recursive: true });
let passed = 0, failed = 0;
const check = (n, c, x = '') => { if (c) { passed++; console.log('ok   ' + n); } else { failed++; console.log('FAIL ' + n + (x ? ' :: ' + x : '')); } };
const SEED = Number(process.env.FIT_SEED || 11);
const SIZES = [{ width: 1280, height: 700 }, { width: 1440, height: 760 }];
const TOOL_REPEATS = 3;     // tool questions vary (route, recording): look at several
const MULTI_PROMPTS = 8;    // audio levels that mix items: random prompts per mode
const AUDIO_ITEMS = 8;      // audio letters/digits: same layout for each, so a spread per mode

// Silent audio and a speech recognizer, so every answer mode can be shown.
const MOCKS = `
(() => {
  class Param { constructor(v=0){ this.value=v; } setValueAtTime(){} linearRampToValueAtTime(){} exponentialRampToValueAtTime(){} }
  class Node { constructor(kind){ this.kind=kind; } connect(){} disconnect(){} }
  class FakeCtx {
    constructor(){ this.state='running'; this.sampleRate=48000; this.destination=new Node('destination'); }
    get currentTime(){ return performance.now()/1000; }
    resume(){ return Promise.resolve(); }
    createGain(){ const n=new Node('gain'); n.gain=new Param(1); return n; }
    createBiquadFilter(){ const n=new Node('biquad'); n.frequency=new Param(); n.Q=new Param(); n.type=''; return n; }
    createWaveShaper(){ return new Node('shaper'); }
    createBufferSource(){ const n=new Node('source'); n.start=()=>{}; n.stop=()=>{}; return n; }
    createBuffer(ch, len, rate){ const d=new Float32Array(len); return { duration: len/rate, getChannelData: () => d }; }
    decodeAudioData(buf){ return Promise.resolve({ duration: 0.25, bytes: buf.byteLength }); }
  }
  window.AudioContext = FakeCtx;
  window.webkitAudioContext = FakeCtx;
  class FakeRec { start(){} stop(){} abort(){} }
  window.SpeechRecognition = FakeRec;
  window.webkitSpeechRecognition = FakeRec;
})();
`;

const frames = (page) => page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));

// Can the page scroll? Measured at both sizes, back at 1280x700 afterwards.
async function measure(page) {
  const out = [];
  for (const vp of SIZES) {
    await page.setViewportSize(vp);
    await frames(page);
    const f = await page.evaluate(() => ({ h: document.documentElement.scrollHeight, ih: innerHeight, w: document.documentElement.scrollWidth, iw: innerWidth }));
    out.push({ vp: `${vp.width}x${vp.height}`, ...f, scrolls: f.h > f.ih || f.w > f.iw });
  }
  await page.setViewportSize(SIZES[0]);
  await frames(page);
  return out;
}

const state = (page) => page.evaluate(() => {
  const s = window.groundSchool.state;
  const p = s.prompt;
  const buttons = [...document.querySelectorAll('#choice-area:not([hidden]) button')];
  return { serial: s.serial, flow: s.flow, answered: s.answered, level: p.level, item: p.items[0], items: p.items.length,
    pictures: !!document.querySelector('#choice-area:not([hidden]) .opt-pic'), mode: s.settings.mode, readDir: s.settings.readDir,
    visual: s.course.kind === 'visual', solution: p.solution == null ? null : String(p.solution), text: p.text == null ? '' : String(p.text),
    buttons: buttons.length, wrongChoice: buttons.findIndex((b) => b.dataset.choice != null ? b.dataset.choice !== String(p.solution) : !b.classList.contains('right') && b.textContent !== String(p.text)) };
});

// A new prompt on this level; with `item` the level's pick() returns that item first.
async function show(page, level, item, intro) {
  const before = await page.evaluate(([lv, it, intro]) => {
    const s = window.groundSchool.state;
    window.__fitItem = it;
    if (it) {
      if (intro) { window.__fitCard = s.cards[it]; delete s.cards[it]; }
    }
    const sel = document.getElementById('level');
    sel.value = lv;
    const n = s.serial;
    sel.dispatchEvent(new Event('change'));
    if (it && intro) s.cards[it] = window.__fitCard;
    window.__fitItem = null;
    document.activeElement?.blur();
    return n;
  }, [level, item, !!intro]);
  await page.waitForFunction((n) => window.groundSchool.state.serial > n, before, { timeout: 5000 });
  await page.waitForTimeout(120);
  return state(page);
}

// Show the answer with "?" (typed questions: "?" in the box). null when the
// question has no reveal (the audio course's typed and spoken answers).
async function reveal(page, q) {
  if (q.flow === 'typed' && q.visual) {
    await page.fill('#answer', '?');
    await page.press('#answer', 'Enter');
  } else if (q.flow === 'quick' || (q.visual && ['key', 'keys', 'choose', 'interactive'].includes(q.flow))) {
    await page.evaluate(() => document.activeElement?.blur());
    await page.keyboard.press('?');
  } else return null;
  return settle(page, () => window.groundSchool.state.revealed || window.groundSchool.state.answered);
}

// Answer wrong on purpose and wait for the feedback (the right answer, drawn
// on the tool for tool questions). null for spoken answers.
async function miss(page, q) {
  const wrongKey = (sol) => { const ks = /^[0-9]$/.test(sol) ? '0123456789' : 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'; return ks[(ks.indexOf(sol) + 1) % ks.length].toLowerCase(); };
  if (q.flow === 'typed') {
    await page.fill('#answer', 'zzz');
    await page.press('#answer', 'Enter');
  } else if (q.flow === 'interactive') {
    // The tool's starting position is never the answer; boxes get "1" (a
    // course of 001, a distance of 1 NM, a radio call of "1").
    for (const box of await page.$$('#tool-area input:not([type]), #tool-area input[type="text"], #tool-answer input:not([type]), #tool-answer input[type="text"]')) await box.fill('1');
    await page.evaluate(() => document.activeElement?.blur());
    await page.keyboard.press('Enter');
  } else if (q.flow === 'choose' || q.flow === 'keys') {
    if (q.wrongChoice < 0) return null;
    await page.click(`#choice-area button >> nth=${q.wrongChoice}`);
  } else if (q.flow === 'quick' || q.flow === 'key') {
    await page.evaluate(() => document.activeElement?.blur());
    await page.keyboard.press(wrongKey(String(q.solution ?? q.text).toUpperCase()));
  } else return null;
  return settle(page, () => window.groundSchool.state.answered);
}

async function settle(page, fn) {
  const ok = await page.waitForFunction(fn, null, { timeout: 3000 }).then(() => true, () => false);
  await page.waitForTimeout(80);
  return ok && (await page.evaluate(() => window.groundSchool.state.view)) === 'drill';
}

const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
try {
  // Every course in the picker, so a new course is checked without editing this file.
  const first = await browser.newPage();
  await first.goto(base + '?seed=' + SEED); // course view; the landing page is exempt
  await first.evaluate(() => window.groundSchool.ready);
  const courseIds = await first.$$eval('#course option', (o) => o.map((x) => x.value));
  await first.close();
  check(`the picker lists courses (${courseIds.join(', ')})`, courseIds.length >= 9);
  for (const cid of only.length ? only : courseIds) {
    const ctx = await browser.newContext({ viewport: SIZES[0], deviceScaleFactor: 1 });
    await ctx.addInitScript(MOCKS);
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto(base + '?seed=' + SEED);
    await page.evaluate(() => window.groundSchool.ready);
    await page.selectOption('#course', cid);
    await page.waitForFunction((c) => window.groundSchool.state.course.id === c, cid);
    // Every item met; every level's pick() can be steered to one item.
    const plan = await page.evaluate(async () => {
      const s = window.groundSchool.state;
      const { poolIds } = await import(new URL('src/drill.js', location.href).href);
      for (const item of s.course.items) {
        const c = { id: item.id, box: 2, due: 0, seen: 3, right: 3, wrong: 0, lapses: 0, streak: 3, avgMs: 900, last: 0, introducedAt: 1 };
        s.cards[item.id] = c;
        s.allCards[`${s.course.id}:${item.id}`] = c;
      }
      for (const lv of s.course.levels) {
        if (lv.__fitWrapped) continue;
        const make = lv.make;
        lv.make = function (ctx) {
          const it = window.__fitItem;
          if (!it) return make.call(this, ctx);
          let used = false;
          return make.call(this, { ...ctx, pick(pool) { if (!used) { used = true; return s.course.itemById(it); } return ctx.pick(pool); } });
        };
        lv.__fitWrapped = true;
      }
      const single = (lv) => lv.single ?? (lv.id === 'letters' || lv.id === 'digits');
      return {
        visual: s.course.kind === 'visual',
        levels: s.course.levels.map((lv) => ({ id: lv.id, single: single(lv), items: single(lv) ? poolIds(s.course, lv.pool) : [] }))
      };
    });
    await page.click('#play'); // Start
    await page.waitForFunction(() => window.groundSchool.state.started);

    const bad = [], types = new Set(), shot = new Set();
    let states = 0;
    const noReveal = [];
    const record = async (what, q) => {
      states++;
      const type = `${q.level}/${what === 'intro' ? 'intro' : q.flow}${q.pictures ? '+pictures' : ''}${plan.visual ? '' : ` (${q.mode}${q.mode === 'read' ? ' ' + q.readDir : ''})`}${what === 'reveal' ? ' after ?' : what === 'miss' ? ' after a miss' : ''}`;
      types.add(type);
      for (const m of await measure(page)) {
        if (!m.scrolls) continue;
        bad.push({ vp: m.vp, type, item: q.item, size: `${m.w}x${m.h}` });
        const key = `${m.vp} ${type}`;
        if (shots && !shot.has(key) && shot.size < 12) {
          shot.add(key);
          const [w, h] = m.vp.split('x').map(Number);
          await page.setViewportSize({ width: w, height: h });
          await frames(page);
          await page.screenshot({ path: `${shots}/fit-${cid}-${w}-${q.level}-${q.item}-${what}.png`, fullPage: true });
          await page.setViewportSize(SIZES[0]);
          await frames(page);
        }
      }
    };
    const after = async (q) => {
      const r = await reveal(page, q);
      if (r === false) noReveal.push(`${q.level}/${q.flow} ${q.item}`);
      if (r) await record('reveal', await state(page));
      const q2 = await show(page, q.level, q.items === 1 ? q.item : null, false);
      await record('question', q2);
      const m = await miss(page, q2);
      if (m === false) noReveal.push(`${q2.level}/${q2.flow} ${q2.item} (miss)`);
      if (m) await record('miss', await state(page));
    };
    const walk = async (lv) => {
      if (lv.single) {
        const items = plan.visual ? lv.items : lv.items.filter((_, i, a) => a.length <= AUDIO_ITEMS || i % Math.ceil(a.length / AUDIO_ITEMS) === 0 || i === a.length - 1);
        for (const item of items) {
          await record('intro', await show(page, lv.id, item, true));
          let q = await show(page, lv.id, item, false);
          const times = q.flow === 'interactive' ? TOOL_REPEATS : 1;
          for (let k = 0; k < times; k++) {
            if (k) q = await show(page, lv.id, item, false);
            await record('question', q);
            await after(q);
          }
        }
      } else {
        for (let k = 0; k < MULTI_PROMPTS; k++) {
          const q = await show(page, lv.id, null, false);
          await record('question', q);
          await after(q);
        }
      }
    };
    if (plan.visual) {
      for (const lv of plan.levels) await walk(lv);
    } else {
      // The audio course: every answer mode, every level.
      for (const [mode, readDir] of [['listen-type'], ['listen-choose'], ['read', 'word'], ['read', 'letter'], ['speak']]) {
        await page.click(`#modes button[data-mode="${mode}"]`);
        if (readDir) await page.selectOption('#read-dir', readDir);
        await page.waitForFunction((m) => window.groundSchool.state.settings.mode === m, mode);
        for (const lv of plan.levels) await walk(lv);
      }
    }
    console.log(`     ${cid}: ${states} screens measured at ${SIZES.map((v) => v.width + 'x' + v.height).join(' and ')}; ${types.size} prompt types`);
    const levelsSeen = plan.levels.every((lv) => [...types].some((t) => t.startsWith(lv.id + '/')));
    check(`${cid}: every level walked`, levelsSeen, [...types].join(', '));
    check(`${cid}: "?" and a wrong answer each showed the answer`, noReveal.length === 0, `${noReveal.length}: ${noReveal.slice(0, 6).join(', ')}`);
    for (const vp of SIZES) {
      const tag = `${vp.width}x${vp.height}`;
      const here = bad.filter((b) => b.vp === tag);
      const byType = {};
      for (const b of here) (byType[b.type] ||= []).push(`${b.item} ${b.size}`);
      check(`${cid} ${tag}: no prompt makes the page scroll`, here.length === 0,
        Object.entries(byType).map(([t, l]) => `${t}: ${[...new Set(l)].slice(0, 4).join(', ')}${l.length > 4 ? ` (+${l.length - 4})` : ''}`).join(' | '));
    }
    check(`${cid}: no page errors`, errors.length === 0, errors.slice(0, 3).join(' | '));
    await ctx.close();
  }
} finally {
  await browser.close();
}
console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
