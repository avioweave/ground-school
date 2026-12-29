// Learning-method upgrades: longer review gaps (refresh dates on mastered
// courses, boxes 6-7 in the grid).
//
//   npm run test:framework
//   node test/learning-browser.mjs [base-url|local] [shots]
import { suite, standalone, appReady } from './lib/harness.mjs';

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
  check('no page errors', page.errors.length === 0, page.errors.join(' | '));
});

export default run;
standalone(import.meta, run);
