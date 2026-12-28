// Course catalog (#/catalog) and notes pages (#/catalog/<id>).
//   node test/catalog-browser.mjs http://127.0.0.1:PORT/ [screenshot-dir]
// Checks: the landing page links to the catalog; sections in the seed order,
// every idea once with its status badge, art dimmed unless released and a
// placeholder without art; the status filter; every card links to a notes page
// that renders (title, badge, 4-8 bullets, a marker on every fact, working
// related links, sources); released cards open their course and that course
// still fits 1280x700 and 1440x760; the bonus section is last and labeled
// made-up; unknown ids say so; Back works; drill keys do nothing here; nothing
// is wider than the screen at 390, 1280 and 1440 (the catalog may scroll).
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import { IDEAS, STATUS_LABELS, catalogSections } from '../src/courses/curriculum.js';
import { COURSES } from '../src/courses/index.js';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const [base = 'http://127.0.0.1:8000/', shots = ''] = process.argv.slice(2);
if (shots) mkdirSync(shots, { recursive: true });
let passed = 0, failed = 0;
const check = (n, c, x = '') => { if (c) { passed++; console.log('ok   ' + n); } else { failed++; console.log('FAIL ' + n + (x ? ' :: ' + x : '')); } };

const SECTIONS = catalogSections(COURSES);
const CARDS = SECTIONS.flatMap((s) => s.cards);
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
  await page.evaluate(() => window.groundSchool.ready);

  // ---- landing -> catalog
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

  // ---- sections and cards
  const secs = await page.$$eval('#catalog-view .cat-section', (els) => els.map((s) => ({ id: s.dataset.section, title: s.querySelector('h2').textContent,
    cards: [...s.querySelectorAll('.cat-card')].map((c) => c.dataset.course), hidden: s.hidden })));
  const expectedSecs = SECTIONS.filter((s) => s.cards.length);
  check(`sections in the seed order (${secs.length})`, secs.map((s) => s.id).join() === SECTIONS.map((s) => s.id).join() &&
    secs.every((s, i) => s.title === SECTIONS[i].title && s.hidden === !SECTIONS[i].cards.length), secs.map((s) => s.id).join());
  check('cards in each section in data order', secs.every((s, i) => s.cards.join() === SECTIONS[i].cards.map((c) => c.id).join()));
  const cards = await page.$$eval('#catalog-view .cat-card', (els) => els.map((e) => {
    const img = e.querySelector('img');
    return { id: e.dataset.course, status: e.dataset.status, badge: e.querySelector('.badge')?.textContent, title: e.querySelector('h3')?.textContent,
      link: e.querySelector('.cat-link')?.getAttribute('href'), notes: e.querySelector('.cat-notes')?.getAttribute('href'),
      img: !!img, ph: !!e.querySelector('.cat-ph'), filter: img ? getComputedStyle(img).filter : '', dim: e.classList.contains('dim'),
      section: e.closest('.cat-section').dataset.section };
  }));
  check(`one card per idea, ids unique (${cards.length} of ${IDEAS.length})`, cards.length === CARDS.length && cards.length === IDEAS.length &&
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

  // ---- images (lazy: load them all)
  await page.evaluate(() => Promise.all([...document.querySelectorAll('#catalog-view img')].map((i) => { i.loading = 'eager'; return i.decode().catch(() => {}); })));
  const imgs = await page.$$eval('#catalog-view img', (els) => els.map((i) => ({ id: i.closest('.cat-card').dataset.course, nw: i.naturalWidth,
    ratio: i.getBoundingClientRect().width / i.getBoundingClientRect().height, alt: i.alt })));
  check(`every catalog image loads at 2:1 with empty alt (${imgs.length})`, imgs.length > 0 && imgs.every((i) => i.nw > 0 && Math.abs(i.ratio - 2) < 0.03 && i.alt === ''),
    imgs.filter((i) => !(i.nw > 0)).map((i) => i.id).join());

  // ---- bonus
  const bonus = await page.evaluate(() => {
    const s = [...document.querySelectorAll('#catalog-view .cat-section')].at(-1);
    return { id: s.dataset.section, banner: s.querySelector('.bonus-banner')?.textContent || '', border: getComputedStyle(s).borderTopStyle,
      cards: [...s.querySelectorAll('.cat-card')].map((c) => c.dataset.status) };
  });
  check('bonus section is last, set apart, with a made-up-fun banner', bonus.id === 'bonus' && /made-up fun/i.test(bonus.banner) && bonus.border === 'dashed' &&
    bonus.cards.length >= 2 && bonus.cards.every((s) => s === 'bonus'), JSON.stringify(bonus).slice(0, 200));

  // ---- filter
  let filterOk = true; const filterBad = [];
  for (const f of Object.keys(STATUS_LABELS)) {
    await page.click(`#catalog-view [data-filter="${f}"]`);
    const r = await page.evaluate(() => ({
      shown: [...document.querySelectorAll('#catalog-view .cat-section:not([hidden]) .cat-card')].map((c) => c.dataset.status),
      pressed: [...document.querySelectorAll('#catalog-view [aria-pressed=true]')].map((b) => b.dataset.filter),
      emptyShown: [...document.querySelectorAll('#catalog-view .cat-section:not([hidden])')].filter((s) => !s.querySelector('.cat-card')).length }));
    if (!(r.shown.length === counts[f] && r.shown.every((s) => s === f) && r.pressed.join() === f && r.emptyShown === 0)) { filterOk = false; filterBad.push(f); }
  }
  check('status filter shows only that status, hides empty sections', filterOk, filterBad.join());
  await page.click('#catalog-view [data-filter="all"]');
  check('"All" brings every card back', (await page.$$('#catalog-view .cat-card')).length === IDEAS.length);

  // ---- every notes page renders
  const notesBad = [];
  for (const c of CARDS) {
    await go(page, '#/catalog/' + c.id);
    const n = await page.evaluate(() => {
      const v = document.querySelector('#notes-view');
      const items = [...v.querySelectorAll('.notes-cover li')];
      return { visible: !v.hidden && window.groundSchool.state.view === 'notes', id: v.querySelector('.notes')?.dataset.course,
        title: v.querySelector('#notes-title')?.textContent, badge: v.querySelector('.notes-meta .badge')?.textContent,
        cover: items.length, marks: items.filter((li) => li.querySelector('.mark')).length,
        related: [...v.querySelectorAll('.notes-related a')].map((a) => a.getAttribute('href')), sources: v.querySelectorAll('.notes-sources li').length,
        open: v.querySelector('#notes-open')?.getAttribute('href') || null, banner: !!v.querySelector('.bonus-banner'), docTitle: document.title };
    });
    const facts = c.cover.filter((i) => typeof i !== 'string').length;
    const ok = n.visible && n.id === c.id && n.title === c.title && n.badge === STATUS_LABELS[c.status] && n.cover === c.cover.length &&
      n.cover >= 4 && n.cover <= 8 && n.marks === facts && n.related.length === c.related.length && n.related.every((h) => /^#\/catalog\/[a-z0-9-]+$/.test(h)) &&
      n.sources >= 1 && n.open === (c.status === 'released' ? '#' + c.id : null) && n.banner === (c.status === 'bonus') && n.docTitle.startsWith(c.title);
    if (!ok) notesBad.push(c.id + ' ' + JSON.stringify(n).slice(0, 160));
  }
  check(`every card's notes page renders: title, badge, 4-8 bullets, a marker on every fact, related, sources (${CARDS.length})`, !notesBad.length, notesBad.slice(0, 3).join(' | '));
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

  // ---- released cards open their course (and the course view still fits)
  const openBad = [];
  for (const c of CARDS.filter((x) => x.status === 'released')) {
    await go(page, '#/catalog');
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
    const wideBad = [];
    for (const c of CARDS) {
      await go(page, '#/catalog/' + c.id);
      const n = await tooWide(page, '#notes-view');
      if (n.docW > n.iw || n.out.length) wideBad.push(c.id + ' ' + JSON.stringify(n.out));
    }
    check(`notes pages: nothing wider than ${size.width} (${CARDS.length})`, !wideBad.length, wideBad.slice(0, 3).join(' | '));
  }
  if (shots) {
    await page.setViewportSize(SIZES[0]);
    for (const id of ['mic-clicks', 'saucer']) {
      await go(page, '#/catalog/' + id);
      await page.waitForTimeout(300);
      await page.screenshot({ path: `${shots}/notes-${id}.png`, fullPage: true });
    }
  }

  // ---- direct load of a notes URL, and the catalog CTA count
  await page.goto(base + '#/catalog/aerobatics');
  await page.evaluate(() => window.groundSchool.ready);
  check('a notes URL loads directly', (await view(page)).view === 'notes' && (await page.textContent('#notes-title')) === 'Aerobatics');
  check('no page errors', !errors.length, errors.join(' | '));
} finally {
  await browser.close();
}
console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
