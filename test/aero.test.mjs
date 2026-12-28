import test from 'node:test';
import assert from 'node:assert/strict';
import course, { ITEMS, makePrompt, sceneHtml, loadFactor, liftRatio, stallSpeedAt, LIMITS } from '../src/courses/aero/index.js';
import { COURSES } from '../src/courses/index.js';
import { makeRng } from '../src/drill.js';

test('aero course is registered and sized for the grid', () => {
  assert.ok(COURSES.includes(course));
  assert.ok(ITEMS.length >= 15 && ITEMS.length <= 40, String(ITEMS.length));
  for (const i of ITEMS) assert.ok(course.gridLabel(i).big.length <= 4, i.short);
  assert.ok(course.sources.some((s) => /8083-25C/.test(s.title) && /Chapter 5/.test(s.title)));
  assert.ok(course.sources.some((s) => /8083-3C/.test(s.title)));
});

test('facts: the relations in PHAK 25C chapter 5', () => {
  assert.equal(loadFactor(60).toFixed(2), '2.00');
  assert.equal(loadFactor(30).toFixed(2), '1.15');
  assert.equal(loadFactor(45).toFixed(2), '1.41');
  assert.equal(loadFactor(80).toFixed(2), '5.76');
  assert.ok(loadFactor(72) > 3 && loadFactor(71) < 3.1);
  assert.equal(liftRatio(2), 4);
  assert.equal(stallSpeedAt(50, 4), 100);
  assert.equal(Math.round(stallSpeedAt(50, 9)), 150);
  assert.deepEqual(LIMITS.normal, [3.8, -1.52]);
  assert.deepEqual(LIMITS.utility, [4.4, -1.76]);
  assert.deepEqual(LIMITS.acrobatic, [6.0, -3.0]);
  const by = Object.fromEntries(ITEMS.map((i) => [i.id, i]));
  assert.match(by.aoa.text, /chord line and the relative wind/);
  assert.match(by.critical.text, /16 to 20 degrees/);
  assert.match(by.spin.text, /at least one wing is stalled/);
  assert.match(by.spin.text, /power to idle, ailerons neutral, full opposite rudder.*forward elevator/);
  assert.match(by.recover.text, /first push forward.*then roll the wings level, then add power/);
  assert.match(by.bank60.text, /60 degrees of bank the load factor is 2 G/);
  assert.match(by.cg.text, /forward center of gravity.*higher speed/);
  assert.match(by.va.text, /one flight control, one time.*one axis, in smooth air/);
  assert.match(by.pfactor.text, /to the left.*right rudder/);
  assert.match(by.density.text, /18,000 ft it is about half/);
});

test('every prompt accepts its solution and rejects a wrong answer', () => {
  const rng = makeRng(31);
  for (let round = 0; round < 60; round++) {
    for (const item of ITEMS) {
      const p = makePrompt(item.id, rng);
      assert.equal(p.answer.type, 'choose');
      const n = p.answer.options.length;
      assert.ok(n >= 2 && n <= 4, item.id);
      assert.equal(new Set(p.answer.options.map((o) => o.label)).size, n, item.id + ' distinct');
      assert.ok(p.answer.options.every((o) => typeof o.label === 'string' && o.label.length), item.id + ' labels');
      assert.equal(p.answer.options[p.solution].label, p.text, item.id);
      assert.equal(p.check(p.solution).correct, true, item.id);
      assert.equal(p.check((p.solution + 1) % n).correct, false, item.id);
      if (item.id === 'bankg') {
        const bank = Number(p.question.match(/at (\d+) degrees/)[1]);
        assert.equal(p.text, `${loadFactor(bank).toFixed(2).replace(/0$/, '')} G`);
      }
      if (item.id === 'vsg') {
        const [, vs, g] = p.question.match(/at (\d+) knots.* at (\d) G/).map(Number);
        assert.equal(p.text, `${Math.round(vs * Math.sqrt(g))} knots`);
      }
      if (item.id === 'speed2') {
        const [, a, b] = p.question.match(/from (\d+) to (\d+) knots/).map(Number);
        const want = { 4: 'Four times as much', 9: 'Nine times as much', 0.25: 'One quarter as much' }[(b / a) ** 2];
        assert.equal(p.text, want);
      }
    }
  }
});

test('intro cards with pictures; question pictures carry no names', () => {
  for (const item of ITEMS) {
    const intro = course.intro(item.id);
    assert.ok(intro.title && intro.text && intro.scene && intro.answer, item.id);
    const svg = sceneHtml(intro.scene, 200);
    assert.ok(svg.startsWith('<svg') && /role="img"/.test(svg), item.id);
    assert.ok(!/NaN|undefined/.test(svg), item.id + ': clean numbers');
    assert.ok(!/[\u{1F000}-\u{1FFFF}]/u.test(svg), item.id + ': no emoji');
  }
  const rng = makeRng(5);
  const words = /\b(lift|weight|thrust|drag|chord|relative wind|parasite|induced|L\/D|stall|wingspan|faster air)\b/i;
  for (let r = 0; r < 30; r++) for (const item of ITEMS) {
    const p = makePrompt(item.id, rng);
    if (!p.scene) continue;
    const svg = sceneHtml(p.scene, 200);
    const shown = [...svg.matchAll(/<text[^>]*>([^<]*)<\/text>/g)].map((m) => m[1]).filter((t) => t !== 'drag →').join(' | '); // the axis title is not a name
    assert.ok(!words.test(shown), `${item.id} question picture names something: ${shown}`);
  }
});

test('no brand or model names in the course text', () => {
  const all = JSON.stringify(ITEMS) + JSON.stringify(course.sources);
  assert.ok(!/cessna|piper|beech|cirrus|diamond|skyhawk|cherokee|boeing|airbus/i.test(all));
});
