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

The landing page shows one card per row. Both the landing page and the Course catalog (`#/catalog`) read `data/catalog.json`, the one list of every course idea (id, title, section, status, one-line summary, notes, art); this table holds the `curriculum` section, same ids and order, and a unit test compares the two. A row whose id is a registered course is Released (derived, never typed); the rest show the JSON status. Course art: `assets/courses/640/<id>.webp` and `assets/courses/1280/<id>.webp`, `python3 scripts/compress-art.py <id>` once, then `"art": true` in the JSON.

## Future ideas

Generated from `data/catalog.json` by `node scripts/catalog-md.mjs`; edit the JSON, then rerun it. Each idea has a
notes page in the site's Course catalog (`#/catalog/<id>`). To promote one, move it into the `curriculum` section
of the JSON (and add its row to the table above).

### Private pilot knowledge

More of what the private pilot knowledge test and checkride ask.

| Idea | id | Status | Art |
|---|---|---|---|
| Pitot-static & gyros | `pitotstatic` | Considering | yes |
| Magnetic compass | `compass` | Considering | yes |
| Chart symbols | `charts` | Considering | yes |
| Pilotage & dead reckoning | `pilotage` | Considering | yes |
| GPS navigation | `gps` | Considering | yes |
| ATC services | `atc` | Considering | yes |
| Airport operations | `airportops` | Considering | yes |
| Preflight info | `notams` | Considering | yes |
| Preflight inspection & checklists | `preflight` | Considering | yes |
| Airworthiness & documents | `airworthy` | Considering | yes |
| Pilot certificates & privileges | `certificates` | Considering | yes |
| Weather hazards | `weatherhazards` | Considering | yes |
| Checkride oral prep | `oral` | Considering | yes |

### Advanced ratings & aircraft

Instrument flying, more engines, other kinds of aircraft.

| Idea | id | Status | Art |
|---|---|---|---|
| Instrument flying basics | `ifr-basics` | Considering | yes |
| Reading approach charts | `approach-plates` | Considering | yes |
| Holding patterns | `holding` | Considering | yes |
| IFR rules & clearances | `ifr-rules` | Considering | yes |
| Twin-engine basics | `multiengine` | Considering | yes |
| Tailwheel basics | `tailwheel` | Considering | yes |
| Water flying | `seaplane` | Considering | yes |
| Helicopter basics | `helicopter` | Considering | yes |
| Drone rules | `drone` | Considering | yes |
| Mountain flying | `mountain` | Considering | yes |

### Sim practice

Fly it in the browser and get scored. Needs a shared in-page practice sim first.

| Idea | id | Status | Art |
|---|---|---|---|
| First flight | `sim-straight` | Considering | yes |
| Traffic pattern | `sim-pattern` | Considering | yes |
| Landings | `sim-landings` | Considering | yes |
| Crosswind landings | `sim-crosswind` | Considering | yes |
| Stalls & slow flight | `sim-stalls` | Considering | yes |
| Steep turns | `sim-steepturns` | Considering | yes |
| Ground reference | `sim-groundref` | Considering | yes |
| Engine failure | `sim-engineout` | Considering | yes |
| Cross-country | `sim-xc` | Considering | yes |
| Night landing | `sim-night` | Considering | yes |
| Scenario flights | `sim-scenarios` | Considering | yes |
| Hood work | `sim-instruments` | Considering | yes |

### Other roles in aviation

The jobs around the airplane, and other ways to fly.

| Idea | id | Status | Art |
|---|---|---|---|
| Tower controller | `atc-tower` | Considering | yes |
| Approach controller | `atc-radar` | Considering | yes |
| Ground crew & marshaling | `ground-crew` | Considering | yes |
| Fueling | `fueling` | Considering | yes |
| Mechanic's view | `mechanic` | Considering | yes |
| Homebuilt & experimental | `experimental` | Considering | yes |
| Ultralights & light sport | `ultralight` | Considering | yes |
| Skydiving | `skydiving` | Considering | yes |
| Jump pilot | `jump-pilot` | Considering | yes |
| Gliders | `glider` | Considering | yes |
| Hot-air balloons | `balloon` | Considering | yes |
| VTOL & air taxi basics | `vtol` | Considering | yes |
| Search & rescue | `sar` | Considering | yes |
| Aerial firefighting | `firefighting` | Considering | yes |
| Police air support | `airborne-le` | Considering | yes |
| Air ambulance | `medevac` | Considering | yes |
| Banner towing | `banner-tow` | Considering | yes |
| Crop dusting | `ag` | Considering | yes |

### Signals & communication

Codes, clicks, lights and hand signals.

| Idea | id | Status | Art |
|---|---|---|---|
| Morse code for navigation | `morse` | Considering | yes |
| Transponder codes | `squawk` | Considering | yes |
| Pilot-controlled lighting | `mic-clicks` | Considering | yes |
| Mayday & pan-pan | `distress` | Considering | yes |
| Marshaling signals | `marshaling` | Considering | yes |
| Ground-to-air rescue signals | `ground-air` | Considering | yes |
| Interception signals | `intercept` | Considering | yes |
| Glider tow signals | `tow-signals` | Considering | yes |
| Talking to other pilots | `ctaf` | Considering | yes |
| Radio failure procedures | `no-radio` | Considering | yes |
| Airport wind signs | `wind-indicators` | Considering | yes |

