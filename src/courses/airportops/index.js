// Airport operations: standard (and non-standard) traffic pattern entry, the
// segmented circle and its wind/landing-direction indicators, wake
// turbulence weight classes and avoidance procedures, taxi control
// positions in wind, and runway incursion basics (hold-short lines and
// ATC read-back). Plain-language summary of current FAA public-domain
// sources, fact-checked against the live AIM (fetched 2026-12-31, not from
// memory): AIM chapter 4 section 3 (Airport Operations) and chapter 7
// section 4 (Wake Turbulence), AC 90-66C (Non-Towered Airport Flight
// Operations), the Pilot/Controller Glossary (aircraft weight classes) and
// the Airplane Flying Handbook FAA-H-8083-3 chapter 2 (taxiing). Distinct
// from the `airport` course (signs, markings, lighting, runway numbers):
// this course is about the operating procedure, not infrastructure ID.
// Own drawings (draw.js), schematic, not to scale; no real airport.

import { patternSvg, segmentedCircleSvg, wakeSceneSvg, taxiWindSvg } from './draw.js';

function sceneHtml(scene, size) {
  if (!scene) return '';
  if (scene.pattern) return patternSvg({ ...scene.pattern, size });
  if (scene.segcircle) return segmentedCircleSvg(scene.segcircle.kind, { ...scene.segcircle, size });
  if (scene.wake) return wakeSceneSvg(scene.wake.kind, size);
  if (scene.taxiwind) return taxiWindSvg(scene.taxiwind.angle, size);
  return '';
}


