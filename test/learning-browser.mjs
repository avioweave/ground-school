// Learning-method upgrades: longer review gaps (refresh dates on mastered
// courses, boxes 6-7 in the grid), and the mastery grid never answering the
// open question (every registered course).
//
//   npm run test:framework
//   node test/learning-browser.mjs [base-url|local] [shots]
import { suite, standalone, appReady, selectCourse, meetAll } from './lib/harness.mjs';
import { hasAnswer } from './leak-rule.mjs';
import { COURSES } from '../src/courses/index.js';

const DAY = 864e5;

/** Put every item of a course in the given boxes (cycled), due at the given offsets from now (cycled). */
export async function seedCourse(page, id, boxes, dueOffsets = [DAY]) {
  await page.evaluate(({ id, boxes, dueOffsets }) => {
    const gs = window.groundSchool;
    const ids = gs.itemIdsOf(id);
    const now = Date.now();
    ids.forEach((item, i) => {
      gs.state.allCards[`${id}:${item}`] = { id: item, box: boxes[i % boxes.length], due: now + dueOffsets[i % dueOffsets.length], seen: 5, right: 5, wrong: 0, lapses: 0, streak: 3, avgMs: 900, last: now - 864e5, introducedAt: now - 30 * 864e5, ladder: 2 };
    });
  }, { id, boxes, dueOffsets });
}

const run = suite('learning', async (t) => {
  const { check } = t;
  const page = await t.newPage({ viewport: { width: 1280, height: 700 } }, { clock: false });
  await page.goto(t.base);
  await appReady(page);

  // ---- 1. longer gaps: a mastered course shows its next refresh
  await seedCourse(page, 'phonetic', [5, 6, 7], [3 * DAY, 20 * DAY, 40 * DAY]);
  await seedCourse(page, 'airport', [6, 7], [-60e3, 30 * DAY]);
  await page.evaluate(() => { location.hash = '#/progress'; });
  await page.waitForSelector('#progress-view:not([hidden]) .prog-row[data-course="phonetic"]');
  const rows = await page.evaluate(() => Object.fromEntries(['phonetic', 'airport'].map((id) => {
    const r = document.querySelector(`.prog-row[data-course="${id}"]`);
    return [id, { stage: r.querySelector('.pbar-wrap').dataset.stage, refresh: r.querySelector('.pbar-refresh')?.textContent || '' }];
  })));
  check('mastered course on boxes 5-7 stays Mastered', rows.phonetic.stage === 'mastered', JSON.stringify(rows));
  check('mastered course shows when its refresh is due', /^Refresh in 3 days$/.test(rows.phonetic.refresh), rows.phonetic.refresh);
  check('mastered course with due items says how many', /^\d+ due for a refresh$/.test(rows.airport.refresh), rows.airport.refresh);
  await page.evaluate(() => { location.hash = '#'; });
  await page.waitForSelector('#landing-view:not([hidden]) .course-card[data-course="phonetic"] .pbar-refresh');
  check('home page card shows the refresh line', true);
  if (t.shots) await page.screenshot({ path: `${t.shots}/learning-refresh-home.png` });

  await page.evaluate(() => { location.hash = '#airport'; });
  await page.waitForFunction(() => window.groundSchool.state.view === 'drill');
  const grid = await page.evaluate(() => ({ b6: document.querySelectorAll('#grid .cell.b6').length, b7: document.querySelectorAll('#grid .cell.b7').length, label: document.querySelector('#grid .cell.b7')?.getAttribute('aria-label') || '' }));
  check('grid draws boxes 6 and 7', grid.b6 > 0 && grid.b7 > 0, JSON.stringify(grid));
  check('grid label says kept fresh', /box 7 of 7 \(mastered, kept fresh\)/.test(grid.label), grid.label);

  // ---- the grid never answers the open question (every course). A course that wraps a pack exam
  // (course.exam, e.g. "practice") has no drill of its own: it redirects into src/exam.js instead,
  // so it is skipped here (its own course.browser.mjs suite proves the redirect).
  const ids = (await page.evaluate(() => window.groundSchool.courseIds)).filter((id) => !COURSES.find((c) => c.id === id)?.exam);
  const leaks = [];
  let asked = 0;
  for (const id of ids) {
    await selectCourse(page, id);
    await meetAll(page, 2);
    const q = await openQuestion(page);
    if (!q) { leaks.push(`${id}: no question opened`); continue; }
    asked += 1;
    for (const tile of q.tiles) {
      const words = [q.text, q.right, ...q.labels].filter((w) => w && String(w).trim() && String(w).trim() !== '?');
      for (const w of words) if (hasAnswer(tile.text, String(w))) leaks.push(`${id} ${tile.id}: tile "${tile.text}" contains "${w}"`);
    }
  }
  check(`grid: ${asked} of ${ids.length} courses opened a question`, asked === ids.length, leaks.filter((l) => /no question/.test(l)).join(' | '));
  check('grid: no current-item tile contains the question\'s answer or its own label', leaks.length === 0, leaks.slice(0, 8).join(' | '));

  // After "?" (reveal) and after an answer the labels come back.
  await selectCourse(page, 'saucer');
  await meetAll(page, 2);
  const q = await openQuestion(page);
  await page.click('#play'); // Start
  await page.evaluate(() => document.activeElement?.blur());
  await page.waitForFunction(() => window.groundSchool.state.started && window.groundSchool.state.flow !== 'intro');
  await page.keyboard.press('?');
  await page.waitForFunction(() => window.groundSchool.state.revealed);
  const after = await page.evaluate((item) => document.querySelector(`#grid .cell[data-id="${CSS.escape(item)}"]`).textContent, q.tiles[0].id);
  check('grid: the label is back once the answer is revealed', after.trim() !== '?' && !document_masked(after), after);
  check('no page errors', page.errors.length === 0, page.errors.join(' | '));
  await reviewChecks(t);
});

