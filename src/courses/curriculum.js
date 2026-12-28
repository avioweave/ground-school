// The course catalog for the landing page, in teaching order.
// It mirrors the table in docs/CURRICULUM.md (same ids, same order; the unit
// test test/curriculum.test.mjs keeps the two in step).
//
// - A row whose id is in the COURSES registry is a released course: its card
//   uses the course's own title, opens it, and shows progress.
// - Any other row is planned: a gray "Coming soon" card that can't be opened.
// - art: true means assets/courses/640/<id>.webp and assets/courses/1280/<id>.webp
//   exist (2:1, 640x320 and 1280x640). Without art a card gets a CSS placeholder.
//   Every image in those folders belongs to a CURRICULUM or FUTURE_IDEAS id.
//
// Releasing a course needs no edit here when its id matches the row. To add
// artwork: drop <id>.webp into both folders and set art: true.
export const CURRICULUM = [
  { id: 'phonetic', title: 'Phonetic alphabet & numbers', line: 'Hear and say the radio alphabet, numbers and callsigns.', art: true },
  { id: 'instruments', title: 'Six instruments', line: 'Read the six flight instruments at a glance.', art: true },
  { id: 'parts', title: 'Airplane parts & controls', line: 'Name the parts of an airplane and what each control does.', art: true },
  { id: 'airport', title: 'Airport signs, markings & lights', line: 'Runway numbers, signs, pavement markings and lights.', art: true },
  { id: 'plotter', title: 'Plotter & sectional chart', line: 'Measure true course and distance on a fictional chart.', art: true },
  { id: 'e6b', title: 'Manual flight computer', line: 'The calculator side and the wind side.', art: true },
  { id: 'flightcalc', title: 'Electronic flight computer', line: 'Work flight problems on a generic electronic computer.', art: true },
  { id: 'vor', title: 'VOR needles (CDI)', line: 'Course selector, needle, TO/FROM flag and radials.', art: true },
  { id: 'airspace', title: 'Airspace on the chart', line: 'Airspace classes, their chart symbols and entry rules.', art: true },
  { id: 'aero', title: 'Aerodynamics basics', line: 'The four forces, stalls and load factor.', art: true },
  { id: 'weight', title: 'Weight & balance', line: 'Load the airplane within its weight and balance limits.', art: true },
  { id: 'performance', title: 'Performance & density altitude', line: 'Read performance charts and work out density altitude.', art: true },
  { id: 'navlog', title: 'Flight planning: the nav log', line: 'Plan a trip with the plotter and the flight computer.', art: true },
  { id: 'weather', title: 'Weather reports, clouds & VFR minimums', line: 'Decode METARs and TAFs, clouds, fronts and VFR minimums.', art: true },
  { id: 'radio', title: 'Radio calls & weather recordings', line: 'Pattern calls, ATIS and AWOS, and readbacks.', art: true },
  { id: 'lightgun', title: 'Light-gun signals', line: 'What each tower light signal means, on the ground and in the air.', art: true },
  { id: 'vfr', title: 'VFR rules', line: 'Documents, right-of-way, minimum altitudes and fuel reserves.', art: true },
  { id: 'maneuvers', title: 'Flight maneuvers visualized', line: 'Traffic pattern, steep turns, slow flight, stalls and landings.', art: true },
  { id: 'emergencies', title: 'Emergencies', line: 'What to do first when something goes wrong.', art: true },
  { id: 'practice', title: 'Practice knowledge test', line: 'Mixed questions across every course.', art: true },
  { id: 'systems', title: 'Engine & aircraft systems', line: 'The engine, fuel, electrical and other aircraft systems.', art: true },
  { id: 'aeromed', title: 'Aeromedical factors', line: 'How altitude, fatigue, illusions and health affect a pilot.', art: true },
  { id: 'adm', title: 'Decision making & risk', line: 'Weigh risks and make go/no-go decisions.', art: true },
  { id: 'night', title: 'Night flying', line: 'Lighting, vision and planning for flying after dark.', art: true }
];

