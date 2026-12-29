// Light-gun signals: what the control tower's signal lamp means when your
// radio is not working. Each color and pattern means one thing to an
// aircraft on the ground and another to an aircraft in flight (14 CFR
// 91.125; AIM 4-3-13, Table 4-3-1). Also: how to acknowledge a signal, the
// radio-failure transponder code, and how to arrive or get the tower's
// attention without a radio. A study aid in plain words, not legal advice.

import { SIGNALS, timeline, signalSceneSvg, lampSvg, procedureSvg, PLANES } from './draw.js';
import { planeStillUrl } from '../../lib/plane3d.js';

export { SIGNALS, timeline };

const shuffle = (rng, list) => { const a = list.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const uniq = (a) => [...new Set(a)];

/** The FAA table (14 CFR 91.125), in our own short words. Pure data, unit tested. */
export const MEANINGS = {
  ground: {
    'green': 'Cleared for takeoff',
    'green-flash': 'Cleared to taxi',
    'red': 'Stop',
    'red-flash': 'Taxi clear of the runway in use',
    'white-flash': 'Return to your starting point on the airport',
    'alt': 'Exercise extreme caution'
  },
  air: {
    'green': 'Cleared to land',
    'green-flash': 'Return for landing',
    'red': 'Give way to other aircraft and continue circling',
    'red-flash': 'Airport unsafe: do not land',
    'white-flash': 'Not used for aircraft in flight',
    'alt': 'Exercise extreme caution'
  }
};
const WHERE = { ground: 'on the ground', air: 'in flight' };

const TEACH = {
  'ground:green': 'On the ground, a steady green light from the tower means you are cleared for takeoff.',
  'ground:green-flash': 'On the ground, a flashing green light means you are cleared to taxi. It is not a takeoff clearance.',
  'ground:red': 'On the ground, a steady red light means stop.',
  'ground:red-flash': 'On the ground, a flashing red light means taxi clear of the runway in use: get off the active runway.',
  'ground:white-flash': 'On the ground, a flashing white light means return to your starting point on the airport It is the only white signal.',
  'ground:alt': 'Alternating red and green is a general warning: exercise extreme caution. It means the same on the ground and in flight.',
  'air:green': 'In flight, a steady green light means you are cleared to land.',
  'air:green-flash': 'In flight, a flashing green light means return for landing. A steady green will follow at the proper time: that is your clearance to land.',
  'air:red': 'In flight, a steady red light means give way to other aircraft and continue circling.',
  'air:red-flash': 'In flight, a flashing red light means the airport is unsafe: do not land there.',
  'air:white-flash': 'Flashing white has no meaning for an aircraft in flight. The tower uses it only for aircraft and vehicles on the ground.',
  'air:alt': 'Alternating red and green is a general warning: exercise extreme caution. It means the same in flight and on the ground.'
};
const SHORT = { 'green': 'G', 'green-flash': 'G*', 'red': 'R', 'red-flash': 'R*', 'white-flash': 'W*', 'alt': 'R/G' };

// ---------------- items ----------------
const signalItems = [];
for (const where of ['ground', 'air']) {
  for (const sig of Object.keys(SIGNALS)) {
    signalItems.push({
      id: `${where === 'ground' ? 'g' : 'a'}-${sig}`, group: where, signal: sig, where,
      short: SHORT[sig], label: `${SIGNALS[sig].name}, ${WHERE[where]}`,
      title: `${SIGNALS[sig].name}, ${WHERE[where]}`, meaning: MEANINGS[where][sig], text: TEACH[`${where}:${sig}`]
    });
  }
}

const P = (id, short, label, title, text, scene, answer) => ({ id, group: 'radio', short, label, title, text, scene, answer });
export const PROCEDURES = [
  P('ack-day', 'DAY', 'Acknowledge by day', 'Acknowledging a signal in daylight',
    'Pilots answer the tower without a radio by moving something the tower can see. In daylight: move the ailerons or rudder; in flight, that means rocking the wings.',
    'day', 'Move the ailerons or rudder (rock the wings in flight)'),
  P('ack-night', 'NITE', 'Acknowledge at night', 'Acknowledging a signal at night',
    'At night the tower cannot see your controls move, so acknowledge by blinking the landing light or the navigation lights.',
    'night', 'Blink the landing or navigation lights'),
  P('nordo-7600', '7600', 'Radio failure code', 'Transponder code for a radio failure',
    'If you lose two-way radio, set the transponder to code 7600. Radar controllers then see that you have no radio. (7500 is for a hijacking, 7700 for an emergency.)',
    'radio', 'Squawk 7600'),
  P('nordo-arrive', 'ARR', 'Arriving with no radio', 'Landing at a tower airport with no radio',
    'With the radio dead, stay outside (or above) the Class D airspace until you know which way the traffic is flowing. Then join the traffic pattern and watch the tower for light signals.',
    'classd', 'Stay outside until you know the flow, then join the pattern and watch for lights'),
  P('night-attention', 'LITE', 'Getting attention at night', 'Getting the tower\'s attention at night',
    'Between sunset and sunrise, turn on the landing light and taxi to a spot clear of the active runway where the tower can see the light. Leave it on until the tower signals you.',
    'attention', 'Landing light on, clear of the runway, where the tower can see it')
];

export const ITEMS = [...signalItems, ...PROCEDURES];
// One plain line on why for the procedures, shown after a miss (AIM 4-3-13, PHAK chapter 14).
const WHY = {
  'ack-day': 'By day the tower can see your controls move, so ailerons or rudder (rocking the wings) answer it.',
  'ack-night': 'At night the tower cannot see controls move, but it can see your lights blink.',
  'nordo-arrive': 'Without a radio, learn the traffic flow from outside first, then join and watch for light signals.',
  'night-attention': 'At night the tower can see a landing light; staying clear of the runway keeps you out of the way.'
};
for (const it of PROCEDURES) if (WHY[it.id]) it.why = WHY[it.id];
const BY_ID = new Map(ITEMS.map((i) => [i.id, i]));

// ---------------- prompts ----------------
function choose(item, { q, right, wrong, scene = null, why = item.why, detail = why || item.text, topic, pictures = null, text }, rng) {
  if (pictures) {
    const ans = pictures.findIndex((p) => p.right);
    return { label: item.label, topic, items: [item.id], question: q, hint: `Press 1-${pictures.length}.`, scene, why,
      answer: { type: 'choose', options: pictures.map((p, k) => ({ label: `Picture ${k + 1}`, scene: p.scene, size: 132 })) },
      text: `Picture ${ans + 1} (${SIGNALS[item.signal].name.toLowerCase()})`, solution: ans,
      check: (i) => ({ correct: Number(i) === ans, expected: `Picture ${ans + 1}: ${SIGNALS[item.signal].name.toLowerCase()}`, detail }) };
  }
  const opts = shuffle(rng, uniq([right, ...wrong.filter((w) => w !== right)]).slice(0, 4));
  const ans = opts.indexOf(right);
  return { label: item.label, topic, items: [item.id], question: q, hint: `Press 1-${opts.length}.`, scene, why,
    answer: { type: 'choose', options: opts.map((o) => ({ label: o })) }, text: text || right, solution: ans,
    check: (i) => ({ correct: Number(i) === ans, expected: right, detail }) };
}

/** "What does this signal mean?" for one signal item. */
export function meaningPrompt(item, rng, topic) {
  const right = item.meaning;
  const other = item.where === 'ground' ? 'air' : 'ground';
  const pool = shuffle(rng, Object.entries(MEANINGS[item.where]).filter(([s]) => s !== item.signal).map(([, m]) => m));
  // The same signal's meaning in the other column is the classic mix-up: offer it half the time.
  const twin = MEANINGS[other][item.signal];
  const wrong = (twin !== right && rng() < 0.5 ? [twin] : []).concat(pool).slice(0, 3);
  return choose(item, { q: `You are ${WHERE[item.where]}. What does this signal from the tower mean?`, right, wrong,
    scene: { signal: item.signal, where: item.where }, topic, why: `${SIGNALS[item.signal].name} ${WHERE[item.where]}: ${right}${item.id === 'a-green-flash' ? ' (a steady green follows at the proper time)' : ''}.` }, rng);
}

/** "Which signal means ...?" with four lamp pictures. */
export function whichPrompt(item, rng, topic) {
  const others = shuffle(rng, Object.keys(SIGNALS).filter((s) => s !== item.signal));
  // Keep the same color with the other pattern in play when there is one: that is the hard part.
  const sameColor = others.filter((s) => SIGNALS[s].colors[0] === SIGNALS[item.signal].colors[0] && SIGNALS[s].colors.length === SIGNALS[item.signal].colors.length);
  const pick = uniq([...sameColor, ...others]).slice(0, 3);
  const pictures = shuffle(rng, [item.signal, ...pick]).map((s) => ({ scene: { lamp: s }, right: s === item.signal }));
  const meaning = item.meaning;
  const q = item.signal === 'white-flash' && item.where === 'air'
    ? 'Which signal has no meaning for an aircraft in flight?'
    : `You are ${WHERE[item.where]}. Which signal means: "${meaning}"?`;
  return choose(item, { q, pictures, topic, why: `${SIGNALS[item.signal].name} ${WHERE[item.where]}: ${meaning}.` }, rng);
}

export const PROC_MAKERS = {
  'ack-day': (item, rng) => choose(item, { q: 'In daylight, with no radio, how do you acknowledge a light signal from the tower?', right: item.answer,
    wrong: ['Blink the landing light', 'Set the transponder to 7700', 'There is no way to acknowledge'], scene: { proc: 'day' } }, rng),
  'ack-night': (item, rng) => choose(item, { q: 'At night, with no radio, how do you acknowledge a light signal from the tower?', right: item.answer,
    wrong: ['Rock the wings', 'Turn all the lights off', 'Circle over the tower once'], scene: { proc: 'night' } }, rng),
  'nordo-7600': (item, rng) => choose(item, { q: 'You have lost two-way radio. Which code do you set in the transponder?', right: '7600',
    wrong: ['7500', '7700', '1200'], scene: { proc: 'radio' }, text: '7600',
    why: 'Radio failure: 7600. (7500 means a hijacking, 7700 an emergency, 1200 is plain VFR.)' }, rng),
  'nordo-arrive': (item, rng) => choose(item, { q: 'Your radio is dead and you must land at a tower airport. What do you do?', right: 'Learn the traffic flow from outside, then join the pattern and watch the tower',
    wrong: ['Fly straight in and land at once', 'Circle over the tower until it calls you', 'Land on any runway; the tower clears it'], scene: { proc: 'classd' } }, rng),
  'night-attention': (item, rng) => choose(item, { q: 'At night on the ground with no radio, how do you get the tower\'s attention?', right: 'Landing light on, clear of the runway, where the tower can see it',
    wrong: ['Wait on the runway with the lights off', 'Blink the navigation lights on the runway', 'Shut down and wait for a truck'], scene: { proc: 'attention' } }, rng)
};

export function makePrompt(itemId, rng, mode = 'meaning', topic) {
  const item = BY_ID.get(itemId);
  if (item.group === 'radio') return PROC_MAKERS[itemId](item, rng);
  return mode === 'which' ? whichPrompt(item, rng, topic) : meaningPrompt(item, rng, topic);
}

export function sceneHtml(scene, size) {
  if (scene.lamp) return lampSvg(scene.lamp, size);
  if (scene.signal) return signalSceneSvg(scene.signal, scene.where, size);
  if (scene.proc) return procedureSvg(scene.proc, !!scene.show, size);
  return '';
}

function introFor(item) {
  // Scene-setting picture (docs/FIGURES.md): the arriving-with-no-radio intro, "watch the tower for light signals", may
  // show a photo of a controller with the light gun once delivered (until then its drawing). Intro only, never a question.
  if (item.id === 'nordo-arrive') return { title: item.title, text: item.text, scene: { proc: item.scene, show: true, figure: 'lightgun-tower-cab' }, answer: item.answer };
  if (item.group === 'radio') return { title: item.title, text: item.text, scene: { proc: item.scene, show: true }, answer: item.answer };
  return { title: item.title, text: item.text, scene: { signal: item.signal, where: item.where }, answer: item.meaning };
}

const POOLS = {
  ground: signalItems.filter((i) => i.where === 'ground').map((i) => i.id),
  air: signalItems.filter((i) => i.where === 'air').map((i) => i.id),
  signals: signalItems.map((i) => i.id),
  radio: PROCEDURES.map((i) => i.id)
};

export const course = {
  id: 'lightgun',
  kind: 'visual',
  title: 'Light-gun signals',
  summary: 'What the control tower\'s signal lamp means when your radio is out: each color and pattern on the ground and in flight, how to answer the tower, and what to do with no radio. A study aid in plain words, not legal advice.',
  items: ITEMS,
  pools: { ...POOLS, all: ITEMS.map((i) => i.id) },
  startSet: { ground: 3, air: 3, signals: 4, radio: 2 },
  levels: [
    { id: 'ground', title: 'On the ground', pool: 'ground', single: true, make: (ctx) => makePrompt(ctx.pick('ground').id, ctx.rng, 'meaning') },
    { id: 'air', title: 'In flight', pool: 'air', single: true, make: (ctx) => makePrompt(ctx.pick('air').id, ctx.rng, 'meaning') },
    { id: 'mixed', title: 'Ground or flight, mixed', pool: 'signals', single: true,
      make: (ctx) => { const it = ctx.pick('signals'); return makePrompt(it.id, ctx.rng, ctx.rng() < 0.5 ? 'which' : 'meaning', 'Which signal?'); } },
    { id: 'radio', title: 'No radio', pool: 'radio', single: true, make: (ctx) => makePrompt(ctx.pick('radio').id, ctx.rng) }
  ],
  autoLevel(cards, rng) { return this.levels[Math.floor(rng() * this.levels.length)]; },
  itemById: (id) => BY_ID.get(id) || null,
  gridLabel: (item) => ({ big: item.short, small: item.group === 'radio' ? item.label : item.where === 'air' ? 'In flight' : 'On ground' }),
  intro(itemId) { return introFor(BY_ID.get(itemId)); },
  renderScene(container, scene, { size = 280, thumb = false } = {}) {
    container.innerHTML = '';
    if (!scene) return;
    container.innerHTML = sceneHtml(scene, thumb ? Math.min(size, 140) : Math.round(size * 1.15));
    // the airplane: a cached still of the 3D trainer laid into the drawing (no WebGL: the drawing reads without it)
    for (const img of container.querySelectorAll('image[data-plane]')) {
      planeStillUrl(PLANES[img.dataset.plane], { width: 200, height: 140 }).then((url) => img.setAttribute('href', url), () => {});
    }
  },
  keysLine: 'Press 1-4 to answer, ? to see the answer.',
  sources: [
    { title: 'The rule (US government, public domain): 14 CFR 91.125 ATC light signals', url: 'https://www.ecfr.gov/current/title-14/chapter-I/subchapter-F/part-91/subpart-B/subject-group-ECFR4b1b1a3a5e0f7ec/section-91.125' },
    { title: 'Aeronautical Information Manual (FAA): 4-3-13 Traffic Control Light Signals and Table 4-3-1; 6-4-2 Transponder Operation During Two-way Communications Failure; 4-1-20 (code 1200), 6-2-2 (7700) and 6-3-4 (7500)', url: 'https://www.faa.gov/air_traffic/publications/atpubs/aim_html/chap4_section_3.html' },
    { title: "Pilot's Handbook of Aeronautical Knowledge, FAA-H-8083-25C: Chapter 14 Airport Operations, Lost Communication Procedures and Figure 14-42 (the same text as the 25B revision)", url: 'https://www.faa.gov/regulations_policies/handbooks_manuals/aviation/phak' }
  ]
};

export default course;
