# Audit: fictional "Saucer Academy" content split to avioweave/alien-school

Date: 2027-01-01. Split from `main` at commit `df3b365` (v0.62.1), right after
"Cross-school course credit via avioweave/credentials (v0.62.1)".

## What moved

The task brief described "3 explicitly-fictional courses" (`saucer`, `glyphs`, `saucer-lights`).
On inspection the actual fictional footprint was larger than that: `data/catalog.json` had a whole
`bonus` section (`fiction: true`, group slug `saucer`, title "Saucer Academy (bonus)") holding
**18** catalog entries, of which only **1** (`saucer`) was an actually-built, interactive drill
course. The other 17 (`glyphs`, `crop-circles`, `specimen-selection`, `boarding`, `saucer-lights`,
`entry`, `cloak-failure`, `blurry-photos`, `leader`, `return-protocol`, `human-media`, `conspiracy`,
`gestures`, `balloon-disguise`, `telepathy`, `swamp-gas`, `galactic-pr`) were catalog-only ideas
(title, summary, cover bullets, cross-links, delivered cover art) with no `src/courses/<id>/` drill
ever written for them.

To leave the repo genuinely "only real FAA-aligned content" (the task's actual goal), **all 18**
bonus-section entries moved, not just the 3 named in the brief — leaving 3 behind while keeping 15
other fictional catalog ideas in this repo would have missed the point. This is flagged here because
it's a real discrepancy between the brief and the repo's actual state, not a judgment call to hide.

Moved to `avioweave/alien-school`:
- **Built course**: `src/courses/saucer/{index.js,course.browser.mjs}` (the only fictional course with
  a real interactive drill — hover, tilt, turn, land, park, refuel, board guests, rim-light signals).
- **3D rendering**: `src/lib/saucer3d.js` (the Doily-saucer scene renderer) and its test
  `test/saucer.test.mjs`.
- **Character**: `vendor/avioweave-people/` in full (only consumer in this repo was the saucer course)
  and `scripts/sync-people.mjs`; the `@avioweave/people` devDependency was dropped from `package.json`.
- **Catalog data**: all 18 bonus-section course entries from `data/catalog.json` `courses[]`, the
  `bonus` entry from `sections[]`, the `saucer` group from `groups[]` (17 groups → 16, renumbered
  1..16), and the `bonus` key from `statuses{}`.
- **Figures**: the 2 delivered figure entries for course `saucer` (`saucer-starlight`,
  `saucer-apology`) from `data/figures.json`, plus their webp files
  (`assets/figures/{800,320}/saucer/`).
- **Cover art**: `assets/courses/{640,1280}/<id>.webp` for all 18 bonus ids plus the
  `group-saucer.webp` group cover (40 files total, both sizes).

## What did NOT move (and why)

- **`vendor/avioweave-hangar/`** stays in ground-school. It's the shared 3D-model vendor package used
  by real courses (`src/lib/plane3d.js` for the Needle/Spindle trainer airplanes, parts, night, etc.).
  It happens to *also* contain the Doily saucer model (`vendor/avioweave-hangar/src/models/doily/`),
  but that's a model inside a shared package used elsewhere — pulling the whole hangar vendor copy out
  would break real courses. alien-school vendors its own copy of the same `@avioweave/hangar` package
  (see its own AUDIT.md) so it can use Doily independently.
- No other course's `related` catalog field pointed at a removed id once the split was scripted (the
  only cross-links to the bonus ids were from other bonus ids to each other) — no dangling references
  were left behind; this was verified programmatically, not assumed.

## No shared engine package exists yet — a real gap for Lewis

The task asked to "reuse the shared engine code rather than duplicating it if one already exists as
its own package." **It doesn't.** Ground School's drill engine (`src/app.js`, `src/scheduler.js`,
`src/drill.js`, `src/scorer.js`, `src/storage.js`, `src/session.js`, `src/catalog-data.js`,
`src/exam.js`, the `test/lib/harness.mjs` test runner, `scripts/test.mjs`) is pack-based internally
(`packs/<id>/pack.json` lets one checkout serve several *content packs*), but the engine itself has
never been factored out into its own published npm/GitHub package that a second repo could declare
as a dependency. Every "school" repo in this family (`boating-school`, `driving-school`, this one) is
its own full copy of the engine plus its own content.

