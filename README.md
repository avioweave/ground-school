<a href="https://avioweave.github.io/"><img src="https://avioweave.github.io/brand/avioweave-icon-rounded.svg" width="32" height="32" alt="AvioWeave" align="left"></a>

# AvioWeave Ground School

<img src="icon.svg" width="72" height="72" alt="icon" align="right">


![AvioWeave Ground School, from browser to cockpit: six flight instruments, a headset, a trainer airplane on a chart with a pencil, and Alfa and Niner cards](docs/social-preview-640.jpg)

A free study site that runs in the browser, and the open-source drill engine behind it. Each course teaches one topic. Every new item is taught on an intro card before it is tested, questions wait as long as you need, spaced repetition brings back what you miss, and progress stays in your browser. The engine doesn't know what it is teaching: the aviation school (25 released courses for student pilots, from the radio alphabet by ear to night flying) is one **pack**, and you can build your own school on any topic with the same code. It's plain files with no build step.

Live: https://avioweave.github.io/ground-school/ (the example pack: [`?pack=starter`](https://avioweave.github.io/ground-school/?pack=starter))

**See the family together:** [AvioWeave Sim](https://github.com/avioweave/sim) is a browser sim where you drive and fly a real county (Warren County, Virginia). Live demo: https://avioweave.github.io/sim/ All AvioWeave libraries: https://github.com/avioweave and https://avioweave.github.io/

## Split: the fictional "Saucer Academy" content moved out

Ground School is real-world, FAA-aligned flight training only. Up through v0.62.1 it also carried a
clearly-labeled bonus section of made-up alien/flying-saucer content (the `fiction: true` bonus group,
a `saucer` course, and 17 more saucer-universe catalog ideas — crop circles, cloaking failure, boarding,
etc. — plus the Academy alien character). That content has been split out into its own repo,
**[avioweave/alien-school](https://github.com/avioweave/alien-school)** (live:
https://avioweave.github.io/alien-school/), built on the same course-engine pattern as this repo. See
[AUDIT.md](AUDIT.md) for exactly what moved. Ground School now contains only real aviation content.

![The drill at 1440x760: a question waiting for a key, with the mastery grid](docs/screenshots/1440-question.png)

## Start your own school in 10 minutes

You need git, Python 3 (or any static web server) and Node.js 22.15 or newer for the tests (some unit tests use `module.registerHooks`).

```sh
git clone https://github.com/avioweave/ground-school.git my-school   # or fork it on GitHub first
cd my-school
cp -r templates/starter-pack packs/knots        # your pack id: lowercase letters, digits, dashes
```

1. **Name it.** In `packs/knots/pack.json` set `"id": "knots"`, a `title`, `brand` and `palette`, and a new `storage` id and format (for example `knot-school` and `knot-school-progress`) so its progress is kept apart from other packs.
2. **List it.** Add `"knots": "packs/knots/pack.json"` to `packs` in `packs/index.json`. `?pack=knots` opens it; to open it without `?pack=`, set `"default": "knots"` and run `node scripts/pack-meta.mjs` (it writes the page title and link-preview tags from the default pack; three unit tests that expect this repository's aviation default then need your pack's values, see [Make it the default](docs/BUILD-YOUR-OWN.md#make-it-the-default)).
3. **Add a course.** Copy the example course and register it:
   ```sh
   cp -r packs/knots/courses/colors packs/knots/courses/tints
   # in packs/knots/courses/tints/index.js: id: 'tints', title: 'Tints and shades'
   # in packs/knots/courses/index.js: import tints from './tints/index.js'; and COURSES = [colors, tints]
   ```
   Its card comes from the entry with the same `id` in `packs/knots/catalog.json` (the starter catalog already has a planned `tints` entry; it turns Released once the course is registered). Then change the copy's items, prompts and drawing to your topic.
4. **Run it.** `python3 -m http.server 8000`, then open http://127.0.0.1:8000/?pack=knots (ES modules don't load from `file://`). Run `npm test`: among the unit tests it checks every pack listed in `packs/index.json` (manifest, paths, its own storage id).
5. **Publish it.** Push to GitHub and turn on Pages (Settings, Pages, "Deploy from a branch", `main`, `/ (root)`). Keep the `.nojekyll` file: without it, folders whose names start with `_` are not published.

The whole walk-through (branding, catalog and groups, learning paths, progress, art, pictures, the 3D airplane, tests, hosting, licensing) is in [docs/BUILD-YOUR-OWN.md](docs/BUILD-YOUR-OWN.md).

## What a course looks like

A course is one ES module. The engine does the scheduling, scoring, saving, keys, layout, rounds and progress; the course supplies items, intro cards, prompts and pictures. Trimmed from the starter course (`templates/starter-pack/courses/colors/index.js`):

```js
const ITEMS = [{ id: 'red', label: 'Red', key: 'R', hex: '#d7263d', text: 'Red is a primary color. Press R.' } /* ... */];

export default {
  id: 'colors', kind: 'visual', title: 'Primary & secondary colors',
  items: ITEMS, pools: { all: ITEMS.map((i) => i.id) }, startSet: { all: 3 },
  levels: [{ id: 'all', title: 'Colors', pool: 'all', single: true, make: (ctx) => {
    const item = ITEMS.find((i) => i.id === ctx.pick('all'));   // the scheduler picks; ctx.rng() for randomness
    return { items: [item.id], label: item.label, topic: 'Name the color',
      question: 'Which color is this?', hint: 'Press its first letter.',   // never the answer
      scene: { swatch: item.hex },        // add figure: '<slot>' for a 4:3 picture that drops in later
      answer: { type: 'key' }, text: item.label, solution: item.key,
      check: (key) => ({ correct: key === item.key, expected: item.key, detail: item.text }) };
  } }],
  intro: (id) => { const i = ITEMS.find((x) => x.id === id); return { title: i.label, text: i.text, scene: { swatch: i.hex }, answer: i.key }; },
  renderScene(container, scene, { size }) { /* draw an SVG swatch */ },
  // ...itemById, gridLabel, autoLevel, keysLine, sources: see the full file
};
```

- **Intro card first:** every item is taught (`intro`) before it is ever tested; intros are never scored.
- **One key per answer** where it fits: `key` (one key) or `choose` (1-4); `typed` and `interactive` (drag or turn an on-screen tool) exist too.
- **`?` reveals** the answer without counting a miss. Nothing is scored without a key press; there is no clock.
- **Pictures:** `renderScene` draws SVG or canvas; a `figure` slot shows a striped placeholder until its picture is delivered ([docs/FIGURES.md](docs/FIGURES.md)).

## Documentation

| Doc | What's in it |
|---|---|
| [docs/BUILD-YOUR-OWN.md](docs/BUILD-YOUR-OWN.md) | Step-by-step guide to building your own school |
| [docs/COURSE-API.md](docs/COURSE-API.md) | The course contract: modules, prompts, answer modes, tools, scenes, 3D airplane, test hooks |
| [docs/CONTENT-RULES.md](docs/CONTENT-RULES.md) | The rules every course follows: flow, fit, facts, pictures |
| [docs/HOW-IT-WORKS.md](docs/HOW-IT-WORKS.md) | What a learner sees: sessions, answer modes, spaced repetition, rounds, progress, voices |
| [docs/COURSES.md](docs/COURSES.md) | The released aviation courses |
| [docs/CURRICULUM.md](docs/CURRICULUM.md) | The aviation teaching order and every future course idea |
| [docs/FIGURES.md](docs/FIGURES.md), [docs/FIGURE-REQUESTS.md](docs/FIGURE-REQUESTS.md) | The picture standard and the open picture requests |
| [docs/TESTING.md](docs/TESTING.md) | Test commands and the 5-minute budget |
| [docs/RELEASING.md](docs/RELEASING.md) | Branches, versions, tags and checking the live site |
| [docs/CHANGELOG.md](docs/CHANGELOG.md) | Every release |
| [docs/CREDITS.md](docs/CREDITS.md) | Sources, software and art credits |

Index of every doc: [docs/README.md](docs/README.md).

## Tests

```sh
npm test                           # unit tests: packs, catalogs, every course's contract (seconds)
npm run test:course -- <id>        # one course: unit, browser, fit, leak, phone, export/import (~1 min)
npm run test:framework             # the app shell on sample courses (1-2 min)
```

Browser tests need Playwright with Chromium. The runner serves the checkout itself. Details: [docs/TESTING.md](docs/TESTING.md).

## Changes

Every release: [docs/CHANGELOG.md](docs/CHANGELOG.md).

## License and credits

MIT, see [LICENSE](LICENSE). Course art by Lewis Moten. Voices: Kokoro-82M stock voices (Apache-2.0). Vendored: anywhere-store, three.js, AvioWeave Hangar and AvioWeave Cockpit (all MIT). Aviation facts come from FAA public-domain handbooks and regulations, in our own words; the full list is in [docs/CREDITS.md](docs/CREDITS.md). A study aid, not an official training source. Part of the AvioWeave family of browser tools for home flight simulation.
