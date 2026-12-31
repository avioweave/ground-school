// Unit tests for the notams course: facts match the sourced AIM
// 5-1-3/3-5-3/7-1-5 and 14 CFR 91.103/91.137/91.141/91.145 text, wrong
// answers are rejected, and prompts stay within their groups.
import test from 'node:test';
import assert from 'node:assert/strict';
import { course, ITEMS, makePrompt } from '../src/courses/notams/index.js';

const rng = (seed) => { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; };

test('notams: registered course has the required contract fields', () => {
  assert.equal(course.id, 'notams');
  assert.ok(course.items.length >= 8 && course.items.length <= 40);
  assert.ok(course.sources.length >= 1);
  for (const it of ITEMS) {
    assert.ok(course.itemById(it.id), `itemById missing ${it.id}`);
    const intro = course.intro(it.id);
    assert.ok(intro.title && intro.text, `intro missing for ${it.id}`);
    assert.ok(course.gridLabel(it).big, `gridLabel missing for ${it.id}`);
  }
});

test('notams: no duplicate item ids', () => {
  const ids = ITEMS.map((i) => i.id);
  assert.equal(new Set(ids).size, ids.length);
});

test('notams: every prompt solution checks right, and a different option checks wrong', () => {
  const r = rng(34);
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

test('notams: pools only contain items from their own group', () => {
  for (const level of course.levels) {
    const ids = course.pools[level.pool];
    for (const id of ids) assert.equal(course.itemById(id).group, level.id, `${id} is not in group ${level.id}`);
  }
});

test('notams: never repeats wxcharts content (PIREPs/AIRMETs/SIGMETs/winds aloft/GFA)', () => {
  const blob = ITEMS.map((i) => i.text).join(' ').toLowerCase();
  for (const word of ['pirep', 'airmet', 'sigmet', 'graphical forecast aid', 'prog chart', 'metar', 'taf']) {
    assert.ok(!blob.includes(word), `notams text mentions "${word}", which belongs to wxcharts/weather`);
  }
});

test('notams: facts check against the sourced AIM / eCFR text (fetched live 2026-12-31)', () => {
  const byId = Object.fromEntries(ITEMS.map((i) => [i.id, i]));
  // AIM 5-1-3 NOTAM classification
  assert.match(byId['notam-d'].text, /AIM 5-1-3/);
  assert.match(byId['notam-d'].text, /Chart Supplement/);
  assert.match(byId['notam-fdc'].text, /regulatory information/);
  assert.match(byId['notam-military'].text, /Air Force, Army, Marine Corps, or Navy/);
  assert.match(byId['notam-pointer'].text, /keyword in the pointer NOTAM must match/);
  assert.match(byId['notam-international'].text, /ICAO format per Annex 15/);
  // NOTAM lifecycle: 7 days, cancellation
  assert.match(byId['notam-lifecycle'].text, /7 days before/);
  // 91.137 disaster/hazard TFR
  assert.match(byId['tfr-why'].text, /91\.137\(a\)/);
  assert.match(byId['tfr-disaster'].text, /91\.137\(a\)\(1\)/);
  assert.match(byId['tfr-disaster'].text, /91\.137\(a\)\(2\)/);
  // 91.141 VIP/Presidential
  assert.match(byId['tfr-vip'].text, /91\.141/);
  assert.match(byId['tfr-vip'].text, /President, the Vice President, or other public figures|President, Vice President, or another public figure/);
  // 91.145 stadium/demonstration
  assert.match(byId['tfr-stadium'].text, /91\.145/);
  assert.match(byId['tfr-stadium'].text, /3-nautical/);
  assert.match(byId['tfr-stadium'].text, /5-nautical/);
  // 91.103(a) and (b)
  assert.match(byId['preflight-ifr'].text, /91\.103\(a\)/);
  assert.match(byId['preflight-ifr'].text, /weather reports and forecasts/);
  assert.match(byId['preflight-ifr'].text, /fuel requirements/);
  assert.match(byId['preflight-any'].text, /91\.103\(b\)/);
  assert.match(byId['preflight-any'].text, /runway lengths/);
  assert.match(byId['preflight-any'].text, /takeoff and landing distance|takeoff\/landing distance/i);
  // AIM 7-1-5 briefing types
  assert.match(byId['briefing-standard'].text, /AIM 7-1-5/);
  assert.match(byId['briefing-standard'].text, /have not already received a previous briefing/);
  assert.match(byId['briefing-abbreviated'].text, /supplement mass-disseminated data/);
  assert.match(byId['briefing-outlook'].text, /six or more hours/);
  assert.match(byId['briefing-inflight'].text, /nearest Flight Service Station/);
});
