// GPS navigation for VFR pilots: what GPS is and the minimum satellites
// needed, RAIM (Receiver Autonomous Integrity Monitoring) and WAAS (Wide
// Area Augmentation System), direct-to navigation, the nearest-airport
// (NRST) function, GPS outages/NOTAMs, database currency, and the
// distinction between TSO-certified panel-mount GPS and handheld/
// portable use. Sourced from the current AIM Chapter 1 paragraphs
// 1-1-17 (Global Positioning System) and 1-1-18 (Wide Area Augmentation
// System), and the Pilot's Handbook of Aeronautical Knowledge (FAA-H-
// 8083-25C) Chapter 16 "Navigation" (fetched live from faa.gov,
// 2026-12-31; see `sources` below). A study aid, not legal advice.

import { sceneHtml } from './draw.js';

const shuffle = (rng, list) => { const a = list.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const uniq = (a) => [...new Set(a)];

// ---------------- facts (unit-tested; current AIM / PHAK text) ----------------
/** AIM 1-1-17: minimum satellites needed for a 3-D position, and for RAIM fault detection / FDE. */
export const GPS_SATS = { position3d: 4, raimDetect: 5, raimDetectBaro: 4, fdeExclude: 6, fdeExcludeBaro: 5 };

// ---------------- items ----------------
const I = (id, short, label, group, title, text, answer, scene, miss, qs) => ({ id, short, label, group, title, text, answer, scene, miss, qs });

export const ITEMS = [
  // ---- GPS fundamentals ----
  I('gpswhat', 'GPS', 'What GPS is', 'basics', 'What GPS is',
    'AIM 1-1-17 describes the Global Positioning System as a space-based radio navigation system used to determine precise position anywhere in the world, operated by the Department of Defense with a 24-satellite constellation.',
    'A space-based radio navigation system that determines precise position anywhere in the world',
    { view: 'cards', cards: [{ big: '24-SAT\nCONSTEL-\nLATION', small: 'operated by\nthe DoD' }, { big: 'SPACE-\nBASED\nRADIO NAV', small: 'worldwide\nposition' }] },
    'AIM 1-1-17: GPS is a DoD-operated, space-based radio navigation system for worldwide position.',
    [
      ['What is the Global Positioning System (GPS), per AIM 1-1-17?', 'A space-based radio navigation system for worldwide precise position', ['A ground-based radio beacon network, like VOR', 'A privately owned satellite weather service', 'A radar system operated by individual airports']]
    ]),
  I('gpsminsats', 'MIN', 'Minimum satellites for a position', 'basics', 'Minimum satellites for a 3-D position',
    'AIM 1-1-17 says a minimum of four satellites is necessary for a GPS receiver to establish an accurate three-dimensional position.',
    '4 satellites',
    { view: 'sats', total: 8, lit: 4, caption: 'Minimum for a\n3-D position' },
    'AIM 1-1-17: a 3-D GPS position needs a minimum of 4 satellites in view.',
    [
      ['How many satellites, at minimum, does a GPS receiver need in view for an accurate three-dimensional position, per AIM 1-1-17?', '4', ['1', '8', '24']]
    ]),
  // ---- RAIM and WAAS ----
  I('raimwhat', 'RAIM', 'What RAIM is', 'integrity', 'What RAIM is',
    'AIM 1-1-17 defines Receiver Autonomous Integrity Monitoring (RAIM) as the capability of a GPS receiver to perform integrity monitoring on itself, by checking that available satellite signals meet the integrity requirements for the phase of flight. Without RAIM, the pilot has no assurance of GPS position integrity.',
    'The GPS receiver checking its own satellite signals for integrity, to assure the position is trustworthy',
    { view: 'cards', cards: [{ big: 'RAIM', small: 'receiver\nautonomous\nintegrity\nmonitoring' }, { big: 'SELF-CHECK', small: 'no RAIM =\nno assurance' }] },
    'AIM 1-1-17: RAIM is the receiver checking its own satellite signals for integrity.',
    [
      ['What does RAIM (Receiver Autonomous Integrity Monitoring) do, per AIM 1-1-17?', 'The GPS receiver checks its own satellite signals for integrity, assuring the position is trustworthy', ['It boosts the GPS signal strength', 'It automatically corrects a wrong database entry', 'It contacts ATC when the aircraft drifts off course']],
      ['What does a pilot have if the GPS receiver has no RAIM capability, per AIM 1-1-17?', 'No assurance of the accuracy/integrity of the GPS position', ['A guaranteed position accurate to within 1 foot', 'An automatic switch to WAAS', 'Nothing changes; RAIM is unnecessary for any operation']]
    ]),
  I('raimsats', 'RSAT', 'Satellites RAIM needs', 'integrity', 'How many satellites RAIM needs',
    'AIM 1-1-17 says RAIM requires a minimum of 5 satellites, or 4 satellites plus barometric altimeter input (baro-aiding), to detect an integrity anomaly; fault detection and exclusion (FDE), which can also remove the bad satellite, requires 6 satellites, or 5 with baro-aiding.',
    '5 satellites (or 4 plus baro-aiding) to detect a fault; 6 (or 5 with baro-aiding) to detect and exclude it',
    { view: 'sats', total: 8, lit: 5, caption: '5 sats (or 4 + baro)\nto detect a fault' },
    'AIM 1-1-17: RAIM detection needs 5 sats (or 4 + baro-aiding); FDE needs 6 (or 5 + baro-aiding).',
    [
      ['Beyond the 4 satellites needed for position, how many are needed for RAIM to detect an integrity fault, per AIM 1-1-17?', 'At least 1 more (5 total), or 4 plus barometric altimeter input (baro-aiding)', ['None; 4 satellites is always enough for RAIM too', '10 more satellites, always', 'RAIM needs exactly 4, never more'] ],
      ['What does "baro-aiding" let a GPS receiver substitute for, in RAIM calculations, per AIM 1-1-17?', 'A non-satellite input (the altimeter setting) in place of a fifth satellite', ['A second GPS antenna', 'A WAAS ground station', 'The pilot\'s manual position estimate']]
    ]),
  I('waaswhat', 'WAAS', 'What WAAS does', 'integrity', 'What WAAS does',
    'AIM 1-1-18 says the FAA developed the Wide Area Augmentation System (WAAS) to improve the accuracy, integrity, and availability of GPS signals, using ground reference stations and a correction message broadcast via geostationary satellites.',
    'Improves the accuracy, integrity, and availability of GPS signals, using ground stations and a correction broadcast',
    { view: 'cards', cards: [{ big: 'WAAS', small: 'wide area\naugmentation\nsystem' }, { big: 'IMPROVES\nACCURACY,\nINTEGRITY', small: 'ground stations +\nsatellite broadcast' }] },
    'AIM 1-1-18: WAAS improves GPS accuracy, integrity, and availability via ground stations.',
    [
      ['What does WAAS (Wide Area Augmentation System) do for GPS, per AIM 1-1-18?', 'Improves the accuracy, integrity, and availability of GPS signals', ['Replaces GPS with a ground-based radio system', 'Only works for military aircraft', 'Reduces the number of satellites needed to zero']]
    ]),
  I('waasvsnon', 'VSN', 'WAAS vs. non-WAAS GPS', 'integrity', 'WAAS vs. non-WAAS GPS',
    'A WAAS-enabled receiver monitors its own integrity through the WAAS correction signal and does not need an external RAIM prediction check; it can fly vertically guided approaches (LPV) with minimums as low as 200 ft, similar to an ILS. A non-WAAS (RAIM-only) receiver depends on the satellite-only RAIM function described in AIM 1-1-17, and for IFR approach use typically needs a preflight RAIM availability check.',
    'WAAS monitors its own integrity (no separate RAIM check needed) and enables vertically guided approaches; non-WAAS relies on satellite-only RAIM and needs a preflight RAIM check for an approach',
    { view: 'list', title: 'WAAS vs. non-WAAS', lines: ['WAAS: integrity via WAAS signal,', 'no separate RAIM check,', 'vertically guided approaches', 'Non-WAAS: satellite RAIM only,', 'needs a preflight RAIM check'] },
    'WAAS self-monitors integrity and flies vertical approaches; non-WAAS needs a preflight RAIM check.',
    [
      ['What can a WAAS-enabled GPS do that a non-WAAS (RAIM-only) GPS cannot, as commonly used for IFR approaches?', 'Fly a vertically guided approach (LPV) without a separate preflight RAIM check', ['Receive more satellites than a non-WAAS unit', 'Operate without any satellites at all', 'Replace the need for an aeronautical chart']]
    ]),
  // ---- using a GPS: direct-to, nearest airport ----
  I('directto', 'D2', 'Direct-to navigation', 'use', 'Direct-to navigation',
    'A "direct-to" function sets a straight course line from the aircraft\'s present position to a chosen waypoint, replacing the loaded route or flight plan with that one direct leg until changed or cancelled (PHAK ch. 16 Navigation, GPS section).',
    'A straight course from the present position directly to a chosen waypoint, until changed or cancelled',
    { view: 'cards', cards: [{ big: 'PRESS\nDIRECT-TO', small: 'pick a\nwaypoint' }, { big: 'STRAIGHT\nLINE NOW', small: 'to that\nwaypoint' }] },
    'PHAK ch. 16: direct-to draws a straight course from the present position to the chosen waypoint.',
    [
      ['What does activating "direct-to" on a GPS unit do, per the PHAK Navigation chapter?', 'Sets a straight course from the present position to the chosen waypoint', ['Automatically files an IFR flight plan', 'Disables the transponder', 'Erases the unit\'s entire database']],
      ['After flying direct-to a waypoint and getting blown off course by wind, what does pressing direct-to on the same waypoint again do?', 'Re-centers the course guidance (CDI) back toward that same waypoint from the new position', ['Nothing; direct-to can only be used once per flight', 'It cancels navigation entirely', 'It automatically returns to the original departure airport']]
    ]),
  I('nearest', 'NRST', 'Nearest-airport function', 'use', 'The nearest-airport (NRST) function',
    'The nearest-airport function (often labeled NRST) lists the closest airports to the aircraft\'s present position, with distance and bearing; used with direct-to, it is a quick way to set a course to the closest suitable airport in an emergency (PHAK ch. 16 Navigation, GPS section).',
    'Lists the nearest airports to the present position, so a pilot can quickly set a direct-to course to one in an emergency',
    { view: 'list', title: 'Nearest airport (NRST)', lines: ['Lists closest airports', 'with distance + bearing', 'Pair with direct-to for a', 'quick emergency course'] },
    'PHAK ch. 16: the nearest-airport (NRST) function lists close airports for a quick emergency direct-to.',
    [
      ['What is the nearest-airport (NRST) function on a GPS unit mainly useful for, per the PHAK Navigation chapter?', 'Quickly finding the closest airport and setting a direct-to course, such as in an emergency', ['Filing a flight plan automatically', 'Decoding a METAR', 'Calibrating the transponder']]
    ]),
  // ---- equipment: TSO panel-mount vs. handheld/portable ----
  I('tsowhat', 'TSO', 'TSO-certified panel-mount GPS', 'equip', 'TSO-certified panel-mount GPS',
    'PHAK ch. 16 explains that GPS equipment used for IFR operations must be approved under a Technical Standard Order (such as TSO-C129, TSO-C145, or TSO-C146) and installed per AC 20-138; this is the standard that separates a certified, panel-mounted IFR navigator from an uncertified unit.',
    'Approved under a Technical Standard Order (e.g. TSO-C129/C145/C146) and installed per AC 20-138',
    { view: 'cards', cards: [{ big: 'TSO\nAPPROVED', small: 'C129/C145/\nC146' }, { big: 'PANEL-\nMOUNT', small: 'installed per\nAC 20-138' }] },
    'PHAK ch. 16: an IFR GPS navigator must be TSO-approved and installed per AC 20-138.',
    [
      ['What makes a panel-mounted GPS navigator legal for IFR navigation, per the PHAK Navigation chapter?', 'It is approved under a Technical Standard Order (TSO) and installed per AC 20-138', ['It simply has to be turned on and receiving satellites', 'Any unit with a moving map qualifies automatically', 'It must be a handheld unit mounted to the panel']]
    ]),
  I('handheldlimit', 'HHL', 'Handheld/VFR GPS limitations', 'equip', 'Handheld and VFR-only GPS limitations',
    'AIM 1-1-17 says VFR GPS panel-mount receivers and handheld units have no RAIM alerting capability, so the pilot is not alerted to a loss of the required satellites or a position error; it adds that there is no design standard of accuracy or integrity for a VFR GPS receiver, and that VFR and handheld GPS is not authorized for IFR navigation, instrument approaches, or as a primary instrument flight reference.',
    'No RAIM alerting, no design accuracy/integrity standard, and not authorized for IFR navigation or instrument approaches',
    { view: 'list', title: 'Handheld / VFR-only GPS', lines: ['No RAIM alerting capability', 'No design accuracy/integrity', 'standard required', 'Not authorized for IFR nav', 'or instrument approaches'] },
    'AIM 1-1-17: handheld/VFR GPS has no RAIM alerting and is not authorized for IFR use.',
    [
      ['Can a handheld GPS be used as the primary means of navigation for an instrument approach?', 'No: AIM 1-1-17 says handheld/VFR GPS is not authorized for IFR navigation or instrument approaches', ['Yes, if it has a moving map display', 'Yes, as long as the battery is fresh', 'Yes, but only above 10,000 ft MSL']],
      ['Why does a VFR panel-mount or handheld GPS give a pilot no warning of a satellite problem, per AIM 1-1-17?', 'It has no RAIM alerting capability', ['It is illegal to turn on below 3,000 ft AGL', 'It only works with an external antenna', 'It automatically shuts off over Class B airspace']]
    ]),
  I('handheldsupplement', 'SUP', 'Use handheld/VFR GPS as a supplement', 'equip', 'Use VFR GPS as a supplement, not a sole source',
    'AIM 1-1-17 advises VFR pilots to integrate GPS navigation with other techniques, including pilotage and dead reckoning, and cautions that care must be exercised so GPS system capabilities are not exceeded; it also says not to solely rely on GPS for VFR navigation.',
    'Use it alongside pilotage and dead reckoning, never as the sole means of VFR navigation',
    { view: 'cards', cards: [{ big: 'GPS\n+ CHART', small: 'pilotage,\ndead\nreckoning' }, { big: 'NEVER\nSOLE\nSOURCE', small: 'for VFR\nnavigation' }] },
    'AIM 1-1-17: do not solely rely on GPS for VFR navigation; use it with pilotage/dead reckoning.',
    [
      ['How should a VFR pilot use GPS navigation, per AIM 1-1-17?', 'Alongside other techniques (pilotage, dead reckoning), never as the sole means of navigation', ['As the only navigation reference needed', 'Only when the chart is unavailable', 'Only above 18,000 ft MSL']]
    ]),
  // ---- outages, NOTAMs, database currency ----
  I('gpsnotam', 'NTM', 'GPS outages and NOTAMs', 'currency', 'GPS outages and NOTAMs',
    'AIM 1-1-17 says GPS satellite status information is available through the Notice to Airmen (NOTAM) system, in addition to the data message broadcast by the satellites themselves and the U.S. Coast Guard navigation information service.',
    'Check NOTAMs: GPS satellite status (including outages) is distributed through the NOTAM system',
    { view: 'cards', cards: [{ big: 'GPS\nOUTAGE', small: 'satellite or\nsystem issue' }, { big: 'CHECK\nNOTAMS', small: 'per\nAIM 1-1-17' }] },
    'AIM 1-1-17: GPS satellite status, including outages, is available through the NOTAM system.',
    [
      ['Where can a pilot check for a known GPS outage before a flight, per AIM 1-1-17?', 'The NOTAM system', ['The aircraft\'s maintenance logbook', 'The airport\'s light-gun signal chart', 'The pilot\'s medical certificate']]
    ]),
  I('dbcurrency', 'DBC', 'Database currency', 'currency', 'Database currency',
    'PHAK ch. 16 explains that a GPS navigation database must be kept current for IFR operations, and current data is recommended (though not required by regulation) for all other, including VFR, operations.',
    'Required to be current for IFR operations; not legally required for VFR, but still recommended',
    { view: 'cards', cards: [{ big: 'IFR\nUSE', small: 'database\nmust be\ncurrent' }, { big: 'VFR\nUSE', small: 'not required,\nbut still\nrecommended' }] },
    'PHAK ch. 16: the GPS database must be current for IFR; current data is only recommended for VFR.',
    [
      ['Is an up-to-date GPS navigation database legally required for VFR-only flying, per the PHAK Navigation chapter?', 'No, it is not required for VFR, though staying current is still recommended', ['Yes, it is required for every flight, VFR or IFR', 'No, database currency never matters for any flight', 'Only required for flights above 10,000 ft MSL']],
      ['For which kind of operation does the PHAK say the GPS database must be kept current?', 'IFR operations', ['VFR pattern work only', 'Ground taxi only', 'Night flying only, regardless of VFR or IFR']]
    ]),
  I('antenna', 'ANT', 'Handheld antenna placement', 'currency', 'Handheld GPS antenna placement',
    'AIM 1-1-17 notes that a handheld GPS antenna is often placed inside the cockpit (such as with a suction cup on a window) for convenience, which rarely gives a clear view of all available satellites; aircraft structure can block the signal, and combined with no RAIM alerting, this can present erroneous position information with no warning to the pilot.',
    'Handheld antennas (often suction-mounted inside) rarely see all satellites clearly, so the aircraft can block the signal with no warning',
    { view: 'list', title: 'Handheld antenna placement', lines: ['Often inside the cabin', '(suction cup on a window)', 'Aircraft structure can block', 'the signal — with no RAIM', 'warning if it does'] },
    'AIM 1-1-17: a handheld\'s cabin-mounted antenna can lose satellites to airframe blockage, with no warning.',
    [
      ['Why is a handheld GPS more prone to losing satellite signal than a properly installed panel-mount unit, per AIM 1-1-17?', 'Its antenna is often inside the cabin (e.g. suction-mounted), where aircraft structure can block the view of satellites', ['Handheld units use a different, weaker satellite constellation', 'Handheld units are not allowed to receive WAAS corrections', 'Handheld GPS units do not use satellites at all']]
    ])
];
const BY_ID = new Map(ITEMS.map((i) => [i.id, i]));

function choose(item, q, right, wrong, scene, rng, detail = item.miss) {
  const opts = shuffle(rng, uniq([right, ...wrong.filter((w) => w !== right)]).slice(0, 4));
  const ans = opts.indexOf(right);
  return {
    label: item.label, items: [item.id], question: q, hint: `Press 1-${opts.length}.`, scene: scene || item.scene,
    answer: { type: 'choose', options: opts.map((o) => ({ label: o })) }, text: right, solution: ans,
    check: (i) => ({ correct: Number(i) === ans, expected: right, detail })
  };
}

export function makePrompt(itemId, rng) {
  const item = BY_ID.get(itemId);
  if (!item) throw new Error('unknown item ' + itemId);
  const [q, right, wrong, scene = null] = item.qs[Math.floor(rng() * item.qs.length)];
  return choose(item, q, right, wrong, scene, rng);
}

const GROUP_IDS = ['basics', 'integrity', 'use', 'equip', 'currency'];
const POOLS = Object.fromEntries(GROUP_IDS.map((g) => [g, ITEMS.filter((i) => i.group === g).map((i) => i.id)]));

export const course = {
  id: 'gps',
  kind: 'visual',
  title: 'GPS navigation',
  summary: 'GPS fundamentals for VFR pilots: what GPS is and the minimum satellites needed, RAIM and WAAS (and the difference between a WAAS and a non-WAAS receiver), direct-to navigation, the nearest-airport function, GPS outages and NOTAMs, database currency, and TSO-certified panel-mount GPS versus handheld/portable use. A study aid, not legal advice.',
  items: ITEMS,
  pools: { ...POOLS, all: ITEMS.map((i) => i.id) },
  startSet: { basics: 2, integrity: 2, use: 2, equip: 2, currency: 2 },
  levels: [
    { id: 'basics', title: 'GPS fundamentals', pool: 'basics', single: true, make: (ctx) => makePrompt(ctx.pick('basics').id, ctx.rng) },
    { id: 'integrity', title: 'RAIM and WAAS', pool: 'integrity', single: true, make: (ctx) => makePrompt(ctx.pick('integrity').id, ctx.rng) },
    { id: 'use', title: 'Direct-to and nearest airport', pool: 'use', single: true, make: (ctx) => makePrompt(ctx.pick('use').id, ctx.rng) },
    { id: 'equip', title: 'Panel-mount vs. handheld GPS', pool: 'equip', single: true, make: (ctx) => makePrompt(ctx.pick('equip').id, ctx.rng) },
    { id: 'currency', title: 'Outages, NOTAMs, and keeping it current', pool: 'currency', single: true, make: (ctx) => makePrompt(ctx.pick('currency').id, ctx.rng) }
  ],
  autoLevel(cards, rng) { return this.levels[Math.floor(rng() * this.levels.length)]; },
  itemById: (id) => BY_ID.get(id) || null,
  gridLabel: (item) => ({ big: item.short, small: item.label }),
  intro(itemId) { const i = BY_ID.get(itemId); return { title: i.title, text: i.text, scene: i.scene, answer: i.answer }; },
  renderScene(container, scene, { size = 280, thumb = false } = {}) {
    container.innerHTML = '';
    if (!scene) return;
    container.innerHTML = sceneHtml(scene, thumb ? Math.min(size, 140) : Math.round(size * 1.15));
  },
  keysLine: 'Choices: 1-4 · ?: show the answer · Esc: pause',
  sources: [
    { title: 'AIM Chapter 1, Section 1 (Air Navigation; fetched live 2026-12-31): 1-1-17 Global Positioning System (GPS), 1-1-18 Wide Area Augmentation System (WAAS)', url: 'https://www.faa.gov/air_traffic/publications/aim_html/chap1_section_1.html' },
    { title: "Pilot's Handbook of Aeronautical Knowledge (FAA-H-8083-25C), Chapter 16 Navigation (GPS, RAIM, VFR use of GPS, direct-to, nearest-waypoint function)", url: 'https://www.faa.gov/sites/faa.gov/files/2022-07/19_phak_ch16.pdf' },
    { title: 'Advisory Circular AC 20-138, Airworthiness Approval of Positioning and Navigation Systems (TSO-approved IFR GPS installation)', url: 'https://www.faa.gov/regulations_policies/advisory_circulars' }
  ]
};

export default course;
