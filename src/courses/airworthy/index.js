// Airworthiness and documents: what must be in the airplane (ARROW), who is
// responsible, airworthiness directives, the instruments and equipment
// required for day and night VFR, the inspections and their intervals, and
// flying with inoperative equipment. Plain-language summary of 14 CFR part 91
// (eCFR dated 2026-12-11) and PHAK chapter 9. A study aid, not legal advice.

import { sceneHtml } from './draw.js';

const shuffle = (rng, list) => { const a = list.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const uniq = (a) => [...new Set(a)];

// ---------------- facts (unit-tested) ----------------
/** Inspection intervals (14 CFR 91.207, 91.409, 91.411, 91.413). */
export const INSPECTIONS = {
  annual: { months: 12, rule: '91.409(a)' },
  hundred: { hours: 100, overrun: 10, rule: '91.409(b)' },
  elt: { months: 12, batteryHours: 1, batteryLife: 0.5, rule: '91.207(c), (d)' },
  transponder: { months: 24, rule: '91.413' },
  altimeter: { months: 24, rule: '91.411' }
};
/** Day VFR instruments and equipment for a typical fixed-gear, air-cooled trainer (91.205(b)). */
export const DAY_VFR = ['Airspeed indicator', 'Altimeter', 'Magnetic direction indicator', 'Tachometer', 'Oil pressure gauge', 'Oil temperature gauge', 'Fuel gauge for each tank', 'Seat belts', 'Shoulder harnesses (front seats)', 'Emergency locator transmitter', 'Anticollision lights (newer airplanes)'];
/** Added for night VFR (91.205(c)). */
export const NIGHT_VFR = ['Position lights', 'Anticollision lights', 'An adequate electrical source', 'Spare fuses', 'A landing light, if for hire'];

/**
 * May this airplane (no MEL) take off with `item` inoperative, for this flight? (91.205, 91.213(d))
 * Returns 'go' (placard and deactivate first), 'no-go', or 'ferry' (special flight permit only).
 */
export function inopDecision(item, { night = false, hire = false } = {}) {
  const dayRequired = ['airspeed', 'altimeter', 'compass', 'tach', 'oilpressure', 'oiltemp', 'fuelgauge', 'seatbelt'];
  if (dayRequired.includes(item)) return 'no-go';
  if (night && ['position', 'anticollision', 'beacon'].includes(item)) return 'no-go';
  if (night && hire && item === 'landinglight') return 'no-go';
  return 'go';
}

// ---------------- items ----------------
const I = (id, short, label, group, title, text, answer, scene, miss, qs) => ({ id, short, label, group, title, text, answer, scene, miss, qs });
const ARROW_CARDS = [{ big: 'A', small: 'airworthiness\ncertificate' }, { big: 'R', small: 'registration' }, { big: 'R', small: 'radio license\n(abroad)' }, { big: 'O', small: 'operating\nlimitations' }, { big: 'W', small: 'weight and\nbalance' }];
const PANEL6 = ['airspeed', 'altimeter', 'compass', 'tachometer', 'oil\npressure', 'oil\ntemperature', 'fuel\nleft', 'fuel\nright'];
export const ITEMS = [
  // documents and responsibility
  I('awcert', 'AWC', 'Airworthiness certificate', 'docs', 'A: the airworthiness certificate',
    'The airplane must carry its airworthiness certificate, displayed at the cabin or cockpit entrance where passengers or crew can read it. It stays in effect while the airplane is US-registered and maintained as parts 43 and 91 require.', 'In the airplane, displayed where people can read it',
    { view: 'cards', cards: ARROW_CARDS, hl: 0 }, 'Airworthiness certificate: on board, displayed at the cabin or cockpit entrance, readable.',
    [['Where must the airworthiness certificate be?', 'Displayed in the airplane, readable by passengers or crew', ['At the owner\'s home', 'With the mechanic', 'In the logbook at the airport']],
      ['Which document stays valid only while the airplane is maintained as the rules require?', 'The airworthiness certificate', ['The pilot certificate', 'The sectional chart', 'The fuel receipt']]]),
  I('registration', 'REG', 'Registration certificate', 'docs', 'R: the registration certificate',
    'An effective registration certificate, issued to the owner, must be in the airplane. The owner must tell the FAA registry about a new mailing address or a sale.', 'In the airplane, in the owner\'s name',
    { view: 'cards', cards: ARROW_CARDS, hl: 1 }, 'Registration: an effective certificate issued to the owner, in the airplane.',
    [['Which two certificates does 14 CFR 91.203 require inside the airplane?', 'Airworthiness and registration', ['Pilot and medical', 'Radio and insurance', 'Annual and 100-hour']],
      ['The owner moves to a new address. Who must be told?', 'The FAA aircraft registry', ['The airport manager', 'Nobody', 'The fuel supplier']]]),
  I('radio', 'FCC', 'Radio station license', 'docs', 'R: radio station license, only abroad',
    'A radio station license from the Federal Communications Commission is needed for the airplane\'s radios (including the ELT) only when flying outside the United States.', 'Only for flights outside the US',
    { view: 'cards', cards: ARROW_CARDS, hl: 2 }, 'The airplane\'s radio station license is needed only for flights outside the United States.',
    [['When does the airplane need a radio station license?', 'Only when flying outside the United States', ['On every flight', 'Only at night', 'Only in Class B airspace']]]),
  I('oplim', 'OPS', 'Operating limitations', 'docs', 'O: operating limitations',
    'The current approved flight manual (or the required manual, markings and placards) must be in the airplane, and you must fly within its operating limitations: speeds, weights, placards and instrument markings.', 'Flight manual, markings and placards',
    { view: 'cards', cards: ARROW_CARDS, hl: 3 }, 'Operating limitations: the approved flight manual, markings and placards must be on board and obeyed.',
    [['What does the “O” in ARROW stand for?', 'Operating limitations (flight manual, markings, placards)', ['Owner\'s manual for the radio', 'Oil change record', 'Oxygen system']]]),
  I('wb', 'W&B', 'Weight and balance data', 'docs', 'W: weight and balance data',
    'The airplane\'s current weight and balance data (empty weight, its arm or moment, and changes from installed equipment) belongs with the flight manual papers on board, so you can work out each loading.', 'Current empty weight and CG data',
    { view: 'cards', cards: ARROW_CARDS, hl: 4 }, 'Weight and balance: the airplane\'s current empty weight and CG data, kept with the flight manual on board.',
    [['What does the “W” in ARROW stand for?', 'Weight and balance data', ['Weather report', 'Wing inspection', 'Wheel chocks']]]),
  I('ads', 'AD', 'Airworthiness directives', 'docs', 'Airworthiness directives (ADs)',
    'An airworthiness directive is an FAA rule that fixes an unsafe condition found in a type of aircraft, engine, propeller or appliance. ADs are regulatory: they must be complied with, some once and some again and again.', 'FAA rules that fix unsafe conditions; mandatory',
    { view: 'cards', cards: [{ big: 'AD', small: 'airworthiness\ndirective' }, { big: 'MUST', small: 'comply' }, { big: 'LOG', small: 'record it' }], figure: 'airworthy-logbooks' }, 'An AD is a mandatory FAA rule to fix an unsafe condition; comply and record it.',
    [['An airworthiness directive is:', 'A mandatory FAA rule to fix an unsafe condition', ['A suggestion from the manufacturer', 'A weather warning', 'A pilot\'s logbook entry']],
      ['Who is primarily responsible for complying with ADs?', 'The owner or operator', ['The airport', 'The last passenger', 'The FAA inspector']]]),
  I('who', 'PIC', 'Who decides it is safe', 'docs', 'Who is responsible',
    'The owner or operator is primarily responsible for keeping the airplane airworthy. The pilot in command decides whether it is in condition for safe flight, and must end the flight if it becomes unairworthy.', 'Owner maintains; pilot in command decides',
    { view: 'cards', cards: [{ big: 'OWNER', small: 'keeps it\nairworthy' }, { big: 'PIC', small: 'decides: safe\nto fly?' }] }, 'The owner keeps it airworthy; the pilot in command decides whether it is safe to fly.',
    [['Who decides whether the airplane is in condition for safe flight?', 'The pilot in command', ['The mechanic', 'The control tower', 'The airplane\'s owner']],
      ['Who is primarily responsible for keeping the airplane in an airworthy condition?', 'The owner or operator', ['The pilot in command only', 'The FAA', 'The fuel service']]]),
  // required equipment
  I('dayflight', 'DAY1', 'Day VFR: flight instruments', 'equip', 'Day VFR: three flight instruments',
    'For day VFR a powered airplane needs a working airspeed indicator, altimeter and magnetic direction indicator (compass). The attitude and heading indicators are not on the day VFR list.', 'Airspeed, altimeter, compass',
    { view: 'panel', gauges: PANEL6.slice(0, 3), hl: PANEL6.slice(0, 3) }, 'Day VFR flight instruments: airspeed indicator, altimeter, magnetic compass.',
    [['Which instrument is required for day VFR?', 'Magnetic direction indicator (compass)', ['Attitude indicator', 'Heading indicator', 'Turn coordinator']],
      ['Which is NOT on the day VFR required list?', 'Attitude indicator', ['Airspeed indicator', 'Altimeter', 'Magnetic compass']]]),
  I('dayengine', 'DAY2', 'Day VFR: engine and fuel', 'equip', 'Day VFR: engine gauges and fuel',
    'Also required for day VFR: a tachometer for each engine, an oil pressure gauge, an oil temperature gauge (air-cooled engine), a fuel gauge for each tank, and a gear position indicator if the gear retracts.', 'Tachometer, oil pressure, oil temperature, fuel gauges',
    { view: 'panel', gauges: PANEL6.slice(3), hl: PANEL6.slice(3) }, 'Day VFR engine items: tachometer, oil pressure, oil temperature, a fuel gauge for each tank.',
    [['Which engine gauge is required for day VFR in a typical air-cooled trainer?', 'Oil temperature gauge', ['Exhaust gas temperature gauge', 'Cylinder head temperature gauge', 'Outside air temperature gauge']],
      ['The airplane has two fuel tanks. What fuel quantity indication is required?', 'The quantity in each tank', ['The total of both tanks only', 'None in daytime', 'Only the fuller tank']]]),
  I('daysafety', 'DAY3', 'Day VFR: safety equipment', 'equip', 'Day VFR: belts, harnesses, ELT, lights',
    'Each occupant 2 or older needs an approved seat belt, front seats need shoulder harnesses (airplanes made after July 18, 1978), an ELT if one is required, and anticollision lights on small airplanes certificated after March 11, 1996.', 'Belts, harnesses, ELT, anticollision lights',
    { view: 'cards', cards: [{ big: 'BELT', small: 'each occupant\n2 or older' }, { big: 'ELT', small: 'if required' }, { big: 'LIGHT', small: 'anticollision\n(newer)' }] }, 'Day safety: seat belts (age 2+), front shoulder harnesses, an ELT if required, newer airplanes\' anticollision lights.',
    [['From what age does each occupant need an approved seat belt?', '2 years', ['12 years', '6 months', '18 years']]]),
  I('nightvfr', 'NGT', 'Night VFR additions', 'equip', 'Night VFR: lights and power',
    'At night add: position lights, anticollision lights, an adequate source of electrical power, and spare fuses the pilot can reach in flight. A landing light is required only when flying for hire.', 'Position lights, anticollision lights, power, spare fuses',
    { view: 'cards', cards: [{ big: 'POS', small: 'position\nlights' }, { big: 'ACL', small: 'anticollision\nlights' }, { big: 'PWR', small: 'electrical\nsource' }, { big: 'FUSE', small: 'spare fuses' }] }, 'Night adds position lights, anticollision lights, electrical power and spare fuses; landing light only for hire.',
    [['Which is required for night VFR but not for day VFR?', 'Position lights', ['Airspeed indicator', 'Fuel gauges', 'Seat belts']],
      ['For a night flight that is NOT for hire, is a landing light required?', 'No; it is required only for hire', ['Yes, always', 'Only in Class B airspace', 'Only on grass runways']]]),
  // inspections
  I('annual', 'ANN', 'Annual inspection', 'insp', 'Annual inspection: every 12 calendar months',
    'Every airplane needs an annual inspection within the preceding 12 calendar months, signed off for return to service by a person authorized to do annuals. A 100-hour inspection does not replace it unless an authorized person does it as an annual.', 'Within the preceding 12 calendar months',
    { view: 'months', count: 12, marks: [11], label: 'Annual: within 12 calendar months' }, 'Annual inspection: within the preceding 12 calendar months, by an authorized person.',
    [['How often does every airplane need an annual inspection?', 'Within the preceding 12 calendar months', ['Every 100 hours', 'Every 24 calendar months', 'Only when sold']]]),
  I('hundred', '100H', '100-hour inspection', 'insp', '100-hour inspection: for hire',
    'An airplane that carries anyone for hire, or that an instructor provides for flight instruction for hire, also needs an inspection every 100 hours of time in service. You may run up to 10 hours over to reach a place to do it; those hours count toward the next 100.', 'Every 100 hours if for hire; 10 hours over to reach it',
    { view: 'cards', cards: [{ big: '100', small: 'hours in\nservice' }, { big: '+10', small: 'only to reach\nthe shop' }] }, '100-hour: when carrying people for hire or giving instruction for hire in a provided airplane; 10-hour overrun.',
    [['When is a 100-hour inspection required?', 'When the airplane carries people for hire or is provided for paid instruction', ['On every airplane, always', 'Only on airplanes over 12,500 lb', 'Only for night flights']],
      ['A rental trainer reaches 100 hours away from base. How far over may it fly to reach the shop?', 'Up to 10 hours, which count toward the next 100', ['Up to 50 hours', 'Not one minute', 'As long as it takes']]]),
  I('elt', 'ELT', 'ELT inspection and battery', 'insp', 'ELT: inspect every 12 months',
    'The emergency locator transmitter must be inspected within 12 calendar months. Replace or recharge its battery after more than 1 cumulative hour of use or at 50 percent of its useful life. Training flights within 50 nautical miles of the airport are exempt from carrying one.', '12 months; battery at 1 hour or half life',
    { view: 'months', count: 12, marks: [11], label: 'ELT: inspect within 12 calendar months' }, 'ELT: inspect every 12 calendar months; battery after 1 hour of use or 50% of its life.',
    [['When must the ELT battery be replaced or recharged?', 'After 1 cumulative hour of use, or at half its useful life', ['Every 10 years only', 'When the annual is due, no matter what', 'After every flight']],
      ['How often must the ELT be inspected?', 'Within 12 calendar months', ['Every 24 calendar months', 'Every 100 hours', 'Only after an accident']]]),
  I('transponder', 'XPDR', 'Transponder check', 'insp', 'Transponder: every 24 calendar months',
    'A transponder you are required to use must have been tested and inspected within the preceding 24 calendar months.', 'Within 24 calendar months',
    { view: 'months', count: 24, marks: [23], label: 'Transponder: 24 calendar months' }, 'Transponder: tested and inspected within the preceding 24 calendar months.',
    [['How often must a required transponder be tested and inspected?', 'Within the preceding 24 calendar months', ['Within 12 calendar months', 'Every 100 hours', 'Every 30 days']]]),
  I('altimeter', 'ALT', 'Altimeter and static system', 'insp', 'Altimeter and static check for IFR',
    'To fly IFR in controlled airspace, each static system, altimeter and altitude reporting system must have been tested and inspected within the preceding 24 calendar months.', 'IFR: within 24 calendar months',
    { view: 'months', count: 24, marks: [23], label: 'Altimeter and static system: 24 months' }, 'IFR in controlled airspace: altimeter and static system checked within 24 calendar months.',
    [['The 24-month altimeter and static system check is required for:', 'IFR flight in controlled airspace', ['Every VFR flight', 'Night VFR only', 'Flights over water']]]),
  // inoperative equipment
  I('inoprule', 'INOP', 'Inoperative equipment rule', 'inop', 'Flying with something broken (no MEL)',
    'Without a minimum equipment list, you may take off with an item inoperative only if it is not required by the airplane\'s type certificate, its equipment list, 14 CFR 91.205 or another rule for this flight, or an AD.', 'Only if nothing requires it for this flight',
    { view: 'placard' }, 'No MEL: an inoperative item is OK only if no certificate, equipment list, rule or AD requires it.',
    [['No MEL. What makes an inoperative item acceptable for the flight?', 'Nothing requires it for this kind of flight', ['It was working last week', 'The flight is short', 'A passenger agrees']]]),
  I('placard', 'PLAC', 'Deactivate and placard', 'inop', 'Placard it and decide',
    'An allowed inoperative item must be removed (with the control placarded) or deactivated and placarded “Inoperative”, and a pilot or mechanic must decide it is not a hazard.', 'Deactivate, placard “Inoperative”, judge no hazard',
    { view: 'placard' }, 'Remove or deactivate it, placard it “Inoperative”, and have a pilot or mechanic judge it no hazard.',
    [['An allowed item is inoperative. What must be done before flight?', 'Deactivate it and placard it “Inoperative”', ['Nothing; just ignore it', 'Write it on the sectional chart', 'Tell the passengers only']],
      ['Who may decide that the inoperative item is not a hazard?', 'An appropriately rated pilot or a certificated mechanic', ['Only the FAA', 'Any passenger', 'The fuel truck driver']]]),
  I('mel', 'MEL', 'Minimum equipment list', 'inop', 'A minimum equipment list',
    'Some airplanes have an FAA-approved minimum equipment list (MEL). With the MEL and the FAA letter of authorization on board, you follow the MEL instead to decide what may be inoperative.', 'Approved MEL + letter of authorization',
    { view: 'cards', cards: [{ big: 'MEL', small: 'approved\nlist' }, { big: 'LOA', small: 'letter of\nauthorization' }] }, 'With an approved MEL and its letter of authorization on board, the MEL decides.',
    [['What must be on board to fly under a minimum equipment list?', 'The approved MEL and its letter of authorization', ['Only a copy of the annual', 'The pilot\'s logbook', 'Nothing extra']]]),
  I('ferry', 'FERY', 'Special flight permit', 'inop', 'A special flight permit',
    'If the airplane is not airworthy but safe for one flight, the FAA can issue a special flight permit (a ferry permit), for example to fly it to a place where repairs can be made.', 'Ferry permit to reach a repair shop',
    { view: 'cards', cards: [{ big: 'SFP', small: 'special flight\npermit' }, { big: '→ SHOP', small: 'ferry to\nrepair' }] }, 'A special flight permit (ferry permit) lets a not-airworthy airplane fly to a repair place.',
    [['The annual has expired and the shop is at another airport. How can the airplane get there?', 'With a special flight permit', ['Fly it anyway at night', 'Remove the airworthiness certificate', 'Carry a mechanic as a passenger']]]),
  I('inopcase', 'GO?', 'Go or no-go?', 'inop', 'Practice: go or no-go?',
    'Ask: is it a day VFR item (airspeed, altimeter, compass, tachometer, oil gauges, fuel gauges, belts)? Is it a night item and it is night? Is it in the equipment list or an AD? If none, placard it and you may go.', 'Required now? No-go. Not required? Placard and go.',
    { view: 'panel', gauges: PANEL6, x: ['oil\ntemperature'], note: 'one gauge is broken' }, 'Required for this flight = no-go; not required = deactivate, placard, then go.',
    null)
];
const BY_ID = new Map(ITEMS.map((i) => [i.id, i]));

const CASES = [
  { item: 'oiltemp', what: 'oil temperature gauge', night: false },
  { item: 'airspeed', what: 'airspeed indicator', night: false },
  { item: 'fuelgauge', what: 'left fuel gauge', night: false },
  { item: 'landinglight', what: 'landing light', night: false },
  { item: 'landinglight', what: 'landing light', night: true },
  { item: 'position', what: 'right position light', night: true },
  { item: 'position', what: 'right position light', night: false },
  { item: 'heading', what: 'heading indicator', night: false },
  { item: 'attitude', what: 'attitude indicator', night: true },
  { item: 'clock', what: 'panel clock', night: false }
];
const VERDICT = { go: 'Go, after deactivating and placarding it', 'no-go': 'No-go: it is required for this flight' };

function choose(item, q, right, wrong, scene, rng, detail = item.miss) {
  const opts = shuffle(rng, uniq([right, ...wrong.filter((w) => w !== right)]).slice(0, 4));
  const ans = opts.indexOf(right);
  return {
    label: item.label, items: [item.id], question: q, hint: `Press 1-${opts.length}.`, scene,
    why: detail,
    answer: { type: 'choose', options: opts.map((o) => ({ label: o })) }, text: right, solution: ans,
    check: (i) => ({ correct: Number(i) === ans, expected: right, detail })
  };
}

export function makePrompt(itemId, rng) {
  const item = BY_ID.get(itemId);
  if (!item) throw new Error('unknown item ' + itemId);
  if (itemId === 'inopcase') {
    const c = CASES[Math.floor(rng() * CASES.length)];
    const v = inopDecision(c.item, { night: c.night });
    return choose(item, `${c.night ? 'Night' : 'Day'} VFR flight, not for hire, no MEL. The ${c.what} is inoperative and no AD or equipment list requires it. Go or no-go?`,
      VERDICT[v], [...Object.values(VERDICT), 'Go, no action needed'], null, rng,
      v === 'go' ? 'Not required for this flight: deactivate it, placard it “Inoperative”, then go.' : 'Required by 14 CFR 91.205 for this flight: do not take off.');
  }
  const [q, right, wrong, scene = null] = item.qs[Math.floor(rng() * item.qs.length)];
  return choose(item, q, right, wrong, scene, rng);
}

const GROUP_IDS = ['docs', 'equip', 'insp', 'inop'];
const POOLS = Object.fromEntries(GROUP_IDS.map((g) => [g, ITEMS.filter((i) => i.group === g).map((i) => i.id)]));

export const course = {
  id: 'airworthy',
  kind: 'visual',
  title: 'Airworthiness and documents',
  summary: 'The documents that must be on board (ARROW), who is responsible, airworthiness directives, required equipment for day and night VFR, the annual, 100-hour, ELT, transponder and altimeter checks, and flying with inoperative equipment. A study aid, not legal advice.',
  items: ITEMS,
  pools: { ...POOLS, all: ITEMS.map((i) => i.id) },
  startSet: { docs: 3, equip: 2, insp: 2, inop: 2 },
  levels: [
    { id: 'docs', title: 'Documents', pool: 'docs', single: true, make: (ctx) => makePrompt(ctx.pick('docs').id, ctx.rng) },
    { id: 'equip', title: 'Required equipment', pool: 'equip', single: true, make: (ctx) => makePrompt(ctx.pick('equip').id, ctx.rng) },
    { id: 'insp', title: 'Inspections', pool: 'insp', single: true, make: (ctx) => makePrompt(ctx.pick('insp').id, ctx.rng) },
    { id: 'inop', title: 'Inoperative equipment', pool: 'inop', single: true, make: (ctx) => makePrompt(ctx.pick('inop').id, ctx.rng) }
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
    { title: '14 CFR part 91 (eCFR, current as of 2026-12-11): 91.7, 91.9, 91.203, 91.205, 91.207, 91.213, 91.403, 91.409, 91.411, 91.413. A final rule effective 2027-01-11 (91 FR 72405) reorganizes 91.409 for turbine airplanes; the annual and 100-hour rules taught here do not change. Also 14 CFR 21.181 (how long an airworthiness certificate lasts) and 21.197 (special flight permits).', url: 'https://www.ecfr.gov/current/title-14/chapter-I/subchapter-F/part-91' },
    { title: "Pilot's Handbook of Aeronautical Knowledge, FAA-H-8083-25C: Chapter 9 Flight Manuals and Other Documents (airworthiness directives, owner and operator responsibilities, radio station license)", url: 'https://www.faa.gov/regulations_policies/handbooks_manuals/aviation/phak' }
  ]
};

export default course;
