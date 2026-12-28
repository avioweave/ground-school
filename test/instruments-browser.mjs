// Browser test for the six instruments course in the main page. Answers with
// single keys only (1-4, arrow chords, Enter, keypad), one wrong on purpose,
// one "?" reveal (a learning result, not a miss), an idle wait that must not
// score, checks the gauges are really drawn, intro cards come first, timed
// practice is off, and nothing scrolls at 1440x760 or 1280x700 (including
// the six-gauge scan). Saves screenshots.
//
//   node test/instruments-browser.mjs http://127.0.0.1:PORT/ [screenshot-dir]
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
const snap = (page) => page.evaluate(() => {
  const s = window.groundSchool.state;
  return { serial: s.serial, flow: s.flow, item: s.prompt?.items?.[0], answered: s.answered, solution: s.prompt?.solution, keys: s.prompt?.solutionKeys, text: s.prompt?.text };
});
const misses = (page) => page.evaluate(() => Object.values(window.groundSchool.state.cards).filter((c) => c.wrong || c.lapses).map((c) => c.id));
async function fits(page, label) {
  const m = await page.evaluate(() => ({ h: document.documentElement.scrollHeight, ih: innerHeight, w: document.documentElement.scrollWidth, iw: innerWidth }));
  check(`${label}: no page scrolling`, m.h <= m.ih && m.w <= m.iw, JSON.stringify(m));
}
async function onScreen(page, sel, label) {
  const ok = await page.$$eval(sel, (els) => els.length > 0 && els.every((el) => { const r = el.getBoundingClientRect(); return r.width > 0 && r.top >= 0 && r.bottom <= innerHeight && r.right <= innerWidth; }));
  check(`${label}: ${sel} fully on screen`, ok);
}
// Count canvases in the scene that have real, varied pixels (the gauge was drawn live).
const drawnGauges = (page) => page.$$eval('#gauge-area canvas', (cs) => cs.filter((c) => {
  const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
  const seen = new Set();
  for (let i = 0; i < d.length; i += 4 * 97) seen.add((d[i] >> 4) * 256 + (d[i + 1] >> 4) * 16 + (d[i + 2] >> 4));
  return seen.size > 6;
}).map((c) => c.dataset.gauge));
async function answer(page, st, right = true) {
  if (st.flow === 'choose') {
    const k = right ? st.solution : (st.solution + 1) % 4;
    await page.keyboard.press(String(k + 1));
  } else if (st.flow === 'keys') {
    let keys = st.keys[0];
    if (!right) keys = st.solution === 'left' || st.solution.endsWith('-left') ? 'ArrowRight' : 'ArrowLeft';
    for (const k of keys.split('+')) await page.keyboard.press(k);
  }
}
const nextSerial = (page, s, t = 5000) => page.waitForFunction((n) => window.groundSchool.state.serial > n, s, { timeout: t }).then(() => true, () => false);

