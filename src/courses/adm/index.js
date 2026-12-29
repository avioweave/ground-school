// Aeronautical decision-making (ADM) and risk management: the PAVE, IMSAFE,
// DECIDE, 3P (with CARE and TEAM) and 5 Ps memory aids, the five hazardous
// attitudes and their antidotes, hazards and risk, the risk matrix, personal
// minimums, external pressures, and the classic operational pitfalls.
// Plain-language summaries of PHAK FAA-H-8083-25C chapter 2 and the Risk
// Management Handbook FAA-H-8083-2A, in our own words. A study aid only.

import { sceneHtml, LIKELIHOOD, SEVERITY, MATRIX } from './draw.js';
import { scenarioLevel, metShare } from '../../lib/scenario.js';
import { SCENARIOS } from './scenarios.js';

const shuffle = (rng, list) => { const a = list.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const pick = (rng, list) => list[Math.floor(rng() * list.length)];
const uniq = (a) => [...new Set(a)];

// ---------------- the memory aids (unit-tested against the handbooks) ----------------
// Each letter: the word, a short card caption, and three decoys that start with the same letter.
export const AIDS = {
  pave: { name: 'PAVE', title: 'PAVE: four places to look for hazards', letters: [
    { big: 'P', word: 'Pilot', card: 'Pilot in command', decoys: ['Passengers', 'Plan', 'Performance'] },
    { big: 'A', word: 'Aircraft', card: 'Aircraft', decoys: ['Airspace', 'Altitude', 'Air traffic control'] },
    { big: 'V', word: 'enVironment', card: 'enVironment', decoys: ['Visibility', 'VFR rules', 'Vectors'] },
    { big: 'E', word: 'External pressures', card: 'External pressures', decoys: ['Emergencies', 'Equipment', 'Engine'] }] },
  imsafe: { name: 'IMSAFE', title: 'IMSAFE: am I fit to fly?', letters: [
    { big: 'I', word: 'Illness', card: 'Illness', decoys: ['Instruments', 'Icing', 'Insurance'] },
    { big: 'M', word: 'Medication', card: 'Medication', decoys: ['Mixture', 'Maps', 'Maintenance'] },
    { big: 'S', word: 'Stress', card: 'Stress', decoys: ['Speed', 'Seat belts', 'Squawk code'] },
    { big: 'A', word: 'Alcohol', card: 'Alcohol', decoys: ['Altimeter', 'Airspeed', 'Altitude'] },
    { big: 'F', word: 'Fatigue', card: 'Fatigue', decoys: ['Fuel', 'Flaps', 'Forecast'] },
    { big: 'E', word: 'Emotion', card: 'Emotion', decoys: ['Engine', 'Equipment', 'Exits'] }] },
  decide: { name: 'DECIDE', title: 'DECIDE: six steps, then repeat', letters: [
    { big: 'D', word: 'Detect the problem', card: 'Detect the problem', decoys: ['Delay the flight', 'Descend at once', 'Declare an emergency'] },
    { big: 'E', word: 'Estimate the need to react', card: 'Estimate the need to react', decoys: ['Expect delays', 'Exit the area', 'Expedite the climb'] },
    { big: 'C', word: 'Choose a course of action', card: 'Choose a course', decoys: ['Climb to safety', 'Call the tower', 'Circle and wait'] },
    { big: 'I', word: 'Identify solutions', card: 'Identify solutions', decoys: ['Ignore the problem', 'Inform passengers', 'Increase power'] },
    { big: 'D', word: 'Do the necessary actions', card: 'Do the actions', decoys: ['Divert at once', 'Delay the decision', 'Descend to land'] },
    { big: 'E', word: 'Evaluate the effect of the action', card: 'Evaluate the effect', decoys: ['Escape the weather', 'Explain to ATC', 'Enjoy the flight'] }] },
  threep: { name: '3P', title: '3P: a loop for every decision', letters: [
    { big: 'P', word: 'Perceive', card: 'Perceive (PAVE)', decoys: [] },
    { big: 'P', word: 'Process', card: 'Process (CARE)', decoys: [] },
    { big: 'P', word: 'Perform', card: 'Perform (TEAM)', decoys: [] }] },
  care: { name: 'CARE', title: 'CARE: process each hazard', letters: [
    { big: 'C', word: 'Consequences', card: 'Consequences', decoys: ['Checklists', 'Clearances', 'Clouds'] },
    { big: 'A', word: 'Alternatives', card: 'Alternatives', decoys: ['Altitude', 'Airspeed', 'Approach'] },
    { big: 'R', word: 'Reality', card: 'Reality', decoys: ['Radio', 'Route', 'Runway'] },
    { big: 'E', word: 'External factors', card: 'External factors', decoys: ['Engine', 'Emergency', 'Elevation'] }] },
  team: { name: 'TEAM', title: 'TEAM: perform risk management', letters: [
    { big: 'T', word: 'Transfer', card: 'Transfer', decoys: ['Turn back', 'Taxi', 'Tower'] },
    { big: 'E', word: 'Eliminate', card: 'Eliminate', decoys: ['Escape', 'Expect', 'Expedite'] },
    { big: 'A', word: 'Accept', card: 'Accept', decoys: ['Abort', 'Alert', 'Avoid'] },
    { big: 'M', word: 'Mitigate', card: 'Mitigate', decoys: ['Monitor', 'Maneuver', 'Mayday'] }] },
  fivep: { name: '5 Ps', title: 'The 5 Ps check', letters: [
    { big: 'P', word: 'Plan', card: 'The plan', decoys: [] },
    { big: 'P', word: 'Plane', card: 'The plane', decoys: [] },
    { big: 'P', word: 'Pilot', card: 'The pilot', decoys: [] },
    { big: 'P', word: 'Passengers', card: 'The passengers', decoys: [] },
    { big: 'P', word: 'Programming', card: 'The programming', decoys: [] }] }
};
const tilesOf = (aid, opts = {}) => ({ tiles: aid.letters.map((l) => ({ big: l.big, small: l.card })), title: opts.title ?? aid.title, ...opts });

/** The five hazardous attitudes, their typical thought and the antidote (PHAK 25C figure 2-4). */
export const ATTITUDES = {
  anti: { name: 'Anti-authority', thought: 'Don\'t tell me.', antidote: 'Follow the rules. They are usually right.' },
  impulsivity: { name: 'Impulsivity', thought: 'Do it quickly.', antidote: 'Not so fast. Think first.' },
  invulnerability: { name: 'Invulnerability', thought: 'It won\'t happen to me.', antidote: 'It could happen to me.' },
  macho: { name: 'Macho', thought: 'I can do it.', antidote: 'Taking chances is foolish.' },
  resignation: { name: 'Resignation', thought: 'What\'s the use?', antidote: 'I\'m not helpless. I can make a difference.' }
};
/** Risk level for a likelihood and severity (RMH FAA-H-8083-2A figure 4-1). */
export function riskLevel(likelihood, severity) {
  const r = LIKELIHOOD.indexOf(likelihood), c = SEVERITY.indexOf(severity);
  if (r < 0 || c < 0) throw new Error('unknown likelihood or severity');
  return MATRIX[r][c];
}
export const PITFALL_NAMES = {
  getthere: 'Get-there-itis', scud: 'Scud running', vfrimc: 'Continuing VFR into clouds', peer: 'Peer pressure',
  behind: 'Getting behind the aircraft', nocheck: 'Skipping planning and checklists'
};

// ---------------- items ----------------
const I = (id, short, label, group, title, text, answer, scene, extra = {}) => ({ id, short, label, group, title, text, answer, scene, ...extra });
export const ITEMS = [
  // the memory aids (PHAK 25C ch. 2; RMH 2A ch. 1 and 3)
  I('pave', 'PAVE', 'PAVE checklist', 'models', 'PAVE: where hazards hide',
    'Before every flight, look for hazards in four places: the Pilot in command, the Aircraft, the enVironment (weather, terrain, airports, airspace, night) and External pressures (people waiting, wanting to impress, get-home pressure).',
    'Pilot · Aircraft · enVironment · External pressures', tilesOf(AIDS.pave)),
  I('imsafe', 'SAFE', 'IMSAFE checklist', 'models', 'IMSAFE: check yourself',
    'Am I fit to fly? Illness, Medication, Stress, Alcohol (8 hours? 24 hours?), Fatigue, Emotion. The handbook notes some versions fold Emotion into Stress and use E for Eating.',
    'Illness · Medication · Stress · Alcohol · Fatigue · Emotion', tilesOf(AIDS.imsafe)),
  I('decide', 'DEC', 'DECIDE model', 'models', 'DECIDE: a six-step loop',
    'Detect the problem (something changed, or an expected change did not happen), Estimate the need to react, Choose a course of action (the outcome you want), Identify solutions, Do the necessary actions, Evaluate the effect. Then go around again.',
    'Detect · Estimate · Choose · Identify · Do · Evaluate', tilesOf(AIDS.decide)),
  I('threep', '3P', '3P model', 'models', '3P: Perceive, Process, Perform',
    'Perceive the hazards (use PAVE), Process them into risks (use CARE), Perform risk management (use TEAM), then start again: each new choice creates a new situation to check.',
    'Perceive (PAVE) → Process (CARE) → Perform (TEAM)', tilesOf(AIDS.threep)),
  I('care', 'CARE', 'CARE checklist', 'models', 'CARE: process each hazard',
    'For each hazard ask: Consequences (what could happen), Alternatives (what else could I do), Reality (am I being honest? \u201cprobably okay\u201d means check again), External factors (pressures pushing me).',
    'Consequences · Alternatives · Reality · External factors', tilesOf(AIDS.care)),
  I('team', 'TEAM', 'TEAM choices', 'models', 'TEAM: four ways to handle a risk',
    'Transfer the decision to someone else (another pilot, the chief instructor), Eliminate the hazard (cancel, wait), Accept the risk when benefits outweigh costs, or Mitigate it (fly with an instructor, add fuel, change the route).',
    'Transfer · Eliminate · Accept · Mitigate', tilesOf(AIDS.team)),
  I('fivep', '5P', '5 Ps check', 'models', 'The 5 Ps: review at decision points',
    'Plan, Plane, Pilot, Passengers, Programming (the avionics and automation). Review them before you leave, before takeoff, at midpoint and before descent. The easiest time to cancel is before anyone walks out to the airplane.',
    'Plan · Plane · Pilot · Passengers · Programming', tilesOf(AIDS.fivep)),
  // hazardous attitudes (PHAK 25C figure 2-4; RMH 2A figures 3-1 and 3-2)
  ...Object.entries(ATTITUDES).map(([id, a]) => I(id, { anti: 'ANTI', impulsivity: 'IMP', invulnerability: 'INV', macho: 'MAC', resignation: 'RES' }[id], a.name, 'attitudes',
    `${a.name}: \u201c${a.thought}\u201d`,
    {
      anti: 'Does not like being told what to do; sees rules and procedures as silly or unnecessary. Questioning authority that seems wrong is still your right.',
      impulsivity: 'Feels the need to do something, anything, right now, and does the first thing that comes to mind instead of picking the best option.',
      invulnerability: 'Knows accidents happen, but never believes they will happen to them, so takes more chances.',
      macho: 'Tries to prove being better than anyone else by taking risks to impress others. Anyone can have it.',
      resignation: 'Feels unable to change what happens: good outcomes are luck, bad ones someone else\'s fault. Leaves the action to others, or goes along to be a \u201cnice guy\u201d.'
    }[id] + ` Recognize it, name it, then say the antidote: \u201c${a.antidote}\u201d`,
    `Antidote: ${a.antidote}`, { quote: a.thought, name: a.name, antidote: a.antidote })),
  // risk (PHAK 25C ch. 2; RMH 2A ch. 2 to 4)
  I('hazard', 'HAZ', 'Hazard and risk', 'risk', 'Hazard vs. risk',
    'A hazard is a present condition, event or object, like a nick in the propeller. The risk is your assessment of its future impact: the chance that the blade cracks and how bad that would be.',
    'Hazard = the condition; risk = its possible impact', { kind: 'prop', note: 'Hazard: the nick. Risk: what it could lead to.' }),
  I('likelihood', 'LIKE', 'Likelihood', 'risk', 'Likelihood: how often it could happen',
    'Four words rate likelihood: probable (will occur several times), occasional (will probably occur sometime), remote (unlikely but possible) and improbable (highly unlikely).',
    'Probable · Occasional · Remote · Improbable', { kind: 'dice', note: 'Probable · Occasional · Remote · Improbable' }),
  I('severity', 'SEV', 'Severity', 'risk', 'Severity: how bad it would be',
    'Four words rate severity: catastrophic (deaths, total loss), critical (severe injury, major damage), marginal (minor injury, minor damage) and negligible (less than minor).',
    'Catastrophic · Critical · Marginal · Negligible', { kind: 'bars', note: 'Negligible · Marginal · Critical · Catastrophic' }),
  I('matrix', 'MTRX', 'Risk matrix', 'risk', 'The risk matrix',
    'Cross the likelihood with the severity. High (red) or serious (yellow) means no-go unless you can lower the risk; medium (green) means go, but still lower the risk if you can.',
    'Occasional × catastrophic = High', { matrix: true, filled: true, cell: [1, 0] }),
  I('principles', 'RULE', 'Four principles', 'risk', 'Four principles of risk management',
    'Accept no unnecessary risk. Make risk decisions at the right level: you are pilot in command, so not ATC and not passengers. Accept risk only when benefits outweigh costs. Use risk management in every stage of flight.',
    'You, the pilot in command, make the risk decisions', { kind: 'scale', note: 'Accept risk only when benefits outweigh costs' }),
  I('minimums', 'MINS', 'Personal minimums', 'risk', 'Personal minimums: legal is not always safe',
    'Set your own limits, stricter than the rules, on the ground when no trip is pushing you. If the flight manual lists 15 knots of crosswind but you have flown only 10, your limit is 10 until more training.',
    'Your own limits, set on the ground, stricter than the rules', { kind: 'wind', note: 'Manual: 15 kt crosswind. Your experience: 10 kt.' }),
  I('external', 'EXT', 'External pressures', 'risk', 'Managing external pressures',
    'Pressure to complete a flight (people waiting, an important meeting, wanting to get home) can make a pilot ignore every other risk, so managing it is the single most important key. Plan for delays and accept them.',
    'Expect delays; leave yourself a way out', { kind: 'waiting', note: 'Tell them you might be late, and mean it', figure: 'adm-go-no-go' }),
  // operational pitfalls (PHAK 25C figure 2-15)
  I('getthere', 'GET', 'Get-there-itis', 'pitfalls', 'Get-there-itis',
    'Fixating on the original goal or destination and ignoring every other course of action. Plan an alternate and a decision point, and be willing to use them.',
    'Fixation on the destination', { kind: 'getthere', note: 'Fixated on the destination' }),
  I('scud', 'SCUD', 'Scud running', 'pitfalls', 'Scud running',
    'Flying lower and lower under a dropping cloud deck to keep sight of the ground while instrument conditions exist. Turn around or land before you are trapped.',
    'Staying low under clouds to see the ground', { kind: 'scud', note: 'Low under the clouds to keep the ground in sight', figure: 'adm-scud-running' }),
  I('vfrimc', 'IMC', 'VFR into clouds', 'pitfalls', 'Continuing VFR into instrument conditions',
    'Pressing on into clouds or low visibility without the training can lead to spatial disorientation or hitting the ground or obstacles. It is even more dangerous for a pilot who is not instrument rated or current.',
    'Disorientation or hitting the ground', { kind: 'imc', note: 'Flying on into instrument conditions' }),
  I('peer', 'PEER', 'Peer pressure', 'pitfalls', 'Peer pressure',
    'Deciding by an emotional response to other pilots instead of looking at the situation objectively. Your decision is yours.',
    'Deciding to match others, not the facts', { kind: 'peer', note: 'Deciding to match others' }),
  I('behind', 'BHND', 'Behind the aircraft', 'pitfalls', 'Getting behind the aircraft',
    'Letting events control you: always surprised by what happens next. It can grow into losing track of where you are and what is going on (situational awareness).',
    'Surprised by what happens next', { kind: 'behind', note: 'Always surprised by what comes next' }),
  I('nocheck', 'CHK', 'Skipping checklists', 'pitfalls', 'Neglecting planning, preflight and checklists',
    'Relying on memory, routine skill and familiar routes instead of planning, inspections and written checklists. The handbook warns this is common in experienced pilots.',
    'Relying on memory instead of the checklist', { kind: 'nocheck', note: 'Memory instead of the checklist' })
];

// One short line shown after a miss (<= 110 characters; intro texts are too long for a miss screen).
export const MISS = {
  pave: 'PAVE: Pilot, Aircraft, enVironment, External pressures. Check all four before every flight.',
  imsafe: 'IMSAFE: Illness, Medication, Stress, Alcohol, Fatigue, Emotion.',
  decide: 'DECIDE: Detect, Estimate, Choose, Identify, Do, Evaluate. Then loop again.',
  threep: '3P: Perceive (PAVE), Process (CARE), Perform (TEAM), and around again.',
  care: 'CARE: Consequences, Alternatives, Reality, External factors.',
  team: 'TEAM: Transfer, Eliminate, Accept, Mitigate.',
  fivep: '5 Ps: Plan, Plane, Pilot, Passengers, Programming. Easiest time to cancel: before walking out.',
  anti: 'Anti-authority: "Don\'t tell me." Antidote: "Follow the rules. They are usually right."',
  impulsivity: 'Impulsivity: "Do it quickly." Antidote: "Not so fast. Think first."',
  invulnerability: 'Invulnerability: "It won\'t happen to me." Antidote: "It could happen to me."',
  macho: 'Macho: "I can do it." Antidote: "Taking chances is foolish."',
  resignation: 'Resignation: "What\'s the use?" Antidote: "I\'m not helpless. I can make a difference."',
  hazard: 'The hazard is the condition you find; the risk is your estimate of what it could lead to.',
  likelihood: 'Probable: several times. Occasional: sometime. Remote: unlikely but possible. Improbable: highly unlikely.',
  severity: 'Catastrophic: deaths or total loss. Critical: severe injury. Marginal: minor. Negligible: less than minor.',
  matrix: 'Cross likelihood with severity. Red or yellow: no-go unless lowered. Green: go, still lower it.',
  principles: 'You are pilot in command: accept no needless risk, and only when the benefits outweigh the costs.',
  minimums: 'Personal minimums: your own limits, set on the ground, stricter than the rules.',
  external: 'External pressure can make you ignore every other risk. Plan for delays and accept them.',
  getthere: 'Get-there-itis: fixation on the destination, ignoring alternatives.',
  scud: 'Scud running: staying low under clouds to see the ground while instrument conditions exist.',
  vfrimc: 'VFR into instrument conditions risks spatial disorientation and hitting the ground.',
  peer: 'Peer pressure: an emotional response to other pilots instead of an objective look.',
  behind: 'Behind the aircraft: events control you, and you are surprised by what comes next.',
  nocheck: 'Skipping planning and checklists: memory replaces procedure, common in experienced pilots.'
};
const BY_ID = new Map(ITEMS.map((i) => [i.id, i]));

// ---------------- prompts ----------------
function choose(item, { q, right, wrong, scene = null, detail }, rng) {
  const opts = shuffle(rng, uniq([right, ...shuffle(rng, wrong.filter((w) => w !== right))]).slice(0, 4));
  const ans = opts.indexOf(right);
  return {
    label: item.label, items: [item.id], question: q, hint: `Press 1-${opts.length}.`, scene,
    why: detail || MISS[item.id],
    answer: { type: 'choose', options: opts.map((o) => ({ label: o })) }, text: right, solution: ans,
    check: (i) => ({ correct: Number(i) === ans, expected: right, detail: detail || MISS[item.id] })
  };
}
const nth = (i) => ['first', 'second', 'third', 'fourth', 'fifth', 'sixth'][i];

/** "What does the highlighted letter stand for?" with same-letter decoys. */
function letterPrompt(item, aidId, rng) {
  const aid = AIDS[aidId];
  const k = Math.floor(rng() * aid.letters.length);
  const l = aid.letters[k];
  const wrong = l.decoys.length ? l.decoys : aid.letters.filter((x, i) => i !== k).map((x) => x.word);
  return choose(item, { q: `In ${aid.name}, what does the highlighted ${nth(k)} letter stand for?`, right: l.word, wrong,
    scene: tilesOf(aid, { hl: k, hideHl: true, title: '' }) }, rng);
}

const PAVE_CASES = [
  ['Pilot', 'You slept four hours and think a cold is starting.'], ['Pilot', 'You have not flown at all in two months.'],
  ['Aircraft', 'During preflight you find oil dripping under the cowling.'], ['Aircraft', 'The airplane cannot carry full fuel and all three passengers.'],
  ['enVironment', 'Thunderstorms are forecast along the route.'], ['enVironment', 'The destination runway is short, with trees at one end.'],
  ['External pressures', 'Your family has planned a party around your arrival time.'], ['External pressures', 'Your boss needs you at a meeting by noon.']
];
const IMSAFE_CASES = [
  ['Illness', 'You have a sore throat and a fever.'], ['Medication', 'You took a new allergy pill this morning that can cause drowsiness.'],
  ['Stress', 'Money and job worries are on your mind all day.'], ['Alcohol', 'You had a drink six hours ago.'],
  ['Fatigue', 'You worked a 14-hour shift and slept badly.'], ['Emotion', 'A serious argument this morning still has you upset.']
];
const TEAM_CASES = [
  ['Transfer', 'You ask an instrument-rated pilot to fly the trip under IFR.'], ['Eliminate', 'You cancel the trip.'],
  ['Accept', 'You decide the benefits outweigh the costs and fly as planned.'], ['Mitigate', 'You hire an instructor to fly the trip with you.'],
  ['Mitigate', 'You change the route to follow valleys instead of crossing ridges.']
];

const MODEL = {
  pave: (item, rng) => {
    if (rng() < 0.4) return letterPrompt(item, 'pave', rng);
    const [right, q] = pick(rng, PAVE_CASES);
    return choose(item, { q: `${q} Which PAVE area is this hazard in?`, right, wrong: ['Pilot', 'Aircraft', 'enVironment', 'External pressures'] }, rng);
  },
  imsafe: (item, rng) => {
    if (rng() < 0.4) return letterPrompt(item, 'imsafe', rng);
    const [right, q] = pick(rng, IMSAFE_CASES);
    return choose(item, { q: `${q} Which IMSAFE letter flags this?`, right, wrong: AIDS.imsafe.letters.map((l) => l.word) }, rng);
  },
  decide: (item, rng) => {
    if (rng() < 0.5) return letterPrompt(item, 'decide', rng);
    const steps = AIDS.decide.letters.map((l) => l.word);
    const k = Math.floor(rng() * 5);
    return choose(item, { q: `In DECIDE, which step comes right after \u201c${steps[k]}\u201d?`, right: steps[k + 1],
      wrong: steps.filter((s, i) => i !== k && i !== k + 1) }, rng);
  },
  threep: (item, rng) => {
    const kind = pick(rng, ['steps', 'map', 'map', 'loop']);
    if (kind === 'steps') {
      return choose(item, { q: 'What are the three steps of the 3P model?', right: 'Perceive, Process, Perform',
        wrong: ['Plan, Preflight, Proceed', 'Pilot, Plane, Passengers', 'Predict, Prevent, Protect'] }, rng);
    }
    if (kind === 'loop') {
      return choose(item, { q: 'You finish the 3P steps and choose a course of action. What next?', right: 'Start again: the new situation needs checking',
        wrong: ['Nothing; the decision is final', 'Wait for ATC to approve it', 'Only check again after landing'] }, rng);
    }
    const map = [['Perceive', 'PAVE'], ['Process', 'CARE'], ['Perform', 'TEAM']];
    const [step, right] = pick(rng, map);
    return choose(item, { q: `In the 3P model, which checklist helps you ${step.toLowerCase()}?`, right, wrong: ['PAVE', 'CARE', 'TEAM', 'IMSAFE'] }, rng);
  },
  care: (item, rng) => {
    if (rng() < 0.6) return letterPrompt(item, 'care', rng);
    return choose(item, { q: 'You hear yourself say it will \u201cprobably\u201d be okay. Which CARE step says to check yourself?', right: 'Reality',
      wrong: ['Consequences', 'Alternatives', 'External factors'] }, rng);
  },
  team: (item, rng) => {
    if (rng() < 0.4) return letterPrompt(item, 'team', rng);
    const [right, q] = pick(rng, TEAM_CASES);
    return choose(item, { q: `${q} Which TEAM choice is that?`, right, wrong: ['Transfer', 'Eliminate', 'Accept', 'Mitigate'] }, rng);
  },
  fivep: (item, rng) => {
    const kind = pick(rng, ['letter', 'letter', 'cancel', 'often']);
    if (kind === 'letter') {
      const aid = AIDS.fivep;
      const k = Math.floor(rng() * 5);
      return choose(item, { q: `In the 5 Ps, what is the highlighted ${nth(k)} P?`, right: aid.letters[k].word,
        wrong: aid.letters.filter((x, i) => i !== k).map((x) => x.word).concat(['Performance']), scene: tilesOf(aid, { hl: k, hideHl: true, hideAll: true, title: '' }) }, rng);
    }
    if (kind === 'often') {
      return choose(item, { q: 'On a flight longer than two hours, how often does the handbook suggest a 5 Ps check?', right: 'Every hour',
        wrong: ['Only before takeoff', 'Only before landing', 'Once, at the midpoint'] }, rng);
    }
    return choose(item, { q: 'Bad weather is possible. When is the easiest time to cancel the flight?', right: 'Before anyone walks out to the airplane',
      wrong: ['Just before takeoff', 'At the midpoint of the flight', 'When the destination weather comes in range'] }, rng);
  }
};

const ATT_CASES = {
  anti: ['A pilot hears the airport has a closed-runway notice and calls the rules silly.', 'Told by an instructor to use the checklist, a pilot says nobody tells them how to fly.'],
  impulsivity: ['A warning light comes on and the pilot starts flipping switches without thinking.', 'With weather ahead, a pilot turns the first way that comes to mind without looking at options.'],
  invulnerability: ['The weather is getting worse, but a pilot presses on: accidents happen to other pilots.', 'A pilot skips the fuel check because running out has never happened to them.'],
  macho: ['A pilot flies low over a friend\'s house to show off.', 'To impress passengers, a pilot tries a crosswind beyond their experience: "I\'ll show them."'],
  resignation: ['Lost and low on fuel, a pilot does nothing: it is all bad luck anyway.', 'A pilot agrees to an unreasonable request just to be a nice guy.']
};
function attitudePrompt(item, rng) {
  const a = ATTITUDES[item.id];
  const names = Object.values(ATTITUDES).map((x) => x.name);
  const kind = pick(rng, ['case', 'case', 'thought', 'antidote']);
  if (kind === 'case') return choose(item, { q: `${pick(rng, ATT_CASES[item.id])} Which hazardous attitude is this?`, right: a.name, wrong: names }, rng);
  if (kind === 'thought') return choose(item, { q: 'A pilot catches this thought. Which hazardous attitude is it?', right: a.name, wrong: names, scene: { quote: a.thought } }, rng);
  return choose(item, { q: 'A pilot catches this thought. Which antidote should they say?', right: a.antidote,
    wrong: Object.values(ATTITUDES).map((x) => x.antidote), scene: { quote: a.thought } }, rng);
}

const LIKE_DEF = { Probable: 'An event will occur several times.', Occasional: 'An event will probably occur sometime.', Remote: 'An event is unlikely to occur, but is possible.', Improbable: 'An event is highly unlikely to occur.' };
const SEV_DEF = { Catastrophic: 'The result is deaths or the total loss of the aircraft.', Critical: 'The result is severe injury or major damage.', Marginal: 'The result is minor injury or minor damage.', Negligible: 'The result is less than minor injury or damage.' };
const RISK = {
  hazard: (item, rng) => {
    if (rng() < 0.5) return choose(item, { q: 'During preflight you find a small nick in the propeller. In ADM terms, the nick itself is:', right: 'The hazard',
      wrong: ['The risk', 'The mitigation', 'The antidote'], scene: { kind: 'prop' } }, rng);
    return choose(item, { q: 'You judge how likely the nicked propeller blade is to crack in flight, and how bad that would be. That judgment is:', right: 'The risk',
      wrong: ['The hazard', 'The mitigation', 'The antidote'], scene: { kind: 'prop' } }, rng);
  },
  likelihood: (item, rng) => {
    const right = pick(rng, LIKELIHOOD);
    return choose(item, { q: `${LIKE_DEF[right]} Which likelihood word fits?`, right, wrong: LIKELIHOOD }, rng);
  },
  severity: (item, rng) => {
    const right = pick(rng, SEVERITY);
    return choose(item, { q: `${SEV_DEF[right]} Which severity word fits?`, right, wrong: SEVERITY }, rng);
  },
  matrix: (item, rng) => {
    if (rng() < 0.7) {
      const r = Math.floor(rng() * 4), c = Math.floor(rng() * 4);
      return choose(item, { q: `Likelihood: ${LIKELIHOOD[r].toLowerCase()}. Severity: ${SEVERITY[c].toLowerCase()}. Which risk level does the marked square give?`,
        right: MATRIX[r][c], wrong: ['High', 'Serious', 'Medium', 'Low'], scene: { matrix: true, cell: [r, c] },
        detail: `${LIKELIHOOD[r]} × ${SEVERITY[c].toLowerCase()} = ${MATRIX[r][c]}. Red or yellow: no-go unless lowered. Green: go.` }, rng);
    }
    if (rng() < 0.5) {
      return choose(item, { q: 'Your risk check comes out in the red or yellow part of the matrix. What then?', right: 'No-go, unless you can lower the risk first',
        wrong: ['Go; the matrix is only advice', 'Go, but fly faster', 'Ask a passenger to decide'] }, rng);
    }
    return choose(item, { q: 'Your risk check comes out in the green part of the matrix. What then?', right: 'Go, but still lower the risk if you can',
      wrong: ['No-go', 'Go, and stop checking', 'Wait for a perfect day'] }, rng);
  },
  principles: (item, rng) => {
    const kind = pick(rng, ['who', 'which', 'when']);
    if (kind === 'who') return choose(item, { q: 'Who should make the risk decisions for your flight?', right: 'You, the pilot in command',
      wrong: ['Air traffic control', 'Your passengers', 'Whoever has the most flight hours'], scene: null }, rng);
    if (kind === 'when') return choose(item, { q: 'When does it make sense to accept a risk?', right: 'When the benefits outweigh the costs',
      wrong: ['Whenever the rules allow it', 'Never; every risk must be zero', 'When someone is waiting for you'] }, rng);
    return choose(item, { q: 'Which is one of the four principles of risk management?', right: 'Accept no unnecessary risk',
      wrong: ['Accept any risk the rules allow', 'Manage risk only before takeoff', 'Let ATC make risk decisions'] }, rng);
  },
  minimums: (item, rng) => {
    if (rng() < 0.5) return choose(item, { q: 'The flight manual lists 15 knots of crosswind; you have flown in only 10. Your limit for now:', right: '10 knots, until more training',
      wrong: ['15 knots; the airplane can do it', '20 knots, flown carefully', 'Whatever the tower allows'], scene: { kind: 'wind' } }, rng);
    return choose(item, { q: 'When is the best time to set your personal minimums?', right: 'On the ground, with no trip pushing you',
      wrong: ['In flight, when the weather changes', 'Only after an incident', 'The morning of an important trip'] }, rng);
  },
  external: (item, rng) => {
    if (rng() < 0.5) return choose(item, { q: 'Which is a good way to defuse external pressure before a trip?', right: 'Tell those waiting you may be late',
      wrong: ['Promise an exact arrival time', 'Skip the weather briefing to save time', 'Plan no alternate airport'], scene: { kind: 'waiting' } }, rng);
    return choose(item, { q: 'Why does the handbook call managing external pressure the single most important key to risk management?', right: 'It can make a pilot ignore every other risk',
      wrong: ['It is the only risk the rules mention', 'It only matters for airline pilots', 'It is the easiest risk to measure'] }, rng);
  }
};

const PIT_CASES = {
  getthere: ['The destination is closing in with storms, but a pilot will not even look at the alternate.', 'A pilot keeps going because the family is waiting, ignoring every other option.'],
  scud: ['Clouds keep lowering, so a pilot descends to stay under them and keep the ground in sight.'],
  vfrimc: ['A VFR-only pilot flies on into a cloud bank, hoping it will clear on the other side.'],
  peer: ['Two friends depart into marginal weather, so a pilot goes too, without checking it alone.'],
  behind: ['A pilot keeps being surprised by each radio call and checkpoint; events are running the flight.'],
  nocheck: ['A pilot who has flown the route for years skips the checklist and the preflight walkaround.']
};
function pitfallPrompt(item, rng) {
  const scene = ['scud', 'vfrimc', 'getthere'].includes(item.id) && rng() < 0.5 ? { kind: item.scene.kind } : null;
  return choose(item, { q: `${pick(rng, PIT_CASES[item.id])} Which pitfall is this?`, right: PITFALL_NAMES[item.id],
    wrong: Object.values(PITFALL_NAMES), scene }, rng);
}

export function makePrompt(itemId, rng) {
  const item = BY_ID.get(itemId);
  if (!item) throw new Error('unknown item ' + itemId);
  if (item.group === 'models') return MODEL[itemId](item, rng);
  if (item.group === 'attitudes') return attitudePrompt(item, rng);
  if (item.group === 'risk') return RISK[itemId](item, rng);
  return pitfallPrompt(item, rng);
}

const GROUP_IDS = ['models', 'attitudes', 'risk', 'pitfalls'];
const POOLS = Object.fromEntries(GROUP_IDS.map((g) => [g, ITEMS.filter((i) => i.group === g).map((i) => i.id)]));

export const course = {
  id: 'adm',
  kind: 'visual',
  title: 'Decision making and risk',
  summary: 'Aeronautical decision-making: the PAVE, IMSAFE, DECIDE, 3P (CARE, TEAM) and 5 Ps memory aids, the five hazardous attitudes and their antidotes, hazards and risk, the risk matrix, personal minimums, external pressures and the classic pitfalls. A study aid in plain words.',
  items: ITEMS,
  pools: { ...POOLS, all: ITEMS.map((i) => i.id) },
  startSet: { models: 2, attitudes: 2, risk: 2, pitfalls: 2 },
  levels: [
    { id: 'models', title: 'Memory aids', pool: 'models', single: true, make: (ctx) => makePrompt(ctx.pick('models').id, ctx.rng) },
    { id: 'attitudes', title: 'Hazardous attitudes', pool: 'attitudes', single: true, make: (ctx) => makePrompt(ctx.pick('attitudes').id, ctx.rng) },
    { id: 'risk', title: 'Weighing risk', pool: 'risk', single: true, make: (ctx) => makePrompt(ctx.pick('risk').id, ctx.rng) },
    { id: 'pitfalls', title: 'Pitfalls', pool: 'pitfalls', single: true, make: (ctx) => makePrompt(ctx.pick('pitfalls').id, ctx.rng) },
    scenarioLevel(SCENARIOS, { title: 'Scenarios: your call' })
  ],
  // Scenarios join Auto once half the cards are met (each mixes several of them).
  autoLevel(cards, rng) { const open = this.levels.filter((l) => l.kind !== 'scenario' || metShare(this, cards) >= 0.5); return open[Math.floor(rng() * open.length)]; },
  // A scenario that needs an unmet card first teaches that card (its intro, then its own question).
  introPrompt: (id, ctx) => makePrompt(id, ctx.rng),
  itemById: (id) => BY_ID.get(id) || null,
  gridLabel: (item) => ({ big: item.short, small: item.label }),
  intro(itemId) { const it = BY_ID.get(itemId); return { title: it.title, text: it.text, scene: it.scene, answer: it.answer }; },
  renderScene(container, scene, { size = 280, thumb = false } = {}) {
    container.innerHTML = '';
    if (!scene) return;
    container.innerHTML = sceneHtml(scene, thumb ? Math.min(size, 140) : Math.round(size * 1.15));
  },
  keysLine: 'Choices: 1-4 · ?: show the answer · Esc: pause',
  sources: [
    { title: "Pilot's Handbook of Aeronautical Knowledge, FAA-H-8083-25C (2023), Chapter 2 Aeronautical Decision-Making: risk management principles (figure 2-3), hazard and risk, the five hazardous attitudes and antidotes (figure 2-4), the risk matrix (figure 2-5), IMSAFE, PAVE (figure 2-7), the 5 Ps (figure 2-9), 3P with CARE and TEAM (figures 2-11 to 2-13), DECIDE (figure 2-14), operational pitfalls (figure 2-15)", url: 'https://www.faa.gov/regulations_policies/handbooks_manuals/aviation/phak' },
    { title: 'Risk Management Handbook, FAA-H-8083-2A (2022): Chapter 2 Personal Minimums, Chapter 3 Identifying Hazards (hazardous attitudes and antidotes, figures 3-1 and 3-2; IMSAFE, figure 3-3), Chapter 4 Assessing Risk (likelihood, severity and the risk assessment matrix, figure 4-1)', url: 'https://www.faa.gov/regulationspolicies/handbooksmanuals/risk-management-handbook-faa-h-8083-2a' }
  ]
};

export default course;