const fits = (page) => page.evaluate(() => {
  const d = document.documentElement;
  return { ok: d.scrollHeight <= innerHeight && d.scrollWidth <= innerWidth, h: d.scrollHeight, ih: innerHeight, w: d.scrollWidth };
});

/** Answer the open question correctly with keys, as a learner would. */
async function answerRight(page) {
  const st = await page.evaluate(() => { const s = window.groundSchool.state; const p = s.prompt; return { flow: s.flow, item: p.items[0], text: p.text, solution: p.solution, keys: p.solutionKeys, serial: s.serial }; });
  if (st.flow === 'quick') await page.keyboard.press(String(st.item).toLowerCase());
  else if (st.flow === 'choose') await page.keyboard.press(String(Number(st.solution) + 1));
  else if (st.flow === 'key') await page.keyboard.press(String(st.solution).toLowerCase());
  else if (st.flow === 'keys') for (const k of st.keys[0].split('+')) await page.keyboard.press(k);
  else if (st.flow === 'typed') { await page.waitForFunction(() => document.activeElement.id === 'answer'); await page.keyboard.type(String(st.solution ?? st.text)); await page.keyboard.press('Enter'); }
  else return { ...st, skipped: true };
  return st;
}

// ---- 2. mixed review: scope, only met items, interleaved, own course view, same boxes
async function reviewChecks(t) {
  const { check } = t;
  const page = await t.newPage({ viewport: { width: 1280, height: 700 } }, { clock: false });
  await page.goto(t.base);
  await appReady(page);
  check('review: no Daily review button before anything is met', await page.isHidden('#daily-review'));
  // Met: phonetic A-E (box 1, due), every airport card (box 2, half due), saucer (box 3, not due).
  await page.evaluate(() => {
    const gs = window.groundSchool, now = Date.now();
    const put = (cid, ids, box, due) => ids.forEach((id, i) => { gs.state.allCards[`${cid}:${id}`] = { id, box, due: due(i), seen: 3, right: 2, wrong: 1, lapses: 0, streak: 1, avgMs: 900, last: now - 864e5, introducedAt: now - 5 * 864e5 }; });
    put('phonetic', ['A', 'B', 'C', 'D', 'E'], 1, () => now - 1000);
    put('airport', gs.itemIdsOf('airport'), 2, (i) => (i % 2 ? now - 1000 : now + 864e5));
    put('saucer', gs.itemIdsOf('saucer').slice(0, 8), 3, () => now + 864e5);
    location.hash = '#/catalog'; // leave and come back so the home page redraws
  });
  await page.waitForFunction(() => window.groundSchool.state.view === 'catalog');
  await page.evaluate(() => { location.hash = '#'; });
  await page.waitForSelector('#daily-review:not([hidden])');
  const home = await page.evaluate(() => ({ daily: document.getElementById('daily-review').textContent, groups: [...document.querySelectorAll('.group-review')].map((a) => a.dataset.group) }));
  check('review: home page shows "Daily review (N due)"', /^Daily review \(\d+ due\)$/.test(home.daily), home.daily);
  check('review: a Review link on each group with met items, none on the others', home.groups.length >= 2 && home.groups.length <= 4, JSON.stringify(home.groups));
  if (t.shots) await page.screenshot({ path: `${t.shots}/review-home.png` });

  await page.click('#daily-review');
  await page.waitForFunction(() => window.groundSchool.state.review && window.groundSchool.state.prompt);
  const plan = await page.evaluate(() => { const r = window.groundSchool.state.review; return { scope: r.scope.kind, plan: r.plan.map((e) => e.course + ':' + e.id) }; });
  const met = await page.evaluate(() => Object.keys(window.groundSchool.state.allCards));
  check('review: scope everything, 15-20 questions', plan.scope === 'all' && plan.plan.length >= 15 && plan.plan.length <= 20, JSON.stringify(plan).slice(0, 200));
  check('review: only items already met', plan.plan.every((k) => met.includes(k)));
  let run = 0, maxRun = 0, last = '';
  for (const k of plan.plan) { const c = k.split(':')[0]; run = c === last ? run + 1 : 1; last = c; maxRun = Math.max(maxRun, run); }
  check('review: interleaved, no two in a row from one course', maxRun === 1, plan.plan.map((k) => k[0]).join(''));

  await page.evaluate(() => document.activeElement?.blur());
  await page.click('#play');
  await page.evaluate(() => document.activeElement?.blur());
  const before = await page.evaluate(() => JSON.stringify(window.groundSchool.state.allCards));
  const problems = [];
  const coursesSeen = new Set();
  let answered = 0, fitBad = '';
  for (let i = 0; i < 25; i++) {
    const ok = await page.waitForFunction(() => { const s = window.groundSchool.state; return s.roundCard || (s.prompt && !s.answered && s.flow !== 'intro'); }, null, { timeout: 15000 }).then(() => true, () => false);
    if (!ok) { problems.push('stuck at ' + i); break; }
    const st = await page.evaluate(() => {
      const s = window.groundSchool.state;
      return { card: s.roundCard, flow: s.flow, course: s.course.id, title: document.getElementById('course-title').textContent, courseTitle: s.course.title,
        items: s.prompt.items, metAll: s.prompt.items.every((id) => s.allCards[`${s.course.id}:${id}`]), masked: document.getElementById('grid').classList.contains('masked'),
        badge: document.getElementById('review-badge').textContent, serial: s.serial };
    });
    if (st.card) break;
    coursesSeen.add(st.course);
    if (!st.metAll) problems.push(`${st.course}:${st.items} not met`);
    if (st.title !== st.courseTitle) problems.push(`header ${st.title} for ${st.course}`);
    if (!st.masked) problems.push(`grid not masked at ${i}`);
    if (!/^Review \d+\/\d+$/.test(st.badge)) problems.push(`badge "${st.badge}"`);
    if (i === 2) {
      const f = await fits(page);
      if (!f.ok) fitBad += ' 1280 ' + JSON.stringify(f);
      if (t.shots) await page.screenshot({ path: `${t.shots}/review-question-1280.png` });
      await page.setViewportSize({ width: 1440, height: 760 });
      const g = await fits(page);
      if (!g.ok) fitBad += ' 1440 ' + JSON.stringify(g);
      await page.setViewportSize({ width: 1280, height: 700 });
    }
    const a = await answerRight(page);
    if (a.skipped) { problems.push('cannot answer flow ' + a.flow); break; }
    answered += 1;
    await page.waitForFunction((n) => window.groundSchool.state.serial > n, st.serial, { timeout: 15000 }).catch(() => problems.push('no advance at ' + i));
  }
  check('review: every question asks met items in its own course view, grid masked', problems.length === 0, problems.slice(0, 6).join(' | '));
  check('review: questions come from several courses', coursesSeen.size >= 2, [...coursesSeen].join(','));
  check('review: no scrolling at 1280x700 and 1440x760', !fitBad, fitBad);
  const done = await page.evaluate(() => ({ card: window.groundSchool.state.roundCard, title: document.getElementById('round-title').textContent, line: document.getElementById('round-line').textContent, after: JSON.stringify(window.groundSchool.state.allCards) }));
  check('review: ends on a "Review done" card after the whole session', done.card === 'review-done' && answered === plan.plan.length, `${done.card} ${answered}/${plan.plan.length} ${done.line}`);
  check('review: answers update the same per-item boxes', done.after !== before);
  if (t.shots) await page.screenshot({ path: `${t.shots}/review-done-1280.png` });
  check('review: the done card fits 1280x700', (await fits(page)).ok);
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => window.groundSchool.state.review && !window.groundSchool.state.roundCard);
  check('review: Enter starts another review', true);
  await page.evaluate(() => { location.hash = '#'; });
  await page.waitForFunction(() => window.groundSchool.state.view === 'landing' && !window.groundSchool.state.review);
  check('review: leaving ends the session', true);

  // One course: the Review button in the course header.
  await selectCourse(page, 'airport');
  await page.waitForSelector('#course-review:not([hidden])');
  await page.click('#course-review');
  await page.waitForFunction(() => window.groundSchool.state.review?.scope.kind === 'course');
  const one = await page.evaluate(() => window.groundSchool.state.review.plan.map((e) => e.course));
  check('review: the course Review button reviews only that course', one.length > 0 && one.every((c) => c === 'airport'), one.join(','));
  // One group: from the home page.
  await page.evaluate(() => { location.hash = '#'; });
  await page.waitForSelector('#landing-view:not([hidden]) .group-review');
  const slug = await page.evaluate(() => document.querySelector('.group-review').dataset.group);
  await page.click(`.group-review[data-group="${slug}"]`);
  await page.waitForFunction(() => window.groundSchool.state.review?.scope.kind === 'group');
  const grp = await page.evaluate(() => window.groundSchool.state.review.scope.id);
  check('review: a group Review link reviews that group', grp === slug, grp + ' ' + slug);
  // Nothing met in a scope: a clear card, nothing asked.
  await page.evaluate(() => { location.hash = '#/review/course/weight'; });
  await page.waitForFunction(() => window.groundSchool.state.roundCard === 'review-empty');
  check('review: nothing met yet -> "Nothing to review yet"', (await page.textContent('#round-title')) === 'Nothing to review yet');
  check('review: no page errors', page.errors.length === 0, page.errors.join(' | '));
  await pretestChecks(t);
}

