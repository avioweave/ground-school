// Browser test for the "practice knowledge test" course: it is a course wrapper around the
// existing practice-written exam engine (src/exam.js + packs/aviation/pack.json "exams"), not a
// drill of its own. It must:
//   - show up released on the landing page and the Course catalog like any other course
//   - open #/exam/written (never a drill) whether reached by its course route (#practice) or
//     a catalog/landing card click
//   - never appear in its own practice-written question pool (no self-sampling)
// The exam UI itself (questions, scoring, areas, history) is exercised by test/learning-browser.mjs
// examChecks(); this suite only proves the course-row wrapper routes into it correctly.
//
//   npm run test:course -- practice
//   node src/courses/practice/course.browser.mjs [base-url|local] [screenshot-dir]
import { suite, standalone, appReady } from '../../../test/lib/harness.mjs';

const run = suite('practice', async (t) => {
  const { base, check } = t;
  const page = await t.newPage({ viewport: { width: 1280, height: 700 } }, { clock: false });
  await page.goto(base);
  await appReady(page);

  // Landing card: released (it is registered in COURSES). Its href is the normal course route
  // (#practice, like any course); clicking it is what src/app.js's courseFromHash redirects into
  // the exam (checked below), so the card itself needs no special-casing.
  const card = await page.evaluate(() => {
    const a = document.querySelector('.course-card[data-course="practice"]');
    return a ? { tag: a.tagName, href: a.getAttribute('href'), planned: a.classList.contains('planned') } : null;
  });
  check('practice: a released (not planned) landing card', !!card && !card.planned && card.tag === 'A', JSON.stringify(card));
  check('practice: the card uses the normal course route (#practice)', card?.href === '#practice', card?.href);

  // Its own course route (#practice, the way every other course opens) redirects into the exam,
  // never into a drill: this is the point of the wrapper (src/app.js courseFromHash).
  await page.evaluate(() => { location.hash = '#practice'; });
  await page.waitForFunction(() => window.groundSchool.state.roundCard === 'exam-start' && window.groundSchool.state.exam?.test.id === 'written', null, { timeout: 10000 });
  check('practice: #practice never loads as a drill course', (await page.evaluate(() => window.groundSchool.state.course.id)) !== 'practice');
  const hash = await page.evaluate(() => location.hash);
  check('practice: the address bar settles on #/exam/written', hash === '#/exam/written', hash);

  // Catalog page: the row shows Released, and its notes-page card opens the same route.
  await page.goto(base + '#/catalog/group/test-prep');
  await appReady(page);
  const cat = await page.evaluate(() => {
    const art = document.querySelector('article[data-course="practice"]');
    if (!art) return null;
    return { status: art.dataset.status, href: art.querySelector('.cat-link')?.getAttribute('href') || '' };
  });
  check('practice: Released in the Course catalog too', cat?.status === 'released', JSON.stringify(cat));
  check('practice: the catalog card also uses the normal course route', cat?.href === '#practice', cat?.href);

  // No self-sampling: the plan for the written test never draws a "practice" question.
  await page.evaluate(() => { location.hash = '#/exam/written'; });
  await page.waitForFunction(() => window.groundSchool.state.roundCard === 'exam-start' && window.groundSchool.state.exam?.test.id === 'written');
  const plan = await page.evaluate(() => window.groundSchool.state.exam.plan.map((e) => e.course));
  check('practice: the written test never samples itself', !plan.includes('practice'), plan.join(','));
  check('practice: the written test is still 60 questions from the released real courses', plan.length === 60, plan.length);

  // Fit (the start card only; the question/score screens are covered by the exam suite above).
  const m = await page.evaluate(() => ({ h: document.documentElement.scrollHeight, ih: innerHeight, w: document.documentElement.scrollWidth, iw: innerWidth }));
  check('practice: the exam start card fits 1280x700 (reached via #practice)', m.h <= m.ih && m.w <= m.iw, JSON.stringify(m));
  if (t.shots) await page.screenshot({ path: `${t.shots}/practice-exam-start-1280.png` });
});

export default run;
if (import.meta.url === `file://${process.argv[1]}`) standalone(import.meta, run);
