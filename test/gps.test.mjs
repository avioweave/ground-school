// Unit tests for the GPS navigation course: facts match the sourced AIM
// chapter 1 (1-1-17 GPS, 1-1-18 WAAS) and PHAK chapter 16 text, wrong
// answers are rejected, and prompts stay within their groups.
import test from 'node:test';
import assert from 'node:assert/strict';
import { course, ITEMS, makePrompt, GPS_SATS } from '../src/courses/gps/index.js';

const rng = (seed) => { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; };

test('gps: registered course has the required contract fields', () => {
  assert.equal(course.id, 'gps');
  assert.ok(course.items.length >= 12 && course.items.length <= 40);
  assert.ok(course.sources.length >= 1);
  for (const it of ITEMS) {
    assert.ok(course.itemById(it.id), `itemById missing ${it.id}`);
    const intro = course.intro(it.id);
    assert.ok(intro.title && intro.text, `intro missing for ${it.id}`);
    assert.ok(course.gridLabel(it).big, `gridLabel missing for ${it.id}`);
  }
});

test('gps: no duplicate item ids', () => {
  const ids = ITEMS.map((i) => i.id);
  assert.equal(new Set(ids).size, ids.length);
});

test('gps: every prompt solution checks right, and a different option checks wrong', () => {
  const r = rng(13);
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

test('gps: pools only contain items from their own group', () => {
  for (const level of course.levels) {
    const ids = course.pools[level.pool];
    for (const id of ids) assert.equal(course.itemById(id).group, level.id, `${id} is not in group ${level.id}`);
  }
});

test('gps: facts check against the sourced AIM 1-1-17/1-1-18 and PHAK ch.16 text (fetched live)', () => {
  const byId = Object.fromEntries(ITEMS.map((i) => [i.id, i]));
  // AIM 1-1-17: GPS basics and minimum satellites
  assert.match(byId.gpswhat.text, /space-based radio navigation system/i);
  assert.equal(byId.gpsminsats.answer, '4 satellites');
  assert.equal(GPS_SATS.position3d, 4);
  assert.equal(GPS_SATS.raimDetect, 5);
  assert.equal(GPS_SATS.raimDetectBaro, 4);
  assert.equal(GPS_SATS.fdeExclude, 6);
  assert.equal(GPS_SATS.fdeExcludeBaro, 5);
  // RAIM
  assert.match(byId.raimwhat.text, /[Rr]eceiver [Aa]utonomous [Ii]ntegrity [Mm]onitoring/);
  assert.match(byId.raimsats.text, /minimum of 5 satellites/);
  assert.match(byId.raimsats.text, /baro-aiding/);
  assert.match(byId.raimsats.text, /6 satellites/);
  // WAAS
  assert.match(byId.waaswhat.text, /accuracy, integrity, and availability/);
  assert.match(byId.waasvsnon.text, /WAAS/);
  // Handheld/VFR GPS limitations (AIM 1-1-17: "no RAIM alerting capability", not authorized for IFR)
  assert.match(byId.handheldlimit.text, /no RAIM alerting capability/);
  assert.match(byId.handheldlimit.text, /not authorized for IFR navigation/);
  assert.match(byId.handheldsupplement.text, /pilotage and dead reckoning/);
  assert.match(byId.handheldsupplement.text, /not to solely rely on GPS/);
  // TSO / panel-mount
  assert.match(byId.tsowhat.text, /Technical Standard Order/);
  assert.match(byId.tsowhat.text, /AC 20-138/);
  // NOTAM / database currency / antenna
  assert.match(byId.gpsnotam.text, /NOTAM/);
  assert.match(byId.dbcurrency.text, /current for IFR operations/);
  assert.match(byId.antenna.text, /suction cup/);
  // Direct-to / nearest airport
  assert.match(byId.directto.text, /present position/);
  assert.match(byId.nearest.text, /closest airports/);
});
