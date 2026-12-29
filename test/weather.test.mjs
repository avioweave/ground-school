import test from 'node:test';
import assert from 'node:assert/strict';
import course, { ITEMS, makePrompt, VFR, vfrText, sceneHtml } from '../src/courses/weather/index.js';
import { makeMetar, makeTaf, parseLayer, ceiling, parseVis, parseWind, parseTemp, flightCategory } from '../src/courses/weather/metar.js';
import { COURSES } from '../src/courses/index.js';
import { makeRng } from '../src/drill.js';

test('weather course is registered and sized for the grid', () => {
  assert.ok(COURSES.includes(course));
  assert.ok(ITEMS.length >= 20 && ITEMS.length <= 40, String(ITEMS.length));
  for (const i of ITEMS) assert.ok(course.gridLabel(i).big.length <= 4, `grid label ${i.short} fits a 40 px cell`);
  assert.ok(course.sources.some((s) => /00-45/.test(s.title)) && course.sources.some((s) => /25B/.test(s.title) && /25C/.test(s.title)));
});

test('METAR decoding (AC 00-45)', () => {
  assert.deepEqual(parseLayer('BKN035'), { cover: 'BKN', feet: 3500, cb: null });
  assert.equal(parseLayer('BKN015CB').cb, 'CB');
  assert.equal(ceiling([parseLayer('FEW010'), parseLayer('SCT020'), parseLayer('BKN035'), parseLayer('OVC080')]), 3500);
  assert.equal(ceiling([parseLayer('FEW010'), parseLayer('SCT020')]), null);
  assert.equal(ceiling([parseLayer('VV002')]), 200);
  assert.equal(parseVis('1/2SM'), 0.5); assert.equal(parseVis('10SM'), 10); assert.ok(parseVis('P6SM') > 6);
  assert.deepEqual(parseWind('27015G25KT'), { dir: 270, speed: 15, gust: 25, calm: false });
  assert.equal(parseWind('00000KT').calm, true);
  assert.equal(parseWind('VRB04KT').dir, 'VRB');
  assert.equal(parseTemp('M05'), -5);
  assert.equal(flightCategory(null, 10), 'VFR');
  assert.equal(flightCategory(3000, 10), 'MVFR');
  assert.equal(flightCategory(3100, 5), 'MVFR');
  assert.equal(flightCategory(900, 10), 'IFR');
  assert.equal(flightCategory(5000, 2), 'IFR');
  assert.equal(flightCategory(400, 10), 'LIFR');
  assert.equal(flightCategory(5000, 0.5), 'LIFR');
  const rng = makeRng(2);
  for (let i = 0; i < 100; i++) {
    const m = makeMetar(rng);
    assert.match(m.text, /^METAR XMLB \d{6}Z (\d{5}|\d{5}G\d{2}|VRB\d{2})KT /);
    assert.ok(m.dewC <= m.tempC);
    if (m.kind === 'good') assert.equal(m.category, 'VFR');
    if (m.kind === 'bad') assert.ok(['IFR', 'LIFR'].includes(m.category), m.text);
    const t = makeTaf(rng);
    assert.ok(t.fmH < t.tA && t.tA < t.tB && t.tB < t.pB && t.pB <= 23);
  }
});

test('VFR minimums match the PHAK chapter 15 table', () => {
  assert.equal(vfrText(VFR.b), '3 SM; clear of clouds');
  assert.equal(vfrText(VFR.cde), '3 SM; 500 ft below, 1,000 ft above, 2,000 ft horizontal');
  assert.equal(vfrText(VFR.e10k), '5 SM; 1,000 ft below, 1,000 ft above, 1 SM horizontal');
  assert.equal(vfrText(VFR.gDayLow), '1 SM; clear of clouds');
  assert.equal(vfrText(VFR.gDayHigh), '1 SM; 500 ft below, 1,000 ft above, 2,000 ft horizontal');
  assert.equal(vfrText(VFR.gNight), '3 SM; 500 ft below, 1,000 ft above, 2,000 ft horizontal');
});

test('every prompt accepts its solution and rejects a wrong answer', () => {
  const rng = makeRng(43);
  for (let round = 0; round < 40; round++) {
    for (const item of ITEMS) {
      const p = makePrompt(item.id, rng);
      assert.equal(p.answer.type, 'choose');
      assert.ok(p.answer.options.length >= 2 && p.answer.options.length <= 4, item.id);
      assert.equal(new Set(p.answer.options.map((o) => o.label)).size, p.answer.options.length, item.id + ' distinct');
      assert.equal(p.check(p.solution).correct, true, item.id);
      assert.equal(p.check((p.solution + 1) % p.answer.options.length).correct, false, item.id);
    }
  }
});

test('facts: ceiling and go/no-go questions follow the report', () => {
  const rng = makeRng(7);
  for (let i = 0; i < 60; i++) {
    const c = makePrompt('m-ceil', rng);
    const lines = c.scene.report.lines[0].split(' ');
    const layers = lines.map(parseLayer).filter(Boolean);
    const want = ceiling(layers);
    assert.equal(c.text, want === null ? 'No ceiling' : `${want.toLocaleString('en-US')} ft`);
    const g = makePrompt('v-metar', rng);
    const toks = g.scene.report.lines[0].split(' ');
    const ok = (ceiling(toks.map(parseLayer).filter(Boolean)) ?? 99999) >= 1000 && parseVis(toks[4]) >= 3;
    assert.equal(g.text.startsWith('Yes'), ok, toks.join(' '));
  }
});

test('intro cards with pictures for every item', () => {
  for (const item of ITEMS) {
    const intro = course.intro(item.id);
    assert.ok(intro.title && intro.text && intro.scene && intro.answer, item.id);
    assert.ok(intro.scene.figure || sceneHtml(intro.scene, 200).length > 50, item.id); // figure: docs/FIGURES.md
  }
});
