// No question may answer itself. For every course, every level and every
// prompt type, the text the learner sees BEFORE answering (the heading above
// the question, the question, the hint and, for picture options, the option
// captions) must not contain the answer's label. The item's name is shown
// only after the answer (prompt.label); before it the page shows
// prompt.topic (docs/COURSE-API.md). The rule lives in test/leak-rule.mjs;
// test/leak-browser.mjs applies it to the real page.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { COURSES } from '../src/courses/index.js';
import { makeRng, nextPrompt } from '../src/drill.js';
import { newCard, introduce } from '../src/scheduler.js';
import { promptInfo, promptView, leaksInView, optionsOf, hasAnswer, has, norm } from './leak-rule.mjs';

const T0 = 1_800_000_000_000;

function allIntroduced(course) {
  const cards = {};
  for (const it of course.items) cards[it.id] = { ...introduce(newCard(it.id), T0 - 86_400_000), due: T0 - 1000 };
  return cards;
}

// Every level, many seeds, every item met: each (level, answer type) that comes up.
function sweep(course) {
  const found = [];
  const kinds = new Set();
  for (const lv of course.levels) {
    for (let s = 0; s < 60; s++) {
      const rng = makeRng(7000 + s * 13);
      const p = nextPrompt(course, allIntroduced(course), { levelId: lv.id, rng, now: T0 + s * 997 });
      if (!p || p.intro) continue;
      if (course.kind !== 'visual') {
        // The audio course shows only its heading and "?" while you listen.
        const kind = `${lv.id}/listen`;
        kinds.add(kind);
        for (const a of [p.text, p.display].filter(Boolean).map(String)) if (a.length > 1 && hasAnswer(p.label, a)) found.push(`${course.id} ${kind}: heading "${p.label}" names "${a}"`);
        continue;
      }
      const info = promptInfo(course, p);
      const kind = `${lv.id}/${p.answer.type}${info.pictures ? '+pictures' : ''}`;
      kinds.add(kind);
      for (const l of leaksInView(info, promptView(p, info))) found.push(`${course.id} ${kind} ${p.items[0]}: ${l}`);
    }
  }
  return { found: [...new Set(found)], kinds };
}

for (const course of COURSES) {
  test(`no answer before answering: ${course.id} (every level and prompt type)`, () => {
    const { found, kinds } = sweep(course);
    assert.ok(kinds.size >= course.levels.length, `prompts came from every level (${[...kinds].join(', ')})`);
    assert.deepEqual(found, [], `${found.length} leak(s):\n  ` + found.slice(0, 40).join('\n  '));
  });
}

test('the sweep reaches the picture-option questions of every course that has them', () => {
  const withPictures = COURSES.filter((c) => [...sweep(c).kinds].some((k) => k.endsWith('+pictures'))).map((c) => c.id).sort();
  assert.deepEqual(withPictures, ['airport', 'airspace', 'lightgun', 'parts', 'vor']);
});

test('the rule catches the v0.9.0 airport leak (heading = sign name)', () => {
  const airport = COURSES.find((c) => c.id === 'airport');
  const item = airport.itemById('sign-ils');
  for (let s = 0; s < 40; s++) {
    const p = airport.levels.find((l) => l.id === 'signs').make({ rng: makeRng(s), difficulty: 1, pick: () => item });
    if (!optionsOf(p).every((o) => o.scene)) continue;
    const info = promptInfo(airport, { ...p, level: 'signs' });
    const leaks = leaksInView(info, { heading: 'ILS critical area sign', question: p.question, hint: p.hint, captions: info.captions });
    assert.ok(leaks.some((l) => /heading/.test(l)), 'the old heading is a leak');
    return;
  }
  assert.fail('no picture question came up');
});

test('the airport "which one means" question does not use the sign or marking name', () => {
  const airport = COURSES.find((c) => c.id === 'airport');
  let reverse = 0;
  for (const item of airport.items.filter((i) => i.meaning)) {
    const level = airport.levels.find((l) => l.id === ({ sign: 'signs', marking: 'markings' }[item.group] || 'lights'));
    for (let s = 0; s < 40; s++) {
      const p = level.make({ rng: makeRng(300 + s), difficulty: 1, pick: () => item });
      if (!optionsOf(p).every((o) => o.scene)) continue;
      reverse++;
      const words = norm(item.label).split(' ').filter((w) => w.length > 3 && !['sign', 'lights', 'line', 'lines'].includes(w));
      assert.ok(!(words.length && words.every((w) => has(p.question, w))), `${item.id}: "${p.question}" names it (${item.label})`);
    }
  }
  assert.ok(reverse >= 10, `reverse questions were made (${reverse})`);
});
