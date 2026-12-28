// Browser check that no question answers itself, in the real page, for all
// nine courses. Marks every item as met, visits every level, and before each
// answer reads what the page shows (the heading, the question, the hint and
// the picture-option captions) and applies the rule in test/leak-rule.mjs.
// After the answer the heading must show the item's name. Answers with one
// key (or the tool's value), checks nothing scrolls (on-screen tools are only
// reported; their course tests own that layout), saves screenshots of an
// airport "which one means" question before and after answering.
//
//   node test/leak-browser.mjs http://127.0.0.1:PORT/ [screenshot-dir] [course ...]
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import { promptInfo, leaksInView, hasAnswer } from './leak-rule.mjs';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const [base = 'http://127.0.0.1:8000/', shots = '', ...only] = process.argv.slice(2);
if (shots) mkdirSync(shots, { recursive: true });
let passed = 0, failed = 0;
const check = (n, c, x = '') => { if (c) { passed++; console.log('ok   ' + n); } else { failed++; console.log('FAIL ' + n + (x ? ' :: ' + x : '')); } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const COURSE_IDS = ['phonetic', 'instruments', 'parts', 'airport', 'plotter', 'vor', 'airspace', 'aero', 'weight', 'weather', 'radio', 'vfr', 'adm'];
const PER_LEVEL = 12;

// Everything the rule needs, read from the page while the question waits.
const readQuestion = (page) => page.evaluate(() => {
  const s = window.groundSchool.state;
  const p = s.prompt;
  const c = s.course;
  const item = c.itemById(p.items[0]) || {};
  const lv = c.levels.find((l) => l.id === p.level);
  const opts = p.answer?.type === 'choose' ? p.answer.options || [] : p.answer?.type === 'keys' ? (p.answer.choices || []).filter(Boolean) : [];
  const txt = (id) => document.getElementById(id).textContent;
  return {
    serial: s.serial, flow: s.flow, answered: s.answered, visual: c.kind === 'visual',
    p: { items: p.items, level: p.level, text: p.text == null ? null : String(p.text), label: p.label, solution: p.solution, display: p.display,
      answer: p.answer ? { type: p.answer.type, options: opts.map((o) => ({ id: o.id, label: o.label, scene: !!o.scene })) } : null },
    item: { label: item.label, title: item.title, word: c.spokenWord && item.token ? c.spokenWord(item.token) : null },
    poolSize: lv && c.pools ? (c.pools[lv.pool] || []).length : 0,
    view: { heading: txt('prompt-kind'), question: txt('prompt-text'), hint: txt('prompt-hint'),
      captions: [...document.querySelectorAll('#choice-area button')].filter((b) => b.querySelector('.opt-pic')).map((b) => b.querySelector('.opt-label')?.textContent || '') }
  };
});

function infoFrom(q) {
  const p = { ...q.p, answer: q.p.answer && { type: q.p.answer.type, [q.p.answer.type === 'keys' ? 'choices' : 'options']: q.p.answer.options } };
  const course = { itemById: () => q.item, levels: [{ id: q.p.level, pool: 'pool' }], pools: { pool: new Array(q.poolSize) } };
  return promptInfo(course, p);
}

async function fits(page) {
  return page.evaluate(() => ({ h: document.documentElement.scrollHeight, ih: innerHeight, w: document.documentElement.scrollWidth, iw: innerWidth }));
}

async function answer(page, q) {
  const { flow } = q;
  if (flow === 'choose' || flow === 'keys') {
    if (flow === 'choose') await page.keyboard.press(String(Number(q.p.solution) + 1));
    else await page.click(`#choice-area button[data-choice="${q.p.solution}"]`);
  } else if (flow === 'typed') {
    await page.fill('#answer', String(q.p.solution ?? q.p.text));
    await page.press('#answer', 'Enter');
  } else if (flow === 'interactive') {
    await page.evaluate(() => { const s = window.groundSchool.state; s.tool.set(s.prompt.solution); document.activeElement?.blur(); });
    await page.keyboard.press('Enter');
  } else {
    // key flow and the audio course's quick-fire: one key
    await page.keyboard.press(String(q.p.solution ?? q.p.text).toLowerCase());
  }
}

const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
try {
  for (const cid of only.length ? only : COURSE_IDS) {
    for (const vp of cid === 'airport' ? [{ width: 1440, height: 760 }, { width: 1280, height: 700 }] : [{ width: 1280, height: 700 }]) {
      const tag = `${cid} ${vp.width}x${vp.height}`;
      const ctx = await browser.newContext({ viewport: vp, deviceScaleFactor: 1 });
      const page = await ctx.newPage();
      const errors = [];
      page.on('pageerror', (e) => errors.push(e.message));
      await page.goto(base + '?seed=11');
      await page.evaluate(() => window.groundSchool.ready);
      await page.selectOption('#course', cid);
      await page.waitForFunction((c) => window.groundSchool.state.course.id === c, cid);
      // Every item met, so every prompt type can come up (no intro cards in the way).
      await page.evaluate(() => {
        const s = window.groundSchool.state;
        for (const item of s.course.items) {
          const c = { id: item.id, box: 2, due: 0, seen: 3, right: 3, wrong: 0, lapses: 0, streak: 3, avgMs: 900, last: 0, introducedAt: 1 };
          s.cards[item.id] = c;
          s.allCards[`${s.course.id}:${item.id}`] = c;
        }
      });
      const levels = await page.evaluate(() => window.groundSchool.state.course.levels.map((l) => l.id));
      const leaks = [], afterBad = [], seen = new Set();
      let questions = 0, worstFit = null, beforeShot = false;
      const toolOverflow = new Set();
      for (const level of levels) {
        await page.selectOption('#level', level);
        await page.evaluate(() => document.activeElement.blur());
        if ((await page.textContent('#play-label')) !== 'Pause') await page.click('#play');
        for (let i = 0; i < PER_LEVEL; i++) {
          await page.waitForFunction(() => window.groundSchool.state.prompt && !window.groundSchool.state.answered, null, { timeout: 6000 }).catch(() => {});
          await sleep(200);
          const q = await readQuestion(page);
          if (q.flow === 'intro') {
            await page.keyboard.press(q.visual ? 'Enter' : String(q.p.text).toLowerCase());
            await page.waitForFunction((n) => window.groundSchool.state.serial > n, q.serial, { timeout: 5000 }).catch(() => {});
            continue;
          }
          questions++;
          const pictures = q.view.captions.length > 0;
          const kind = `${level}/${q.flow}${pictures ? '+pictures' : ''}`;
          seen.add(kind);
          if (q.visual) {
            for (const l of leaksInView(infoFrom(q), q.view)) leaks.push(`${kind} ${q.p.items[0]}: ${l}`);
          } else {
            // Audio course: the letter or its word must not be on screen while you listen.
            for (const a of [q.item.word, q.p.text].filter(Boolean)) for (const t of [q.view.heading, q.view.question]) if (hasAnswer(t, a)) leaks.push(`${kind} ${q.p.items[0]}: "${t}" shows "${a}"`);
          }
          const f = await fits(page);
          if (f.h > f.ih || f.w > f.iw) {
            // On-screen tool layouts are reported here, not failed: test/fit-browser.mjs
            // owns the fit of every screen (v0.9.2 fixed plotter "measure" and radio
            // "wx-letter" at 1280x700).
            if (q.flow === 'interactive') toolOverflow.add(`${kind} ${q.p.items[0]} ${f.h}/${f.ih}`);
            else if (!worstFit) {
              worstFit = { kind, item: q.p.items[0], ...f };
              if (shots) await page.screenshot({ path: `${shots}/leak-${cid}-${vp.width}-overflow.png` });
            }
          }
          const shotIt = shots && cid === 'airport' && pictures && !beforeShot && /means/.test(q.view.question);
          if (shotIt) { beforeShot = true; await page.screenshot({ path: `${shots}/leak-airport-${vp.width}-which-one-before-answer.png` }); }
          await answer(page, q);
          const ok = await page.waitForFunction(() => window.groundSchool.state.answered, null, { timeout: 4000 }).then(() => true, () => false);
          if (ok && q.visual) {
            const heading = await page.textContent('#prompt-kind');
            if (heading !== q.p.label) afterBad.push(`${kind} ${q.p.items[0]}: "${heading}" (want "${q.p.label}")`);
          }
          if (!ok) afterBad.push(`${kind} ${q.p.items[0]}: not graded after one answer`);
          if (shotIt) await page.screenshot({ path: `${shots}/leak-airport-${vp.width}-which-one-after-answer.png` });
          await page.waitForFunction((n) => window.groundSchool.state.serial > n, q.serial, { timeout: 8000 }).catch(() => {});
        }
      }
      console.log(`     ${tag}: ${questions} questions; types ${[...seen].sort().join(', ')}`);
      check(`${tag}: questions from every level`, levels.every((l) => [...seen].some((k) => k.startsWith(l + '/'))), [...seen].join());
      check(`${tag}: nothing before the answer gives it away`, leaks.length === 0, `${leaks.length}: ` + [...new Set(leaks)].slice(0, 12).join(' | '));
      if (cid !== 'phonetic') check(`${tag}: the item's name shows after each answer`, afterBad.length === 0, afterBad.slice(0, 6).join(' | '));
      if (cid === 'airport') check(`${tag}: a "which one means" picture question came up`, beforeShot || !shots, String(beforeShot));
      check(`${tag}: no page scrolling on any question`, !worstFit, JSON.stringify(worstFit));
      if (toolOverflow.size) console.log(`     note ${tag}: on-screen tool taller than the window: ${[...toolOverflow].join(', ')}`);
      check(`${tag}: no page errors`, errors.length === 0, errors.join(' | '));
      await ctx.close();
    }
  }
} finally {
  await browser.close();
}
console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
