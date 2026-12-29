// VFR rules: the documents a pilot and an airplane must have, right-of-way,
// minimum safe altitudes, fuel reserves, VFR cruising altitudes, alcohol,
// oxygen and preflight information. Plain-language summaries of 14 CFR
// parts 61 and 91 as taught in the FAA handbooks; not legal advice.

import { encounterSvg, altitudeSvg, cruiseSvg, docsSvg } from './draw.js';

const pick = (rng, list) => list[Math.floor(rng() * list.length)];
const shuffle = (rng, list) => { const a = list.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const uniq = (a) => [...new Set(a)];

// ---------------- pure rules ----------------
/** VFR cruising altitude rule (more than 3,000 ft above the ground, below 18,000 MSL). */
export function cruiseAltitudeOk(magCourse, altitudeMsl) {
  const thousands = Math.floor(altitudeMsl / 1000);
  if (altitudeMsl % 1000 !== 500) return false;
  const east = ((magCourse % 360) + 360) % 360 < 180;
  return east ? thousands % 2 === 1 : thousands % 2 === 0;
}
/** Who gives way in an encounter (from "your" point of view). */
export const RIGHT_OF_WAY = {
  right: { you: 'give', short: 'Converging: the aircraft on the right has the right-of-way. It is on your right, so you give way.', why: 'Converging at about the same altitude: the aircraft on the right has the right-of-way. It is on your right, so you give way.' },
  left: { you: 'keep', why: 'Converging: the aircraft on the right has the right-of-way. That is you, so the other pilot gives way; keep watching it.' },
  headon: { you: 'both', why: 'Head-on: each pilot turns to the right.' },
  overtake: { you: 'give', why: 'The aircraft being overtaken has the right-of-way; pass well clear on its right.' },
  balloon: { you: 'give', why: 'A balloon has the right-of-way over every other category: it can hardly steer.' },
  glider: { you: 'give', why: 'A glider has the right-of-way over powered airplanes.' },
  landing: { you: 'give', why: 'When two aircraft approach to land, the lower one has the right-of-way (but must not cut in front of the other).' }
};
const ROW_ANSWERS = { give: 'You give way', keep: 'The other aircraft gives way', both: 'Both turn to the right' };

const ARROW = [
  { big: 'A', small: 'Airworthiness\ncertificate', name: 'Airworthiness certificate' },
  { big: 'R', small: 'Registration\ncertificate', name: 'Registration certificate' },
  { big: 'R', small: 'Radio license\n(international)', name: 'Radio station license (only for flights outside the US)' },
  { big: 'O', small: 'Operating\nlimitations', name: 'Operating limitations (flight manual, placards, markings)' },
  { big: 'W', small: 'Weight and\nbalance', name: 'Weight and balance data' }
];
const PILOT_DOCS = [{ big: 'CERT', small: 'Pilot\ncertificate' }, { big: 'MED', small: 'Medical\ncertificate' }, { big: 'ID', small: 'Government\nphoto ID' }];

// ---------------- items ----------------
const I = (id, short, label, group, title, text, extra = {}) => ({ id, short, label, group, title, text, ...extra });
export const ITEMS = [
  I('doc-pilot', 'PLT', 'Pilot documents', 'docs', 'What the pilot carries',
    'When you act as pilot you must have with you your pilot certificate (a student pilot certificate counts), a medical certificate (or the documents for BasicMed), and a government-issued photo ID. A student also needs the instructor endorsements in the logbook for solo.', { scene: { docs: 'pilot' }, answer: 'Pilot certificate, medical, photo ID' }),
  I('doc-arrow', 'ARRW', 'Airplane documents', 'docs', 'ARROW: what must be in the airplane',
    'A memory aid: Airworthiness certificate (displayed where passengers can see it), Registration certificate, Radio station license (only for flights outside the US), Operating limitations (flight manual, placards and markings), Weight and balance data.', { scene: { docs: 'arrow' }, answer: 'A R R O W' }),
  I('doc-solo', 'SOLO', 'Student solo', 'docs', 'Before a student flies solo',
    'A student pilot may fly solo only with a solo endorsement in the logbook from an authorized instructor, for the make and model to be flown, given within the 90 days before the flight; plus the student pilot certificate, a medical, and the limits the instructor wrote.', { scene: { docs: 'pilot' }, answer: 'Instructor endorsement in the logbook' }),
  I('row-right', 'RGHT', 'Converging, other on the right', 'row', 'Converging: right has the right-of-way',
    RIGHT_OF_WAY.right.why + ' When you give way, do not pass over, under or ahead of it unless well clear; turning so you pass behind it is the usual way.', { enc: 'right' }),
  I('row-left', 'LEFT', 'Converging, other on the left', 'row', 'Converging from your left',
    RIGHT_OF_WAY.left.why, { enc: 'left' }),
  I('row-headon', 'HEAD', 'Head-on', 'row', 'Head-on: both turn right', RIGHT_OF_WAY.headon.why, { enc: 'headon' }),
  I('row-overtake', 'PASS', 'Overtaking', 'row', 'Overtaking: pass on the right', RIGHT_OF_WAY.overtake.why, { enc: 'overtake' }),
  I('row-category', 'CAT', 'Categories', 'row', 'Who is least able to move out of the way',
    'An aircraft in distress has the right-of-way over all. Then, between categories: a balloon over every other category; a glider over powered aircraft; an aircraft towing or refueling another over all other powered aircraft; an airship over the remaining powered aircraft (airplanes, helicopters and the rest).', { enc: 'balloon' }),
  I('row-landing', 'LAND', 'Landing', 'row', 'Landing has the right-of-way',
    'Aircraft landing or on final have the right-of-way over aircraft in flight or on the ground. When two are approaching to land, the lower one has the right-of-way, but must not use that to cut in front.', { enc: 'landing' }),
  I('alt-anywhere', 'ANY', 'Anywhere', 'alt', 'Minimum safe altitude anywhere',
    'Anywhere, fly high enough that if the engine stops you can make an emergency landing without undue hazard to people or property on the ground.', { scene: { alt: 'other' }, answer: 'High enough to glide to a safe landing' }),
  I('alt-congested', '1000', 'Over a town', 'alt', 'Over a congested area: 1,000 ft',
    'Over a city, town or settlement, or an open-air crowd: at least 1,000 ft above the highest obstacle within 2,000 ft horizontally of the airplane.', { scene: { alt: 'congested' }, answer: '1,000 ft above the highest obstacle within 2,000 ft' }),
  I('alt-other', '500', 'Open country', 'alt', 'Elsewhere: 500 ft above the surface',
    'Over other than congested areas: at least 500 ft above the surface.', { scene: { alt: 'other' }, answer: '500 ft above the surface' }),
  I('alt-sparse', '500X', 'Water or sparse', 'alt', 'Over open water or sparsely populated areas',
    'Over open water or sparsely populated areas you may fly lower, but never closer than 500 ft to any person, vessel, vehicle or structure.', { scene: { alt: 'sparse' }, answer: 'No closer than 500 ft to any person, vessel, vehicle or structure' }),
  I('fuel-day', '30', 'Fuel, day', 'ops', 'VFR fuel reserve, day',
    'In daytime VFR you must start with enough fuel to fly to your first point of intended landing and then fly for 30 more minutes at normal cruise.', { scene: { docs: 'fuel-day' }, answer: '30 minutes' }),
  I('fuel-night', '45', 'Fuel, night', 'ops', 'VFR fuel reserve, night',
    'At night the reserve is 45 minutes at normal cruise, after reaching your first point of intended landing.', { scene: { docs: 'fuel-night' }, answer: '45 minutes' }),
  I('cruise', 'ODD+', 'Cruising altitude', 'ops', 'VFR cruising altitudes',
    'More than 3,000 ft above the ground, VFR: magnetic course 000-179, fly odd thousands plus 500 (3,500, 5,500 …); course 180-359, even thousands plus 500 (4,500, 6,500 …).', { scene: { cruise: 90 }, answer: 'East: odd + 500; west: even + 500' }),
  I('alcohol', '8 h', 'Alcohol', 'ops', 'Alcohol: 8 hours, under 0.04',
    'No flying within 8 hours after drinking alcohol ("8 hours bottle to throttle"), while under its influence, or with a blood alcohol level of 0.04 percent or more.', { scene: { docs: 'alcohol' }, answer: '8 hours and below 0.04' }),
  I('oxygen', 'O2', 'Oxygen', 'ops', 'Supplemental oxygen',
    'Cabin altitude above 12,500 ft up to and including 14,000 ft MSL: the required crew must use oxygen for the part of the flight over 30 minutes; above 14,000 ft, the crew uses it the whole time; above 15,000 ft, everyone aboard must be provided with oxygen.', { scene: { docs: 'oxygen' }, answer: '12,500 (over 30 min) · 14,000 (always) · 15,000 (passengers)' }),
  I('preflight', 'PRE', 'Preflight information', 'ops', 'Preflight: know everything you can',
    'Before every flight, become familiar with all available information. For a flight away from the airport that includes weather reports and forecasts, fuel needs, alternatives if the flight cannot be completed, and known traffic delays; for every flight, runway lengths and takeoff and landing distances.', { scene: { docs: 'pre' }, answer: 'Weather, fuel, alternatives, delays, runway lengths and distances' })
];
// One plain line on why, shown after a miss (same sources as the item text).
const WHY = {
  'doc-pilot': 'You must carry a pilot certificate, a medical (or BasicMed papers) and a photo ID (14 CFR 61.3).',
  'doc-arrow': 'ARROW: Airworthiness, Registration, Radio license (abroad), Operating limits, Weight and balance.',
  'doc-solo': 'A student solos only with an instructor\'s logbook endorsement given within 90 days (14 CFR 61.87).',
  'alt-anywhere': 'The engine can quit anywhere, so always keep enough height to glide to a safe landing (91.119(a)).',
  'alt-congested': 'Over towns and crowds: 1,000 ft above the highest obstacle within 2,000 ft (14 CFR 91.119(b)).',
  'alt-other': 'Away from towns the minimum is 500 ft above the surface (14 CFR 91.119(c)).',
  'alt-sparse': 'Over water or sparse areas you may go lower, but never within 500 ft of people, vessels, vehicles or buildings.',
  'fuel-day': 'Day VFR: fuel to the first point of intended landing plus 30 minutes at normal cruise (14 CFR 91.151).',
  'fuel-night': 'At night the VFR reserve grows to 45 minutes at normal cruise (14 CFR 91.151).',
  alcohol: 'Both limits apply: 8 hours since the last drink and under 0.04 percent blood alcohol (14 CFR 91.17).',
  preflight: 'Away from the airport you must know weather, fuel needs, alternatives and known delays (14 CFR 91.103).'
};
for (const it of ITEMS) if (WHY[it.id]) it.why = WHY[it.id];
const BY_ID = new Map(ITEMS.map((i) => [i.id, i]));

const SIMPLE_DOCS = {
  'fuel-day': [{ big: '30', small: 'minutes\nday VFR' }],
  'fuel-night': [{ big: '45', small: 'minutes\nnight VFR' }],
  alcohol: [{ big: '8 h', small: 'bottle to\nthrottle' }, { big: '.04', small: 'blood\nalcohol' }],
  oxygen: [{ big: '12.5', small: 'crew after\n30 min' }, { big: '14', small: 'crew\nalways' }, { big: '15', small: 'provided to\neveryone' }],
  pre: [{ big: 'WX', small: 'weather' }, { big: 'FUEL', small: 'fuel' }, { big: 'ALT', small: 'alternatives' }, { big: 'ATC', small: 'delays' }, { big: 'RWY', small: 'lengths and\ndistances' }]
};

// ---------------- prompts ----------------
function choose(item, { q, right, wrong, scene = null, why = item.why, detail = why || item.text, hint }, rng) {
  const opts = shuffle(rng, uniq([right, ...wrong.filter((w) => w !== right)]).slice(0, 4));
  const ans = opts.indexOf(right);
  return { label: item.label, items: [item.id], question: q, hint: hint || `Press 1-${opts.length}.`, scene, why,
    answer: { type: 'choose', options: opts.map((o) => ({ label: o })) }, text: right, solution: ans,
    check: (i) => ({ correct: Number(i) === ans, expected: right, detail }) };
}

export const MAKERS = {
  'doc-pilot': (item, rng) => choose(item, { q: 'Which must you have with you when you fly as pilot?', right: 'Pilot certificate, medical certificate and a photo ID',
    wrong: ['Pilot certificate only', 'The airplane\'s maintenance records', 'Your logbook and a passport, but no medical'], scene: { docs: 'pilot' } }, rng),
  'doc-arrow': (item, rng) => {
    const k = Math.floor(rng() * ARROW.length);
    const right = ARROW[k].name;
    return choose(item, { q: `In ARROW, what does the highlighted ${ARROW[k].big} stand for?`, right,
      wrong: shuffle(rng, ARROW.filter((a, i) => i !== k).map((a) => a.name).concat(['Aircraft maintenance logbook', 'Pilot\'s logbook'])).slice(0, 3), scene: { docs: 'arrow', hl: k } }, rng);
  },
  'doc-solo': (item, rng) => choose(item, { q: 'A student pilot wants to fly solo. What is required besides a medical?', right: 'The instructor\'s solo endorsement in the logbook',
    wrong: ['A private pilot certificate', 'A passenger who is a pilot', 'Nothing else'], scene: { docs: 'pilot' } }, rng),
  'row-category': (item, rng) => {
    const cases = [
      { enc: 'balloon', why: RIGHT_OF_WAY.balloon.why, q: 'You (an airplane) and a balloon are converging. Who has the right-of-way?', right: 'The balloon', wrong: ['You', 'Whoever is higher', 'Whoever is faster'] },
      { enc: 'glider', why: RIGHT_OF_WAY.glider.why, q: 'You (an airplane) and a glider are converging. Who has the right-of-way?', right: 'The glider', wrong: ['You', 'Whoever is on the right', 'Whoever is lower'] },
      { enc: null, why: 'An aircraft in distress has the right-of-way over all other air traffic (14 CFR 91.113(c)).', q: 'Which aircraft has the right-of-way over all others?', right: 'An aircraft in distress', wrong: ['A balloon', 'A glider', 'An airliner'] },
      { enc: null, why: 'A balloon ranks above every other category, gliders included (14 CFR 91.113(d)).', q: 'Which has the right-of-way over a glider?', right: 'A balloon', wrong: ['An airship', 'An airplane', 'A helicopter'] }
    ];
    const c = pick(rng, cases);
    return choose(item, { q: c.q, right: c.right, wrong: c.wrong, why: c.why, scene: c.enc ? { enc: c.enc } : null }, rng);
  },
  cruise: (item, rng) => {
    const course = 10 * Math.floor(rng() * 36) + 5;
    const east = course < 180;
    const pool = [3500, 4500, 5500, 6500, 7500, 8500];
    const right = String(pick(rng, pool.filter((a) => cruiseAltitudeOk(course, a))));
    const wrong = shuffle(rng, pool.filter((a) => !cruiseAltitudeOk(course, a)).map(String)).slice(0, 2).concat([String(Number(right) - 500)]);
    return choose(item, { q: `VFR, more than 3,000 ft above the ground, magnetic course ${String(course).padStart(3, '0')}°. Which altitude (ft MSL)?`,
      right: Number(right).toLocaleString('en-US'), wrong: wrong.map((w) => Number(w).toLocaleString('en-US')), scene: { cruise: course },
      why: `Magnetic course ${east ? '000-179: odd thousands + 500' : '180-359: even thousands + 500'} (14 CFR 91.159).` }, rng);
  },
  'fuel-day': (item, rng) => choose(item, { q: 'Day VFR: how much fuel beyond your first point of intended landing (at normal cruise)?', right: '30 minutes', wrong: ['45 minutes', '20 minutes', '1 hour'] }, rng),
  'fuel-night': (item, rng) => choose(item, { q: 'Night VFR: how much fuel beyond your first point of intended landing (at normal cruise)?', right: '45 minutes', wrong: ['30 minutes', '20 minutes', '1 hour'] }, rng),
  alcohol: (item, rng) => choose(item, { q: 'Which is the alcohol rule for pilots?', right: 'Not within 8 hours of a drink, and below 0.04 percent blood alcohol',
    wrong: ['Not within 4 hours of a drink, and below 0.08 percent', 'Not within 12 hours, any blood alcohol is fine after that', 'Not within 8 hours, and below 0.08 percent'] }, rng),
  oxygen: (item, rng) => {
    const cases = [
      { why: 'Above 14,000 ft MSL the required crew uses oxygen the whole time (14 CFR 91.211).', q: 'Above which altitude must the required crew use oxygen the whole time?', right: '14,000 ft MSL', wrong: ['12,500 ft MSL', '15,000 ft MSL', '10,000 ft MSL'] },
      { why: 'Above 12,500 up to 14,000 ft MSL the crew needs oxygen only for the part over 30 minutes (91.211).', q: 'Between 12,500 and 14,000 ft MSL, when must the required crew use oxygen?', right: 'For any time over 30 minutes', wrong: ['The whole time', 'Never', 'Only at night'] },
      { why: 'Above 15,000 ft MSL oxygen must be provided to every occupant (14 CFR 91.211).', q: 'Above which altitude must everyone aboard be provided with oxygen?', right: '15,000 ft MSL', wrong: ['12,500 ft MSL', '14,000 ft MSL', '18,000 ft MSL'] }
    ];
    const c = pick(rng, cases);
    return choose(item, { ...c, scene: { docs: 'oxygen' } }, rng);
  },
  preflight: (item, rng) => choose(item, { q: 'For a flight away from your home airport, the preflight information must include:', right: 'Weather, fuel needs, alternatives and known traffic delays',
    wrong: ['Only the weather at the destination', 'Only the fuel on board', 'Nothing beyond what ATC tells you'] }, rng)
};

function rowPrompt(item, rng) {
  const rule = RIGHT_OF_WAY[item.enc];
  const right = item.enc === 'landing' ? 'The lower aircraft (the other one)' : ROW_ANSWERS[rule.you];
  const wrong = item.enc === 'landing' ? ['You, because you are higher', 'Whoever is faster', 'Whoever called first on the radio'] :
    [...Object.values(ROW_ANSWERS), 'Whoever is faster'];
  const q = { right: 'Converging at the same altitude. Who gives way?', left: 'Converging at the same altitude. Who gives way?', headon: 'Head-on, same altitude. What should happen?',
    overtake: 'You are faster and catching up from behind. Who gives way?', landing: 'Both approaching to land. Who has the right-of-way?' }[item.enc];
  return choose(item, { q, right, wrong, scene: { enc: item.enc }, why: rule.short || rule.why }, rng);
}

function altPrompt(item, rng) {
  const kinds = { 'alt-congested': ['congested', '1,000 ft above the highest obstacle within 2,000 ft'], 'alt-other': ['other', '500 ft above the surface'],
    'alt-sparse': ['sparse', 'No closer than 500 ft to any person, vessel, vehicle or structure'], 'alt-anywhere': ['other', 'High enough to glide to a safe landing if the engine stops'] };
  const [k, right] = kinds[item.id];
  const all = Object.values(kinds).map((x) => x[1]).concat(['500 ft above the highest obstacle', '1,000 ft above the surface anywhere']);
  const q = { 'alt-congested': 'Minimum altitude over a town?', 'alt-other': 'Minimum altitude over open country (not a town)?', 'alt-sparse': 'Over open water or a sparsely populated area, the rule is:', 'alt-anywhere': 'Which minimum applies everywhere, on top of the others?' }[item.id];
  return choose(item, { q, right, wrong: all, scene: { alt: k } }, rng);
}

export function makePrompt(itemId, rng) {
  const item = BY_ID.get(itemId);
  if (MAKERS[itemId]) return MAKERS[itemId](item, rng);
  if (item.group === 'row') return rowPrompt(item, rng);
  return altPrompt(item, rng);
}

export function sceneHtml(scene, size) {
  if (scene.enc) return encounterSvg(scene.enc, size);
  if (scene.alt) return altitudeSvg(scene.alt, size);
  if (scene.cruise !== undefined) return cruiseSvg(scene.cruise, size);
  if (scene.docs === 'arrow') return docsSvg(ARROW, scene.hl ?? null, size);
  if (scene.docs === 'pilot') return docsSvg(PILOT_DOCS, null, size);
  if (scene.docs) return docsSvg(SIMPLE_DOCS[scene.docs], null, size);
  return '';
}

function introFor(item) {
  if (item.enc) return { title: item.title, text: item.text, scene: { enc: item.enc }, answer: item.enc === 'landing' ? 'The lower aircraft' : item.enc === 'balloon' ? 'The balloon' : ROW_ANSWERS[RIGHT_OF_WAY[item.enc].you] };
  return { title: item.title, text: item.text, scene: item.scene, answer: item.answer };
}

const POOLS = Object.fromEntries(['docs', 'row', 'alt', 'ops'].map((g) => [g, ITEMS.filter((i) => i.group === g).map((i) => i.id)]));

export const course = {
  id: 'vfr',
  kind: 'visual',
  title: 'VFR rules: documents, right-of-way, altitudes',
  summary: 'The documents a pilot and an airplane need, who has the right-of-way, minimum safe altitudes, fuel reserves, VFR cruising altitudes, alcohol and oxygen rules, and what to check before a flight. A study aid in plain words, not legal advice.',
  items: ITEMS,
  pools: { ...POOLS, all: ITEMS.map((i) => i.id) },
  startSet: { docs: 2, row: 3, alt: 2, ops: 2 },
  levels: [
    { id: 'docs', title: 'Documents', pool: 'docs', single: true, make: (ctx) => makePrompt(ctx.pick('docs').id, ctx.rng) },
    { id: 'row', title: 'Right-of-way', pool: 'row', single: true, make: (ctx) => makePrompt(ctx.pick('row').id, ctx.rng) },
    { id: 'alt', title: 'Minimum altitudes', pool: 'alt', single: true, make: (ctx) => makePrompt(ctx.pick('alt').id, ctx.rng) },
    { id: 'ops', title: 'Fuel, altitudes, health', pool: 'ops', single: true, make: (ctx) => makePrompt(ctx.pick('ops').id, ctx.rng) }
  ],
  autoLevel(cards, rng) { return this.levels[Math.floor(rng() * this.levels.length)]; },
  itemById: (id) => BY_ID.get(id) || null,
  gridLabel: (item) => ({ big: item.short, small: item.label }),
  intro(itemId) { return introFor(BY_ID.get(itemId)); },
  renderScene(container, scene, { size = 280, thumb = false } = {}) {
    container.innerHTML = '';
    if (!scene) return;
    container.innerHTML = sceneHtml(scene, thumb ? Math.min(size, 140) : Math.round(size * 1.15));
  },
  sources: [
    { title: "Pilot's Handbook of Aeronautical Knowledge, FAA-H-8083-25B: Chapter 1 Introduction to Flying, Chapter 9 Flight Manuals and Other Documents, Chapter 14 Airport Operations (collision avoidance), Chapter 17 Aeromedical Factors (current revision: FAA-H-8083-25C)", url: 'https://www.faa.gov/regulations_policies/handbooks_manuals/aviation/phak' },
    { title: 'Aeronautical Information Manual (FAA), Chapter 4 Air Traffic Control and Chapter 8 Medical Facts for Pilots', url: 'https://www.faa.gov/air_traffic/publications/atpubs/aim_html/' },
    { title: 'The rules themselves (US government, public domain): 14 CFR 61.3, 61.87, 91.9, 91.17, 91.103, 91.113, 91.119, 91.151, 91.159, 91.203, 91.211', url: 'https://www.ecfr.gov/current/title-14' }
  ]
};

export default course;
