// Unit tests for the chart-supplement course: facts match the sourced
// current Chart Supplement legend (location identifier, elevation, TPA,
// runway data block, communications order, remarks abbreviations) and
// the current AIM / FICON NOTAM text, wrong answers are rejected, and
// prompts stay within their groups.
import test from 'node:test';
import assert from 'node:assert/strict';
import { course, ITEMS, makePrompt, RWYCC_SCALE, RWYCC_FROZEN_BRAKE_THRESHOLD, BRAKING_ACTION_TERMS } from '../src/courses/chart-supplement/index.js';

const rng = (seed) => { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; };

test('chart-supplement: registered course has the required contract fields', () => {
  assert.equal(course.id, 'chart-supplement');
  assert.ok(course.items.length >= 8 && course.items.length <= 40);
  assert.ok(course.sources.length >= 1);
  for (const it of ITEMS) {
    assert.ok(course.itemById(it.id), `itemById missing ${it.id}`);
    const intro = course.intro(it.id);
    assert.ok(intro.title && intro.text, `intro missing for ${it.id}`);
    assert.ok(course.gridLabel(it).big, `gridLabel missing for ${it.id}`);
  }
});

test('chart-supplement: no duplicate item ids', () => {
  const ids = ITEMS.map((i) => i.id);
  assert.equal(new Set(ids).size, ids.length);
});

test('chart-supplement: every prompt solution checks right, and a different option checks wrong', () => {
  const r = rng(29);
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

test('chart-supplement: pools only contain items from their own group', () => {
  for (const level of course.levels) {
    const ids = course.pools[level.pool];
    for (const id of ids) assert.equal(course.itemById(id).group, level.id, `${id} is not in group ${level.id}`);
  }
});

test('chart-supplement: facts check against the sourced current Chart Supplement legend and AIM', () => {
  const byId = Object.fromEntries(ITEMS.map((i) => [i.id, i]));
  // location identifier: FAA code + ICAO code, zeros slashed
  assert.match(byId.locid.text, /FAA code/);
  assert.match(byId.locid.text, /ICAO code/);
  // elevation: highest point of usable runways, MSL, "00" at sea level
  assert.match(byId.elev.text, /highest point/i);
  assert.match(byId.elev.text, /mean sea level/i);
  assert.match(byId.elev.text, /"00"/);
  // TPA: first figure MSL, second (in parens) above airport elevation, published only when it differs
  assert.match(byId.tpa.text, /TPA above mean sea level/);
  assert.match(byId.tpa.text, /TPA above airport elevation/);
  assert.match(byId.tpa.text, /differs from the altitudes recommended in the AIM/);
  // rotating beacon: "B", sunset to sunrise
  assert.match(byId.beacon.text, /"B"/);
  assert.match(byId.beacon.text, /sunset to sunrise/);
  // runway designation: nearest 10 degrees, L/R/C
  assert.match(byId.rwydesig.text, /nearest 10 degrees/);
  // runway dimensions: feet, end to end including displaced thresholds, excluding overruns
  assert.match(byId.rwydim.text, /displaced thresholds/);
  assert.match(byId.rwydim.text, /excluding areas designed as overruns/);
  // runway surface: H prefix = hard-surfaced
  assert.match(byId.rwysurf.text, /"H" prefix/);
  assert.match(byId.rwysurf.text, /concrete, asphalt/);
  // weight bearing: thousands of pounds, S/D/T/Q
  assert.match(byId.rwyweight.text, /thousands of pounds/);
  assert.match(byId.rwyweight.text, /single\/dual\/triple\/quadruple/);
  // lighting abbreviations
  assert.match(byId.rwylight.text, /MIRL\/HIRL/);
  assert.match(byId.rwylight.text, /REIL/);
  assert.match(byId.rwylight.text, /PAPI/);
  // runway slope: only shown at 0.3% or greater
  assert.match(byId.rwyslope.text, /0\.3 percent or greater/);
  // communications order: SFA, CTAF, UNICOM/AUNICOM, ATIS
  assert.match(byId.commorder.text, /SFA.*CTAF.*UNICOM/s);
  assert.match(byId.commorder.text, /ATIS/);
  // CTAF/UNICOM definitions
  assert.match(byId.ctafunicom.text, /without an operating control tower/);
  // GCO: 4 clicks ATC, 6 clicks FSS
  assert.match(byId.gco.text, /four VHF "key clicks"/);
  assert.match(byId.gco.text, /six key clicks/);
  // weather data sources
  assert.match(byId.wxsource.text, /AWOS-3/);
  // NOTAM file identifier
  assert.match(byId.notamfile.text, /NOTAM FILE/);
  // remarks abbreviations
  assert.match(byId.remarksabbrev.text, /invof/);
  assert.match(byId.remarksabbrev.text, /dsplcd/);
  assert.match(byId.remarksabbrev.text, /PPR/);
  // right traffic
  assert.match(byId.rgttfc.text, /right turns/i);
  // FICON NOTAM format
  assert.match(byId.ficon.text, /RWY\/TWY\/APRON/);
  assert.match(byId.ficon.text, /FICON/);
  // Runway Condition Code scale (AIM 4-3-9)
  assert.equal(RWYCC_SCALE.dry, 6);
  assert.equal(RWYCC_SCALE.poor, 1);
  assert.equal(RWYCC_SCALE.nilBanned, 0);
  assert.equal(RWYCC_FROZEN_BRAKE_THRESHOLD, 4);
  assert.match(byId.rwycc.text, /6 \(dry\)/);
  assert.match(byId.rwycc.text, /1 \(poor\)/);
  assert.match(byId.rwycc.text, /prohibited from being reported/);
  // braking action terms (exact AIM six-term list)
  assert.deepEqual(BRAKING_ACTION_TERMS, ['Good', 'Good to medium', 'Medium', 'Medium to poor', 'Poor', 'Nil']);
});

test('chart-supplement: wrong-option distractors never duplicate the right answer text', () => {
  for (const it of ITEMS) {
    for (const [, right, wrong] of it.qs) {
      for (const w of wrong) assert.notEqual(w, right, `${it.id}: a distractor duplicates the right answer`);
    }
  }
});
