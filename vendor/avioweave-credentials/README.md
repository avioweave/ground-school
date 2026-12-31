# @avioweave/credentials

A tiny shared-origin storage **protocol** + JS helper so one [AvioWeave](https://github.com/avioweave)
school can recognize a course a learner already completed via a *different* school, and skip
making them retake it.

**This is not a backend.** There is no server, no account system, no sync code. It exists
because of one fact, already confirmed live: every AvioWeave school demo site is published
under **one real browser origin** as different paths —

```
https://avioweave.github.io/ground-school/
https://avioweave.github.io/boating-school/
https://avioweave.github.io/driving-school/
```

Browser storage (`localStorage`, IndexedDB) is scoped to the **origin**, not the path. A value
written by `ground-school`'s page is *already* readable by `boating-school`'s page on load, with
zero coordination between their codebases — because, from the browser's point of view, they're
the same site. This package just gives that fact a frozen key format and a two-function API so
every school repo reads and writes it the same way instead of hand-rolling keys.

Part of the [AvioWeave](https://github.com/avioweave) family.

## Install

```sh
npm install --save-dev github:avioweave/credentials#v0.1.0
```

No build step, no dependencies. Static sites (like `ground-school`) vendor the one source file
into their own repo the same way they vendor `avioweave-hangar`/`avioweave-people` — see
"Wiring a school into this" below.

## Protocol: the frozen storage-key namespace

Every completion record lives at exactly one `localStorage` key:

```
avioweave.schools.v1.<schoolRepo>.<courseId>
```

- `v1` is the **namespace version**. It is frozen: existing `v1` keys and their JSON shape never
  change meaning. A breaking change to the record shape ships as `v2` with its own prefix,
  read by readers that understand it, so `v1` data already on learners' machines keeps working.
- `<schoolRepo>` is the GitHub repo name of the school that owns the course, e.g.
  `ground-school`, `boating-school`, `driving-school`.
- `<courseId>` is that repo's own course id (whatever it already uses internally — for
  `ground-school` this is the id in its course registry, e.g. `written-test`).
- Neither segment may contain a `.` (keeps the key unambiguous to parse; `keyFor()` throws if
  you try).

The stored value is JSON:

```json
{ "v": 1, "schoolRepo": "ground-school", "courseId": "written-test", "score": 0.95, "completedAt": 1735689600000 }
```

- `score`: optional, 0–1 or any school-defined number; `null` if the school doesn't track one.
- `completedAt`: ms since epoch.

### API

```js
import { recordCompletion, getCompletion, isCompletedAnywhere, keyFor } from '@avioweave/credentials';

// Called by the OWNING school, once, when its own progress tracking decides the course is done.
recordCompletion('ground-school', 'written-test', { score: 0.95, completedAt: Date.now() });

// Called by ANY school (including the owning one) to check a specific course:
getCompletion('ground-school', 'written-test');
// -> { v: 1, schoolRepo: 'ground-school', courseId: 'written-test', score: 0.95, completedAt: ... }
// -> null if never completed (or storage unavailable, or the record is corrupt JSON)

// Called by a school rendering a course that declares `satisfiedBy` (see below): checks every
// listed equivalent and returns the first match, with its label attached.
isCompletedAnywhere([{ repo: 'ground-school', courseId: 'written-test', label: 'Ground School' }]);
```

`keyFor(schoolRepo, courseId)` returns the exact key string, for a school that wants to read/
write through its own storage wrapper instead of this module's functions directly.

All functions accept an optional `{ store }` to use instead of `globalThis.localStorage` — this
is how the test suite proves cross-school reads without a real browser (see
`test/credentials.test.mjs`), and how a school could point at `sessionStorage` or any other
object implementing `getItem`/`setItem` if it ever needed to.

## Catalog schema addition: `satisfiedBy`

A course entry in a school's `catalog.json` (or equivalent course registry) may declare an
optional `satisfiedBy` array:

```json
{
  "id": "written-test",
  "title": "FAA Written Test Prep",
  "satisfiedBy": [
    { "repo": "some-other-school", "courseId": "equivalent-course-id", "label": "Some Other School → Equivalent Course" }
  ]
}
```

Meaning: **this course is the same material as that one elsewhere.** Each entry:

| field      | meaning                                                              |
|------------|-----------------------------------------------------------------------|
| `repo`     | the other school's GitHub repo name                                   |
| `courseId` | that school's id for the equivalent course                            |
| `label`    | human-readable name to show the learner (e.g. in "Already covered via ...") |

This field is **purely additive and documentation/UI-only here** — this package doesn't render
anything. A school's own catalog/course UI is responsible for checking
`isCompletedAnywhere(course.satisfiedBy)` when it renders a course card and, if satisfied,
showing something like "Already covered via **Ground School → FAA Written Test Prep**" instead
of (or alongside) "Take it here."

No duplication is required at authoring time — a school lists the equivalence once; it does not
need to import or copy the other school's item bank.

## Real worked example: Ground School × Randolph-Macon Academy

This is the concrete case the `satisfiedBy` field exists for, not a hypothetical.

[`avioweave/ground-school`](https://github.com/avioweave/ground-school) has a course that
prepares learners for the real FAA Private Pilot **Airman Knowledge Test** (the written exam).

[Randolph-Macon Academy](https://www.rma.edu/) runs a real, published **Aviation Pathway** for
its students:

```
Exploring Aviation  →  Ground School  →  Drone Applications
```

R-MA's own site states its Ground School course **prepares students for the actual FAA Private
Pilot Airman Knowledge Test** — the same real-world credential `avioweave/ground-school`'s
written-test course targets. That is a genuine, documented equivalence between two real
institutions' coursework, not two repos pretending to agree.

R-MA is not an AvioWeave repo and we don't control its systems, so this side of the equivalence
is **documentation-only** — it can't call `recordCompletion`/`getCompletion` itself. What it
proves is that the `satisfiedBy` field models something that already exists in the real world:
two different programs legitimately teaching the same material toward the same real
certification. Inside the AvioWeave family, the exact same mechanism applies between any two
*of our own* schools that happen to overlap — that's the part this package actually wires up:

```json
{
  "id": "written-test",
  "title": "FAA Written Test Prep",
  "satisfiedBy": [
    {
      "repo": "ground-school",
      "courseId": "written-test",
      "label": "Ground School → FAA Written Test Prep (R-MA's own Aviation Pathway teaches to the same FAA Airman Knowledge Test)"
    }
  ]
}
```

A future AvioWeave school whose own content legitimately overlaps `ground-school`'s written-test
course (not R-MA — R-MA isn't ours to integrate) would list `ground-school`/`written-test` in its
own catalog's `satisfiedBy`, and `isCompletedAnywhere()` on that school's page would immediately
see a learner's `ground-school` completion with zero changes to `ground-school` itself.

## Wiring a school into this (what `ground-school` actually did)

1. Add as a `devDependency`: `"@avioweave/credentials": "github:avioweave/credentials#v0.1.0"`.
2. A static site with no bundler vendors the one source file (same pattern as
   `vendor/anywhere-store/`, `vendor/avioweave-hangar/`): copy `src/index.js` to
   `vendor/avioweave-credentials/credentials.js` and import it from there.
3. Call `recordCompletion(schoolRepo, courseId, { score, completedAt })` at the exact moment the
   school's own progress logic already decides a course is complete. `ground-school`'s
   `src/progress.js` computes a `mastered` stage with a `completedAt` timestamp; `src/app.js`
   calls `recordCompletion` right beside the existing line that stamps its own
   `state.settings.completed[courseId]` — same event, same timestamp, one new call.
4. Never read `satisfiedBy`/other schools' completions as a requirement to ship step 3 — writing
   your own completions is useful on its own, before any other school lists you in its
   `satisfiedBy`.

## Design notes / non-goals

- No login, no accounts: anonymous, per-browser, exactly like every school's own progress
  tracking already is.
- No change to any existing school's own per-pack storage format. This is a separate, additive
  namespace that sits alongside (never replaces) `ground-school`'s own `avioweave-ground-school`
  storage id, `boating-school`'s, etc.
- `localStorage` is origin-wide and unencrypted; don't put anything in a completion record you
  wouldn't be fine with any script on the same origin reading. `score`/`completedAt` only, by
  design — no names, no answers, no PII.
- GitHub Pages serves every AvioWeave school from the *same* `avioweave.github.io` origin only
  as long as they stay under that one GitHub Pages site. A school that ever moves to its own
  custom domain drops out of the shared origin and this protocol stops reaching it automatically
  (it would need its own cross-origin mechanism — out of scope here).
