// Radio calls: phrase templates, a fictional location, and a grader for
// spoken (or typed) calls. Pure, no DOM.
//
// Templates use the same {placeholder} style as the AvioWeave Radio Chatter
// library ({airportName}, {callsign}, {runway}, ...), and LOCATION has the
// shape of one of its location packs, so this course can switch to that
// library's phrases, location packs and voices later without changing its
// items. See README.md in this folder.

import { score, normalize } from '../../scorer.js';

/** The fictional airport this course uses. All data made up; not for navigation. */
export const LOCATION = {
  id: 'fictional-millbrook',
  airportName: 'Millbrook',
  towered: false,
  ctaf: '122.7',
  unicom: '122.7',
  awos: '119.025',
  runways: ['3', '21'],
  patternAltitudeAgl: 1000,
  elevation: 980,
  // A towered neighbor for readbacks.
  tower: { name: 'Cedar Gap', ground: '121.65', tower: '118.45', atis: '127.15', runways: ['17', '35'] },
  departure: '124.35',
  fiction: true
};

/** Our airplane. Spoken full: "Skyhawk one two three alfa bravo"; short: "Skyhawk three alfa bravo". */
export const AIRCRAFT = { type: 'Skyhawk', nNumber: '123AB', short: '3AB' };

const SPELL = { A: 'alfa', B: 'bravo', C: 'charlie', D: 'delta', E: 'echo', F: 'foxtrot', G: 'golf', H: 'hotel', I: 'india', J: 'juliett', K: 'kilo', L: 'lima', M: 'mike', N: 'november', O: 'oscar', P: 'papa', Q: 'quebec', R: 'romeo', S: 'sierra', T: 'tango', U: 'uniform', V: 'victor', W: 'whiskey', X: 'xray', Y: 'yankee', Z: 'zulu' };
const DIG = ['zero', 'one', 'two', 'tree', 'four', 'five', 'six', 'seven', 'eight', 'niner'];
/** "123AB" -> "one two tree alfa bravo" (radio words). */
export function sayChars(s) {
  return [...String(s)].map((c) => (/\d/.test(c) ? DIG[Number(c)] : c === '.' ? 'point' : SPELL[c.toUpperCase()] || c)).join(' ');
}
/** Runway "3" -> "three", "21" -> "two one"; spoken digit by digit. */
export const sayRunway = (r) => sayChars(String(r));

/** Fill {placeholders}. */
export function fill(template, vars) {
  return template.replace(/\{(\w+)\}/g, (_, k) => (vars[k] !== undefined ? String(vars[k]) : `{${k}}`));
}

// ---------------- grading ----------------
//
// A call is a list of parts ("slots"), each with the ways it may be said.
// The learner's words are searched for every part in order; extra words
// ("uh", "and") are fine. Each part is matched with the page's own scorer,
// score(..., { spoken: true }), so radio numbers and sound-alikes the speech
// recognizer writes ("tree", "niner", "for") count the same as on the Speak
// path of the phonetic course.

/**
 * slot(name, ...ways): ways are plain strings ("left downwind").
 * opts: { optional: true } for parts that are nice but not required.
 */
export function slot(name, ways, opts = {}) {
  const list = Array.isArray(ways) ? ways : [ways];
  const toks = list.map((w) => normalize(w, { spoken: true }).tokens);
  const words = list.map((w) => w.trim().split(/\s+/).length);
  return { name, ways: list, tokens: toks[0], alternatives: toks.slice(1), minWords: 1, maxWords: Math.max(...words) + 3, ...opts };
}

/** Words of a transcript, with punctuation that recognizers add removed. */
function wordsOf(text) {
  return String(text || '').replace(/[,;:!?]/g, ' ').trim().split(/\s+/).filter(Boolean);
}

function findSlot(s, words, from) {
  for (let i = from; i < words.length; i++) {
    for (let n = s.minWords; n <= s.maxWords && i + n <= words.length; n++) {
      const chunk = words.slice(i, i + n).join(' ');
      if (score(s, chunk, { spoken: true }).correct) return { at: i, end: i + n };
    }
  }
  return null;
}

/**
 * gradeCall(slots, transcript) -> { correct, found: [names], missing: [names], outOfOrder: bool }
 * Every required slot must be there. Parts said out of order still count
 * (outOfOrder is reported), except the opening "who you are calling".
 */
export function gradeCall(slots, transcript) {
  const words = wordsOf(transcript);
  const found = [], missing = [];
  let pos = 0, outOfOrder = false;
  for (const s of slots) {
    let hit = findSlot(s, words, pos);
    if (!hit && pos > 0 && !s.first && !s.last) { hit = findSlot(s, words, 0); if (hit) outOfOrder = true; }
    if (hit) { found.push(s.name); pos = Math.max(pos, hit.end); }
    else if (!s.optional) missing.push(s.name);
  }
  return { correct: missing.length === 0 && words.length > 0, found, missing, outOfOrder };
}

/** Pick the best of several recognizer alternatives (like the phonetic Speak path). */
export function gradeBest(slots, alternatives) {
  let best = null;
  for (const t of alternatives) {
    const r = gradeCall(slots, t);
    if (!best || r.correct || r.missing.length < best.r.missing.length) best = { t, r };
    if (r.correct) break;
  }
  return best || { t: '', r: gradeCall(slots, '') };
}

// ---------------- common slots ----------------

export const callsignSlot = (ac = AIRCRAFT, name = 'your callsign') => slot(name, [
  `${ac.type} ${sayChars(ac.nNumber)}`, `november ${sayChars(ac.nNumber)}`, sayChars(ac.nNumber), `cessna ${sayChars(ac.nNumber)}`
]);
/** After ATC has shortened it: type plus the last three, or the full callsign. */
export const shortCallsignSlot = (ac = AIRCRAFT) => slot('your callsign', [
  `${ac.type} ${sayChars(ac.short)}`, sayChars(ac.short), `${ac.type} ${sayChars(ac.nNumber)}`, `november ${sayChars(ac.nNumber)}`, sayChars(ac.nNumber)
]);
export const runwaySlot = (r) => slot(`runway ${sayRunway(r)}`, [`runway ${sayRunway(r)}`, `runway ${r}`]);
export const trafficSlot = (name, opts = {}) => slot(`"${name} traffic"`, [`${name} traffic`], { first: true, ...opts });
export const airportEndSlot = (name) => slot(`"${name}" again at the end`, [name], { last: true });
