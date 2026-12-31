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
| 12 | Performance charts & density altitude | `performance` | done | released v0.25.0 |
| 13 | Flight planning: nav log using the plotter + computer | `navlog` | done | released v0.18.0 |
| 14 | Weather reports: METAR/TAF, clouds, fronts, VFR minimums | `weather` | done | released v0.8.0 |
| 15 | Radio calls & the airport weather recording | `radio` | done | released v0.7.0 |
| 16 | Light-gun signals | `lightgun` | done | released v0.13.0 |
| 17 | VFR rules: documents, right-of-way, minimum altitudes, fuel reserves (weather minimums are in `weather`) | `vfr` | done | released v0.9.0 |
| 18 | Flight maneuvers visualized: traffic pattern, steep turns, slow flight, stalls, ground reference, landings | `maneuvers` | done | released v0.52.0 |
| 19 | Emergencies | `emergencies` | done | released v0.26.0 |
| 20 | Practice knowledge test across everything | `practice` | done | released v0.55.0 |
| 21 | Engine & aircraft systems | `systems` | done | released v0.50.0 |
| 22 | Aeromedical factors | `aeromed` | done | released v0.22.0 |
| 23 | Decision making & risk | `adm` | done | released v0.16.0 |
| 24 | Night flying | `night` | done | released v0.24.0 |
| 25 | Magnetic compass: variation, deviation, turning and acceleration errors | `compass` | done | released v0.27.0 |
| 26 | Pitot-static system: what each instrument uses, blockages, alternate static | `pitotstatic` | done | released v0.29.0 |
| 27 | Pilot certificates & privileges: certificate types, ratings, medicals, currency, discovery flight | `certificates` | done | released v0.31.0 |
| 28 | Airworthiness & documents: ARROW, required equipment, inspections, inoperative equipment | `airworthy` | done | released v0.32.0 |
| 29 | Weather hazards: stability, fronts, thunderstorms, icing, fog, wind shear, mountain wave | `weatherhazards` | done | released v0.54.0 |
| 30 | Weather charts & advisories: PIREPs, AIRMETs, SIGMETs, winds aloft, surface and prog charts, GFA | `wxcharts` | done | released v0.57.0 |
| 31 | Chart symbols: sectional symbols, airport data blocks, obstacles, maximum elevation figures, frequencies | `charts` | done | released v0.51.0 |
| 32 | Chart Supplement: reading an airport entry | `chart-supplement` | done | released v0.61.0 |
| 33 | Airport operations: pattern entry, segmented circle, wake turbulence, taxiing in wind, runway incursions | `airportops` | done | released v0.56.0 |
| 34 | Preflight info: NOTAMs, TFRs, required preflight information, weather briefings | `notams` | done | released v0.59.0 |
| 35 | ATC services: flight following, clearances, transponder and ADS-B Out | `atc` | done | released v0.60.0 |
| 36 | GPS navigation | `gps` | done | released v0.62.0 |
| 37 | Accidents & incidents: NTSB Part 830 | `accidents` | done | released v0.53.0 |
| 38 | Preventive maintenance: what an owner-pilot may do, logbook entries | `maintenance` | done | released v0.58.0 |

The `id` column is a suggestion; the builder may change it before the course is released, never after.

The landing page shows one card per row. Both the landing page and the Course catalog (`#/catalog`) read `data/catalog.json`, the one list of every course idea (id, title, section, status, one-line summary, notes, art); this table holds the `curriculum` section, same ids and order, and a unit test compares the two. A row whose id is a registered course is Released (derived, never typed); the rest show the JSON status. Course art: `assets/courses/640/<id>.webp` and `assets/courses/1280/<id>.webp`, `python3 scripts/compress-art.py <id>` once, then `"art": true` in the JSON.

## Future ideas

Generated from `data/catalog.json` by `node scripts/catalog-md.mjs`; edit the JSON, then rerun it. Each idea has a
notes page in the site's Course catalog (`#/catalog/<id>`). To promote one, move it into the `curriculum` section
of the JSON (and add its row to the table above).

### Groups

The Course catalog opens on these groups, in this order. Every idea, including the curriculum rows, is in exactly one.