// ---- 3. guess before the lesson: every course's pretest cards
async function pretestChecks(t) {
  const { check } = t;
  const page = await t.newPage({ viewport: { width: 1280, height: 700 } }, { clock: false });
  await page.goto(t.base + '#parts');
  await appReady(page);
  const list = await page.evaluate(() => {
    const out = [];
    for (const id of window.groundSchool.courseIds) {
      window.groundSchool.selectCourse(id);
      const c = window.groundSchool.state.course;
      for (const it of c.items) if (c.intro?.(it.id)?.pretest) out.push({ course: id, item: it.id });
    }
    return out;
  });
  check(`pretest: found pretest cards (${list.length})`, list.length >= 6, JSON.stringify(list));
  await page.evaluate(() => { document.activeElement?.blur(); });
  const problems = [];
  let shot = false;
  for (const { course, item } of list) {
    await selectCourse(page, course);
    // Everything met except this item, then ask for prompts on its level until its intro comes up.
    const got = await page.evaluate(({ item }) => {
      const gs = window.groundSchool, s = gs.state, c = s.course;
      for (const it of c.items) {
        const k = `${c.id}:${it.id}`;
        if (it.id === item) { delete s.cards[it.id]; delete s.allCards[k]; continue; }
        s.cards[it.id] = s.allCards[k] = { id: it.id, box: 3, due: Date.now() + 864e5, seen: 4, right: 4, wrong: 0, lapses: 0, introducedAt: 1 };
      }
      const lv = c.levels.find((l) => (c.pools?.[l.pool] || []).includes(item));
      const sel = document.getElementById('level');
      sel.value = lv ? lv.id : 'auto';
      for (let i = 0; i < 40; i++) {
        sel.dispatchEvent(new Event('change'));
        if (s.prompt?.items[0] === item && (s.flow === 'pretest' || s.flow === 'intro')) return s.flow;
      }
      return 'never: ' + s.flow + ' ' + s.prompt?.items;
    }, { item });
    if (got !== 'pretest') { problems.push(`${course}:${item} flow ${got}`); continue; }
    if (!(await page.evaluate(() => window.groundSchool.state.started))) await page.click('#play');
    await page.evaluate(() => document.activeElement?.blur()); // opening a course focuses Play: Enter would pause
    if (await page.evaluate(() => window.groundSchool.state.paused)) await page.keyboard.press('Escape');
    const okFlow = await page.waitForFunction(() => window.groundSchool.state.flow === 'pretest', null, { timeout: 5000 }).then(() => true, () => false);
    if (!okFlow) { problems.push(`${course}:${item} after Start: ${await page.evaluate(() => window.groundSchool.state.flow + ' ' + window.groundSchool.state.prompt?.items)}`); continue; }
    const v = await page.evaluate(() => ({
      kind: document.getElementById('prompt-kind').textContent, n: document.querySelectorAll('#choice-area:not([hidden]) button').length,
      masked: document.getElementById('grid').classList.contains('masked'), keys: document.getElementById('keys-line').textContent
    }));
    if (v.kind !== 'Guess first' || v.n < 2 || !v.masked || !/Not scored/.test(v.keys)) problems.push(`${course}:${item} ${JSON.stringify(v)}`);
    for (const [w, h] of [[1280, 700], [1440, 760]]) {
      await page.setViewportSize({ width: w, height: h });
      const f = await fits(page);
      if (!f.ok) problems.push(`${course}:${item} pretest scrolls at ${w}x${h} ${JSON.stringify(f)}`);
    }
    await page.setViewportSize({ width: 1280, height: 700 });
    if (!shot && t.shots) await page.screenshot({ path: `${t.shots}/pretest-question-1280.png` });
    await page.keyboard.press('2');
    const toIntro = await page.waitForFunction(() => window.groundSchool.state.flow === 'intro', null, { timeout: 5000 }).then(() => true, () => false);
    if (!toIntro) { problems.push(`${course}:${item} key 2 did nothing: ${await page.evaluate(() => { const s = window.groundSchool.state; return JSON.stringify({ flow: s.flow, started: s.started, paused: s.paused, view: s.view, focus: document.activeElement?.id || document.activeElement?.tagName }); })}`); continue; }
    const after = await page.evaluate((item) => ({ card: window.groundSchool.state.cards[item] || null, result: document.getElementById('pretest-result')?.textContent || '' }), item);
    if (after.card) problems.push(`${course}:${item} the guess touched the card ${JSON.stringify(after.card)}`);
    if (!/Not scored/.test(after.result)) problems.push(`${course}:${item} no guess line: "${after.result}"`);
    for (const [w, h] of [[1280, 700], [1440, 760]]) {
      await page.setViewportSize({ width: w, height: h });
      const f = await fits(page);
      if (!f.ok) problems.push(`${course}:${item} intro after guess scrolls at ${w}x${h} ${JSON.stringify(f)}`);
    }
    await page.setViewportSize({ width: 1280, height: 700 });
    if (!shot && t.shots) { await page.screenshot({ path: `${t.shots}/pretest-intro-1280.png` }); shot = true; }
    await page.keyboard.press('Enter');
    await page.waitForFunction((item) => window.groundSchool.state.cards[item]?.introducedAt, item, { timeout: 5000 }).catch(() => {});
    const card = await page.evaluate((item) => window.groundSchool.state.cards[item] || null, item);
    if (!card || card.box !== 0 || card.wrong || card.seen) problems.push(`${course}:${item} after Got it: ${JSON.stringify(card)}`);
  }
  check('pretest: each card shows "Guess first" with options, grid hidden, fits 1280x700 and 1440x760', problems.length === 0, problems.slice(0, 6).join(' | '));
  // Enter = no idea: straight to the lesson.
  check('pretest: no page errors', page.errors.length === 0, page.errors.join(' | '));
  await examChecks(t);
}

