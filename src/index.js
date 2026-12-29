// AvioWeave Ground School: a browser flight-school trainer.
export const VERSION = '0.18.0';

export { COURSES, FUTURE_COURSES, courseById } from './courses/index.js';
export { normalize, align, score } from './scorer.js';
export * as scheduler from './scheduler.js';
export { ClipPlayer, staticPlan, pickFormat, browserVoices, speakWithBrowser } from './audio.js';
export { openProgressStore, exportProgress, parseImport, keyToId } from './storage.js';
export { tokensToText, makeChoices, makeRng } from './drill.js';
