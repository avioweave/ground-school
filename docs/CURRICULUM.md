# Curriculum

The courses planned for Ground School, in teaching order. Each course lands as its own minor release.

**Owner:** `done` = released; `integrator` merges and releases and also builds courses; `Builder A`, `Builder B` and `Builder C` are the other course builders; `open` = free to take.

Whoever frees up takes the next `open` row: put your name in the Owner column on your `course/<id>` branch, then follow [COURSE-API.md](COURSE-API.md).

| # | Course | id | Owner | Status |
|---|---|---|---|---|
| 1 | Phonetic alphabet & numbers | `phonetic` | done | released v0.1.0 |
| 2 | Six instruments | `instruments` | done | released v0.2.0 |
| 3 | Airplane parts & what each control does | `parts` | done | released v0.11.0 |
| 4 | Airport signs, markings, lighting, runway numbers | `airport` | done | released v0.4.0 |
| 5 | Plotter & sectional chart: measure true course and distance on a fictional chart | `plotter` | done | released v0.3.0 |
| 6 | Manual flight computer: calculator side + wind side | `e6b` | done | released v0.14.0 |
| 7 | Electronic flight computer, generic | `flightcalc` | done | released v0.17.0 |
| 8 | Radio navigation needles: VOR/CDI | `vor` | done | released v0.6.0 |
| 9 | Airspace on the fictional chart | `airspace` | done | released v0.5.0 |
| 10 | Aerodynamics basics: four forces, stalls, load factor | `aero` | done | released v0.10.0 |
| 11 | Weight & balance | `weight` | done | released v0.15.0 |
| 12 | Performance charts & density altitude | `performance` | Builder B | planned |
| 13 | Flight planning: nav log using the plotter + computer | `navlog` | done | released v0.18.0 |
| 14 | Weather reports: METAR/TAF, clouds, fronts, VFR minimums | `weather` | done | released v0.8.0 |
| 15 | Radio calls & the airport weather recording | `radio` | done | released v0.7.0 |
| 16 | Light-gun signals | `lightgun` | done | released v0.13.0 |
| 17 | VFR rules: documents, right-of-way, minimum altitudes, fuel reserves (weather minimums are in `weather`) | `vfr` | done | released v0.9.0 |
| 18 | Flight maneuvers visualized: traffic pattern, steep turns, slow flight, stalls, ground reference, landings | `maneuvers` | open | |
| 19 | Emergencies | `emergencies` | open | |
| 20 | Practice knowledge test across everything | `practice` | open | |
| 21 | Engine & aircraft systems | `systems` | open | planned |
| 22 | Aeromedical factors | `aeromed` | done | released v0.22.0 |
| 23 | Decision making & risk | `adm` | done | released v0.16.0 |
| 24 | Night flying | `night` | open | planned |

The `id` column is a suggestion; the builder may change it before the course is released, never after.

The landing page shows one card per row, from `src/courses/curriculum.js` (same ids and order; a unit test compares the two). A row whose id is a registered course is a live card; the rest are "Coming soon". Course art: `assets/courses/640/<id>.webp` and `assets/courses/1280/<id>.webp`, `python3 scripts/compress-art.py <id>` once, then `art: true` on the row.

## Future ideas

Artwork exists for these, but they are not on the landing page yet. To show one, move its row into the table above (and into `src/courses/curriculum.js`); no code changes.

### Private pilot and advanced

| Idea | id | Group |
|---|---|---|
| Pitot-static & gyros | `pitotstatic` | private-pilot |
| Magnetic compass | `compass` | private-pilot |
| Chart symbols | `charts` | private-pilot |
| Pilotage & dead reckoning | `pilotage` | private-pilot |
| GPS navigation | `gps` | private-pilot |
| ATC services | `atc` | private-pilot |
| Airport operations | `airportops` | private-pilot |
| Preflight info | `notams` | private-pilot |
| Preflight inspection & checklists | `preflight` | private-pilot |
| Airworthiness & documents | `airworthy` | private-pilot |
| Pilot certificates & privileges | `certificates` | private-pilot |
| Weather hazards | `weatherhazards` | private-pilot |
| Checkride oral prep | `oral` | private-pilot |
| Instrument flying basics | `ifr-basics` | advanced |
| Reading approach charts | `approach-plates` | advanced |
| Holding patterns | `holding` | advanced |
| IFR rules & clearances | `ifr-rules` | advanced |
| Twin-engine basics | `multiengine` | advanced |
| Tailwheel basics | `tailwheel` | advanced |
| Water flying | `seaplane` | advanced |
| Helicopter basics | `helicopter` | advanced |
| Drone rules | `drone` | advanced |
| Mountain flying | `mountain` | advanced |