| Group | slug | Order | Ideas |
|---|---|---|---|
| Start Here | `start` | 1 | 6 |
| The Cockpit | `cockpit` | 2 | 8 |
| How Planes Fly | `how-planes-fly` | 3 | 7 |
| Navigation & Charts | `navigation` | 4 | 11 |
| Weather | `weather` | 5 | 4 |
| Radio & Signals | `radio` | 6 | 13 |
| Airports & Rules | `airports` | 7 | 12 |
| Fly It: Sim Practice | `fly-it` | 8 | 14 |
| Safety & Emergencies | `safety` | 9 | 13 |
| Test Prep | `test-prep` | 10 | 2 |
| Advanced Ratings | `advanced` | 11 | 7 |
| Aircraft Types | `aircraft` | 12 | 21 |
| Aviation Jobs | `jobs` | 13 | 20 |
| Pilot Life & Money | `pilot-life` | 14 | 4 |
| Flight Sim at Home | `home-sim` | 15 | 6 |
| Build Your Own Sim | `build-sim` | 16 | 11 |
| Saucer Academy (bonus) | `saucer` | 17 | 18 |

### Private pilot knowledge

More of what the private pilot knowledge test and checkride ask.

| Idea | id | Group | Status | Art |
|---|---|---|---|---|
| Pilotage & dead reckoning | `pilotage` | Navigation & Charts | Considering | yes |
| Preflight inspection & checklists | `preflight` | Airports & Rules | Considering | yes |
| Checkride oral prep | `oral` | Test Prep | Considering | yes |

### Advanced ratings & aircraft

Instrument flying, more engines, other kinds of aircraft.

| Idea | id | Group | Status | Art |
|---|---|---|---|---|
| Instrument flying basics | `ifr-basics` | Advanced Ratings | Considering | yes |
| Reading approach charts | `approach-plates` | Advanced Ratings | Considering | yes |
| Holding patterns | `holding` | Advanced Ratings | Considering | yes |
| IFR rules & clearances | `ifr-rules` | Advanced Ratings | Considering | yes |
| Twin-engine basics | `multiengine` | Advanced Ratings | Considering | yes |
| Tailwheel basics | `tailwheel` | Advanced Ratings | Considering | yes |
| Water flying | `seaplane` | Aircraft Types | Considering | yes |
| Helicopter basics | `helicopter` | Aircraft Types | Considering | yes |
| Drone rules | `drone` | Aircraft Types | Considering | yes |
| Mountain flying | `mountain` | Advanced Ratings | Considering | yes |

### Sim practice

Fly it in the browser and get scored. Needs a shared in-page practice sim first.

| Idea | id | Group | Status | Art |
|---|---|---|---|---|
| First flight | `sim-straight` | Fly It: Sim Practice | Considering | yes |
| Traffic pattern | `sim-pattern` | Fly It: Sim Practice | Considering | yes |
| Landings | `sim-landings` | Fly It: Sim Practice | Considering | yes |
| Crosswind landings | `sim-crosswind` | Fly It: Sim Practice | Considering | yes |
| Stalls & slow flight | `sim-stalls` | Fly It: Sim Practice | Considering | yes |
| Steep turns | `sim-steepturns` | Fly It: Sim Practice | Considering | yes |
| Ground reference | `sim-groundref` | Fly It: Sim Practice | Considering | yes |
| Engine failure | `sim-engineout` | Fly It: Sim Practice | Considering | yes |
| Cross-country | `sim-xc` | Fly It: Sim Practice | Considering | yes |
| Night landing | `sim-night` | Fly It: Sim Practice | Considering | yes |
| Scenario flights | `sim-scenarios` | Fly It: Sim Practice | Considering | yes |
| Hood work | `sim-instruments` | Fly It: Sim Practice | Considering | yes |

### Other roles in aviation

The jobs around the airplane, and other ways to fly.

| Idea | id | Group | Status | Art |
|---|---|---|---|---|
| Tower controller | `atc-tower` | Aviation Jobs | Considering | yes |
| Approach controller | `atc-radar` | Aviation Jobs | Considering | yes |
| Ground crew & marshaling | `ground-crew` | Aviation Jobs | Considering | yes |
| Fueling | `fueling` | Aviation Jobs | Considering | yes |
| Mechanic's view | `mechanic` | Aviation Jobs | Considering | yes |
| Homebuilt & experimental | `experimental` | Aircraft Types | Considering | yes |
| Ultralights & light sport | `ultralight` | Aircraft Types | Considering | yes |
| Skydiving | `skydiving` | Aviation Jobs | Considering | yes |
| Jump pilot | `jump-pilot` | Aviation Jobs | Considering | yes |
| Gliders | `glider` | Aircraft Types | Considering | yes |
| Hot-air balloons | `balloon` | Aircraft Types | Considering | yes |
| VTOL & air taxi basics | `vtol` | Aircraft Types | Considering | yes |
| Search & rescue | `sar` | Aviation Jobs | Considering | yes |
| Aerial firefighting | `firefighting` | Aviation Jobs | Considering | yes |
| Police air support | `airborne-le` | Aviation Jobs | Considering | yes |
| Air ambulance | `medevac` | Aviation Jobs | Considering | yes |
| Drone jobs & light shows | `drone-jobs` | Aviation Jobs | Considering | not yet |
| Banner towing | `banner-tow` | Aviation Jobs | Considering | yes |
| Crop dusting | `ag` | Aviation Jobs | Considering | yes |

