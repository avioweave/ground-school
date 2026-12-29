# Build your own school

The drill engine behind AvioWeave Ground School isn't tied to aviation. Everything topic-specific lives in a
**pack**: the site title, the colors, the course catalog, the courses, the art, the voices and the credits. This
guide takes you from a copy of the repository to your own school on the web, step by step.

The site ships two packs:

- **aviation**, the default: AvioWeave Ground School (`packs/aviation/pack.json`)
- **starter**, a tiny complete example with one course about paint colors (`templates/starter-pack/`). Open it
  with `?pack=starter`, for example https://avioweave.github.io/ground-school/?pack=starter

There is no build step and no server code: plain files that any static web host can serve.

**What the engine gives every pack:** intro cards before testing (with an optional ungraded "guess first"
question: `pretest`, see COURSE-API.md section 7), spaced repetition (boxes 1-5 to master, then 2-week and 6-week
refreshes), untimed questions, "?" to reveal, mixed review (daily, per group, per course), rounds with a break card, "All caught up" when nothing is due, completion stages, the
Progress view with learning paths, export and import of progress, the course catalog with groups and notes pages,
and layouts for desktop and phone. **What you write:** `pack.json`, `catalog.json`, the courses and the art.

## 1. Copy the starter pack

You need git, Python 3 (or any static web server), and Node.js 22.15 or newer for the tests.

```sh
git clone https://github.com/avioweave/ground-school.git my-school   # or fork it on GitHub and clone your fork
cd my-school
cp -r templates/starter-pack packs/knots          # "knots" is your pack id: lowercase letters, digits, dashes
```

List it in `packs/index.json`:

```json
{
  "default": "aviation",
  "packs": {
    "aviation": "packs/aviation/pack.json",
    "starter": "templates/starter-pack/pack.json",
    "knots": "packs/knots/pack.json"
  }
}
```

