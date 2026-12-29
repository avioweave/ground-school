// Learning-method upgrades: longer review gaps (refresh dates on mastered
// courses, boxes 6-7 in the grid), and the mastery grid never answering the
// open question (every registered course).
//
//   npm run test:framework
//   node test/learning-browser.mjs [base-url|local] [shots]
import { suite, standalone, appReady, selectCourse, meetAll } from './lib/harness.mjs';
import { hasAnswer } from './leak-rule.mjs';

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

  // ---- the grid never answers the open question (every course)
  const ids = await page.evaluate(() => window.groundSchool.courseIds);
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
});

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