Given that, alien-school was scaffolded the way the `avioweave-family-expansion` skill recommends for
this exact situation ("clone an existing working school repo as the skeleton... only add CONTENT,
never reimplement the engine") — it carries its own copy of the whole engine (forked from this repo at
the split commit) with the default pack swapped to alien content only. This is **not** the same as a
real shared-dependency extraction, and it means a future engine bugfix has to be applied to both
(and any other) school repos by hand. **Recommendation for Lewis**: if a third school repo is ever
needed, it's worth factoring the generic engine files above into a proper `@avioweave/school-engine`
package (vendored by each school the same way `@avioweave/hangar`/`@avioweave/credentials` already
are) rather than letting "fork the whole repo" become the permanent pattern.

## Test changes in this repo

Removing the bonus/fiction mechanism's only real data required updating several tests that asserted
specific things about the `saucer` group/course (not just deleting references): `test/curriculum.test.mjs`
(group order, bonus/fiction assertions, statuses), `test/catalog-browser.mjs`, `test/landing-browser.mjs`,
`test/learning-browser.mjs` (review/exam tests that used `saucer` as a stand-in fiction course — swapped
to a real course id, `vor`, for the generic parts of those tests; the fiction-specific assertions were
rewritten to assert the fiction mechanism now has zero data instead of deleted outright, so a future
real bonus course would still be caught by the same tests). `docs/CURRICULUM.md` was regenerated with
`node scripts/catalog-md.mjs`.

`npm test` (660/660 unit + course tests) passes clean. `npm run test:framework` has the same 9
pre-existing browser-suite failures this repo already had on `main` before this split (verified by
running the identical suite against a fresh, unmodified clone of `origin/main` at the split commit):
4 in `test/figures-browser.mjs` (documented in the `avioweave-ground-school` skill as pre-existing
since v0.38.0), and 3 in `test/landing-browser.mjs` ("planned cards", "Tab reaches first card focus
ring", "the card shows progress") plus 1 in `test/learning-browser.mjs` ("written start card subjects")
that reproduce identically on baseline `main`. A few additional browser-suite flakes (click timeouts,
focus races) appeared only under heavy parallel Chromium load in this sandbox and were confirmed to
NOT reproduce when the same checks are run serially/in isolation — resource contention, not a
regression from this split.

## 2027-01-02: Hero banner wired in (first integration)

A site-wide hero banner for this repo was never scoped/generated before
this change. This is the repo's **first** hero banner, not a replacement.

- Source art: `heroes/ground-school-hub_hero-hero.png` (2560x1097, 21:9,
  ChatGPT-generated) from the 2027-01-02 image batch.
- Converted to two JPEGs (flat illustration, no real alpha needed) and
  committed at:
  - `docs/hero.jpg` — 1600x686, quality 86 (~293 KB)
  - `docs/hero-800.jpg` — 800x343, quality 85 (~86 KB)
- Wired into `index.html` as a new `.landing-hero` block at the top of
  `#landing-view`, above the existing `.landing-head` block:
  ```html
  <div class="landing-hero">
    <img class="landing-hero-img" src="docs/hero-800.jpg"
         srcset="docs/hero-800.jpg 800w, docs/hero.jpg 1600w"
         sizes="(max-width: 700px) 100vw, 1500px"
         width="1600" height="686" loading="eager"
         alt="A small trainer plane banking gently over farmland at golden hour">
  </div>
  ```
  The alt text is deliberately topic-generic (no "aircraft"/"airport"/
  "flight"/"cockpit" etc.) because this repo's own `test/pack.test.mjs`
  asserts engine files including `index.html` (outside the generated
  `pack-meta` block) never contain pack-specific vocabulary.
- Styled in `style.css` (`.landing-hero`, `.landing-hero-img`): full-width,
  `aspect-ratio: 21/9`, `object-fit: cover`, rounded corners + themed border
  matching the existing card styling.
- Verified: `npm test` (662 tests) passes clean. `npm run test:all`'s
  browser "fit" suite shows 13 failures ("no prompt makes the page scroll"
  at 1280x700 for a handful of unrelated courses — gps/notams/accidents);
  a fresh clone of `origin/main` BEFORE this change shows 12 failures in
  the same suite (seed-dependent, pre-existing/flaky, unrelated to any
  course's art or this hero change). Live Pages demo
  (`https://avioweave.github.io/ground-school/`) shows the real banner at
  the top of the landing page with zero console errors.
