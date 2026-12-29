// Magnetic compass: reading the card, variation and deviation, the
// correction card and the true -> magnetic -> compass chain, and the
// northern-hemisphere turning and acceleration errors (UNOS, ANDS).
// Plain-language summaries in our own words of the Pilot's Handbook of
// Aeronautical Knowledge, FAA-H-8083-25C, chapter 8 (Magnetic Compass,
// Magnetic Compass Induced Errors, Heading Indicator). The compass is the
// vendored AvioWeave Cockpit gauge, drawn live; the other pictures are SVG.

import { sceneHtml, paintCompass } from './draw.js';
import { DEFAULT_DEVIATION } from '../../../vendor/avioweave-cockpit/src/nav.js';

const shuffle = (rng, list) => { const a = list.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const pick = (rng, list) => list[Math.floor(rng() * list.length)];
const ri = (rng, lo, hi) => lo + Math.floor(rng() * (hi - lo + 1));
export const wrap360 = (d) => { const x = ((Math.round(d) % 360) + 360) % 360; return x === 0 ? 360 : x; };
export const fmt = (d) => String(wrap360(d)).padStart(3, '0');

// ---------------- facts used by the questions (unit-tested) ----------------
/** True course -> magnetic course: "east is least, west is best" (PHAK 25C: 180 true, 10 W -> 190 magnetic). */
export const magnetic = (tc, v, dir) => wrap360(tc + (dir === 'W' ? v : -v));
/** Magnetic course -> compass course with the card's deviation (PHAK 25C: 190 - 2 = 188). */
export const compassCourse = (mc, dev) => wrap360(mc + dev);
/** The correction card the gauge draws: magnetic heading -> what to steer. */
export const CARD = DEFAULT_DEVIATION;
export const steerFor = (mh) => wrap360(mh + CARD[mh]);
/** PHAK 25C rule of thumb for turning errors: 15 degrees plus half the latitude. */
export const turnLead = (lat) => 15 + lat / 2;
/** Acceleration error on east/west headings, northern hemisphere: ANDS. */
export const accelSwing = (change) => (change === 'up' ? 'Toward north' : 'Toward south');

// ---------------- items ----------------
const I = (id, group, short, label, title, text, answer, scene, qs) => ({ id, group, short, label, title, text, answer, scene, qs });
const G = (heading, showCard = false) => ({ view: 'gauge', heading, showCard });
export const ITEMS = [
  // ---- reading the compass
  I('read-card', 'card', 'READ', 'Reading a heading', 'Read the number behind the line',
    'The compass card floats in a bowl. Read the heading behind the vertical lubber line. The card shows N, E, S, W and a number every 30 degrees with the last zero dropped: 3 = 030, 33 = 330. Small marks are every 5 degrees.',
    '030', G(30), 'read'),
  I('card-back', 'card', '3←N', 'The card seen from behind', 'The numbers seem to run backward',
    'You look at the back of the card. The card holds still while the airplane turns around it, so flying north, 3 (030) shows to the LEFT of N and 33 (330) to the right. Read under the line; do not steer toward the number.',
    'Flying north, 030 is left of N and 330 right of it', { view: 'backward' },
    [() => ({ q: 'Flying north, on which side of the line do you see 3 (030) on the compass card?', right: 'To the left of N', wrong: ['To the right of N', 'Directly under N', 'It is not shown'] }),
      () => ({ q: 'Why do the numbers on the compass card seem to run backward?', right: 'You see the card from behind', wrong: ['The compass is installed upside down', 'Magnetic dip turns the card', 'It shows true, not magnetic, headings'] })]),
  I('no-power', 'card', 'BKUP', 'Needs no power', 'The compass needs no power',
    'Two small magnets on a float, sealed in a bowl of fluid like kerosene: the compass needs no electricity or vacuum, so it still works when everything else fails. It is required for VFR and IFR flight.',
    'It works with no electrical or vacuum power', G(270),
    [() => ({ q: 'The electrical system and the vacuum pump both fail. Which direction instrument still works?', right: 'The magnetic compass', wrong: ['The heading indicator', 'The turn coordinator', 'The GPS map'] }),
      () => ({ q: 'What fills the compass bowl around the magnets and float?', right: 'A clear fluid like kerosene', wrong: ['Air only', 'Water', 'A vacuum'] })]),
  I('steady', 'card', 'STDY', 'When the compass reads right', 'Only right in straight, steady flight',
    'The compass card tilts in turns and when the speed changes, so it reads correctly only in straight, level flight at a steady speed. That is also when you set the heading indicator to it.',
    'In straight, level flight at a steady speed', G(120),
    [() => ({ q: 'When does the magnetic compass read correctly?', right: 'In straight, level flight at a steady speed', wrong: ['In any coordinated turn', 'Only while climbing', 'Only on the ground'] })]),
  I('set-hi', 'card', '15m', 'Setting the heading indicator', 'Set the heading indicator to the compass',
    'The heading indicator drifts, so check it against the compass about every 15 minutes and reset it in straight, level flight at a steady speed. If the card swings in rough air, use the average of the swings.',
    'About every 15 minutes; use the average of the swings', G(300),
    [() => ({ q: 'About how often should you check the heading indicator against the compass?', right: 'About every 15 minutes', wrong: ['Once, before takeoff', 'Every 2 hours', 'Only after a turn of 180°'] }),
      () => ({ q: 'In light chop the compass card swings back and forth. What do you set the heading indicator to?', right: 'The average of the swings', wrong: ['The highest reading', 'The lowest reading', 'Wait until you land'] })]),
  // ---- variation and deviation
  I('variation', 'var', 'VAR', 'Variation', 'Variation: true north vs magnetic north',
    'Charts use true north, but the compass points to magnetic north, which is far from the geographic pole. The angle between them is variation. It depends only on where you are, not on your heading. Lines of equal variation are isogonic lines; on the agonic line it is zero.',
    'The angle between true and magnetic north; it changes with location', { view: 'north', dir: 'W', deg: 10 },
    [() => ({ q: 'What is magnetic variation?', right: 'The angle between true and magnetic north', wrong: ['Error from the airplane\'s own magnetism', 'Error during turns', 'Error when the speed changes'] }),
      () => ({ q: 'You turn from heading 090 to heading 270. What happens to the variation?', right: 'Nothing; it depends only on location', wrong: ['It reverses its sign', 'It doubles', 'It becomes zero'] }),
      () => ({ q: 'On the agonic line, how much variation is there?', right: 'None', wrong: ['10° east', '10° west', 'It changes with your heading'], scene: { view: 'isogonic', labels: false } })]),
  I('east-west', 'var', 'E−W+', 'True to magnetic', 'East is least, west is best',
    'To turn a true course into a magnetic course, subtract east variation and add west variation: "east is least, west is best". With 10° west, true 180 becomes magnetic 190; with 14° east, true 180 becomes magnetic 166.',
    'True 180, 10° W -> magnetic 190', { view: 'north', dir: 'E', deg: 14 }, 'mc'),
  I('deviation', 'var', 'DEV', 'Deviation', 'Deviation: the airplane\'s own magnetism',
    'Electric current, magnetized parts and radios in the airplane bend the compass too. That error is deviation. Unlike variation, it changes with the airplane\'s heading, not its location. A maintenance technician "swings" the compass to reduce it and writes what is left on the correction card.',
    'The airplane\'s magnetism; changes with heading', G(60, true),
    [() => ({ q: 'What causes compass deviation?', right: 'The airplane\'s own magnetic fields', wrong: ['The distance between the poles', 'Turning and speed changes', 'Fluid in the compass bowl'] }),
      () => ({ q: 'Deviation changes with:', right: 'The airplane\'s heading', wrong: ['Where on Earth you are', 'The time of day', 'Your altitude'] }),
      () => ({ q: 'Who adjusts the compass and fills in the correction card?', right: 'A maintenance technician', wrong: ['The pilot, before each flight', 'Air traffic control', 'Anyone at a compass rose'] })]),
  I('dev-card', 'var', 'CARD', 'The correction card', 'The correction card: FOR this, STEER that',
    'The card near the compass lists, for each magnetic heading you want (FOR), the compass heading to fly (STEER). Between the listed headings, estimate. Note whether it was made with the radios on.',
    'FOR 120, STEER 118', G(120, true), 'card'),
  I('chain', 'var', 'T→C', 'True to compass', 'True, then magnetic, then compass',
    'Work in order from the true course on the chart: plus or minus variation gives the magnetic course; plus or minus deviation from the card gives the compass course. True 180, 10° W: magnetic 190; deviation −2: compass 188.',
    'True 180 + 10 W = magnetic 190; − 2 = compass 188', { view: 'chain', tc: 180, v: 10, dir: 'W', dev: -2 }, 'chain'),
  // ---- compass errors (northern hemisphere)
  I('turn-north', 'errors', 'UN', 'Turning to north', 'Turning to north: undershoot (stop early)',
    'In the northern hemisphere, magnetic dip makes the card lead in a turn to north, so stop the turn before the compass reaches the heading. Rule of thumb: 15° plus half your latitude. At 40° north: roll out 35° early. Memory aid UNOS: Undershoot North, Overshoot South.',
    'Roll out early: 15° plus half the latitude before north', { view: 'turn', to: 'N', lead: 35 }, 'turn:N'),
  I('turn-south', 'errors', 'OS', 'Turning to south', 'Turning to south: overshoot (let it pass)',
    'Turning to south, the card lags, so let the compass pass the heading before you stop the turn, by the same 15° plus half the latitude. At 30° north: 30° past. UNOS: Undershoot North, Overshoot South.',
    'Let it pass: 15° plus half the latitude past south', { view: 'turn', to: 'S', lead: 30 }, 'turn:S'),
  I('lag-lead', 'errors', 'LAG', 'Starting a turn', 'From north it lags; from south it leads',
    'Starting a turn from a northerly heading, the compass lags behind the turn. Starting a turn from a southerly heading, it leads the turn. On east and west headings the turning error is small.',
    'From north: lags. From south: leads.', G(360),
    [(rng) => { const n = rng() < 0.5; return { q: `You start a turn from a heading of ${n ? 'north' : 'south'}. What does the compass do?`, right: n ? 'It lags behind the turn' : 'It leads the turn', wrong: ['It lags behind the turn', 'It leads the turn', 'It shows the turn exactly', 'It spins freely'] }; }]),
  I('accel', 'errors', 'ANDS', 'Acceleration error', 'Speeding up: north. Slowing down: south (ANDS)',
    'On an east or west heading, speeding up makes the compass show a turn toward north, and slowing down a turn toward south. Memory aid ANDS: Accelerate North, Decelerate South. On north and south headings this error is small.',
    'Accelerate: toward north. Decelerate: toward south.', { view: 'accel', heading: 'E', change: 'up' }, 'accel'),
  I('accel-hdg', 'errors', 'E/W', 'Where acceleration error shows', 'Acceleration error: east and west headings',
    'Acceleration error shows on easterly and westerly headings. Turning errors are largest when turning to or from north and south.',
    'Acceleration error: east and west headings', { view: 'accel', heading: 'W', change: 'down' },
    [() => ({ q: 'On which headings does acceleration error show most?', right: 'East and west', wrong: ['North and south', 'Only north', 'All headings equally'] }),
      () => ({ q: 'Turning errors are largest when turning toward or away from:', right: 'North and south', wrong: ['East and west', 'Only east', 'Any heading equally'] })]),
  I('dip', 'errors', 'DIP', 'Magnetic dip', 'Magnetic dip causes the errors',
    'Near the poles the Earth\'s magnetic field points down into the ground (dip). The float is weighted to stay level, but when it tilts in turns and speed changes, dip pulls it: those are the turning and acceleration errors. They grow near the poles, and very close to a magnetic pole the compass is unusable.',
    'Dip causes turning and acceleration errors; they grow near the poles', G(180),
    [() => ({ q: 'What causes the compass\'s turning and acceleration errors?', right: 'Magnetic dip', wrong: ['Variation', 'Deviation', 'Air in the bowl'] }),
      () => ({ q: 'As you fly closer to a magnetic pole, the compass errors:', right: 'Grow larger', wrong: ['Get smaller', 'Stay the same', 'Reverse direction'] })])
];

export const MISS = {
  'read-card': 'Read the number behind the lubber line; the card drops the last zero (3 = 030).',
  'card-back': 'You see the card from behind: flying north, 3 (030) is left of N and 33 (330) right.',
  'no-power': 'Magnets on a float in fluid like kerosene: no electric or vacuum power needed.',
  steady: 'The compass reads right only in straight, level flight at a steady speed.',
  'set-hi': 'Check the heading indicator about every 15 minutes; set it to the average of the swings.',
  variation: 'Variation = angle between true and magnetic north; it changes with location, not heading.',
  'east-west': 'True to magnetic: subtract east variation, add west. East is least, west is best.',
  deviation: 'Deviation comes from the airplane\'s own magnetism and changes with heading. Technicians fill the card.',
  'dev-card': 'Find the magnetic heading in the FOR row; fly the number under it in the STEER row.',
  chain: 'True ± variation = magnetic; magnetic ± deviation = compass. West adds, east subtracts.',
  'turn-north': 'Turning to north: roll out early by 15° plus half the latitude (UNOS: Undershoot North).',
  'turn-south': 'Turning to south: let it pass by 15° plus half the latitude (UNOS: Overshoot South).',
  'lag-lead': 'From a northerly heading the compass lags the turn; from a southerly heading it leads.',
  accel: 'East or west heading: speeding up swings it toward north, slowing toward south (ANDS).',
  'accel-hdg': 'Acceleration error shows on east and west headings; turning error on north and south.',
  dip: 'Magnetic dip causes turning and acceleration errors; they grow near the poles.'
};

const BY_ID = new Map(ITEMS.map((i) => [i.id, i]));
const TOPIC = { card: 'The compass card', var: 'Correcting headings', errors: 'Compass errors' };

// ---------------- prompts ----------------
function choose(item, { q, right, wrong, scene = null, detail }, rng) {
  const opts = shuffle(rng, [right, ...shuffle(rng, [...new Set(wrong)].filter((w) => w !== right)).slice(0, 3)]);
  const ans = opts.indexOf(right);
  return {
    label: item.label, items: [item.id], question: q, hint: `Press 1-${opts.length}.`, scene,
    answer: { type: 'choose', options: opts.map((o) => ({ label: o })) }, text: right, solution: ans,
    why: detail || MISS[item.id], check: (i) => ({ correct: Number(i) === ans, expected: right, detail: detail || MISS[item.id] })
  };
}
const nums = (list) => list.map(fmt);

const SPECIAL = {
  read(item, rng) {
    const h = ri(rng, 1, 72) * 5;
    // the classic misread is the mirror image (030 vs 330), then 10 and 20 off
    const right = fmt(h);
    const wrong = nums([360 - h, h + 10, h - 10, h + 20, h - 20]).filter((w) => w !== right);
    return choose(item, { q: 'What heading does the magnetic compass show?', right, wrong: wrong.slice(0, 1).concat(shuffle(rng, wrong.slice(1))), scene: G(h) }, rng);
  },
  mc(item, rng) {
    for (;;) {
      const tc = ri(rng, 2, 70) * 5, v = ri(rng, 3, 18), dir = rng() < 0.5 ? 'E' : 'W';
      const right = magnetic(tc, v, dir);
      const opp = magnetic(tc, v, dir === 'E' ? 'W' : 'E');
      const wrong = [opp, right + (dir === 'W' ? v : -v), opp + (dir === 'W' ? -v : v)];
      const all = nums([right, ...wrong]);
      if (new Set(all).size < 4 || all.includes(fmt(tc))) continue;
      return choose(item, { q: `True course ${fmt(tc)}, variation ${v}° ${dir === 'E' ? 'east' : 'west'}. What is the magnetic course?`, right: all[0], wrong: all.slice(1) }, rng);
    }
  },
  card(item, rng) {
    const mh = pick(rng, Object.keys(CARD).map(Number).filter((h) => h % 90 !== 0 && CARD[h] !== 0));
    const d = CARD[mh];
    const all = nums([mh + d, mh - d, mh + 2 * d, mh - 2 * d]);
    return choose(item, { q: `Use the correction card under the compass. To fly magnetic ${fmt(mh)}, what do you steer?`, right: all[0], wrong: all.slice(1), scene: G(mh, true) }, rng);
  },
  chain(item, rng) {
    for (;;) {
      const tc = ri(rng, 2, 70) * 5, v = ri(rng, 3, 15), dir = rng() < 0.5 ? 'E' : 'W', dev = pick(rng, [-4, -3, -2, 2, 3, 4]);
      const mc = magnetic(tc, v, dir), right = compassCourse(mc, dev);
      const mcWrong = magnetic(tc, v, dir === 'E' ? 'W' : 'E');
      const all = nums([right, compassCourse(mc, -dev), compassCourse(mcWrong, dev), compassCourse(mcWrong, -dev)]);
      if (new Set(all).size < 4 || all.includes(fmt(tc)) || all.includes(fmt(mc))) continue;
      return choose(item, { q: `True course ${fmt(tc)}, variation ${v}° ${dir === 'E' ? 'east' : 'west'}, deviation ${dev > 0 ? '+' : '−'}${Math.abs(dev)}°. What compass course do you fly?`, right: all[0], wrong: all.slice(1) }, rng);
    }
  },
  turn(item, to, rng) {
    if (rng() < 0.3) {
      return choose(item, { q: 'Which memory aid fits compass turning errors in the northern hemisphere?', right: 'UNOS: undershoot north, overshoot south',
        wrong: ['UNOS: overshoot north, undershoot south', 'ANDS: undershoot north, overshoot south', 'No error: stop on the heading'] }, rng);
    }
    const lat = pick(rng, [36, 40, 44, 48]);
    const lead = turnLead(lat);
    const word = to === 'N' ? 'north' : 'south';
    const before = (n) => `When it reads ${n}° before ${to}`, past = (n) => `When it reads ${n}° past ${to}`;
    const right = to === 'N' ? before(lead) : past(lead);
    const wrong = to === 'N' ? [past(lead), `Exactly as it reads ${to}`, before(lat)] : [before(lead), `Exactly as it reads ${to}`, past(lat)];
    return choose(item, { q: `At ${lat}° north latitude you turn to a heading of ${word}. By the handbook's rule of thumb, when do you stop the turn?`, right, wrong }, rng);
  },
  accel(item, rng) {
    const heading = rng() < 0.5 ? 'E' : 'W', change = rng() < 0.5 ? 'up' : 'down';
    return choose(item, { q: `Heading ${heading === 'E' ? 'east' : 'west'}, you ${change === 'up' ? 'add power and speed up' : 'reduce power and slow down'}. Which way does the compass show a turn?`,
      right: accelSwing(change), wrong: ['Toward north', 'Toward south', 'No change at all', 'Toward east'], scene: { view: 'accel', heading, change, labels: false } }, rng);
  }
};

export function makePrompt(itemId, rng) {
  const item = BY_ID.get(itemId);
  if (!item) throw new Error('unknown item ' + itemId);
  let p;
  if (typeof item.qs === 'string') {
    const [k, arg] = item.qs.split(':');
    p = arg ? SPECIAL[k](item, arg, rng) : SPECIAL[k](item, rng);
  } else p = choose(item, pick(rng, item.qs)(rng), rng);
  p.topic = TOPIC[item.group];
  return p;
}

const GROUP_IDS = Object.keys(TOPIC);
const POOLS = Object.fromEntries(GROUP_IDS.map((g) => [g, ITEMS.filter((i) => i.group === g).map((i) => i.id)]));

export const course = {
  id: 'compass',
  kind: 'visual',
  title: 'Magnetic compass',
  summary: 'Reading the magnetic compass, variation and deviation, the correction card, true to magnetic to compass headings, and the turning and acceleration errors in the northern hemisphere. The compass is drawn live; a study aid in plain words.',
  items: ITEMS,
  pools: { ...POOLS, all: ITEMS.map((i) => i.id) },
  startSet: { card: 2, var: 2, errors: 2 },
  levels: GROUP_IDS.map((g) => ({ id: g, title: TOPIC[g], pool: g, single: true, make: (ctx) => makePrompt(ctx.pick(g).id, ctx.rng) })),
  autoLevel(cards, rng) { return this.levels[Math.floor(rng() * this.levels.length)]; },
  itemById: (id) => BY_ID.get(id) || null,
  gridLabel: (item) => ({ big: item.short, small: item.label }),
  intro(itemId) { const i = BY_ID.get(itemId); return { title: i.title, text: i.text, scene: i.scene, answer: i.answer }; },
  renderScene(container, scene, { size = 280, thumb = false } = {}) {
    container.innerHTML = '';
    if (!scene) return;
    const px = thumb ? Math.min(size, 140) : Math.round(size * 1.15);
    if (scene.view === 'gauge') {
      const c = document.createElement('canvas');
      c.setAttribute('role', 'img');
      c.setAttribute('aria-label', scene.showCard ? 'A magnetic compass with its correction card' : 'A magnetic compass');
      container.append(c);
      paintCompass(c, scene, px);
      return;
    }
    container.innerHTML = sceneHtml(scene, px);
  },
  keysLine: 'Choices: 1-4 · ?: show the answer · Esc: pause',
  sources: [
    { title: "Pilot's Handbook of Aeronautical Knowledge, FAA-H-8083-25C, Chapter 8 Flight Instruments: Magnetic Compass, Magnetic Compass Induced Errors (variation, deviation, compass correction card, dip errors, northerly and southerly turning errors, acceleration error and ANDS, oscillation error) and the heading indicator. The B revision teaches the same.", url: 'https://www.faa.gov/regulations_policies/handbooks_manuals/aviation/phak' }
  ]
};

export default course;
