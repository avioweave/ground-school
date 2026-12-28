// Leak check in the real page: no question answers itself. For one course it
// marks every item as met, visits every level, and before each answer reads
// what the page shows (the heading, the question, the hint and the
// picture-option captions) and applies the rule in test/leak-rule.mjs. After
// the answer the heading must show the item's name. Answers with one key (or
// the tool's value) and checks nothing scrolls (on-screen tools are only
// reported; fit owns that layout). Once per course it also checks the untimed
// rule (13 s idle on a question: not scored) and that "?" then the right answer
// is a learning result, not a miss.
//
// SAMPLED by default: 3 questions per level from a page seed taken from the
// run seed (printed; replay with --seed N). --exhaustive: 12 per level at the
// old fixed page seed, both window sizes for airport. test/answer-leak.test.mjs
// already sweeps every course, level and prompt type in node without a browser.
//
//   npm run test:course -- <id>
//   node test/leak-browser.mjs [base-url|local] [shots] [course ...] [--exhaustive] [--seed N]
import { suite, standalone, appReady, selectCourse, frames } from './lib/harness.mjs';
import { promptInfo, leaksInView, hasAnswer } from './leak-rule.mjs';
import { pickerCourses } from './fit-browser.mjs';
import { roundTripCourse } from './platform-browser.mjs';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const [base = 'http://127.0.0.1:8000/', shots = '', ...only] = process.argv.slice(2);
if (shots) mkdirSync(shots, { recursive: true });
let passed = 0, failed = 0;
const check = (n, c, x = '') => { if (c) { passed++; console.log('ok   ' + n); } else { failed++; console.log('FAIL ' + n + (x ? ' :: ' + x : '')); } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const COURSE_IDS = ['phonetic', 'instruments', 'parts', 'airport', 'plotter', 'vor', 'airspace', 'aero', 'performance', 'weight', 'weather', 'radio', 'vfr', 'emergencies', 'aeromed', 'adm', 'night'];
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

const fits = (page) => page.evaluate(() => ({ h: document.documentElement.scrollHeight, ih: innerHeight, w: document.documentElement.scrollWidth, iw: innerWidth }));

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

/** Leak check for one course. Sampled unless `exhaustive`. */
export async function leakCourse(t, cid, { exhaustive = t.exhaustive, roundTrip = false } = {}) {
  const PER_LEVEL = exhaustive ? 12 : 2;
  const pageSeed = exhaustive ? 11 : 1 + (t.seed % 997);
  const sizes = exhaustive && cid === 'airport' ? [{ width: 1440, height: 760 }, { width: 1280, height: 700 }] : [{ width: 1280, height: 700 }];
  for (const vp of sizes) {
    const tag = `leak ${cid} ${vp.width}x${vp.height}`;
    // Clock installed: the answer's auto-advance is fast-forwarded instead of waited for.
    const page = await t.newPage({ viewport: vp, acceptDownloads: true }, { clock: true });
    await page.goto(`${t.base}?seed=${pageSeed}&dev`);
    await appReady(page);
    await selectCourse(page, cid);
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
    let questions = 0, worstFit = null;
    let untimed = null, learning = null; // the untimed rule and "?" = learning, once per course
    const toolOverflow = new Set();
    for (const level of levels) {
      await page.selectOption('#level', level);
      await page.evaluate(() => document.activeElement.blur());
      if ((await page.textContent('#play-label')) !== 'Pause') await page.click('#play');
      for (let i = 0; i < PER_LEVEL; i++) {
        await page.waitForFunction(() => window.groundSchool.state.prompt && !window.groundSchool.state.answered, null, { timeout: 6000 }).catch(() => {});
        await frames(page);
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
          for (const a of [q.item.word, q.p.text].filter(Boolean)) for (const tx of [q.view.heading, q.view.question]) if (hasAnswer(tx, a)) leaks.push(`${kind} ${q.p.items[0]}: "${tx}" shows "${a}"`);
        }
        const f = await fits(page);
        if (f.h > f.ih || f.w > f.iw) {
          if (q.flow === 'interactive') toolOverflow.add(`${kind} ${q.p.items[0]} ${f.h}/${f.ih}`);
          else if (!worstFit) {
            worstFit = { kind, item: q.p.items[0], ...f };
            if (t.shots) await page.screenshot({ path: `${t.shots}/leak-${cid}-${vp.width}-overflow.png` });
          }
        }
        // Untimed: a question nobody answers waits (13 s of page time, run instantly).
        if (untimed === null) {
          await t.idle(page, 13000);
          untimed = await page.evaluate((n) => window.groundSchool.state.serial === n && !window.groundSchool.state.answered, q.serial);
        }
        // "?" shows the answer; the right key after it is a learning result, not a miss.
        const learnNow = learning === null && ['choose', 'key', 'keys', 'quick'].includes(q.flow);
        if (learnNow) {
          await page.evaluate(() => document.activeElement?.blur());
          await page.keyboard.press('?');
          await frames(page);
        }
        // Clock paused while answering: the page cannot move on before the heading is read.
        await t.pause(page);
        await answer(page, q);
        let ok = false;
        for (let k = 0; k < 40 && !(ok = await page.evaluate(() => window.groundSchool.state.answered)); k++) await page.clock.runFor(50);
        if (ok && q.visual) {
          const heading = await page.textContent('#prompt-kind');
          if (heading !== q.p.label) afterBad.push(`${kind} ${q.p.items[0]}: "${heading}" (want "${q.p.label}")`);
        }
        if (!ok) afterBad.push(`${kind} ${q.p.items[0]}: not graded after one answer`);
        if (learnNow) {
          const r = await page.evaluate((id) => ({ fb: document.getElementById('feedback').textContent + ' ' + document.getElementById('prompt-hint').textContent, card: window.groundSchool.state.cards[id] }), q.p.items[0]);
          learning = { ok: ok && /learning|comes back/i.test(r.fb) && !r.card?.lapses, detail: `${kind} ${q.p.items[0]}: ${r.fb.slice(0, 120)} ${JSON.stringify(r.card)}` };
        }
        // Right answers move on by themselves after a short pause: run past it.
        await page.clock.runFor(3500);
        await page.clock.resume();
        if (!(await page.evaluate((n) => window.groundSchool.state.serial > n, q.serial))) await page.keyboard.press('Enter');
        await page.waitForFunction((n) => window.groundSchool.state.serial > n, q.serial, { timeout: 8000 }).catch(() => {});
      }
    }
    t.log(`${tag}: ${questions} questions (page seed ${pageSeed}); types ${[...seen].sort().join(', ')}`);
    t.check(`${tag}: questions from every level`, levels.every((l) => [...seen].some((k) => k.startsWith(l + '/'))), [...seen].join());
    t.check(`${tag}: nothing before the answer gives it away`, leaks.length === 0, `${leaks.length}: ` + [...new Set(leaks)].slice(0, 12).join(' | '));
    if (cid !== 'phonetic') t.check(`${tag}: the item's name shows after each answer`, afterBad.length === 0, afterBad.slice(0, 6).join(' | '));
    t.check(`${tag}: no page scrolling on any question`, !worstFit, JSON.stringify(worstFit));
    t.check(`${tag}: an unanswered question waits (13 s idle: not scored, same question)`, untimed === true, String(untimed));
    if (learning) t.check(`${tag}: "?" then the right answer counts as learning, not a miss`, learning.ok, learning.detail);
    if (toolOverflow.size) t.log(`note ${tag}: on-screen tool taller than the window: ${[...toolOverflow].join(', ')}`);
    t.check(`${tag}: no page errors`, page.errors.length === 0, page.errors.join(' | '));
    // Export then import on the same page (saves loading the app again).
    if (roundTrip && vp === sizes[sizes.length - 1]) await roundTripCourse(t, cid, page);
    await page.context().close();
  }
}

const run = suite('leak', async (t) => {
  for (const cid of t.args.length ? t.args : await pickerCourses()) await leakCourse(t, cid);
});
export default run;
standalone(import.meta, run);
