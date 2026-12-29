# Figures: real-world pictures in courses

Courses can ask for pictures before they exist. A course publishes with a neutral placeholder; the picture drops in later with one command and no code change.

## The standard (one ratio for every course)

| What | Size | Where |
|---|---|---|
| Master (what Lewis makes) | **1200 x 900** PNG, 4:3 | not committed |
| In-course picture | 800 x 600 WebP q80 | `assets/figures/800/<course>/<slot>.webp` |
| Option thumbnail, help card | 320 x 240 WebP q80 | `assets/figures/320/<course>/<slot>.webp` |
| Course covers (unchanged) | 1280 x 640 and 640 x 320, 2:1 | `assets/courses/{1280,640}/<id>.webp` |

- **4:3 only.** No per-course sizes. Encoding is the same as `scripts/compress-art.py`: Pillow WebP, quality 80, method 6.
- **Fit:** the drill draws a scene 280 px wide at 1280x700 (320 at 1440 and up), so a figure is 280 x 210: shorter than the square course drawings it sits beside or replaces, so it fits the ~465 px drill column with room for the question, options and the result row. At phone width (390) it is 280 x 210 too. 800 px covers a 2.5x screen at 320 px wide; 320 px covers option thumbnails (110-132 px) at 2x+.
- **Budget:** about 50-80 KB per 800 file and 10-15 KB per 320 file. All figures together must stay under 5 MB (`test/figures.test.mjs`), so the whole art folder stays near Lewis's 20 MB cap.

### Style line (part of every request)

> Match the existing AvioWeave Ground School course art: clean semi-realistic illustration, calm navy/cyan-friendly palette, soft natural light. No brands, logos, aircraft registrations, tail numbers or insignia. Minimal text (none is best). Any aircraft is a generic small single-engine airplane, small and in the background.

## Accuracy rule: what a figure may show

AI pictures get exact details wrong in ways Lewis would have to audit while learning. So figures are **only** for scene-setting and real-world look:

- Yes: cloud types, fog, haze, a thunderstorm on the horizon, icing on a wing seen from the cabin, an FBO lobby, a fuel truck, a ramp at night, farmland from 2,000 ft, a hot mountain airport.
- No (stays code-drawn, or the 3D trainer models via `src/lib/plane3d.js`): light-gun colors, signals, signs and markings, chart symbols, instrument readings, marshaling poses, airplane parts and lights, anything where the exact detail **is** the lesson.

Be selective: a few slots per course where a real picture truly helps, not one per item.

## Using a slot in a course

A scene declares `figure: '<slot-id>'`:

```js
scene: { figure: 'radiation-fog' }                    // placeholder until delivered, then the picture
scene: { cloud: 'cumulus', figure: 'cloud-cumulus' }   // "upgrade slot": the course drawing until delivered
```

- Delivered: the page shows the 800 file (the 320 file on option buttons and help cards), 4:3 at the scene width.
- Wanted and the scene has only `figure`: a striped neutral 4:3 box that says "picture coming". It never shows the slot title or the answer.
- Wanted and the scene also has the course's own drawing keys: the course draws it as before (no regression); the picture replaces it once delivered.
- Alt text: the manifest `alt` on intro cards; a generic "Picture for this question" on questions, so the picture's description cannot give the answer away. The picture itself must not give the answer away either: a question that names a cloud type may show the cloud, but a "what do you expect?" question must not show the outcome.

Then add the slot to `data/figures.json` (or append it to the shared wishlist below and run the request script).

## `data/figures.json`

```json
{ "course": "weather", "slot": "cloud-cumulus", "title": "Cumulus clouds",
  "purpose": "Why the course needs it", "prompt": "The picture idea for the image model",
  "status": "wanted", "alt": "What the picture shows, in plain words" }
```

`status` is `wanted` or `delivered`; delivered means both webp files exist at their sizes (unit-tested both ways, plus every file in `assets/figures` belongs to a slot, and the size budget). Keep the list append-only: request batches are cut in its order.

## Asking for pictures

```sh
node scripts/figures-request.mjs
```

1. Merges new lines from the shared wishlist `~/.hermes/cache/scratch/gs-figures/wanted.jsonl` (builders append `{course, slot, title, purpose, prompt}`; a "Photorealistic ... 4:3" wrapper is dropped because the style line covers it).
2. Writes [FIGURE-REQUESTS.md](FIGURE-REQUESTS.md): a ChatGPT-ready instruction block plus a `File name | Course | What it shows | Picture idea` table of every wanted slot, grouped by course.
3. Upserts the Gopher It request file `~/files/private/ground-school-requests/requests.json` (format `gopher-it/v1`, sync source project "Ground School images", agent `ground-school-figures`): one `files` request per batch of up to 25 slots, key `figures-batch-<n>`, priority 4, accept `.zip, .png, .webp`, details = the block + the table. Fully delivered batches get `withdrawn: true`. The Gopher It server syncs every 5 minutes (`php ~/dev/gopher-it/bin/gopher sync` to do it now).

## Adding pictures

```sh
python3 scripts/import-figures.py <zip-or-folder> [...]     # --check validates only
python3 scripts/figures-answers.py                          # imports uploads from Gopher It's answers.json
node scripts/figures-request.mjs                            # refresh the list; withdraws finished batches
```

`import-figures.py` takes files named `<course>__<slot>.png` (or .webp/.jpg), checks the slot exists and the picture is 4:3 and at least 800 x 600, writes both webps from the master, and sets the slot to `delivered`. It runs nothing else. Look at the pictures (contact sheet + vision check, same as the course art intake) before committing; then `npm test` and release as usual.
