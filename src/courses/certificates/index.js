// Pilot certificates and privileges: the certificate types from student to
// airline transport pilot and flight instructor, ratings and endorsements,
// medical certificates and BasicMed, recent experience, and what a discovery
// flight is. Plain-language summary of 14 CFR part 61 as of the eCFR dated
// 2026-12-11 (including the 2025 sport pilot changes). A study aid, not
// legal advice.

import { sceneHtml } from './draw.js';

const shuffle = (rng, list) => { const a = list.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const uniq = (a) => [...new Set(a)];

// ---------------- facts (unit-tested against the rule text) ----------------
/** Minimum age (airplane) and minimum flight time for each certificate. */
export const CERTS = {
  student: { age: 16, rule: '61.83' },
  sport: { age: 17, hours: 20, dual: 15, solo: 5, rule: '61.305, 61.313' },
  recreational: { age: 17, hours: 30, dual: 15, solo: 3, rule: '61.96, 61.99' },
  private: { age: 17, hours: 40, dual: 20, solo: 10, rule: '61.103, 61.109' },
  commercial: { age: 18, hours: 250, rule: '61.123, 61.129' },
  atp: { age: 23, ageRestricted: 21, hours: 1500, rule: '61.153, 61.159' },
  cfi: { age: 18, rule: '61.183' }
};
/** Medical class needed and how long a medical lasts for that use (61.23). */
export const MEDICAL = {
  first: { for: 'airline transport pilot in command', under40: 12, over40: 6 },
  second: { for: 'commercial pilot privileges', months: 12 },
  third: { for: 'private, recreational, student, and instructor acting as pilot in command', under40: 60, over40: 24 }
};
export const CURRENCY = { flightReviewMonths: 24, passengerDays: 90, landings: 3 };

// ---------------- items ----------------
const L = (hl, names = true) => ({ view: 'ladder', hl, names, cfi: hl === 'cfi' });
const I = (id, short, label, group, title, text, answer, scene, miss, qs) => ({ id, short, label, group, title, text, answer, scene, miss, qs });
export const ITEMS = [
  I('student', 'STU', 'Student pilot', 'certs', 'Student pilot certificate',
    'The first certificate: at least 16 years old for airplanes (14 for gliders and balloons). A student may fly solo only with the instructor\'s endorsements, and may never carry passengers or fly for pay.', 'Age 16; solo with endorsements; no passengers',
    L('student'), 'Student: age 16 (14 glider or balloon); solo only with endorsements; no passengers.',
    [['How old must you be for a student pilot certificate to fly airplanes?', '16', ['14', '17', '18']],
      ['A student pilot is cleared to fly solo. Who may ride along?', 'Nobody: a student may not carry passengers', ['One friend', 'Up to three passengers', 'Only another student'], L('student')]]),
  I('sport', 'SPT', 'Sport pilot', 'certs', 'Sport pilot certificate',
    'For simple, light aircraft: age 17, at least 20 hours (15 with an instructor, 5 solo). One passenger at most, no flying for pay; a U.S. driver\'s license can serve as the medical. Night needs extra training and an endorsement.', 'Age 17; 20 hours; one passenger; driver\'s license medical',
    L('sport'), 'Sport: age 17, 20 hours, one passenger, driver\'s license or medical, night only with extra training.',
    [['A sport pilot (airplane) needs at least how many hours of flight time?', '20', ['30', '40', '10'], L('sport')],
      ['Which can serve as the medical qualification for a sport pilot in a light airplane?', 'A U.S. driver\'s license', ['Nothing at all is needed', 'Only a first-class medical', 'A student ID'], L('sport')],
      ['How many passengers may a sport pilot carry?', 'One', ['None', 'Two', 'Up to six'], L('sport')]]),
  I('recreational', 'REC', 'Recreational pilot', 'certs', 'Recreational pilot certificate',
    'Age 17 and at least 30 hours. One passenger, daytime only, within 50 nautical miles of the departure airport unless trained for more, in an airplane with up to four seats and 180 horsepower.', 'Age 17; 30 hours; one passenger; daytime',
    L('recreational'), 'Recreational: age 17, 30 hours, one passenger, day only, near home unless trained.',
    [['A recreational pilot needs at least how many hours of flight time?', '30', ['20', '40', '50'], L('recreational')],
      ['Which is a limit of the recreational pilot certificate?', 'No flying between sunset and sunrise', ['No flying above 1,000 ft', 'No flying with fuel over 20 gallons', 'No flying on weekends'], L('recreational')]]),
  I('private', 'PVT', 'Private pilot', 'certs', 'Private pilot certificate',
    'Age 17 and at least 40 hours (20 with an instructor, 10 solo). You may carry passengers, day or night, but not fly for compensation; with passengers you must pay at least your share (pro rata) of the fuel, oil, airport fees or rental.', 'Age 17; 40 hours; passengers, not for hire',
    L('private'), 'Private: age 17, 40 hours; passengers yes, for hire no; pay at least your pro rata share.',
    [['A private pilot (airplane) needs at least how many hours of flight time?', '40', ['20', '30', '250'], L('private')],
      ['How old must you be for a private pilot certificate (airplane)?', '17', ['16', '18', '21'], L('private')],
      ['Three friends fly with a private pilot. How may the costs be split?', 'The pilot pays at least an equal share', ['The friends pay everything', 'The pilot charges a fee for the flight', 'Only the pilot may pay'], L('private')]]),
  I('commercial', 'COM', 'Commercial pilot', 'certs', 'Commercial pilot certificate',
    'Age 18 and at least 250 hours. A commercial pilot may be paid to fly, the first certificate that allows it. Using commercial privileges in an airplane needs at least a second-class medical.', 'Age 18; 250 hours; may be paid to fly',
    L('commercial'), 'Commercial: age 18, 250 hours, may be paid to fly; second-class medical for those privileges.',
    [['Which certificate is the first that lets you be paid to fly?', 'Commercial pilot', ['Private pilot', 'Recreational pilot', 'Sport pilot']],
      ['A commercial pilot (airplane) needs at least how many hours?', '250', ['40', '1,500', '100'], L('commercial')],
      ['How old must you be for a commercial pilot certificate?', '18', ['16', '17', '23'], L('commercial')]]),
  I('atp', 'ATP', 'Airline transport pilot', 'certs', 'Airline transport pilot (ATP)',
    'The top certificate: at least 23 years old and 1,500 hours (a restricted ATP comes at 21 with fewer hours, for example after military or approved university flight training). An airline captain must hold an ATP, and its pilot-in-command privileges need a first-class medical.', 'Age 23; 1,500 hours; airline captain',
    L('atp'), 'ATP: age 23 (21 restricted), 1,500 hours; required of airline captains; first-class medical.',
    [['How many hours does the airline transport pilot certificate (airplane) normally require?', '1,500', ['250', '1,000', '500'], L('atp')],
      ['Which certificate must an airline captain hold?', 'Airline transport pilot', ['Commercial pilot', 'Private pilot with an instrument rating', 'Flight instructor']]]),
  I('cfi', 'CFI', 'Flight instructor', 'certs', 'Flight instructor certificate',
    'A flight instructor gives training and the endorsements students need. You must be 18 and already hold a commercial or airline transport pilot certificate, with an instrument rating for airplane instructing.', 'Age 18; commercial or ATP first',
    L('cfi'), 'Flight instructor: age 18, holds a commercial or ATP certificate (and an instrument rating for airplanes).',
    [['What must you already hold to become an airplane flight instructor?', 'A commercial or ATP certificate with an instrument rating', ['A private pilot certificate only', 'A student pilot certificate', 'Nothing; it is the first certificate'], L('cfi')],
      ['Who gives a student pilot the solo endorsement?', 'An authorized flight instructor', ['Any private pilot', 'The airport manager', 'The airplane owner']]]),
  // ratings and endorsements
  I('catclass', 'CAT', 'Category and class', 'ratings', 'Category and class ratings',
    'A certificate lists what you may fly. Category is the broad kind (airplane, rotorcraft, glider, lighter-than-air); class splits it (single-engine land, multiengine sea, and so on).', 'Airplane = category; single-engine land = class',
    { view: 'card', big: 'ASEL', lines: ['airplane', 'single-engine land'] }, 'Category = airplane, rotorcraft, glider...; class = single- or multiengine, land or sea.',
    [['On a pilot certificate, “airplane” is the:', 'Category', ['Class', 'Type', 'Endorsement']],
      ['“Single-engine land” on a certificate is the:', 'Class', ['Category', 'Type', 'Medical']]]),
  I('instrument', 'IR', 'Instrument rating', 'ratings', 'Instrument rating',
    'An instrument rating lets you fly under instrument flight rules, in clouds and low visibility, by reference to the instruments. For airplanes it needs 50 hours of cross-country as pilot in command and 40 hours of instrument time.', 'Fly IFR: in clouds, by instruments',
    { view: 'card', big: 'IFR', lines: ['instrument', 'airplane'] }, 'Instrument rating: fly IFR in clouds; 50 h cross-country PIC and 40 h instrument time.',
    [['What does an instrument rating let you do?', 'Fly under instrument flight rules, in clouds', ['Fly for compensation', 'Fly airliners', 'Teach students']],
      ['How much instrument time does the airplane instrument rating require?', '40 hours', ['10 hours', '3 hours', '250 hours']]]),
  I('type', 'TYPE', 'Type rating', 'ratings', 'Type ratings',
    'To be pilot in command of a large aircraft (over 12,500 pounds maximum takeoff weight) or any turbojet airplane you need a type rating for that specific model, on top of the category and class.', 'Over 12,500 lb or a turbojet',
    { view: 'card', big: 'TYPE', lines: ['over 12,500 lb', 'or turbojet'] }, 'Type rating: needed for large aircraft (over 12,500 lb) and turbojets.',
    [['Which airplane needs a type rating to act as pilot in command?', 'Any turbojet-powered airplane', ['A four-seat trainer', 'A tailwheel airplane', 'Any airplane flown at night']],
      ['Above what maximum takeoff weight is an aircraft “large” and needs a type rating?', '12,500 pounds', ['6,000 pounds', '2,500 pounds', '50,000 pounds']]]),
  I('endorse', 'END', 'Extra endorsements', 'ratings', 'Endorsements: tailwheel, complex, high performance',
    'Some airplanes need training and a one-time logbook endorsement from an instructor: tailwheel, complex (retractable gear, flaps and a controllable-pitch propeller) and high performance (an engine over 200 horsepower).', 'Tailwheel, complex, high performance (over 200 hp)',
    { view: 'card', head: 'LOGBOOK', big: '✓', lines: ['tailwheel', 'complex', 'high performance'] }, 'Endorsements: tailwheel, complex, and high performance (engine over 200 horsepower).',
    [['A “high-performance” airplane has an engine of more than:', '200 horsepower', ['100 horsepower', '180 horsepower', '300 horsepower']],
      ['What do you need before flying a tailwheel airplane as pilot in command?', 'Training and a logbook endorsement', ['A type rating', 'A commercial certificate', 'Nothing extra']]]),
  // medical
  I('classes', 'MED', 'Medical classes', 'medical', 'Three classes of medical',
    'An aviation medical examiner issues first, second or third class. First class: airline transport pilot in command. Second class: commercial pilot privileges. Third class: private, recreational, student, and instructor acting as pilot in command.', '1st ATP · 2nd commercial · 3rd private',
    { view: 'card', head: 'MEDICAL CERTIFICATE', big: '1 · 2 · 3', lines: ['first: airline captain', 'second: commercial', 'third: private, student'] }, 'First class for ATP captains, second for commercial privileges, third for private and student.',
    [['Which medical class do you need, at least, to use commercial pilot privileges?', 'Second class', ['First class', 'Third class', 'No medical']],
      ['Which medical class do you need, at least, as a private pilot (without BasicMed)?', 'Third class', ['First class', 'Second class', 'None']],
      ['Which medical class does an airline transport pilot need to act as pilot in command?', 'First class', ['Second class', 'Third class', 'BasicMed']]]),
  I('duration', 'DUR', 'How long a medical lasts', 'medical', 'Medical duration for private flying',
    'For private, recreational and student flying, a medical lasts 60 calendar months if you were under 40 at the exam, or 24 calendar months if you were 40 or older; it ends on the last day of that month.', 'Under 40: 60 months; 40 or older: 24 months',
    { view: 'calendar', unit: 'month', count: 24, marks: [23], label: 'Age 40 or older: 24 calendar months' }, 'Private flying: under 40 at the exam, 60 months; 40 or older, 24 months.',
    [['You were 30 at your medical exam. For private flying, how long does it last?', '60 calendar months', ['24 calendar months', '12 calendar months', '6 calendar months']],
      ['You were 52 at your medical exam. For private flying, how long does it last?', '24 calendar months', ['60 calendar months', '12 calendar months', '36 calendar months']]]),
  I('basicmed', 'BMED', 'BasicMed', 'medical', 'BasicMed: flying without a medical certificate',
    'A private pilot may fly without a medical certificate under BasicMed: hold a U.S. driver\'s license, complete the online course and an exam checklist with a physician; then (with other conditions) fly aircraft with up to 7 seats (6 passengers), up to 12,500 lb, below 18,000 ft MSL and 250 knots.', 'Driver\'s license, course, doctor\'s checklist',
    { view: 'card', head: 'BASICMED', big: '≤ 6', lines: ['passengers', 'below 18,000 ft MSL', '250 knots or less'] }, 'BasicMed: up to 6 passengers, 12,500 lb, below 18,000 ft MSL, 250 knots or less.',
    [['Under BasicMed, what is the most passengers you may carry?', '6', ['1', '3', '9']],
      ['Under BasicMed you must stay below:', '18,000 ft MSL', ['10,000 ft MSL', '12,500 ft MSL', '25,000 ft MSL']]]),
  // recent experience and getting started
  I('review', 'REV', 'Flight review', 'currency', 'Flight review every 24 months',
    'To act as pilot in command you need a flight review with an instructor (at least an hour of ground and an hour of flight) within the previous 24 calendar months, endorsed in your logbook.', 'Every 24 calendar months',
    { view: 'calendar', unit: 'month', count: 24, marks: [0], label: 'Flight review: 24 calendar months' }, 'A flight review with an instructor every 24 calendar months.',
    [['How often must a private pilot complete a flight review?', 'Every 24 calendar months', ['Every 12 calendar months', 'Every 90 days', 'Every 6 months']]]),
  I('passengers', 'PAX', 'Carrying passengers', 'currency', 'Three takeoffs and landings in 90 days',
    'To carry passengers you need 3 takeoffs and 3 landings in the previous 90 days in the same category and class (and type, if needed). In a tailwheel airplane the landings must be to a full stop.', '3 in the last 90 days',
    { view: 'calendar', unit: 'day', count: 90, marks: [80, 84, 88], label: '3 takeoffs and landings in 90 days' }, 'Passengers: 3 takeoffs and 3 landings within 90 days, same category and class.',
    [['To carry passengers you need how many takeoffs and landings in the previous 90 days?', '3', ['1', '5', '10']],
      ['Your last three landings were 100 days ago. What does that mean?', 'You may fly alone, but not with passengers', ['You need a new medical', 'You may carry passengers in daytime only', 'Nothing; landings never expire']]]),
  I('night', 'NGT', 'Night passengers', 'currency', 'Night: three to a full stop',
    'To carry passengers between 1 hour after sunset and 1 hour before sunrise you need 3 takeoffs and 3 landings to a full stop in that same period, within the previous 90 days.', '3 full-stop landings, 1 hour after sunset',
    { view: 'calendar', unit: 'day', count: 90, marks: [60, 61, 62], label: 'Night: 3 full-stop landings in 90 days' }, 'Night passengers: 3 full-stop landings from 1 hour after sunset to 1 hour before sunrise.',
    [['For night passenger currency, the landings must be made:', 'To a full stop, from 1 hour after sunset to 1 hour before sunrise', ['As touch-and-goes at dusk', 'Any time after sunset', 'Within the past year']]]),
  I('discovery', 'DISC', 'Discovery flight', 'currency', 'A discovery flight: your first lesson',
    'A discovery flight is an introductory lesson with a flight instructor. The instructor is the pilot in command, so you need no certificate or medical to take the controls. If the instructor logs it as training, it counts toward a certificate.', 'Intro lesson; no certificate needed',
    { view: 'cockpit', figure: 'certificates-discovery' }, 'Discovery flight: a first lesson; the instructor is in command, so you need no certificate.',
    [['What do you need before taking a discovery flight?', 'Nothing: the instructor is the pilot in command', ['A student pilot certificate', 'A third-class medical', 'A passed knowledge test']],
      ['Can the time from a discovery flight count toward a pilot certificate?', 'Yes, if the instructor logs it as training', ['No, never', 'Only if it lasts 5 hours', 'Only after a medical exam']]])
];
const BY_ID = new Map(ITEMS.map((i) => [i.id, i]));

export function makePrompt(itemId, rng) {
  const item = BY_ID.get(itemId);
  if (!item) throw new Error('unknown item ' + itemId);
  const [q, right, wrong, scene = null] = item.qs[Math.floor(rng() * item.qs.length)];
  const opts = shuffle(rng, uniq([right, ...wrong.filter((w) => w !== right)]).slice(0, 4));
  const ans = opts.indexOf(right);
  return {
    label: item.label, items: [item.id], question: q, hint: `Press 1-${opts.length}.`, scene,
    why: item.miss,
    answer: { type: 'choose', options: opts.map((o) => ({ label: o })) }, text: right, solution: ans,
    check: (i) => ({ correct: Number(i) === ans, expected: right, detail: item.miss })
  };
}

const GROUP_IDS = ['certs', 'ratings', 'medical', 'currency'];
const POOLS = Object.fromEntries(GROUP_IDS.map((g) => [g, ITEMS.filter((i) => i.group === g).map((i) => i.id)]));

export const course = {
  id: 'certificates',
  kind: 'visual',
  title: 'Pilot certificates and privileges',
  summary: 'Student, sport, recreational, private, commercial, airline transport and flight instructor certificates: what each allows, ages and hours; ratings and endorsements; medical classes and BasicMed; flight review and passenger currency; and what a discovery flight is. A study aid, not legal advice.',
  items: ITEMS,
  pools: { ...POOLS, all: ITEMS.map((i) => i.id) },
  startSet: { certs: 3, ratings: 2, medical: 2, currency: 2 },
  levels: [
    { id: 'certs', title: 'Certificates', pool: 'certs', single: true, make: (ctx) => makePrompt(ctx.pick('certs').id, ctx.rng) },
    { id: 'ratings', title: 'Ratings', pool: 'ratings', single: true, make: (ctx) => makePrompt(ctx.pick('ratings').id, ctx.rng) },
    { id: 'medical', title: 'Medical', pool: 'medical', single: true, make: (ctx) => makePrompt(ctx.pick('medical').id, ctx.rng) },
    { id: 'currency', title: 'Staying current', pool: 'currency', single: true, make: (ctx) => makePrompt(ctx.pick('currency').id, ctx.rng) }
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
    { title: '14 CFR part 61 (eCFR, current as of 2026-12-11): 61.3, 61.5, 61.23, 61.31, 61.51(h), 61.56, 61.57, 61.65, 61.83, 61.89, 61.96, 61.99, 61.101, 61.103, 61.109, 61.113, 61.123, 61.129, 61.153, 61.159, 61.183, 61.305, 61.313, 61.315, 61.329; 14 CFR 1.1 (large aircraft); 14 CFR 121.436 (airline captains)', url: 'https://www.ecfr.gov/current/title-14/chapter-I/subchapter-D/part-61' },
    { title: "Pilot's Handbook of Aeronautical Knowledge, FAA-H-8083-25C: Chapter 1 Introduction to Flying (pilot certifications)", url: 'https://www.faa.gov/regulations_policies/handbooks_manuals/aviation/phak' }
  ]
};

export default course;
