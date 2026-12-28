// Airplane parts and what each control does: the main parts of a typical
// trainer, the control surfaces, the three axes, and what the pilot's
// controls (control wheel, rudder pedals, throttle, mixture, carburetor heat,
// trim) do. Plain-language summaries of the FAA handbooks (PHAK chapters 3,
// 6 and 7; Airplane Flying Handbook chapters 2 and 3). Own words and drawings.

import { sceneHtml, PART_VIEW } from './draw.js';

const shuffle = (rng, list) => { const a = list.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const pick = (rng, list) => list[Math.floor(rng() * list.length)];
const uniq = (a) => [...new Set(a)];

// ---------------- facts used by the questions (unit-tested) ----------------
/** Primary control surface -> motion and axis (PHAK figure 6-4). */
export const AXES = {
  aileron: { motion: 'Roll', axis: 'Longitudinal axis' },
  elevator: { motion: 'Pitch', axis: 'Lateral axis' },
  rudder: { motion: 'Yaw', axis: 'Vertical axis' }
};
/** What each surface does when the pilot moves a control (PHAK ch. 6, AFH ch. 3). */
export function surfaceResponse(control) {
  switch (control) {
    case 'wheel-back': return { elevator: 'up', nose: 'up' };
    case 'wheel-forward': return { elevator: 'down', nose: 'down' };
    case 'wheel-right': return { rightAileron: 'up', leftAileron: 'down', roll: 'right' };
    case 'wheel-left': return { rightAileron: 'down', leftAileron: 'up', roll: 'left' };
    case 'pedal-left': return { rudder: 'left', nose: 'left' };
    case 'pedal-right': return { rudder: 'right', nose: 'right' };
    case 'trim-nose-up': return { trimTab: 'down' };
    case 'trim-nose-down': return { trimTab: 'up' };
    default: throw new Error('unknown control ' + control);
  }
}

// ---------------- items ----------------
const I = (id, short, label, group, title, text, answer, extra = {}) => ({ id, short, label, group, title, text, answer, ...extra });
export const ITEMS = [
  // the main parts (PHAK ch. 3)
  I('fuselage', 'FUS', 'Fuselage', 'parts', 'The fuselage: the body',
    'The fuselage is the central body of the airplane. It carries the crew, passengers and cargo, and the wings and tail are attached to it.', 'Fuselage',
    { name: 'Fuselage', job: 'Carries the people and cargo; the wings and tail attach to it' }),
  I('wing', 'WING', 'Wing', 'parts', 'The wings: the main lifting surfaces',
    'The wings are airfoils attached to each side of the fuselage. They are the main lifting surfaces that hold the airplane up in flight. The wing may be mounted on top of the fuselage (high wing, as drawn here), in the middle, or low.', 'Wing',
    { name: 'Wing', job: 'The main lifting surface that holds the airplane up' }),
  I('empennage', 'TAIL', 'Empennage', 'parts', 'The empennage: the whole tail group',
    'The empennage is the entire tail group: the fixed vertical and horizontal stabilizers, and the movable rudder, elevator and trim tabs.', 'Empennage (tail group)',
    { name: 'Empennage (tail group)', job: 'The whole tail group: stabilizers, rudder, elevator and trim tabs' }),
  I('hstab', 'HSTB', 'Horizontal stabilizer', 'parts', 'The horizontal stabilizer',
    'The horizontal stabilizer is the fixed, flat part of the tail. The elevator is hinged to its back edge.', 'Horizontal stabilizer',
    { name: 'Horizontal stabilizer', job: 'Fixed flat tail surface; the elevator hinges on its back edge' }),
  I('vstab', 'VSTB', 'Vertical stabilizer', 'parts', 'The vertical stabilizer (fin)',
    'The vertical stabilizer, or fin, is the fixed upright part of the tail. It keeps the tail trailing behind the nose, and the rudder is hinged to its back edge.', 'Vertical stabilizer',
    { name: 'Vertical stabilizer', job: 'Fixed upright fin that keeps the tail behind the nose; the rudder hinges on it' }),
  I('gear', 'GEAR', 'Landing gear', 'parts', 'The landing gear',
    'The landing gear holds the airplane up when parked, taxiing, taking off and landing. Many trainers have tricycle gear: two main wheels and a nosewheel. Gear with the third wheel at the tail is called conventional (tailwheel) gear.', 'Landing gear',
    { name: 'Landing gear', job: 'Supports the airplane when parked, taxiing, taking off and landing' }),
  I('powerplant', 'ENG', 'Powerplant', 'parts', 'The powerplant: engine and propeller',
    'The powerplant is the engine and the propeller. The engine turns the propeller, which makes thrust; the engine also makes electrical power. A cowling covers the engine to smooth the airflow and help cool it.', 'Powerplant (engine and propeller)',
    { name: 'Powerplant (engine and propeller)', job: 'Makes thrust: the engine turns the propeller' }),
  // control surfaces (PHAK ch. 3 and 6)
  I('aileron', 'AIL', 'Aileron', 'surfaces', 'Ailerons roll the airplane',
    'Ailerons are on the back (trailing) edge of each wing, from about midway out to the tip. They move opposite to each other: one goes up while the other goes down. They roll (bank) the airplane.', 'Aileron',
    { name: 'Aileron', job: 'Roll (banks the wings)' }),
  I('elevator', 'ELEV', 'Elevator', 'surfaces', 'The elevator pitches the nose',
    'The elevator is hinged to the back of the horizontal stabilizer. It moves the nose up and down (pitch). Some airplanes use a stabilator instead: the whole horizontal tail pivots.', 'Elevator',
    { name: 'Elevator', job: 'Pitch (nose up and down)' }),
  I('rudder', 'RUD', 'Rudder', 'surfaces', 'The rudder yaws the nose',
    'The rudder is hinged to the back of the vertical stabilizer and is moved with the rudder pedals. It moves the nose left and right (yaw).', 'Rudder',
    { name: 'Rudder', job: 'Yaw (nose left and right)' }),
  I('flaps', 'FLAP', 'Flaps', 'surfaces', 'Flaps: more lift and more drag',
    'Flaps are on the trailing edge of each wing, between the fuselage and about midway out. When extended, both move down together. They add lift and drag, so the airplane can fly slower and descend more steeply, as on an approach to land.', 'Flaps',
    { name: 'Flap', job: 'More lift and drag, for slower flight and a steeper approach' }),
  I('trimtab', 'TAB', 'Trim tab', 'surfaces', 'Trim tabs take the pressure off',
    'A trim tab is a small hinged surface on the trailing edge of a control surface, set from the cockpit. It holds the control surface where you want it, so you do not have to keep pushing or pulling. Most trainers have one on the elevator.', 'Trim tab',
    { name: 'Trim tab', job: 'Relieves the pressure you would otherwise hold on the controls' }),
  // the three axes (PHAK figure 6-4)
  I('roll', 'ROLL', 'Roll', 'axes', 'Roll: around the longitudinal axis',
    'Roll is the wings tipping up and down, around the longitudinal axis, a line from the nose to the tail. The ailerons control roll.', 'Roll · longitudinal axis · ailerons',
    { surface: 'aileron', scene: { view: 'rear', arrow: 'roll', axisDot: true, bank: 18 } }),
  I('pitch', 'PTCH', 'Pitch', 'axes', 'Pitch: around the lateral axis',
    'Pitch is the nose moving up and down, around the lateral axis, a line from wingtip to wingtip. The elevator controls pitch.', 'Pitch · lateral axis · elevator',
    { surface: 'elevator', scene: { view: 'side', arrow: 'pitch', axisDot: true, pitch: 14 } }),
  I('yaw', 'YAW', 'Yaw', 'axes', 'Yaw: around the vertical axis',
    'Yaw is the nose moving left and right, around the vertical axis, a line straight down through the airplane. The rudder controls yaw.', 'Yaw · vertical axis · rudder',
    { surface: 'rudder', scene: { view: 'top', arrow: 'yaw', axisDot: true, yaw: -12 } }),
  // the pilot's hands and feet (PHAK ch. 6, AFH ch. 3)
  I('wheel-pitch', 'NOSE', 'Control wheel: back and forward', 'hands', 'Pull back: nose up. Push: nose down',
    'Pulling the control wheel back (toward you) raises the trailing edge of the elevator; the tail goes down and the nose comes up. Pushing it forward does the opposite: nose down.', 'Back = nose up; forward = nose down',
    { scene: { view: 'wheel', push: 'back' } }),
  I('wheel-roll', 'BANK', 'Control wheel: turning it', 'hands', 'Turn the wheel the way you want to bank',
    'Turning the control wheel right raises the right aileron and lowers the left one: the right wing goes down and the airplane rolls right. Turning it left does the opposite.', 'Wheel right = right aileron up, roll right',
    { scene: { view: 'rear', ailerons: 'right-up', bank: 14 } }),
  I('pedals', 'PED', 'Rudder pedals', 'hands', 'Push a pedal: the nose yaws that way',
    'Pushing the left rudder pedal moves the rudder to the left and yaws the nose to the left. Pushing the right pedal yaws the nose right.', 'Left pedal = rudder left = nose left',
    { scene: { view: 'pedals', pushed: 'left' } }),
  I('turn', 'TURN', 'What turns the airplane', 'hands', 'Bank to turn',
    'In flight the airplane turns because it is banked: the wings tilt and part of their lift pulls the airplane sideways. You bank with the ailerons. The rudder does not turn the airplane; it keeps the turn coordinated.', 'Bank with the ailerons; the tilted lift turns it',
    { scene: { view: 'rear', bank: 20 } }),
  I('adverse', 'ADV', 'Adverse yaw', 'hands', 'Adverse yaw: rudder with aileron',
    'When you roll with the ailerons, the rising wing has more drag, so the nose first swings away from the turn. This is adverse yaw. Add rudder in the direction of the turn to keep the nose pointed where you are going.', 'Nose swings away from the turn; add rudder toward the turn',
    { scene: { view: 'rear', ailerons: 'left-up', bank: -14 } }),
  // engine, trim and taxi controls (PHAK ch. 6 and 7, AFH ch. 2)
  I('throttle', 'THR', 'Throttle', 'panel', 'The throttle sets power',
    'The throttle controls how much fuel and air go into the engine, and so the engine power. With a fixed-pitch propeller you see the result on the tachometer (rpm).', 'Engine power (fuel and air into the engine)',
    { scene: { view: 'knobs', hl: 'throttle' } }),
  I('mixture', 'MIX', 'Mixture', 'panel', 'The mixture sets fuel to air',
    'The mixture control sets the ratio of fuel to air. As you climb, the air thins and the mixture gets too rich, so you lean it (less fuel). Follow the airplane\'s handbook for how to lean.', 'The fuel-to-air ratio; lean it as you climb',
    { scene: { view: 'knobs', hl: 'mixture' } }),
  I('carb', 'HEAT', 'Carburetor heat', 'panel', 'Carburetor heat stops ice',
    'Carburetor heat warms the air before it reaches the carburetor, to keep ice from forming there (it can also melt a little ice already formed). If ice is possible and you are about to close the throttle, turn the heat on first.', 'Warms the intake air to stop carburetor ice',
    { scene: { view: 'knobs', hl: 'carb' } }),
  I('trim', 'TRIM', 'Elevator trim', 'panel', 'Trim: set it and relax',
    'Set the attitude and power first, then trim until you no longer hold pressure. If you keep pulling back, you need nose-up trim. Nose-up trim moves the elevator trim tab down: the tab moves opposite to the elevator.', 'Holding back pressure? Trim nose-up',
    { scene: { view: 'trim', set: 'up' } }),
  I('steer', 'TAXI', 'Steering on the ground', 'panel', 'Steer with your feet on the ground',
    'On the ground you steer most trainers with the rudder pedals, which turn the nosewheel; the toe brakes tighten a turn and slow you. The control wheel is not for steering: at taxi speed the ailerons and elevator do little for direction.', 'Rudder pedals (and brakes), not the control wheel',
    { scene: { view: 'pedals' } })
];
// One short sentence shown after a miss (intro texts are longer than a miss screen allows at 1280x700).
export const MISS = {
  fuselage: "The fuselage is the body: it carries the people and cargo, and the wings and tail attach to it.",
  wing: "The wings are the main lifting surfaces, one on each side of the fuselage.",
  empennage: "The empennage is the whole tail group: both stabilizers, the rudder, the elevator and the trim tabs.",
  hstab: "The horizontal stabilizer is the fixed flat part of the tail; the elevator hinges on its back edge.",
  vstab: "The vertical stabilizer (fin) is the fixed upright part of the tail; the rudder hinges on it.",
  gear: "The landing gear holds the airplane up on the ground. Nosewheel = tricycle gear.",
  powerplant: "The powerplant is the engine and the propeller: the engine turns the propeller, which makes thrust.",
  aileron: "Ailerons: outer trailing edge of each wing, moving opposite to each other. They roll the airplane.",
  elevator: "The elevator hinges on the horizontal stabilizer and pitches the nose up and down.",
  rudder: "The rudder hinges on the vertical stabilizer; the pedals move it to yaw the nose left and right.",
  flaps: "Flaps: inner trailing edge of each wing; both go down together for more lift and drag.",
  trimtab: "A trim tab is a small surface on a control surface's trailing edge that takes the pressure off the controls.",
  roll: "Roll: wings tip up and down around the longitudinal axis (nose to tail). Ailerons control it.",
  pitch: "Pitch: nose up and down around the lateral axis (wingtip to wingtip). The elevator controls it.",
  yaw: "Yaw: nose left and right around the vertical axis. The rudder controls it.",
  "wheel-pitch": "Pull back: elevator up, tail down, nose up. Push forward: nose down.",
  "wheel-roll": "Turn the wheel right: right aileron up, left aileron down, roll right. Left is the opposite.",
  pedals: "Left pedal: rudder left, nose left. Right pedal: rudder right, nose right.",
  turn: "Bank with the ailerons; the tilted lift turns the airplane. The rudder keeps the turn coordinated.",
  adverse: "The rising wing drags, so the nose swings away from the turn. Rudder toward the turn fixes it.",
  throttle: "The throttle sets how much fuel and air reach the engine: engine power (rpm on a fixed-pitch propeller).",
  mixture: "The mixture sets fuel to air. The air thins as you climb, so lean it (less fuel).",
  carb: "Carburetor heat warms the intake air to stop ice. If ice is possible, turn it on before closing the throttle.",
  trim: "Set attitude and power, then trim away the pressure. Holding back pressure means nose-up trim.",
  steer: "Steer on the ground with the rudder pedals (nosewheel) and brakes, not the control wheel."
};
const BY_ID = new Map(ITEMS.map((i) => [i.id, i]));
const PART_IDS = ITEMS.filter((i) => i.group === 'parts').map((i) => i.id);
const SURFACE_IDS = ITEMS.filter((i) => i.group === 'surfaces').map((i) => i.id);
// Highlighting a group also lights its pieces, so those may not be wrong options.
const OVERLAP = { empennage: ['hstab', 'vstab'], hstab: ['empennage'], vstab: ['empennage'] };

// ---------------- prompts ----------------
function choose(item, { q, right, wrong, scene = null, detail, hint }, rng) {
  const opts = shuffle(rng, uniq([right, ...wrong.filter((w) => w !== right)]).slice(0, 4));
  const ans = opts.indexOf(right);
  return {
    label: item.label, items: [item.id], question: q, hint: hint || `Press 1-${opts.length}.`, scene,
    answer: { type: 'choose', options: opts.map((o) => ({ label: o })) }, text: right, solution: ans,
    check: (i) => ({ correct: Number(i) === ans, expected: right, detail: detail || MISS[item.id] })
  };
}

// The control wheel as four arrow keys (or 1-4).
export const WHEEL_CHOICES = [
  { id: 'left', label: 'Turn it left', keys: ['ArrowLeft', '1'], hint: '← or 1' },
  { id: 'forward', label: 'Push it forward', keys: ['ArrowUp', '2'], hint: '↑ or 2' },
  { id: 'back', label: 'Pull it back', keys: ['ArrowDown', '3'], hint: '↓ or 3' },
  { id: 'right', label: 'Turn it right', keys: ['ArrowRight', '4'], hint: '→ or 4' }
];
function wheelKeys(item, { q, want, scene, detail }) {
  const right = WHEEL_CHOICES.find((c) => c.id === want);
  return {
    label: item.label, items: [item.id], question: q, hint: 'Arrow keys (↑ push, ↓ pull, ← →) or 1-4.', scene,
    answer: { type: 'keys', layout: 'row', choices: WHEEL_CHOICES },
    text: right.label, solution: want, solutionKeys: right.keys,
    check: (c) => ({ correct: c === want, expected: right.label, detail: detail || MISS[item.id] })
  };
}

function partPrompt(item, rng) {
  const view = PART_VIEW[item.id];
  const scene = { view, hl: [item.id] };
  const pool = item.group === 'parts' ? PART_IDS : SURFACE_IDS;
  const others = shuffle(rng, pool.filter((id) => id !== item.id && !(OVERLAP[item.id] || []).includes(id)));
  if (rng() < 0.5) {
    return choose(item, { q: item.group === 'parts' ? 'What is the highlighted part called?' : 'What is the highlighted control surface called?',
      right: item.name, wrong: others.map((id) => BY_ID.get(id).name), scene }, rng);
  }
  return choose(item, { q: item.group === 'parts' ? 'What is the highlighted part for?' : 'What does the highlighted surface do?',
    right: item.job, wrong: others.map((id) => BY_ID.get(id).job), scene }, rng);
}

const EXTRA = {
  aileron: (item, rng) => choose(item, { q: 'How do the two ailerons move when you turn the control wheel?', right: 'Opposite to each other',
    wrong: ['Both up together', 'Both down together', 'Only the one on the low wing moves'], scene: { view: 'top', hl: ['aileron'] } }, rng),
  flaps: (item, rng) => choose(item, { q: 'When the pilot extends the flaps, the flaps on both wings:', right: 'Move down together',
    wrong: ['Move opposite to each other', 'Move up together', 'Fold back into the fuselage'], scene: { view: 'top', hl: ['flaps'], flapsDown: true } }, rng),
  trimtab: (item, rng) => choose(item, { q: 'Where is a trim tab found?', right: 'On the trailing edge of a control surface',
    wrong: ['On the leading edge of the wing', 'On the propeller', 'Under the fuselage'], scene: { view: 'top', hl: ['trimtab'] } }, rng),
  gear: (item, rng) => choose(item, { q: 'Two main wheels and a nosewheel. What is this landing gear called?', right: 'Tricycle gear',
    wrong: ['Conventional (tailwheel) gear', 'Retractable floats', 'Skids'], scene: { view: 'side', hl: ['gear'] },
    detail: 'Nosewheel = tricycle gear; a wheel at the tail instead = conventional, or tailwheel, gear.' }, rng)
};

function axisPrompt(item, rng) {
  const surf = AXES[item.surface];
  const kind = pick(rng, ['motion', 'axis', 'surface']);
  if (kind === 'motion') return choose(item, { q: 'The arrow shows how the airplane rotates. What is this motion called?', right: surf.motion, wrong: ['Roll', 'Pitch', 'Yaw'], scene: item.scene }, rng);
  if (kind === 'axis') return choose(item, { q: 'The dot marks the line it rotates around. Which axis is that?', right: surf.axis, wrong: ['Longitudinal axis', 'Lateral axis', 'Vertical axis'], scene: item.scene }, rng);
  const name = { aileron: 'The ailerons', elevator: 'The elevator', rudder: 'The rudder' };
  return choose(item, { q: 'Which control surface makes the motion the arrow shows?', right: name[item.surface], wrong: [...Object.values(name), 'The flaps'], scene: item.scene }, rng);
}

const DIR = { up: 'Up', down: 'Down', left: 'Left', right: 'Right' };
const HANDS = {
  'wheel-pitch': (item, rng) => {
    const k = pick(rng, ['keys-up', 'keys-down', 'elevator', 'nose']);
    if (k === 'keys-up') return wheelKeys(item, { q: 'You want the nose to come up. What do you do with the control wheel?', want: 'back', scene: { view: 'side', arrow: 'pitch-up', pitch: 14 } });
    if (k === 'keys-down') return wheelKeys(item, { q: 'You want the nose to go down. What do you do with the control wheel?', want: 'forward', scene: { view: 'side', arrow: 'pitch-down', pitch: -10 } });
    if (k === 'elevator') {
      const back = rng() < 0.5;
      const r = surfaceResponse(back ? 'wheel-back' : 'wheel-forward');
      return choose(item, { q: `The control wheel moves as the arrow shows. Which way does the elevator's trailing edge move?`,
        right: DIR[r.elevator], wrong: ['Up', 'Down', 'Left', 'Right'], scene: { view: 'wheel', push: back ? 'back' : 'forward' } }, rng);
    }
    const back = rng() < 0.5;
    const r = surfaceResponse(back ? 'wheel-back' : 'wheel-forward');
    return choose(item, { q: 'The control wheel moves as the arrow shows. Where does the nose go?', right: `Nose ${r.nose}`,
      wrong: ['Nose up', 'Nose down', 'Nose left', 'Nose right'], scene: { view: 'wheel', push: back ? 'back' : 'forward' } }, rng);
  },
  'wheel-roll': (item, rng) => {
    const k = pick(rng, ['keys', 'aileron', 'roll']);
    const turn = rng() < 0.5 ? 'left' : 'right';
    const r = surfaceResponse(`wheel-${turn}`);
    if (k === 'keys') {
      const low = rng() < 0.5 ? 'left' : 'right';
      return wheelKeys(item, { q: `You want to lower the ${low} wing. What do you do with the control wheel?`, want: low, scene: { view: 'rear', bank: low === 'right' ? 14 : -14 } });
    }
    if (k === 'aileron') {
      return choose(item, { q: 'The control wheel is turned as shown. Which aileron goes up?', right: r.rightAileron === 'up' ? 'The right aileron' : 'The left aileron',
        wrong: ['The right aileron', 'The left aileron', 'Both ailerons', 'Neither aileron'], scene: { view: 'wheel', turn } }, rng);
    }
    return choose(item, { q: 'The control wheel is turned as shown. What does the airplane do?', right: `Rolls ${r.roll}, ${r.roll} wing down`,
      wrong: ['Rolls left, left wing down', 'Rolls right, right wing down', 'Nose goes up', 'Nose goes down'], scene: { view: 'wheel', turn } }, rng);
  },
  pedals: (item, rng) => {
    const side = rng() < 0.5 ? 'left' : 'right';
    const r = surfaceResponse(`pedal-${side}`);
    if (rng() < 0.5) {
      return choose(item, { q: 'The bright rudder pedal is pushed. Which way does the nose yaw?', right: `Nose ${r.nose}`,
        wrong: ['Nose left', 'Nose right', 'Nose up', 'Nose down'], scene: { view: 'pedals', pushed: side } }, rng);
    }
    return choose(item, { q: 'The bright rudder pedal is pushed. Which way does the rudder move (seen from behind)?', right: DIR[r.rudder],
      wrong: ['Left', 'Right', 'Up', 'It does not move'], scene: { view: 'pedals', pushed: side } }, rng);
  },
  turn: (item, rng) => {
    if (rng() < 0.5) {
      return choose(item, { q: 'In flight, which controls start a turn by banking the wings?', right: 'The ailerons (turn the control wheel)',
        wrong: ['The rudder alone (pedals)', 'The elevator (pull back)', 'The flaps'], scene: { view: 'rear', bank: 20 } }, rng);
    }
    return choose(item, { q: 'Once the airplane is banked, what makes it turn?', right: 'Part of the wing\'s lift, tilted sideways',
      wrong: ['The rudder pushing the tail around', 'The propeller pulling sideways', 'The flaps'], scene: { view: 'rear', bank: 20 } }, rng);
  },
  adverse: (item, rng) => {
    if (rng() < 0.5) {
      const turn = rng() < 0.5 ? 'left' : 'right';
      return choose(item, { q: `You roll into a ${turn} bank with the ailerons and no rudder. Which way does the nose first swing?`, right: 'Away from the turn',
        wrong: ['Into the turn', 'Straight up', 'It does not swing'], scene: { view: 'rear', ailerons: turn === 'right' ? 'right-up' : 'left-up', bank: turn === 'right' ? 14 : -14 },
        detail: 'The rising wing has more lift and drag, so the nose swings away from the turn. Rudder toward the turn fixes it.' }, rng);
    }
    return choose(item, { q: 'What do you use to stop adverse yaw while rolling into a turn?', right: 'Rudder in the direction of the turn',
      wrong: ['Rudder away from the turn', 'More elevator back pressure', 'Less power'], scene: { view: 'pedals' } }, rng);
  }
};

const PANEL = {
  throttle: (item, rng) => {
    if (rng() < 0.5) {
      return choose(item, { q: 'What does the highlighted control do?', right: 'Engine power (fuel and air into the engine)',
        wrong: ['The ratio of fuel to air', 'Warm air for the carburetor', 'The elevator trim'], scene: { view: 'knobs', hl: 'throttle' } }, rng);
    }
    return choose(item, { q: 'In an airplane with a fixed-pitch propeller, which gauge shows what the throttle is doing?', right: 'The tachometer (rpm)',
      wrong: ['The airspeed indicator', 'The fuel gauge', 'The heading indicator'], scene: { view: 'knobs', hl: 'throttle' } }, rng);
  },
  mixture: (item, rng) => {
    if (rng() < 0.5) {
      return choose(item, { q: 'What does the highlighted control do?', right: 'The ratio of fuel to air',
        wrong: ['Engine power (fuel and air into the engine)', 'Warm air for the carburetor', 'The elevator trim'], scene: { view: 'knobs', hl: 'mixture' } }, rng);
    }
    return choose(item, { q: 'You climb to a high cruising altitude. The air is thinner, so the mixture is now too rich. What do you do?', right: 'Lean the mixture (less fuel)',
      wrong: ['Make the mixture richer', 'Pull the carburetor heat', 'Trim nose-down'], scene: { view: 'knobs', hl: 'mixture' } }, rng);
  },
  carb: (item, rng) => {
    if (rng() < 0.5) {
      return choose(item, { q: 'What does the highlighted control do?', right: 'Warms the intake air to stop carburetor ice',
        wrong: ['Heats the cabin', 'Sets the fuel-to-air ratio', 'Warms the engine oil'], scene: { view: 'knobs', hl: 'carb' } }, rng);
    }
    return choose(item, { q: 'Carburetor ice is possible and you are about to close the throttle for a long descent. When should carburetor heat go on?', right: 'Before you close the throttle',
      wrong: ['Only after the engine runs rough', 'Never with the throttle closed', 'Only on the ground'], scene: { view: 'knobs', hl: 'carb' } }, rng);
  },
  trim: (item, rng) => {
    const k = pick(rng, ['need', 'tab', 'why']);
    if (k === 'need') {
      const back = rng() < 0.5;
      return choose(item, { q: `You keep holding ${back ? 'back' : 'forward'} pressure on the control wheel to stay level. What trim do you need?`,
        right: back ? 'Nose-up trim' : 'Nose-down trim', wrong: ['Nose-up trim', 'Nose-down trim', 'No trim; keep holding it'], scene: { view: 'trim' } }, rng);
    }
    if (k === 'tab') {
      const up = rng() < 0.5;
      const r = surfaceResponse(up ? 'trim-nose-up' : 'trim-nose-down');
      return choose(item, { q: `You roll the trim wheel to ${up ? 'nose-up' : 'nose-down'}. Which way does the elevator trim tab move?`, right: DIR[r.trimTab],
        wrong: ['Up', 'Down', 'It does not move'], scene: { view: 'trim', set: up ? 'up' : 'down' },
        detail: 'The tab moves opposite to the way it pushes the elevator: tab down pushes the elevator up, and the nose comes up.' }, rng);
    }
    return choose(item, { q: 'When do you trim?', right: 'After setting attitude and power, until no pressure is needed',
      wrong: ['Before takeoff only', 'Instead of using the control wheel', 'Only when the engine fails'], scene: { view: 'trim' } }, rng);
  },
  steer: (item, rng) => {
    if (rng() < 0.5) {
      return choose(item, { q: 'How do you steer a typical tricycle-gear trainer while taxiing?', right: 'Rudder pedals (and brakes)',
        wrong: ['Turn the control wheel', 'The ailerons', 'The throttle alone'], scene: { view: 'pedals' } }, rng);
    }
    return choose(item, { q: 'With full rudder pedal already in, you need a tighter taxi turn. What helps?', right: 'Brake on the inside of the turn',
      wrong: ['Turn the control wheel further', 'Extend the flaps', 'Pull the mixture'], scene: { view: 'pedals' } }, rng);
  }
};

export function makePrompt(itemId, rng) {
  const item = BY_ID.get(itemId);
  if (!item) throw new Error('unknown item ' + itemId);
  if (item.group === 'parts' || item.group === 'surfaces') {
    if (EXTRA[itemId] && rng() < 0.3) return EXTRA[itemId](item, rng);
    return partPrompt(item, rng);
  }
  if (item.group === 'axes') return axisPrompt(item, rng);
  if (item.group === 'hands') return HANDS[itemId](item, rng);
  return PANEL[itemId](item, rng);
}

function introFor(item) {
  const scene = item.scene || { view: PART_VIEW[item.id], hl: [item.id], labels: true };
  return { title: item.title, text: item.text, scene, answer: item.answer };
}

const GROUP_IDS = ['parts', 'surfaces', 'axes', 'hands', 'panel'];
const POOLS = Object.fromEntries(GROUP_IDS.map((g) => [g, ITEMS.filter((i) => i.group === g).map((i) => i.id)]));

export const course = {
  id: 'parts',
  kind: 'visual',
  title: 'Airplane parts and what each control does',
  summary: 'The main parts of a typical trainer, the control surfaces, the three axes, and what the control wheel, rudder pedals, throttle, mixture, carburetor heat and trim do. Drawn live; a study aid in plain words.',
  items: ITEMS,
  pools: { ...POOLS, all: ITEMS.map((i) => i.id) },
  startSet: { parts: 3, surfaces: 2, axes: 2, hands: 2, panel: 2 },
  levels: [
    { id: 'parts', title: 'Main parts', pool: 'parts', single: true, make: (ctx) => makePrompt(ctx.pick('parts').id, ctx.rng) },
    { id: 'surfaces', title: 'Control surfaces', pool: 'surfaces', single: true, make: (ctx) => makePrompt(ctx.pick('surfaces').id, ctx.rng) },
    { id: 'axes', title: 'The three axes', pool: 'axes', single: true, make: (ctx) => makePrompt(ctx.pick('axes').id, ctx.rng) },
    { id: 'hands', title: 'Wheel and pedals', pool: 'hands', single: true, make: (ctx) => makePrompt(ctx.pick('hands').id, ctx.rng) },
    { id: 'panel', title: 'Engine, trim, taxi', pool: 'panel', single: true, make: (ctx) => makePrompt(ctx.pick('panel').id, ctx.rng) }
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
  keysLine: 'Choices: 1-4 · Control wheel: arrows (↑ push, ↓ pull, ← →) or 1-4 · ?: show the answer · Esc: pause',
  sources: [
    { title: "Pilot's Handbook of Aeronautical Knowledge, FAA-H-8083-25C: Chapter 3 Aircraft Construction (major components, fuselage, wings, empennage, landing gear, powerplant), Chapter 6 Flight Controls (figure 6-4 axes; ailerons, adverse yaw, elevator, rudder, flaps, trim tabs), Chapter 7 Aircraft Systems (throttle, mixture control, carburetor heat). The B revision teaches the same.", url: 'https://www.faa.gov/regulations_policies/handbooks_manuals/aviation/phak' },
    { title: 'Airplane Flying Handbook, FAA-H-8083-3C: Chapter 2 Ground Operations (taxiing: steering with rudder pedals and brakes), Chapter 3 Basic Flight Maneuvers (effect and use of flight controls; level turns), Chapter 9 Approaches and Landings (what flaps do on an approach)', url: 'https://www.faa.gov/regulations_policies/handbooks_manuals/aviation/airplane_handbook' }
  ]
};

export default course;
