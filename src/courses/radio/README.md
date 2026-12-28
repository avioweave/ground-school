# Radio calls & the airport weather recording

A Ground School course for three radio skills:

1. **Pattern calls at an airport without a tower.** These are announced on the CTAF: inbound about 10 miles out, then downwind, base, final, clear of the runway, and before takeoff. The course also covers which frequency to use, the order of the parts of a call, the legs of the pattern and what a UNICOM can and cannot do.
2. **The airport weather recording (AWOS and ATIS).** A written-out recording of wind, visibility, clouds and ceiling, temperature and dew point, altimeter and the runway in use, plus how ATIS differs from AWOS. On your first call to ground you say you have the ATIS ("with information Bravo").
3. **Readbacks.** You read back a taxi clearance with a hold-short instruction, takeoff and landing clearances, a squawk code, a frequency change, and a heading and altitude.

Everything is fictional: the airport (Millbrook, no tower; Cedar Gap, towered), the frequencies, the callsign (November 123AB) and the weather. Not for navigation.

## Saying a call

Calls are spoken. **Enter** (or the **Say it** button) starts the browser's speech recognition, and the call is checked as soon as the words come back. Browsers without speech recognition show only a text box, and you can always type the call instead. Enter never checks an empty call.

Grading goes part by part (`calls.js`, `gradeCall`). A call is a list of parts: who you are calling, your callsign, where you are, the runway, what you will do, and the airport name again. Each part can be said in several accepted ways. Each part is found in your words with the page's scorer in spoken mode, `score(part, words, { spoken: true })`. That means recognizer spellings such as "alpha", "three", "nine", "to" (for two) and "123AB" count the same as they do on the Speak path of the phonetic course. Extra words ("uh", "and") are fine. A miss names what was missing, for example *Missing: "Millbrook" again at the end.* As on the rest of the site, **?** shows the model call and then counts as learning, not as a miss. The course is untimed.

## Adopting the AvioWeave Radio Chatter library later

The sibling library `avioweave-radio-chatter` (airport radio traffic with voices and swappable location packs) is still being built. This course does not depend on it yet, but it is written so that switching to it changes data, not items:

- `calls.js` `LOCATION` has the shape of one of that library's location packs (`airportName`, `ctaf`, `unicom`, `awos`, `runways`, a towered neighbor, `fiction: true`). Swapping in the library's fictional default pack, or a pack the learner loads, needs no other changes.
- `index.js` `TEMPLATES` uses the library's placeholder style (`{airportName}`, `{callsign}`, `{runway}` and so on) and `fill()` fills them in. The library's own templates can replace these one for one.
- Recordings and ATC messages are plain text lines (`makeRecording`, `readback`). When the library's voices are vendored, a scene can play the same lines instead of showing them, and the questions stay the same.
- Grading stays here. Whatever the library says, the learner's call is still graded by `gradeCall` with the site's scorer.

## Files

| File | What it does |
| --- | --- |
| `index.js` | Course module: items, prompts, intro cards and scenes. |
| `calls.js` | Fictional location, callsign, phrase helpers, and the part-by-part grader for spoken calls. |
| `draw.js` | Traffic pattern diagram, radio display for recordings, ATC message bubble (own drawings, schematic). |
| `../../tools/radio-mic/` | The microphone tool: speech recognition or typing. Its value is `{ alternatives: [...] }`. |

## Sources

FAA public-domain material only. The wording is our own.

- Aeronautical Information Manual (AIM), chapter 4: 4-1-9 (traffic advisory practices at airports without operating control towers), 4-2 (radio communications phraseology and techniques), 4-3-3 (traffic patterns) and 4-4-7 (readbacks).
- Pilot's Handbook of Aeronautical Knowledge, FAA-H-8083-25B, chapter 14, Airport Operations. The current revision is FAA-H-8083-25C.
- AC 00-45, Aviation Weather Services, for automated weather observations.

## Tests

- `node --test test/radio.test.mjs`
- `node test/radio-browser.mjs http://127.0.0.1:PORT/ [screenshot-dir]`. Speech recognition is mocked. The test also checks a page with no speech recognition.
