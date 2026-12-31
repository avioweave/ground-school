// Course catalog (#/catalog) and notes pages (#/catalog/<id>).
//   node test/catalog-browser.mjs http://127.0.0.1:PORT/ [screenshot-dir]
// CATALOG_SAMPLE=N (default 10) notes pages are opened; CATALOG_SAMPLE=all opens every one.
// Checks: the landing page links to the catalog and shows group names; 17 group
// cards in order (art or collage, released / total, status mix), each group page
// lists its courses, every idea once with its status badge, art dimmed unless released and a
// placeholder without art; the status filter across groups and inside one; every card links to a notes page
// that renders (title, badge, 4-8 bullets, a marker on every fact, working
// related links, sources); released cards open their course and that course
// still fits 1280x700 and 1440x760; the bonus section is last and labeled
// made-up; unknown ids say so; Back works; drill keys do nothing here; nothing
// is wider than the screen at 390, 1280 and 1440 (the catalog may scroll).
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import { IDEAS, STATUS_LABELS, catalogSections, catalogGroups } from '../src/courses/curriculum.js';
import { COURSES } from '../src/courses/index.js';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const [base = 'http://127.0.0.1:8000/', shots = ''] = process.argv.slice(2);
if (shots) mkdirSync(shots, { recursive: true });
let passed = 0, failed = 0;
const check = (n, c, x = '') => { if (c) { passed++; console.log('ok   ' + n); } else { failed++; console.log('FAIL ' + n + (x ? ' :: ' + x : '')); } };

const SECTIONS = catalogSections(COURSES);
const CARDS = SECTIONS.flatMap((s) => s.cards);
const GROUPS = catalogGroups(COURSES);
// Notes pages: a sample of about 10 by default (CATALOG_SAMPLE=N to change, CATALOG_SAMPLE=all for every one):
// always a released course, a building one, a coming-soon one, a bonus one and two with checked facts,
// then evenly spaced picks.
const SAMPLE = process.env.CATALOG_SAMPLE === 'all' ? Infinity : Number(process.env.CATALOG_SAMPLE || 10);
const NOTES = (() => {
  if (SAMPLE >= CARDS.length) return CARDS;
  const must = ['released', 'building', 'planned', 'bonus'].map((st) => CARDS.find((c) => c.status === st)).filter(Boolean);
  must.push(...['high-altitude', 'mic-clicks'].map((id) => CARDS.find((c) => c.id === id)).filter(Boolean));
  const out = [...new Map(must.map((c) => [c.id, c])).values()];
  const step = CARDS.length / Math.max(1, SAMPLE - out.length);
  for (let i = 0; out.length < SAMPLE && i < CARDS.length; i += step) { const c = CARDS[Math.floor(i)]; if (!out.includes(c)) out.push(c); }
  return out;
})();
const SIZES = [{ width: 1440, height: 760 }, { width: 1280, height: 700 }, { width: 390, height: 844 }];

const view = (page) => page.evaluate(() => ({ view: window.groundSchool.state.view, course: window.groundSchool.state.course.id, hash: location.hash }));
const tooWide = (page, sel) => page.evaluate((sel) => {
  const out = [];
  for (const el of document.querySelectorAll(`${sel}, ${sel} *, .foot, .foot *`)) {
    const r = el.getBoundingClientRect();
    if (r.width && r.height && (r.right > innerWidth + 1 || r.left < -1)) out.push(`${el.tagName.toLowerCase()}.${el.className}`.slice(0, 50));
  }
  return { docW: document.documentElement.scrollWidth, iw: innerWidth, out: out.slice(0, 5) };
}, sel);
const go = async (page, hash) => {
  await page.evaluate((h) => { location.hash = h; }, hash);
  await page.waitForFunction((h) => location.hash === h, hash);
  await page.waitForTimeout(20);
};