// Ideas with artwork that are not on the landing page yet (docs/CURRICULUM.md,
// "Future ideas"). To show one, move its row into CURRICULUM above (and into
// the curriculum table) and give it a one-line description.
export const FUTURE_IDEAS = [
  { id: 'pitotstatic', title: 'Pitot-static & gyros', group: 'private-pilot', art: true },
  { id: 'compass', title: 'Magnetic compass', group: 'private-pilot', art: true },
  { id: 'charts', title: 'Chart symbols', group: 'private-pilot', art: true },
  { id: 'pilotage', title: 'Pilotage & dead reckoning', group: 'private-pilot', art: true },
  { id: 'gps', title: 'GPS navigation', group: 'private-pilot', art: true },
  { id: 'atc', title: 'ATC services', group: 'private-pilot', art: true },
  { id: 'airportops', title: 'Airport operations', group: 'private-pilot', art: true },
  { id: 'notams', title: 'Preflight info', group: 'private-pilot', art: true },
  { id: 'preflight', title: 'Preflight inspection & checklists', group: 'private-pilot', art: true },
  { id: 'airworthy', title: 'Airworthiness & documents', group: 'private-pilot', art: true },
  { id: 'certificates', title: 'Pilot certificates & privileges', group: 'private-pilot', art: true },
  { id: 'weatherhazards', title: 'Weather hazards', group: 'private-pilot', art: true },
  { id: 'oral', title: 'Checkride oral prep', group: 'private-pilot', art: true },
  { id: 'ifr-basics', title: 'Instrument flying basics', group: 'advanced', art: true },
  { id: 'approach-plates', title: 'Reading approach charts', group: 'advanced', art: true },
  { id: 'holding', title: 'Holding patterns', group: 'advanced', art: true },
  { id: 'ifr-rules', title: 'IFR rules & clearances', group: 'advanced', art: true },
  { id: 'multiengine', title: 'Twin-engine basics', group: 'advanced', art: true },
  { id: 'tailwheel', title: 'Tailwheel basics', group: 'advanced', art: true },
  { id: 'seaplane', title: 'Water flying', group: 'advanced', art: true },
  { id: 'helicopter', title: 'Helicopter basics', group: 'advanced', art: true },
  { id: 'drone', title: 'Drone rules', group: 'advanced', art: true },
  { id: 'mountain', title: 'Mountain flying', group: 'advanced', art: true },
  // sim-practice needs a shared in-page practice sim first; other-roles are other jobs in aviation.
  { id: 'sim-straight', title: 'First flight', group: 'sim-practice', art: true },
  { id: 'sim-pattern', title: 'Traffic pattern', group: 'sim-practice', art: true },
  { id: 'sim-landings', title: 'Landings', group: 'sim-practice', art: true },
  { id: 'sim-crosswind', title: 'Crosswind landings', group: 'sim-practice', art: true },
  { id: 'sim-stalls', title: 'Stalls & slow flight', group: 'sim-practice', art: true },
  { id: 'sim-steepturns', title: 'Steep turns', group: 'sim-practice', art: true },
  { id: 'sim-groundref', title: 'Ground reference', group: 'sim-practice', art: true },
  { id: 'sim-engineout', title: 'Engine failure', group: 'sim-practice', art: true },
  { id: 'sim-xc', title: 'Cross-country', group: 'sim-practice', art: true },
  { id: 'sim-night', title: 'Night landing', group: 'sim-practice', art: true },
  { id: 'sim-scenarios', title: 'Scenario flights', group: 'sim-practice', art: true },
  { id: 'sim-instruments', title: 'Hood work', group: 'sim-practice', art: true },
  { id: 'atc-tower', title: 'Tower controller', group: 'other-roles', art: true },
  { id: 'atc-radar', title: 'Approach controller', group: 'other-roles', art: true },
  { id: 'ground-crew', title: 'Ground crew & marshaling', group: 'other-roles', art: true },
  { id: 'fueling', title: 'Fueling', group: 'other-roles', art: true },
  { id: 'mechanic', title: 'Mechanic\'s view', group: 'other-roles', art: true },
  { id: 'experimental', title: 'Homebuilt & experimental', group: 'other-roles', art: true },
  { id: 'ultralight', title: 'Ultralights & light sport', group: 'other-roles', art: true },
  { id: 'skydiving', title: 'Skydiving', group: 'other-roles', art: true },
  { id: 'jump-pilot', title: 'Jump pilot', group: 'other-roles', art: true },
  { id: 'glider', title: 'Gliders', group: 'other-roles', art: true },
  { id: 'balloon', title: 'Hot-air balloons', group: 'other-roles', art: true },
  { id: 'vtol', title: 'VTOL & air taxi basics', group: 'other-roles', art: true },
  { id: 'sar', title: 'Search & rescue', group: 'other-roles', art: true },
  { id: 'firefighting', title: 'Aerial firefighting', group: 'other-roles', art: true },
  { id: 'airborne-le', title: 'Police air support', group: 'other-roles', art: true },
  { id: 'medevac', title: 'Air ambulance', group: 'other-roles', art: true },
  { id: 'banner-tow', title: 'Banner towing', group: 'other-roles', art: true },
  { id: 'ag', title: 'Crop dusting', group: 'other-roles', art: true },
  // Signals & communication
  { id: 'morse', title: 'Morse code for navigation', group: 'signals-codes', art: true },
  { id: 'squawk', title: 'Transponder codes', group: 'signals-codes', art: true },
  { id: 'mic-clicks', title: 'Pilot-controlled lighting', group: 'signals-codes', art: true },
  { id: 'distress', title: 'Mayday & pan-pan', group: 'signals-codes', art: true },
  { id: 'marshaling', title: 'Marshaling signals', group: 'signals-codes', art: true },
  { id: 'ground-air', title: 'Ground-to-air rescue signals', group: 'signals-codes', art: true },
  { id: 'intercept', title: 'Interception signals', group: 'signals-codes', art: true },
  { id: 'tow-signals', title: 'Glider tow signals', group: 'signals-codes', art: true },
  { id: 'ctaf', title: 'Talking to other pilots', group: 'signals-codes', art: true },
  { id: 'no-radio', title: 'Radio failure procedures', group: 'signals-codes', art: true },
  { id: 'wind-indicators', title: 'Airport wind signs', group: 'signals-codes', art: true },
  // Pilot life & careers
  { id: 'airport-costs', title: 'What flying costs', group: 'pilot-life', art: true },
  { id: 'fbo-services', title: 'Arriving somewhere new', group: 'pilot-life', art: true },
  { id: 'rural-city', title: 'Small airport vs big airport', group: 'pilot-life', art: true },
  { id: 'altitudes', title: 'Height above what?', group: 'pilot-life', art: true },
  { id: 'autopilot', title: 'Using the autopilot', group: 'pilot-life', art: true },
  { id: 'pinch-hitter', title: 'If the pilot passes out', group: 'pilot-life', art: true },
  { id: 'recorders', title: 'The “black box”', group: 'pilot-life', art: true },
  { id: 'discovery', title: 'Your first flight', group: 'pilot-life', art: true },
  { id: 'pathways', title: 'Which license is for you?', group: 'pilot-life', art: true },
  { id: 'tandem-instructor', title: 'Becoming a tandem instructor', group: 'pilot-life', art: true },
  { id: 'tours', title: 'Giving rides and tours', group: 'pilot-life', art: true },
  { id: 'for-hire', title: 'Flying for money', group: 'pilot-life', art: true },
  { id: 'ownership', title: 'Owning a plane', group: 'pilot-life', art: true },
  { id: 'renting', title: 'Renting a plane', group: 'pilot-life', art: true }
];