/** Answer the open test question, right or wrong on purpose. */
async function answerExam(page, right) {
  const st = await page.evaluate(() => {
    const s = window.groundSchool.state, p = s.prompt;
    const n = p.answer?.type === 'choose' ? p.answer.options.length : (s.choices || []).length;
    return { flow: s.flow, item: p.items[0], text: p.text, solution: p.solution, keys: p.solutionKeys, serial: s.serial, n,
      other: p.answer?.type === 'keys' ? (p.answer.choices || []).filter((c) => c && c.id !== p.solution).map((c) => (c.keys || [c.key])[0])[0] : null };
  });
  if (right) return answerRight(page);
  if (st.flow === 'choose') await page.keyboard.press(String(((Number(st.solution) + 1) % Math.max(2, st.n)) + 1));
  else if (st.flow === 'quick') await page.keyboard.press(String(st.item).toLowerCase() === 'z' ? 'y' : 'z');
  else if (st.flow === 'key') await page.keyboard.press(String(st.solution).toLowerCase() === 'z' ? 'y' : 'z');
  else if (st.flow === 'keys') await page.keyboard.press(st.other || 'Enter');
  else if (st.flow === 'typed') { await page.waitForFunction(() => document.activeElement.id === 'answer'); await page.keyboard.type('qqq'); await page.keyboard.press('Enter'); }
  else return { ...st, skipped: true };
  return st;
}

