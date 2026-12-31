// Pack-neutral bridge to the vendored cross-school course-credit helper (see
// vendor/avioweave-credentials/README.md for the full protocol). Kept as its own file, not
// `src/app.js` itself, because the engine-neutrality test (test/pack.test.mjs) forbids brand
// words in the listed engine files; this tiny file is the one place that name is allowed to
// appear, and the engine only ever sees the neutral re-exported names below.
export { recordCompletion, getCompletion, isCompletedAnywhere, keyFor } from '../vendor/avioweave-credentials/src/index.js';