### Signals & communication

Codes, clicks, lights and hand signals.

| Idea | id | Group | Status | Art |
|---|---|---|---|---|
| Morse code for navigation | `morse` | Navigation & Charts | Considering | yes |
| Transponder codes | `squawk` | Radio & Signals | Considering | yes |
| Pilot-controlled lighting | `mic-clicks` | Radio & Signals | Considering | yes |
| Mayday & pan-pan | `distress` | Radio & Signals | Considering | yes |
| Marshaling signals | `marshaling` | Radio & Signals | Considering | yes |
| Ground-to-air rescue signals | `ground-air` | Radio & Signals | Considering | yes |
| Interception signals | `intercept` | Radio & Signals | Considering | yes |
| Glider tow signals | `tow-signals` | Radio & Signals | Considering | yes |
| Talking to other pilots | `ctaf` | Radio & Signals | Considering | yes |
| Radio failure procedures | `no-radio` | Radio & Signals | Considering | yes |
| Airport wind signs | `wind-indicators` | Radio & Signals | Considering | yes |

### Pilot life & careers

Costs, travel, rules about money, and finding your path.

| Idea | id | Group | Status | Art |
|---|---|---|---|---|
| What flying costs | `airport-costs` | Pilot Life & Money | Considering | yes |
| Arriving somewhere new | `fbo-services` | Pilot Life & Money | Considering | yes |
| Small airport vs big airport | `rural-city` | Airports & Rules | Considering | yes |
| Height above what? | `altitudes` | Navigation & Charts | Considering | yes |
| Using the autopilot | `autopilot` | The Cockpit | Considering | yes |
| If the pilot passes out | `pinch-hitter` | Safety & Emergencies | Considering | yes |
| The “black box” | `recorders` | The Cockpit | Considering | yes |
| Your first flight | `discovery` | Start Here | Considering | yes |
| Which license is for you? | `pathways` | Start Here | Considering | yes |
| Becoming a tandem instructor | `tandem-instructor` | Aviation Jobs | Considering | yes |
| Giving rides and tours | `tours` | Aviation Jobs | Considering | yes |
| Flying for money | `for-hire` | Aviation Jobs | Considering | yes |
| Owning a plane | `ownership` | Pilot Life & Money | Considering | yes |
| Renting a plane | `renting` | Pilot Life & Money | Considering | yes |

### Specialty flying

Unusual jobs and the science of flight.

| Idea | id | Group | Status | Art |
|---|---|---|---|---|
| Skywriting & skytyping | `skywriting` | Aviation Jobs | Considering | yes |
| Flyovers & airshows | `events` | Airports & Rules | Considering | yes |
| Fireworks & the sky | `fireworks` | Airports & Rules | Considering | not yet |
| Flying with wildlife | `wildlife` | Aviation Jobs | Considering | yes |
| Mapping from the air | `aerial-survey` | Aviation Jobs | Considering | yes |
| Flying science | `science-flights` | Weather | Considering | yes |
| Why planes are white | `paint` | How Planes Fly | Considering | yes |
| High-altitude flying | `high-altitude` | How Planes Fly | Considering | yes |
| G-forces | `g-force` | How Planes Fly | Considering | yes |
| Aerobatics | `aerobatics` | Fly It: Sim Practice | Considering | yes |
| Model rockets | `model-rockets` | Aircraft Types | Considering | not yet |

### More ideas

Big airplanes, odd landings, hard moments in the cabin, and flight sims at home.

