# Testing

**Testing your course, in 3 lines:**

1. Put your browser test in your course folder: `src/courses/<id>/course.browser.mjs` (copy one from another course).
2. Run `npm run test:course -- <id>`. It serves the site itself, runs your unit tests, your browser test and the generic checks for your course, and should finish in about a minute.
3. Nothing else to edit: registering the course in `src/courses/index.js` is what makes fit, leak, phone and export/import check it.

Lewis's rule: the full run for everything must never take more than 5 minutes. Test your own work, not everyone else's.

## Commands

| Command | Runs | Time |
|---|---|---|
| `npm test` | every node unit test (`test/*.test.mjs`, `src/courses/*/*.test.mjs`), no browser | seconds |
| `npm run test:course -- <id> [<id> ...]` | that course: its unit tests (`test/<id>.test.mjs`, `test/<id>-*.test.mjs`, `src/courses/<id>/*.test.mjs`, plus its rows of `contract.test.mjs` and `answer-leak.test.mjs`), its own browser suites, and the generic checks for it | about 1 minute |
| `npm run test:framework` | all unit tests, then the app shell on sample courses: the drill flows on phonetic (`test/browser.mjs`), platform (`test/platform-browser.mjs`: interactive miss and export/import on `_example`), any other `test/*-browser.mjs` (landing, catalog), and fit + leak for phonetic and `_example` | 1-2 minutes |
| `npm run test:all` | unit + framework + the generic checks (fit, leak, untimed, "?" = learning, phone, export/import) for every registered course, sampled. Each course's own suites run in `test:course`; add `--own` to include them (slower) | under 5 minutes, enforced |
| `npm run test:live -- <id>` | after a release: that course's own suites + the drill smoke against the live Pages URL (no id: the framework suites) | about 1-2 minutes |

Options for all of them: `--base URL` (test a running site, such as the live URL, instead of serving the checkout), `--seed N` (replay a sampled run), `--exhaustive` (fit and leak walk every item: slow, use it for your own course after a layout change), `--shots DIR` (screenshots), `--jobs N` (pages in parallel), `--budget S`, `--no-unit`, `--no-lighttest`.

Every run prints one line per part, the slowest parts, the elapsed time and the seed, and FAILS when it is over its budget (test:all 300 s, test:framework 150 s, test:course 180 s, test:live 150 s). Time spent waiting for the machine-wide browser lock is not counted. Logs go to `$TMPDIR/gs-tests-<time>/` (or `--out DIR`).

## How it is built

- `scripts/test.mjs` is the runner. It serves the checkout from inside its own process on a free port (nothing to start or kill), launches **one** Chromium and runs the parts in several pages at once (one browser context per part).
- On a shared machine with `lighttest`, the runner wraps itself in `lighttest --browser` **once**, around the whole run, not per suite.
- `test/lib/harness.mjs` is the shared harness. A suite file ends with `export default suite(name, async (t) => { ... })` and `standalone(import.meta, run)`, so `node <file> [base-url|local] [shots]` still runs it alone. `t` has `check`, `log`, `newPage`, `newContext`, `idle`, `quick`, `exhaustive`, `seed`; the harness also exports `selectCourse`, `appReady`, `meetAll`, `registeredCourses`.
- **Open courses by route, never by the picker.** `await selectCourse(page, id)` (harness) sets `#<id>` the way the home page does; course lists come from `src/courses/index.js` (`registeredCourses()`). The course view may not have a `#course` drop-down.
- **Boot:** `await appReady(page)` after every `goto`: `window.groundSchool` appears a little after the load event (and a stalled boot is reloaded once). Contexts use reduced motion, so the 3D airplane draws still frames instead of a software-GL animation loop; pass `{ reducedMotion: 'no-preference' }` to test motion. In `test:all` and `test:framework` contexts also have no WebGL (the 3D airplane shows its text fallback: software GL blocked pages for seconds on a busy machine); `test:course` keeps WebGL, so a 3D course's real drawing is checked there.
- **Graded results:** `answeredResult(page, ms, st.serial)` returns what the page showed when the answer was graded, even if it has moved on (right answers advance after 500 ms).
- **No fixed sleeps for idle checks.** Contexts get Playwright's clock: `await t.idle(page, 13000)` fast-forwards 13 s of "no key pressed" instantly, so "an idle question is never scored" costs nothing. Wait on rendered state (`state.serial`, `state.answered`, a selector), not on time.

## Generic checks (every course, by id)

