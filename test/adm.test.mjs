import test from 'node:test';
import assert from 'node:assert/strict';
import course, { ITEMS, MISS, AIDS, ATTITUDES, riskLevel, makePrompt, PITFALL_NAMES } from '../src/courses/adm/index.js';
import { sceneHtml, MATRIX, LIKELIHOOD, SEVERITY } from '../src/courses/adm/draw.js';
import { COURSES } from '../src/courses/index.js';
import { makeRng } from '../src/drill.js';

const words = (id) => AIDS[id].letters.map((l) => l.word);

test('adm course is registered and sized for the grid', () => {
  assert.ok(COURSES.includes(course));
  assert.ok(ITEMS.length >= 15 && ITEMS.length <= 40, String(ITEMS.length));
  for (const i of ITEMS) assert.ok(course.gridLabel(i).big.length <= 4, i.short);
  assert.ok(course.sources.some((s) => /8083-25C/.test(s.title) && /Chapter 2/.test(s.title)));
  assert.ok(course.sources.some((s) => /8083-2A/.test(s.title)));
});

test('facts: the memory aids (PHAK 25C ch. 2, RMH 2A ch. 3)', () => {
  assert.deepEqual(words('pave'), ['Pilot', 'Aircraft', 'enVironment', 'External pressures']);
  assert.deepEqual(words('imsafe'), ['Illness', 'Medication', 'Stress', 'Alcohol', 'Fatigue', 'Emotion']);
  assert.deepEqual(words('decide').map((w) => w.split(' ')[0]), ['Detect', 'Estimate', 'Choose', 'Identify', 'Do', 'Evaluate']);
  assert.deepEqual(words('threep'), ['Perceive', 'Process', 'Perform']);
  assert.deepEqual(words('care'), ['Consequences', 'Alternatives', 'Reality', 'External factors']);
  assert.deepEqual(words('team'), ['Transfer', 'Eliminate', 'Accept', 'Mitigate']);
  assert.deepEqual(words('fivep'), ['Plan', 'Plane', 'Pilot', 'Passengers', 'Programming']);
  for (const [id, aid] of Object.entries(AIDS)) {
    assert.equal(aid.letters.map((l) => l.big).join(''), id === 'threep' || id === 'fivep' ? 'P'.repeat(aid.letters.length) : aid.name, id);
    for (const l of aid.letters) {
      assert.ok(l.word[0].toUpperCase() === l.big || id === 'pave' && l.big === 'V', `${id} ${l.word}`);
      for (const d of l.decoys) assert.equal(d[0], l.big, `${id} decoy ${d} starts with ${l.big}`);
      assert.ok(!l.decoys.includes(l.word));
    }
  }
});

test('facts: hazardous attitudes and antidotes (PHAK 25C figure 2-4)', () => {
  assert.deepEqual(Object.values(ATTITUDES).map((a) => a.name), ['Anti-authority', 'Impulsivity', 'Invulnerability', 'Macho', 'Resignation']);
  assert.equal(ATTITUDES.anti.antidote, 'Follow the rules. They are usually right.');
  assert.equal(ATTITUDES.impulsivity.antidote, 'Not so fast. Think first.');
  assert.equal(ATTITUDES.invulnerability.antidote, 'It could happen to me.');
  assert.equal(ATTITUDES.macho.antidote, 'Taking chances is foolish.');
  assert.equal(ATTITUDES.resignation.antidote, 'I\'m not helpless. I can make a difference.');
  assert.equal(ATTITUDES.impulsivity.thought, 'Do it quickly.');
  assert.equal(ATTITUDES.resignation.thought, 'What\'s the use?');
});

