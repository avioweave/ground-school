# Curriculum

The courses planned for Ground School, in teaching order. Each course lands as its own minor release.

**Owner:** `done` = released; `integrator` merges and releases and also builds courses; `Builder A` and `Builder B` are the two other course builders; `open` = free to take.

Whoever frees up takes the next `open` row: put your name in the Owner column on your `course/<id>` branch, then follow [COURSE-API.md](COURSE-API.md).

| # | Course | id | Owner | Status |
|---|---|---|---|---|
| 1 | Phonetic alphabet & numbers | `phonetic` | done | released v0.1.0 |
| 2 | Six instruments | `instruments` | done | released v0.2.0 |
| 3 | Airplane parts & what each control does | `parts` | integrator | in progress |
| 4 | Airport signs, markings, lighting, runway numbers | `airport` | done | released v0.4.0 |
| 5 | Plotter & sectional chart: measure true course and distance on a fictional chart | `plotter` | done | released v0.3.0 |
| 6 | Manual flight computer: calculator side + wind side | `e6b` | Builder B | planned |
| 7 | Electronic flight computer, generic | `flightcalc` | Builder B | planned |
| 8 | Radio navigation needles: VOR/CDI | `vor` | done | released v0.6.0 |
| 9 | Airspace on the fictional chart | `airspace` | done | released v0.5.0 |
| 10 | Aerodynamics basics: four forces, stalls, load factor | `aero` | done | released v0.10.0 |
| 11 | Weight & balance | `weight` | Builder B | planned |
| 12 | Performance charts & density altitude | `performance` | Builder B | planned |
| 13 | Flight planning: nav log using the plotter + computer | `navlog` | Builder B | planned |
| 14 | Weather reports: METAR/TAF, clouds, fronts, VFR minimums | `weather` | done | released v0.8.0 |
| 15 | Radio calls & the airport weather recording | `radio` | done | released v0.7.0 |
| 16 | Light-gun signals | `lightgun` | open | |
| 17 | VFR rules: documents, right-of-way, minimum altitudes, fuel reserves (weather minimums are in `weather`) | `vfr` | done | released v0.9.0 |
| 18 | Flight maneuvers visualized: traffic pattern, steep turns, slow flight, stalls, ground reference, landings | `maneuvers` | open | |
| 19 | Emergencies | `emergencies` | open | |
| 20 | Practice knowledge test across everything | `practice` | open | |

The `id` column is a suggestion; the builder may change it before the course is released, never after.

## Rules for every course

- **Sources:** FAA public-domain handbooks only:
  - Pilot's Handbook of Aeronautical Knowledge, FAA-H-8083-25 (the B revision was studied; cite the current revision as well)
  - Airplane Flying Handbook, FAA-H-8083-3
  - Aeronautical Chart Users' Guide
  - Aeronautical Information Manual (AIM)
- **Copyright:** do not copy text or pictures from commercial study books. Write and draw everything yourself.
- **Fictional data:** charts, airports and frequencies are made up and labeled "not for navigation".
- **Writing:** US spelling, plain language for a newcomer, no brand names, sources credited.
- **Flow:** untimed by default, teach before test, one-key answers where they fit, never score without input, a visible change when a question starts. Details in [COURSE-API.md §9](COURSE-API.md#9-flow-rules-every-course).
