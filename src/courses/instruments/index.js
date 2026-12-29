// Course 2: the six flight instruments.
//
// Airspeed indicator, attitude indicator, altimeter, turn coordinator,
// heading indicator and vertical speed indicator: what each shows, how to
// read it, and its normal markings. Every question is answered with one key.
// Facts follow the FAA Pilot's Handbook of Aeronautical Knowledge,
// FAA-H-8083-25B, chapter 8 (Flight Instruments); the wording is our own.
// The gauges are drawn live by the vendored AvioWeave Cockpit library.
import { renderGauges } from '../../lib/gauges.js';

const r = (rng, lo, hi) => lo + rng() * (hi - lo);
const ri = (rng, lo, hi) => Math.floor(r(rng, lo, hi + 1));
const pick = (rng, list) => list[Math.floor(rng() * list.length)];
const wrap360 = (d) => ((d % 360) + 360) % 360;
function shuffle(list, rng) {
  const a = list.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

// The made-up trainer speeds drawn on the airspeed gauge (vendored defaults).
export const ASI_MARKS = { vs0: 40, vfe: 85, vs1: 48, vno: 128, vne: 160 };

// ---- items, in teaching order ------------------------------------------
export const ITEMS = [
  {
    id: 'airspeed', short: 'ASI', label: 'Airspeed indicator',
    title: 'Airspeed indicator: how fast through the air',
    text: 'It shows your speed through the air in knots. Read the number the needle points at: the numbers are every 20 knots and the small marks every 5. Pick the matching speed with 1-4.',
    example: { type: 'airspeed', state: { airspeed: 95 } }, answer: '95 knots'
  },
  {
    id: 'attitude', short: 'AI', label: 'Attitude indicator',
    title: 'Attitude indicator: the nose and the wings',
    text: 'A picture of the real horizon: blue sky, brown ground. The little airplane is you and never moves. Airplane above the horizon line = nose up (climbing); horizon tilted = banked, turning toward the low wing. Answer with the arrow keys (two at once for both) or the keypad.',
    example: { type: 'attitude', state: { pitch: 7, bank: -20 } }, answer: 'Nose up, turning left'
  },
  {
    id: 'altimeter', short: 'ALT', label: 'Altimeter',
    title: 'Altimeter: read it like a clock',
    text: 'It shows height above sea level in feet. The long hand counts hundreds, the short wide hand thousands. Short hand between 3 and 4, long hand on 5: 3,500 feet. Pick it with 1-4.',
    example: { type: 'altimeter', state: { altitude: 3500, baro: 29.92 } }, answer: '3,500 feet'
  },
  {
    id: 'arcs', short: 'ARCS', label: 'Airspeed color marks',
    title: 'The airspeed color marks',
    text: 'White arc: speeds where the flaps may be down. Green arc: the normal operating range. Yellow arc: caution, smooth air only. Red line: never exceed. Each airplane has its own numbers; these are a made-up trainer.',
    example: { type: 'airspeed', state: { airspeed: 110 } }, answer: 'Green arc: normal operating range'
  },
  {
    id: 'turn', short: 'TC', label: 'Turn coordinator',
    title: 'Turn coordinator: is it turning, and how fast?',
    text: 'It shows the rate and direction of a turn, not the bank angle or the pitch. Wing tip on the L or R mark = a standard-rate turn, 3 degrees per second, a full circle in 2 minutes. Wings level = not turning. Answer ← left, → right, Enter for not turning.',
    example: { type: 'turn-coordinator', state: { turnRate: 3, slip: 0 } }, answer: 'Turning right at standard rate'
  },
  {
    id: 'ball', short: 'BALL', label: 'The ball',
    title: 'The ball: is the turn coordinated?',
    text: 'The ball in the glass tube should sit in the middle: a coordinated turn. Off to one side means a slip or skid; pilots "step on the ball" (press the rudder pedal on the ball\'s side). Answer ← ball left, → ball right, Enter for centered.',
    example: { type: 'turn-coordinator', state: { turnRate: 0, slip: 0.5 } }, answer: 'Ball to the right'
  },
  {
    id: 'heading', short: 'HDG', label: 'Heading indicator',
    title: 'Heading indicator: which way the nose points',
    text: 'Read the number under the line at the top. The card drops the last zero: 3 = 030, 27 = 270, and N, E, S, W are 360, 090, 180, 270. It is a gyro that drifts, so pilots set it to the magnetic compass and check it about every 15 minutes. Pick it with 1-4.',
    example: { type: 'heading', state: { heading: 270, dgError: 0, headingBug: null } }, answer: '270'
  },
  {
    id: 'vsi', short: 'VSI', label: 'Vertical speed indicator',
    title: 'Vertical speed indicator: climbing or descending, how fast',
    text: 'Zero is at the 9 o\'clock spot. Needle up = climbing, down = descending, in hundreds of feet per minute (5 = 500). It shows the trend at once but takes about 6 to 9 seconds to settle on the exact rate. Pick it with 1-4.',
    example: { type: 'vertical-speed', state: { verticalSpeed: 500 } }, answer: 'Climbing 500 ft/min'
  },
  {
    id: 'which', short: 'WHAT', label: 'What it shows',
    title: 'Six instruments, six jobs',
    text: 'Airspeed, attitude and altimeter sit on the top row; turn coordinator, heading and vertical speed below. Airspeed, altimeter and vertical speed run on air pressure (the pitot-static system); attitude, heading and turn use gyros. Pick what the instrument shows with 1-4.',
    example: null, answer: 'Top: airspeed, attitude, altimeter. Bottom: turn, heading, vertical speed.'
  },
  {
    id: 'scan', short: 'SCAN', label: 'Scan all six',
    title: 'The scan: what is the airplane doing?',
    text: 'Pilots glance from gauge to gauge. The attitude indicator gives the picture; airspeed, altimeter and vertical speed confirm climbing or descending; heading and the turn coordinator confirm turning. Pick the matching description with 1-4.',
    example: null, answer: 'Climbing, turning left'
  }
];
// One plain line on why for the arrow-key readings, shown after a miss (PHAK FAA-H-8083-25C chapter 8).
const WHY = {
  attitude: 'The little airplane is you: above the horizon line is nose up; a tilted horizon is a bank toward the low wing.',
  turn: 'The turn coordinator shows rate and direction: a wing tip on L or R is a standard-rate turn, level is none.',
  ball: 'Centered ball = coordinated; off to one side is a slip or skid: step on the ball.'
};
for (const it of ITEMS) if (WHY[it.id]) it.why = WHY[it.id];
const BY_ID = new Map(ITEMS.map((i) => [i.id, i]));

// ---- shared answer pieces ------------------------------------------------
export const PITCH = ['up', 'level', 'down'];
export const BANK = ['left', 'level', 'right'];
export function describe(pitch, bank, nose = false) {
  const p = nose ? { up: 'Nose up', level: 'Level', down: 'Nose down' }[pitch] : { up: 'Climbing', level: 'Level', down: 'Descending' }[pitch];
  const b = { left: 'turning left', level: 'straight', right: 'turning right' }[bank];
  return `${p}, ${b}`;
}

// 3x3 attitude answer: arrow chords (keys sorted, joined with +) and keypad digits.
export const ATTITUDE_KEYS = [
  { id: 'up-left', keys: ['ArrowLeft+ArrowUp', '7'], pretty: '↑← or 7' },
  { id: 'up-level', keys: ['ArrowUp', '8'], pretty: '↑ or 8' },
  { id: 'up-right', keys: ['ArrowRight+ArrowUp', '9'], pretty: '↑→ or 9' },
  { id: 'level-left', keys: ['ArrowLeft', '4'], pretty: '← or 4' },
  { id: 'level-level', keys: ['Enter', '5'], pretty: 'Enter or 5' },
  { id: 'level-right', keys: ['ArrowRight', '6'], pretty: '→ or 6' },
  { id: 'down-left', keys: ['ArrowDown+ArrowLeft', '1'], pretty: '↓← or 1' },
  { id: 'down-level', keys: ['ArrowDown', '2'], pretty: '↓ or 2' },
  { id: 'down-right', keys: ['ArrowDown+ArrowRight', '3'], pretty: '↓→ or 3' }
];

const threeWay = (left, mid, midKey, right) => [
  { id: 'left', label: left, keys: ['ArrowLeft', 'L'], hint: '← or L' },
  { id: 'none', label: mid, keys: ['Enter', midKey], hint: `Enter or ${midKey}` },
  { id: 'right', label: right, keys: ['ArrowRight', 'R'], hint: '→ or R' }
];

export const fmtKt = (n) => `${n} knots`;
export const fmtFt = (n) => `${n.toLocaleString('en-US')} feet`;
export const fmtHdg = (n) => String(n === 0 ? 360 : n).padStart(3, '0');
export const fmtFpm = (n) => (n > 0 ? `Climbing ${n} ft/min` : n < 0 ? `Descending ${-n} ft/min` : 'Level, 0 ft/min');

// A one-key "pick the reading" prompt: the right value plus three believable misreadings.
function readingPrompt(item, { gauge, value, candidates, fmt, question, detail, rng, same = (a, b) => a === b }) {
  const wrong = [];
  for (const c of shuffle(candidates, rng)) if (!same(c, value) && !wrong.some((w) => same(w, c))) wrong.push(c);
  const values = shuffle([value, ...wrong.slice(0, 3)], rng);
  const solution = values.findIndex((v) => same(v, value));
  return {
    label: item.label, items: [item.id], question, hint: 'Press 1-4.',
    scene: { gauges: [gauge] }, value,
    answer: { type: 'choose', options: values.map((v) => ({ label: fmt(v) })) },
    text: fmt(value), solution,
    why: detail, check: (i) => ({ correct: Number(i) === solution, expected: fmt(value), detail })
  };
}

// ---- prompt makers ---------------------------------------------------------
export const MAKERS = {
  airspeed(item, rng) {
    const value = 5 * ri(rng, 10, 32); // 50-160 knots
    const candidates = [value - 20, value - 10, value + 10, value + 20].filter((v) => v >= 40 && v <= 180);
    return readingPrompt(item, {
      gauge: { type: 'airspeed', state: { airspeed: value } }, value, candidates, fmt: fmtKt, rng,
      question: 'What is the airspeed?', detail: 'Numbers every 20 knots, small marks every 5: count the marks past the last number.'
    });
  },
  altimeter(item, rng, difficulty = 1) {
    const top = difficulty <= 3 ? 50 : 120; // up to 5,000 ft, later 12,000 ft
    const value = 100 * ri(rng, 5, top);
    const th = Math.floor(value / 1000), hu = (value % 1000) / 100;
    const swapped = hu * 1000 + th * 100;
    const candidates = [value + 1000, value - 1000, swapped, value + 200, value - 200].filter((v) => v >= 0 && v <= 15000);
    return readingPrompt(item, {
      gauge: { type: 'altimeter', state: { altitude: value, baro: 29.92 } }, value, candidates, fmt: fmtFt, rng,
      question: 'What is the altitude?', detail: 'Short wide hand = thousands (the last number it passed), long hand = hundreds.'
    });
  },
  heading(item, rng) {
    const value = 10 * ri(rng, 1, 36); // 010-360
    const candidates = [value + 180, value + 30, value - 30, value + 20, value - 20].map((v) => wrap360(v) || 360);
    return readingPrompt(item, {
      gauge: { type: 'heading', state: { heading: value % 360, dgError: 0, headingBug: null } }, value, candidates, fmt: fmtHdg, rng,
      question: 'What is the heading?', detail: 'Read the number under the line at the top and add the zero: 24 = 240.'
    });
  },
  vsi(item, rng) {
    const value = 100 * ri(rng, -15, 15);
    const candidates = [-value, value + 200, value - 200, value + 500, value - 500].filter((v) => Math.abs(v) <= 2000);
    return readingPrompt(item, {
      gauge: { type: 'vertical-speed', state: { verticalSpeed: value } }, value, candidates, fmt: fmtFpm, rng,
      question: 'Climbing or descending, how fast?', detail: 'Zero points left; above it is climbing, below descending; each number is hundreds of feet per minute.'
    });
  },
  arcs(item, rng) {
    const bands = [
      { id: 'white', speed: ri(rng, ASI_MARKS.vs0 + 1, ASI_MARKS.vs1 - 2), label: 'White arc: flaps may be down' },
      { id: 'green', speed: ri(rng, 90, ASI_MARKS.vno - 3), label: 'Green arc: normal operating range' },
      { id: 'yellow', speed: ri(rng, ASI_MARKS.vno + 3, ASI_MARKS.vne - 4), label: 'Yellow arc: caution, smooth air only' },
      { id: 'red', speed: ASI_MARKS.vne, label: 'Red line: never exceed' }
    ];
    const solution = Math.floor(rng() * 4);
    const band = bands[solution];
    return {
      label: item.label, items: [item.id], question: 'Which marking is the needle on?', hint: 'Press 1-4.',
      scene: { gauges: [{ type: 'airspeed', state: { airspeed: band.speed } }] }, band: band.id, speed: band.speed,
      answer: { type: 'choose', options: bands.map((b) => ({ label: b.label })) },
      text: band.label, solution,
      why: 'White = flaps, green = normal, yellow = caution (smooth air only), red line = never exceed.', check: (i) => ({ correct: Number(i) === solution, expected: band.label, detail: 'White = flaps, green = normal, yellow = caution (smooth air only), red line = never exceed.' })
    };
  },
  attitude(item, rng) {
    const pitch = pick(rng, PITCH), bank = pick(rng, BANK);
    const pitchDeg = { up: r(rng, 6, 10), level: 0, down: -r(rng, 5, 8) }[pitch];
    const bankDeg = { left: -r(rng, 15, 30), level: 0, right: r(rng, 15, 30) }[bank];
    const choices = ATTITUDE_KEYS.map((k) => {
      const [p, b] = k.id.split('-');
      return { id: k.id, label: describe(p, b, true), keys: k.keys, hint: k.pretty };
    });
    const id = `${pitch}-${bank}`;
    const right = choices.find((c) => c.id === id);
    return {
      label: item.label, items: [item.id], question: 'What is the airplane doing?', hint: 'Arrow keys (two at once for both) or 1-9.',
      scene: { gauges: [{ type: 'attitude', state: { pitch: pitchDeg, bank: bankDeg } }] }, pitchDeg, bankDeg,
      answer: { type: 'keys', layout: 'grid', choices },
      text: right.label, solution: id, solutionKeys: right.keys,
      check: (c) => ({ correct: c === id, expected: right.label, detail: 'Little airplane above the horizon = nose up; the horizon tilts opposite to the bank, so look at which wing is low.' })
    };
  },
  turn(item, rng) {
    const dir = pick(rng, ['left', 'none', 'right']);
    const rate = { left: -3, none: 0, right: 3 }[dir] + (dir === 'none' ? 0 : r(rng, -0.2, 0.2));
    const choices = threeWay('Turning left, standard rate', 'Not turning', 'N', 'Turning right, standard rate');
    const right = choices.find((c) => c.id === dir);
    return {
      label: item.label, items: [item.id], question: 'Is it turning?', hint: '← left, → right, Enter for not turning.',
      scene: { gauges: [{ type: 'turn-coordinator', state: { turnRate: rate, slip: 0 } }] }, turnRate: rate,
      answer: { type: 'keys', layout: 'row', choices },
      text: right.label, solution: dir, solutionKeys: right.keys,
      check: (c) => ({ correct: c === dir, expected: right.label, detail: 'The low wing tip on the L or R mark = a standard-rate turn that way; wings level = not turning.' })
    };
  },
  ball(item, rng) {
    const side = pick(rng, ['left', 'none', 'right']);
    const slip = { left: -r(rng, 0.4, 0.75), none: 0, right: r(rng, 0.4, 0.75) }[side];
    const choices = threeWay('Ball left', 'Centered', 'C', 'Ball right');
    const right = choices.find((c) => c.id === side);
    return {
      label: item.label, items: [item.id], question: 'Where is the ball?', hint: '← ball left, → ball right, Enter for centered.',
      scene: { gauges: [{ type: 'turn-coordinator', state: { turnRate: pick(rng, [-3, 0, 3]), slip } }] }, slip,
      answer: { type: 'keys', layout: 'row', choices },
      text: right.label, solution: side, solutionKeys: right.keys,
      check: (c) => ({ correct: c === side, expected: right.label, detail: 'Look only at the ball in the glass tube at the bottom, not at the little airplane.' })
    };
  },
  which(item, rng) {
    const all = INSTRUMENTS;
    const target = pick(rng, all);
    const options = shuffle([target, ...shuffle(all.filter((x) => x !== target), rng).slice(0, 3)], rng);
    const solution = options.indexOf(target);
    return {
      label: item.label, items: [item.id], question: 'What does this instrument show?', hint: 'Press 1-4.',
      scene: { gauges: [{ type: target.type, state: target.state(rng) }] }, gaugeType: target.type,
      answer: { type: 'choose', options: options.map((o) => ({ label: o.shows })) },
      text: target.shows, solution,
      why: `That is the ${target.name.toLowerCase()}.`, check: (i) => ({ correct: Number(i) === solution, expected: target.shows, detail: `That is the ${target.name.toLowerCase()}.` })
    };
  },
  scan(item, rng) {
    const pitch = pick(rng, PITCH), bank = pick(rng, BANK);
    const state = scanState(pitch, bank, rng);
    const right = describe(pitch, bank);
    const pool = [];
    for (const p of PITCH) for (const b of BANK) if (p !== pitch || b !== bank) pool.push({ p, b, near: (p === pitch) + (b === bank), k: rng() });
    pool.sort((a, b) => b.near - a.near || a.k - b.k);
    const options = shuffle([right, ...pool.slice(0, 3).map((o) => describe(o.p, o.b))], rng);
    const solution = options.indexOf(right);
    return {
      label: item.label, items: [item.id], question: 'What is the airplane doing?', hint: 'Press 1-4.',
      scene: { six: true, gauges: sixPack(state) }, state,
      answer: { type: 'choose', options: options.map((label) => ({ label })) },
      text: right, solution,
      why: 'Attitude for the picture; vertical speed and altimeter for up or down; turn coordinator and heading for turning.', check: (i) => ({ correct: Number(i) === solution, expected: right, detail: 'Attitude for the picture; vertical speed and altimeter for up or down; turn coordinator and heading for turning.' })
    };
  }
};

// The six, in panel order, with what each shows.
export const INSTRUMENTS = [
  { type: 'airspeed', name: 'Airspeed indicator', shows: 'Speed through the air, in knots', state: (rng) => ({ airspeed: 5 * ri(rng, 14, 24) }) },
  { type: 'attitude', name: 'Attitude indicator', shows: 'Pitch and bank against the horizon', state: (rng) => ({ pitch: r(rng, -4, 6), bank: r(rng, -20, 20) }) },
  { type: 'altimeter', name: 'Altimeter', shows: 'Height above sea level, in feet', state: (rng) => ({ altitude: 100 * ri(rng, 20, 90), baro: 29.92 }) },
  { type: 'turn-coordinator', name: 'Turn coordinator', shows: 'Rate and direction of turn, and the ball', state: (rng) => ({ turnRate: pick(rng, [-3, 0, 3]), slip: 0 }) },
  { type: 'heading', name: 'Heading indicator', shows: 'Which way the nose points (heading)', state: (rng) => ({ heading: 10 * ri(rng, 0, 35), dgError: 0, headingBug: null }) },
  { type: 'vertical-speed', name: 'Vertical speed indicator', shows: 'Rate of climb or descent, in feet per minute', state: (rng) => ({ verticalSpeed: 100 * ri(rng, -8, 8) }) }
];

/** A believable state for a maneuver, so all six gauges agree. */
export function scanState(pitch, bank, rng) {
  const climb = { up: 1, level: 0, down: -1 }[pitch];
  const turn = { left: -1, level: 0, right: 1 }[bank];
  return {
    pitch: climb > 0 ? r(rng, 6, 9) : climb < 0 ? -r(rng, 3, 6) : 0,
    bank: turn * r(rng, 15, 22),
    airspeed: Math.round(climb > 0 ? r(rng, 72, 80) : climb < 0 ? r(rng, 110, 120) : r(rng, 95, 110)),
    verticalSpeed: climb > 0 ? 10 * ri(rng, 50, 80) : climb < 0 ? -10 * ri(rng, 50, 80) : 0,
    altitude: 100 * ri(rng, 20, 80),
    baro: 29.92,
    heading: ri(rng, 0, 359), dgError: 0, headingBug: null,
    turnRate: turn * r(rng, 2.8, 3.2),
    slip: 0
  };
}

/** The classic six: airspeed, attitude, altimeter / turn, heading, vertical speed. */
export function sixPack(state) {
  return INSTRUMENTS.map((g) => ({ type: g.type, state, label: g.name }));
}

export function makePrompt(itemId, rng, difficulty = 1) {
  return MAKERS[itemId](BY_ID.get(itemId), rng, difficulty);
}

const ids = (list) => list.map((i) => i.id);
export const course = {
  id: 'instruments',
  kind: 'visual',
  title: 'Six instruments',
  summary: 'Read the airspeed indicator, attitude indicator, altimeter, turn coordinator, heading indicator and vertical speed indicator at a glance, learn their normal markings, then read all six together.',
  items: ITEMS,
  pools: {
    all: ids(ITEMS),
    read: ['airspeed', 'altimeter', 'heading', 'vsi'],
    picture: ['attitude', 'turn', 'ball', 'arcs', 'which'],
    scan: ['scan']
  },
  startSet: { all: 3, read: 2, picture: 2, scan: 1 },
  levels: [
    { id: 'all', title: 'Everything, in teaching order', pool: 'all', single: true, make: (ctx) => makePrompt(ctx.pick('all').id, ctx.rng, ctx.difficulty) },
    { id: 'read', title: 'Read the numbers', pool: 'read', single: true, make: (ctx) => makePrompt(ctx.pick('read').id, ctx.rng, ctx.difficulty) },
    { id: 'picture', title: 'Pictures, marks and turns', pool: 'picture', single: true, make: (ctx) => makePrompt(ctx.pick('picture').id, ctx.rng, ctx.difficulty) },
    { id: 'scan', title: 'Scan all six', pool: 'scan', single: true, make: (ctx) => makePrompt(ctx.pick('scan').id, ctx.rng, ctx.difficulty) }
  ],
  autoLevel() { return this.levels[0]; },
  itemById: (id) => BY_ID.get(id) || null,
  gridLabel: (item) => ({ big: item.short, small: item.label }),
  intro(itemId) {
    const item = BY_ID.get(itemId);
    const scene = item.example ? { gauges: [item.example] } : { six: true, gauges: sixPack(scanState('up', 'left', () => 0.5)) };
    return { title: item.title, text: item.text, scene, answer: item.answer };
  },
  renderScene(container, scene, opts = {}) {
    renderGauges(container, scene, opts);
  },
  keysLine: '1-4 pick an answer · arrows, Enter or 1-9 where shown · ? shows the answer · Esc pauses',
  sources: [
    { title: 'FAA Pilot\'s Handbook of Aeronautical Knowledge (FAA-H-8083-25B), chapter 8: Flight Instruments', url: 'https://www.faa.gov/sites/faa.gov/files/regulations_policies/handbooks_manuals/aviation/phak/10_phak_ch8.pdf' },
    { title: 'Pilot\'s Handbook of Aeronautical Knowledge, current revision (FAA-H-8083-25C)', url: 'https://www.faa.gov/regulations_policies/handbooks_manuals/aviation/phak' }
  ]
};

export default course;
