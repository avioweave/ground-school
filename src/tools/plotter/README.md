# Plotter and sectional chart tool

An interactive navigation plotter on a fictional sectional-style chart. You learn to measure a true course and a distance the way it is done on a paper chart, then you are tested on it. A drill covers chart symbols.

Open `index.html` in this folder from any static web server. It does not depend on the rest of the site.

**The chart is fictional.** Every airport, town, frequency, elevation and position on it is made up for training. It is drawn at sectional scale (1:500,000). **Not for navigation.**

## What is here

| File | What it does |
| --- | --- |
| `geometry.js` | Pure math: true course between two chart points, distance, scale conversion (sectional and WAC, nautical and statute miles), true to magnetic course, the reciprocal and wrong-scale detectors, plotter pose math for dragging, turning and keyboard nudges, protractor readings. |
| `chart.js` | The fictional chart as SVG markup: latitude and longitude lines every 30 minutes with minute tick marks, airports with chart-style symbols, towns, roads, a river and lake, two VORs with compass roses turned to magnetic north, an isogonic line (6°W), Class C, D and E airspace, an obstruction tower, maximum elevation figures and a NOT FOR NAVIGATION label. |
| `plotter.js` | The plotter: a straight edge with sectional and WAC scales in nautical and statute miles, a half-circle protractor with outer (0-180) and inner (180-360) numbers, a small inner scale for courses near north or south, and a center hole on the edge. Drags with mouse or touch, turns with the round handles, and works from the keyboard. |
| `course.js` | Lessons, test questions and grading, and the chart-symbol drill. |
| `scenes.js` | Static chart crops with the plotter on them, single symbols and a variation diagram (pure SVG strings). |
| `index.js` | The tool for the course API (`answer: { type: 'interactive', tool: 'plotter' }`), used by `src/courses/plotter/`. |
| `demo.js`, `plotter.css` | The standalone page. |

## Using the plotter

- Drag the body to move it. Drag a round handle at either end to turn it about the center hole.
- Shift+drag slides it along its edge without turning (handy for putting the center hole on a meridian).
- Keyboard (click the plotter first, or just type when no answer box has focus): arrow keys move 1 mm, **Q**/**E** (or **[** and **]**) turn 1°, **A**/**D** slide along the edge. Hold Shift for bigger steps and Alt for finer ones.
- **Z** zooms in around the plotter so the small numbers are easy to read.

## Lessons (taught before they are tested)

1. Meet the plotter.
2. Lay the straight edge along the course line.
3. Slide until the center hole sits on a meridian.
4. Read the true course and pick between the two numbers (the reciprocal trap).
5. Near north or south: put the hole on a parallel and read the small inner scale.
6. Measure distance with the matching scale: sectional, not WAC; nautical, not statute miles.
7. True course to magnetic course: "east is least, west is best".

Steps where you move the plotter finish by themselves when it is in place. Press **?** to see it done. Choice steps take one key (1-4) and are practice only.

## Measure test

"Measure the true course and distance from one airport to another." Place the plotter, type the true course and the distance in nautical miles (and, every third question, the magnetic course), and press Enter. Answers within ±2° and ±1 NM count. Nothing is graded until you press Enter with every box filled, and a question waits as long as you need.

A wrong answer shows the right placement on the chart and says what went wrong, for example:

- "You read 245°, the answer is 065°: you used the wrong number (the reciprocal)."
- A distance read off the statute-mile or WAC scale is named as such.
- A magnetic course with the variation applied the wrong way round says that west variation is added.

## Chart-symbol drill

Each symbol is shown on an intro card first. Then you see a symbol and press 1-4 to name it: airport types (towered or not, hard or soft runway, large, private, heliport, seaplane base, fuel, beacon), obstructions, the VOR symbol, the isogonic line and airspace boundaries (Class B, C, D, E and the 700 ft and 1,200 ft shading).

## In the main page

The course `src/courses/plotter/` drills the same skills through the course API: placing the edge and the center hole (the plotter tool), reading the right number and the inner scale, choosing the scale, reading a distance, true to magnetic, measuring a whole course (type the answers in the boxes under the chart and press Enter), and 20 chart symbols. The standalone page is the roomier workbench with the guided lessons.

## Tests

- `node --test test/plotter-geometry.test.mjs test/plotter-course.test.mjs` (part of `npm test`).
- Course: `node --test test/plotter.test.mjs`.
- Browser: serve the repository folder, then `node test/plotter-browser.mjs http://127.0.0.1:PORT/src/tools/plotter/ [screenshot-dir]` (standalone page) and `node test/plotter-app-browser.mjs http://127.0.0.1:PORT/ [screenshot-dir]` (the course in the main page). Both need the `playwright` package.

## Sources

All from free, public-domain FAA publications. No text or images were copied from commercial study books.

- FAA, *Pilot's Handbook of Aeronautical Knowledge*, FAA-H-8083-25B, Chapter 16 "Navigation" (plotting a course with a plotter, measuring distance, variation and the isogonic line). The current revision is FAA-H-8083-25C, which covers the same material in its navigation chapter.
- FAA, *Aeronautical Chart Users' Guide*, VFR terms and symbols section (sectional scale, airport symbols and colors, obstructions, airspace boundaries, isogonic lines, maximum elevation figures).
- FAA, *Aeronautical Information Manual* (AIM), Chapter 3, Airspace, for the airspace classes the symbols stand for.

The projection is simplified: meridians are drawn straight and parallel. On a real sectional (Lambert projection) meridians lean toward each other slightly, about 1° across a chart this size, which is why pilots measure at a meridian near the middle of the course. Here every meridian gives the same reading, and answers are graded on this chart's own geometry.