Serve the folder and open it (ES modules don't load from `file://`):

```sh
python3 -m http.server 8000          # stop it with Ctrl+C
# open http://127.0.0.1:8000/?pack=knots
```

Keep `templates/starter-pack/` listed: the unit tests check it, and it's the reference you copy from.

## 2. Branding: title, colors, About page

Edit `packs/knots/pack.json`. Every path in it is relative to `pack.json` itself.

| Field | What it is |
|---|---|
| `id` | the pack id, the same as its key in `packs/index.json` (required) |
| `title` | the site name in the header, the page title and the footer (required) |
| `brand` | `{ "name", "product", "accent" }`: the logo text. `product` follows the name; `accent` is the part of `name` drawn in the accent color (the aviation pack: name `AvioWeave`, accent `Weave`). `name` is required |
| `tagline` | one sentence under the title on the landing page (required) |
| `description` | one sentence for search results and link previews (falls back to the tagline) |
| `palette` | CSS colors: `--bg`, `--panel`, `--panel-2`, `--line`, `--accent`, `--accent-ink` for the course pages; `--l-bg`, `--l-card`, `--l-line`, `--l-accent` for the landing and catalog pages. Keys must be CSS variables (`--name`) and values plain color values |
| `catalog` | path to the catalog file (required, section 3) |
| `courses` | path to the course registry module (required, section 4) |
| `art` | folder holding `640/<id>.webp` and `1280/<id>.webp` card art (default: `art/` beside `pack.json`) |
| `voices` | optional: a folder of recorded voice clips with a `manifest.json` (only audio courses need it) |
| `storage` | `{ "id", "format" }`: where progress is kept in the browser and the name inside exported progress files (required). Pick new names; never change them once people use your pack, or they lose their progress. The unit tests fail if two packs share a storage id |
| `about` | a list of plain paragraphs for the **How it works** page |
| `credits` | `[{ "what", "who", "license", "url" }]`: who made the art, sounds and data (`what` and `who` are required) |
| `docs` | optional: the link behind "Build your own training pack" on the How it works page |
| `family` | optional: `{ "url", "label", "title", "icon" }`, a small link above the home page title back to the family the pack belongs to (`icon` is relative to the pack file) |
| `meta` | optional: `{ "url", "image", "imageWidth", "imageHeight", "imageAlt" }` for link previews |

### Make it the default

To open your pack without `?pack=`, set `"default": "knots"` in `packs/index.json` and run:

```sh
node scripts/pack-meta.mjs           # writes <title>, description and link-preview tags into index.html
```

Three unit tests are written for this repository's aviation default and fail in a fork that changes it; update
them to your pack: in `test/pack.test.mjs`, "packs/index.json lists the default pack..." and "loadPack reads the
registry..." (both expect `aviation`), and in `test/social-preview.test.mjs`, "index.html has link-preview tags with
absolute Pages URLs" (expects this site's URLs; set `meta.url` and `meta.image` to yours). Also update
`package.json` (name, description, homepage, repository) and the copyright line in `LICENSE`.

## 3. Catalog: courses, groups and paths

`catalog.json` feeds the landing page, the Course catalog (`#/catalog`), each course's notes page
(`#/catalog/<id>`) and the Progress view.

- `statuses`: the label for each status. Keep the five keys (`released`, `building`, `planned`, `considering`,
  `bonus`); change only the words.
- `sections`: at least one, with id `curriculum`. Its courses are the big landing-page cards, in teaching order.
  Other sections hold ideas: every entry shows in the catalog, and unreleased `considering` (and `bonus`) entries
  also show in a "Being considered" list on the home page.
- `groups`: the catalog's group cards: `[{ "slug", "title", "order", "line", "art" }]`. `art` is
  `"group-<slug>"` when `640/group-<slug>.webp` and `1280/group-<slug>.webp` exist in your art folder, else `null`
  (the card then shows a collage of its courses' art, or a plain placeholder).
- `courses`: one entry per course or course idea: `id`, `title`, `section`, `status` (`building`, `planned`,
  `considering` or `bonus`), `group` (one group slug), `summary` (one line), `notes`, `cover` (what it would
  teach, a list), `related` (other ids), `sources`, `art` (true when both art files exist) and, optionally,
  `requires` (course ids that should be practiced first; the Progress view's **Next up** respects it).
- `paths`: learning paths on the Progress view: `[{ "id", "title", "line", "courses": [ids] }]`. Courses that
  aren't released yet show as coming soon and don't count against a path's percentage.
- `text` (optional): wording for the catalog page, such as `catalogIntro` with `{count}` and `{groups}`.

**Never type `released`.** A course shows Released by itself as soon as its id is in the course registry.

The aviation catalog (`data/catalog.json`) has extra house rules enforced by `test/curriculum.test.mjs` (fact
markers on bullets with numbers, no brand names, US spelling); copy that test if you want the same guard.

## 4. Courses

`courses/index.js` is the registry. It exports `COURSES` in teaching order and `DEV_COURSES` (shown only with
`?dev` in the address):

```js
import colors from './colors/index.js';
import tints from './tints/index.js';
export const COURSES = [colors, tints];
export const DEV_COURSES = [];
```

A course is one module: items (one thing to learn each), levels that make prompts, an intro card per item and a
`renderScene` that draws a picture. Start from the starter course (`courses/colors/index.js`, about 130 lines,
no imports): copy its folder, change `id` and `title`, register it, then change the data. It uses the two core
answer modes:

- `key`: one key press answers (press R for red)
- `choose`: press 1-4 or click an option

Also available: `keys` (arrow chords or labeled buttons), `typed` and `interactive` (the learner drags or turns
an on-screen tool, graded with a tolerance). The full reference is [COURSE-API.md](COURSE-API.md). The essentials:

- `ctx.pick(pool)` gives the item the scheduler wants next. Always use it.
- `ctx.rng()` is the only randomness you use, so `?seed=N` repeats a drill.
- Each prompt carries a `solution` that its own `check()` accepts.
- No question may contain its answer. The item's name shows only after the answer.
- Give items (or prompts) a `why`: one plain line, at most 120 characters, shown under the right answer after a
  miss ("Red means stop because ..."). See "`why`: explain a miss" in COURSE-API.md.
- Two look-alikes are easier to tell apart side by side: a compare question (`kind: 'compare'`,
  `scene: { compare: [a, b] }`) asks which is which with keys 1 (left) and 2 (right). See "Compare questions".
- Once the basics are in, a scenario level (`scenarioLevel(SCENARIOS)` from `src/lib/scenario.js`) asks short
  situations that need several cards at once. See "Scenario questions".
- For arithmetic, a worked-examples level (`workedLevel(problems)` from `src/lib/worked.js`) shows a worked example
  step by step, then one step blank, then lets the learner solve alone. See "Worked examples, then fading".
- **Never rename an item id after release.** Progress is saved under `<course id>:<item id>`.

On-screen tools (dial, plotter, flight computers) live in `src/tools/<name>/` and are registered in
`src/tools/index.js`, which every pack shares. The rules every course follows (flow, fit, facts, pictures) are in
[CONTENT-RULES.md](CONTENT-RULES.md).

## 5. Progress and completion

Nothing to configure: progress is per course and per item, saved in the browser (IndexedDB through the vendored
anywhere-store library, falling back to local storage, then memory) under your pack's `storage.id`. Nothing is
sent anywhere.

- Each course shows a stage worked out from the spaced-repetition boxes: Not started, Learning (some items met),
  Learned (every item met), Practiced (every item in box 3 or higher) and Mastered (every item in box 5 or higher; boxes 6 and 7 are 2-week and 6-week refreshes), with a
  percentage.
- Landing and catalog cards show a slim progress bar. A mastered course shows a checkmark and **Completed** with
  the date, plus when its next "still remember?" refresh is due.
- Review gaps: `INTERVALS` in `src/scheduler.js` (20 s, 2 min, 10 min, 1 day, 4 days, 2 weeks, 6 weeks). A school
  that wants different gaps edits that one array; keep `MASTERED_BOX` (5) so saved progress keeps its meaning.
- **Progress** (`#/progress`, in the header): overall progress, **Next up**, every course, and your `paths`.
- **Tests.** Every group gets a 20-question **group quiz** with no setup. A full-length test is a `pack.json` entry:
  `"exams": [{ "id": "written", "title": "Practice written", "length": 60, "pass": 70, "line": "...", "info": "...",
  "weightsNote": "...", "weights": { "<course id>": 3, ... }, "gaps": ["<catalog id>", ...], "gapsNote": "..." }]`
  (`gaps`: catalog ids of subjects the real test has; while any is unreleased the test names them as not covered) (weight 0 or missing = left out; made-up courses
  should be left out). `info` is shown on the start card and results (say what the real test is like and cite it);
  `examReport` (top level) is the sentence above the by-subject list. Routes: `#/quiz/<group>`, `#/exam/<id>`.
- **Mixed review** works for every pack with no setup: Daily review on the home page, a Review link per group
  (your catalog's `groups`) and a Review button per course. `REVIEW_SIZE` (18) in `src/review.js` sets the session
  length. It asks each item through the level's `ctx.pick()`, so levels that build prompts from `ctx.pick` are reviewable as they are.
- **Export progress** saves a JSON file (tagged with your `storage.format`); **Import** loads it in any browser.

**Certificates:** the engine has no printable completion certificate yet. What exists is the Mastered stage with
its completion date on the cards and in the Progress view.

## 6. Art (course and group covers)

- Each card picture is **2:1 WebP** in two sizes: `art/640/<id>.webp` (640x320) and `art/1280/<id>.webp`
  (1280x640). The file name is the course id (group covers: `group-<slug>.webp`).
- Decorative: the card already shows the title, so pictures get empty alt text.
- No brand names, logos or real registration numbers. Short real words are fine.
- Keep the total small: encode the 1280 px size at WebP quality 80 (Pillow `quality=80, method=6`), once.
  `python3 scripts/compress-art.py <id>` does this, but only for the aviation folder `assets/courses/1280/`.
- No art yet? Leave `"art": false`; the card gets a neutral placeholder. Never hold a course back for art.

## 7. Pictures inside courses (figures)

Courses can ask for real-world pictures before they exist: a scene with `figure: '<slot>'` shows a striped
"picture coming" box (or the course's own drawing) until the picture is delivered. The standard is one ratio,
**4:3**: 1200x900 masters, shipped as 800x600 and 320x240 WebP. The slot list is `data/figures.json`, the files
live in `assets/figures/{800,320}/<course>/<slot>.webp`, and `python3 scripts/import-figures.py <zip-or-folder>`
imports a delivery. These are shared by every pack and keyed by course id, so give your courses ids that don't
clash with the aviation ones. Full pipeline (requests, review, import): [FIGURES.md](FIGURES.md).

Use AI-made pictures only for scene-setting. Anything where the exact detail is the lesson (signals, readings,
symbols, parts) stays drawn in code or uses a 3D model.

## 8. A 3D airplane (or another 3D model)

`src/lib/plane3d.js` renders a real three.js model from the AvioWeave Hangar (vendored in
`vendor/avioweave-hangar/`, three.js in `vendor/three/` through the import map in `index.html`; no CDN). A course
describes a scene as plain data (`{ plane: { view, hl, pose, attitude, ... } }`) and calls `mountPlane` (live) or
`planeThumb` (a cached still); three.js loads only when a scene needs it. Scene fields and rules:
[COURSE-API.md](COURSE-API.md) ("Airplanes").

- Update the vendored hangar with `npm install && npm run sync-hangar` after changing the
  `@avioweave/hangar` version in `package.json`; `test/hangar-sync.test.mjs` checks the copy.
- Which hangar model is drawn is set in `src/lib/plane3d.js` (the model module it imports from the hangar), and
  the part names a course can highlight are in `src/lib/plane3d-parts.js`. Using another hangar model means
  changing those two files; there is no pack setting for it yet.
- Captions must be true of the model on screen. Describe features it doesn't have in words; never draw them.

## 9. Sound

Audio courses play recorded clips from the pack's `voices` folder (`manifest.json` + Ogg Opus with MP3 copies),
joined at play time with the Web Audio API; radio static is made in the browser. The aviation clips were rendered
with `scripts/render_voices.py` (an open speech model; the word list is `scripts/voice-tokens.json`). Use only
sounds you made or whose license allows it, and credit them in `credits`. Details:
[HOW-IT-WORKS.md](HOW-IT-WORKS.md#voices-and-radio-static).

## 10. Test it

```sh
npm test                    # unit tests: every pack manifest (paths, storage), the starter pack, the aviation courses
npm run test:framework      # the app shell in a browser, including test/pack-browser.mjs on ?pack=starter
```

- `test/pack.test.mjs` checks every pack listed in `packs/index.json`: a valid manifest that matches its id,
  existing catalog, courses, art and voices paths, and its own storage id.
- `npm run test:course -- <id>` and `test/contract.test.mjs` cover the courses in `src/courses/index.js` (the
  aviation registry). To run the contract checks on your own courses, point that import at your pack's registry.
- For a browser test of your pack, copy `test/pack-browser.mjs` and change `?pack=starter` to your id.
- Browser tests need Playwright with Chromium (found through `NODE_PATH` or a sibling
  `../anywhere-store/node_modules`). The runner serves the checkout itself; there is nothing to start or stop.

The course screens must fit 1280x700 and 1440x760 without scrolling and work at phone width (390 px). More:
[TESTING.md](TESTING.md).

## 11. Put it on the web

Any static host works; paths are relative, so the site also runs from a sub-folder such as `/<repo>/`.

**GitHub Pages:** push your repository, then Settings, Pages, Build and deployment, "Deploy from a branch",
branch `main`, folder `/ (root)`. The site appears at `https://<user>.github.io/<repo>/` a minute or two after
each push. Keep the `.nojekyll` file at the root: without it Pages runs Jekyll, which drops folders whose names
start with `_` (such as `src/courses/_example/`). Point `meta.url` and `meta.image` in `pack.json` at your site and
rerun `node scripts/pack-meta.mjs` so link previews work.

## 12. Writing courses with a local AI agent

An AI coding agent on your own computer can draft a course quickly. To keep the quality up:

1. Give it [COURSE-API.md](COURSE-API.md), [CONTENT-RULES.md](CONTENT-RULES.md) and the starter course as an
   example.
2. **Review every fact yourself** against a primary source (the official handbook, the regulation, the
   standard). Agents write facts from memory and get some wrong. Name the source in the course's `sources`.
3. **Keep the gates.** Run the tests before you publish. Don't loosen a test to make a course pass.

## 13. Licensing

- The engine code is **MIT** licensed (see `LICENSE`). You may copy, change and publish it, also commercially, as
  long as the license notice stays.
- **Your content is yours, and so is the responsibility for it.** You're responsible for the facts in your
  courses and for having the rights to every text, picture and sound you add.
- **Credit what you use:** list art, sounds, voices and data in `credits` in `pack.json`, with their licenses.
- Don't assume another pack's art, voices or text come with the code. Check that pack's `credits` and ask the
  author before reusing them.
- A study aid isn't an official training source. Say so if your subject has official training.
