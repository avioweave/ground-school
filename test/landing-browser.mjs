// Landing page: the course catalog shown first at the bare URL.
//   npm run test:framework
//   node test/landing-browser.mjs [base-url|local] [screenshot-dir]
// Checks: one card per curriculum row in order; every released card opens its
// course (mouse and keyboard) and "Courses" / Back returns; planned cards are
// aria-disabled and do nothing; images load at their 2:1 size; nothing is wider
// than the screen at 390, 1280 and 1440; the course view still fits 1280x700
// and 1440x760 with the Courses link in the header; drill keys do nothing on the
// landing page; the mastered count shows. The landing page itself may scroll.
import { readdirSync } from 'node:fs';
import { CURRICULUM, FUTURE_IDEAS, GROUPS, landingSections } from '../src/courses/curriculum.js';
import { COURSES } from '../src/courses/index.js';
import { suite, standalone, appReady } from './lib/harness.mjs';

const run = suite('landing', async (t) => {
const { base, shots, check, sleep } = t;

const HOME = landingSections(COURSES);
// Cards by category (group order), released first within a group, then coming soon.
const expected = HOME.groups.flatMap((g) => g.cards).map((c) => ({ id: c.id, released: c.released, art: !!c.art, group: c.groupSlug }));
const SIZES = [{ width: 1440, height: 760 }, { width: 1280, height: 700 }, { width: 390, height: 844 }];

const view = (page) => page.evaluate(() => ({ view: window.groundSchool.state.view, course: window.groundSchool.state.course.id, hash: location.hash }));
const tooWide = (page) => page.evaluate(() => {
  const out = [];
  for (const el of document.querySelectorAll('#landing-view, #landing-view *, .foot, .foot *')) {
    const r = el.getBoundingClientRect();
    if (r.width && r.height && (r.right > innerWidth + 1 || r.left < -1)) out.push(`${el.tagName.toLowerCase()}.${el.className}`.slice(0, 50));
  }
  return { docW: document.documentElement.scrollWidth, iw: innerWidth, out: out.slice(0, 5) };
});
const fits = (page) => page.evaluate(() => ({ h: document.documentElement.scrollHeight, ih: innerHeight, w: document.documentElement.scrollWidth, iw: innerWidth }));

  const ctx = await t.newContext({ viewport: SIZES[0], deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(base);
  await appReady(page);

  // ---- first view
  check('bare URL opens the landing page', (await view(page)).view === 'landing' && await page.isVisible('#landing-view'));
  check('course header, settings and drill hidden on the landing page',
    !(await page.isVisible('header.top')) && !(await page.isVisible('.settings')) && !(await page.isVisible('#drill-view')));
  check('landing title and intro', (await page.textContent('#landing-title')).trim() === 'AvioWeave Ground School' &&
    (await page.textContent('.landing-intro')).trim().length > 20);
  const meta = await page.evaluate(() => ({ title: document.title, og: document.querySelector('meta[property="og:image"]')?.content,
    tw: document.querySelector('meta[name="twitter:image"]')?.content }));
  check('page title and og:image / twitter:image kept', meta.title === 'AvioWeave Ground School' &&
    /docs\/social-preview\.jpg$/.test(meta.og) && /docs\/social-preview\.jpg$/.test(meta.tw), JSON.stringify(meta));

  // ---- cards match the curriculum
  const cards = await page.$$eval('#course-cards .course-card', (els) => els.map((e) => ({
    id: e.dataset.course, tag: e.tagName.toLowerCase(), href: e.getAttribute('href'), disabled: e.getAttribute('aria-disabled'),
    title: e.querySelector('h3')?.textContent, group: e.closest('.home-group')?.dataset.group, status: e.querySelector('.cc-status')?.textContent, img: !!e.querySelector('img'),
    placeholder: !!e.querySelector('.cc-placeholder'), tab: e.tabIndex })));
  check(`one card per curriculum row, by category, released first (${cards.length})`, cards.length === expected.length && cards.length === CURRICULUM.length + COURSES.filter((c) => c.fiction).length &&
    cards.every((c, i) => c.id === expected[i].id && c.group === expected[i].group), cards.map((c) => c.id).join());
  const heads = await page.$$eval('#course-cards .home-group', (els) => els.map((e) => [e.dataset.group, e.querySelector('h2 a').textContent, e.querySelector('h2 a').getAttribute('href')]));
  check(`category headings in group order, each linking to its group page (${heads.length})`, heads.length === HOME.groups.length &&
    heads.every(([slug, t, href], i) => slug === HOME.groups[i].slug && t === GROUPS.find((g) => g.slug === slug).title && href === '#/catalog/group/' + slug) &&
    heads.map((h) => GROUPS.findIndex((g) => g.slug === h[0])).every((n, i, a) => !i || n > a[i - 1]));
  check('within a category, released cards come before coming soon', HOME.groups.every((g) => {
    const r = cards.filter((c) => c.group === g.slug).map((c) => c.tag === 'a');
    return r.every((x, i) => !i || r[i - 1] || !x);
  }));
  // ---- being considered: small lazy thumbnails, title, one line, notes link; by category; bonus last
  const ideas = await page.$$eval('#considering-list .idea-group', (gs) => gs.map((g) => ({ slug: g.dataset.group, title: g.querySelector('h3').textContent,
    rows: [...g.querySelectorAll('.idea-row')].map((r) => { const img = r.querySelector('img');
      return { id: r.dataset.course, href: r.getAttribute('href'), title: r.querySelector('b')?.textContent, line: r.querySelector('.idea-text span')?.textContent,
        lazy: img?.loading, w: img?.getAttribute('width'), h: img?.getAttribute('height'), ph: !!r.querySelector('.cat-ph'), img: !!img }; }) })));
  const wantIdeas = HOME.considering;
  check(`"Being considered" lists every considering idea by category (${ideas.reduce((n, g) => n + g.rows.length, 0)} in ${ideas.length} groups)`,
    ideas.map((g) => g.slug).join() === wantIdeas.map((g) => g.slug).join() &&
    ideas.every((g, i) => g.rows.map((r) => r.id).join() === wantIdeas[i].ideas.map((x) => x.id).join() && g.title === wantIdeas[i].title));
  check('considering rows: 160x80 lazy thumbnail (or placeholder), title, one line, notes link', ideas.every((g, i) => g.rows.every((r, k) => {
    const x = wantIdeas[i].ideas[k];
    return r.href === '#/catalog/' + r.id && r.title === x.title && r.line === x.summary && (x.art ? r.img && r.lazy === 'lazy' && r.w === '160' && r.h === '80' : r.ph);
  })));
  check('the made-up bonus ideas come last, under "Made-up fun"', ideas.at(-1)?.slug === 'saucer' && ideas.at(-1).title === 'Made-up fun' &&
    ideas.slice(0, -1).every((g) => g.slug !== 'saucer'));
  const released = cards.filter((c) => c.tag === 'a');
  const planned = cards.filter((c) => c.tag !== 'a');
  check(`released cards are the registered courses (${released.length})`,
    released.map((c) => c.id).sort().join() === COURSES.map((c) => c.id).sort().join());
  check('released cards are links with an href, title, progress line', released.every((c) => c.href === '#' + c.id && c.title && c.disabled === null && /(Not started|Learning|Learned|Practiced|Mastered) \d+%/.test(c.status)), released.map((c) => c.status).join(' | '));
  check(`planned cards: aria-disabled, no href, not focusable, "Coming soon" (${planned.length})`,
    planned.length > 0 && planned.every((c) => c.disabled === 'true' && c.href === null && c.tab < 0 && /coming soon/i.test(c.status)));
  check('art or a placeholder on every card, as the curriculum says',
    cards.every((c, i) => (expected[i].art ? c.img && !c.placeholder : c.placeholder && !c.img)));

  // ---- images
  await page.evaluate(() => Promise.all([...document.querySelectorAll('#course-cards img')].map((i) => i.decode().catch(() => {}))));
  const imgs = await page.$$eval('#course-cards img', (els) => els.map((i) => {
    const r = i.getBoundingClientRect();
    return { id: i.closest('.course-card').dataset.course, nw: i.naturalWidth, w: i.getAttribute('width'), h: i.getAttribute('height'),
      srcset: i.getAttribute('srcset'), ratio: r.width / r.height, filter: getComputedStyle(i).filter, planned: !!i.closest('.planned') };
  }));
  const bad = imgs.filter((i) => !(i.nw > 0));
  check(`every course image loads (naturalWidth > 0, ${imgs.length})`, imgs.length > 0 && !bad.length, bad.map((i) => i.id).join());
  check('images set width, height and srcset (no layout shift) and render 2:1',
    imgs.every((i) => i.w === '1280' && i.h === '640' && /640w/.test(i.srcset) && /1280w/.test(i.srcset) && Math.abs(i.ratio - 2) < 0.02),
    JSON.stringify(imgs.find((i) => !(Math.abs(i.ratio - 2) < 0.02)) || ''));
  check('planned art is gray (grayscale filter)', imgs.filter((i) => i.planned).every((i) => /grayscale/.test(i.filter)));
  check(`one loaded image per card with art (${imgs.length} of ${cards.length} cards)`, imgs.length === expected.filter((c) => c.art).length);
  const known = new Set([...CURRICULUM, ...FUTURE_IDEAS].map((r) => r.id).concat(GROUPS.map((g) => 'group-' + g.slug)));
  const files = ['640', '1280'].flatMap((d) => readdirSync(new URL(`../assets/courses/${d}/`, import.meta.url)).map((f) => `${d}/${f}`));
  const stray = files.filter((f) => !known.has(f.split('/')[1].replace(/\.webp$/, '')));
  check(`every image file belongs to a known course id or group cover (${files.length} files)`, files.length > 0 && !stray.length, stray.join());
  check('future ideas have no card (a released made-up course has one, in its bonus group)', !cards.some((c) => FUTURE_IDEAS.some((f) => f.id === c.id) && !COURSES.some((k) => k.id === c.id && k.fiction)));
  const bonusHome = await page.$$eval('#course-cards .home-group.bonus', (gs) => gs.map((g) => ({ slug: g.dataset.group, note: g.querySelector('.idea-fiction')?.textContent || '', ids: [...g.querySelectorAll('.course-card')].map((c) => c.dataset.course) })));
  const fictionIds = COURSES.filter((c) => c.fiction).map((c) => c.id);
  check('released made-up courses sit in a dashed bonus group that says it is made up', fictionIds.length ? bonusHome.length === 1 && bonusHome[0].slug === 'saucer' && /made-up/i.test(bonusHome[0].note) && fictionIds.every((id) => bonusHome[0].ids.includes(id)) : !bonusHome.length, JSON.stringify(bonusHome));
  const ph = await page.$$eval('.cc-placeholder', (els) => els.map((e) => { const r = e.getBoundingClientRect(); return r.width / r.height; }));
  check('placeholders are 2:1', ph.every((r) => Math.abs(r - 2) < 0.02), ph.join());

  // ---- widths
  for (const size of SIZES) {
    await page.setViewportSize(size);
    await page.waitForTimeout(150);
    const w = await tooWide(page);
    check(`${size.width}x${size.height} landing: nothing wider than the screen`, w.docW <= w.iw && !w.out.length, JSON.stringify(w));
    const cols = await page.$$eval('#course-cards .home-group:not(.bonus) li', (li) => new Set(li.map((l) => Math.round(l.getBoundingClientRect().left))).size);
    const want = size.width <= 580 ? 1 : size.width <= 920 ? 2 : 3;
    check(`${size.width} wide: ${want} column(s)`, cols === want, String(cols));
    if (shots) await page.screenshot({ path: `${shots}/landing-${size.width}x${size.height}.png`, fullPage: size.width < 600 });
  }
  await page.setViewportSize(SIZES[0]);

  // ---- drill keys do nothing here
  await page.keyboard.press('Space');
  await page.keyboard.press('a');
  check('Space and letter keys do not start the drill on the landing page', !(await page.evaluate(() => window.groundSchool.state.started)) && (await view(page)).view === 'landing');

  // ---- planned cards do nothing
  // Playwright refuses to click aria-disabled elements; force the click to prove it does nothing.
  for (const c of planned) await page.click(`.course-card[data-course="${c.id}"]`, { force: true });
  const after = await view(page);
  check('clicking planned cards keeps the landing page', after.view === 'landing' && after.hash === '', JSON.stringify(after));

  // ---- every released card opens its course. A course that wraps a pack exam (course.exam, e.g.
  // "practice") redirects into src/exam.js instead of a drill: its own course.browser.mjs suite
  // proves that redirect; it is skipped here so the strict course-id match doesn't fail.
  const opened = [];
  const drillable = released.filter((c) => !COURSES.find((k) => k.id === c.id)?.exam);
  for (const c of drillable) {
    await page.click(`.course-card[data-course="${c.id}"]`);
    await page.waitForFunction((id) => window.groundSchool.state.view === 'drill' && window.groundSchool.state.course.id === id, c.id, { timeout: 4000 }).catch(() => {});
    const v = await view(page);
    const picker = await page.evaluate(() => window.groundSchool.state.course.id);
    const vis = await page.isVisible('#drill-view') && await page.isVisible('header.top') && !(await page.isVisible('#landing-view'));
    if (v.view === 'drill' && v.course === c.id && picker === c.id && v.hash === '#' + c.id && vis) opened.push(c.id);
    if (c.id === released[0].id || c.id === released.at(-1).id) {
      for (const size of SIZES.slice(0, 2)) {
        await page.setViewportSize(size);
        await page.waitForTimeout(120);
        const f = await fits(page);
        const top = await page.$eval('header.top', (h) => h.getBoundingClientRect().height);
        check(`${c.id} ${size.width}x${size.height}: course view does not scroll, header on one line`, f.h <= f.ih && f.w <= f.iw && top < 64, JSON.stringify({ ...f, top }));
        if (shots && c.id === released[0].id) await page.screenshot({ path: `${shots}/landing-course-${size.width}x${size.height}.png` });
      }
      await page.setViewportSize(SIZES[0]);
    }
    await page.click('#courses-link');
    await page.waitForFunction(() => window.groundSchool.state.view === 'landing', null, { timeout: 3000 }).catch(() => {});
  }
  check(`each released card opens its course (${opened.length}/${drillable.length})`, opened.length === drillable.length,
    drillable.map((c) => c.id).filter((id) => !opened.includes(id)).join());
  check('"← Courses" returns to the landing page', (await view(page)).view === 'landing');

  // ---- selectCourse switches courses, the logo goes home, Back works
  await page.click(`.course-card[data-course="${released[0].id}"]`);
  await page.waitForFunction(() => window.groundSchool.state.view === 'drill');
  await page.evaluate((id) => window.groundSchool.selectCourse(id), released[1].id);
  await page.waitForFunction((id) => window.groundSchool.state.course.id === id, released[1].id);
  check('selectCourse switches courses (and the address follows)', (await view(page)).hash === '#' + released[1].id);
  await page.setViewportSize({ width: 1280, height: 700 });
  await sleep(150);
  const head = await page.evaluate(() => {
    const top = document.querySelector('header.top'), img = document.querySelector('#course-art img');
    const rows = new Set([...top.children].filter((e) => e.offsetParent).map((e) => Math.round(e.getBoundingClientRect().top + e.getBoundingClientRect().height / 2) >> 3));
    return { picker: !!document.querySelector('#course'), src: img?.getAttribute('src') || '', title: document.querySelector('#course-title').textContent,
      course: window.groundSchool.state.course.title, rows: rows.size, sh: document.documentElement.scrollHeight, ih: innerHeight };
  });
  check('header: no course drop-down; the course art (640) and title on one line at 1280x700, no scroll',
    !head.picker && head.src.endsWith(`640/${released[1].id}.webp`) && head.title === head.course && head.rows === 1 && head.sh <= head.ih, JSON.stringify(head));
  await page.setViewportSize(SIZES[0]);
  await page.click('#home-link');
  await page.waitForFunction(() => window.groundSchool.state.view === 'landing', null, { timeout: 3000 }).catch(() => {});
  check('the logo returns to the landing page', (await view(page)).view === 'landing');
  await page.goBack();
  await page.waitForFunction(() => window.groundSchool.state.view === 'drill', null, { timeout: 3000 }).catch(() => {});
  check('browser Back from the landing page reopens the course', (await view(page)).view === 'drill');
  await page.goBack();
  await page.waitForFunction(() => window.groundSchool.state.view === 'landing', null, { timeout: 3000 }).catch(() => {});
  check('browser Back again shows the landing page', (await view(page)).view === 'landing');

  // ---- keyboard: Tab reaches the first card with a visible focus ring, Enter opens it
  await page.evaluate(() => document.activeElement?.blur());
  let focused = null;
  for (let i = 0; i < 6 && focused !== released[0].id; i++) {
    await page.keyboard.press('Tab');
    focused = await page.evaluate(() => document.activeElement?.dataset?.course || null);
  }
  const ring = await page.evaluate(() => { const s = getComputedStyle(document.activeElement); return s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) >= 2; });
  check('Tab reaches the first course card with a visible focus ring', focused === released[0].id && ring, String(focused));
  const tabbable = await page.evaluate(() => [...document.querySelectorAll('.course-card.planned')].every((e) => e.tabIndex < 0 && !e.querySelector('a, button, [tabindex]')));
  check('planned cards contain nothing focusable', tabbable);
  await page.keyboard.press('Enter');
  await page.waitForFunction((id) => window.groundSchool.state.view === 'drill' && window.groundSchool.state.course.id === id, released[0].id, { timeout: 3000 }).catch(() => {});
  check('Enter on a focused card opens the course', (await view(page)).view === 'drill');

  // ---- progress: one mastered item shows on the card
  await page.evaluate(() => {
    const s = window.groundSchool.state;
    const item = s.course.items[0];
    s.allCards[`${s.course.id}:${item.id}`] = { id: item.id, box: 5, due: 0, seen: 9, right: 9, wrong: 0, lapses: 0, streak: 9, avgMs: 800, last: 0, introducedAt: 1 };
  });
  await page.click('#courses-link');
  await page.waitForFunction(() => window.groundSchool.state.view === 'landing');
  const status = await page.textContent(`.course-card[data-course="${released[0].id}"] .cc-status`);
  check('the card shows its progress: stage and percent', /^Learning \d+%$/.test(status.trim()) && !/^Learning 0%$/.test(status.trim()), status);

  // ---- a direct course link skips the landing page
  const p2 = await ctx.newPage();
  await p2.goto(base + '#' + released.at(-1).id);
  await appReady(p2);
  const v2 = await view(p2);
  check('a course link (#id) opens that course directly', v2.view === 'drill' && v2.course === released.at(-1).id, JSON.stringify(v2));
  await p2.close();

  const pDev = await ctx.newPage();
  await pDev.goto(base + '?dev&seed=3#_example');
  await appReady(pDev);
  check('header: a placeholder when the course has no art', await pDev.evaluate(() => window.groundSchool.state.course.id === '_example' &&
    document.querySelector('#course-art').classList.contains('placeholder') && !document.querySelector('#course-art img')));
  await pDev.close();
  check('no page errors', errors.length === 0, errors.join(' | '));
  await ctx.close();
});
export default run;
standalone(import.meta, run);
