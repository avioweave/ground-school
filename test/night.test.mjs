import test from 'node:test';
import assert from 'node:assert/strict';
import course, { ITEMS, MISS, makePrompt, BEACONS, PCL, RULES } from '../src/courses/night/index.js';
import { sceneHtml } from '../src/courses/night/draw.js';
import { BEACON_SEQ } from '../src/courses/airport/draw.js';
import { COURSES } from '../src/courses/index.js';
import { makeRng } from '../src/drill.js';

test('night course is registered and sized for the grid', () => {
  assert.ok(COURSES.includes(course));
  assert.ok(ITEMS.length >= 15 && ITEMS.length <= 36, String(ITEMS.length));
  for (const i of ITEMS) assert.ok(course.gridLabel(i).big.length <= 4, i.short);
  assert.equal(new Set(ITEMS.map((i) => i.id)).size, ITEMS.length);
  for (const src of ['1.1', '61.57', '91.209', '2-1-8', '2-1-9', '4-3-24', '8-1-6', '25C', '8083-3C']) {
    assert.ok(course.sources.some((s) => s.title.includes(src)), src);
  }
});

test('no hand-drawn airplanes: airplane pictures wait for the shared 3D model', () => {
  for (const i of ITEMS) {
    const scenes = [course.intro(i.id).scene, ...Array.from({ length: 20 }, (_, k) => makePrompt(i.id, makeRng(k)).scene)].filter(Boolean);
    for (const sc of scenes) assert.ok(!['lights', 'position'].includes(sc.view), i.id);
  }
});

test('facts: beacons, runway lights and radio-controlled lighting (AIM 2-1-4, 2-1-8, 2-1-9)', () => {
  assert.equal(BEACONS.land.flashes, 'White and green');
  assert.equal(BEACONS.water.flashes, 'White and yellow');
  assert.match(BEACONS.military.flashes, /Two quick white/);
  assert.equal(BEACONS.heliport.flashes, 'Green, yellow and white');
  // The beacon drawing reused from the airport course shows the same colors.
  assert.deepEqual([...new Set(BEACON_SEQ.civil)], ['white', 'green']);
  assert.deepEqual([...new Set(BEACON_SEQ.water)], ['white', 'yellow']);
  assert.deepEqual([...new Set(BEACON_SEQ.heliport)].sort(), ['green', 'white', 'yellow']);
  assert.equal(PCL[7], 'Highest intensity available');
  assert.equal(PCL[3], 'Lowest intensity available');
  assert.equal(PCL.minutes, 15);
  assert.equal(PCL.window, 5);
  const by = Object.fromEntries(ITEMS.map((i) => [i.id, i]));
  assert.match(by['rwy-lights'].text, /2,000 feet/);
  assert.match(by['rwy-lights'].text, /half the runway/);
  assert.match(by['bcn-day'].text, /3 miles/);
  assert.match(by['bcn-day'].text, /1,000 feet/);
  assert.match(by['pcl-7'].text, /7 clicks within 5 seconds/);
});

test('facts: the night rules (14 CFR 1.1, 61.57(b), 91.151, 91.209) and night vision (AIM 8-1-6)', () => {
  assert.equal(RULES.positionLights, 'From sunset to sunrise');
  assert.match(RULES.night, /civil twilight/);
  assert.equal(RULES.currencyWindow, '1 hour after sunset to 1 hour before sunrise');
  assert.deepEqual(RULES.currency, { takeoffs: 3, landings: 3, fullStop: true, days: 90 });
  assert.equal(RULES.nightFuelMinutes, 45);
  assert.equal(RULES.dayFuelMinutes, 30);
  assert.equal(RULES.darkAdaptMinutes, 30);
  assert.equal(RULES.visionAltitude, 5000);
  const by = Object.fromEntries(ITEMS.map((i) => [i.id, i]));
  assert.match(by.currency.text, /3 takeoffs and 3 landings to a full stop/);
  assert.match(by.currency.text, /sole pilot/);
  assert.match(by.anticollision.text, /day and night/);
  assert.match(by['lights-on'].text, /10,000 feet/);
  assert.match(by['lights-runway'].text, /except the landing lights/);
  assert.match(by['night-def'].text, /6 degrees/);
});

test('every prompt accepts its solution, rejects a wrong answer and never leaks', () => {
  const rng = makeRng(17);
  for (let round = 0; round < 60; round++) {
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
      assert.ok(p.text.length <= 60, `${item.id}: answer "${p.text}" is long for a 1280x700 miss screen`);
      for (const o of p.answer.options) assert.ok(o.label.length <= 60, o.label);
      assert.ok(!p.question.toLowerCase().includes(p.text.toLowerCase()), `${item.id}: ${p.question}`);
      if (p.scene) assert.ok(p.scene.plane || sceneHtml(p.scene, 200).startsWith('<svg'), item.id);
    }
  }
});

test('every miss has a one-line MISS text of 110 characters or less', () => {
  for (const i of ITEMS) {
    assert.ok(MISS[i.id], i.id);
    assert.ok(MISS[i.id].length <= 110, `${i.id}: ${MISS[i.id].length}`);
    const p = makePrompt(i.id, makeRng(3));
    assert.equal(p.check(-1).detail, MISS[i.id]);
  }
});

test('white room: US spelling, no brand names, intros for every item', () => {
  const all = JSON.stringify(ITEMS) + JSON.stringify(MISS) + course.summary;
  assert.doesNotMatch(all, /colour|favour|metre|centre|aeroplane|licence/i);
  assert.doesNotMatch(all, /Cessna|Piper|Skyhawk|Cherokee|Beech|Cirrus|Garmin|November 1/);
  for (const i of ITEMS) {
    const intro = course.intro(i.id);
    assert.ok(intro.title && intro.text && intro.answer, i.id);
    if (intro.scene) assert.ok(intro.scene.plane || sceneHtml(intro.scene, 200).startsWith('<svg'), i.id);
  }
});
