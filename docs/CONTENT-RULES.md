# Content rules

Lewis's rules for every course. They came from real use (he is the first learner) and are not optional. The
engine enforces the flow rules; the tests check fit, leaks and the catalog; the facts and pictures need a person.

## Flow

- **Untimed.** A question waits as long as it takes. Nothing is ever scored without a key press, click or
  submit. After a quiet spell the page may replay the prompt or show a small "Press ? for the answer" hint, but it
  never marks anything wrong. Timed practice is an opt-in setting, off by default.
- **Intro card before testing.** Every item is taught on an intro card before it is ever tested. Intros are never
  scored; keys pressed during an intro do something (type along, Enter or Space to go on).
- **One key per answer** where it fits: `key` for single items, `choose` (1-4) for picks. Typed and interactive
  answers are for skills that need them (callsigns, plotting, a flight computer).
- **`?` reveals** the answer without counting a miss: answering right after a reveal is a "learning" result.
- **No answer giveaways.** Nothing on screen before the answer may contain it: not the heading, question, hint,
  option captions, picture labels or alt text. The item's name appears only after the answer. A moving picture
  must not show the answer either (for example a control surface moving in a "which way does it move?" question).
- **A visible change** when a new question starts, so it never looks like the intro card.
- **Courses end:** rounds with a break card, "All caught up" when nothing is due.

## Fit

- **No scrolling at 1440x760 or 1280x700** inside a course: intro, question, after "?" and after a miss.
  Long feedback gets a one-line miss text; choice answers stay short.
- **Phone width works** (390 px, touch): nothing wider than the screen, taps answer.
- The landing page and catalog may scroll.

Checked by `test/fit-browser.mjs` and `test/phone-browser.mjs` (both run by `npm run test:course -- <id>`).

## Facts

- **FAA-sourced, with citations.** Aviation facts come from current FAA public-domain documents: the eCFR (14 CFR),
  the Aeronautical Information Manual, the Pilot's Handbook of Aeronautical Knowledge (FAA-H-8083-25), the Airplane
  Flying Handbook (FAA-H-8083-3) and the other FAA handbooks and advisory circulars. Name them in the course's
  `sources` and, where it helps, on the card.
- **Check before release.** Builders (people or AI agents) write facts from memory and get some wrong; every rule,
  number and procedure is checked against the current document before release, and the release notes list the
  corrections ([CHANGELOG.md](CHANGELOG.md) has many examples).
- In the catalog, a cover bullet that states a real-world fact is marked either "to be verified when built"
  (`"verify": true`) or with the source it was checked against and the date (`"checked": "14 CFR 91.211(a)(3)"`,
  `"on": "YYYY-MM-DD"`); `test/curriculum.test.mjs` enforces it.
- **Your own words and drawings.** Never copy text or art from commercial study books.
- **Fictional data:** charts, airports, frequencies and airplanes' numbers are made up and say "not for navigation"
  or "not for flight planning".
- **US spelling**, plain language for a newcomer, **no brand names** (say "manual flight computer", "November
  123AB"), no trademarks in the UI or docs. Courses on rules say "not legal advice"; health topics say "not medical
  advice".

## Pictures

- **Course covers:** 2:1 WebP, 640x320 and 1280x640, decorative (empty alt), one per course id.
- **Figures inside courses:** one ratio, **4:3**. Masters are 1200x900; the site ships 800x600 and 320x240 WebP
  (quality 80). See [FIGURES.md](FIGURES.md).
- **AI art for scene-setting only:** clouds, fog, places, people at work. Anything where the exact detail is the
  lesson (signals, light colors, signs, chart symbols, instrument readings, marshaling poses, airplane parts and
  lights) stays drawn in code or uses the 3D model.
- **No brands, logos, registrations, tail numbers or insignia**, and **no readable scales**: no legible dials,
  screens, calculators or numbers in a picture, because an AI picture gets them wrong.
- **No cartoon airplanes.** Airplanes are the real 3D model from the AvioWeave Hangar (`src/lib/plane3d.js`), and
  every caption must be true of the model on screen.
- **Sounds:** made in the browser, or public recordings whose license allows reuse, always credited.
- **Never wait for art.** Ship with placeholders; pictures drop in later.