### Sim practice (needs a shared in-page practice sim first)

| Idea | id | Group |
|---|---|---|
| First flight | `sim-straight` | sim-practice |
| Traffic pattern | `sim-pattern` | sim-practice |
| Landings | `sim-landings` | sim-practice |
| Crosswind landings | `sim-crosswind` | sim-practice |
| Stalls & slow flight | `sim-stalls` | sim-practice |
| Steep turns | `sim-steepturns` | sim-practice |
| Ground reference | `sim-groundref` | sim-practice |
| Engine failure | `sim-engineout` | sim-practice |
| Cross-country | `sim-xc` | sim-practice |
| Night landing | `sim-night` | sim-practice |
| Scenario flights | `sim-scenarios` | sim-practice |
| Hood work | `sim-instruments` | sim-practice |

### Other roles

| Idea | id | Group |
|---|---|---|
| Tower controller | `atc-tower` | other-roles |
| Approach controller | `atc-radar` | other-roles |
| Ground crew & marshaling | `ground-crew` | other-roles |
| Fueling | `fueling` | other-roles |
| Mechanic's view | `mechanic` | other-roles |
| Homebuilt & experimental | `experimental` | other-roles |
| Ultralights & light sport | `ultralight` | other-roles |
| Skydiving | `skydiving` | other-roles |
| Jump pilot | `jump-pilot` | other-roles |
| Gliders | `glider` | other-roles |
| Hot-air balloons | `balloon` | other-roles |
| VTOL & air taxi basics | `vtol` | other-roles |
| Search & rescue | `sar` | other-roles |
| Aerial firefighting | `firefighting` | other-roles |
| Police air support | `airborne-le` | other-roles |
| Air ambulance | `medevac` | other-roles |
| Banner towing | `banner-tow` | other-roles |
| Crop dusting | `ag` | other-roles |

### Signals & communication

| Idea | id | Group |
|---|---|---|
| Morse code for navigation | `morse` | signals-codes |
| Transponder codes | `squawk` | signals-codes |
| Pilot-controlled lighting | `mic-clicks` | signals-codes |
| Mayday & pan-pan | `distress` | signals-codes |
| Marshaling signals | `marshaling` | signals-codes |
| Ground-to-air rescue signals | `ground-air` | signals-codes |
| Interception signals | `intercept` | signals-codes |
| Glider tow signals | `tow-signals` | signals-codes |
| Talking to other pilots | `ctaf` | signals-codes |
| Radio failure procedures | `no-radio` | signals-codes |
| Airport wind signs | `wind-indicators` | signals-codes |

### Pilot life & careers

| Idea | id | Group |
|---|---|---|
| What flying costs | `airport-costs` | pilot-life |
| Arriving somewhere new | `fbo-services` | pilot-life |
| Small airport vs big airport | `rural-city` | pilot-life |
| Height above what? | `altitudes` | pilot-life |
| Using the autopilot | `autopilot` | pilot-life |
| If the pilot passes out | `pinch-hitter` | pilot-life |
| The “black box” | `recorders` | pilot-life |
| Your first flight | `discovery` | pilot-life |
| Which license is for you? | `pathways` | pilot-life |
| Becoming a tandem instructor | `tandem-instructor` | pilot-life |
| Giving rides and tours | `tours` | pilot-life |
| Flying for money | `for-hire` | pilot-life |
| Owning a plane | `ownership` | pilot-life |
| Renting a plane | `renting` | pilot-life |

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
