import test from 'node:test';
import assert from 'node:assert/strict';
import course, { ITEMS, makePrompt, makeRecording, TEMPLATES } from '../src/courses/radio/index.js';
import { gradeCall, gradeBest, slot, callsignSlot, trafficSlot, runwaySlot, airportEndSlot, sayChars, fill, LOCATION } from '../src/courses/radio/calls.js';
import radioMic from '../src/tools/radio-mic/index.js';
import { COURSES } from '../src/courses/index.js';
import { TOOLS } from '../src/tools/index.js';
import { makeRng } from '../src/drill.js';

test('radio course and mic tool are registered', () => {
  assert.ok(COURSES.includes(course));
  assert.equal(TOOLS['radio-mic'], radioMic);
  assert.ok(ITEMS.length >= 15 && ITEMS.length <= 40, String(ITEMS.length));
  assert.ok(LOCATION.fiction);
  assert.ok(course.sources.some((s) => /Chapter 4/.test(s.title)) && course.sources.some((s) => /25B/.test(s.title)) && course.sources.some((s) => /00-45/.test(s.title)));
});

test('spoken calls: recognizer spellings count, missing parts are named', () => {
  const S = [trafficSlot('Millbrook'), callsignSlot(), slot('"left downwind"', ['left downwind', 'left down wind']), runwaySlot('21'), airportEndSlot('Millbrook')];
  const ok = [
    'Millbrook traffic, November 1 2 3 alpha bravo, left downwind runway 2 1, Millbrook',
    'millbrook traffic skyhawk one two tree alfa bravo left down wind runway two one millbrook',
    'Millbrook traffic uh November 123AB left downwind runway 21 Millbrook',
    'Millbrook traffic november one to three alpha bravo left downwind runway to one Millbrook' // "to" for two
  ];
  for (const t of ok) assert.equal(gradeCall(S, t).correct, true, t);
  const r = gradeCall(S, 'Millbrook traffic, November 123AB, left downwind runway 21');
  assert.equal(r.correct, false);
  assert.deepEqual(r.missing, ['"Millbrook" again at the end']);
  assert.deepEqual(gradeCall(S, 'Millbrook traffic November 123AB left downwind runway 3 Millbrook').missing, ['runway two one']);
  assert.equal(gradeCall(S, '').correct, false);
  // Best of several recognizer alternatives wins, as on the Speak path.
  const best = gradeBest(S, ['mill brook traffic', 'Millbrook traffic November 123AB left downwind runway 21 Millbrook']);
  assert.equal(best.r.correct, true);
});

test('every prompt accepts its solution and rejects a wrong answer', () => {
  const rng = makeRng(41);
  for (let round = 0; round < 25; round++) {
    for (const item of ITEMS) {
      const p = makePrompt(item.id, rng);
      assert.equal(p.check(p.solution).correct, true, `${item.id}: ${JSON.stringify(p.solution)}`);
      if (p.answer.type === 'choose') {
        assert.ok(p.answer.options.length >= 2 && p.answer.options.length <= 4, item.id);
        assert.equal(new Set(p.answer.options.map((o) => o.label)).size, p.answer.options.length, item.id + ' distinct');
        assert.equal(p.check((p.solution + 1) % p.answer.options.length).correct, false);
      } else {
        assert.equal(p.answer.tool, 'radio-mic');
        assert.equal(p.check({ alternatives: [''] }).correct, false, 'nothing said is not right');
        // Drop the last part of the model call: must be wrong (every call ends with a required part).
        const cut = p.solution.alternatives[0].replace(/,[^,]*\.$/, '.');
        assert.equal(p.check({ alternatives: [cut] }).correct, false, `${item.id} cut: ${cut}`);
      }
    }
  }
});

test('facts: recordings decode correctly', () => {
  const rng = makeRng(5);
  for (let i = 0; i < 40; i++) {
    const r = makeRecording(rng);
    assert.ok(r.wdir >= 10 && r.wdir <= 360 && r.wdir % 10 === 0);
    assert.ok(r.dew < r.temp);
    assert.ok(r.alt >= 2960 && r.alt <= 3029);
    if (r.kind === 'atis') assert.ok(r.lines.some((l) => /information/.test(l)) && r.lines.some((l) => /runway/.test(l)));
    else assert.ok(!r.lines.some((l) => /runway/.test(l)), 'AWOS has no runway in use');
    const p = makePrompt('wx-alt', rng);
    assert.match(p.text, /^(29|30)\.\d\d$/);
    const w = makePrompt('wx-wind', rng);
    assert.match(w.text, /^From \d{3}° at \d+ knots/);
  }
  assert.match(fill(TEMPLATES.base, { airportName: 'X', callsign: 'Y', runway: 'two one' }), /^X traffic, Y, left base runway two one, X\.$/);
  assert.equal(sayChars('123AB'), 'one two tree alfa bravo');
});

test('intro cards for every item', () => {
  for (const item of ITEMS) {
    const intro = course.intro(item.id);
    assert.ok(intro.title && intro.text && intro.scene && intro.answer, item.id);
  }
});

test('the ATIS call puts the microphone beside the question (fits 1280x700); calls under small pictures do not', () => {
  for (let i = 0; i < 5; i++) {
    const p = makePrompt('wx-letter', makeRng(40 + i));
    assert.equal(p.answer.tool, 'radio-mic');
    assert.equal(p.answer.options.beside, true);
    assert.ok(p.scene.recording);
  }
  for (const id of ITEMS.filter((it) => it.id !== 'wx-letter').map((it) => it.id)) {
    const p = makePrompt(id, makeRng(7));
    if (p.answer.tool === 'radio-mic') assert.ok(!p.answer.options.beside, id);
  }
});
