// Platform browser test: training packs, rounds with a break card, "All
// caught up", and the Progress view. Uses the starter pack (?pack=starter, one
// small course) and one aviation course; it never sweeps every course.
//
//   node test/pack-browser.mjs http://127.0.0.1:PORT/ [screenshot-dir]
//
// Fit: the break card, the All caught up card and #/progress at 1280x700 and
// 1440x760 (the course views must not scroll; Progress may scroll vertically
// but never sideways), and phone width 390.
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
const snap = (page) => page.evaluate(() => { const s = window.groundSchool.state; return { serial: s.serial, flow: s.flow, answered: s.answered, solution: s.prompt?.solution, round: s.round.answered, card: s.roundCard }; });
const nextSerial = (page, s, t = 5000) => page.waitForFunction((n) => window.groundSchool.state.serial > n, s, { timeout: t }).then(() => true, () => false);
const fits = (page) => page.evaluate(() => ({ h: document.documentElement.scrollHeight, ih: innerHeight, w: document.documentElement.scrollWidth, iw: innerWidth }));
const shot = async (page, name) => { if (shots) await page.screenshot({ path: `${shots}/${name}.png` }); };
const SIZES = [{ width: 1280, height: 700 }, { width: 1440, height: 760 }];

// Answer one prompt with its own solution (wrong on purpose when miss=true).
async function answer(page, miss = false) {
  await page.waitForFunction(() => { const s = window.groundSchool.state; return s.roundCard || (s.prompt && !s.answered); }, null, { timeout: 5000 }).catch(() => {});
  const st = await snap(page);
  if (st.card) return st;
  if (st.flow === 'intro') await page.keyboard.press('Enter');
  else if (st.flow === 'key') await page.keyboard.press(miss ? (st.solution === 'R' ? 'b' : 'r') : String(st.solution).toLowerCase());
  else if (st.flow === 'choose') await page.keyboard.press(String(miss ? ((st.solution + 1) % 2) + 1 : st.solution + 1));
  if (miss && st.flow !== 'intro') { await page.waitForFunction(() => window.groundSchool.state.answered, null, { timeout: 3000 }).catch(() => {}); await page.keyboard.press('Enter'); }
  await nextSerial(page, st.serial);
  return st;
}

