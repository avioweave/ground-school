import test from 'node:test';
import assert from 'node:assert/strict';
import course, { ITEMS, MEANINGS, SIGNALS, PROCEDURES, timeline, makePrompt, sceneHtml } from '../src/courses/lightgun/index.js';
import { LAMP } from '../src/courses/lightgun/draw.js';
import { COURSES } from '../src/courses/index.js';
import { makeRng } from '../src/drill.js';

test('lightgun course is registered and sized for the grid', () => {
  assert.ok(COURSES.includes(course));
  assert.equal(ITEMS.length, 17);
  for (const i of ITEMS) assert.ok(course.gridLabel(i).big.length <= 4, i.short);
  assert.ok(course.sources.some((s) => /91\.125/.test(s.title)));
  assert.ok(course.sources.some((s) => /4-3-13/.test(s.title) && /Table 4-3-1/.test(s.title)));
  assert.ok(course.sources.some((s) => /25C/.test(s.title)));
});

// 14 CFR 91.125 (eCFR, checked 2026-12-28) and AIM Table 4-3-1.
test('facts: the 91.125 table, ground and flight columns', () => {
  assert.deepEqual(Object.keys(SIGNALS), ['green', 'green-flash', 'red', 'red-flash', 'white-flash', 'alt']);
  const g = MEANINGS.ground, a = MEANINGS.air;
  assert.match(g.green, /^Cleared for takeoff$/);
  assert.match(a.green, /^Cleared to land$/);
  assert.match(g['green-flash'], /^Cleared to taxi$/);
  assert.match(a['green-flash'], /^Return for landing$/);
  assert.match(g.red, /^Stop$/);
  assert.match(a.red, /Give way to other aircraft and continue circling/);
  assert.match(g['red-flash'], /Taxi clear of the runway in use/);
  assert.match(ITEMS.find((i) => i.id === 'a-green-flash').text, /steady green will follow at the proper time/);
  assert.match(a['red-flash'], /Airport unsafe.*do not land/);
  assert.match(g['white-flash'], /Return to your starting point on the airport/);
  assert.match(a['white-flash'], /Not used/);
  assert.equal(g.alt, 'Exercise extreme caution');
  assert.equal(a.alt, 'Exercise extreme caution');
});

test('facts: procedures (AIM 4-3-13, 6-4-2; PHAK 25C ch. 14)', () => {
  const by = Object.fromEntries(PROCEDURES.map((p) => [p.id, p]));
  assert.match(by['ack-day'].text, /ailerons or rudder/);
  assert.match(by['ack-night'].text, /landing light or the navigation lights/);
  assert.match(by['nordo-7600'].text, /7600/);
  assert.match(by['nordo-arrive'].text, /outside \(or above\) the Class D.*traffic.*light signals/);
  assert.match(by['night-attention'].text, /landing light.*clear of the active runway/);
});

test('signal patterns are drawn right: steady, flashing, alternating red/green', () => {
  assert.deepEqual(timeline('green', 4), ['G', 'G', 'G', 'G']);
  assert.deepEqual(timeline('green-flash', 4), ['G', null, 'G', null]);
  assert.deepEqual(timeline('red', 4), ['R', 'R', 'R', 'R']);
  assert.deepEqual(timeline('red-flash', 4), ['R', null, 'R', null]);
  assert.deepEqual(timeline('white-flash', 4), ['W', null, 'W', null]);
  assert.deepEqual(timeline('alt', 4), ['R', 'G', 'R', 'G']);
  // Colors: green is green (G channel dominant), red is red, white is near white.
  const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const [gr, gg, gb] = rgb(LAMP.G); assert.ok(gg > 200 && gg > gr * 2 && gg > gb, LAMP.G);
  const [rr, rg, rb] = rgb(LAMP.R); assert.ok(rr > 200 && rg < 80 && rb < 80, LAMP.R);
  const w = rgb(LAMP.W); assert.ok(Math.min(...w) > 200, LAMP.W);
  // Flashing lamps animate; steady lamps do not; alternating has a red and a green layer half a cycle apart.
  assert.ok(!/lgw-flash/.test(sceneHtml({ signal: 'green', where: 'ground' }, 200).split('</style>')[1]));
  assert.ok(/class="lgw-flash"/.test(sceneHtml({ signal: 'red-flash', where: 'air' }, 200)));
  const alt = sceneHtml({ lamp: 'alt' }, 120);
  assert.ok(/class="lgw-flash"><circle[^>]*fill="#ff2d2d"/.test(alt) && /class="lgw-flash2"><circle[^>]*fill="#27f08e"/.test(alt));
});