// ---- 4. group quiz and practice written test
async function examChecks(t) {
  const { check } = t;
  const page = await t.newPage({ viewport: { width: 1280, height: 700 } }, { clock: false });
  await page.goto(t.base);
  await appReady(page);
  const home = await page.evaluate(() => ({
    quizzes: [...document.querySelectorAll('.group-test')].map((a) => a.dataset.group),
    written: document.querySelector('.landing-exam[data-exam="written"]')?.getAttribute('href') || ''
  }));
  check('exam: a Quiz link on every group with a released course, saucer included', home.quizzes.length >= 8 && home.quizzes.includes('saucer'), JSON.stringify(home.quizzes));
  check('exam: home page links the Practice written test', home.written === '#/exam/written', home.written);

  await page.click('.group-test[data-group="airports"]');
  await page.waitForFunction(() => window.groundSchool.state.roundCard === 'exam-start');
  const start = await page.evaluate(() => ({ title: document.getElementById('round-title').textContent, btn: document.getElementById('round-continue').textContent, plan: window.groundSchool.state.exam.plan }));
  check('exam: start card names the group quiz and waits for Start', /^Group quiz: /.test(start.title) && /Start the test/.test(start.btn), JSON.stringify(start.title));
  check('exam: group quiz has 20 questions from the group\'s courses', start.plan.length === 20 && new Set(start.plan.map((e) => e.course)).size >= 2, start.plan.map((e) => e.course).join(','));
  check('exam: the start card fits 1280x700', (await fits(page)).ok);
  if (t.shots) await page.screenshot({ path: `${t.shots}/quiz-start-1280.png` });
  const cardsBefore = await page.evaluate(() => JSON.stringify(window.groundSchool.state.allCards));
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => window.groundSchool.state.exam?.begun && window.groundSchool.state.prompt && !window.groundSchool.state.roundCard);
  const problems = [];
  let wrong = 0, n = 0, fitBad = '';
  for (let i = 0; i < 30; i++) {
    const ok = await page.waitForFunction(() => { const s = window.groundSchool.state; return s.view === 'exam' || (s.exam && s.prompt && !s.answered && s.flow !== 'intro' && !s.roundCard); }, null, { timeout: 15000 }).then(() => true, () => false);
    if (!ok) { problems.push('stuck at ' + i); break; }
    const v = await page.evaluate(() => {
      const s = window.groundSchool.state;
      return { view: s.view, flow: s.flow, panel: document.getElementById('exam-progress').textContent, panelShown: getComputedStyle(document.getElementById('exam-panel')).display !== 'none', grid: getComputedStyle(document.getElementById('grid')).display, serial: s.serial };
    });
    if (v.view === 'exam') break;
    if (!/^Question \d+ of 20$/.test(v.panel) || !v.panelShown) problems.push(`panel "${v.panel}" ${v.panelShown}`);
    if (i === 0) {
      await page.keyboard.press('?');
      if ((await page.evaluate(() => window.groundSchool.state.view)) !== 'drill' || (await page.evaluate(() => window.groundSchool.state.revealed))) problems.push('? opened help or revealed during the test');
      for (const [w, h] of [[1280, 700], [1440, 760]]) { await page.setViewportSize({ width: w, height: h }); const f = await fits(page); if (!f.ok) fitBad += ` ${w}x${h} ${JSON.stringify(f)}`; }
      await page.setViewportSize({ width: 1280, height: 700 });
      if (t.shots) await page.screenshot({ path: `${t.shots}/quiz-question-1280.png` });
    }
    const right = i % 3 !== 0;   // every third on purpose wrong
    const a = await answerExam(page, right);
    if (a.skipped) { problems.push('cannot answer flow ' + a.flow); break; }
    n += 1;
    if (!right) wrong += 1;
    // Nothing is shown about right or wrong.
    const shown = await page.evaluate(() => ({ fb: document.getElementById('feedback').textContent.trim(), marks: document.querySelectorAll('#choice-area .right, #choice-area .wrong, #choice-area .hint').length, hint: document.getElementById('prompt-hint').textContent }));
    if (shown.fb || shown.marks) problems.push(`feedback shown at ${i}: ${JSON.stringify(shown)}`);
    await page.waitForFunction((s) => window.groundSchool.state.serial > s || window.groundSchool.state.view === 'exam', v.serial, { timeout: 15000 }).catch(() => problems.push('no advance at ' + i));
  }
  check('exam: every question untimed, no feedback, no cheat sheet, panel counts', problems.length === 0, problems.slice(0, 6).join(' | '));
  check('exam: questions fit 1280x700 and 1440x760', !fitBad, fitBad);
  await page.waitForSelector('#exam-view:not([hidden]) #exam-score');
  const res = await page.evaluate(() => ({
    percent: Number(document.getElementById('exam-score').dataset.percent), pass: document.getElementById('exam-score').dataset.pass,
    misses: document.querySelectorAll('#exam-misses .exam-miss').length, missText: document.querySelector('#exam-misses .exam-miss')?.textContent || '',
    areas: [...document.querySelectorAll('#exam-areas .exam-area')].map((li) => li.dataset.group + ':' + li.querySelector('.exam-count').textContent),
    hist: window.groundSchool.state.settings.examHistory?.[0], cards: JSON.stringify(window.groundSchool.state.allCards)
  }));
  const expect = Math.floor((n - wrong) / n * 100);
  check('exam: scored at the end, 70% to pass', res.percent === expect && res.pass === String(expect >= 70), `${res.percent} vs ${expect} pass ${res.pass}`);
  check('exam: one entry per miss with your answer and the answer', res.misses === wrong && /Your answer: .+ · Answer: .+/.test(res.missText), `${res.misses}/${wrong} ${res.missText.slice(0, 120)}`);
  check('exam: misses grouped by subject area (group and course names)', res.areas.length >= 1 && res.areas.some((a) => /missed \d+ of \d+/.test(a)), res.areas.join(' | '));
  check('exam: result kept in this browser', res.hist && res.hist.key === 'quiz:airports' && res.hist.percent === res.percent, JSON.stringify(res.hist));
  check('exam: the test did not change any card', res.cards === cardsBefore);
  if (t.shots) await page.screenshot({ path: `${t.shots}/quiz-result-1280.png`, fullPage: true });
  await page.click('#exam-send');
  await page.waitForFunction(() => location.hash === '#/review/misses' && window.groundSchool.state.review);
  const rv = await page.evaluate(() => ({ scope: window.groundSchool.state.review.scope.kind, n: window.groundSchool.state.review.plan.length }));
  check('exam: "Send misses to review" starts a review of exactly the misses', rv.scope === 'list' && rv.n === wrong, JSON.stringify(rv));

  // Practice written: 60 from real courses, the real format shown as information only.
  await page.evaluate(() => { location.hash = '#/exam/written'; });
  await page.waitForFunction(() => window.groundSchool.state.roundCard === 'exam-start' && window.groundSchool.state.exam?.test.id === 'written');
  check('exam: the side panel on a new start card counts that test, not the last one', (await page.textContent('#exam-progress')) === '60 questions', await page.textContent('#exam-progress'));
  const w = await page.evaluate(() => ({ title: document.getElementById('round-title').textContent, info: document.getElementById('exam-start-info')?.textContent || '', plan: window.groundSchool.state.exam.plan.map((e) => e.course), fiction: window.groundSchool.courseIds }));
  check('exam: Practice written has 60 questions, none from the made-up course or the practice course itself', w.plan.length === 60 && !w.plan.includes('saucer') && !w.plan.includes('practice'), `${w.plan.length} ${w.plan.includes('saucer')} ${w.plan.includes('practice')}`);
  check('exam: shows the real test\'s format as information (60 questions, 2 hours, 70%), no clock', /60 questions/.test(w.info) && /2 hours/.test(w.info) && /no clock/i.test(w.info), w.info);
  const cov = await page.textContent('#exam-start-coverage').catch(() => '');
  check('exam: the written start card says which test subjects are not on it yet', /^Not on it yet \(coming soon\): .+overstates/.test(cov), cov);
  check('exam: the written start card fits 1280x700', (await fits(page)).ok);
  for (const [vw, vh] of [[1440, 760]]) { await page.setViewportSize({ width: vw, height: vh }); check(`exam: the written start card fits ${vw}x${vh}`, (await fits(page)).ok); }
  await page.setViewportSize({ width: 1280, height: 700 });
  if (t.shots) await page.screenshot({ path: `${t.shots}/written-start-1280.png` });
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => !window.groundSchool.state.exam && window.groundSchool.state.view === 'landing');
  check('exam: Esc on the start card leaves without a result', true);
  // The bonus group's quiz says it is made up.
  await page.click('.group-test[data-group="saucer"]');
  await page.waitForFunction(() => window.groundSchool.state.roundCard === 'exam-start' && window.groundSchool.state.exam?.test.id === 'saucer');
  check('exam: the saucer quiz is labeled made-up', /made-up/i.test(await page.textContent('#round-title')), await page.textContent('#round-title'));
  // A group page in the catalog links its quiz.
  await page.evaluate(() => { location.hash = '#/catalog/group/weather'; });
  await page.waitForSelector('#catalog-view:not([hidden]) #group-quiz');
  check('exam: the catalog group page links its Group quiz', (await page.getAttribute('#group-quiz', 'href')) === '#/quiz/weather');
  check('exam: no page errors', page.errors.length === 0, page.errors.join(' | '));
}