const browser = await chromium.launch();
try {
  const ctx = await browser.newContext({ viewport: SIZES[0], deviceScaleFactor: 1, acceptDownloads: true });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));

  // ---- the starter pack boots from its own manifest
  await page.goto(base + '?pack=starter');
  await page.waitForFunction(() => window.groundSchool?.ready, null, { timeout: 30000 }); await page.evaluate(() => window.groundSchool.ready);
  const boot = await page.evaluate(() => ({ pack: window.groundSchool.pack.id, title: document.title, brand: document.getElementById('landing-title').textContent,
    intro: document.getElementById('landing-intro').textContent, cards: [...document.querySelectorAll('#course-cards .course-card')].map((c) => [c.dataset.course, c.tagName]),
    accent: getComputedStyle(document.documentElement).getPropertyValue('--l-accent').trim(), courses: [...document.querySelectorAll('#course option')].map((o) => o.value),
    img: document.querySelector('.course-card img')?.getAttribute('src'), view: window.groundSchool.state.view }));
  check('starter pack: manifest, title and brand come from pack.json', boot.pack === 'starter' && boot.title === 'Starter Pack' && boot.brand === 'Starter Pack' && /mixing paint/.test(boot.intro), JSON.stringify(boot));
  check('starter pack: its palette is applied', boot.accent === '#f6c90e', boot.accent);
  check('starter pack: landing shows its two catalog entries (one released, one coming soon)', JSON.stringify(boot.cards) === JSON.stringify([['colors', 'A'], ['tints', 'DIV']]), JSON.stringify(boot.cards));
  check('starter pack: only its own course is registered; art from its own folder', boot.courses.join() === 'colors' && boot.img === 'templates/starter-pack/art/640/colors.webp', `${boot.courses} ${boot.img}`);
  const leak = await page.evaluate(() => /pilot|flight|aviation|Ground School/i.test(document.body.innerText));
  check('starter pack: no aviation words anywhere on its landing page', !leak);
  await shot(page, 'starter-landing');

  // ---- a round of 10 ends on the break card
  await page.goto(base + '?pack=starter&seed=4&breaks#colors');
  await page.waitForFunction(() => window.groundSchool?.ready, null, { timeout: 30000 }); await page.evaluate(() => window.groundSchool.ready);
  await page.selectOption('#round', '10');
  await page.evaluate(() => document.activeElement.blur());
  await page.keyboard.press('Space');
  let st;
  let answered = 0, missed = false;
  for (let i = 0; i < 60; i++) {
    st = await snap(page);
    if (st.card) break;
    const miss = !missed && st.flow !== 'intro' && answered === 3;
    if (miss) missed = true;
    const done = await answer(page, miss);
    if (done.flow !== 'intro' && !done.card) answered++;
  }
  st = await snap(page);
  check('break card after 10 answered prompts (intro cards do not count)', st.card === 'break' && st.flow === 'break' && answered === 10, JSON.stringify({ st, answered }));
  const card = await page.evaluate(() => ({ title: document.getElementById('round-title').textContent, visible: !document.getElementById('round-card').hidden,
    drill: document.querySelector('#drill-view .drill').hidden, stats: Object.fromEntries([...document.querySelectorAll('#round-stats li')].map((l) => [l.dataset.stat, Number(l.querySelector('b').textContent)])),
    bar: !!document.querySelector('#round-progress .pbar[role=progressbar]'), stage: document.querySelector('#round-progress .pbar-stage')?.textContent,
    cont: !document.getElementById('round-continue').hidden, done: !document.getElementById('round-done').hidden }));
  check('break card: prompts answered, new items, first try, moved up/down', card.visible && card.drill && card.stats.answered === 10 && card.stats.learned >= 3 &&
    card.stats['first-try'] === 9 && card.stats.up >= 1 && 'down' in card.stats, JSON.stringify(card));
  check('break card: the course progress bar and stage, Enter: keep going, Esc: done for now', card.bar && /Learning|Learned/.test(card.stage) && card.cont && card.done, JSON.stringify(card));
  for (const size of SIZES) {
    await page.setViewportSize(size);
    await sleep(100);
    const f = await fits(page);
    check(`break card fits ${size.width}x${size.height}`, f.h <= f.ih && f.w <= f.iw, JSON.stringify(f));
    await shot(page, `break-card-${size.width}`);
  }
  // It waits forever and scores nothing.
  const before = await page.evaluate(() => JSON.stringify(window.groundSchool.state.cards));
  await page.keyboard.press('r');
  await page.keyboard.press('1');
  await sleep(1500);
  const after = await page.evaluate(() => ({ cards: JSON.stringify(window.groundSchool.state.cards), card: window.groundSchool.state.roundCard }));
  check('break card waits and scores nothing (keys do nothing)', after.card === 'break' && after.cards === before);
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => !window.groundSchool.state.roundCard, null, { timeout: 3000 }).catch(() => {});
  st = await snap(page);
  check('Enter: keep going starts a new round', !st.card && st.round === 0 && st.flow !== 'break', JSON.stringify(st));
  await answer(page);
  // Esc on the break card goes back to the course list.
  await page.evaluate(() => { window.groundSchool.state.round.answered = 99; });
  await answer(page);
  await page.waitForFunction(() => window.groundSchool.state.roundCard === 'break', null, { timeout: 5000 }).catch(() => {});
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => window.groundSchool.state.view === 'landing', null, { timeout: 3000 }).catch(() => {});
  check('Esc: done for now goes to the course list', await page.evaluate(() => window.groundSchool.state.view === 'landing' && !document.getElementById('landing-view').hidden));
  const landingBar = await page.evaluate(() => document.querySelector('.course-card[data-course="colors"] .pbar-wrap')?.dataset.stage);
  check('the landing card shows a progress bar with the stage', /learning|learned/.test(landingBar || ''), landingBar);
  await page.click('.course-card[data-course="colors"]');
  await page.waitForFunction(() => window.groundSchool.state.view === 'drill', null, { timeout: 3000 }).catch(() => {});
  st = await snap(page);
  check('opening the course again starts a fresh round', !st.card && st.round === 0, JSON.stringify(st));

  // ---- All caught up: every item met, nothing due for hours
  await page.evaluate(() => {
    const s = window.groundSchool.state, now = Date.now();
    for (const item of s.course.items) {
      const c = { id: item.id, box: 4, due: now + 2 * 3600e3 + 60e3, seen: 6, right: 6, wrong: 0, lapses: 0, streak: 6, avgMs: 900, last: now - 1000, introducedAt: now - 9e6 };
      s.cards[item.id] = c; s.allCards[`${s.course.id}:${item.id}`] = c;
    }
  });
  await page.evaluate(() => document.getElementById('level').dispatchEvent(new Event('change')));
  await page.waitForFunction(() => window.groundSchool.state.roundCard === 'caught-up', null, { timeout: 3000 }).catch(() => {});
  const cu = await page.evaluate(() => ({ card: window.groundSchool.state.roundCard, title: document.getElementById('round-title').textContent, line: document.getElementById('round-line').textContent,
    extra: !document.getElementById('round-extra').hidden, cont: !document.getElementById('round-continue').hidden, stage: document.querySelector('#round-progress .pbar-stage')?.textContent }));
  check('All caught up: shows when everything is met and nothing is due, with the next due time', cu.card === 'caught-up' && cu.title === 'All caught up' && /in about 2 hours/.test(cu.line), JSON.stringify(cu));
  check('All caught up: Extra practice anyway is offered; no Keep going', cu.extra && !cu.cont && /Practiced/.test(cu.stage), JSON.stringify(cu));
  await page.keyboard.press('Enter');
  await sleep(500);
  check('All caught up: Enter alone does not drill not-due cards', await page.evaluate(() => window.groundSchool.state.roundCard === 'caught-up'));
  for (const size of SIZES) {
    await page.setViewportSize(size);
    await sleep(100);
    const f = await fits(page);
    check(`All caught up fits ${size.width}x${size.height}`, f.h <= f.ih && f.w <= f.iw, JSON.stringify(f));
    await shot(page, `caught-up-${size.width}`);
  }
  await page.click('#round-extra');
  await page.waitForFunction(() => !window.groundSchool.state.roundCard, null, { timeout: 3000 }).catch(() => {});
  st = await snap(page);
  check('Extra practice anyway drills again', !st.card && ['key', 'choose'].includes(st.flow), JSON.stringify(st));

  // ---- mastered: checkmark + completed date; milestone recorded
  await page.evaluate(() => {
    const s = window.groundSchool.state, now = Date.now();
    for (const item of s.course.items) {
      const c = { id: item.id, box: 5, due: now + 4 * 864e5, seen: 9, right: 9, wrong: 0, lapses: 0, streak: 9, avgMs: 900, last: now, introducedAt: now - 9e6 };
      s.cards[item.id] = c; s.allCards[`${s.course.id}:${item.id}`] = c;
    }
  });
  await page.goto(base + '?pack=starter#/progress');
  await page.waitForFunction(() => window.groundSchool?.ready, null, { timeout: 30000 }); await page.evaluate(() => window.groundSchool.ready);
  // The page reloaded from storage: re-seed and redraw the Progress view.
  await page.evaluate(() => {
    const s = window.groundSchool.state, now = Date.now();
    for (const item of s.course.items) s.allCards[`colors:${item.id}`] = { id: item.id, box: 5, due: now + 4 * 864e5, seen: 9, right: 9, wrong: 0, lapses: 0, streak: 9, avgMs: 900, last: now, introducedAt: now - 9e6 };
    window.groundSchool.showProgress();
  });
  const sp = await page.evaluate(() => ({ view: window.groundSchool.state.view, overall: document.querySelector('.prog-big')?.textContent, next: document.querySelector('#next-up')?.dataset.course || null,
    path: document.querySelector('.prog-path-count')?.textContent, soon: [...document.querySelectorAll('.prog-chip.soon')].map((c) => c.dataset.course), row: document.querySelector('.prog-row .pbar-label')?.textContent }));
  check('starter #/progress: mastered course, path counts released courses only, next up none', sp.view === 'progress' && sp.overall === '100%' && sp.next === null &&
    /^1 of 1 released course mastered · 1 coming soon$/.test(sp.path) && sp.soon.join() === 'tints' && /✓ Mastered 100% Completed /.test(sp.row), JSON.stringify(sp));
  await shot(page, 'starter-progress');

  // ---- aviation pack: header link, #/progress with both paths, Next up, card bars
  await page.goto(base + '?seed=3#phonetic');
  await page.waitForFunction(() => window.groundSchool?.ready, null, { timeout: 30000 }); await page.evaluate(() => window.groundSchool.ready);
  const av = await page.evaluate(() => ({ pack: window.groundSchool.pack.id, title: document.title, home: document.getElementById('home-link').textContent, link: document.getElementById('progress-link')?.getAttribute('href') }));
  check('aviation is the default pack; header has a Progress link', av.pack === 'aviation' && av.title === 'AvioWeave Ground School' && av.home === 'AvioWeave Ground School' && av.link === '#/progress', JSON.stringify(av));
  for (const size of SIZES) {
    await page.setViewportSize(size);
    await sleep(100);
    const f = await fits(page);
    const wrap = await page.evaluate(() => { const t = document.querySelector('.top'), s = document.querySelector('.settings'); return { top: t.getBoundingClientRect().height, set: s.getBoundingClientRect().height }; });
    check(`course view with the Progress link and Round setting fits ${size.width}x${size.height} (no wrapped header)`, f.h <= f.ih && f.w <= f.iw && wrap.top < 70 && wrap.set < 60, JSON.stringify({ f, wrap }));
  }
  // Seed: phonetic mastered, instruments partly learned.
  await page.evaluate(() => {
    const s = window.groundSchool.state, now = Date.now();
    const ph = window.groundSchool.state.course;
    for (const item of ph.items) s.allCards[`phonetic:${item.id}`] = { id: item.id, box: 5, due: now + 4 * 864e5, seen: 9, right: 9, wrong: 0, lapses: 0, streak: 9, avgMs: 900, last: now, introducedAt: 1 };
    s.allCards['instruments:airspeed'] = { id: 'airspeed', box: 2, due: now, seen: 2, right: 2, wrong: 0, lapses: 0, streak: 2, avgMs: 900, last: now, introducedAt: 1 };
  });
  await page.click('#progress-link');
  await page.waitForFunction(() => window.groundSchool.state.view === 'progress', null, { timeout: 3000 }).catch(() => {});
  const ap = await page.evaluate(() => ({ next: document.querySelector('#next-up')?.dataset.course, paths: [...document.querySelectorAll('.prog-path')].map((p) => [p.dataset.path, p.querySelector('.prog-path-count').textContent]),
    rows: document.querySelectorAll('.prog-row').length, released: window.groundSchool.state.course && document.querySelectorAll('#course option').length,
    phon: document.querySelector('.prog-row[data-course="phonetic"] .pbar-stage')?.textContent, title: document.title }));
  check('aviation #/progress: Next up is the first course not mastered', ap.next === 'instruments', JSON.stringify(ap));
  check('aviation #/progress: both seeded paths, "X of Y released courses mastered"', ap.paths.length === 2 && ap.paths[0][0] === 'student-pilot' && /^1 of \d+ released courses mastered · \d+ coming soon$/.test(ap.paths[0][1]) && ap.paths[1][0] === 'radio-signals', JSON.stringify(ap.paths));
  check('aviation #/progress: one row per released course, mastered shows a checkmark', ap.rows === ap.released && ap.phon === '✓ Mastered' && ap.title === 'Your progress · AvioWeave Ground School', JSON.stringify(ap));
  for (const size of [...SIZES, { width: 390, height: 844 }]) {
    await page.setViewportSize(size);
    await sleep(150);
    const f = await fits(page);
    check(`#/progress has no sideways scroll at ${size.width}`, f.w <= f.iw, JSON.stringify(f));
    await shot(page, `progress-${size.width}`);
  }
  await page.setViewportSize(SIZES[1]);
  await page.goto(base);
  await page.waitForFunction(() => window.groundSchool?.ready, null, { timeout: 30000 }); await page.evaluate(() => window.groundSchool.ready);
  const bars = await page.evaluate(() => [...document.querySelectorAll('#course-cards a.course-card')].map((c) => !!c.querySelector('.pbar-wrap')));
  check('aviation landing: every released card has a progress bar', bars.length > 1 && bars.every(Boolean), JSON.stringify(bars));
  await page.goto(base + '#/catalog/group/start');
  await page.waitForFunction(() => window.groundSchool?.state?.view === 'catalog', null, { timeout: 5000 }).catch(() => {});
  const catBar = await page.evaluate(() => [...document.querySelectorAll('.cat-card[data-status="released"]')].map((c) => !!c.querySelector('.pbar-wrap')));
  check('catalog: released cards show a progress bar', catBar.length >= 1 && catBar.every(Boolean), JSON.stringify(catBar));

  // ---- phone width: the break card
  const phone = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, hasTouch: true, isMobile: true });
  const pp = await phone.newPage();
  pp.on('pageerror', (e) => errors.push(e.message));
  await pp.goto(base + '?pack=starter&seed=5&breaks#colors');
  await pp.waitForFunction(() => window.groundSchool?.ready, null, { timeout: 30000 }); await pp.evaluate(() => window.groundSchool.ready);
  await pp.evaluate(() => { const s = window.groundSchool.state; s.started = true; s.round.answered = 20; s.round.start = { red: 0 }; s.round.learned = ['red']; });
  await pp.evaluate(() => document.getElementById('level').dispatchEvent(new Event('change')));
  await pp.waitForFunction(() => window.groundSchool.state.roundCard === 'break', null, { timeout: 3000 }).catch(() => {});
  const pf = await fits(pp);
  const wide = await pp.evaluate(() => [...document.querySelectorAll('#round-card, #round-card *')].filter((e) => { const r = e.getBoundingClientRect(); return r.width && r.right > innerWidth + 1; }).length);
  check('break card at phone width 390: nothing runs off the side', pf.w <= pf.iw && wide === 0, JSON.stringify({ pf, wide }));
  if (shots) await pp.screenshot({ path: `${shots}/break-card-390.png` });
  await pp.tap('#round-done');
  await pp.waitForFunction(() => window.groundSchool.state.view === 'landing', null, { timeout: 3000 }).catch(() => {});
  check('phone: Done for now goes to the course list', await pp.evaluate(() => window.groundSchool.state.view === 'landing'));
  await phone.close();

  check('no page errors', errors.length === 0, errors.join(' | '));
} finally {
  await browser.close();
}
console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