| Check | File | Default (sampled) | `--exhaustive` |
|---|---|---|---|
| fit: no scrolling at 1280x700 and 1440x760 for the intro, the question, after "?" and after a miss | `test/fit-browser.mjs` | one item per level, chosen with the seed; one prompt per mixed level; one tool question | every item of every level, tool questions 3 times |
| leak: nothing on screen gives the answer away; the item's name shows after answering; once per course, a question left alone 13 s is not scored and "?" then the right answer is a learning result | `test/leak-browser.mjs` | 3 questions per level, page seed from the run seed | 12 per level at seed 11, airport at both sizes |
| phone: 390x844 touch, nothing wider than the screen, taps answer | `test/phone-browser.mjs` | picture courses, 4-6 answers | same |
| export/import: every card comes back | `test/platform-browser.mjs` (`roundTripCourse`), run on the leak page | same | same |

`test/answer-leak.test.mjs` (a unit test) still sweeps every course, level and prompt type for leaks without a browser, so sampling the browser leak check loses little.

The rules these keep: no scrolling at 1280x700 / 1440x760, no answer before answering, phone width, untimed (an idle question is never scored), "?" counts as learning.

## Where a course's tests live

- Browser: `src/courses/<id>/*.browser.mjs`, every such file is one suite (the plotter has `course.browser.mjs` for the course and `tool.browser.mjs` for the tool's own page). Phonetic is a single-file course; its browser suite is the framework's drill test, `test/browser.mjs`.
- Older branches that still add `test/<id>-browser.mjs` (a standalone script) keep working: the runner finds it as a fallback and runs it as a child process. Move it into the course folder when convenient.
- Unit: `test/<id>.test.mjs` (or `src/courses/<id>/*.test.mjs`).
- `t.quick` is true when own suites run inside `test:all --own`: a course suite may answer fewer prompts then. Keep the full walk for `test:course`.
- Why `test:all` leaves own suites out: on a busy shared machine (load 40+) they are 60% of the work and pushed the full run to 8 minutes. The rules every course must keep are checked generically for every course; what is special to one course (its drags, its tool) is checked by that course's own test before it is released.

## Releases

The whole release procedure: [RELEASING.md](RELEASING.md).

- Before a release: `npm run test:course -- <id>` for a course; `npm run test:framework` when the app shell changed; `npm run test:all` when you are unsure (under 5 minutes).
- After a rebase that only touched registry lines: `npm test`.
- After the Pages build (wait for `gh api repos/lewismoten/avioweave-ground-school/pages/builds/latest` to say `built` for your merge): `npm run test:live -- <id>` for a course, `npm run test:live` for a framework release.
- `scripts/suites.sh <base-url> <outdir> [name ...]` is a thin wrapper for older release scripts: course ids (or `<id>-browser`) run as `test:course`, other suite names run `test:framework`, no names run `test:all`.

## Playwright

The runners need Playwright with Chromium, found through `NODE_PATH` or a sibling `../anywhere-store/node_modules`.

## The drill test, the landing page and the listen check

The drill test (`test/browser.mjs`, on the phonetic course) mocks audio and speech recognition, checks that a new profile is never tested on an item before its intro card, answers 10 letters in a row with single keys (each prompt playing by itself after Start), checks intros wait for their key, that a fresh profile left idle for 30 seconds records no miss, the ? reveal, timed practice, pause and the cheat sheet, answers right and wrong in every mode, reloads to check that progress is kept, exports and imports progress, checks that the page fits 1440x760 and 1280x700 without scrolling, and saves screenshots.

The landing page is a catalog and may scroll; the no-scroll rule applies inside a course. Browser tests load `?seed=N`, which starts in the course view (so the fit check never measures the catalog); `test/landing-browser.mjs` (part of `npm run test:framework`) checks the catalog's widths and that every released card opens its course.

`python3 scripts/listen_check.py` checks each voice clip's decoded length against `audio/manifest.json`; with
`--whisper small.en` (needs faster-whisper) it also runs every clip through a speech recognizer. Last listen check (v0.1.0, `docs/listen-check.json`): all 344 clips decode to their manifest length (normal clips average 0.78 s, fast 0.61 s). A general-purpose recognizer (faster-whisper `small.en`, CPU) wrote the expected word for 150 of the 172 normal-speed clips (87%): 40/43 for voices A and B, 33/43 for C, 37/43 for D. Most misses are near-spellings of single words heard with no context ("kabek", "zulo", "yankie", "5th"); "fower" is written as plain "four", and "fife" is often misheard ("vives"), which is expected from a recognizer that was never taught the aviation forms. A UK male voice that scored 30/43 was replaced before release.