test('every prompt accepts its solution, rejects a wrong answer, and offers distinct options', () => {
  const rng = makeRng(91);
  for (let round = 0; round < 40; round++) {
    for (const item of ITEMS) {
      for (const mode of item.group === 'radio' ? ['meaning'] : ['meaning', 'which']) {
        const p = makePrompt(item.id, rng, mode, 'Which signal?');
        assert.equal(p.answer.type, 'choose');
        const n = p.answer.options.length;
        assert.ok(n >= 2 && n <= 4, item.id);
        assert.equal(p.check(p.solution).correct, true, item.id);
        assert.equal(p.check((p.solution + 1) % n).correct, false, item.id);
        if (mode === 'which' && item.group !== 'radio') {
          const sigs = p.answer.options.map((o) => o.scene.lamp);
          assert.equal(new Set(sigs).size, n, item.id + ' distinct signals');
          assert.equal(sigs[p.solution], item.signal);
        } else {
          const labels = p.answer.options.map((o) => o.label);
          assert.equal(new Set(labels).size, n, item.id + ' distinct');
          if (item.meaning) {
            assert.equal(labels[p.solution], item.meaning);
            // No other option is also right for this signal and place.
            assert.equal(labels.filter((l) => l === MEANINGS[item.where][item.signal]).length, 1);
          }
        }
      }
    }
  }
});

test('intro cards teach the meaning with a picture, no emoji', () => {
  for (const item of ITEMS) {
    const intro = course.intro(item.id);
    assert.ok(intro.title && intro.text && intro.scene && intro.answer, item.id);
    if (item.meaning) assert.equal(intro.answer, item.meaning);
    const svg = sceneHtml(intro.scene, 200);
    assert.ok(svg.startsWith('<svg') && /aria-label/.test(svg), item.id);
    assert.ok(!/[\u{1F000}-\u{1FFFF}]/u.test(svg), item.id);
  }
});

test('no brand names or make/model names in course text', () => {
  const all = JSON.stringify(ITEMS) + JSON.stringify(course.sources) + course.summary;
  assert.ok(!/cessna|piper|skyhawk|cherokee|beech|cirrus|garmin|jeppesen|\bE6B\b/i.test(all));
});

test('the airplane is the 3D trainer (a plane3d still), never a drawn silhouette', async () => {
  const { PLANES } = await import('../src/courses/lightgun/draw.js');
  const scenes = [...ITEMS.map((i) => course.intro(i.id).scene)];
  const rng = makeRng(9);
  for (let r = 0; r < 20; r++) for (const i of ITEMS) { const p = makePrompt(i.id, rng); if (p.scene) scenes.push(p.scene); }
  let planes = 0;
  for (const sc of scenes) {
    const svg = sceneHtml(sc, 280);
    assert.ok(!/<path d="M-22 0 Q-20 -6/.test(svg), 'no drawn airplane');
    for (const m of svg.matchAll(/data-plane="([a-z-]+)"/g)) { planes++; assert.ok(PLANES[m[1]], m[1]); assert.ok(PLANES[m[1]].transparent && PLANES[m[1]].from, m[1]); }
  }
  assert.ok(planes > 20, String(planes));
  // on the ground the wheels are down; in flight the gear is up
  assert.ok(!PLANES.ground.flight && PLANES.air.flight);
});

test('the scene-setting figure sits on one intro card only, never on a question', () => {
  const withFig = ITEMS.filter((i) => course.intro(i.id).scene?.figure);
  assert.deepEqual(withFig.map((i) => [i.id, course.intro(i.id).scene.figure]), [['nordo-arrive', 'lightgun-tower-cab']]);
  const rng = makeRng(4);
  for (let r = 0; r < 40; r++) for (const i of ITEMS) assert.ok(!makePrompt(i.id, rng).scene?.figure, i.id);
});