| Idea | id | Group | Status | Art |
|---|---|---|---|---|
| Emergency water landing | `ditching` | Safety & Emergencies | Considering | yes |
| Prop vs turboprop vs jet | `engines` | The Cockpit | Considering | yes |
| Listening to your airplane | `sounds` | The Cockpit | Considering | not yet |
| Flying a blimp | `blimp` | Aircraft Types | Considering | yes |
| Cargo planes | `cargo` | Aircraft Types | Considering | yes |
| Private jets | `bizjet` | Aircraft Types | Considering | yes |
| Airliners | `airliner` | Aircraft Types | Considering | yes |
| Heavy jets | `heavy` | Aircraft Types | Considering | yes |
| Fighter jets | `fighter` | Aircraft Types | Considering | yes |
| Bombers | `bomber` | Aircraft Types | Considering | yes |
| Flying a biplane | `biplane` | Aircraft Types | Considering | yes |
| Supersonic flight | `supersonic` | Aircraft Types | Considering | yes |
| Landing a space shuttle | `shuttle` | Aircraft Types | Considering | yes |
| Landing on snow & ice | `snow-ice` | Safety & Emergencies | Considering | yes |
| Can it land here? | `runway-fit` | How Planes Fly | Considering | yes |
| Emergency landing anywhere | `offfield` | Safety & Emergencies | Considering | yes |
| Aircraft identification | `aircraft-id` | Aircraft Types | Considering | yes |
| FPV drone racing | `fpv-racing` | Aircraft Types | Considering | not yet |
| After a crash | `after-crash` | Safety & Emergencies | Considering | yes |
| Ejection seats & bailing out | `ejection` | Safety & Emergencies | Considering | not yet |
| Unruly passengers | `unruly` | Safety & Emergencies | Considering | yes |
| Fear of flying | `fear` | Safety & Emergencies | Considering | yes |
| In-flight medical emergencies | `medical` | Safety & Emergencies | Considering | yes |
| Flight sim at home: getting started | `sim-start` | Flight Sim at Home | Considering | yes |
| Sim controls & equipment | `sim-gear` | Flight Sim at Home | Considering | yes |
| Build your own sim devices | `sim-diy` | Flight Sim at Home | Considering | yes |
| Building a home cockpit | `sim-cockpit` | Flight Sim at Home | Considering | yes |
| Streaming your flights | `sim-stream` | Flight Sim at Home | Considering | yes |
| Flight sim software over time | `sim-software` | Flight Sim at Home | Considering | yes |
| Learning with a sim | `sim-learning` | Start Here | Considering | yes |

### Build your own sim

Maps, data, code, sound and licenses for making your own flight sim.

| Idea | id | Group | Status | Art |
|---|---|---|---|---|
| Where to find flight maps | `flight-maps` | Build Your Own Sim | Considering | yes |
| Researching your area | `area-research` | Build Your Own Sim | Considering | yes |
| Terrain & map data | `map-data` | Build Your Own Sim | Considering | yes |
| Build a flight sim with AI | `ai-sim-build` | Build Your Own Sim | Considering | yes |
| Working with local AI agents | `local-agents` | Build Your Own Sim | Considering | yes |
| Making aircraft & scenery | `sim-3d-models` | Build Your Own Sim | Considering | yes |
| Connecting real controls | `sim-hardware-code` | Build Your Own Sim | Considering | yes |
| Sounds & radio voices | `sim-audio` | Build Your Own Sim | Considering | yes |
| Licensing for sim builders | `licensing` | Build Your Own Sim | Considering | yes |
| Sharing flight videos & screenshots | `publish-media` | Build Your Own Sim | Considering | yes |
| Publishing your sim | `open-source` | Build Your Own Sim | Considering | yes |

### Bonus: saucer school

Made-up fun. Nothing in this section is real flying.

| Idea | id | Group | Status | Art |
|---|---|---|---|---|
| Flying a standard saucer | `saucer` | Saucer Academy (bonus) | Bonus | yes |
| Saucer glyphs | `glyphs` | Saucer Academy (bonus) | Bonus | yes |
| Crop circle design | `crop-circles` | Saucer Academy (bonus) | Bonus | yes |
| Specimen selection | `specimen-selection` | Saucer Academy (bonus) | Bonus | yes |
| Boarding & transport | `boarding` | Saucer Academy (bonus) | Bonus | yes |
| Saucer light signals | `saucer-lights` | Saucer Academy (bonus) | Bonus | yes |
| Atmospheric entry | `entry` | Saucer Academy (bonus) | Bonus | yes |
| Cloaking failure protocols | `cloak-failure` | Saucer Academy (bonus) | Bonus | yes |
| The art of the blurry photo | `blurry-photos` | Saucer Academy (bonus) | Bonus | yes |
| “Take me to your leader” | `leader` | Saucer Academy (bonus) | Bonus | yes |
| Guest return & ethics | `return-protocol` | Saucer Academy (bonus) | Bonus | yes |
| Decoding human media | `human-media` | Saucer Academy (bonus) | Bonus | yes |
| Managing conspiracy theorists | `conspiracy` | Saucer Academy (bonus) | Bonus | yes |
| Gestures & cultural taboos | `gestures` | Saucer Academy (bonus) | Bonus | yes |
| Weather balloon impersonation | `balloon-disguise` | Saucer Academy (bonus) | Bonus | yes |
| Voice modulation & telepathy etiquette | `telepathy` | Saucer Academy (bonus) | Bonus | yes |
| A history of official excuses | `swamp-gas` | Saucer Academy (bonus) | Bonus | yes |
| Intergalactic public relations | `galactic-pr` | Saucer Academy (bonus) | Bonus | yes |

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
- Full list: [CONTENT-RULES.md](CONTENT-RULES.md).
