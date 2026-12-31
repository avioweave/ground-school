// Engine & aircraft systems: carburetor vs fuel injection icing, dual magneto
// ignition, fixed-pitch vs constant-speed propellers, fuel system basics
// (gravity-feed vs fuel-pump, vapor lock, the primer) and electrical system
// basics (battery, alternator, bus bar, ammeter). Plain-language summaries of
// PHAK FAA-H-8083-25C chapter 7 Aircraft Systems, in our own words. A study
// aid, not a substitute for the AFM/POH of the aircraft you fly.

import { sceneHtml } from './draw.js';

const shuffle = (rng, list) => { const a = list.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const pick = (rng, list) => list[Math.floor(rng() * list.length)];
const uniq = (a) => [...new Set(a)];

// ---------------- items ----------------
const I = (id, short, label, group, title, text, answer, scene) => ({ id, short, label, group, title, text, answer, scene });
export const ITEMS = [
  // induction: carburetor icing, carb heat, fuel injection (PHAK ch. 7, "Induction Systems")
  I('carbicing', 'CARB', 'Carburetor icing', 'induction', 'Carburetor icing',
    'Fuel vaporizing and air expanding in the venturi drop the carburetor\u2019s temperature sharply, enough to form ice even on a mild day. It is most likely below 70\u00b0F (21\u00b0C) with humidity above 80%, but can occur up to 100\u00b0F (38\u00b0C) with humidity as low as 50%.',
    'A sharp temperature drop in the venturi, even on a warm, humid day', { carb: true, icing: true, label: 'Carburetor icing' }),
  I('carbheat', 'HEAT', 'Carburetor heat', 'induction', 'Carburetor heat',
    'Carburetor heat routes unfiltered air, warmed by the exhaust, into the carburetor to melt or prevent ice. Because hot air is less dense, using it causes a drop in engine power \u2013 a trade a pilot accepts to clear or avoid ice.',
    'Warm, unfiltered air from the exhaust; it reduces power', { carb: true, heat: true, label: 'Carburetor heat' }),
  I('fuelinject', 'INJ', 'Fuel injection', 'induction', 'Fuel injection vs. the carburetor',
    'Fuel injection sprays fuel directly at or into each cylinder instead of mixing it in a venturi, so it is less prone to the evaporative icing that affects carburetors (impact icing of the air intake can still occur in either system). Trade-offs: a hot engine can be harder to start, and ground operation on a hot day is more prone to vapor lock.',
    'Less evaporative icing, but harder hot starts and more vapor lock risk', { inject: true, label: 'Fuel injection' }),
  // ignition (PHAK ch. 7, "Ignition System")
  I('magneto', 'MAG', 'Dual magneto ignition', 'ignition', 'Dual magnetos: two independent ignition systems',
    'A magneto makes its own spark using a permanent magnet, completely independent of the aircraft\u2019s electrical system. Most aircraft carry two magnetos, each firing one of two spark plugs per cylinder, so one magneto or plug failing still leaves the engine running (with a small power loss).',
    'Each magneto makes its own spark, independent of the electrical system', { magneto: true, label: 'Dual magnetos' }),
  I('ignitionswitch', 'SW', 'Ignition switch & mag check', 'ignition', 'The ignition switch and the magneto check',
    'The ignition switch has five positions: OFF, R, L, BOTH and START. During runup, switching from BOTH to each single magneto should show only a small, allowed rpm drop; a dead-cut to zero, or a drop beyond the AFM/POH limit, means do not fly until it is fixed.',
    'OFF \u00b7 R \u00b7 L \u00b7 BOTH \u00b7 START; a small rpm drop on each single magneto is normal', { ignswitch: true, hl: 'BOTH', label: 'Ignition switch' }),
  // propeller (PHAK ch. 7, "Propeller")
  I('fixedprop', 'FIX', 'Fixed-pitch propeller', 'prop', 'Fixed-pitch propeller',
    'A fixed-pitch propeller has its blade angle set by the manufacturer and cannot be changed. One lever, the throttle, controls power, and engine/propeller rpm is shown on the tachometer; rpm rises and falls with airspeed and power.',
    'One control (throttle); rpm shown on the tachometer', { prop: true, kind: 'fixed', label: 'Fixed-pitch propeller' }),
  I('constspeedprop', 'CSU', 'Constant-speed propeller', 'prop', 'Constant-speed propeller',
    'A governor automatically changes the blade angle in flight to hold the rpm you selected, despite changing airspeed or load, as long as the blades stay within the high and low pitch stops. It converts a high share of engine power into thrust across a wide range of conditions.',
    'A governor holds the selected rpm by changing blade angle', { prop: true, kind: 'const', label: 'Constant-speed propeller' }),
  I('propcontrols', 'CTL', 'Two propeller controls', 'prop', 'Constant-speed: two controls',
    'A constant-speed installation has two controls: the throttle, which sets power and is read on the manifold pressure gauge (MAP), and the propeller control, which sets the rpm the governor holds, read on the tachometer.',
    'Throttle sets power (MAP); propeller control sets rpm', { prop: true, kind: 'const', label: 'Propeller controls' }),
  // fuel system (PHAK ch. 7, "Fuel Systems")
  I('gravityfeed', 'GRAV', 'Gravity-feed fuel system', 'fuel', 'Gravity-feed fuel system',
    'On a high-wing airplane the fuel tanks sit in the wings above the carburetor, so gravity alone can carry fuel down to the engine. No fuel pump is needed to make this work.',
    'High wing, tanks above the engine: gravity does the work', { fuel: true, kind: 'gravity', label: 'Gravity-feed fuel system' }),
  I('fuelpump', 'PUMP', 'Fuel-pump system', 'fuel', 'Fuel-pump system',
    'When the tanks cannot be above the engine (for example, a low-wing airplane), a fuel pump lifts the fuel to the engine. These aircraft carry two pumps: an engine-driven main pump, and an electrically driven auxiliary (boost) pump, switched on in the flight deck, that backs it up for starting or if the main pump fails.',
    'Low wing: an engine-driven pump plus an electric auxiliary (boost) pump', { fuel: true, kind: 'pump', label: 'Fuel-pump system' }),
  I('vaporlock', 'VAP', 'Vapor lock', 'fuel', 'Vapor lock',
    'Vapor lock is fuel vaporizing in the lines (bubbles instead of liquid fuel), which can make an engine hard to restart. It is more likely on a hot day during ground operations, is a known risk with fuel injection, and can also follow running a tank completely dry, which lets air into the system.',
    'Fuel vaporizes in the lines, often on a hot day; hard to restart', { vapor: true, label: 'Vapor lock' }),
  I('fuelprimer', 'PRIME', 'Fuel primer', 'fuel', 'The fuel primer',
    'The primer draws fuel from the tank and sends it straight into the cylinders to help a cold engine start, when there is not enough heat yet to vaporize fuel in the carburetor. Lock the primer knob in place when not using it, or it can vibrate loose in flight and over-richen the mixture.',
    'Sends fuel straight to the cylinders for a cold start; lock it when not in use', { primer: true, label: 'The fuel primer' }),
  // electrical (PHAK ch. 7, "Electrical System")
  I('electrical', 'ELEC', 'Electrical system basics', 'electrical', 'Electrical system basics',
    'Most light aircraft run 14- or 28-volt DC. The alternator (or generator) charges the battery and powers the bus bar, which feeds the loads (lights, radios, the electric fuel pump, instruments). A battery switch and a separate alternator switch let the pilot isolate either one if it fails.',
    'Alternator charges the battery through a bus bar that feeds the loads', { electrical: true, focus: 'overview', label: 'Electrical system' }),
  I('ammeter', 'AMM', 'Ammeter & loadmeter', 'electrical', 'Reading the ammeter',
    'An ammeter is centered on zero: a plus reading means the battery is being charged, a minus reading means more current is being drawn from the battery than is being replaced. A loadmeter instead starts at zero and shows the percentage of the alternator\u2019s capacity being used.',
    'Plus: battery charging. Minus: battery supplying more than it gets back', { electrical: true, focus: 'ammeter', label: 'Ammeter' })
];

// One short line shown after a miss (<= 110 characters; intro texts are too long for a miss screen).
export const MISS = {
  carbicing: 'Carb icing: a sharp venturi temperature drop can form ice even on a mild, humid day.',
  carbheat: 'Carb heat is warm, unfiltered air from the exhaust; it melts ice but reduces power.',
  fuelinject: 'Fuel injection resists evaporative icing better, but risks hot starts and vapor lock.',
  magneto: 'Each magneto makes its own spark, independent of the aircraft electrical system.',
  ignitionswitch: 'OFF \u00b7 R \u00b7 L \u00b7 BOTH \u00b7 START. A small rpm drop on one magneto during runup is normal.',
  fixedprop: 'Fixed-pitch: one control (throttle); rpm rises and falls with airspeed and power.',
  constspeedprop: 'Constant-speed: a governor changes blade angle to hold the selected rpm.',
  propcontrols: 'Throttle sets power (read on MAP); the propeller control sets rpm (tachometer).',
  gravityfeed: 'Gravity-feed: high-wing tanks sit above the engine, so gravity feeds the fuel.',
  fuelpump: 'Fuel-pump system: an engine-driven pump plus an electric auxiliary (boost) pump.',
  vaporlock: 'Vapor lock: fuel vaporizes in the lines, often on a hot day; hard to restart.',
  fuelprimer: 'The primer sends fuel straight to the cylinders for a cold start; lock it when unused.',
  electrical: 'The alternator charges the battery through a bus bar that feeds the electrical loads.',
  ammeter: 'Ammeter: plus is charging, minus is drawing more than the alternator replaces.'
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

const INDUCTION = {
  carbicing: (item, rng) => pick(rng, [
    () => choose(item, { q: 'What causes carburetor icing?', right: 'A sharp temperature drop in the venturi',
      wrong: ['Overheated exhaust gases', 'Too lean a mixture', 'Low oil pressure'], scene: { carb: true, icing: true } }, rng),
    () => choose(item, { q: 'A warm, humid afternoon: can carburetor ice still form?', right: 'Yes \u2013 even up to 100\u00b0F with 50% humidity',
      wrong: ['No, only below freezing outside air', 'No, only above 10,000 feet', 'No, only at night'] }, rng),
    () => choose(item, { q: 'Carburetor icing is most likely when outside air is below 70\u00b0F and humidity is above:', right: '80 percent',
      wrong: ['20 percent', '40 percent', '95 percent'] }, rng)
  ])(),
  carbheat: (item, rng) => pick(rng, [
    () => choose(item, { q: 'What is carburetor heat, and what does using it cost you?', right: 'Warm, unfiltered air; it reduces power',
      wrong: ['Cooled, filtered air; it increases power', 'Pure oxygen; no cost', 'A fuel additive; it richens the mixture'], scene: { carb: true, heat: true } }, rng),
    () => choose(item, { q: 'Why does carburetor heat reduce engine power?', right: 'Hot air is less dense, so there is less oxygen for combustion',
      wrong: ['It shuts off one magneto', 'It leans the mixture automatically', 'It reduces manifold pressure directly by design'] }, rng)
  ])(),
  fuelinject: (item, rng) => pick(rng, [
    () => choose(item, { q: 'Compared with a float carburetor, fuel injection is:', right: 'Less prone to evaporative icing',
      wrong: ['Completely immune to all icing', 'More prone to evaporative icing', 'Unaffected by vapor lock'], scene: { inject: true } }, rng),
    () => choose(item, { q: 'A known disadvantage of fuel injection is:', right: 'Vapor lock during ground operations on a hot day',
      wrong: ['Carburetor venturi icing', 'A need for carburetor heat', 'Needing two magnetos'] }, rng),
    () => choose(item, { q: 'Where does a fuel-injection system put the fuel?', right: 'Sprayed directly at or into each cylinder',
      wrong: ['Mixed with air in a venturi first', 'Pooled in a float chamber', 'Added only at the fuel tank'], scene: { inject: true } }, rng)
  ])()
};

const IGNITION = {
  magneto: (item, rng) => pick(rng, [
    () => choose(item, { q: 'A magneto makes its spark using:', right: 'A permanent magnet, independent of the aircraft electrical system',
      wrong: ['The aircraft battery', 'The alternator', 'Engine oil pressure'], scene: { magneto: true } }, rng),
    () => choose(item, { q: 'Why do most aircraft carry two magnetos and two spark plugs per cylinder?', right: 'Reliability: one can fail and the engine still runs',
      wrong: ['To double the engine\u2019s rpm', 'To charge the battery faster', 'Only to pass a cold start more easily'] }, rng),
    () => choose(item, { q: 'If one magneto fails in flight, the engine will:', right: 'Keep running, with a slight loss of power',
      wrong: ['Stop immediately', 'Run faster', 'Switch automatically to the battery for spark'] }, rng)
  ])(),
  ignitionswitch: (item, rng) => pick(rng, [
    () => choose(item, { q: 'List the five ignition switch positions in order.', right: 'OFF, R, L, BOTH, START',
      wrong: ['OFF, BOTH, L, R, START', 'START, OFF, L, R, BOTH', 'OFF, L, R, START, BOTH'], scene: { ignswitch: true, hl: 'BOTH' } }, rng),
    () => choose(item, { q: 'During runup you switch from BOTH to L and the rpm drop is within limits. What does this show?', right: 'The ignition system is operating normally',
      wrong: ['The left magneto has failed', 'The engine is about to quit', 'Carburetor ice is forming'], scene: { ignswitch: true, hl: 'L' } }, rng),
    () => choose(item, { q: 'Switching to one magneto during the check drops rpm beyond the AFM/POH limit. What should you do?', right: 'Do not fly until the cause is found and fixed',
      wrong: ['Fly, but avoid high power settings', 'Switch to START instead and try again', 'Ignore it if the engine runs smoothly'] }, rng)
  ])()
};

const PROP = {
  fixedprop: (item, rng) => pick(rng, [
    () => choose(item, { q: 'On a fixed-pitch propeller, the blade angle:', right: 'Is set by the manufacturer and cannot change',
      wrong: ['Is adjusted by a governor in flight', 'Is adjusted by the pilot on the ground before each flight', 'Changes automatically with altitude'], scene: { prop: true, kind: 'fixed' } }, rng),
    () => choose(item, { q: 'With a fixed-pitch propeller, what controls power, and what instrument shows engine speed?', right: 'The throttle; the tachometer',
      wrong: ['The propeller control; manifold pressure gauge', 'The mixture; the airspeed indicator', 'The carburetor heat; the altimeter'] }, rng)
  ])(),
  constspeedprop: (item, rng) => pick(rng, [
    () => choose(item, { q: 'What keeps a constant-speed propeller\u2019s rpm steady as airspeed changes?', right: 'A governor that changes the blade angle',
      wrong: ['The pilot resetting the throttle continuously', 'A fixed blade angle', 'The magneto switch position'], scene: { prop: true, kind: 'const' } }, rng),
    () => choose(item, { q: 'The main advantage of a constant-speed propeller is:', right: 'It converts more engine power into thrust across varied conditions',
      wrong: ['It needs no governor', 'It never experiences overspeed', 'It removes the need for a tachometer'] }, rng)
  ])(),
  propcontrols: (item, rng) => pick(rng, [
    () => choose(item, { q: 'On a constant-speed propeller airplane, the throttle controls:', right: 'Power, shown on the manifold pressure gauge',
      wrong: ['RPM, shown on the tachometer', 'Mixture, shown on the EGT', 'Carburetor heat only'], scene: { prop: true, kind: 'const' } }, rng),
    () => choose(item, { q: 'On a constant-speed propeller airplane, the propeller control sets:', right: 'The rpm the governor will hold',
      wrong: ['Manifold pressure directly', 'The fuel-air mixture', 'Carburetor heat'] }, rng)
  ])()
};

const FUEL = {
  gravityfeed: (item, rng) => pick(rng, [
    () => choose(item, { q: 'A high-wing airplane with its tanks above the carburetor typically uses:', right: 'A gravity-feed fuel system',
      wrong: ['Only an electric boost pump', 'A hydraulic fuel system', 'A turbocharged fuel system'], scene: { fuel: true, kind: 'gravity' } }, rng),
    () => choose(item, { q: 'Why does a gravity-feed system not need a fuel pump to work?', right: 'The tanks sit above the engine, so gravity moves the fuel down',
      wrong: ['The engine draws a vacuum on the tanks', 'The fuel is pressurized at the factory', 'It always has a backup electric pump instead'] }, rng)
  ])(),
  fuelpump: (item, rng) => pick(rng, [
    () => choose(item, { q: 'A low-wing airplane, with tanks below the engine, needs:', right: 'A fuel-pump system',
      wrong: ['A gravity-feed system only', 'No fuel delivery system', 'Carburetor heat instead of a pump'], scene: { fuel: true, kind: 'pump' } }, rng),
    () => choose(item, { q: 'A fuel-pump aircraft normally carries which two pumps?', right: 'An engine-driven main pump and an electric auxiliary (boost) pump',
      wrong: ['Two engine-driven pumps and no electric pump', 'One hand-operated pump only', 'A vacuum pump and a hydraulic pump'] }, rng),
    () => choose(item, { q: 'What is the electric auxiliary fuel pump used for?', right: 'Engine starting, and backup if the engine-driven pump fails',
      wrong: ['Only for filling the tanks on the ground', 'Cooling the engine', 'Charging the battery'] }, rng)
  ])(),
  vaporlock: (item, rng) => pick(rng, [
    () => choose(item, { q: 'What is vapor lock?', right: 'Fuel vaporizing in the lines, blocking the flow of liquid fuel',
      wrong: ['Ice forming in the fuel tank vent', 'A stuck fuel selector valve', 'A clogged air filter'], scene: { vapor: true } }, rng),
    () => choose(item, { q: 'Vapor lock is most likely to happen:', right: 'On a hot day, especially during ground operations',
      wrong: ['On a cold winter morning', 'Only above 10,000 feet', 'Only with a full fuel load'] }, rng),
    () => choose(item, { q: 'Running a fuel tank completely dry in flight risks:', right: 'Letting air into the system and causing vapor lock',
      wrong: ['Improving fuel balance automatically', 'Cooling the remaining fuel', 'Nothing, as long as you switch tanks right away'] }, rng)
  ])(),
  fuelprimer: (item, rng) => pick(rng, [
    () => choose(item, { q: 'What does the fuel primer do?', right: 'Sends fuel straight to the cylinders to help a cold start',
      wrong: ['Filters water out of the fuel', 'Balances fuel between the tanks', 'Warms the carburetor'], scene: { primer: true } }, rng),
    () => choose(item, { q: 'Why must the primer knob be locked when not in use?', right: 'A loose knob can vibrate out and over-richen the mixture',
      wrong: ['It could drain the battery', 'It could trigger the stall warning', 'It has no effect either way'] }, rng)
  ])()
};

const ELECTRICAL = {
  electrical: (item, rng) => pick(rng, [
    () => choose(item, { q: 'What charges the battery and feeds the bus bar in flight?', right: 'The alternator (or generator)',
      wrong: ['The starter motor', 'The magnetos', 'The vacuum pump'], scene: { electrical: true, focus: 'overview' } }, rng),
    () => choose(item, { q: 'What is the bus bar\u2019s job?', right: 'A common connection point that distributes power to the electrical loads',
      wrong: ['Storing backup electrical charge', 'Generating the aircraft\u2019s spark', 'Cooling the alternator'] }, rng),
    () => choose(item, { q: 'Why does an aircraft have a separate alternator switch as well as a battery switch?', right: 'So the pilot can isolate the alternator alone if it fails',
      wrong: ['To start the engine faster', 'To control the magnetos', 'It has no real function'] }, rng)
  ])(),
  ammeter: (item, rng) => pick(rng, [
    () => choose(item, { q: 'The ammeter needle reads on the plus side. What does that mean?', right: 'The battery is being charged',
      wrong: ['The battery is being drained', 'The alternator has failed', 'The magnetos are out of sync'], scene: { electrical: true, focus: 'ammeter' } }, rng),
    () => choose(item, { q: 'The ammeter needle reads on the minus side. What does that mean?', right: 'More current is being drawn than is being replaced',
      wrong: ['The battery is fully charged', 'The alternator is overcharging', 'The engine has stopped'] }, rng),
    () => choose(item, { q: 'A loadmeter, unlike an ammeter, is scaled to show:', right: 'The percentage of the alternator\u2019s capacity in use',
      wrong: ['Only a plus or minus charge direction', 'Engine rpm', 'Fuel flow'] }, rng)
  ])()
};

export function makePrompt(itemId, rng) {
  const item = BY_ID.get(itemId);
  if (!item) throw new Error('unknown item ' + itemId);
  if (item.group === 'induction') return INDUCTION[itemId](item, rng);
  if (item.group === 'ignition') return IGNITION[itemId](item, rng);
  if (item.group === 'prop') return PROP[itemId](item, rng);
  if (item.group === 'fuel') return FUEL[itemId](item, rng);
  return ELECTRICAL[itemId](item, rng);
}

const GROUP_IDS = ['induction', 'ignition', 'prop', 'fuel', 'electrical'];
const POOLS = Object.fromEntries(GROUP_IDS.map((g) => [g, ITEMS.filter((i) => i.group === g).map((i) => i.id)]));

export const course = {
  id: 'systems',
  kind: 'visual',
  title: 'Engine & aircraft systems',
  summary: 'The engine and aircraft systems a student pilot needs: carburetor vs. fuel injection and carburetor icing, dual magneto ignition, fixed-pitch vs. constant-speed propellers, the fuel system (gravity-feed vs. fuel-pump, vapor lock, the primer) and electrical system basics (alternator, battery, bus bar, ammeter). A study aid in plain words.',
  items: ITEMS,
  pools: { ...POOLS, all: ITEMS.map((i) => i.id) },
  startSet: { induction: 2, ignition: 2, prop: 2, fuel: 2, electrical: 2 },
  levels: [
    { id: 'induction', title: 'Induction systems', pool: 'induction', single: true, make: (ctx) => makePrompt(ctx.pick('induction').id, ctx.rng) },
    { id: 'ignition', title: 'Ignition: dual magnetos', pool: 'ignition', single: true, make: (ctx) => makePrompt(ctx.pick('ignition').id, ctx.rng) },
    { id: 'prop', title: 'Propellers', pool: 'prop', single: true, make: (ctx) => makePrompt(ctx.pick('prop').id, ctx.rng) },
    { id: 'fuel', title: 'Fuel system', pool: 'fuel', single: true, make: (ctx) => makePrompt(ctx.pick('fuel').id, ctx.rng) },
    { id: 'electrical', title: 'Electrical system', pool: 'electrical', single: true, make: (ctx) => makePrompt(ctx.pick('electrical').id, ctx.rng) }
  ],
  autoLevel(cards, rng) { return this.levels[Math.floor(rng() * this.levels.length)]; },
  itemById: (id) => BY_ID.get(id) || null,
  gridLabel: (item) => ({ big: item.short, small: item.label }),
  intro(itemId) { const it = BY_ID.get(itemId); return { title: it.title, text: it.text, scene: it.scene, answer: it.answer }; },
  renderScene(container, scene, { size = 280, thumb = false } = {}) {
    container.innerHTML = '';
    if (!scene) return;
    container.innerHTML = sceneHtml(scene, thumb ? Math.min(size, 140) : Math.round(size * 1.15));
  },
  keysLine: 'Choices: 1-4 \u00b7 ?: show the answer \u00b7 Esc: pause',
  sources: [
    { title: "Pilot's Handbook of Aeronautical Knowledge, FAA-H-8083-25C (2023), Chapter 7 Aircraft Systems: Powerplant and Propeller (Fixed-Pitch Propeller, Adjustable-Pitch Propeller), Induction Systems (Carburetor Systems, Carburetor Icing, Carburetor Heat, Fuel Injection Systems), Ignition System (dual magnetos, ignition switch positions and the magneto check), Fuel Systems (Gravity-Feed System, Fuel-Pump System, Fuel Primer, running a tank dry and vapor lock), Electrical System (alternator/generator, battery, bus bar, ammeter, loadmeter, voltage regulator)", url: 'https://www.faa.gov/regulations_policies/handbooks_manuals/aviation/phak/chapter-7-aircraft-systems' }
  ]
};

export default course;
