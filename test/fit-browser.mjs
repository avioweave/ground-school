// Fit check: no question makes the page scroll at 1280x700 or 1440x760.
// For one course it walks every level and measures, at both sizes, the intro
// card, the question while it waits, the answer shown after "?" and the
// feedback after a wrong answer. The audio course is walked in every answer
// mode.
//
// SAMPLED by default: one item per level (picked with the run seed, printed so
// a failure can be replayed with --seed N), one prompt per mixed level, one
// tool question. --exhaustive walks every item of every level (the old ~9 min
// sweep for all courses; use it for your own course when you change layout).
//
//   npm run test:course -- <id>            (runs this for <id>, sampled)
//   node test/fit-browser.mjs [base-url|local] [shots] [course ...] [--exhaustive] [--seed N]
//   FIT_SEED=5 node test/fit-browser.mjs ...   (page seed: other routes and recordings; default 11)
//
// The landing page (bare URL) is exempt: it may scroll. This test loads
// ?seed=N, which starts in the course view.
import { suite, standalone, appReady, selectCourse, registeredCourses, frames, rng } from './lib/harness.mjs';

const SIZES = [{ width: 1280, height: 700 }, { width: 1440, height: 760 }];
const PAGE_SEED = Number(process.env.FIT_SEED || 11);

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
    if (it && intro) { window.__fitCard = s.cards[it]; delete s.cards[it]; }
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
  await frames(page);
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
  await frames(page);
  return ok && (await page.evaluate(() => window.groundSchool.state.view || 'drill')) === 'drill';
}

/** Fit check for one course. Sampled unless `exhaustive`. */
export async function fitCourse(t, cid, { exhaustive = t.exhaustive } = {}) {
  const TOOL_REPEATS = exhaustive ? 3 : 1;  // tool questions vary (route, recording)
  const MULTI_PROMPTS = exhaustive ? 8 : 1; // levels that mix items: random prompts (per mode)
  const AUDIO_ITEMS = 8;                    // exhaustive audio letters/digits: a spread (same layout for each)
  const page = await t.newPage({ viewport: SIZES[0] }, { mocks: true, clock: false });
  await page.goto(`${t.base}?seed=${PAGE_SEED}&dev`);
  await appReady(page);
  await selectCourse(page, cid);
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
    await page.waitForFunction(() => window.groundSchool, null, { timeout: 30000 }).catch(() => console.log("     (no window.groundSchool after 30 s; page errors: " + errors.join(" | ") + ")"));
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
      const single = (lv) => lv.single ?? (lv.id === 'letters' || lv.id === 'digits');
      return {
        visual: s.course.kind === 'visual',
        levels: s.course.levels.map((lv) => ({ id: lv.id, single: single(lv), items: single(lv) ? poolIds(s.course, lv.pool) : [] }))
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
  // Start (a script click: Playwright's actionability wait can time out while a 3D course loads on a busy machine)
  await page.evaluate(() => document.getElementById('play').click());
  await page.waitForFunction(() => window.groundSchool.state.started);

  const r = rng(t.seed);
  const sampleOf = (items) => {
    if (exhaustive) return plan.visual ? items : items.filter((_, i, a) => a.length <= AUDIO_ITEMS || i % Math.ceil(a.length / AUDIO_ITEMS) === 0 || i === a.length - 1);
    return items.length ? [items[Math.floor(r() * items.length)]] : [];
  };
  const bad = [], types = new Set(), shot = new Set(), picked = [];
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
      if (t.shots && !shot.has(key) && shot.size < 12) {
        shot.add(key);
        const [w, h] = m.vp.split('x').map(Number);
        await page.setViewportSize({ width: w, height: h });
        await frames(page);
        await page.screenshot({ path: `${t.shots}/fit-${cid}-${w}-${q.level}-${q.item}-${what}.png`, fullPage: true });
        await page.setViewportSize(SIZES[0]);
        await frames(page);
      }
    }
  };
  const after = async (q) => {
    const rv = await reveal(page, q);
    if (rv === false) noReveal.push(`${q.level}/${q.flow} ${q.item}`);
    if (rv) await record('reveal', await state(page));
    const q2 = await show(page, q.level, q.items === 1 ? q.item : null, false);
    if (exhaustive || q.items !== 1) await record('question', q2); // same item: same question layout as q
    const m = await miss(page, q2);
    if (m === false) noReveal.push(`${q2.level}/${q2.flow} ${q2.item} (miss)`);
    if (m) await record('miss', await state(page));
  };
  const walk = async (lv) => {
    if (lv.single) {
      for (const item of sampleOf(lv.items)) {
        picked.push(`${lv.id}=${item}`);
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
    // The audio course: every answer mode, every level. In the full run (t.quick) each
    // level is walked in one mode, the modes taking turns (offset by the seed).
    const MODES = [['listen-type'], ['listen-choose'], ['read', 'word'], ['read', 'letter'], ['speak']];
    for (const [k, [mode, readDir]] of MODES.entries()) {
      const levels = t.quick && !exhaustive ? plan.levels.filter((_, i) => (i + t.seed) % MODES.length === k) : plan.levels;
      if (!levels.length) continue;
      await page.click(`#modes button[data-mode="${mode}"]`);
      if (readDir) await page.selectOption('#read-dir', readDir);
      await page.waitForFunction((m) => window.groundSchool.state.settings.mode === m, mode);
      for (const lv of levels) await walk(lv);
    }
  }
  t.log(`fit ${cid}: ${states} screens at ${SIZES.map((v) => v.width + 'x' + v.height).join(' and ')}; ${types.size} prompt types; ${exhaustive ? 'every item' : `sampled (seed ${t.seed}): ${[...new Set(picked)].join(' ')}`}`);
  const levelsSeen = plan.levels.every((lv) => [...types].some((ty) => ty.startsWith(lv.id + '/')));
  t.check(`fit ${cid}: every level walked`, levelsSeen, [...types].join(', '));
  t.check(`fit ${cid}: "?" and a wrong answer each showed the answer`, noReveal.length === 0, `${noReveal.length}: ${noReveal.slice(0, 6).join(', ')}`);
  for (const vp of SIZES) {
    const tag = `${vp.width}x${vp.height}`;
    const here = bad.filter((b) => b.vp === tag);
    const byType = {};
    for (const b of here) (byType[b.type] ||= []).push(`${b.item} ${b.size}`);
    t.check(`fit ${cid} ${tag}: no prompt makes the page scroll`, here.length === 0,
      Object.entries(byType).map(([ty, l]) => `${ty}: ${[...new Set(l)].slice(0, 4).join(', ')}${l.length > 4 ? ` (+${l.length - 4})` : ''}`).join(' | '));
  }
  t.check(`fit ${cid}: no page errors`, page.errors.length === 0, page.errors.slice(0, 3).join(' | '));
  await page.context().close();
}

/** Registered course ids (from src/courses/index.js; the dev example is left out). */
export const pickerCourses = () => registeredCourses();

const run = suite('fit', async (t) => {
  for (const cid of t.args.length ? t.args : await pickerCourses()) await fitCourse(t, cid);
});
export default run;
standalone(import.meta, run);
