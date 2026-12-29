# AvioWeave Ground School

![AvioWeave Ground School, from browser to cockpit: six flight instruments, a headset, a trainer airplane on a chart with a pencil, and Alfa and Niner cards](docs/social-preview-640.jpg)

A flight-school trainer that runs in your browser. Each course drills one piece of pilot know-how until it sticks. Course 1 teaches the radio spelling alphabet (Alfa, Bravo, Charlie...) and the way pilots and controllers say numbers ("tree", "fife", "niner") by ear. Course 2 teaches the six flight instruments, drawn live, and course 3 the parts of an airplane and what each control does. Course 4 teaches airport signs, markings and lights, course 5 the plotter on a fictional sectional chart, course 8 the VOR needles, course 9 airspace on that chart, course 10 aerodynamics basics, course 11 weight and balance, course 14 weather reports, course 15 radio calls and the airport weather recording, and course 17 VFR rules, course 22 aeromedical factors and course 23 decision making and risk (numbers follow [docs/CURRICULUM.md](docs/CURRICULUM.md)).

Live: https://lewismoten.github.io/avioweave-ground-school/

The site opens on a catalog of every course in curriculum order: released courses show their artwork, a one-line description and how many items you have mastered, and open with a click (or a link such as `#vor`); planned courses show as gray **Coming soon** cards. **← Courses** or the logo in a course goes back to the catalog.

![The drill at 1440x760: a question waiting for a key, with the mastery grid](docs/screenshots/1440-question.png)

Part of the AvioWeave family of browser tools for home flight simulation. MIT licensed. A study aid, not an official training source.

## How a session goes

Press **Start** once (browsers only allow sound after a click or key press). From then on:

- **Every new item is practiced before it is tested.** The first time a letter or number comes up it is shown on an intro card, for example **Alfa = A**, while it is said, and the card waits for you to press **A**. A soft tick, and on you go. A wrong key only points at the right one; Space skips. Intros are never scored.
- A question shows a big **?** ("Which letter? Press its key.") and plays the word. Press its key: `b` for "Bravo", `9` for "Niner". No box to click and no Enter. A right answer flashes green and the next one plays at once.
- A wrong key shows the answer big in red, for example **Fower = 4**, says the word once more, and moves on after about 0.7 seconds.
- **There is no clock.** A question waits as long as it takes. After 6 seconds of quiet the word is said once more; after 12 seconds a small hint says **Press ? for the answer**. Pressing **?** shows the answer; pressing its key then counts as "still learning" (it comes back soon), not as wrong. Nothing is scored without a key press.
- **Timed practice** (a checkbox, off by default) is for when you want pressure: the answer shows after 6 seconds of quiet and time is up 4 seconds later (a miss), except on the very first question after an intro.
- You start with **A to E and 0 to 3**. New ones join as those are learned.
- **Esc** pauses (so does switching to another tab); Esc, Space or Resume carries on. **Space** replays. The **Help** button opens a cheat sheet of every letter and number, each with a play button (**?** opens it too when no question is waiting).
- On a touch screen, a small one-letter box keeps the on-screen keyboard open; type the letter there.

## Answer modes

- **Listen and type** (default). Single letters and numbers use the one-key flow above. Longer calls (callsigns, frequencies, headings, altitudes, squawks) are typed: `N123AB` and `November one two tree alfa bravo` both count, small typos in spelled words are forgiven, and a miss shows word by word what was right, wrong or missing. Press Enter to check; the next one plays by itself a moment later (**Next now** skips the wait).
- **Listen and choose.** Press 1 to 4 (or click) to pick the call you heard. The wrong options swap one letter or digit for one that sounds alike or is often confused (B, D, P and V; M and N; 5 and 9).
- **Read only.** No sound. See the word and press the letter, or see the letters and type the words.
- **Speak.** See a letter or call and say it out loud; the browser's speech recognition grades it. Say the radio word (fower) or the plain word (four); either counts. Recognizers only write dictionary words, so the made-up radio words come back as sound-alikes ("fower" as "for", "flower" or "power"; "tree" as "free"; "niner" as "nina" or "minor"); these count for the spoken answer only, and the page shows what each word counted as, for example `Heard: "flower" → counted as fower (4)`. The table is `SPOKEN_SOUNDALIKES` in `src/scorer.js`. Typed answers stay strict. This mode only appears in browsers that offer speech recognition. Some browsers send your voice to an online service to turn it into text; the page says so next to the button.

## Course 1: phonetic alphabet and numbers

Levels build on each other:

1. Single letters
2. Numbers
3. Short strings of letters and numbers
4. Callsigns such as `N123AB`, "November one two tree alfa bravo" (valid US registrations: no I or O, at most two letters at the end)
5. Frequencies such as `119.2`, "one one niner decimal two" (118.000 to 136.975 MHz in 25 kHz steps)
6. Headings ("heading two seven zero"), altitudes ("one two thousand fife hundred", "flight level tree fife zero") and transponder squawk codes ("squawk fower two seven one")

The **Auto** level follows your progress: it opens a new level when you know the letters and numbers it uses well enough, and keeps mixing in single letters and numbers for review.

A few things the course teaches along the way:

- The official spellings are **ALFA** (so every speaker says "al", not "alpha" with a silent *ph*) and **JULIETT** (two Ts, so French speakers don't drop the final T). Typing "alpha" or "juliet" still counts.
- Numbers are said **tree**, **fower**, **fife** and **niner** so they survive a noisy radio. "Niner" can't be heard as "five" or as the German "nein".
- Big round numbers use **thousand** and **hundred**; flight levels and everything else are said digit by digit.
- US controllers say **point** in frequencies; the international (ICAO) word is **decimal**. This course says "decimal" and accepts either.

## How the drilling works

Every letter and number has its own place in a set of five boxes (a Leitner system, a simple form of **spaced repetition**):

- New items arrive a few at a time (five letters, four numbers to begin with), each on an intro card first.
- A quick, correct answer moves it up a box. A correct but slow answer keeps it where it is. A miss sends it back to box 1.
- Higher boxes wait longer before the item comes back (20 seconds in box 1, up to four days in box 5).
- Items that are due, low in the boxes, often missed or slow to answer are picked more often, so your time goes to what you still get wrong. New items come in a few at a time.
- In a callsign, each letter and digit is graded on its own.

Each prompt makes you pull the answer from memory instead of rereading it (**active recall**). Research on study methods rates spaced practice and self-testing among the most effective ways to learn (Dunlosky et al., 2013; Roediger and Karpicke, 2006).

As your mastery grows, difficulty rises: the voices speak faster, the pause between words shrinks, strings get longer and radio static gets heavier. You can also set speed and static yourself.

The mastery grid shows every letter and number colored by box. Select a square to hear it.

## Voices and radio static

The voices are recorded ahead of time, so playback is instant and does not depend on which voices your browser has. Each word (the 26 alphabet words, the ten digits, and *decimal, thousand, hundred, heading, squawk, flight, level*) was rendered once per voice at a normal and a fast speed, then joined at play time with the Web Audio API and short, slightly varied gaps.

| Voice | Description | Model voice |
| --- | --- | --- |
| Voice A | US English, female | `af_heart` |
| Voice B | US English, male | `am_michael` |
| Voice C | UK English, female | `bf_emma` |
| Voice D | UK English, male | `bm_fable` |

**Mixed** picks a different voice for each prompt. Your browser's own speech voices are offered as well (without static, since the browser plays those itself).

Clips are mono Ogg Opus at 24 kbit/s with an MP3 copy for browsers that can't play Opus (some older WebKit-based browsers). All audio together is about 1.8 MB (1,803,583 bytes: 344 clips, each as Opus and as MP3; the Opus files alone are 0.76 MB).

**Radio static** is made in the browser while it plays; no recorded noise is used. The voice passes through a 300-3000 Hz band (like an aircraft radio) and light distortion, with hiss, crackle, short dropouts, a key-up burst at the start and a squelch tail at the end. The level follows your difficulty or the slider.

### Making the clips again

`scripts/render_voices.py` renders every clip offline with [Kokoro-82M](https://huggingface.co/hexgrad/Kokoro-82M) on the CPU, trims silence, evens out loudness (each clip is scaled to the same speech level; the gain is logged in `audio/render-log.json`), encodes with ffmpeg and writes `audio/manifest.json` with each file's size and SHA-256 checksum. The words and pronunciations it uses are in `scripts/voice-tokens.json`.

```sh
python3 -m venv kokoro-venv
kokoro-venv/bin/pip install "kokoro>=0.9.4" soundfile "torch==2.6.0" --extra-index-url https://download.pytorch.org/whl/cpu
CUDA_VISIBLE_DEVICES= kokoro-venv/bin/python scripts/render_voices.py           # all voices
kokoro-venv/bin/python scripts/render_voices.py --manifest                      # checksums only
```

Needs ffmpeg with libopus and libmp3lame. Newer PyTorch releases (2.16) removed a function a Kokoro dependency still uses, so pin 2.6.

`scripts/listen_check.py` checks each clip's decoded length against the manifest and, with `--whisper small.en`, runs every clip through a speech recognizer to confirm the word can be understood.

## Your progress

Progress is saved in this browser using IndexedDB through the anywhere-store library (v0.1.0, MIT, vendored in `vendor/anywhere-store/`). If IndexedDB isn't available, the page falls back to local storage, and if that is blocked too, progress lasts until you close the tab. **Export progress** saves a small JSON file; **Import** loads it in any browser. Nothing is sent anywhere.

## Run it locally

It is a static page with no build step. Serve the folder with any web server (ES modules don't load from `file://`):

```sh
python3 -m http.server 8000
# open http://127.0.0.1:8000/
```

## Changes

- **0.22.0** Course 22, aeromedical factors (32 items): the four kinds of hypoxia, symptoms and altitudes, the supplemental oxygen rule, time of useful consciousness, hyperventilation, carbon monoxide, dehydration, fatigue, ear and sinus blocks, decompression sickness and flying after scuba diving, the alcohol rule and medication, the vestibular and visual illusions, and the approach illusions. Answers are 1-4; drawings are made live. A study aid, not medical advice: it points to an aviation medical examiner. Fact check against FAA-H-8083-25C chapter 17, AIM 8-1-1 to 8-1-5 and the eCFR (14 CFR 91.17 and 91.211, current text): the brief's AIM section numbers were off, and the sources now cite them correctly (alcohol, medication, fatigue and IMSAFE are 8-1-1 Fitness for Flight; hypoxia, ear block, sinus block and diving are 8-1-2 (a) to (d); 8-1-3 is hyperventilation and 8-1-4 carbon monoxide); time of useful consciousness at 20,000 ft is "30 minutes or more" in PHAK figure 17-1 but 5 to 12 minutes in AIM 8-1-2, so the course does not ask about 20,000 ft and quotes the PHAK figure for 25,000 and 30,000 ft; above 15,000 ft every occupant must be provided oxygen, which is not the same as being required to use it; the alcohol rule is three separate conditions (8 hours, under the influence, 0.04 in blood or breath), and the AIM's 12 to 24 hours is good practice, not the rule; the AIM encourages oxygen above 10,000 ft by day and 5,000 ft at night, not above 5,000 ft at all times; on oxygen, hyperventilation-like symptoms call for checking the oxygen system first (AIM 8-1-3); equalizing the ears is harder in descent than in climb, and decongestant sprays usually do not prevent ear or sinus blocks; a new medicine calls for a wait of at least 48 hours after the first dose (PHAK); the medicine brand names in the handbook are left out. Four wishlist figure slots (adm-go-no-go, adm-scud-running, aeromed-oxygen-cannula, aeromed-black-hole) are wired as upgrade slots on intro cards only, so the code drawings stay until the pictures arrive and no question shows one. Tested with npm test and the course's own browser, fit, leak and phone checks.
- **0.21.0** Faster tests, one course at a time. `npm run test:course -- <id>` tests one course on its own in about a minute: its unit tests, its browser test (now in the course folder, `src/courses/<id>/course.browser.mjs`) and the generic checks for it (no scrolling at 1280x700 and 1440x760, no answer before answering, phone width, export and import), on a server it starts itself. `npm run test:framework` tests the app shell on two sample courses; `npm run test:all` runs the unit tests, the framework and the generic checks for every course in one browser with several pages at once, and fails if it takes more than 5 minutes (the old full run took over an hour). The fit and leak checks sample one item per level with a printed seed (`--exhaustive` walks every item); idle checks ("an unanswered question is never scored") fast-forward the page clock instead of waiting; tests open courses by their address (`#vor`), not the course picker. A new course needs only its folder and one registry line. See `docs/TESTING.md`.
- **0.20.0** The airplane parts course shows a real 3D airplane instead of drawings. Every picture is the AvioWeave Hangar's Needle trainer (a low-wing trainer with retractable tricycle gear and a sliding canopy), rendered live: the named part is tinted and outlined, the ailerons, elevator, rudder, flaps and trim tab move on their cards, the three axes are lines through the center of gravity with the airplane rocking about them, and the control-wheel cards show the AvioWeave Cockpit's 3D control wheel being pulled back, pushed forward and turned while the airplane's surfaces follow. Questions show the highlighted part with no label; the wheel questions show the wheel alone, and the rudder-pedal questions show the rudder already deflected. Captions now match the model: the wing card says this trainer has a low wing (many trainers have a high wing with a strut), the gear card says its gear retracts (many trainers have fixed gear). The engine controls (throttle, mixture, carburetor heat) are not modeled in its cabin yet, so those cards are words only. New shared `src/lib/plane3d.js` for any course (one WebGL canvas, render on demand, still frames with reduced motion or without a graphics card, a text note without WebGL), vendored three.js 0.170.0 through an import map (no CDN) and AvioWeave Hangar 0.8.1 (`npm run sync-hangar`), AvioWeave Cockpit 0.3.0. Three.js loads only when a course shows an airplane, so the landing page and the other courses fetch nothing new. New `test/plane3d.test.mjs` and `test/hangar-sync.test.mjs`.
- **0.19.0** Picture slots for real-world figures. One standard for every course (`docs/FIGURES.md`): 4:3 pictures, made at 1200x900 and shipped as 800x600 and 320x240 WebP (quality 80); AI-made pictures are only for scene-setting (clouds, fog, places), never for details that are the lesson (signals, chart symbols, instruments, airplane parts). A scene with `figure: '<slot>'` shows the picture once it is delivered, and until then a neutral striped "picture coming" box (or the course's own drawing, for upgrade slots), so courses publish now and pictures drop in later with `python3 scripts/import-figures.py <zip>` and no code change. `data/figures.json` lists every slot; `node scripts/figures-request.mjs` writes `docs/FIGURE-REQUESTS.md` (a ChatGPT-ready instruction block and table) and the Gopher It request. Weather now asks for seven cloud photos (the drawings stay until they arrive) and a fog picture on "When fog forms"; 17 more slots come from the course builders' wishlist. New `test/figures.test.mjs` and `test/figures-browser.mjs`.
- **0.18.0** Flight planning: the nav log (11 items) with a new nav log row tool (`navlog-row`). True course to compass heading (wind correction, variation, a fictional deviation card), time en route, leg fuel, arrival time, total fuel with the VFR reserve, half rows and whole legs on the plotter course's fictional chart. Fact check against FAA-H-8083-25C chapter 16 (the summary of steps: WCA added if the wind is from the right; variation added if west, subtracted if east; deviation from the card; ETE = distance ÷ ground speed) and 14 CFR 91.151 (30 minutes day, 45 night): no corrections needed.
- **0.17.0** Electronic flight computer (13 items) with a new on-screen tool, `flight-calculator`: a generic pocket electronic flight computer with function keys (time en route, distance, ground speed, fuel used, endurance, heading and ground speed from the wind, NM/SM, °C/°F, fuel gallons/pounds, pressure altitude), a display that asks for each input, and a keypad. Every question is worked on it and graded with a tolerance; after a miss it shows the right setup and waits. Also what goes in: ground speed for time and fuel, and true courses with forecast winds (which are true). Fact check against FAA-H-8083-25C: chapter 16 examples (210 NM at 140 kt = 1:30; 20 kt = 23 mph; the wind example TH 076, GS 88), chapter 10 (gasoline 6 lb/US gal), chapter 11 (sea level with 29.70 set is a pressure altitude of about 205 ft, which the computer matches; the 1,000-feet-per-inch rule is taught only as an estimate), chapter 13 (winds aloft are true). No corrections needed; no maker's names.
- **0.16.0** Course 23, decision making and risk (25 items): the PAVE, IMSAFE, DECIDE, 3P (with CARE and TEAM) and 5 Ps memory aids, the five hazardous attitudes and their antidotes, hazard versus risk, likelihood, severity, the risk matrix, the four principles of risk management, personal minimums, external pressures and six operational pitfalls. Answers are 1-4; drawings are made live. Fact check against FAA-H-8083-25C chapter 2 and the Risk Management Handbook FAA-H-8083-2A: the anti-authority antidote is taught in the PHAK 25C wording ("Follow the rules. They are usually right."); RMH 2A figure 3-2 words it "They help prevent accidents", so the course does not mix the two; IMSAFE's E is Emotion, and the card notes that RMH 2A says some publications use E for Eating; the risk matrix is copied from the colors of RMH 2A figure 4-1, whose text layer lists only 8 of the 16 cells (probable/negligible and the whole improbable row except negligible are medium, the negligible column below probable is low); DECIDE's C is "Choose a course of action", not "choose an outcome"; the 5 Ps' fifth P is Programming, and the hourly 5 Ps check applies to flights longer than 2 hours; the personal-minimums crosswind example follows the PHAK (15 knots in the flight manual, 10 knots of experience); airplane model names in the handbook examples are left out. Tested with npm test and the course's own browser, fit, leak and phone checks.
- **0.15.0** Course 11, weight and balance (22 items): datum, arm, station, moment, CG and CG limits; basic empty weight, useful load, ramp weight and standard weights; the effects of overloading and of a CG too far forward or aft; and one-key arithmetic (fuel weight, moments, loaded CG, limits, fuel by weight, weight shift) on a fictional airplane. Fact check against FAA-H-8083-25C chapter 10 and FAA-H-8083-1B chapter 2: the datum card said it may be at the firewall (the handbooks only say the manufacturer chooses it, for example at the nose or ahead of it; reworded); the CG worked example and the weight-shift formula are unit-tested against the handbook's own examples (3,320 lb, CG 84.8 in; 100 lb moved 120 in on 8,000 lb = 1.5 in). Several question pictures repeated their answer in words (the standard-weight cards, the empty-weight and ramp cards, the fix-the-CG arrow, the moment beam); questions now show those pictures only where they hold no answer. Fix: `scripts/suites.sh` skipped the main browser test (`test/browser.mjs`), which v0.11.0 therefore did not run locally; it now runs first. No airplane drawings: the loading diagrams show the datum, stations and CG on a plain nose-to-tail strip; a picture of the real 3D airplane model is a follow-up once the shared 3D view lands.
- **0.14.0** Manual flight computer (15 items) with a new on-screen tool, `flight-computer`. Calculator side: the speed index, placing the decimal point, time en route, distance, ground speed, fuel used and endurance, worked by turning the inner disc (drag or arrow keys) and typing the reading. Wind side: wind direction under the TRUE INDEX, the wind dot above the grommet (pencil: tap, or W/S and M), true course under the index, the dot onto the true airspeed arc, then ground speed, the correction angle and the true heading; plus whole problems. Answers are graded with a tolerance; after a miss the computer shows the right setting and waits. The wind side uses the vector arithmetic of the wind triangle (FAA-H-8083-25C chapter 16) and is tested against computed wind triangles: 2,000 random problems against vector addition, 1,000 worked step by step on the computer's own geometry, the handbook's example (TC 090, TAS 120, wind 045 at 40: TH 076, GS 88), and whole problems worked with real key presses in the browser. Fact check against chapter 16 (time = distance ÷ ground speed, distance = ground speed × time, ground speed = distance ÷ time, fuel = time × burn at ground-speed time, wind from the right is added): no corrections needed; the cards say "manual flight computer" and name no maker.
- **0.13.0** Light-gun signals (17 items). The tower's signal lamp from 14 CFR 91.125 and AIM 4-3-13 (Table 4-3-1): steady green, flashing green, steady red, flashing red, flashing white and alternating red and green, each with its own meaning on the ground and in flight, drawn live (flashing lamps blink, alternating red/green swaps colors, and a strip of dots under every picture shows the pattern over time). Also acknowledging the tower by day (ailerons or rudder, rocking the wings) and at night (landing or navigation lights), squawk 7600 for a radio failure (AIM 6-4-2), arriving at a tower airport with no radio and getting the tower's attention at night (FAA-H-8083-25C chapter 14, AIM 4-3-13). Fact check against the current eCFR and AIM: there is no steady white signal (only flashing white, on the ground); flashing white has no meaning in flight; unsourced extras were removed from the cards ("stop right where you are", "keep flying the pattern", "do not land yet").
- **0.12.0** A landing page: the site opens on a grid of course cards in curriculum order (three columns on a desktop, two on a tablet, one on a phone). Released courses show Lewis's artwork, a one-line description and the mastered count, and open on a click or Enter; the planned courses (including four new rows: engine and aircraft systems, aeromedical factors, decision making and risk, night flying) are gray **Coming soon** cards with dimmed artwork that can't be opened. Artwork for 78 more ideas (private pilot and advanced topics, simulator practice flights, other roles in aviation, signals and communication, and pilot life and careers) is in the repo and listed under "Future ideas" in `docs/CURRICULUM.md`; showing one is a data change. The 1280 px images are recompressed at WebP quality 80 (`scripts/compress-art.py <id>` for new art) to keep the course images near 15 MB. **← Courses** and the logo go back; a link such as `#vor` opens a course directly, and the browser's Back button moves between the catalog and a course. The course picker no longer shows a "Course" caption, so the header still fits one line at 1280 px. New `test/landing-browser.mjs` and `test/curriculum.test.mjs`.
- **0.11.0** Course 3, airplane parts and what each control does (25 items): the main parts, control surfaces, the three axes, the control wheel and rudder pedals, adverse yaw, throttle, mixture, carburetor heat, trim and steering on the ground. Drawings are made live. Answers are 1-4, and the control-wheel questions take one arrow key. Fact check against FAA-H-8083-25C chapters 3, 6 and 7 and FAA-H-8083-3C chapters 2, 3 and 9: the landing gear card said "most" trainers have tricycle gear and the wing card said many are high-wing (the handbooks say neither; now "many" and the three wing positions); the flaps card's "steeper approach" is now sourced (AFH chapter 9); the steering card now says the ailerons and elevator have little effect on direction at taxi speed, as AFH chapter 2 puts it; the engine knobs were told apart only by position, which differs between airplanes, so they are now labeled; a drawing showed "nose up" pitched nose-down. New `scripts/suites.sh` runs every browser suite against a URL.
- **0.10.0** Aerodynamics basics (30 items): the four forces and steady flight, P-factor, adverse yaw, the wing (chord line, relative wind, angle of attack, Bernoulli and Newton, lift with the square of airspeed, air density), parasite and induced drag, L/D max, wingtip vortices, ground effect, stalls and the critical angle of attack, stall recovery, CG and stalls, spins, what turns the airplane, load factor by bank angle, stall speed and load factor, limit load factors and maneuvering speed. Schematic drawings made live; question pictures carry no names. Fact check against FAA-H-8083-25C chapters 4-6 and FAA-H-8083-3C chapter 5: the spin card said both wings are stalled (now: at least one wing is stalled); the ground effect card said it starts within one wingspan (now: small at one wingspan, strong within a fraction of a wingspan); a "maneuvering speed goes down with weight" card was dropped (not in the current handbook) and the card now uses the handbook's definition, including that it does not protect against several full inputs or inputs in more than one axis; the wing drawings showed a negative angle of attack (trailing edge high) and were flipped.
- **0.9.2** Nothing scrolls at 1280x700 or 1440x760. The plotter "measure" question was 725 px tall at 1280x700 (its three answer boxes wrapped under the chart); the boxes now sit beside the question, next to **Check**. The radio "Have the numbers" question was 779 px tall (the microphone sat under the ATIS transcript); the microphone now sits beside the question. A new test walks every course, level and item (intro card, question, the "?" answer and the feedback after a miss) at both sizes and fails if the page can scroll. It also found long answers after a miss (TAF lines, radio calls, VFR documents), the six-instrument intro and picture options running off a 1280x700 window; long answers now show at question size, the result line no longer repeats the answer shown above it, option keys sit on the label's line, the six-pack is 132 px per gauge below 1400 px wide, and short windows get tighter spacing.
- **0.9.1** No question gives its answer away. The heading above a question now shows the topic (the level), and the item's name appears only after you answer. Before, the airport "Which one means…" picture questions showed the sign or marking name above the pictures, the cloud and front questions showed the cloud or front name, and the airspace "Which airspace is where the arrow points?" questions showed the class. Also fixed: the airport marking questions no longer repeat the marking's name in the question, the VOR "which radial" hint and question no longer hand over the FROM answer, the VOR dots hint no longer gives the one-dot answer, and the airport marking picture questions fit 1280x700 without scrolling. A new test checks every course, level and prompt type.
- **0.9.0** VFR rules (19 items). Fact check against the current 14 CFR 61.3, 61.87, 91.17, 91.103, 91.113, 91.119, 91.151, 91.159, 91.203 and 91.211: the solo card said endorsements also go on the student pilot certificate (no longer; logbook only, within 90 days, for the make and model); the right-of-way category order now follows the current 91.113(d) (towing or refueling aircraft over airships and other powered aircraft); oxygen above 15,000 ft must be provided to everyone aboard (the card said "offered" to passengers); giving way now uses the rule's words (not over, under or ahead unless well clear).
- **0.8.0** Weather reports, clouds and VFR minimums (35 items). Fact check against AC 00-45H, AIM chapter 7, FAA-H-8083-25C and 14 CFR 91.155: the thunderstorm card said "20 miles" (now 20 nautical miles from a severe thunderstorm), and the METAR card said an instrument rating alone allows landing below VFR minimums (now: a special VFR clearance, or an IFR clearance, which takes an instrument rating). 91.155 added to the sources.
- **0.7.0** Radio calls and the airport weather recording (25 items). Fact check against AIM chapter 4, AC 90-66C and FAA-H-8083-25C: the pattern-legs card called the departure leg "upwind"; they are different legs, now explained. Brand names removed: the radio callsign was a make/model name (now "November 123AB"), and one airspace question used a manufacturer name. New phone-width test (`test/phone-browser.mjs`).
- **0.6.0** VOR needles course (8 items) with an on-screen OBS tool.
- **0.5.0** Airspace course (12 items) on the fictional chart.
- **0.4.0** Airport signs, markings and lights course (26 items).
- **0.3.0** Course 3, plotter and sectional chart (28 items). The plotter shows the right placement through the new `onResult` hook.
- **0.2.1** Progress from picture courses survives export and import (item ids such as `airspeed` were dropped before). Interactive tools get `onResult(result, prompt)` to show the right placement after a miss, and the page waits for Enter or Next after an interactive miss instead of moving on after 3 seconds.
- **0.2.0** Course 2, six instruments: 10 items, all one-key answers, gauges drawn live, sources FAA-H-8083-25B chapter 8. Social preview image and link-preview tags.
- **0.1.5** Speak mode: recognizer sound-alikes of the radio words (fower, tree, fife, niner, wun, ait) count; digit runs such as "42" are split; up to 10 recognizer guesses are checked; the page shows what each word counted as.

## Tests

```sh
npm test                                  # unit tests, no browser (seconds)
npm run test:course -- <id>               # one course: its unit + browser tests, fit, leak, phone, export/import (~1 min)
npm run test:framework                    # the app shell on sample courses (phonetic, _example)
npm run test:all                          # unit + framework + every course's generic checks, sampled; fails over 5 minutes
npm run test:live -- <id>                 # after a release: the course + the drill smoke on the live site
python3 scripts/listen_check.py --whisper small.en               # needs faster-whisper
```

Last listen check (v0.1.0, `docs/listen-check.json`): all 344 clips decode to their manifest length (normal clips average 0.78 s, fast 0.61 s). A general-purpose recognizer (faster-whisper `small.en`, CPU) wrote the expected word for 150 of the 172 normal-speed clips (87%): 40/43 for voices A and B, 33/43 for C, 37/43 for D. Most misses are near-spellings of single words heard with no context ("kabek", "zulo", "yankie", "5th"); "fower" is written as plain "four", and "fife" is often misheard ("vives"), which is expected from a recognizer that was never taught the aviation forms. A UK male voice that scored 30/43 was replaced before release.

The runners serve the checkout themselves on a free port and need Playwright (found through `NODE_PATH` or a sibling `../anywhere-store/node_modules`). Fit and leak sample one item per level by default (the seed is printed; `--seed N` replays it, `--exhaustive` walks every item). What each command runs, where a course's tests live and the 5-minute budget: [docs/TESTING.md](docs/TESTING.md). `scripts/suites.sh <url> <outdir> [name ...]` remains as a thin wrapper for older release scripts.
The landing page is a catalog and may scroll; the no-scroll rule applies inside a course. Browser tests load `?seed=N`, which starts in the course view (so the fit check never measures the catalog); `test/landing-browser.mjs` (part of `npm run test:framework`) checks the catalog's widths and that every released card opens its course.

The browser test mocks audio and speech recognition, checks that a new profile is never tested on an item before its intro card, answers 10 letters in a row with single keys (each prompt playing by itself after Start), checks intros wait for their key, that a fresh profile left idle for 30 seconds records no miss, the ? reveal, timed practice, pause and the cheat sheet, answers right and wrong in every mode, reloads to check that progress is kept, exports and imports progress, checks that the page fits 1440x760 and 1280x700 without scrolling, and saves screenshots.

## Course 2: six instruments

The airspeed indicator, attitude indicator, altimeter, turn coordinator, heading indicator and vertical speed indicator, drawn live with the AvioWeave Cockpit gauges. Every question is one key:

- **Read the numbers:** airspeed in knots, altitude in feet (long hand hundreds, short hand thousands), heading, and climb or descent in feet per minute. Pick the reading with 1-4; the wrong options are the usual misreadings (a thousand feet off, the hands swapped, the reciprocal heading).
- **Airspeed color marks:** white arc (flaps may be down), green arc (normal operating range), yellow arc (caution, smooth air only), red line (never exceed). The speeds are a made-up trainer's.
- **Attitude:** nose up, level or down, and turning left, straight or right, with the arrow keys (two at once for both) or the keypad 1-9.
- **Turn coordinator and the ball:** ← left, → right, Enter for not turning or centered. A wing on the L or R mark is a standard-rate turn, 3 degrees per second.
- **What each one shows**, then **the scan**: all six together, agreeing with each other; pick what the airplane is doing.

Each item has its intro card first. Facts follow the FAA *Pilot's Handbook of Aeronautical Knowledge*, FAA-H-8083-25B, chapter 8, in our own words. The course is silent: there is nothing to say aloud, so no audio plays.

## Course 3: airplane parts and what each control does

The main parts of a typical trainer (fuselage, wings, empennage, stabilizers, landing gear, powerplant), the control surfaces (ailerons, elevator, rudder, flaps, trim tab), the three axes (roll, pitch, yaw), what the control wheel and rudder pedals move, adverse yaw and what turns the airplane, and the throttle, mixture, carburetor heat, elevator trim and steering on the ground. 25 items. Every airplane picture is a live 3D model: the AvioWeave Hangar's Needle trainer (a low-wing trainer with retractable tricycle gear and a sliding canopy), with the named part tinted and outlined, control surfaces moving, and the three axes drawn as lines through the center of gravity. Where this trainer differs from many others (high wings with struts, fixed gear, cabin doors) the cards say so in words. The engine controls are not modeled in its cabin yet, so those cards are words only. Answers are 1-4, and the control-wheel questions take one arrow key (↑ push, ↓ pull, ← → turn). Sources: FAA-H-8083-25C chapters 3, 6 and 7, and FAA-H-8083-3C chapters 2, 3 and 9. Checked at phone width with taps.

## Course 4: airport signs, markings and lights

Runway numbers (typed, from a magnetic heading or the other end of the runway), taxiway and runway signs, pavement markings, the rotating beacon, VASI and PAPI glide path lights, and the colors of airport lights: 26 items, each with an intro card first, answered with 1-4 except the typed runway numbers. Generic drawings, not any real airport. Facts follow the AIM chapter 2 and FAA-H-8083-25B chapter 14. Phone width and touch are not yet tested.

## Course 5: plotter and sectional chart

A drag-and-turn plotter on a fictional 1:500,000 chart (not for navigation). Eight plotter skills, each taught before it is tested: edge on the course line, center hole on a meridian (or a parallel for courses near north-south), the reciprocal trap, the inner scale, matching the scale to the chart, distance, true to magnetic course, and measuring a whole course; plus 20 chart symbols answered with 1-4. Placements are graded with a tolerance; after a miss the plotter moves to the right placement and waits for Enter. The plotter works with the mouse and the keyboard (arrow keys and Q/E/A/D, Z zooms). Touch dragging is built in but not yet tested inside the main page, and neither is phone width.

## Course 6: manual flight computer

The round slide-rule flight computer, drawn live and worked on screen. Calculator side: the fixed outer scale (miles, gallons, knots), the turning inner scale (minutes, with hours:minutes), the speed index at 60, placing the decimal point, time en route, distance, ground speed, fuel used and endurance. Wind side: turn the clear azimuth disc to the wind, mark the wind dot above the grommet with the pencil, turn the disc to the true course, slide the card until the dot sits on the true airspeed arc, then read the ground speed at the grommet and the wind correction at the dot and work out the true heading. 15 items, each with an intro card first. The computer works with the mouse, touch and the keyboard (arrow keys turn and slide; W, S and M work the pencil); answers are typed beside the question and graded with a tolerance, and after a miss the computer shows the right setting and waits. Its wind side does the same vector arithmetic as the wind triangle in FAA-H-8083-25C chapter 16, and the tests check it against computed wind triangles (including the handbook's own example: TC 090, TAS 120, wind 045 at 40 gives TH 076 and GS 88). Generic, not any one maker's computer.

## Course 7: electronic flight computer

A generic pocket electronic flight computer, on screen: function keys (time en route, distance, ground speed, fuel used, endurance, heading and ground speed from the wind, nautical/statute miles, Celsius/Fahrenheit, fuel gallons/pounds and pressure altitude), a display that asks for each input in turn, and a keypad. Questions are worked on it (click the keys or type with it focused; Up and Down move between inputs) and the answer is typed beside the question, graded with a tolerance; after a miss the computer shows the right setup and waits. Also what goes in: ground speed (not airspeed) for time and fuel, and true courses with forecast winds, which are true. 13 items. Facts from FAA-H-8083-25C chapters 10, 11, 13 and 16. Not any one maker's device.
## Course 13: flight planning, the nav log

Filling in a VFR navigation log leg by leg on the fictional chart of the plotter course (not for navigation): true course ± wind correction = true heading; ± variation (east is least, west is best) = magnetic heading; ± deviation from a fictional compass deviation card = compass heading; then ground speed, time en route, leg fuel, arrival time and total fuel with the VFR reserve (30 minutes by day, 45 at night). Rows are typed into a nav log form (Tab moves between boxes); after a miss each box shows the right value. 11 items. Facts from FAA-H-8083-25C chapter 16 and 14 CFR 91.151.

## Course 8: VOR needles

The VOR indicator drawn live with the AvioWeave Cockpit gauge: radials, the course selector (OBS), the TO/FROM flag, needle dots (2 degrees each, 10 degrees full scale), which way to turn, which radial you are on, a map that matches the gauge, and reverse sensing. 8 items, each with an intro card first; some answers are set on an on-screen OBS knob, which waits for Enter after a miss. Fictional station, not for navigation. Phone width and touch are not yet tested.

## Course 9: airspace

Airspace classes as drawn on the fictional chart (Class B, C, D, E from the surface, E from 700 ft, G, and where Class A starts), reading the altitude numbers printed on it ("51 over SFC", "51 over 23", the Class D ceiling box), and what it takes to enter: two-way radio contact for Class C and D, a clearance for Class B. 12 items, answered with 1-4, each with an intro card first. Not for navigation. Phone width and touch are not yet tested.

## Course 10: aerodynamics basics

The four forces and steady flight, P-factor and adverse yaw; the wing (chord line, relative wind, angle of attack, Bernoulli and Newton, lift with the square of airspeed, air density); parasite and induced drag, the bottom of the drag curve, wingtip vortices and ground effect; what a stall is, the critical angle of attack, stall recovery, the center of gravity and stalls, spins and spin recovery; what turns the airplane, load factor by bank angle (1 / cos bank), stall speed with load factor, limit load factors and maneuvering speed. 30 items, 1-4 answers, each with an intro card first. Schematic drawings made live in the browser; question pictures carry no names. Facts follow FAA-H-8083-25C chapters 4, 5 and 6 and FAA-H-8083-3C chapter 5. Checked at phone width with taps.

## Course 11: weight and balance

The terms (datum, arm, station, moment, center of gravity, CG limits), basic empty weight, useful load, ramp weight and the standard weights (avgas 6 lb per gallon, jet fuel 6.8, oil 7.5), what too much weight or a CG too far forward or aft does, fixing an out-of-limits load, fuel burn and side-to-side balance, and the arithmetic: fuel weight, a moment, the loaded CG from a table, checking limits, fuel that fits by weight, and the CG change when weight moves. 22 items, all 1-4 answers (a calculator is fine). Every problem uses a fictional airplane, November 123AB (basic empty weight 1,500 lb at 38.0 in, maximum 2,400 lb, CG limits 35.0 to 46.0 in): never use these numbers for a real airplane. Sources: FAA-H-8083-25C chapter 10 and FAA-H-8083-1B. Checked at phone width with taps.

## Course 14: weather reports, clouds and VFR minimums

Decoding fictional METARs (time, wind, visibility, weather codes, cloud layers, the ceiling, temperature and dew point, altimeter, flight category) and TAFs (valid period, FM, TEMPO, PROB), recognizing clouds and front symbols, the temperature/dew point spread, and the VFR visibility and cloud-clearance minimums of 14 CFR 91.155 by airspace class, plus the 1,000 ft / 3 SM rule at a Class D airport. 35 items, 1-4 answers, each with an intro card first. Fictional reports, not for flight planning. Checked at phone width with taps.

## Course 15: radio calls and the airport weather recording

Pattern calls at a fictional airport without a tower (on the CTAF: inbound about 10 miles out, downwind, base, final, clear of the runway, before takeoff), the order of a call, the pattern legs, UNICOM, reading an AWOS or ATIS recording (wind, visibility, clouds and ceiling, temperature and dew point, altimeter, runway in use), and readbacks (hold short, takeoff, landing, squawk, frequency, heading and altitude). 25 items. Calls are spoken through the browser's speech recognition or typed, and graded part by part; the rest are 1-4. The callsign is a registration (November 123AB), no make or model. Checked at phone width (390 px) with taps; touch on a real phone is not tested.

## Course 16: light-gun signals

What the control tower's signal lamp means when your radio is out, from the table in 14 CFR 91.125 and AIM 4-3-13: steady green, flashing green, steady red, flashing red, flashing white and alternating red and green, each with its meaning on the ground and in flight. The lamp is drawn live: flashing lights blink about once a second, alternating red and green swaps colors, and a strip of dots under every picture shows the pattern over time, so a still picture still reads right. Also: acknowledging the tower by day and at night, the radio-failure transponder code, arriving at a tower airport with no radio, and getting the tower's attention at night. 17 items, 1-4 answers (some with four lamp pictures), each with an intro card first. Not legal advice. Checked at phone width with taps.

## Course 17: VFR rules

Plain-language summaries of 14 CFR parts 61 and 91 as taught in the FAA handbooks: what the pilot carries and what must be in the airplane (ARROW), student solo endorsements, right-of-way (converging, head-on, overtaking, categories, landing), minimum safe altitudes, VFR fuel reserves, VFR cruising altitudes, alcohol, supplemental oxygen and preflight information. 19 items, 1-4 answers, each with an intro card first. VFR weather minimums are in the weather course. Not legal advice. Checked at phone width with taps.

## Course 22: aeromedical factors

How the body copes with flying: the four kinds of hypoxia, symptoms and altitudes, the supplemental oxygen rule (14 CFR 91.211), time of useful consciousness, hyperventilation, carbon monoxide, dehydration, fatigue, ear and sinus blocks, decompression sickness and flying after scuba diving, the alcohol rule (14 CFR 91.17) and medication, the vestibular and visual illusions (the leans, coriolis, graveyard spiral, somatogravic, elevator, autokinesis, false horizon) and the approach illusions (runway width and slope, featureless terrain, rain, haze, fog, bright lights). 32 items, 1-4 answers, each with an intro card first. Drawings are made live. A study aid, not medical advice: questions about your own health go to an aviation medical examiner. Sources: FAA-H-8083-25C chapter 17, AIM chapter 8 section 1, eCFR. Checked at phone width with taps.

## Course 23: decision making and risk

Aeronautical decision-making in plain words: the PAVE, IMSAFE, DECIDE, 3P (with CARE and TEAM) and 5 Ps memory aids, the five hazardous attitudes with their antidotes, hazard versus risk, likelihood and severity, the risk matrix, the four principles of risk management, personal minimums, external pressures, and the operational pitfalls (get-there-itis, scud running, VFR into clouds, peer pressure, getting behind the aircraft, skipping checklists). 25 items, 1-4 answers, each with an intro card first. Drawings are made live. Sources: FAA-H-8083-25C chapter 2 and the Risk Management Handbook FAA-H-8083-2A. Checked at phone width with taps.

## Adding a course

More courses are on the way, in the order listed in [docs/CURRICULUM.md](docs/CURRICULUM.md): performance, maneuvers, emergencies and a practice test.

A course is a folder, `src/courses/<id>/`, plus one line in `src/courses/index.js`. Its card on the landing page comes from its row in `src/courses/curriculum.js` (which mirrors `docs/CURRICULUM.md`); artwork is `assets/courses/640/<id>.webp` and `assets/courses/1280/<id>.webp` (2:1) with `art: true` on that row. It lists the items to learn, teaches each one with an intro card, makes prompts, checks answers and draws its pictures. The page does the rest: scheduling, scoring, saving, keys and layout. Answers can be one key, a pick from up to four, typed, or **interactive**: the learner turns or drags an on-screen tool (such as a dial) and the answer is graded with a tolerance. Tools live in `src/tools/<tool>/`.

The full contract, with the rules every course follows, is in [docs/COURSE-API.md](docs/COURSE-API.md). A small working example that uses every answer mode is in `src/courses/_example/`; open the page with `?dev` in the address to try it.

The phonetic course is the audio course: any new spoken words need clips. Add them to `scripts/voice-tokens.json` and run the render script.

## Credits and sources

Facts come from these sources; all wording in this project is our own.

- FAA, *Aeronautical Information Manual*, chapter 4 section 2: 4-2-7 Phonetic Alphabet, 4-2-8 Figures, 4-2-9 Altitudes and Flight Levels, 4-2-10 Directions. https://www.faa.gov/air_traffic/publications/atpubs/aim_html/chap4_section_2.html
- FAA, *Pilot's Handbook of Aeronautical Knowledge*, FAA-H-8083-25B, chapter 8, Flight Instruments (six instruments course; current revision FAA-H-8083-25C). https://www.faa.gov/regulations_policies/handbooks_manuals/aviation/phak
- FAA, *Pilot's Handbook of Aeronautical Knowledge*, FAA-H-8083-25C, chapters 4, 5 and 6, and *Airplane Flying Handbook*, FAA-H-8083-3C, chapter 5 (aerodynamics course). https://www.faa.gov/regulations_policies/handbooks_manuals/aviation/phak
- FAA, *Pilot's Handbook of Aeronautical Knowledge*, FAA-H-8083-25C, chapter 3 Aircraft Construction, chapter 6 Flight Controls, chapter 7 Aircraft Systems (parts and controls course). https://www.faa.gov/regulations_policies/handbooks_manuals/aviation/phak
- FAA, *Airplane Flying Handbook*, FAA-H-8083-3C, chapter 2 Ground Operations, chapter 3 Basic Flight Maneuvers, chapter 9 Approaches and Landings (parts and controls course). https://www.faa.gov/regulations_policies/handbooks_manuals/aviation/airplane_handbook
- 14 CFR 91.125, ATC light signals; FAA, *Aeronautical Information Manual*, 4-3-13 Traffic Control Light Signals (Table 4-3-1) and 6-4-2 Transponder Operation During Two-way Communications Failure; FAA-H-8083-25C chapter 14, Lost Communication Procedures (light-gun signals course). https://www.ecfr.gov/current/title-14/section-91.125
- FAA, *Pilot's Handbook of Aeronautical Knowledge*, FAA-H-8083-25C, chapter 16, Navigation: Basic Calculations and Wind Triangle or Vector Analysis (manual flight computer course). https://www.faa.gov/regulationspolicies/handbooksmanuals/aviation/phak/chapter-16-navigation
- FAA, *Pilot's Handbook of Aeronautical Knowledge*, FAA-H-8083-25C, chapter 10 Weight and Balance, and *Aircraft Weight and Balance Handbook*, FAA-H-8083-1B, chapters 1 and 2 (weight and balance course). https://www.faa.gov/regulations_policies/handbooks_manuals/aviation
- FAA, *Pilot's Handbook of Aeronautical Knowledge*, FAA-H-8083-25C, chapter 17 Aeromedical Factors, and *Aeronautical Information Manual*, chapter 8 section 1, Fitness for Flight (aeromedical course). https://www.faa.gov/air_traffic/publications/atpubs/aim_html/chap8_section_1.html
- FAA, *Pilot's Handbook of Aeronautical Knowledge*, FAA-H-8083-25C, chapter 2 Aeronautical Decision-Making, and *Risk Management Handbook*, FAA-H-8083-2A, chapters 2 to 4 (decision-making course). https://www.faa.gov/regulationspolicies/handbooksmanuals/risk-management-handbook-faa-h-8083-2a
- FAA, *Pilot/Controller Glossary*. https://www.faa.gov/air_traffic/publications/atpubs/pcg_html/
- ICAO, radiotelephony spelling alphabet table, from *Annex 10, Volume II* (archived copy). https://web.archive.org/web/20150320140711/http://www.icao.int/Pages/AlphabetRadiotelephony.aspx
- ICAO, history of Annex 10 and the spelling alphabet. https://icao.int/sites/default/files/postalhistory/annex_10_aeronautical_telecommunications.htm
- Dunlosky, J., Rawson, K. A., Marsh, E. J., Nathan, M. J., and Willingham, D. T. (2013). Improving students' learning with effective learning techniques. *Psychological Science in the Public Interest*, 14(1), 4-58. https://doi.org/10.1177/1529100612453266
- Roediger, H. L., and Karpicke, J. D. (2006). Test-enhanced learning: taking memory tests improves long-term retention. *Psychological Science*, 17(3), 249-255. https://doi.org/10.1111/j.1467-9280.2006.01693.x

Course artwork provided by Lewis Moten.

Software and models:

- **Kokoro-82M** by hexgrad, text-to-speech model, **Apache-2.0**. The four voices are stock voices shipped in the same Apache-2.0 repository; they are not copies of real people. The model card says it was trained on permissive and public-domain audio, including CC BY data (Koniwa `tnc`, CC BY 3.0; SIWIS, CC BY 4.0). https://huggingface.co/hexgrad/Kokoro-82M
- **anywhere-store** v0.1.0, browser storage library, MIT. Vendored copy in `vendor/anywhere-store/` with its license.
- **AvioWeave Hangar** v0.8.1, the 3D Needle trainer, MIT, same author. Vendored copy in `vendor/avioweave-hangar/` (`npm install && npm run sync-hangar`), loaded only by courses that show an airplane. https://github.com/lewismoten/avioweave-hangar
- **three.js** r170 (0.170.0), 3D rendering, MIT. Vendored `vendor/three/three.module.min.js` with its license, mapped by the import map in `index.html` (no CDN). https://threejs.org
- **AvioWeave Cockpit** v0.3.0, flight instrument gauges and the 3D control wheel (yoke), MIT. Vendored copy in `vendor/avioweave-cockpit/` (`npm run sync-cockpit -- --ref v0.3.0`), for courses that show instruments or the control wheel. https://github.com/lewismoten/avioweave-cockpit
- Clip encoding with ffmpeg (libopus, libmp3lame). Speech check with faster-whisper. Neither ships with the site.

## License

MIT. See [LICENSE](LICENSE). The generated voice clips in `audio/` are covered by the same MIT license; the model that made them is Apache-2.0.