export const ART_SIZES = [640, 1280];

export function artFor(id) {
  return {
    src: `assets/courses/640/${id}.webp`,
    srcset: ART_SIZES.map((w) => `assets/courses/${w}/${id}.webp ${w}w`).join(', '),
    width: 1280,
    height: 640
  };
}

/**
 * Cards for the landing page, in curriculum order. A released course that
 * isn't in the curriculum yet (an id changed on release) is added at the end,
 * so it is never hidden.
 */
export function catalog(courses) {
  const byId = new Map(courses.map((c) => [c.id, c]));
  const cards = CURRICULUM.map((row, i) => {
    const course = byId.get(row.id);
    byId.delete(row.id);
    return {
      id: row.id,
      number: i + 1,
      released: !!course,
      title: course ? course.title : row.title,
      line: row.line || (course ? firstSentence(course.summary) : ''),
      art: row.art ? artFor(row.id) : null,
      course: course || null
    };
  });
  for (const course of byId.values()) {
    cards.push({ id: course.id, number: cards.length + 1, released: true, title: course.title,
      line: firstSentence(course.summary), art: null, course });
  }
  return cards;
}

function firstSentence(s = '') {
  const m = /^(.+?[.!?])(\s|$)/.exec(s);
  return m ? m[1] : s;
}
