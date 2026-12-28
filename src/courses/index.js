// Course registry. A course is data plus a few functions:
//   { id, title, summary, items: [{id, kind, token, word, say, note}],
//     levels: [{id, title, pool, unlock, make(ctx)}], tokens, confusable,
//     spokenWord(token), spokenText(tokens), itemForToken(token), sources }
// To add a course, write a module like ./phonetic.js and add it below.
import phonetic from './phonetic.js';

export const COURSES = [phonetic];

export const FUTURE_COURSES = [
  'ATC phraseology',
  'Light-gun signals',
  'Airspace',
  'METAR decoding',
  'Instruments'
];

export function courseById(id) {
  return COURSES.find((c) => c.id === id) || COURSES[0];
}
