// Flying a standard saucer: a MADE-UP bonus course (Saucer Academy). The preflight walkaround, hovering without
// wobbling the cows below, tilting to move, the right-angle turn (and the apology afterward), landing on the pad with
// the legs down, parking quietly behind the barn, and fuel. Everything here is invented for fun, from "The Saucer
// Operator's Handbook (made up)": none of it is real flying.
//
// Every picture is the AvioWeave Hangar's Doily saucer rendered live in 3D (src/lib/saucer3d.js), with the Saucer
// Academy alien (AvioWeave People) in the pilot seat once it has loaded. The facts the questions use (16 rim lights,
// 3 legs, the light patterns, the trim ring colors) come from the model itself, so the pictures and the answers agree.

import { mountSaucer, saucerThumb } from '../../lib/saucer3d.js';

const shuffle = (rng, list) => { const a = list.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const pick = (rng, list) => list[Math.floor(rng() * list.length)];

// ---------------- the saucer's own numbers (match the vendored Doily; unit-tested against it)
export const SAUCER = { rimLights: 16, legs: 3, hoverM: 2.2, trimM: 1, tiltMax: 12, across: 11 };

// ---------------- scenes (plain JSON for src/lib/saucer3d.js)
const S = (view, state, extra = {}) => ({ saucer: { view, state, ...extra } });
const FIELD = { ground: true };
// A figure slot sits at the TOP level of a scene (beside `saucer`), where the page looks for it: the delivered
// picture replaces the 3D drawing on that intro card (src/figures.js showsFigure).
export const SCENES = {
  lights: S('rim', { lights: 'all-on', ringSpin: 0 }, { hl: ['pods'], pad: true, alt: 'The saucer on its pad, every rim light lit' }),
  lightsQ: S('rim', { lights: 'all-on', ringSpin: 0 }, { pad: true, alt: 'The saucer on its pad, rim lights lit' }),
  dome: S('dome', { lights: 'pulse' }, { hl: ['dome'], pad: true, alt: 'Close up of the saucer\'s clear dome, the pilot inside' }),
  domeQ: S('dome', { lights: 'pulse' }, { pad: true, alt: 'Close up of the saucer\'s dome' }),
  rampDown: S('low', { ramp: 1, lights: 'pulse' }, { hl: ['ramp'], pad: true, alt: 'The saucer on its pad with the boarding ramp down' }),
  rampDownQ: S('low', { ramp: 1, lights: 'pulse' }, { pad: true, alt: 'The saucer on its pad' }),
  lift: S('quarter', { lights: 'pulse' }, { loop: 'lift', pad: true, alt: 'The saucer rising straight up off its pad' }),
  liftQ: S('quarter', { hover: 0, lights: 'pulse' }, { pad: true, alt: 'The saucer resting on its pad' }),
  bob: S('side', { lights: 'pulse' }, { loop: 'bob', ...FIELD, alt: 'The saucer hovering, bobbing gently' }),
  trimUp: S('below', { hover: 1, trim: 1, lights: 'pulse' }, { hl: ['trim'], ...FIELD, alt: 'The saucer hovering with its trim ring glowing' }),
  trimUpQ: S('below', { hover: 1, trim: 1, lights: 'pulse' }, { ...FIELD, alt: 'The saucer hovering, seen from below' }),
  trimDownQ: S('below', { hover: 1, trim: -1, lights: 'pulse' }, { ...FIELD, alt: 'The saucer hovering, seen from below' }),
  cows: S('wide', { hover: 1, trim: 1, lights: 'pulse' }, { cows: [{ at: [-3, 3], yaw: 40 }, { at: [6, -2], yaw: -70 }, { at: [2, 9], yaw: 160 }], alt: 'The saucer hovering high and steady over three calm cows' }),
  cowsQ: S('wide', { hover: 1, trim: -1, beam: 1, lights: 'distress' }, { cows: [{ at: [-3, 3], yaw: 40 }, { at: [6, -2], yaw: -70 }, { at: [2, 9], yaw: 160 }], t: 0.1, alt: 'The saucer low over three cows, beam on, lights flashing' }),
  slide: S('side', { lights: 'chase' }, { loop: 'slide', ...FIELD, arrows: [{ from: [0, 9.6, 3], to: [0, 9.6, -5] }], alt: 'The saucer leaning forward and sliding that way' }),
  tiltRightQ: S('rear', { hover: 1, move: { x: 1, z: 0 }, lights: 'chase' }, { ...FIELD, t: 0.1, alt: 'The saucer hovering, seen from behind' }),
  tiltLeftQ: S('rear', { hover: 1, move: { x: -1, z: 0 }, lights: 'chase' }, { ...FIELD, t: 0.1, alt: 'The saucer hovering, seen from behind' }),
  level: S('side', { hover: 1, move: { x: 0, z: 0 }, lights: 'pulse' }, { ...FIELD, alt: 'The saucer hovering level' }),
  corner: S('map', { lights: 'chase' }, { loop: 'corner', ...FIELD, arrows: [{ from: [0, 0.3, 14], to: [0, 0.3, -4], noHead: true, color: '#ffd25a' }, { from: [0, 0.3, -4], to: [18, 0.3, -4], color: '#ffd25a' }], alt: 'From high above: the saucer flies ahead, stops, and goes off square to the right' }),
  guests: { ...S('dome', { hover: 1, lights: 'greeting' }, { guests: 4, ...FIELD, zoom: 1.35, alt: 'The saucer with four guests aboard' }), figure: 'saucer-apology' },
  legsDown: S('low', { hover: 1, legs: 1, lights: 'all-on' }, { hl: ['legs'], pad: true, alt: 'The saucer hovering over its pad, all three legs down' }),
  legsUpQ: S('low', { hover: 1, legs: 0, lights: 'all-on' }, { pad: true, alt: 'The saucer hovering low over its pad' }),
  pad: S('quarter', { lights: 'all-on' }, { loop: 'land', pad: true, alt: 'The saucer settling onto the middle of its round pad, every light lit' }),
  padQ: S('wide', { lights: 'all-on', hover: 1, trim: 1 }, { at: [-6, 7], zoom: 1.2, follow: false, pad: true, alt: 'The saucer hovering near a round pad' }),
  barn: S('farm', { lights: 'off', ringSpin: 0 }, { at: [20, 15], night: true, barn: { at: [8, 4] }, ...FIELD, alt: 'At night: the saucer parked behind a barn, lights off' }),
  barnQ: S('farm', { hover: 1, lights: 'chase' }, { at: [10, -16], night: true, barn: { at: [8, 4] }, ...FIELD, alt: 'A saucer arriving at a farm at night' }),
  starlight: { ...S('side', { lights: 'pulse' }, { night: true, pad: true, alt: 'The saucer on its pad on a clear, starry night' }), figure: 'saucer-starlight' },
  clearNight: S('side', { hover: 1, lights: 'pulse' }, { night: true, ...FIELD, alt: 'The saucer hovering on a clear night' }),
};

// ---------------- items
const I = (id, group, short, label, title, text, answer, scene, qs) => ({ id, group, short, label, title, text, answer, scene, qs });
export const ITEMS = [
  // ---- the preflight walkaround
  I('rim-lights', 'walkaround', '16', 'Count the rim lights', 'Walkaround: count the rim lights',
    'Walk once round the saucer and count the light pods on the rim: a standard saucer has 16. Test them all together; every one should glow. A dark pod gets a new bulb before you fly (it is very hard to change one in the air).',
    '16 rim lights, all glowing', SCENES.lights,
    [() => ({ q: 'On the walkaround, how many rim lights should you count?', right: String(SAUCER.rimLights), wrong: ['12', '8', '24'], scene: SCENES.lightsQ }),
      () => ({ q: 'You test the rim lights and one pod stays dark. What now?', right: 'Fix it on the ground before you fly', wrong: ['Fly anyway; nobody counts', 'Paint it to match', 'Fly with the lights off'] })]),
  I('polish-dome', 'walkaround', 'DOME', 'Polish the dome', 'Walkaround: polish the dome',
    'The clear dome is your only window. Give it a polish on every walkaround, so you can see out, and so everyone below can see your friendly wave. Smudges on the dome have been mistaken for whole new planets.',
    'Polish it so you can see out (and be seen waving)', SCENES.dome,
    [() => ({ q: 'Why does the dome get a polish on every walkaround?', right: 'So the pilot can see out', wrong: ['To make the saucer faster', 'To make the saucer invisible', 'So the rim lights shine brighter'], scene: SCENES.domeQ }),
      () => ({ q: 'A big smudge on the dome looks like a new planet ahead. What was skipped?', right: 'Polishing the dome on the walkaround', wrong: ['Counting the rim lights', 'Lowering the legs', 'The teaspoon of starlight'] })]),
  I('ramp-up', 'walkaround', 'RAMP', 'Ramp up before liftoff', 'Walkaround: ramp up, guests in',
    'Last thing on the walkaround: everyone aboard and seated, then raise the boarding ramp until it is snug in the floor. Lifting off with the ramp down makes a very long, very surprised slide for anyone still on it.',
    'Everyone seated, ramp raised, then lift off', SCENES.rampDown,
    [() => ({ q: 'Look at this saucer. What must happen before it lifts off?', right: 'Raise the boarding ramp', wrong: ['Nothing: it is ready', 'Lower the legs', 'Turn off every light'], scene: SCENES.rampDownQ }),
      () => ({ q: 'When do you raise the boarding ramp?', right: 'Once everyone is aboard and seated', wrong: ['Halfway up the first climb', 'After landing', 'Never; it stays down'] })]),
  // ---- hovering
  I('lift', 'hover', 'UP', 'Straight up on anti-gravity', 'Lift off: straight up on anti-gravity',
    'No runway, no rolling. Ease the anti-gravity on and the saucer rises straight up off its pad to a hover about 2 meters up, legs still down. Slowly: passengers like to see the ground leave politely.',
    'Straight up, gently, to a hover', SCENES.lift,
    [() => ({ q: 'How does a standard saucer leave the ground?', right: 'Straight up, on anti-gravity', wrong: ['A long takeoff roll down a runway', 'A catapult from the barn roof', 'Flapping, very fast'], scene: SCENES.liftQ }),
      () => ({ q: 'Anti-gravity on. How fast should the saucer rise off its pad?', right: 'Slowly and gently', wrong: ['As fast as it can go', 'In little hops', 'Upside down first'] })]),
  I('bob', 'hover', 'BOB', 'A little bob is normal', 'Hovering: a little bob is normal',
    'A hovering saucer is never perfectly still: it bobs a few centimeters and sways a little, like a boat on a calm pond. That is normal. Chasing every bob makes it worse; keep your tentacles (or hands) relaxed.',
    'Normal: leave it alone', SCENES.bob,
    [() => ({ q: 'Your hovering saucer bobs gently up and down. What should you do?', right: 'Nothing: a little bob is normal', wrong: ['Land at once', 'Push the controls hard against each bob', 'Call for a tow'] }),
      () => ({ q: 'Why not chase every little bob with the controls?', right: 'Chasing it makes the wobble worse', wrong: ['The controls might fall off', 'Bobbing saves fuel', 'The cows enjoy it'] })]),
  I('trim', 'hover', 'TRIM', 'Anti-gravity trim', 'Hovering: anti-gravity trim',
    'The trim sets how high you float: trim up and you float up to a meter higher, trim down and you float lower. The trim ring under the saucer tells you which: it glows green for up and orange for down.',
    'Green ring: trimmed up; orange ring: trimmed down', SCENES.trimUp,
    [() => ({ q: 'Seen from below, the trim ring glows like this. Which way is the trim set?', right: 'Up: floating higher', wrong: ['Down: floating lower', 'The trim is off', 'The ring is broken'], scene: SCENES.trimUpQ }),
      () => ({ q: 'Seen from below, the trim ring glows like this. Which way is the trim set?', right: 'Down: floating lower', wrong: ['Up: floating higher', 'The trim is off', 'The ring is broken'], scene: SCENES.trimDownQ }),
      () => ({ q: 'You want to float a little higher without going anywhere. What do you use?', right: 'The anti-gravity trim, set up', wrong: ['The tractor beam', 'The boarding ramp', 'The rim lights'] })]),
  I('cows', 'hover', 'MOO', 'Do not wobble the cows', 'Hovering: do not wobble the cows',
    'Over a pasture, hover high and steady: trim up, beam off, calm lights. Cows below should keep chewing. Swooping low, flashing every light or switching the beam on makes them wobble, and a wobbly cow takes all week to calm down.',
    'High and steady, beam off, calm lights', SCENES.cows,
    [() => ({ q: 'Look at this saucer over the cows. What should the pilot change?', right: 'Climb, beam off, calm lights', wrong: ['Nothing: perfect cow manners', 'Come lower for a better look', 'Add a little wobble to say hello'], scene: SCENES.cowsQ }),
      () => ({ q: 'Hovering over a field of cows, what keeps them calm?', right: 'Hover high and steady, beam off', wrong: ['Hover low so they can see you', 'Flash every light', 'Play the beam over them'] })]),
  // ---- getting around
  I('tilt', 'moving', 'LEAN', 'Tilt to move', 'Getting around: tilt to move',
    'To move, tilt the saucer the way you want to go and it slides that way: the more it leans (up to 12 degrees), the faster it goes. No wings, no turning first: just lean.',
    'Lean the way you want to go', SCENES.slide,
    [() => ({ q: 'Seen from behind, the saucer leans like this. Which way will it slide?', right: 'To the right', wrong: ['To the left', 'Straight up', 'Backward'], scene: SCENES.tiltRightQ }),
      () => ({ q: 'Seen from behind, the saucer leans like this. Which way will it slide?', right: 'To the left', wrong: ['To the right', 'Straight up', 'Backward'], scene: SCENES.tiltLeftQ }),
      () => ({ q: 'How does a standard saucer start moving forward?', right: 'It leans forward and slides', wrong: ['It flaps its rim', 'It rolls on its legs', 'It turns its dome around'] })]),
  I('level', 'moving', 'STOP', 'Level it to stop', 'Getting around: level it to stop',
    'There are no brakes. To stop, bring the saucer back to level and it eases to a hover where it is. Start leveling a little early: stopping exactly over the right cow takes practice.',
    'Bring it back to level; it eases to a stop', SCENES.level,
    [() => ({ q: 'How do you stop a moving saucer?', right: 'Level it and let it ease to a hover', wrong: ['Press the brake pedal', 'Drop the landing legs', 'Turn off the anti-gravity'] }),
      () => ({ q: 'You keep stopping a little past where you meant to. What helps?', right: 'Start leveling a little earlier', wrong: ['Lean harder the other way', 'Stop by landing', 'Turn the rim lights off'] })]),
  I('corner', 'moving', '90°', 'The right-angle turn', 'Getting around: the right-angle turn',
    'The famous saucer turn: fly along, stop square, then go off at 90 degrees. No banking, no wide curve, just a crisp corner. Onlookers love it. Passengers, less so.',
    'A crisp 90-degree corner, no banking', SCENES.corner,
    [() => ({ q: 'What is a standard saucer\'s famous turn?', right: 'A crisp corner at 90 degrees', wrong: ['A wide, banked curve', 'A loop the loop', 'A slow spiral down'] }),
      () => ({ q: 'During the right-angle turn, does the saucer bank like an airplane?', right: 'No: it stops square and goes', wrong: ['Yes, steeply', 'Only to the left', 'Only on Tuesdays'] })]),
  I('apology', 'moving', 'SORRY', 'Apologize afterward', 'Getting around: apologize afterward',
    'After a right-angle turn with guests aboard, say sorry. Their seat belts hold them, but their snacks keep going straight. Apologize nicely, hand out napkins, and help find the lost crackers.',
    'Say sorry and hand out napkins', SCENES.guests,
    [() => ({ q: 'You just made a right-angle turn with four guests aboard. What next?', right: 'Apologize and hand out napkins', wrong: ['Do another one, faster', 'Pretend nothing happened', 'Blame the cows'] }),
      () => ({ q: 'Why do passengers deserve an apology after the right-angle turn?', right: 'Their snacks kept going straight', wrong: ['It used all the starlight', 'It scratched the dome', 'It turned off the lights'] })]),
  // ---- landing and parking
  I('legs-down', 'landing', 'LEGS', 'Legs down before landing', 'Landing: legs down first',
    'While still hovering, lower the three telescoping landing legs and check that you can see all three. Landing with the legs up puts the saucer\'s belly on the ground, and nobody wants to hear that scrape.',
    'Lower all three legs while still hovering', SCENES.legsDown,
    [() => ({ q: 'You are about to land. Look at the saucer. What is missing?', right: 'The landing legs are still up', wrong: ['Nothing: ready to land', 'The tractor beam', 'The boarding ramp is up'], scene: SCENES.legsUpQ }),
      () => ({ q: 'How many landing legs should you see before you land?', right: String(SAUCER.legs), wrong: ['2', '4', '6'] }),
      () => ({ q: 'When do the landing legs go down?', right: 'While still hovering, before landing', wrong: ['After the belly touches', 'Right after liftoff', 'Only on windy days'] })]),
  I('pad', 'landing', 'PAD', 'Land on the pad', 'Landing: the middle of the pad',
    'Line up over the round landing pad, turn every rim light steady warm white so the pad crew can see the whole rim, and settle gently straight down into the middle.',
    'Into the middle of the pad, every light steady warm white', SCENES.pad,
    [() => ({ q: 'Where do you set the saucer down?', right: 'In the middle of the landing pad', wrong: ['On the edge of the pad', 'On top of the barn', 'In the duck pond'], scene: SCENES.padQ }),
      () => ({ q: 'Coming in to land on the pad, what do the rim lights show?', right: 'All on, steady warm white', wrong: ['A rainbow turning slowly', 'Amber flashes', 'All off'] })]),
  I('barn', 'landing', 'BARN', 'Park quietly behind the barn', 'Parking: quietly, behind the barn',
    'Parking overnight on a farm? Behind the barn, out of sight of the farmhouse windows. Lights off, rim stopped, ramp up, and tiptoe. If the dog barks, you were not quiet enough.',
    'Behind the barn, lights off, rim stopped, ramp up', SCENES.barn,
    [() => ({ q: 'Parking overnight on a farm. Where do you put the saucer?', right: 'Behind the barn, out of sight', wrong: ['In front of the farmhouse', 'On the barn roof', 'In the middle of the road'], scene: SCENES.barnQ }),
      () => ({ q: 'Parking quietly for the night: what should the rim lights be?', right: 'Off', wrong: ['All on', 'A slow rainbow', 'Flashing amber'] }),
      () => ({ q: 'You parked behind the barn and the farm dog started barking. What does that mean?', right: 'You were not quiet enough', wrong: ['It wants a ride', 'You parked perfectly', 'It is time for breakfast'] })]),
  // ---- fuel
  I('starlight', 'fuel', 'TSP', 'A teaspoon of starlight', 'Fuel: a teaspoon of starlight',
    'A standard saucer runs on starlight, and a level teaspoon goes a long way: about a week of gentle hovering. Never heap the spoon; extra starlight just fizzes out of the filler cap.',
    'One level teaspoon; never heaped', SCENES.starlight,
    [() => ({ q: 'How much starlight does a standard saucer take?', right: 'A level teaspoon', wrong: ['A full bucket', 'A tank of gasoline', 'None at all'] }),
      () => ({ q: 'What happens if you heap the starlight teaspoon?', right: 'The extra fizzes out', wrong: ['The saucer goes twice as fast', 'The dome turns green', 'Nothing: more is better'] })]),
  I('top-up', 'fuel', 'NIGHT', 'Top up on a clear night', 'Fuel: top up on a clear night',
    'Starlight is gathered on clear nights, so plan your top-up for one. Cloudy night? Wait it out: a teaspoon lasts a week, so there is no hurry, and starlight gathered through clouds tastes of fog.',
    'On a clear, starry night; on cloudy ones, wait', SCENES.clearNight,
    [() => ({ q: 'When do you top up on starlight?', right: 'On a clear, starry night', wrong: ['At noon', 'In a thunderstorm', 'Inside the barn'] }),
      () => ({ q: 'Tonight is cloudy and your teaspoon is half used. What do you do?', right: 'Wait for a clear night', wrong: ['Top up through the clouds', 'Use moonlight instead', 'Fly above the cows'] })]),
];

// One short sentence shown after a miss (unit-tested: <= 110 characters).
export const MISS = {
  'rim-lights': 'A standard saucer has 16 rim lights; all must glow before you fly.',
  'polish-dome': 'The dome is your only window: polish it on every walkaround.',
  'ramp-up': 'Everyone aboard and seated, then raise the ramp, then lift off.',
  lift: 'Straight up on anti-gravity, slowly and gently. No runway needed.',
  bob: 'A small bob is normal; leave it alone. Chasing it makes the wobble worse.',
  trim: 'Trim up floats you higher (green ring); trim down floats you lower (orange ring).',
  cows: 'Over cows: high and steady, beam off, calm lights.',
  tilt: 'Lean the way you want to go; the saucer slides that way.',
  level: 'No brakes: bring it back to level and it eases to a hover. Start a little early.',
  corner: 'The saucer turn is a crisp 90-degree corner: stop square, then go. No banking.',
  apology: 'After a right-angle turn, apologize and hand out napkins: the snacks kept going.',
  'legs-down': 'Lower all 3 legs while still hovering, and check you can see all three.',
  pad: 'Land in the middle of the pad, every rim light steady warm white.',
  barn: 'Park behind the barn, lights off, rim stopped, ramp up. Quietly.',
  starlight: 'One level teaspoon of starlight; a heaped one just fizzes out.',
  'top-up': 'Top up on a clear night; on a cloudy one, wait.',
};

// The practice flight: the saucer does something live (still frames on slow machines) and you say what it is doing.
// Uses only the items whose lesson is a motion, after their intros.
export const PRACTICE = {
  lift: { scene: S('quarter', { lights: 'pulse' }, { loop: 'lift', pad: true, alt: 'The saucer, moving' }), right: 'Lifting straight off the pad' },
  bob: { scene: S('side', { lights: 'pulse' }, { loop: 'bob', ...FIELD, alt: 'The saucer in the air' }), right: 'Hovering, with a normal little bob' },
  tilt: { scene: S('side', { lights: 'chase' }, { loop: 'slide', ...FIELD, alt: 'The saucer, moving' }), right: 'Leaning forward and sliding that way' },
  corner: { scene: S('map', { lights: 'chase' }, { loop: 'corner', ...FIELD, alt: 'The saucer from high above, moving' }), right: 'Stopping square, then going off at 90 degrees' },
  'legs-down': { scene: S('low', { lights: 'all-on' }, { loop: 'legs', pad: true, alt: 'The saucer over its pad' }), right: 'Lowering its landing legs to land' },
  pad: { scene: S('quarter', { lights: 'all-on' }, { loop: 'land', pad: true, alt: 'The saucer over its pad, moving' }), right: 'Settling down onto the pad' },
  trim: { scene: S('side', { lights: 'pulse' }, { loop: 'trim', ...FIELD, alt: 'The saucer in the air' }), right: 'Trimming higher and lower in a hover' },
};
const PRACTICE_ANSWERS = Object.values(PRACTICE).map((p) => p.right);

const BY_ID = new Map(ITEMS.map((i) => [i.id, i]));
const TOPIC = { walkaround: 'The walkaround', hover: 'Hovering', moving: 'Getting around', landing: 'Landing and parking', fuel: 'Fuel' };

// ---------------- prompts
function choose(item, { q, right, wrong, scene = null, detail }, rng) {
  const opts = shuffle(rng, [right, ...shuffle(rng, wrong.filter((w) => w !== right)).slice(0, 3)]);
  const ans = opts.indexOf(right);
  return {
    label: item.label, items: [item.id], question: q, hint: `Press 1-${opts.length}.`, scene,
    answer: { type: 'choose', options: opts.map((o) => ({ label: o })) }, text: right, solution: ans,
    check: (i) => ({ correct: Number(i) === ans, expected: right, detail: detail || MISS[item.id] })
  };
}

export function practicePrompt(itemId, rng) {
  const item = BY_ID.get(itemId), p = PRACTICE[itemId];
  if (!item || !p) throw new Error('no practice for ' + itemId);
  const prompt = choose(item, { q: 'Practice flight: what is the saucer doing?', right: p.right, wrong: PRACTICE_ANSWERS, scene: p.scene }, rng);
  prompt.topic = 'Practice flight';
  return prompt;
}

export function makePrompt(itemId, rng) {
  const item = BY_ID.get(itemId);
  if (!item) throw new Error('unknown item ' + itemId);
  const p = choose(item, pick(rng, item.qs)(rng), rng);
  p.topic = TOPIC[item.group];
  return p;
}

const GROUP_IDS = Object.keys(TOPIC);
const POOLS = Object.fromEntries(GROUP_IDS.map((g) => [g, ITEMS.filter((i) => i.group === g).map((i) => i.id)]));

export const course = {
  id: 'saucer',
  kind: 'visual',
  fiction: true,
  title: 'Flying a standard saucer',
  summary: 'Made-up fun: the preflight walkaround, hovering without wobbling the cows, tilting to move, the right-angle turn (and the apology), landing on the pad with the legs down, parking quietly behind the barn, and a teaspoon of starlight. Shown on a live 3D saucer. None of it is real flying.',
  items: ITEMS,
  pools: { ...POOLS, practice: Object.keys(PRACTICE), all: ITEMS.map((i) => i.id) },
  startSet: { walkaround: 2, hover: 2, moving: 2, landing: 2, fuel: 1, practice: 2 },
  levels: [
    ...GROUP_IDS.map((g) => ({ id: g, title: TOPIC[g], pool: g, single: true, make: (ctx) => makePrompt(ctx.pick(g).id, ctx.rng) })),
    { id: 'practice', title: 'Practice flight', pool: 'practice', single: true, make: (ctx) => practicePrompt(ctx.pick('practice').id, ctx.rng) },
  ],
  autoLevel(cards, rng) { return this.levels[Math.floor(rng() * this.levels.length)]; },
  itemById: (id) => BY_ID.get(id) || null,
  gridLabel: (item) => ({ big: item.short, small: item.label }),
  intro(itemId) { const i = BY_ID.get(itemId); return { title: i.title, text: i.text, scene: i.scene, answer: i.answer }; },
  renderScene(container, scene, { size = 280, thumb = false } = {}) {
    container.innerHTML = '';
    if (!scene || !scene.saucer) return;
    const width = thumb ? Math.min(size, 140) : Math.round(size * 1.15), height = Math.round(width * 0.7);
    (thumb ? saucerThumb : mountSaucer)(container, scene.saucer, { width, height });
  },
  keysLine: 'Choices: 1-4 · ?: show the answer · Esc: pause',
  sources: [
    { title: "The Saucer Operator's Handbook (made up). Everything in this course is invented for fun; none of it is real flying.", url: '#/catalog/saucer' },
    { title: 'The saucer is Doily from the AvioWeave Hangar (made-up fun, MIT); the pilot is the Saucer Academy alien from AvioWeave People (MIT)', url: 'https://lewismoten.github.io/avioweave-hangar/' }
  ]
};

export default course;