const shuffle = (rng, list) => { const a = list.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const uniq = (a) => [...new Set(a)];
const pickBool = (rng) => rng() < 0.5;

// ---------------- items ----------------
// text: the one-to-three sentence teach, shown on the intro card before any question.
// why: one short line shown after a miss (src/drill.js WHY_MAX 120 chars).
export const ITEMS = [
  { id: 'entry-45', group: 'pattern', short: '45°', label: 'Standard pattern entry',
    title: 'Entering the traffic pattern',
    text: 'At an airport with no operating tower, enter the downwind leg at a 45-degree angle, abeam the midpoint of the runway you plan to land on, at pattern altitude. Arrive at that point already level at pattern altitude, not descending into it.',
    why: 'AC 90-66C 11.3: enter the downwind at a 45-degree angle, abeam the runway\u2019s midpoint.' },
  { id: 'entry-altitude', group: 'pattern', short: '1000', label: 'Pattern entry altitude',
    title: 'Pattern altitude for entry',
    text: 'Propeller-driven airplanes normally enter the pattern at 1,000 feet AGL. Large and turbine-powered airplanes enter at not less than 1,500 feet AGL, or 500 feet above the established pattern altitude, unless the Chart Supplement publishes something different.',
    why: 'AIM 4-3-3a: prop aircraft 1,000 ft AGL; large/turbine \u2265 1,500 ft AGL or 500 ft above the established altitude.' },
  { id: 'entry-direction', group: 'pattern', short: 'L', label: 'Standard turn direction',
    title: 'Which way the pattern turns',
    text: 'Unless the Chart Supplement or airport markings say otherwise, all turns in the traffic pattern are to the left. An airport using right traffic marks it in the Chart Supplement and often with traffic pattern indicators in the segmented circle.',
    why: 'AIM 4-3-3a.3: turns are to the left unless the airport publishes right traffic.' },
  { id: 'base-turn', group: 'pattern', short: '¼mi', label: 'Downwind and base turn',
    title: 'Staying on downwind, then turning base',
    text: 'Hold pattern altitude on downwind until at least abeam the approach end of the landing runway, then turn to base at about a 45-degree angle back to the runway, completing the turn to final at least a quarter mile from the runway.',
    why: 'AIM/AC 90-66C key points: hold altitude until abeam the runway end; turn final at least 1/4 mile out.' },

  { id: 'segcircle-overview', group: 'segcircle', short: '⭕', label: 'Segmented circle',
    title: 'The segmented circle system',
    text: 'At an airport with no operating tower, the segmented circle (if installed) is a centralized set of markers giving traffic pattern information: a wind direction indicator, maybe a landing direction indicator, landing strip indicators, and traffic pattern indicators showing the turn direction.',
    why: 'AIM 4-3-4a: the segmented circle is a centralized system of traffic pattern information at non-towered fields.' },
  { id: 'wind-tee', group: 'segcircle', short: 'TEE', label: 'Wind tee',
    title: 'The wind tee',
    text: 'A wind tee shows wind direction: the large end (the cross bar) points INTO the wind, like a weathervane. Where a wind sock or cone sits with a wind tee, the tee may instead be turned by hand to point along the runway in use, as a landing direction indicator.',
    why: 'AIM 4-3-4a(2): the cross bar of the wind tee points into the wind.' },
  { id: 'wind-cone', group: 'segcircle', short: 'SOCK', label: 'Wind sock / wind cone',
    title: 'The wind sock (wind cone)',
    text: 'A wind sock or wind cone shows wind direction and roughly its strength: the large, open end points INTO the wind (a fuller, more horizontal sock means more wind).',
    why: 'AIM 4-3-4a(2): the large end of the wind cone or sock points into the wind.' },
  { id: 'tetrahedron', group: 'segcircle', short: 'TETRA', label: 'Tetrahedron',
    title: 'The tetrahedron',
    text: 'A tetrahedron shows landing DIRECTION, not wind direction: its small, pointed end points the way you land. Never use a tetrahedron to judge the wind, and be extra cautious reading it for runway choice in light or calm wind, since it may not line up with the calm-wind runway.',
    why: 'AIM 4-3-4a(3): the tetrahedron\u2019s small end points toward landing; it is not a wind indicator.' },
  { id: 'landing-strip-ind', group: 'segcircle', short: '‖ ‖', label: 'Landing strip & pattern indicators',
    title: 'Landing strip and traffic pattern indicators',
    text: 'Landing strip indicators are installed in pairs around the segmented circle to show how the runway is aligned. Traffic pattern indicators are paired with them and only appear where the pattern is non-standard, showing which way to turn.',
    why: 'AIM 4-3-4a(4)-(5): strip indicators show runway alignment; pattern indicators show a non-standard turn.' },

  { id: 'wake-categories', group: 'wake', short: 'H/L/S', label: 'Wake turbulence weight classes',
    title: 'Aircraft weight classes for wake turbulence',
    text: 'ATC sorts aircraft into weight classes for wake turbulence purposes: Super (the very largest passenger jets), Heavy (capable of 300,000 lb or more takeoff weight), Large (more than 41,000 lb up to 300,000 lb), and Small (41,000 lb or less).',
    why: 'Pilot/Controller Glossary: Super, Heavy (\u2265300,000 lb), Large (>41,000-300,000 lb), Small (\u226441,000 lb).' },
  { id: 'wake-strength', group: 'wake', short: 'HCS', label: 'Vortex strength and behavior',
    title: 'How strong wake vortices are, and where they go',
    text: 'Vortex strength increases with weight and decreases with speed and a \u201cdirty\u201d (flaps/gear out) configuration, so the strongest vortices come from an aircraft that is heavy, clean, and slow. Vortices sink at several hundred feet per minute, and near the ground they can drift sideways with the wind at a few knots.',
    why: 'AIM 7-4-3/7-4-4: strongest vortices from heavy, clean, slow aircraft; they sink and drift with the wind.' },
  { id: 'wake-land-same-rwy', group: 'wake', short: 'LAND', label: 'Landing behind a larger aircraft',
    title: 'Landing behind a larger aircraft, same runway',
    text: 'Landing behind a larger aircraft on the same runway: stay at or above its final approach flight path, note where it touches down, and plan to land beyond that point.',
    why: 'AIM 7-4-6: stay at or above the larger aircraft\u2019s approach path, note its touchdown point, land beyond it.' },
  { id: 'wake-depart', group: 'wake', short: 'DEP', label: 'Departing behind a larger aircraft',
    title: 'Departing behind a larger aircraft',
    text: 'Departing behind a larger aircraft on the same runway: note its rotation point and rotate before reaching it, then keep climbing above its climb path until you can turn clear of its wake. Avoid later headings that would cross below and behind it.',
    why: 'AIM 7-4-6: rotate before the larger aircraft\u2019s rotation point and climb above its flight path.' },

  { id: 'taxi-headwind', group: 'taxi', short: 'HDWD', label: 'Quartering headwind taxi position',
    title: 'Taxiing into a quartering headwind',
    text: 'With wind quartering from ahead, turn the control wheel (or stick) toward the wind: the upwind aileron goes UP so the wind cannot get under that wing and lift it. The elevator stays neutral in a nosewheel airplane (full aft in a tailwheel airplane).',
    why: 'Airplane Flying Handbook ch. 2: quartering headwind \u2014 upwind aileron up (turn into the wind), elevator neutral.' },
  { id: 'taxi-tailwind', group: 'taxi', short: 'TLWD', label: 'Quartering tailwind taxi position',
    title: 'Taxiing into a quartering tailwind',
    text: 'With wind quartering from behind, turn the control wheel away from the wind: the upwind aileron goes DOWN, and the elevator (or stick) goes forward/down. These positions keep the wind from getting under the tail or that wing and tipping the airplane over.',
    why: 'Airplane Flying Handbook ch. 2: quartering tailwind \u2014 upwind aileron down (away from the wind), elevator down.' },

  { id: 'incursion-holdline', group: 'incursion', short: 'HOLD', label: 'Runway holding position',
    title: 'The runway holding position (hold-short line)',
    text: 'The runway holding position marking is where you stop before a runway. Coming from the taxiway, you meet the solid lines first: stop there and do not cross onto the runway without a specific clearance to enter, cross, or take off.',
    why: 'A hold line without a clearance to cross it is where most runway incursions start.' },
  { id: 'incursion-readback', group: 'incursion', short: 'R/B', label: 'Reading back hold-short instructions',
    title: 'Reading back hold-short and runway instructions',
    text: 'Always read back the runway assignment, any clearance to enter or cross a specific runway, and any instruction to hold short of a runway, including your callsign. Controllers are required to get a read-back of every hold-short instruction; \u201cRoger\u201d does not count as one.',
    why: 'AIM 4-3-18a9-a10: read back the runway, any crossing clearance, and hold-short instructions; ATC must hear it back.' },
  { id: 'incursion-lineupwait', group: 'incursion', short: 'LUAW', label: 'A clearance to hold on the runway',
    title: '\u201cLine up and wait\u201d',
    text: '\u201cLine up and wait\u201d means taxi onto the runway and stop there; it is NOT a clearance for takeoff. Only \u201ccleared for takeoff\u201d authorizes starting the takeoff roll.',
    why: 'Pilot/Controller Glossary & AIM 4-3-18: line up and wait puts you on the runway to hold, not to depart.' }
];
const BY_ID = new Map(ITEMS.map((i) => [i.id, i]));

// ---------------- prompt helper ----------------
function choose(item, { q, right, wrong, scene = null, why = item.why, detail = why || item.text, topic }, rng) {
  const opts = shuffle(rng, uniq([right, ...wrong.filter((w) => w !== right)]).slice(0, 4));
  const ans = opts.indexOf(right);
  return {
    label: item.label, topic, items: [item.id], question: q, hint: `Press 1-${opts.length}.`, scene, why,
    answer: { type: 'choose', options: opts.map((o) => ({ label: o })) }, text: right, solution: ans,
    check: (i) => ({ correct: Number(i) === ans, expected: right, detail })
  };
}

// ---------------- question makers, one per item ----------------
const MAKERS = {
  'entry-45': (item, rng) => {
    const right = pickBool(rng);
    return choose(item, {
      q: 'Arriving to land at a non-towered airport, how should you normally enter the traffic pattern?',
      right: 'At a 45-degree angle to the downwind leg, abeam the runway\u2019s midpoint, at pattern altitude',
      wrong: ['Straight in on final, any altitude', 'Crossing midfield while descending, then joining downwind', 'On the crosswind leg, below pattern altitude'],
      scene: { pattern: { leg: 'entry', showEntry: true, right } }
    }, rng);
  },
  'entry-altitude': (item, rng) => {
    const large = pickBool(rng);
    return choose(item, {
      q: large ? 'A large, turbine-powered airplane is entering the pattern. At what altitude?' : 'A small propeller airplane is entering the pattern. At what altitude?',
      right: large ? 'At least 1,500 ft AGL, or 500 ft above the established pattern altitude' : '1,000 ft AGL',
      wrong: large ? ['1,000 ft AGL', '500 ft AGL', 'Whatever is convenient, no minimum applies'] : ['1,500 ft AGL, always', '500 ft AGL', '2,500 ft AGL'],
    }, rng);
  },
  'entry-direction': (item, rng) => {
    const right = pickBool(rng);
    return choose(item, {
      q: 'The Chart Supplement says nothing special about this airport\u2019s pattern. Which way do you turn?',
      right: 'Left', wrong: ['Right', 'Either way, pilot\u2019s choice', 'Straight ahead, no turns'],
      scene: { segcircle: { kind: 'circle', right: false } }
    }, rng);
  },
  'base-turn': (item, rng) => choose(item, {
    q: 'On downwind, when should you begin descending and turn to base?',
    right: 'After you are abeam the runway\u2019s approach end, turning base at about 45 degrees back to the runway',
    wrong: ['As soon as you enter the downwind leg', 'Only when told to by another pilot on the radio', 'After turning final, not before'],
    scene: { pattern: { leg: 'base' } }
  }, rng),

  'segcircle-overview': (item, rng) => choose(item, {
    q: 'At an airport with no operating tower, what is the centralized set of ground markings that gives traffic pattern information?',
    right: 'A circle of markers: wind, maybe landing direction, runway alignment, and turn direction, all together',
    wrong: ['A marking that shows where helicopters may land', 'A taxiway direction sign', 'A marking used only at towered airports'],
    scene: { segcircle: { kind: 'circle' } }
  }, rng),
  'wind-tee': (item, rng) => choose(item, {
    q: 'This wind indicator has a cross bar at one end. Which way does the cross bar (the large end) point?',
    right: 'Into the wind', wrong: ['Away from the wind', 'Toward the runway in use, always', 'Toward the nearest larger airport'],
    scene: { segcircle: { kind: 'tee', angle: Math.round(rng() * 360) } }
  }, rng),
  'wind-cone': (item, rng) => choose(item, {
    q: 'Looking at a wind sock, which way does its large, open end point?',
    right: 'Into the wind', wrong: ['Away from the wind', 'Toward true north, always', 'Toward the landing runway, always'],
    scene: { segcircle: { kind: 'cone', angle: Math.round(rng() * 360) } }
  }, rng),
  'tetrahedron': (item, rng) => choose(item, {
    q: 'This landing-direction marker\u2019s small, pointed end is what you should read it for. What does it show?',
    right: 'The direction to land', wrong: ['Wind direction', 'Wind speed', 'Which runway is longest'],
    scene: { segcircle: { kind: 'tetrahedron', angle: Math.round(rng() * 360) } }
  }, rng),
  'landing-strip-ind': (item, rng) => choose(item, {
    q: 'A segmented circle shows traffic pattern indicators (the small paired arms) at this airport. What do they mean?',
    right: 'The traffic pattern here is non-standard; they show which way to turn',
    wrong: ['Nothing; they are only decorative', 'The runway is closed', 'They mark the wind tee\u2019s location'],
    scene: { segcircle: { kind: 'circle', right: true } }
  }, rng),

  'wake-categories': (item, rng) => {
    const which = Math.floor(rng() * 3);
    const qs = [
      { q: 'An airplane is certificated for takeoff weights of 300,000 lb or more. What weight class is it?', right: 'Heavy', wrong: ['Large', 'Small', 'Super'] },
      { q: 'An airplane\u2019s maximum certificated takeoff weight is more than 41,000 lb but under 300,000 lb. What class?', right: 'Large', wrong: ['Heavy', 'Small', 'Super'] },
      { q: 'An airplane\u2019s maximum certificated takeoff weight is 41,000 lb or less. What class?', right: 'Small', wrong: ['Large', 'Heavy', 'Super'] }
    ][which];
    return choose(item, { ...qs }, rng);
  },
  'wake-strength': (item, rng) => choose(item, {
    q: 'An aircraft generates the STRONGEST wake vortices when it is:',
    right: 'Heavy, clean (flaps and gear up), and slow',
    wrong: ['Light, dirty (flaps and gear out), and fast', 'Heavy and fast, any configuration', 'Light and slow, any configuration'],
  }, rng),
  'wake-land-same-rwy': (item, rng) => choose(item, {
    q: 'An aircraft well above your weight class is landing just ahead of you, same runway. What should you do?',
    right: 'Stay at or above its final approach path, note its touchdown point, and land beyond it',
    wrong: ['Stay below its approach path for a stable view of the runway', 'Land well before its touchdown point', 'Follow its exact approach path, same altitude'],
    scene: { wake: { kind: 'land-same' } }
  }, rng),
  'wake-depart': (item, rng) => choose(item, {
    q: 'An aircraft well above your weight class departed just ahead of you, same runway. What should you do?',
    right: 'Rotate before its rotation point, then climb above its climb path',
    wrong: ['Rotate at the same point it did', 'Rotate after its rotation point, to stay well behind', 'Climb below its path to stay out of its way'],
    scene: { wake: { kind: 'depart' } }
  }, rng),

  'taxi-headwind': (item, rng) => {
    const left = pickBool(rng);
    return choose(item, {
      q: `A ${left ? 'left' : 'right'} quartering headwind is blowing while you taxi a tricycle-gear airplane. How should you hold the controls?`,
      right: `${left ? 'Left' : 'Right'} aileron up (turn the wheel into the wind), elevator neutral`,
      wrong: [`${left ? 'Left' : 'Right'} aileron down, elevator neutral`, `${left ? 'Right' : 'Left'} aileron up, elevator down`, 'Ailerons and elevator both neutral'],
      scene: { taxiwind: { angle: left ? -45 : 45 } }
    }, rng);
  },
  'taxi-tailwind': (item, rng) => {
    const left = pickBool(rng);
    return choose(item, {
      q: `A ${left ? 'left' : 'right'} quartering tailwind is blowing while you taxi a tricycle-gear airplane. How should you hold the controls?`,
      right: `${left ? 'Left' : 'Right'} aileron down (turn the wheel away from the wind), elevator down`,
      wrong: [`${left ? 'Left' : 'Right'} aileron up, elevator down`, `${left ? 'Right' : 'Left'} aileron down, elevator up`, 'Ailerons and elevator both neutral'],
      scene: { taxiwind: { angle: left ? -135 : 135 } }
    }, rng);
  },

  'incursion-holdline': (item, rng) => choose(item, {
    q: 'Taxiing, you reach a set of solid yellow lines facing you across the taxiway, with no clearance to cross. What do you do?',
    right: 'Stop before the solid lines and do not cross without a clearance',
    wrong: ['Cross if the runway looks clear', 'Cross only if no radio call is heard', 'Stop only if a tower is in sight'],
  }, rng),
  'incursion-readback': (item, rng) => choose(item, {
    q: 'Ground tells you: \u201cTaxi via Bravo, hold short runway 27.\u201d What must your read-back include?',
    right: 'The runway number and the words \u201chold short,\u201d plus your callsign',
    wrong: ['Just \u201croger,\u201d plus your callsign', 'Nothing; taxi instructions need no read-back', 'Only your callsign'],
  }, rng),
  'incursion-lineupwait': (item, rng) => choose(item, {
    q: 'Tower says: \u201cRunway 9, line up and wait.\u201d What should you do?',
    right: 'Taxi onto runway 9 and stop; this is not a takeoff clearance',
    wrong: ['Taxi onto runway 9 and begin the takeoff roll', 'Hold short of runway 9 and wait there', 'Taxi across runway 9 without stopping'],
  }, rng)
};

export function makePrompt(itemId, rng) {
  const item = BY_ID.get(itemId);
  return MAKERS[itemId](item, rng);
}

// ---------------- intro scenes ----------------
const INTRO_SCENE = {
  'entry-45': { pattern: { leg: 'entry', showEntry: true } },
  'entry-altitude': { pattern: { leg: 'downwind' } },
  'entry-direction': { pattern: { leg: 'downwind' } },
  'base-turn': { pattern: { leg: 'base' } },
  'segcircle-overview': { segcircle: { kind: 'circle' } },
  'wind-tee': { segcircle: { kind: 'tee', angle: 40 } },
  'wind-cone': { segcircle: { kind: 'cone', angle: 40 } },
  'tetrahedron': { segcircle: { kind: 'tetrahedron', angle: 40 } },
  'landing-strip-ind': { segcircle: { kind: 'circle', right: true } },
  'wake-land-same-rwy': { wake: { kind: 'land-same' } },
  'wake-depart': { wake: { kind: 'depart' } },
  'taxi-headwind': { taxiwind: { angle: -45 } },
  'taxi-tailwind': { taxiwind: { angle: -135 } }
};

function introFor(item) {
  const scene = INTRO_SCENE[item.id] || null;
  return { title: item.title, text: item.text, scene, answer: item.why || item.text };
}

// ---------------- course ----------------
const POOLS = {
  pattern: ITEMS.filter((i) => i.group === 'pattern').map((i) => i.id),
  segcircle: ITEMS.filter((i) => i.group === 'segcircle').map((i) => i.id),
  wake: ITEMS.filter((i) => i.group === 'wake').map((i) => i.id),
  taxi: ITEMS.filter((i) => i.group === 'taxi').map((i) => i.id),
  incursion: ITEMS.filter((i) => i.group === 'incursion').map((i) => i.id)
};

const LEVELS = Object.keys(POOLS).map((g) => ({
  id: g,
  title: { pattern: 'Pattern entry', segcircle: 'Wind and landing-direction indicators', wake: 'Wake turbulence', taxi: 'Taxiing in wind', incursion: 'Runway incursions' }[g],
  pool: g, single: true,
  make: (ctx) => makePrompt(ctx.pick(g).id, ctx.rng)
}));

export const course = {
  id: 'airportops',
  kind: 'visual',
  title: 'Airport operations',
  summary: 'Pattern entry, the segmented circle and its wind indicators, wake turbulence avoidance, taxiing in wind, and runway incursion basics. A study aid in plain words, not a substitute for a flight instructor.',
  items: ITEMS,
  pools: { ...POOLS, all: ITEMS.map((i) => i.id) },
  startSet: { pattern: 2, segcircle: 2, wake: 2, taxi: 1, incursion: 2 },
  levels: LEVELS,
  autoLevel(cards, rng) { return this.levels[Math.floor(rng() * this.levels.length)]; },
  itemById: (id) => BY_ID.get(id) || null,
  gridLabel: (item) => ({ big: item.short, small: item.label }),
  intro(itemId) { return introFor(BY_ID.get(itemId)); },
  renderScene(container, scene, { size = 280, thumb = false } = {}) {
    container.innerHTML = '';
    if (!scene) return;
    // Own SVG drawings (draw.js): safe, not user-supplied content.
    container.innerHTML = sceneHtml(scene, thumb ? Math.min(size, 140) : size);
  },
  keysLine: 'Press 1-4 to answer, ? to see the answer.',
  sources: [
    { title: 'Aeronautical Information Manual (AIM): 4-3-3 Traffic Patterns, 4-3-4 Visual Indicators at Airports Without an Operating Control Tower, 4-3-18 Taxi During Low Visibility read-back rules, 7-4-3/7-4-4/7-4-6 Wake Turbulence', url: 'https://www.faa.gov/air_traffic/publications/atpubs/aim_html/chap4_section_3.html' },
    { title: 'AIM Chapter 7, Section 4, Wake Turbulence', url: 'https://www.faa.gov/air_traffic/publications/atpubs/aim_html/chap7_section_4.html' },
    { title: 'AC 90-66C, Non-Towered Airport Flight Operations (traffic pattern entry, 11.3-11.4)', url: 'https://www.faa.gov/documentLibrary/media/Advisory_Circular/AC_90-66c.pdf' },
    { title: 'Pilot/Controller Glossary: AIRCRAFT CLASSES (Super, Heavy, Large, Small)', url: 'https://www.faa.gov/air_traffic/publications/media/PCG_Bsc_w_Chg_1_and_2_dtd_1-22-26.pdf' },
    { title: 'Airplane Flying Handbook, FAA-H-8083-3: Chapter 2, Taxiing (flight control positions in wind)', url: 'https://www.faa.gov/regulations_policies/handbooks_manuals/aviation/airplane_flying_handbook' },
    { title: "Pilot's Handbook of Aeronautical Knowledge, FAA-H-8083-25", url: 'https://www.faa.gov/regulations_policies/handbooks_manuals/aviation/phak' }
  ]
};

export default course;
