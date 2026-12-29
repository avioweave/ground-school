// Pitot-static system: what each instrument uses, the pitot tube, drain hole
// and static port, what blockages do (pitot blocked with the drain open or
// closed, static blocked), the alternate static source, and the preflight and
// taxi checks. Plain-language summaries in our own words of the Pilot's
// Handbook of Aeronautical Knowledge, FAA-H-8083-25C, chapter 8 (Pitot-Static
// Flight Instruments, Blockage of the Pitot-Static System). The instruments
// are the vendored AvioWeave Cockpit gauges; the system picture is SVG.

import { renderGauges } from '../../lib/gauges.js';
import { sceneHtml } from './draw.js';

const shuffle = (rng, list) => { const a = list.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const pick = (rng, list) => list[Math.floor(rng() * list.length)];

// ---------------- facts used by the questions (unit-tested) ----------------
/** Which source each instrument uses (PHAK 25C figure 8-1). */
export const USES = { airspeed: ['pitot', 'static'], altimeter: ['static'], vsi: ['static'] };
/** What each fault does, climbing or descending at a steady true airspeed (PHAK 25C, Blockage of the Pitot-Static System). */
export function symptoms(fault, phase) {
  const up = phase === 'climb';
  switch (fault) {
    case 'pitot-drain-open': return { airspeed: 'zero', altimeter: 'normal', vsi: 'normal' };
    case 'pitot-both': return { airspeed: phase === 'level' ? 'stuck' : up ? 'rises' : 'falls', altimeter: 'normal', vsi: 'normal' };
    case 'static': return { airspeed: phase === 'level' ? 'normal' : up ? 'low' : 'high', altimeter: 'frozen', vsi: 'zero' };
    case 'alternate': return { airspeed: 'high', altimeter: 'high', vsi: 'brief climb' };
    default: throw new Error(fault);
  }
}
export const CAUSES = {
  'pitot-drain-open': 'Pitot blocked, drain open',
  'pitot-both': 'Pitot and drain blocked',
  static: 'Static port blocked',
  none: 'Nothing is wrong'
};
/** Altimeter check on the ground: within 75 feet of field elevation with the current setting. */
export const ALT_CHECK_FT = 75;

// Instrument pictures for a fault while climbing/descending at a steady 80 knots (made-up trainer numbers).
const SPEED = 80;
export function faultGauges(fault, phase) {
  const up = phase === 'climb';
  const vs = up ? 600 : -600;
  let airspeed = SPEED, altitude = up ? 4600 : 3400, verticalSpeed = vs;
  if (fault === 'pitot-drain-open') airspeed = 0;
  if (fault === 'pitot-both') airspeed = up ? 125 : 45;
  if (fault === 'static') { airspeed = up ? 62 : 100; altitude = 3000; verticalSpeed = 0; }
  return { gauges: [
    { type: 'airspeed', state: { airspeed }, label: 'Airspeed indicator' },
    { type: 'altimeter', state: { altitude, baro: 29.92 }, label: 'Altimeter' },
    { type: 'vertical-speed', state: { verticalSpeed }, label: 'Vertical speed indicator' }
  ] };
}

// ---------------- items ----------------
const I = (id, group, short, label, title, text, answer, scene, qs) => ({ id, group, short, label, title, text, answer, scene, qs });
const SYS = (o = {}) => ({ view: 'system', labels: true, ...o });
export const ITEMS = [
  // ---- the parts and what each instrument uses
  I('which-asi', 'parts', 'ASI', 'The airspeed indicator\'s sources', 'Airspeed: pitot AND static',
    'The airspeed indicator is the only instrument connected to the pitot tube. It is also connected to the static port: it compares the pitot pressure with the static pressure, and the difference is your airspeed.',
    'Pitot tube and static port', SYS({ hl: 'asi' }),
    [() => ({ q: 'Which instrument uses both the pitot tube and the static port?', right: 'The airspeed indicator', wrong: ['The altimeter', 'The vertical speed indicator', 'The attitude indicator'], scene: SYS({ labels: false }) }),
      () => ({ q: 'Which instruments does the pitot tube feed?', right: 'Only the airspeed indicator', wrong: ['All three pitot-static instruments', 'The altimeter and the airspeed indicator', 'Only the vertical speed indicator'] })]),
  I('which-static', 'parts', 'STAT', 'Static-only instruments', 'Altimeter and VSI: static only',
    'The altimeter and the vertical speed indicator use only static pressure from the static port. The static line also runs to the airspeed indicator, so a static blockage affects all three.',
    'The altimeter and the vertical speed indicator', SYS({ hl: 'static' }),
    [() => ({ q: 'Which two instruments use only static pressure?', right: 'Altimeter and vertical speed indicator', wrong: ['Airspeed and altimeter', 'Airspeed and vertical speed', 'Attitude and heading indicators'] }),
      () => ({ q: 'A blocked static port affects how many of the pitot-static instruments?', right: 'All three', wrong: ['Only the altimeter', 'Only the airspeed indicator', 'None of them'] })]),
  I('pitot-total', 'parts', 'P+S', 'What the pitot tube measures', 'The pitot tube senses total pressure',
    'Air rams into the open front of the pitot tube. It senses total pressure: dynamic pressure from moving through the air, plus the static pressure that is always there. A wind blowing into it on the ground makes dynamic pressure too.',
    'Total pressure: dynamic plus static', SYS({ hl: 'pitot' }),
    [() => ({ q: 'What pressure does the pitot tube sense?', right: 'Dynamic plus static (total) pressure', wrong: ['Static pressure only', 'Cabin pressure', 'Vacuum from the engine'] }),
      () => ({ q: 'Parked facing into a strong wind, the airspeed indicator may show:', right: 'Some airspeed, though you are still', wrong: ['Zero, always', 'A negative airspeed', 'Your altitude'] })]),
  I('static-port', 'parts', 'PORT', 'The static port', 'The static port: still, outside air pressure',
    'Static ports are small holes on the side of the airplane where the air is undisturbed. They sense the outside air pressure (ambient pressure), which falls as you climb.',
    'Outside (ambient) air pressure, on the side of the fuselage', SYS({ hl: 'static' }),
    [() => ({ q: 'What does the static port sense?', right: 'The outside (ambient) air pressure', wrong: ['Ram air pressure', 'Engine oil pressure', 'Fuel pressure'] }),
      () => ({ q: 'Where are static ports placed?', right: 'Where the air is undisturbed, on the side', wrong: ['On the front of the propeller hub', 'Inside the engine cowling', 'On the top of the wing'] })]),
  I('preflight', 'parts', 'PRE', 'Preflight check', 'Preflight: cover off, holes clear',
    'Bugs, dirt and water can block the openings. On the preflight, remove the pitot tube cover and check that the pitot opening, its drain hole and the static ports are all clear.',
    'Cover off; pitot opening, drain hole and static ports clear', SYS({ hl: 'drain' }),
    [() => ({ q: 'On the preflight inspection, what do you check on the pitot-static system?', right: 'Cover off and every opening clear', wrong: ['Only that the pitot tube is warm', 'The static line\'s fluid level', 'Nothing; it is sealed'] }),
      () => ({ q: 'What is the small hole at the back of the pitot tube for?', right: 'It drains water out of the system', wrong: ['It is the static port', 'It feeds the altimeter', 'It cools the pitot heater'], scene: SYS({ hl: 'drain', labels: false }) })]),
  I('pitot-heat', 'parts', 'HEAT', 'Pitot heat', 'Pitot heat stops ice in the pitot tube',
    'Flying in visible moisture can ice up the pitot tube. Airplanes that have pitot heat use it then; the flight manual says how.',
    'Use pitot heat in visible moisture (follow the flight manual)', SYS({ hl: 'pitot' }),
    [() => ({ q: 'When is pitot heat used?', right: 'In visible moisture, where ice can form', wrong: ['Only on hot days', 'Only on the ground', 'Never in flight'] })]),
  // ---- blockages
  I('pitot-drain-open', 'block', 'ASI0', 'Pitot blocked, drain open', 'Pitot blocked, drain open: airspeed drops to zero',
    'If ice blocks the pitot opening but the drain hole stays open, the air in the line leaks out until it matches outside pressure. The airspeed indicator sees no difference and quickly drops to zero. The altimeter and VSI still work.',
    'Airspeed drops to zero; altimeter and VSI are fine', SYS({ block: ['pitot'], hl: 'asi' }), 'fault'),
  I('pitot-both', 'block', 'ASI≈', 'Pitot and drain blocked', 'Pitot and drain blocked: airspeed acts like an altimeter',
    'If the pitot opening and the drain hole are both blocked, the pressure in the line is trapped. Speed changes no longer show; but as you climb the airspeed reads higher, and as you descend it reads lower, because the static side changes.',
    'Climb: airspeed reads high. Descend: low. Speed changes don\'t show.', SYS({ block: ['pitot', 'drain'], hl: 'asi' }), 'fault'),
  I('static-blocked', 'block', 'FRZ', 'Static port blocked', 'Static blocked: altimeter frozen, VSI on zero',
    'If the static port is blocked, the trapped pressure freezes the altimeter at the altitude where it happened, and the vertical speed indicator stays on zero. The airspeed indicator keeps working but is wrong.',
    'Altimeter frozen, VSI stays at zero, airspeed wrong', SYS({ block: ['static'], hl: 'altimeter' }), 'fault'),
  I('static-asi', 'block', 'ASI±', 'Static blocked: airspeed', 'Static blocked: airspeed low above, high below',
    'With the static port blocked, the airspeed indicator reads LOWER than true when you are above the altitude where it blocked (the trapped pressure is too high), and HIGHER than true when you are below it.',
    'Above the blockage altitude: low. Below it: high.', SYS({ block: ['static'], hl: 'asi' }),
    [(rng) => { const up = rng() < 0.5; return { q: `The static port blocked at 3,000 feet. You are now ${up ? 'climbing above' : 'descending below'} 3,000 feet at a steady speed. The airspeed indicator reads:`, right: up ? 'Lower than your real airspeed' : 'Higher than your real airspeed', wrong: ['Lower than your real airspeed', 'Higher than your real airspeed', 'Exactly right', 'Zero'] }; }]),
  I('break-vsi', 'block', 'VSI✗', 'No alternate static', 'Last resort: break the VSI glass',
    'If the static port is blocked and there is no alternate static source, breaking the vertical speed indicator\'s glass lets cabin air into the static system. The VSI is then lost; it is chosen because it matters least of the three.',
    'Break the vertical speed indicator\'s glass (it is lost)', SYS({ block: ['static'], hl: 'vsi' }),
    [() => ({ q: 'Static port blocked, no alternate static source. Which instrument\'s glass can you break to let air in?', right: 'The vertical speed indicator', wrong: ['The altimeter', 'The airspeed indicator', 'The magnetic compass'] }),
      () => ({ q: 'Why is the vertical speed indicator the one whose glass you break?', right: 'It matters least of the three', wrong: ['It is the cheapest to fix', 'It has no glass', 'It feeds the pitot tube'] })]),
  // ---- the alternate static source
  I('alt-where', 'alt', 'ALTS', 'Alternate static source', 'Alternate static: air from inside the cabin',
    'Some airplanes have an alternate static source, a valve inside the cabin. If the static port is blocked, open it and the instruments take static pressure from the cabin instead.',
    'A valve in the cabin; static pressure from inside', SYS({ hl: 'alt', altOpen: true }),
    [() => ({ q: 'The static port ices over. What does opening the alternate static source do?', right: 'Feeds the instruments cabin air pressure', wrong: ['Heats the pitot tube', 'Clears the drain hole', 'Switches to a backup altimeter'] }),
      () => ({ q: 'Where is the alternate static source usually found?', right: 'Inside the cabin', wrong: ['On the wingtip', 'In front of the propeller', 'Inside the pitot tube'] })]),
  I('alt-effects', 'alt', 'HIGH', 'Alternate static readings', 'On alternate static: altimeter and airspeed read high',
    'Air flowing around the fuselage lowers the cabin pressure below the outside pressure. On alternate static the altimeter reads a little higher than actual, the airspeed reads higher than actual, and the VSI shows a brief climb, then settles.',
    'Altimeter a bit high, airspeed high, VSI a brief climb', SYS({ hl: 'alt', altOpen: true }),
    [() => ({ q: 'You open the alternate static source in level flight. What does the altimeter do?', right: 'Reads a little higher than actual', wrong: ['Reads a little lower than actual', 'Freezes', 'Drops to zero'] }),
      () => ({ q: 'On alternate static, the airspeed indicator reads:', right: 'Higher than actual', wrong: ['Lower than actual', 'Zero', 'Exactly right'] }),
      () => ({ q: 'Right after you open the alternate static in level flight, the VSI shows:', right: 'A brief climb, then settles', wrong: ['A steady descent', 'Nothing at all', 'A steady climb'] }),
      () => ({ q: 'Why is cabin air pressure lower than the outside static pressure?', right: 'Air flowing around the fuselage', wrong: ['The heater warms it', 'The engine pumps it out', 'The doors leak'] })]),
  I('alt-poh', 'alt', 'POH', 'Alternate static corrections', 'Check the flight manual for corrections',
    'How much the readings change on alternate static depends on the airplane. The flight manual (AFM or POH) gives the corrections.',
    'The flight manual gives the corrections', SYS({ hl: 'alt', altOpen: true }),
    [() => ({ q: 'Where do you find how far off the instruments read on alternate static?', right: 'The airplane\'s flight manual', wrong: ['The sectional chart', 'The compass correction card', 'The airport diagram'] })]),
  // ---- checks
  I('asi-zero', 'checks', 'ZERO', 'Airspeed before takeoff', 'Before takeoff the airspeed reads zero',
    'Parked, the airspeed indicator should read zero (a strong headwind can make it read a little). On the takeoff roll, check that it comes alive and rises at a normal rate.',
    'Zero parked; rising normally on the takeoff roll', { gauges: [{ type: 'airspeed', state: { airspeed: 0 }, label: 'Airspeed indicator' }] },
    [() => ({ q: 'Early in the takeoff roll the airspeed is still at zero. What does that suggest?', right: 'The pitot tube may be blocked', wrong: ['The static port is blocked', 'The altimeter is set wrong', 'It is normal; keep going'] })]),
  I('alt-check', 'checks', '75ft', 'Altimeter check', 'Altimeter check: within 75 feet',
    'Before flight, set the altimeter to the current local altimeter setting. It should then show the field elevation. If it is off by more than 75 feet, have it checked by a repair station.',
    'Within 75 feet of field elevation, with the current setting', { gauges: [{ type: 'altimeter', state: { altitude: 1050, baro: 30.12 }, label: 'Altimeter' }] },
    [() => ({ q: 'With the current altimeter setting dialed in on the ground, how far from field elevation may the altimeter read?', right: '75 feet', wrong: ['10 feet', '200 feet', '500 feet'] })]),
  I('vsi-lag', 'checks', 'LAG', 'Vertical speed lag', 'The VSI shows the trend now, the rate in 6-9 seconds',
    'The vertical speed indicator shows the trend at once (needle up or down) but takes about 6 to 9 seconds to settle on the exact rate, because air seeps through a calibrated leak. Rough handling and turbulence make the lag longer.',
    'Trend at once; the steady rate after about 6 to 9 seconds', { gauges: [{ type: 'vertical-speed', state: { verticalSpeed: 500 }, label: 'Vertical speed indicator' }] },
    [() => ({ q: 'You raise the nose and hold it. About how long until the VSI shows the steady rate of climb?', right: '6 to 9 seconds', wrong: ['At once', '30 to 60 seconds', 'Several minutes'] }),
      () => ({ q: 'Which part of the VSI makes it lag behind the real rate?', right: 'A calibrated leak', wrong: ['The pitot tube', 'The drain hole', 'A gyroscope'] })])
];

export const MISS = {
  'which-asi': 'Only the airspeed indicator uses the pitot tube; it also uses static pressure.',
  'which-static': 'The altimeter and VSI use static only; a static blockage affects all three instruments.',
  'pitot-total': 'The pitot tube senses total pressure: dynamic plus static. Wind into it shows as airspeed.',
  'static-port': 'Static ports sense the outside air pressure where the air is undisturbed, on the side.',
  preflight: 'Preflight: pitot cover off; pitot opening, drain hole and static ports clear.',
  'pitot-heat': 'Use pitot heat in visible moisture, where ice can block the tube; follow the flight manual.',
  'pitot-drain-open': 'Pitot blocked, drain open: the airspeed drops to zero. The altimeter and VSI still work.',
  'pitot-both': 'Pitot and drain blocked: airspeed reads higher as you climb, lower as you descend.',
  'static-blocked': 'Static blocked: altimeter frozen, VSI at zero, airspeed wrong.',
  'static-asi': 'Static blocked: airspeed reads low above the blockage altitude and high below it.',
  'break-vsi': 'No alternate static: break the VSI glass to let cabin air in; the VSI is lost.',
  'alt-where': 'The alternate static source is a valve in the cabin; it feeds cabin air pressure.',
  'alt-effects': 'Alternate static (lower cabin pressure): altimeter a bit high, airspeed high, VSI a brief climb.',
  'alt-poh': 'The airplane\'s flight manual (AFM/POH) gives the alternate static corrections.',
  'asi-zero': 'No airspeed on the takeoff roll suggests a blocked pitot tube; it should rise at a normal rate.',
  'alt-check': 'With the current setting, the altimeter should read within 75 feet of field elevation.',
  'vsi-lag': 'The VSI shows the trend at once and settles on the rate in about 6 to 9 seconds (calibrated leak).'
};

const BY_ID = new Map(ITEMS.map((i) => [i.id, i]));
const TOPIC = { parts: 'Pitot and static', block: 'Blockages', alt: 'Alternate static', checks: 'Checks' };
const FAULT_OF = { 'pitot-drain-open': 'pitot-drain-open', 'pitot-both': 'pitot-both', 'static-blocked': 'static' };

function choose(item, { q, right, wrong, scene = null, detail }, rng) {
  const opts = shuffle(rng, [right, ...shuffle(rng, [...new Set(wrong)].filter((w) => w !== right)).slice(0, 3)]);
  const ans = opts.indexOf(right);
  return {
    label: item.label, items: [item.id], question: q, hint: `Press 1-${opts.length}.`, scene,
    answer: { type: 'choose', options: opts.map((o) => ({ label: o })) }, text: right, solution: ans,
    why: detail || MISS[item.id], check: (i) => ({ correct: Number(i) === ans, expected: right, detail: detail || MISS[item.id] })
  };
}

function faultPrompt(item, rng) {
  const fault = FAULT_OF[item.id];
  const r = rng();
  if (r < 0.55) {
    const phase = pick(rng, ['climb', 'descend']);
    return choose(item, { q: `You ${phase === 'climb' ? 'climb' : 'descend'} at a steady ${SPEED} knots, about 600 feet per minute. The instruments show this. What is the likely cause?`,
      right: CAUSES[fault], wrong: Object.values(CAUSES), scene: faultGauges(fault, phase) }, rng);
  }
  if (fault === 'pitot-drain-open') {
    return choose(item, { q: 'Ice closes the pitot opening; the drain hole stays open. What does the airspeed indicator do?', right: 'Drops to zero', wrong: ['Freezes where it is', 'Reads higher as you climb', 'Keeps working normally'] }, rng);
  }
  if (fault === 'pitot-both') {
    return r < 0.8
      ? choose(item, { q: 'The pitot opening and drain hole both ice over. You climb at a steady speed. The airspeed indicator:', right: 'Reads higher and higher', wrong: ['Reads lower and lower', 'Drops to zero', 'Stays exactly right'] }, rng)
      : choose(item, { q: 'Pitot opening and drain both blocked, level flight. You add power and speed up. The airspeed indicator:', right: 'Does not change', wrong: ['Rises normally', 'Drops to zero', 'Reads lower'] }, rng);
  }
  return r < 0.8
    ? choose(item, { q: 'The static port is blocked. What does the altimeter do?', right: 'Freezes at the altitude where it blocked', wrong: ['Reads zero', 'Keeps working normally', 'Reads higher as you speed up'] }, rng)
    : choose(item, { q: 'The static port is blocked. What does the vertical speed indicator show?', right: 'Zero, whatever you do', wrong: ['A steady climb', 'The airspeed', 'It works normally'] }, rng);
}

export function makePrompt(itemId, rng) {
  const item = BY_ID.get(itemId);
  if (!item) throw new Error('unknown item ' + itemId);
  const p = item.qs === 'fault' ? faultPrompt(item, rng) : choose(item, pick(rng, item.qs)(rng), rng);
  p.topic = TOPIC[item.group];
  return p;
}

const GROUP_IDS = Object.keys(TOPIC);
const POOLS = Object.fromEntries(GROUP_IDS.map((g) => [g, ITEMS.filter((i) => i.group === g).map((i) => i.id)]));

export const course = {
  id: 'pitotstatic',
  kind: 'visual',
  title: 'Pitot-static system',
  summary: 'What the pitot tube and static port feed, what a blocked pitot tube or static port does to the airspeed indicator, altimeter and vertical speed indicator, the alternate static source, and the checks before flight. Instruments drawn live; a study aid in plain words.',
  items: ITEMS,
  pools: { ...POOLS, all: ITEMS.map((i) => i.id) },
  startSet: { parts: 2, block: 2, alt: 2, checks: 2 },
  levels: GROUP_IDS.map((g) => ({ id: g, title: TOPIC[g], pool: g, single: true, make: (ctx) => makePrompt(ctx.pick(g).id, ctx.rng) })),
  autoLevel(cards, rng) { return this.levels[Math.floor(rng() * this.levels.length)]; },
  itemById: (id) => BY_ID.get(id) || null,
  gridLabel: (item) => ({ big: item.short, small: item.label }),
  intro(itemId) { const i = BY_ID.get(itemId); return { title: i.title, text: i.text, scene: i.scene, answer: i.answer }; },
  renderScene(container, scene, { size = 280, thumb = false } = {}) {
    container.innerHTML = '';
    if (!scene) return;
    if (scene.gauges) {
      const n = scene.gauges.length;
      const avail = Math.max(110, ((container.clientWidth || 3 * size) - 16 * (n - 1)) / n);
      renderGauges(container, scene, { size: Math.round(Math.min(n > 1 ? 118 : size * 0.8, avail, 200)) });
      return;
    }
    container.innerHTML = sceneHtml(scene, thumb ? Math.min(size, 140) : Math.round(size * 1.15));
  },
  keysLine: 'Choices: 1-4 · ?: show the answer · Esc: pause',
  sources: [
    { title: "Pilot's Handbook of Aeronautical Knowledge, FAA-H-8083-25C, Chapter 8 Flight Instruments: Pitot-Static Flight Instruments (impact and static pressure chambers, alternate static source, altimeter, VSI, airspeed indicator, instrument checks) and Blockage of the Pitot-Static System. The B revision teaches the same.", url: 'https://www.faa.gov/regulations_policies/handbooks_manuals/aviation/phak' }
  ]
};

export default course;