### Pilot life & careers

Costs, travel, rules about money, and finding your path.

| Idea | id | Status | Art |
|---|---|---|---|
| What flying costs | `airport-costs` | Considering | yes |
| Arriving somewhere new | `fbo-services` | Considering | yes |
| Small airport vs big airport | `rural-city` | Considering | yes |
| Height above what? | `altitudes` | Considering | yes |
| Using the autopilot | `autopilot` | Considering | yes |
| If the pilot passes out | `pinch-hitter` | Considering | yes |
| The “black box” | `recorders` | Considering | yes |
| Your first flight | `discovery` | Considering | yes |
| Which license is for you? | `pathways` | Considering | yes |
| Becoming a tandem instructor | `tandem-instructor` | Considering | yes |
| Giving rides and tours | `tours` | Considering | yes |
| Flying for money | `for-hire` | Considering | yes |
| Owning a plane | `ownership` | Considering | yes |
| Renting a plane | `renting` | Considering | yes |

### Specialty flying

Unusual jobs and the science of flight.

| Idea | id | Status | Art |
|---|---|---|---|
| Skywriting & skytyping | `skywriting` | Considering | yes |
| Flyovers & airshows | `events` | Considering | yes |
| Flying with wildlife | `wildlife` | Considering | yes |
| Mapping from the air | `aerial-survey` | Considering | yes |
| Flying science | `science-flights` | Considering | yes |
| Why planes are white | `paint` | Considering | yes |
| High-altitude flying | `high-altitude` | Considering | yes |
| G-forces | `g-force` | Considering | yes |
| Aerobatics | `aerobatics` | Considering | yes |

### More ideas

Big airplanes, odd landings, hard moments in the cabin, and flight sims at home.

| Idea | id | Status | Art |
|---|---|---|---|
| Emergency water landing | `ditching` | Considering | not yet |
| Prop vs turboprop vs jet | `engines` | Considering | not yet |
| Flying a blimp | `blimp` | Considering | not yet |
| Cargo planes | `cargo` | Considering | not yet |
| Private jets | `bizjet` | Considering | not yet |
| Airliners | `airliner` | Considering | not yet |
| Heavy jets | `heavy` | Considering | not yet |
| Fighter jets | `fighter` | Considering | not yet |
| Bombers | `bomber` | Considering | not yet |
| Flying a biplane | `biplane` | Considering | not yet |
| Supersonic flight | `supersonic` | Considering | not yet |
| Landing a space shuttle | `shuttle` | Considering | not yet |
| Landing on snow & ice | `snow-ice` | Considering | not yet |
| Can it land here? | `runway-fit` | Considering | not yet |
| Emergency landing anywhere | `offfield` | Considering | not yet |
| Aircraft identification | `aircraft-id` | Considering | not yet |
| After a crash | `after-crash` | Considering | not yet |
| Unruly passengers | `unruly` | Considering | not yet |
| Fear of flying in flight | `fear` | Considering | not yet |
| In-flight medical emergencies | `medical` | Considering | not yet |
| Flight sim at home: getting started | `sim-start` | Considering | not yet |
| Sim controls & equipment | `sim-gear` | Considering | not yet |
| Build your own sim devices | `sim-diy` | Considering | not yet |
| Building a home cockpit | `sim-cockpit` | Considering | not yet |
| Streaming your flights | `sim-stream` | Considering | not yet |
| Flight sim software over time | `sim-software` | Considering | not yet |
| Learning with a sim | `sim-learning` | Considering | not yet |

### Bonus: saucer school

Made-up fun. Nothing in this section is real flying.

| Idea | id | Status | Art |
|---|---|---|---|
| Flying the saucer | `saucer` | Bonus | yes |
| Saucer glyphs | `glyphs` | Bonus | yes |
| Crop circle design | `crop-circles` | Bonus | not yet |
| Specimen selection | `specimen-selection` | Bonus | not yet |
| Boarding & transport | `boarding` | Bonus | not yet |
| Saucer light signals | `saucer-lights` | Bonus | not yet |
| Atmospheric entry | `entry` | Bonus | not yet |
| Cloaking failure protocols | `cloak-failure` | Bonus | not yet |
| The art of the blurry photo | `blurry-photos` | Bonus | not yet |
| “Take me to your leader” | `leader` | Bonus | not yet |
| Guest return & ethics | `return-protocol` | Bonus | not yet |
| Decoding human media | `human-media` | Bonus | not yet |
| Managing conspiracy theorists | `conspiracy` | Bonus | not yet |
| Gestures & cultural taboos | `gestures` | Bonus | not yet |
| Weather balloon impersonation | `balloon-disguise` | Bonus | not yet |
| Voice modulation & telepathy etiquette | `telepathy` | Bonus | not yet |
| A history of official excuses | `swamp-gas` | Bonus | not yet |
| Intergalactic public relations | `galactic-pr` | Bonus | not yet |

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