test('facts: the risk matrix (RMH 2A figure 4-1)', () => {
  assert.equal(riskLevel('Occasional', 'Catastrophic'), 'High');
  assert.equal(riskLevel('Probable', 'Catastrophic'), 'High');
  assert.equal(riskLevel('Occasional', 'Critical'), 'Serious');
  assert.equal(riskLevel('Remote', 'Catastrophic'), 'Serious');
  assert.equal(riskLevel('Probable', 'Marginal'), 'Serious');
  assert.equal(riskLevel('Improbable', 'Catastrophic'), 'Medium');
  assert.equal(riskLevel('Remote', 'Negligible'), 'Low');
  assert.equal(riskLevel('Probable', 'Negligible'), 'Medium');
  assert.deepEqual(LIKELIHOOD, ['Probable', 'Occasional', 'Remote', 'Improbable']);
  assert.deepEqual(SEVERITY, ['Catastrophic', 'Critical', 'Marginal', 'Negligible']);
  assert.equal(MATRIX.flat().length, 16);
});

test('every prompt accepts its solution and rejects a wrong answer', () => {
  const rng = makeRng(41);
  for (let round = 0; round < 80; round++) {
    for (const item of ITEMS) {
      const p = makePrompt(item.id, rng);
      assert.deepEqual(p.items, [item.id]);
      assert.equal(p.answer.type, 'choose');
      const n = p.answer.options.length;
      assert.ok(n >= 2 && n <= 4, item.id);
      assert.equal(new Set(p.answer.options.map((o) => o.label)).size, n, item.id + ' distinct');
      assert.equal(p.answer.options[p.solution].label, p.text);
      assert.equal(p.check(p.solution).correct, true, item.id);
      assert.equal(p.check((p.solution + 1) % n).correct, false, item.id);
      for (const o of p.answer.options) assert.ok(o.label.length <= 60, `${item.id}: option too long: ${o.label}`);
      assert.ok(p.question.length <= 140, `${item.id}: ${p.question}`);
      if (p.scene) assert.ok(sceneHtml(p.scene, 200).startsWith('<svg'), item.id);
      // Matrix questions match the handbook figure.
      const m = p.question.match(/^Likelihood: (\w+)\. Severity: (\w+)\./);
      if (m) assert.equal(p.text, riskLevel(m[1][0].toUpperCase() + m[1].slice(1), m[2][0].toUpperCase() + m[2].slice(1)));
      if (/Which pitfall/.test(p.question)) assert.equal(p.text, PITFALL_NAMES[item.id]);
    }
  }
});

test('question pictures never print the answer', () => {
  const rng = makeRng(7);
  const plain = (svg) => svg.replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&');
  for (let round = 0; round < 60; round++) {
    for (const item of ITEMS) {
      const p = makePrompt(item.id, rng);
      if (!p.scene) continue;
      const t = plain(sceneHtml(p.scene, 200)).toLowerCase();
      assert.ok(!t.includes(p.text.toLowerCase()), `${item.id}: picture shows "${p.text}"`);
    }
  }
});

test('intro cards with live drawings, no brand names, en-US', () => {
  for (const item of ITEMS) {
    const intro = course.intro(item.id);
    assert.ok(intro.title && intro.text && intro.scene && intro.answer, item.id);
    const svg = sceneHtml(intro.scene, 200);
    assert.ok(svg.startsWith('<svg') && /role="img"/.test(svg), item.id);
  }
  const all = JSON.stringify(ITEMS) + JSON.stringify(MISS) + course.summary;
  assert.ok(!/cessna|piper|beech|cirrus|diamond|mooney|skyhawk|cherokee|garmin|king air|skylane/i.test(all));
  assert.ok(!/\b(colour|behaviour|recognise|organise|practise|aeroplane|centre)\b/i.test(all));
});

test('every miss explanation is one short line (fits a 1280x700 miss screen)', () => {
  for (const item of ITEMS) assert.ok(MISS[item.id] && MISS[item.id].length <= 110, `${item.id}: ${MISS[item.id]?.length}`);
  const rng = makeRng(9);
  for (let r = 0; r < 40; r++) for (const item of ITEMS) {
    const p = makePrompt(item.id, rng);
    assert.ok(p.check((p.solution + 1) % p.answer.options.length).detail.length <= 110, item.id);
  }
});
