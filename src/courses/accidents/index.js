// Accidents & incidents: NTSB 49 CFR Part 830. What makes an occurrence an
// "aircraft accident" versus a reportable "incident", the immediate
// notification triggers (serious injury, substantial damage, and the listed
// serious incidents such as an in-flight fire or a flight control
// malfunction), the overdue-aircraft trigger, the 10-day written report (7
// days if an overdue aircraft is still missing), and the duty to preserve
// wreckage and records. Sourced from the current eCFR text of 49 CFR Part
// 830 (fetched 2026-12-29; see `sources` below). A study aid, not legal
// advice: an actual accident or incident is reported to the NTSB, never
// guessed from memory.

import { sceneHtml } from './draw.js';

const shuffle = (rng, list) => { const a = list.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const uniq = (a) => [...new Set(a)];

// ---------------- facts (unit-tested; 49 CFR 830 as currently in force) ----------------
/** 830.2: "serious injury" criteria. */
export const SERIOUS_INJURY = {
  hospitalDays: 7,       // must start within this many days of the injury
  hospitalHours: 48,     // for more than this many hours
  burnPercent: 5         // percent of body surface for burns other than 2nd/3rd degree
};
/** 830.5(a)(6): property damage (other than the aircraft) needing immediate notification. */
export const PROPERTY_DAMAGE_THRESHOLD = 25000;
/** 830.15(a): written-report deadlines, in days. */
export const REPORT_DAYS = { accident: 10, overdue: 7 };

/** 830.2 "substantial damage": is this one of the listed exclusions (not substantial)? */
export function isExcludedDamage(kind) {
  const excluded = ['singleEngine', 'fairingCowling', 'dentedSkin', 'smallPuncture', 'groundRotorProp', 'landingGear', 'wheelsTiresBrakes', 'flaps', 'engineAccessories', 'wingtips'];
  return excluded.includes(kind);
}

// ---------------- items ----------------
const I = (id, short, label, group, title, text, answer, scene, miss, qs) => ({ id, short, label, group, title, text, answer, scene, miss, qs });

const DEF_CARDS = [{ big: 'DEATH', small: 'or' }, { big: 'SERIOUS\nINJURY', small: 'or' }, { big: 'SUBSTANTIAL\nDAMAGE', small: 'to the\naircraft' }];
const INJURY_CARDS = [{ big: '>48 H', small: 'hospital,\nwithin 7 days' }, { big: 'FRACTURE', small: 'except finger,\ntoe or nose' }, { big: 'HEMORRHAGE', small: 'nerve, muscle\nor tendon' }, { big: 'INTERNAL\nORGAN', small: 'any one' }, { big: '2ND/3RD\nBURN', small: 'or >5% of\nbody surface' }];
const DAMAGE_CARDS = [{ big: 'STRENGTH', small: 'performance or\nflight characteristics' }, { big: 'MAJOR\nREPAIR', small: 'normally\nneeded' }];
const EXCLUDED_CARDS = [{ big: '1 ENGINE', small: 'fails or is\ndamaged' }, { big: 'BENT\nCOWLING', small: 'or fairing' }, { big: 'DENTED\nSKIN', small: 'small holes\ntoo' }, { big: 'GROUND\nDAMAGE', small: 'to rotor or\nprop blades' }, { big: 'GEAR,\nFLAPS', small: 'wheels, tires,\nbrakes, wingtips' }];

export const ITEMS = [
  // ---- definitions ----
  I('accident', 'ACC', '"Aircraft accident" defined', 'definitions', 'What makes it an "aircraft accident"',
    'An aircraft accident is an occurrence tied to operating the aircraft, between the time any person boards with the intention of flight and all such persons have disembarked, in which any person suffers death or serious injury, or the aircraft receives substantial damage.',
    'Death or serious injury to a person, or substantial damage to the aircraft',
    { view: 'cards', cards: DEF_CARDS },
    'Accident = death/serious injury to a person, OR substantial damage, between boarding and disembarking.',
    [
      ['Which of these makes an occurrence an "aircraft accident" under 49 CFR 830?', 'Death or serious injury to a person, or substantial damage to the aircraft', ['Any damage at all to the aircraft', 'A delay of more than 30 minutes', 'Any injury, however minor'], { view: 'cards', cards: DEF_CARDS }],
      ['The accident/incident "window" in 49 CFR 830.2 runs from:', 'Boarding with the intention of flight until everyone has disembarked', ['Engine start until engine shutdown', 'Takeoff until touchdown', 'Taxi-out until the parking brake is set on return']]
    ]),
  I('incident', 'INC', '"Incident" defined', 'definitions', 'What is an "incident"',
    'An incident is an occurrence, other than an accident, associated with operating an aircraft, which affects or could affect the safety of operations. It does not need to cause death, injury or damage.',
    'An occurrence (not an accident) that affects or could affect safety',
    { view: 'cards', cards: [{ big: 'NOT AN\nACCIDENT', small: 'no required\ndeath/injury/\ndamage' }, { big: 'AFFECTS\nSAFETY', small: 'or could\naffect it' }] },
    'Incident: an occurrence other than an accident that affects, or could affect, the safety of operations.',
    [
      ['Under 49 CFR 830.2, an "incident" is defined as:', 'An occurrence, other than an accident, that affects or could affect the safety of operations', ['Any occurrence that causes an insurance claim', 'An accident with no injuries', 'A maintenance writeup in the logbook']]
    ]),
  I('seriousinjury', 'INJ', '"Serious injury" defined', 'definitions', '"Serious injury": the five tests',
    'A "serious injury" is one that: requires hospitalization for more than 48 hours, starting within 7 days of the injury; causes a bone fracture (except a simple fracture of a finger, toe, or the nose); causes severe hemorrhage or nerve, muscle, or tendon damage; involves any internal organ; or involves 2nd- or 3rd-degree burns, or any burns over more than 5 percent of the body surface.',
    'Hospitalization >48 h within 7 days, most fractures, severe hemorrhage/nerve/muscle/tendon damage, an internal organ, or 2nd/3rd-degree or >5% burns',
    { view: 'cards', cards: INJURY_CARDS },
    'Serious injury: >48h hospital in 7 days, most fractures, hemorrhage/organ damage, or 2nd/3rd-deg/>5% burns.',
    [
      ['A passenger is hospitalized for 50 hours, starting 3 days after the occurrence. Is this a "serious injury"?', 'Yes: more than 48 hours, and it started within 7 days', ['No: hospitalization never counts', 'No: only if it started the same day', 'Yes, but only if it lasted a full week']],
      ['A passenger breaks a toe and nothing else. Is this a "serious injury" under 49 CFR 830.2?', 'No: simple fractures of fingers, toes, or the nose are excluded', ['Yes: any fracture counts', 'Yes, because any bone injury is serious', 'No: no fracture is ever a serious injury']],
      ['Which burn makes an injury "serious" under the rule?', '2nd- or 3rd-degree burns, or any burns over more than 5 percent of the body surface', ['Any burn, however small', 'Burns over more than 25 percent of the body', '1st-degree burns on the hands']],
      ['Besides fractures and burns, which also makes an injury "serious"?', 'Involvement of any internal organ, or severe hemorrhage, nerve, muscle, or tendon damage', ['A sprained ankle', 'A minor bruise', 'A headache after landing']]
    ]),
  I('substantialdamage', 'DMG', '"Substantial damage" defined', 'definitions', '"Substantial damage": what counts, what does not',
    '"Substantial damage" is damage or failure that adversely affects the aircraft\'s structural strength, performance, or flight characteristics, and would normally need major repair or replacement of the affected component. The rule lists exclusions that are NOT substantial damage even though they are damage: failure of one engine (on a multiengine aircraft), bent fairings or cowling, dented skin, small punctured holes in skin or fabric, ground damage to rotor or propeller blades, and damage to landing gear, wheels, tires, flaps, engine accessories, brakes, or wingtips.',
    'Adversely affects strength/performance/flight characteristics and would normally need major repair; several common kinds of damage are excluded',
    { view: 'cards', cards: EXCLUDED_CARDS },
    'Needs major repair/hurts handling; single engine, bent cowling, dents, ground prop, gear/flaps excluded.',
    [
      ['Which best defines "substantial damage" under 49 CFR 830.2?', 'Damage that hurts structural strength, performance, or flight characteristics and would normally need major repair', ['Any damage costing over $1,000 to fix', 'Any damage visible from outside the aircraft', 'Damage that grounds the aircraft for more than a day']],
      ['One engine on a twin fails in flight and is damaged. Is this "substantial damage" by itself?', 'No: failure or damage limited to one engine is specifically excluded', ['Yes: any engine damage is substantial', 'Yes, but only on single-engine aircraft', 'No: engines are never considered in this rule']],
      ['A hard landing dents the skin and bends the engine cowling. Is this "substantial damage"?', 'No: bent cowling/fairings and dented skin are specifically excluded', ['Yes: any dent is substantial damage', 'Yes, because two things were damaged', 'No: nothing on the airframe ever counts']],
      ['A tug backs into a parked airplane and bends its propeller tip on the ground. Is this "substantial damage"?', 'No: ground damage to rotor or propeller blades is specifically excluded', ['Yes: propeller damage is always substantial', 'Yes, because it needed a new propeller', 'No: ground incidents are never covered by this rule']],
      ['Which of these is specifically excluded from "substantial damage"?', 'Damage to the landing gear, wheels, tires, flaps, brakes, or wingtips', ['A cracked wing spar', 'A bent fuselage frame', 'A damaged control surface hinge that jams the elevator']]
    ]),
  // ---- notification ----
  I('notifywho', 'NTFY', 'Who must notify, and how fast', 'notify', 'Immediate notification: who, and how',
    'The operator of a civil aircraft (or most public or foreign aircraft) must notify the nearest NTSB office immediately, by the most expeditious means available, when an accident or a listed serious incident occurs, or when an aircraft is overdue and believed to have been involved in an accident.',
    'The operator notifies the nearest NTSB office immediately, by the fastest means available',
    { view: 'cards', cards: [{ big: 'OPERATOR', small: 'notifies' }, { big: 'IMMEDIATELY', small: 'most expeditious\nmeans' }, { big: 'NEAREST\nNTSB OFFICE', small: '' }] },
    'The operator must notify the nearest NTSB office immediately, by the most expeditious means available.',
    [
      ['Under 49 CFR 830.5, who must give the immediate notification?', 'The operator of the aircraft', ['Only the manufacturer', 'Only an eyewitness on the ground', 'Only the airport manager']],
      ['How quickly, and to whom, must notification be given after a reportable accident?', 'Immediately, by the most expeditious means, to the nearest NTSB office', ['Within 24 hours, by mail, to FAA headquarters', 'Within 10 days, to the nearest NTSB office', 'Whenever convenient, to the local police']]
    ]),
  I('notifylist', 'LIST', 'Serious incidents needing immediate notice', 'notify', 'Serious incidents that need immediate notice',
    'Besides an accident, 49 CFR 830.5(a) lists serious incidents that also require immediate NTSB notification, including: flight control system malfunction or failure; a required flight crewmember unable to perform normal duties from injury or illness; an uncontained turbine engine failure (debris escaping other than out the exhaust path); an in-flight fire; an aircraft collision in flight; damage to property other than the aircraft estimated over $25,000 to repair or replace; and release of a propeller blade in flight. (Several more items in the list apply only to large multiengine aircraft or air carriers.)',
    'Flight control malfunction, crew incapacitation, uncontained engine failure, in-flight fire, midair collision, over-$25,000 property damage, and a released propeller blade, among others',
    { view: 'list', title: 'Immediate-notice triggers (830.5(a))', lines: ['Flight control malfunction/failure', 'Crew unable to perform duties', 'Uncontained turbine engine failure', 'In-flight fire', 'Aircraft collision in flight', 'Property damage over $25,000', 'Propeller blade released in flight'] },
    'List: control fail, crew incapacitated, engine failure, in-flight fire, midair, >$25k damage, prop blade.',
    [
      ['Which of these is on the 49 CFR 830.5(a) immediate-notification list?', 'An in-flight fire', ['A flat tire on landing', 'A missed radio call', 'A GPS outage with no other effect']],
      ['A required crewmember becomes too ill to perform normal flight duties in flight. Must this be reported immediately?', 'Yes: it is a listed serious incident (830.5(a)(2))', ['No: only a death or injury to a passenger counts', 'No: only accidents are reported', 'Only if the flight is cancelled as a result']],
      ['Damage to a hangar on the ground, other than to the aircraft, is estimated at $30,000 to repair. Must this be reported?', 'Yes: it exceeds the $25,000 property-damage threshold in 830.5(a)(6)', ['No: only damage to the aircraft itself counts', 'No: this threshold does not exist', 'Only if someone was hurt too']],
      ['An engine loses a turbine blade that punches through the case (not out the exhaust). Reportable?', 'Yes: an uncontained turbine engine failure is on the immediate-notification list', ['No: only a complete engine failure counts', 'No: engine problems are never reported this way', 'Only on aircraft over 12,500 pounds']],
      ['Two aircraft touch while both are airborne, with only minor damage. Must this be reported immediately?', 'Yes: "aircraft collision in flight" is on the list regardless of how much damage results', ['No: only a death makes a midair reportable', 'No: only damage over $25,000 makes it reportable', 'Only if it happens in controlled airspace']]
    ]),
  I('overdue', 'OVER', 'Overdue aircraft', 'notify', 'An overdue aircraft',
    'When an aircraft is overdue and is believed to have been involved in an accident, 49 CFR 830.5(b) requires the same immediate notification to the nearest NTSB office as for an actual accident, even before any wreckage is found.',
    'Notify the nearest NTSB office immediately, the same as for an accident',
    { view: 'cards', cards: [{ big: 'OVERDUE', small: 'believed in\nan accident' }, { big: 'NOTIFY\nNOW', small: 'before wreckage\nis even found' }] },
    'An overdue aircraft believed in an accident gets the same immediate notification as an accident.',
    [
      ['An aircraft is hours overdue and is believed to have crashed, but no wreckage has been found yet. What does 49 CFR 830.5(b) require?', 'Immediate notification to the nearest NTSB office, the same as for an accident', ['Nothing, until wreckage is actually located', 'Wait 24 hours before notifying anyone', 'File only the 10-day written report']]
    ]),
  // ---- reporting ----
  I('report10', 'R10', 'Written report: 10 days', 'report', 'The written accident report: 10 days',
    'The operator must file a written report on NTSB Form 6120 within 10 days after an accident.',
    'Within 10 days after an accident',
    { view: 'days', count: 10, mark: 9, label: 'Written report (Form 6120): 10 days' },
    'The accident report (Form 6120) is due within 10 days after the accident.',
    [
      ['Under 49 CFR 830.15(a), the written report on an accident (NTSB Form 6120) is due:', 'Within 10 days after the accident', ['Within 24 hours', 'Within 48 hours', 'Within 30 days']]
    ]),
  I('report7', 'R7', 'Written report: overdue aircraft', 'report', 'Written report for an overdue aircraft: 7 days',
    'If an aircraft is still missing when the normal 10-day clock would apply, the written report deadline is instead 7 days after the aircraft became overdue.',
    'Within 7 days, if an overdue aircraft is still missing',
    { view: 'days', count: 7, mark: 6, label: 'Overdue aircraft still missing: 7 days' },
    'If an overdue aircraft is still missing, the written report is due within 7 days (not 10).',
    [
      ['An aircraft went overdue 9 days ago and is still missing. Under 49 CFR 830.15(a), what written-report deadline applies?', '7 days (the overdue-aircraft deadline, which has already passed)', ['10 days, the same as any accident', '30 days, because the aircraft has not been found', 'No report is required until it is found']],
      ['Which written-report deadline is SHORTER?', 'The 7-day deadline for an overdue aircraft still missing', ['The 10-day deadline for an accident', 'They are the same length', 'There is no deadline for an overdue aircraft']]
    ]),
  I('incidentreport', 'IREP', 'Incident reports: only if asked', 'report', 'An incident report: only when the NTSB asks',
    'Unlike an accident, a report on an incident covered by the immediate-notification list is filed only if an authorized NTSB representative asks for one. There is no automatic 10-day deadline for an incident.',
    'Only if an authorized NTSB representative asks for one',
    { view: 'cards', cards: [{ big: 'INCIDENT', small: 'on the 830.5(a)\nlist' }, { big: 'NO AUTO\nREPORT', small: 'file only if\nNTSB asks' }] },
    'A listed incident gets a written report only if the NTSB asks; no automatic deadline like an accident\'s.',
    [
      ['You immediately notified the NTSB of a listed serious incident (no accident). Must you also file the 10-day written report?', 'Only if an authorized NTSB representative requests one', ['Yes, automatically, within 10 days', 'Yes, automatically, within 24 hours', 'No report is ever required for an incident']]
    ]),
  // ---- wreckage and records ----
  I('wreckage', 'PRES', 'Preserving wreckage', 'wreckage', 'Preserving wreckage, mail, cargo and records',
    'The operator must preserve, to the extent possible, the wreckage, any mail and cargo aboard, and all records (including flight, maintenance and voice recorder media) until the NTSB takes custody or releases them. Before the NTSB or its representative takes custody, the wreckage, mail, or cargo may not be disturbed or moved except: to remove injured or trapped people; to protect the wreckage from further damage; or to protect the public from injury.',
    'Preserve it; move it only to rescue people, protect the wreckage, or protect the public',
    { view: 'wreck', rescue: false, moved: false },
    'Preserve wreckage/records till NTSB takes custody; move only to rescue, protect it, or protect the public.',
    [
      ['Before the NTSB takes custody, when may wreckage be disturbed or moved?', 'Only to rescue people, protect the wreckage, or protect the public', ['Whenever the owner wants a closer look', 'As soon as photographs are posted online', 'Any time after the engine has cooled'], { view: 'wreck', rescue: true, moved: false }],
      ['Who must preserve the wreckage, cargo, mail and records after a reportable accident or incident?', 'The operator of the aircraft', ['Only the NTSB', 'Only local law enforcement', 'Only the insurance company']]
    ]),
  I('wreckagedoc', 'DOC', 'If wreckage must be moved', 'wreckage', 'If wreckage has to be moved',
    'When it is necessary to move wreckage, mail, or cargo (for example, to rescue someone), sketches, descriptive notes, and photographs of the original positions and condition, and of any significant impact marks, must be made if possible. The operator must also retain all records, reports, and memoranda about the accident or incident until the NTSB authorizes otherwise.',
    'Make sketches, notes, and photographs of the original scene first, and keep all related records',
    { view: 'wreck', rescue: false, moved: true },
    'If moved, sketch/note/photo the scene and impact marks first; keep records until NTSB authorizes otherwise.',
    [
      ['You must move wreckage to rescue someone. What does 49 CFR 830.10(c) ask you to do, if possible, before or while moving it?', 'Sketch, note and photograph the original scene first', ['Nothing; moving it to help someone needs no documentation', 'File the 10-day written report before touching anything', 'Wait for a lawyer before taking any photos']],
      ['How long must the operator retain records, reports, and memoranda about the accident or incident?', 'Until the NTSB authorizes otherwise', ['For 10 days only', 'For 90 days only', 'Only until the written report is filed']]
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

const GROUP_IDS = ['definitions', 'notify', 'report', 'wreckage'];
const POOLS = Object.fromEntries(GROUP_IDS.map((g) => [g, ITEMS.filter((i) => i.group === g).map((i) => i.id)]));

export const course = {
  id: 'accidents',
  kind: 'visual',
  title: 'Accidents & incidents',
  summary: 'NTSB 49 CFR Part 830: what qualifies an occurrence as an "aircraft accident" versus a reportable "incident" (the exact serious-injury and substantial-damage definitions), the immediate notification triggers such as an in-flight fire or a flight control malfunction, the overdue-aircraft trigger, the 10-day written report (7 days for a still-missing overdue aircraft), and the duty to preserve wreckage and records. A study aid, not legal advice.',
  items: ITEMS,
  pools: { ...POOLS, all: ITEMS.map((i) => i.id) },
  startSet: { definitions: 3, notify: 2, report: 2, wreckage: 2 },
  levels: [
    { id: 'definitions', title: 'Accident vs. incident', pool: 'definitions', single: true, make: (ctx) => makePrompt(ctx.pick('definitions').id, ctx.rng) },
    { id: 'notify', title: 'Immediate notification', pool: 'notify', single: true, make: (ctx) => makePrompt(ctx.pick('notify').id, ctx.rng) },
    { id: 'report', title: 'Written reports', pool: 'report', single: true, make: (ctx) => makePrompt(ctx.pick('report').id, ctx.rng) },
    { id: 'wreckage', title: 'Wreckage and records', pool: 'wreckage', single: true, make: (ctx) => makePrompt(ctx.pick('wreckage').id, ctx.rng) }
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
    { title: '49 CFR Part 830 (eCFR, full text fetched 2026-12-29, title 49 issue date 2026-12-28): 830.2 definitions (aircraft accident, incident, serious injury, substantial damage), 830.5 immediate notification (including the overdue-aircraft trigger), 830.6 information to give, 830.10 preservation of wreckage, mail, cargo and records, 830.15 reports and statements to be filed', url: 'https://www.ecfr.gov/current/title-49/subtitle-B/chapter-VIII/part-830' }
  ]
};

export default course;