const browser = await chromium.launch();
try {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 760 }, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(base + '?seed=4');
  await page.evaluate(() => window.groundSchool.ready);
  const options = await page.$$eval('#course option', (o) => o.map((x) => x.value));
  check('six instruments course is in the picker', options.includes('instruments'), options.join());
  await page.selectOption('#course', 'instruments');
  await page.waitForFunction(() => window.groundSchool.state.course.id === 'instruments');
  await page.evaluate(() => document.activeElement.blur());
  check('timed practice is off by default', !(await page.isChecked('#timed')));
  check('picture layout: audio settings hidden', await page.evaluate(() => document.body.classList.contains('visual')) && !(await page.isVisible('#voice')));
  check('mastery grid: one square per item (10)', (await page.$$('#grid .cell')).length === 10);
  const before = await snap(page);
  await sleep(1500);
  check('before Start: nothing is answered or scored', !(await snap(page)).answered && (await misses(page)).length === 0);
  check('before Start: a digit key does not answer', await page.keyboard.press('1').then(() => snap(page)).then((s) => !s.answered && s.serial === before.serial));
  await page.click('#play');
  await page.evaluate(() => document.activeElement.blur());

  const introduced = [];
  const flows = new Set();
  const gaugesSeen = new Set();
  let answered = 0, wrongDone = false, idleDone = false, revealDone = false, testedEarly = '', stuck = '';
  const shotTaken = new Set();
  for (let i = 0; i < 70 && answered < 28; i++) {
    await page.waitForFunction(() => window.groundSchool.state.prompt && !window.groundSchool.state.answered, null, { timeout: 5000 }).catch(() => {});
    const st = await snap(page);
    if (st.flow === 'intro') {
      introduced.push(st.item);
      const g = await drawnGauges(page);
      check(`intro ${st.item}: a live gauge is drawn`, g.length >= 1, g.join());
      if (shots && !shotTaken.has('intro-' + st.item) && ['airspeed', 'attitude', 'arcs'].includes(st.item)) { shotTaken.add('intro-' + st.item); await page.screenshot({ path: `${shots}/instruments-1440-intro-${st.item}.png` }); }
      await sleep(120);
      await page.keyboard.press(i % 2 ? 'Enter' : ' ');
      if (!(await nextSerial(page, st.serial, 4000))) stuck += ` intro:${st.item}`;
      continue;
    }
    if (!introduced.includes(st.item)) testedEarly += ' ' + st.item;
    flows.add(st.flow);
    for (const g of await drawnGauges(page)) gaugesSeen.add(g);
    await sleep(250);
    if (!idleDone) {
      idleDone = true;
      await sleep(13000);
      const s2 = await snap(page);
      check('idle 13 s on a question: not scored, same question, no miss', !s2.answered && s2.serial === st.serial && (await misses(page)).length === 0);
      check('idle: a "Press ? for the answer" hint shows', /Press \? for the answer/.test(await page.textContent('#prompt-hint')));
    }
    if (shots && !shotTaken.has(st.item)) { shotTaken.add(st.item); await page.screenshot({ path: `${shots}/instruments-1440-${st.item}.png` }); }
    let expectRight = true;
    if (!revealDone && answered >= 3) {
      revealDone = true;
      await page.keyboard.press('?');
      await page.waitForFunction(() => /^Answer: /.test(document.getElementById('prompt-text').textContent), null, { timeout: 2000 }).catch(() => {});
      const shown = await page.textContent('#prompt-text');
      check('? shows the answer', shown === 'Answer: ' + st.text, shown);
      if (shots) await page.screenshot({ path: `${shots}/instruments-1440-reveal.png` });
      await answer(page, st, true);
      await page.waitForFunction(() => window.groundSchool.state.answered, null, { timeout: 3000 }).catch(() => {});
      const card = await page.evaluate((id) => window.groundSchool.state.cards[id], st.item);
      check('after ?, the right key is a learning result, not a miss', card.wrong === 0 && card.box === 1, JSON.stringify(card));
      answered++;
      if (!(await nextSerial(page, st.serial))) stuck += ` after-reveal:${st.item}`;
      continue;
    }
    if (!wrongDone && answered >= 6) { wrongDone = true; expectRight = false; }
    await answer(page, st, expectRight);
    const ok = await page.waitForFunction(() => window.groundSchool.state.answered, null, { timeout: 3000 }).then(() => true, () => false);
    const right = ok && await page.evaluate(() => /✓/.test(document.getElementById('prompt-text').textContent));
    if (!expectRight) {
      check(`wrong answer on ${st.item} (${st.flow}) graded wrong, right answer shown`, ok && !right && (await page.textContent('#prompt-text')) === st.text);
      if (shots) await page.screenshot({ path: `${shots}/instruments-1440-miss.png` });
    } else if (!(ok && right)) stuck += ` ${st.item}/${st.flow}:not-right`;
    answered++;
    if (!(await nextSerial(page, st.serial))) stuck += ` advance:${st.item}`;
  }
  check('answered 28 prompts with single keys, each right one graded right and moved on by itself', answered >= 28 && !stuck, `${answered}${stuck}`);
  check('never tested before its intro card', !testedEarly, testedEarly);
  check('new learner starts with airspeed, attitude, altimeter', introduced.slice(0, 3).join() === 'airspeed,attitude,altimeter', introduced.join());
  check('both one-key answer modes used (choose and keys)', flows.has('choose') && flows.has('keys'), [...flows].join());
  check('a wrong answer was graded wrong', wrongDone);
  check('only the one wrong answer counts as a miss', (await misses(page)).length === 1, (await misses(page)).join());
  console.log('     gauges drawn in questions: ' + [...gaugesSeen].join(', '));
  await fits(page, '1440x760 instruments');

  // Seed every item as met, then visit each level (scan has all six gauges).
  await page.evaluate(() => {
    const s = window.groundSchool.state;
    for (const item of s.course.items) {
      const c = { id: item.id, box: 2, due: 0, seen: 3, right: 3, wrong: 0, lapses: 0, streak: 3, avgMs: 900, last: 0, introducedAt: 1 };
      s.cards[item.id] = c;
      s.allCards[`${s.course.id}:${item.id}`] = c;
    }
  });
  const levelItems = {};
  for (const [w, h] of [[1440, 760], [1280, 700]]) {
    await page.setViewportSize({ width: w, height: h });
    for (const level of ['read', 'picture', 'scan']) {
      await page.selectOption('#level', level);
      await page.evaluate(() => document.activeElement.blur());
      if ((await page.textContent('#play-label')) !== 'Pause') await page.click('#play');
      for (let n = 0; n < 6; n++) {
        await page.waitForFunction(() => window.groundSchool.state.prompt && !window.groundSchool.state.answered, null, { timeout: 5000 }).catch(() => {});
        const st = await snap(page);
        if (st.flow === 'intro') { await page.keyboard.press('Enter'); await nextSerial(page, st.serial, 4000); continue; }
        (levelItems[level] ||= new Set()).add(st.item);
        await sleep(250);
        if (n === 0) {
          await fits(page, `${w}x${h} level ${level} (${st.item})`);
          await onScreen(page, '#choice-area button', `${w}x${h} ${level}`);
          await onScreen(page, '#gauge-area canvas', `${w}x${h} ${level}`);
          if (level === 'scan') check(`${w}x${h} scan: six live gauges`, (await drawnGauges(page)).length === 6);
          if (shots) await page.screenshot({ path: `${shots}/instruments-${w}-${level}.png` });
        }
        await answer(page, st, true);
        await page.waitForFunction(() => window.groundSchool.state.answered, null, { timeout: 3000 }).catch(() => {});
        await nextSerial(page, st.serial);
      }
    }
  }
  check('read level: only number readings', [...levelItems.read].every((i) => ['airspeed', 'altimeter', 'heading', 'vsi'].includes(i)), [...levelItems.read].join());
  check('scan level: the scan', [...levelItems.scan].every((i) => i === 'scan'));
  check('sources name FAA-H-8083-25B chapter 8', /FAA-H-8083-25B\), chapter 8/.test(await page.$eval('#sources', (el) => el.textContent)));
  check('no page errors', errors.length === 0, errors.join(' | '));
  await ctx.close();
} finally {
  await browser.close();
}
console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
