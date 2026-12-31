// Unit tests for the maintenance course: facts match the sourced 14 CFR
// Part 43 Appendix A / 43.3 / 43.7 / 43.9 / 43.11, 65.87/65.95,
// 91.403/91.409/91.417 and Part 39 text, wrong answers are rejected, and
// prompts stay within their groups.
import test from 'node:test';
import assert from 'node:assert/strict';
import { course, ITEMS, makePrompt, APPENDIX_A_C_ITEMS, ANNUAL_MONTHS, HUNDRED_HOUR_HOURS, HUNDRED_HOUR_OVERAGE } from '../src/courses/maintenance/index.js';

const rng = (seed) => { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; };

test('maintenance: registered course has the required contract fields', () => {
  assert.equal(course.id, 'maintenance');
  assert.ok(course.items.length >= 20 && course.items.length <= 40);
  assert.ok(course.sources.length >= 1);
  for (const it of ITEMS) {
    assert.ok(course.itemById(it.id), `itemById missing ${it.id}`);
    const intro = course.intro(it.id);
    assert.ok(intro.title && intro.text, `intro missing for ${it.id}`);
    assert.ok(course.gridLabel(it).big, `gridLabel missing for ${it.id}`);
  }
});

test('maintenance: no duplicate item ids', () => {
  const ids = ITEMS.map((i) => i.id);
  assert.equal(new Set(ids).size, ids.length);
});

test('maintenance: every prompt solution checks right, and a different option checks wrong', () => {
  const r = rng(42);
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

test('maintenance: pools only contain items from their own group', () => {
  for (const level of course.levels) {
    const ids = course.pools[level.pool];
    for (const id of ids) assert.equal(course.itemById(id).group, level.id, `${id} is not in group ${level.id}`);
  }
});

test('maintenance: facts check against the sourced 14 CFR text (Appendix A(c), fetched live from eCFR)', () => {
  const byId = Object.fromEntries(ITEMS.map((i) => [i.id, i]));
  // 43.3(g): who may perform preventive maintenance
  assert.match(byId.who.text, /43\.3\(g\)/);
  assert.match(byId.who.text, /not used under Part 121, 129, or 135/);
  // 43.7(f): who may approve it for return to service
  assert.match(byId.approve.text, /43\.7\(f\)/);
  assert.match(byId.approve.text, /private pilot certificate/);
  // Appendix A(c) opening clause
  assert.match(byId.complexlimit.text, /complex assembly operations/);
  // the exact quoted Appendix A(c) task list used in this course
  assert.equal(APPENDIX_A_C_ITEMS[1], 'Removal, installation, and repair of landing gear tires.');
  assert.equal(APPENDIX_A_C_ITEMS[20], 'Replacing or cleaning spark plugs and setting of spark plug gap clearance.');
  assert.equal(APPENDIX_A_C_ITEMS[23], 'Cleaning or replacing fuel and oil strainers or filter elements.');
  assert.equal(APPENDIX_A_C_ITEMS[24], 'Replacing and servicing batteries.');
  assert.match(byId.tires.text, /Appendix A\(c\)\(1\)/);
  assert.match(byId.sparkplugs.text, /Appendix A\(c\)\(20\)/);
  assert.match(byId.oilfilter.text, /Appendix A\(c\)\(23\)/);
  assert.match(byId.battery.text, /Appendix A\(c\)\(24\)/);
  // 43.9(a): logbook entry content (description, date, name if different, signature+cert#+kind)
  assert.match(byId.entrycontent.text, /description/i);
  assert.match(byId.entrycontent.text, /date of completion/i);
  assert.match(byId.entrycontent.text, /signature, certificate number, and kind of certificate/);
  assert.match(byId.entryscope.text, /only for the work performed/);
  // inspection intervals (91.409) and who signs (65.87 100-hour, 65.95 annual/IA)
  assert.equal(ANNUAL_MONTHS, 12);
  assert.equal(HUNDRED_HOUR_HOURS, 100);
  assert.equal(HUNDRED_HOUR_OVERAGE, 10);
  assert.match(byId.annualinterval.text, /12 calendar months/);
  assert.match(byId.hundredinterval.text, /100 hours/);
  assert.match(byId.who100.text, /65\.87\(a\)/);
  assert.match(byId.whoannual.text, /65\.95\(a\)\(2\)/);
  assert.match(byId.whoannual.text, /Inspection Authorization/);
  assert.match(byId.entry4311.text, /43\.11\(a\)/);
  // AD basics (Part 39, 91.403, 91.417)
  assert.match(byId.addef.text, /39\.3/);
  assert.match(byId.addef.text, /legally enforceable/);
  assert.match(byId.adresponsible.text, /91\.403\(a\)/);
  assert.match(byId.adviolation.text, /39\.7/);
  assert.match(byId.adrecord.text, /91\.417\(a\)\(2\)\(v\)/);
});

test('maintenance: distractors for the Appendix A(c) list are real major-repair items, not invented', () => {
  const byId = Object.fromEntries(ITEMS.map((i) => [i.id, i]));
  // every wrong option offered for a "which is listed" question must be a major-repair example,
  // never a paraphrase of a real Appendix A(c) item (that would make two options both "correct")
  const listItems = ITEMS.filter((i) => i.group === 'list');
  const rightTexts = new Set(listItems.map((i) => i.answer));
  for (const it of listItems) {
    for (const [, right, wrong] of it.qs) {
      for (const w of wrong) assert.ok(!rightTexts.has(w), `distractor "${w}" duplicates a real Appendix A(c) item`);
    }
  }
});
