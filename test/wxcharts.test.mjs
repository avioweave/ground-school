// Unit tests for the wxcharts course: facts match the sourced text, wrong
// answers are rejected, and prompts stay within their groups.
import test from 'node:test';
import assert from 'node:assert/strict';
import { course, ITEMS, makePrompt } from '../src/courses/wxcharts/index.js';

const rng = (seed) => { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; };

test('wxcharts: registered course has the required contract fields', () => {
  assert.equal(course.id, 'wxcharts');
  assert.ok(course.items.length >= 20 && course.items.length <= 40);
  assert.ok(course.sources.length >= 1);
  for (const it of ITEMS) {
    assert.ok(course.itemById(it.id), `itemById missing ${it.id}`);
    const intro = course.intro(it.id);
    assert.ok(intro.title && intro.text, `intro missing for ${it.id}`);
    assert.ok(course.gridLabel(it).big, `gridLabel missing for ${it.id}`);
  }
});

test('wxcharts: no duplicate item ids, and every item has a why line <= 120 chars', () => {
  const ids = ITEMS.map((i) => i.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const it of ITEMS) {
    assert.ok(it.why, `missing why for ${it.id}`);
    assert.ok(it.why.length <= 120, `why too long for ${it.id}: ${it.why.length}`);
  }
});

test('wxcharts: every prompt solution checks right, and a different option checks wrong', () => {
  const r = rng(30);
  for (let round = 0; round < 10; round++) {
    for (const it of ITEMS) {
      const p = makePrompt(it.id, r);
      assert.ok(p, `no prompt for ${it.id}`);
      const right = p.check(p.solution);
      assert.equal(right.correct, true, `${it.id}: solution did not check correct`);
      const nOpt = p.answer.options.length;
      assert.ok(nOpt >= 2 && nOpt <= 4, `${it.id}: bad option count ${nOpt}`);
      const wrongIdx = (Number(p.solution) + 1) % nOpt;
      const wrong = p.check(wrongIdx);
      assert.equal(wrong.correct, false, `${it.id}: a different option also checked correct`);
    }
  }
});

test('wxcharts: facts check against the sourced AWH/AIM pages (fetched live)', () => {
  const byId = Object.fromEntries(ITEMS.map((i) => [i.id, i]));
  // Winds aloft coding (AWH ch. 27.2.1.1.1 / NWS Instruction 10-812)
  assert.match(byId['windsaloft-calm'].text, /9900/);
  assert.match(byId['windsaloft-highspeed'].text, /adding 50.*subtracting 100/i);
  assert.match(byId['windsaloft-200plus'].text, /199/);
  assert.match(byId['windsaloft-temp'].text, /24,000 ft/);
  assert.match(byId['windsaloft-noforecast'].text, /1,500 ft/);
  assert.match(byId['windsaloft-noforecast'].text, /2,500 ft/);
  // AIM 7-1-6 through 7-1-9
  assert.match(byId['sigmet'].text, /4 hours/);
  assert.match(byId['sigmet'].text, /Sierra and Tango/);
  assert.match(byId['airmet-sierra'].text, /IFR conditions/);
  assert.match(byId['airmet-tango'].text, /30 knots/);
  assert.match(byId['airmet-zulu'].text, /freezing level/);
  assert.match(byId['convective-sigmet'].text, /50 kt/);
  assert.match(byId['convective-sigmet'].text, /3\/4 inch/);
  assert.match(byId['convective-sigmet'].text, /H\+55/);
  // AIM 7-1-20 PIREP element table
  assert.match(byId['pirep-format'].text, /\/OV/);
  assert.match(byId['pirep-format'].text, /\/TB/);
  assert.match(byId['pirep-solicit'].text, /5,000 ft/);
});

test('wxcharts: pools only contain items from their own group', () => {
  for (const level of course.levels) {
    const ids = course.pools[level.pool];
    for (const id of ids) assert.equal(course.itemById(id).group, level.id, `${id} is not in group ${level.id}`);
  }
});