const browser = await chromium.launch();
try {
  const ctx = await browser.newContext({ viewport: SIZES[0], deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(base);
  await page.waitForFunction(() => window.groundSchool?.ready, null, { timeout: 30000 }); await page.evaluate(() => window.groundSchool.ready);

  // ---- landing -> catalog
  const lg = await page.$$eval('#course-cards .course-card', (els) => els.map((e) => [e.dataset.course, e.querySelector('.cc-group')?.textContent]));
  check('landing cards show their group name', lg.length > 0 && lg.every(([id, g]) => g && g === GROUPS.find((x) => x.cards.some((c) => c.id === id))?.title), JSON.stringify(lg.slice(0, 3)));
  check('landing page links to the catalog', await page.isVisible('#catalog-link') &&
    (await page.getAttribute('#catalog-link', 'href')) === '#/catalog');
  await page.click('#catalog-link');
  await page.waitForFunction(() => window.groundSchool.state.view === 'catalog');
  check('the link opens the catalog view (landing hidden, course header hidden)', await page.isVisible('#catalog-view') &&
    !(await page.isVisible('#landing-view')) && !(await page.isVisible('header.top')) && !(await page.isVisible('#drill-view')));
  check('catalog title', (await page.textContent('#catalog-title')).trim() === 'Course catalog');
  await page.keyboard.press('a');
  await page.keyboard.press('Enter');
  check('drill keys do nothing on the catalog', (await view(page)).view === 'catalog');

  // ---- group cards (main view)
  const groupCards = await page.$$eval('#catalog-view .group-card', (els) => els.map((e) => ({ slug: e.dataset.group, href: e.getAttribute('href'),
    title: e.querySelector('.group-shade h3').textContent, count: e.querySelector('.group-count')?.textContent, mix: e.querySelector('.mix-text')?.textContent,
    segs: e.querySelectorAll('.mix-seg').length, img: !!e.querySelector('img.cc-art'), collage: e.querySelectorAll('.group-collage img').length,
    ph: !!e.querySelector('.cat-ph'), bonus: !!e.closest('.cat-section.bonus') })));
  check(`one group card per group, in the stable order (${groupCards.length})`, groupCards.map((g) => g.slug).join() === GROUPS.map((g) => g.slug).join(),
    groupCards.map((g) => g.slug).join());
  check('group cards: title, released / total, status mix, link', groupCards.every((c, i) => {
    const g = GROUPS[i];
    const mix = Object.entries(g.mix).map(([s, n]) => `${n} ${STATUS_LABELS[s]}`).join(' · ');
    return c.title === g.title && c.count === `${g.released} / ${g.total} released` && c.mix === mix && c.segs === Object.keys(g.mix).length &&
      c.href === '#/catalog/group/' + g.slug;
  }), JSON.stringify(groupCards[0]));
  const ov = await page.$$eval('#catalog-view .group-card', (els) => els.map((e) => {
    const c = e.querySelector('.group-cover').getBoundingClientRect(), h = e.querySelector('.group-title').getBoundingClientRect();
    return { inside: h.left >= c.left && h.right <= c.left + c.width * 0.4 + 1 && h.top >= c.top && h.bottom <= c.bottom,
      bg: getComputedStyle(e.querySelector('.group-shade')).backgroundImage };
  }));
  check('group title sits on the left third of the cover over a dark gradient', ov.every((o) => o.inside && /linear-gradient/.test(o.bg)), JSON.stringify(ov.filter((o) => !o.inside).slice(0, 2)));
  check('group art, else a collage of its first course images, else a placeholder', groupCards.every((c, i) => {
    const g = GROUPS[i];
    return g.art ? c.img : g.collage.length ? c.collage === g.collage.length : c.ph;
  }));
  check('the saucer group sits apart in a bonus section with a made-up-fun banner, last', groupCards.filter((c) => c.bonus).map((c) => c.slug).join() === 'saucer' &&
    await page.evaluate(() => { const s = [...document.querySelectorAll('#catalog-view .cat-section')].at(-1);
      return s?.dataset.section === 'saucer' && /made-up fun/i.test(s.querySelector('.bonus-banner')?.textContent || '') && getComputedStyle(s).borderTopStyle === 'dashed'; }));

  // ---- each group page: its courses as cards
  const cards = [];
  const groupBad = [];
  for (const g of GROUPS) {
    await go(page, '#/catalog/group/' + g.slug);
    const r = await page.evaluate(() => ({ view: window.groundSchool.state.view, title: document.querySelector('#catalog-title').textContent,
      group: document.querySelector('#catalog-view').dataset.group, banner: !!document.querySelector('#catalog-view .bonus-banner'),
      cards: [...document.querySelectorAll('#catalog-view .cat-card')].map((e) => {
        const img = e.querySelector('img');
        return { id: e.dataset.course, status: e.dataset.status, badge: e.querySelector('.badge')?.textContent, title: e.querySelector('h3')?.textContent,
          link: e.querySelector('.cat-link')?.getAttribute('href'), notes: e.querySelector('.cat-notes')?.getAttribute('href'),
          img: !!img, ph: !!e.querySelector('.cat-ph'), filter: img ? getComputedStyle(img).filter : '', dim: e.classList.contains('dim') };
      }) }));
    if (!(r.view === 'catalog' && r.title === g.title && r.group === g.slug && r.banner === !!g.fiction &&
      r.cards.map((c) => c.id).sort().join() === g.cards.map((c) => c.id).sort().join())) groupBad.push(g.slug);
    cards.push(...r.cards.map((c) => ({ ...c, group: g.slug })));
  }
  check(`each group page lists exactly its courses (${GROUPS.length})`, !groupBad.length, groupBad.join());
  check(`every idea once across the groups, ids unique (${cards.length} of ${IDEAS.length})`, cards.length === CARDS.length && cards.length === IDEAS.length &&
    new Set(cards.map((c) => c.id)).size === cards.length);
  const byId = new Map(CARDS.map((c) => [c.id, c]));
  check('every card shows its title and status badge', cards.every((c) => c.title === byId.get(c.id).title && c.badge === STATUS_LABELS[c.status] &&
    c.status === byId.get(c.id).status), cards.filter((c) => c.badge !== STATUS_LABELS[c.status]).map((c) => c.id).join());
  check('released status comes from the registry', cards.filter((c) => c.status === 'released').map((c) => c.id).sort().join() === COURSES.map((c) => c.id).sort().join());
  check('art where the catalog has art, a neutral placeholder otherwise', cards.every((c) => (byId.get(c.id).art ? c.img && !c.ph : c.ph && !c.img)),
    cards.filter((c) => (byId.get(c.id).art ? !c.img : !c.ph)).map((c) => c.id).join());
  check('art in color only when released; gray and dim otherwise', cards.every((c) => (c.status === 'released' ? !c.dim && !/grayscale/.test(c.filter) :
    c.dim && (!c.img || /grayscale/.test(c.filter)))));
  check('every card links to its notes page', cards.every((c) => c.notes === '#/catalog/' + c.id));
  check('released cards open the course, the rest open notes', cards.every((c) => c.link === (c.status === 'released' ? '#' + c.id : '#/catalog/' + c.id)));
  const counts = Object.fromEntries(Object.keys(STATUS_LABELS).map((s) => [s, cards.filter((c) => c.status === s).length]));
  console.log('     counts', JSON.stringify(counts));

  // ---- images (lazy: load them all), on the main view and one full group
  await go(page, '#/catalog/group/jobs');
  await page.evaluate(() => Promise.all([...document.querySelectorAll('#catalog-view img')].map((i) => { i.loading = 'eager'; return i.decode().catch(() => {}); })));
  const imgs = await page.$$eval('#catalog-view img', (els) => els.map((i) => ({ id: i.closest('.cat-card').dataset.course, nw: i.naturalWidth,
    ratio: i.getBoundingClientRect().width / i.getBoundingClientRect().height, alt: i.alt })));
  check(`group page images load at 2:1 with empty alt (${imgs.length})`, imgs.length > 0 && imgs.every((i) => i.nw > 0 && Math.abs(i.ratio - 2) < 0.03 && i.alt === ''),
    imgs.filter((i) => !(i.nw > 0)).map((i) => i.id).join());
  const missing = await page.evaluate(async (ids) => (await Promise.all(ids.map((id) => fetch(`assets/courses/640/${id}.webp`, { method: 'HEAD' }).then((r) => r.ok ? null : id)))).filter(Boolean),
    IDEAS.filter((c) => c.art).map((c) => c.id));
  check(`every course image is served (${IDEAS.filter((c) => c.art).length})`, !missing.length, missing.join());

  // ---- filter across all groups, and carried into a group
  await go(page, '#/catalog');
  let filterOk = true; const filterBad = [];
  // Only statuses that have courses get a filter button (no course may be "building" right now).
  for (const f of Object.keys(STATUS_LABELS).filter((x) => counts[x])) {
    await page.click(`#catalog-view [data-filter="${f}"]`);
    const r = await page.evaluate(() => ({
      shown: [...document.querySelectorAll('#catalog-view .cat-card')].map((c) => c.dataset.status),
      groups: [...document.querySelectorAll('#catalog-view .cat-section')].map((s) => s.dataset.section),
      pressed: [...document.querySelectorAll('#catalog-view [aria-pressed=true]')].map((b) => b.dataset.filter),
      groupCards: document.querySelectorAll('#catalog-view .group-card').length }));
    const want = GROUPS.filter((g) => g.cards.some((c) => c.status === f)).map((g) => g.slug);
    if (!(r.shown.length === counts[f] && r.shown.every((s) => s === f) && r.pressed.join() === f && r.groups.join() === want.join() && !r.groupCards)) {
      filterOk = false; filterBad.push(f + ' ' + JSON.stringify(r).slice(0, 120));
    }
  }
  check('status filter on the main view lists that status from every group, by group', filterOk, filterBad.join(' | '));
  await page.click('#catalog-view [data-filter="considering"]');
  await go(page, '#/catalog/group/navigation');
  const carried = await page.$$eval('#catalog-view .cat-card', (els) => els.map((e) => e.dataset.status));
  check('the filter carries into a group', carried.length === GROUPS.find((g) => g.slug === 'navigation').cards.filter((c) => c.status === 'considering').length &&
    carried.every((s) => s === 'considering') && (await page.getAttribute('#catalog-view [aria-pressed=true]', 'data-filter')) === 'considering');
  await page.click('#catalog-view [data-filter="all"]');
  check('"All" brings the whole group back', (await page.$$('#catalog-view .cat-card')).length === GROUPS.find((g) => g.slug === 'navigation').total);
  await page.click('#catalog-back');
  await page.waitForFunction(() => location.hash === '#/catalog' && document.querySelector('#catalog-view').dataset.group === '');
  check('"← All groups" returns to the group cards', (await page.$$('#catalog-view .group-card')).length === GROUPS.length);
  await page.click('#catalog-view .group-card[data-group="radio"]');
  await page.waitForFunction(() => document.querySelector('#catalog-view').dataset.group === 'radio');
  check('clicking a group card opens its course list', (await page.textContent('#catalog-title')) === GROUPS.find((g) => g.slug === 'radio').title);
  await go(page, '#/catalog/group/nope');
  check('an unknown group says so', /no such group/i.test(await page.textContent('#catalog-title')));

  // ---- every notes page renders
  const notesBad = [];
  for (const c of NOTES) {
    await go(page, '#/catalog/' + c.id);
    const n = await page.evaluate(() => {
      const v = document.querySelector('#notes-view');
      const items = [...v.querySelectorAll('.notes-cover li')];
      return { visible: !v.hidden && window.groundSchool.state.view === 'notes', id: v.querySelector('.notes')?.dataset.course,
        title: v.querySelector('#notes-title')?.textContent, badge: v.querySelector('.notes-meta .badge')?.textContent,
        cover: items.length, marks: items.filter((li) => li.querySelector('.mark')).length,
        related: [...v.querySelectorAll('.notes-related a')].map((a) => a.getAttribute('href')), sources: v.querySelectorAll('.notes-sources li').length,
        open: v.querySelector('#notes-open')?.getAttribute('href') || null, group: v.querySelector('#notes-group')?.getAttribute('href'), banner: !!v.querySelector('.bonus-banner'), docTitle: document.title };
    });
    const facts = c.cover.filter((i) => typeof i !== 'string').length;
    const ok = n.visible && n.id === c.id && n.title === c.title && n.badge === STATUS_LABELS[c.status] && n.cover === c.cover.length &&
      n.cover >= 4 && n.cover <= 8 && n.marks === facts && n.related.length === c.related.length && n.related.every((h) => /^#\/catalog\/[a-z0-9-]+$/.test(h)) &&
      n.sources >= 1 && n.open === (c.status === 'released' ? '#' + c.id : null) && n.banner === (c.status === 'bonus') && n.docTitle.startsWith(c.title) && n.group === '#/catalog/group/' + c.group;
    if (!ok) notesBad.push(c.id + ' ' + JSON.stringify(n).slice(0, 160));
  }
  check(`every card's notes page renders: title, badge, group link, 4-8 bullets, a marker on every fact, related, sources (${NOTES.length} of ${CARDS.length})`, !notesBad.length, notesBad.slice(0, 3).join(' | '));
  const marks = await (async () => { await go(page, '#/catalog/high-altitude'); return page.$$eval('#notes-view .mark', (m) => m.map((x) => x.className + ':' + x.textContent)); })();
  check('fact markers: "to be verified when built" and "checked: <source> (<date>)"', marks.some((m) => /mark-verify:to be verified when built/.test(m)) &&
    marks.some((m) => /mark-checked:checked: 14 CFR 91\.211\(a\)\(3\) \(\d{4}-\d{2}-\d{2}\)/.test(m)), marks.join(' | '));

  // related link and Back
  await go(page, '#/catalog/mic-clicks');
  await page.click('#notes-view .notes-related a >> nth=0');
  await page.waitForFunction(() => location.hash !== '#/catalog/mic-clicks');
  const rel = await view(page);
  check('a related link opens that notes page', rel.view === 'notes' && /^#\/catalog\//.test(rel.hash));
  await page.goBack();
  await page.waitForFunction(() => location.hash === '#/catalog/mic-clicks');
  check('Back returns to the previous notes page', (await view(page)).view === 'notes');
  await page.click('#notes-back');
  await page.waitForFunction(() => window.groundSchool.state.view === 'catalog');
  check('"← Course catalog" returns to the catalog', await page.isVisible('#catalog-view'));
  await go(page, '#/catalog/no-such-idea');
  check('an unknown id says so and links back', /no such course idea/i.test(await page.textContent('#notes-title')) && await page.isVisible('#notes-back'));

  // ---- released cards open their course (and the course view still fits). A course that wraps a
  // pack exam (course.exam, e.g. "practice") redirects into src/exam.js instead of a drill: its own
  // course.browser.mjs suite proves that; skip it here so the strict course-id/hash match doesn't fail.
  const openBad = [];
  for (const c of CARDS.filter((x) => x.status === 'released' && !COURSES.find((k) => k.id === x.id)?.exam)) {
    await go(page, '#/catalog/group/' + c.group);
    await page.click(`#catalog-view .cat-card[data-course="${c.id}"] .cat-link`);
    await page.waitForFunction(() => window.groundSchool.state.view === 'drill');
    const v = await view(page);
    if (v.course !== c.id || v.hash !== '#' + c.id) openBad.push(c.id);
  }
  check(`clicking a released card opens its course (${CARDS.filter((x) => x.status === 'released').length})`, !openBad.length, openBad.join());
  for (const size of SIZES.slice(0, 2)) {
    await page.setViewportSize(size);
    await page.waitForTimeout(150);
    const f = await page.evaluate(() => ({ h: document.documentElement.scrollHeight, ih: innerHeight, w: document.documentElement.scrollWidth, iw: innerWidth }));
    check(`course view opened from the catalog still fits ${size.width}x${size.height}`, f.h <= f.ih && f.w <= f.iw, JSON.stringify(f));
  }
  await go(page, '#/catalog/vor');
  await page.click('#notes-open');
  await page.waitForFunction(() => window.groundSchool.state.view === 'drill');
  check('"Open the course" on a released notes page opens it', (await view(page)).course === 'vor');

  // ---- widths: catalog and every notes page at 390, 1280, 1440
  for (const size of SIZES) {
    await page.setViewportSize(size);
    await go(page, '#/catalog');
    await page.waitForTimeout(150);
    const w = await tooWide(page, '#catalog-view');
    check(`catalog: nothing wider than ${size.width}`, w.docW <= w.iw && !w.out.length, JSON.stringify(w));
    const h = await page.evaluate(() => document.documentElement.scrollHeight > innerHeight);
    check(`catalog may scroll at ${size.width}x${size.height} (it does)`, h);
    if (shots && size.width !== 1280) await page.screenshot({ path: `${shots}/catalog-${size.width}.png` });
    const gBad = [];
    for (const g of GROUPS) {
      await go(page, '#/catalog/group/' + g.slug);
      const n = await tooWide(page, '#catalog-view');
      if (n.docW > n.iw || n.out.length) gBad.push(g.slug + ' ' + JSON.stringify(n.out));
    }
    check(`group pages: nothing wider than ${size.width} (${GROUPS.length})`, !gBad.length, gBad.slice(0, 3).join(' | '));
    const wideBad = [];
    for (const c of NOTES) {
      await go(page, '#/catalog/' + c.id);
      const n = await tooWide(page, '#notes-view');
      if (n.docW > n.iw || n.out.length) wideBad.push(c.id + ' ' + JSON.stringify(n.out));
    }
    check(`notes pages: nothing wider than ${size.width} (${NOTES.length} of ${CARDS.length})`, !wideBad.length, wideBad.slice(0, 3).join(' | '));
  }
  if (shots) {
    await page.setViewportSize(SIZES[0]);
    await go(page, '#/catalog/group/navigation');
    await page.waitForTimeout(300);
    await page.screenshot({ path: `${shots}/catalog-group-navigation.png` });
    for (const id of ['mic-clicks', 'saucer']) {
      await go(page, '#/catalog/' + id);
      await page.waitForTimeout(300);
      await page.screenshot({ path: `${shots}/notes-${id}.png`, fullPage: true });
    }
  }

  // ---- direct load of a notes URL, and the catalog CTA count
  await page.goto(base + '#/catalog/aerobatics');
  await page.waitForFunction(() => window.groundSchool?.ready, null, { timeout: 30000 }); await page.evaluate(() => window.groundSchool.ready);
  check('a notes URL loads directly', (await view(page)).view === 'notes' && (await page.textContent('#notes-title')) === 'Aerobatics');
  check('no page errors', !errors.length, errors.join(' | '));
} finally {
  await browser.close();
}
console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