const document_masked = (t) => /^\?\s*$/.test(t.trim());

/** A fresh question (not an intro) in the open course; the asked items' tiles and the answer words. */
async function openQuestion(page) {
  for (let i = 0; i < 6; i++) {
    await page.evaluate(() => { const l = document.getElementById('level'); l.value = 'auto'; l.dispatchEvent(new Event('change')); });
    const q = await page.evaluate(() => {
      const s = window.groundSchool.state;
      const p = s.prompt;
      if (!p || s.flow === 'intro' || s.answered || s.revealed || s.roundCard) return null;
      const c = s.course;
      const opts = p.answer?.type === 'choose' ? p.answer.options || [] : p.answer?.type === 'keys' ? (p.answer.choices || []).filter(Boolean) : [];
      const right = p.answer?.type === 'choose' ? opts[Number(p.solution)] : p.answer?.type === 'keys' ? opts.find((o) => o.id === p.solution) : null;
      const labels = [];
      const tiles = p.items.map((id) => {
        const item = c.itemById(id) || {};
        const lab = c.gridLabel ? c.gridLabel(item) : { big: item.id, small: c.spokenWord ? c.spokenWord(item.token) : '' };
        labels.push(item.label, item.title, lab.big, lab.small);
        const el = document.querySelector(`#grid .cell[data-id="${CSS.escape(id)}"]`);
        return { id, text: el ? el.textContent : '' };
      });
      return { text: p.text == null ? null : String(p.text), right: right ? String(right.label) : null, labels, tiles };
    });
    if (q) return q;
  }
  return null;
}

export default run;
standalone(import.meta, run);
