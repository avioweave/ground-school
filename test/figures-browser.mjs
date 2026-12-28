// Figure slots on the real page (docs/FIGURES.md): a figure-only scene shows
// the neutral 4:3 "picture coming" placeholder (no answer words), an upgrade
// slot keeps the course drawing, and the placeholder fits 1280x700, 1440x760
// and a 390 px phone.
//
//   node test/figures-browser.mjs http://127.0.0.1:PORT/ [screenshot-dir]
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const [base = 'http://127.0.0.1:8000/', shots = ''] = process.argv.slice(2);
if (shots) mkdirSync(shots, { recursive: true });
let passed = 0, failed = 0;
const check = (n, c, x = '') => { if (c) { passed++; console.log('ok   ' + n); } else { failed++; console.log('FAIL ' + n + (x ? ' :: ' + x : '')); } };
const COURSE = 'weather', LEVEL = 'sky', FIG_ITEM = 'spread', UPGRADE_ITEM = 'c-cumulus';

// Show the intro card of one item: steer the level's pick() to it, drop its card.
async function intro(page, item) {
  const n = await page.evaluate(([lv, it]) => {
    const s = window.groundSchool.state;
    for (const l of s.course.levels) {
      if (l.__figWrapped) continue;
      const make = l.make;
      l.make = function (ctx) { const want = window.__figItem; if (!want) return make.call(this, ctx); let used = false;
        return make.call(this, { ...ctx, pick(pool) { if (!used) { used = true; return s.course.itemById(want); } return ctx.pick(pool); } }); };
      l.__figWrapped = true;
    }
    window.__figItem = it;
    const saved = s.cards[it]; delete s.cards[it];
    const sel = document.getElementById('level'); sel.value = lv;
    const before = s.serial;
    sel.dispatchEvent(new Event('change'));
    if (saved) s.cards[it] = saved;
    window.__figItem = null;
    document.activeElement?.blur();
    return before;
  }, [LEVEL, item]);
  await page.waitForFunction((b) => window.groundSchool.state.serial > b, n, { timeout: 5000 });
  await page.waitForTimeout(150);
}

const scrolls = (page) => page.evaluate(() => ({ h: document.documentElement.scrollHeight > innerHeight, w: document.documentElement.scrollWidth > innerWidth }));

const browser = await chromium.launch();
try {
  for (const vp of [{ width: 1280, height: 700, name: '1280' }, { width: 390, height: 844, name: 'phone', touch: true }]) {
    const ctx = await browser.newContext({ viewport: { width: vp.width, height: vp.height }, deviceScaleFactor: 1, hasTouch: !!vp.touch, isMobile: !!vp.touch });
    await ctx.addInitScript(() => { class N { connect(){} disconnect(){} } window.AudioContext = class { constructor(){ this.state='running'; this.destination=new N(); } get currentTime(){ return 0; } resume(){ return Promise.resolve(); } createGain(){ const n=new N(); n.gain={ value:1, setValueAtTime(){}, linearRampToValueAtTime(){} }; return n; } decodeAudioData(){ return Promise.resolve({ duration: 0.2 }); } createBufferSource(){ const n=new N(); n.start=()=>{}; n.stop=()=>{}; return n; } createBuffer(c,l,r){ const d=new Float32Array(l); return { duration:l/r, getChannelData:()=>d }; } createBiquadFilter(){ const n=new N(); n.frequency={value:0,setValueAtTime(){}}; n.Q={value:0}; return n; } }; });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto(base + '?seed=7');
    await page.evaluate(() => window.groundSchool.ready);
    await page.selectOption('#course', COURSE);
    await page.waitForFunction((c) => window.groundSchool.state.course.id === c, COURSE);
    await page.click('#play');
    await page.waitForFunction(() => window.groundSchool.state.started);

    await intro(page, FIG_ITEM);
    const ph = await page.evaluate(() => {
      const el = document.querySelector('#gauge-area .fig-ph');
      if (!el) return null;
      const r = el.getBoundingClientRect();
      return { w: r.width, h: r.height, bottom: r.bottom, right: r.right, text: el.textContent, label: el.getAttribute('aria-label'), flow: window.groundSchool.state.flow, title: document.getElementById('prompt-text').textContent };
    });
    check(`${vp.name}: figure-only intro shows the placeholder`, ph && ph.flow === 'intro', JSON.stringify(ph));
    if (ph) {
      check(`${vp.name}: placeholder is 4:3 (${ph.w}x${ph.h})`, Math.abs(ph.w / ph.h - 4 / 3) < 0.02);
      check(`${vp.name}: placeholder says "picture coming" and nothing else`, ph.text.trim() === 'picture coming' && ph.label === 'Picture coming soon', ph.text);
      check(`${vp.name}: placeholder on screen`, ph.bottom <= vp.height && ph.right <= vp.width, JSON.stringify(ph));
    }
    const s1 = await scrolls(page);
    check(`${vp.name}: no scrolling with the placeholder`, vp.touch ? !s1.w : !s1.h && !s1.w, JSON.stringify(s1));
    if (!vp.touch) {
      await page.setViewportSize({ width: 1440, height: 760 });
      await page.waitForTimeout(100);
      const s2 = await scrolls(page);
      check('1440: no scrolling with the placeholder', !s2.h && !s2.w, JSON.stringify(s2));
      await page.setViewportSize({ width: 1280, height: 700 });
    }
    if (shots) await page.screenshot({ path: `${shots}/figures-placeholder-${vp.name}.png` });

    await intro(page, UPGRADE_ITEM);
    const up = await page.evaluate(() => ({ ph: !!document.querySelector('#gauge-area .fig'), svg: !!document.querySelector('#gauge-area svg') }));
    check(`${vp.name}: upgrade slot keeps the course drawing until delivered`, !up.ph && up.svg, JSON.stringify(up));
    check(`${vp.name}: no page errors`, errors.length === 0, errors.join(' | '));
    await ctx.close();
  }
} finally {
  await browser.close();
}
console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
