# How it works

What a learner sees and what the engine does, using the aviation pack as the example. For building your own school see [BUILD-YOUR-OWN.md](BUILD-YOUR-OWN.md); for the course contract see [COURSE-API.md](COURSE-API.md).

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

## How the drilling works

Every letter and number has its own place in a ladder of boxes (a Leitner system, a simple form of **spaced repetition**):

- New items arrive a few at a time (five letters, four numbers to begin with), each on an intro card first.
- A quick, correct answer moves it up a box. A correct but slow answer keeps it where it is. A miss sends it back to box 1.
- Higher boxes wait longer before the item comes back: 20 seconds in box 1, 2 minutes, 10 minutes, a day, then four days in box 5 (**mastered**).
- Mastered items keep climbing so they stay mastered: a quick right answer in box 5 waits **two weeks** (box 6), then **six weeks** (box 7). These are "still remember?" refreshes; a miss sends the item back to box 1 like any other miss. The mastery grid draws boxes 6 and 7 in box 5's green with a brighter rim.
- Progress saved before the longer gaps (boxes 0-5) carries over box for box: nothing is lost and nobody's Mastered status changes. Old export files import the same way.
- Items that are due, low in the boxes, often missed or slow to answer are picked more often, so your time goes to what you still get wrong. New items come in a few at a time.
- In a callsign, each letter and digit is graded on its own.

Each prompt makes you pull the answer from memory instead of rereading it (**active recall**). Research on study methods rates spaced practice and self-testing among the most effective ways to learn (Dunlosky et al., 2013; Roediger and Karpicke, 2006).

As your mastery grows, difficulty rises: the voices speak faster, the pause between words shrinks, strings get longer and radio static gets heavier. You can also set speed and static yourself.

The mastery grid shows every letter and number colored by box. Select a square to hear it. While a question is open the squares show only their color and a **?**: a square's name or subtitle could answer the question, and hiding only the asked item's square would point at it by its place in the grid. The names come back as soon as you answer or press **?**.

## Breaks and progress

Courses end. Practice runs in **rounds** of 20 questions (the **Round** setting: 10, 20, 40 or no limit). At the end of a round a **break card** shows how many questions you answered, how many new items you learned, how many were right on the first try, and how many items moved up or down, with the course's progress bar. **Enter** keeps going; **Esc** is done for now and goes back to the course list. The card waits as long as you like and scores nothing. Once you have met every item and nothing is due, the course says **All caught up** and when to come back (in about 2 hours, tomorrow); **Extra practice anyway** is there if you want it. A short "nice work" note marks firsts: your first mastered item, a new level, a course learned, practiced or mastered. There are no streak reminders and no timers.

Each course shows a stage, worked out from the spaced-repetition boxes: **Not started**, **Learning** (some items met), **Learned** (every item met), **Practiced** (every item in box 3 or higher) and **Mastered** (every item in box 5 or higher), with a percentage (the boxes reached, up to box 5, out of the boxes possible). A mastered course also says when its next refresh is due (**Refresh in 9 days**), or how many items are due now (**3 due for a refresh**); opening the course asks those first, and the All caught up card names the next refresh. Course cards on the landing page and released cards in the catalog show a slim progress bar and the stage; a mastered course gets a checkmark and the date it was completed. **Progress** (`#/progress`, in the header) shows your overall progress, **Next up** (the first course in teaching order you haven't mastered whose earlier courses are practiced), every course, and **paths**: *Student pilot knowledge (private pilot written)* and *Radio & signals*. Courses not released yet show as coming soon and don't count against a path ("1 of 11 released courses mastered").

## Guess before the lesson

A few new cards in picture courses start with a **Guess first** question before the lesson, for example "which control swings the nose left and right?" before the card on yaw. Press 1-4 (or Enter if you have no idea): the lesson shows at once with your guess and the right answer. Guesses are never scored, never count as a miss and don't move any box; they are there because wondering about the answer first makes the lesson stick (Richland, Kornell and Kao, 2009). Courses with guesses so far: airplane parts, weather, aerodynamics.

## Mixed review

**Daily review** on the home page (with how many items are due) starts a short, untimed session drawn from every course you have started. Each group heading on the home page has its own **Review** link, and each course has a **Review** button beside its title, for reviewing just that group or course. The addresses are `#/review`, `#/review/group/<group>` and `#/review/course/<course>`.

- A session asks about 18 questions (fewer if you have met fewer items). Only items you have already met are asked: a review never tests something you haven't been shown.
- Due items come first (the weakest and most overdue first), then the weakest of the rest (low box, often missed). Mastered courses' 2-week and 6-week refreshes count as due here too.
- Questions are interleaved: no two in a row from the same course while another course still has questions left, and no course takes more than half a session when others are in scope. Mixing topics like this (**interleaved practice**) makes each question a little harder to recall, which helps it stick (Rohrer and Taylor, 2007).
- Each question shows in its own course's view (its picture, header and mastery grid), answers the same way (one key, **?** to see the answer, no clock) and updates the same boxes as practicing in the course. A small **Review 3/18** badge in the header shows where you are.
- At the end, a **Review done** card shows how many you answered, how many were right first time, and what moved up or down. **Enter** starts another review; **Esc** goes home.

## Group quizzes and the practice written test

- **Group quiz.** Every group with a released course has a **Quiz** link on the home page (and a **Group quiz** button on its catalog page): 20 questions (or all, if the group has fewer cards) mixed across the group's courses, cards you have met first. The made-up saucer group has its own quiz, labeled made-up fun.
- **Practice written.** On the home page: 60 questions from every real course (never the made-up ones), weighted toward the subjects the FAA Private Pilot Airplane knowledge test leans on (rules, airspace, weather, navigation, performance). The weights are our estimate; the FAA does not publish how many questions come from each area. The start card says what the real test is like: 60 questions, 2 hours allowed, 70% to pass (FAA Airman Knowledge Testing Matrix, revised 9/25/26: test PAR, Private Pilot Airplane; the allotted time went from 2.5 to 2.0 hours on April 24, 2023). That is information only: **there is no clock here**. The start card and results also name the real test's subjects that have no released course yet (weather charts, Chart Supplement, GPS and others, from `exams[].gaps` in pack.json), since a pass here would otherwise overstate readiness.
- Both are untimed, show no answers during the test (no ✓ or ✗, no **?**, no cheat sheet) and never change your boxes. Questions show in their own course's view; the side panel shows **Question 7 of 20**.
- At the end: your score, **Pass** at 70% (like the FAA test), a list **by subject area** (each group and course with how many you missed, in place of the ACS codes on the FAA's Airman Knowledge Test Report), then each miss with your answer, the right answer and the course's **why** line when it has one. **Send misses to review** makes each missed card due now (cards you had not met yet count as met, since the list just showed the answer) and starts a review of exactly those cards.
- Results stay in this browser (the last 20 per test); the home page shows your last score next to each Quiz link.

## Your progress

Progress is saved in this browser using IndexedDB through the anywhere-store library (v0.1.0, MIT, vendored in `vendor/anywhere-store/`). If IndexedDB isn't available, the page falls back to local storage, and if that is blocked too, progress lasts until you close the tab. **Export progress** saves a small JSON file; **Import** loads it in any browser. Nothing is sent anywhere.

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
