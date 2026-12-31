// Unit tests for the ATC services course: facts match the sourced AIM
// chapter 4 / chapter 6 text and 14 CFR 91.215/91.225/91.123, wrong
// answers are rejected, and prompts stay within their groups.
import test from 'node:test';
import assert from 'node:assert/strict';
import { course, ITEMS, makePrompt, ADSB_REQUIRED_AREAS, SQUAWK_CODES } from '../src/courses/atc/index.js';

const rng = (seed) => { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; };

test('atc: registered course has the required contract fields', () => {
  assert.equal(course.id, 'atc');
  assert.ok(course.items.length >= 15 && course.items.length <= 40);
  assert.ok(course.sources.length >= 1);
  for (const it of ITEMS) {
    assert.ok(course.itemById(it.id), `itemById missing ${it.id}`);
    const intro = course.intro(it.id);
    assert.ok(intro.title && intro.text, `intro missing for ${it.id}`);
    assert.ok(course.gridLabel(it).big, `gridLabel missing for ${it.id}`);
  }
});

test('atc: no duplicate item ids', () => {
  const ids = ITEMS.map((i) => i.id);
  assert.equal(new Set(ids).size, ids.length);
});

test('atc: every prompt solution checks right, and a different option checks wrong', () => {
  const r = rng(7);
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

test('atc: pools only contain items from their own group', () => {
  for (const level of course.levels) {
    const ids = course.pools[level.pool];
    for (const id of ids) assert.equal(course.itemById(id).group, level.id, `${id} is not in group ${level.id}`);
  }
});

test('atc: facts check against the sourced AIM/14 CFR text (fetched live)', () => {
  const byId = Object.fromEntries(ITEMS.map((i) => [i.id, i]));
  // AIM 4-1-15: traffic advisories, workload permitting, still see-and-avoid
  assert.match(byId.ffwhat.text, /traffic-advisory service/i);
  assert.match(byId.ffworkload.text, /[Ww]orkload[ -]permitting/);
  assert.match(byId.ffseeavoid.text, /see and avoid/);
  // AIM 4-1-18: what to state requesting flight following
  assert.match(byId.ffrequest.text, /position/i);
  assert.match(byId.ffrequest.text, /altitude/i);
  assert.match(byId.ffrequest.text, /call sign/i);
  // Squawk codes (AIM 4-1-20, 6-2-2, 6-3-4, 6-4-2)
  assert.equal(SQUAWK_CODES.vfr, '1200');
  assert.equal(SQUAWK_CODES.hijack, '7500');
  assert.equal(SQUAWK_CODES.lostcomm, '7600');
  assert.equal(SQUAWK_CODES.emergency, '7700');
  assert.equal(byId.sq1200.answer, '1200');
  assert.match(byId.sq7500.text, /7500/);
  assert.match(byId.sq7500.text, /unlawful interference|hijack/i);
  assert.match(byId.sq7600.text, /7600/);
  assert.match(byId.sq7600.text, /radio communications failure/i);
  assert.match(byId.sq7700.text, /7700/);
  assert.match(byId.sq7700.text, /distress or urgency/i);
  assert.match(byId.sqtransit.text, /7500|7600|7700/);
  // 14 CFR 91.225: ADS-B Out requirements
  assert.equal(ADSB_REQUIRED_AREAS.length, 5);
  assert.ok(ADSB_REQUIRED_AREAS.some((a) => /Class B and Class C/.test(a)));
  assert.ok(ADSB_REQUIRED_AREAS.some((a) => /30 NM/.test(a)));
  assert.ok(ADSB_REQUIRED_AREAS.some((a) => /10,000 ft MSL/.test(a) && /2,500 ft AGL/.test(a)));
  assert.match(byId.adsbwhere.text, /Class A airspace/);
  assert.match(byId.adsbwhere.text, /Class B and Class C/);
  assert.match(byId.adsbwhere.text, /30 NM/);
  assert.match(byId.adsbexempt.text, /engine-driven electrical system/);
  assert.match(byId.adsbtransmit.text, /transmit mode at all times/);
  // AIM 4-4-7 readback + 91.123(a)
  assert.match(byId.rbwhat.text, /[Aa]ltitude assignments/);
  assert.match(byId.rbwhat.text, /vectors/i);
  assert.match(byId.rbwhat.text, /runway assignments/i);
  assert.match(byId.rbcallsign.text, /call sign/i);
  assert.match(byId.rborder.text, /same sequence/);
  assert.match(byId.rbuncertain.text, /91\.123\(a\)/);
  assert.match(byId.rbtaxi.text, /runway assignment/i);
});
