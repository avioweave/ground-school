// Airplane parts and what each control does: the main parts of a typical
// trainer, the control surfaces, the three axes, and what the pilot's
// controls (control wheel, rudder pedals, throttle, mixture, carburetor heat,
// trim) do. Plain-language summaries of the FAA handbooks (PHAK chapters 3,
// 6 and 7; Airplane Flying Handbook chapters 2 and 3). Own words. Every airplane picture is the AvioWeave Hangar's
// Spindle trainer rendered live in 3D (src/lib/plane3d.js): a high-wing trainer with a lift strut under each wing,
// fixed tricycle gear and a cabin door on each side. Captions must be true of Spindle (test/plane3d.test.mjs checks
// SPINDLE_FACTS and banned phrases). The 'types' level compares it with the hangar's second trainer, Needle (low
// cantilever wing, retractable gear, sliding canopy), side by side (spec.compare) or one at a time (spec.model).
// Spindle's own cabin has no engine knobs, rudder pedals, trim wheel or flap switch: those come from the AvioWeave
// Cockpit library (vendor/avioweave-cockpit, 0.4.0) as separate 3D cockpit parts beside the airplane, driving it
// (spec.cockpit in src/lib/plane3d.js). Questions show them still (or alone) so motion never gives the answer.

import { mountPlane, planeThumb } from '../../lib/plane3d.js';
import { NOT_ON_SPINDLE } from '../../lib/plane3d-parts.js';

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

// ---------------- cockpit parts (avioweave-cockpit 0.4.0 beside Spindle) ----------------
/** The engine knobs (carb heat, throttle, mixture: a fixed-pitch trainer) beside Spindle's nose. `move` runs that knob's
 * loop (intros); questions show them still. `placards: false` hides the engraved names (shape and color only). */
function engineScene(kind, { move = false, placards = true, only = false } = {}) {
  const still = { throttle: { throttle: 1 }, mixture: { throttle: 0.6, mixture: 0.5 }, carbHeat: { throttle: 0.6, carbHeat: 0 } }[kind];
  const cockpit = { part: 'engine', focus: kind, set: { throttle: 0.6, mixture: 1, carbHeat: 1 }, placards };
  if (move) Object.assign(cockpit, { move: kind, still });
  if (only) return P({ view: 'cockpit', cockpit: { ...cockpit, set: { throttle: 1, mixture: 1, carbHeat: 1 } }, cockpitOnly: true, alt: 'Three engine control knobs on the panel, seen from the pilot\'s seat, with no names on them' });
  return P({ view: 'nose', hl: ['propeller'], cockpit, caption: move, alt: move ? 'The engine knobs beside the airplane\'s nose, one knob pulled out and pushed in, the propeller following'
    : 'The engine knobs on the panel beside the airplane\'s nose' });
}
/** The rudder pedals alone, from the pilot's seat (questions: still, or easing from even to `set` and back). */
const pedalsOnly = (set, move = 'to') => P({ view: 'cockpit', cockpit: { part: 'pedals', set, move }, cockpitOnly: true, alt: 'The two foot pedals seen from behind, where the pilot sits' });
/** Knob descriptions for "which knob is it?" (14 CFR 23.781 shapes; black/red are the usual colors, a convention). */
export const KNOB_LOOK = {
  throttle: 'The smooth, round black knob',
  mixture: 'The red knob with a serrated edge',
  carbHeat: 'The small square-cornered gray knob'
};

// ---------------- items ----------------
const I = (id, short, label, group, title, text, answer, extra = {}) => ({ id, short, label, group, title, text, answer, ...extra });
export const ITEMS = [
  // the main parts (PHAK ch. 3)
  I('fuselage', 'FUS', 'Fuselage', 'parts', 'The fuselage: the body',
    'The fuselage is the central body of the airplane. It carries the crew, passengers and cargo, and the wings and tail are attached to it.', 'Fuselage',
    { name: 'Fuselage', job: 'Carries the people and cargo; the wings and tail attach to it' }),
  I('wing', 'WING', 'Wing', 'parts', 'The wings: the main lifting surfaces',
    'The wings are airfoils attached to each side of the fuselage. They are the main lifting surfaces that hold the airplane up in flight. The wing may be mounted on top of the fuselage (high wing), in the middle (mid wing), or below it (low wing). This trainer has a high wing, braced by a strut under each side.', 'Wing',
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
    'The landing gear holds the airplane up when parked, taxiing, taking off and landing. Many trainers have tricycle gear: two main wheels and a nosewheel. Gear with the third wheel at the tail is called conventional (tailwheel) gear. This trainer has fixed tricycle gear that stays down; some trainers have retractable gear that folds up in flight.', 'Landing gear',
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
    { name: 'Flap', job: 'More lift and drag, for slower flight and a steeper approach',
      scene: P({ view: 'wing-rear', hl: ['flaps'], cockpit: { part: 'flaps', move: true, set: { deg: 0 }, still: { deg: 20 } }, caption: true, alt: 'The flap switch run down notch by notch and back up beside the wings seen from behind, the flaps following' }) }),
  I('trimtab', 'TAB', 'Trim tab', 'surfaces', 'Trim tabs take the pressure off',
    'A trim tab is a small hinged surface on the trailing edge of a control surface, set from the cockpit. It holds the control surface where you want it, so you do not have to keep pushing or pulling. Most trainers have one on the elevator.', 'Trim tab',
    { name: 'Trim tab', job: 'Relieves the pressure you would otherwise hold on the controls' }),
  // the three axes (PHAK figure 6-4)
  I('roll', 'ROLL', 'Roll', 'axes', 'Roll: around the longitudinal axis',
    'Roll is the wings tipping up and down, around the longitudinal axis, a line from the nose to the tail. The ailerons control roll.', 'Roll · longitudinal axis · ailerons',
    { surface: 'aileron', axis: 'longitudinal' }),
  I('pitch', 'PTCH', 'Pitch', 'axes', 'Pitch: around the lateral axis',
    'Pitch is the nose moving up and down, around the lateral axis, a line from wingtip to wingtip. The elevator controls pitch.', 'Pitch · lateral axis · elevator',
    { surface: 'elevator', axis: 'lateral' }),
  I('yaw', 'YAW', 'Yaw', 'axes', 'Yaw: around the vertical axis',
    'Yaw is the nose moving left and right, around the vertical axis, a line straight down through the airplane. The rudder controls yaw.', 'Yaw · vertical axis · rudder',
    { surface: 'rudder', axis: 'vertical' }),
  // the pilot's hands and feet (PHAK ch. 6, AFH ch. 3)
  I('wheel-pitch', 'NOSE', 'Control wheel: back and forward', 'hands', 'Pull back: nose up. Push: nose down',
    'Pulling the control wheel back (toward you) raises the trailing edge of the elevator; the tail goes down and the nose comes up. Pushing it forward does the opposite: nose down.', 'Back = nose up; forward = nose down',
    { scene: P({ view: 'left-close', hl: ['elevator'], yoke: 'pitch', caption: true, alt: 'The control wheel pulled back and pushed forward, and the airplane from the left side with its elevator following' }) }),
  I('wheel-roll', 'BANK', 'Control wheel: turning it', 'hands', 'Turn the wheel the way you want to bank',
    'Turning the control wheel right raises the right aileron and lowers the left one: the right wing goes down and the airplane rolls right. Turning it left does the opposite.', 'Wheel right = right aileron up, roll right',
    { scene: P({ view: 'wing-rear', hl: ['aileron'], yoke: 'roll', caption: true, alt: 'The control wheel turned left and right, and the airplane from behind with its ailerons following' }) }),
  I('pedals', 'PED', 'Rudder pedals', 'hands', 'Push a pedal: the nose yaws that way',
    'Pushing the left rudder pedal moves the rudder to the left and yaws the nose to the left. Pushing the right pedal yaws the nose right.', 'Left pedal = rudder left = nose left',
    { scene: P({ view: 'tail-above', hl: ['rudder'], cockpit: { part: 'pedals', move: 'yaw', set: { yaw: 0 }, still: { yaw: -1 } }, caption: true, alt: 'The rudder pedals pushed left and right beside the tail seen from behind and above, the rudder following' }), note: NOT_ON_SPINDLE['rudder-pedals'] }),
  I('turn', 'TURN', 'What turns the airplane', 'hands', 'Bank to turn',
    'In flight the airplane turns because it is banked: the wings tilt and part of their lift pulls the airplane sideways. You bank with the ailerons. The rudder does not turn the airplane; it keeps the turn coordinated.', 'Bank with the ailerons; the tilted lift turns it',
    { scene: P({ view: 'rear', flight: true, attitude: { bank: 20 }, yoke: { roll: 1 }, caption: true, alt: 'The airplane in flight seen from behind, banked to the right, and the control wheel turned right' }) }),
  I('adverse', 'ADV', 'Adverse yaw', 'hands', 'Adverse yaw: rudder with aileron',
    'When you roll with the ailerons, the rising wing has more drag, so the nose first swings away from the turn. This is adverse yaw. Add rudder in the direction of the turn to keep the nose pointed where you are going.', 'Nose swings away from the turn; add rudder toward the turn',
    { scene: P({ view: 'rear', flight: true, attitude: { bank: -14 }, pose: { controls: { aileron: -0.7 } }, hl: ['aileron'], alt: 'The airplane in flight seen from behind, rolling left with the ailerons' }) }),
  // engine, trim and taxi controls (PHAK ch. 6 and 7, AFH ch. 2)
  I('throttle', 'THR', 'Throttle', 'panel', 'The throttle sets power',
    'The throttle controls how much fuel and air go into the engine, and so the engine power: push it in for more. It is usually a smooth, round black knob. With a fixed-pitch propeller you see the result on the tachometer (rpm).', 'Engine power (fuel and air into the engine)',
    { scene: engineScene('throttle', { move: true }), note: NOT_ON_SPINDLE.throttle }),
  I('mixture', 'MIX', 'Mixture', 'panel', 'The mixture sets fuel to air',
    'The mixture control sets the ratio of fuel to air: in is full rich, all the way out (idle cutoff) stops the engine. It is usually a red knob with a serrated edge. As you climb, the air thins and the mixture gets too rich, so you lean it (less fuel).', 'The fuel-to-air ratio; lean it as you climb',
    { scene: engineScene('mixture', { move: true }), note: NOT_ON_SPINDLE.throttle }),
  I('carb', 'HEAT', 'Carburetor heat', 'panel', 'Carburetor heat stops ice',
    'Carburetor heat warms the air before it reaches the carburetor, to keep ice from forming there (it can also melt a little ice already formed). Pull its square-cornered knob out for heat. If ice is possible and you are about to close the throttle, turn the heat on first.', 'Warms the intake air to stop carburetor ice',
    { scene: engineScene('carbHeat', { move: true }), note: NOT_ON_SPINDLE.throttle }),
  I('trim', 'TRIM', 'Elevator trim', 'panel', 'Trim: set it and relax',
    'Set the attitude and power first, then trim until you no longer hold pressure. If you keep pulling back, you need nose-up trim. Nose-up trim moves the elevator trim tab down: the tab moves opposite to the elevator.', 'Holding back pressure? Trim nose-up',
    { scene: P({ view: 'tail', hl: ['trimtab'], cockpit: { part: 'trim', move: true, set: { trim: 0 }, still: { trim: 1 } }, caption: true, alt: 'The trim wheel rolled nose up and nose down beside the tail up close, the elevator trim tab following' }), note: NOT_ON_SPINDLE['trim-wheel'] }),
  I('steer', 'TAXI', 'Steering on the ground', 'panel', 'Steer with your feet on the ground',
    'On the ground you steer most trainers with the rudder pedals, which turn the nosewheel; the toe brakes tighten a turn and slow you. The control wheel is not for steering: at taxi speed the ailerons and elevator do little for direction.', 'Rudder pedals (and brakes), not the control wheel',
    { scene: P({ view: 'gear', hl: ['nosewheel'], cockpit: { part: 'pedals', move: 'steer', set: { yaw: 0 }, still: { yaw: 0, brakeRight: 1 } }, caption: true, alt: 'The rudder pedals and toe brakes pressed in turn beside the nosewheel, which steers with the pedals' }) }),
  // airplane types (PHAK ch. 3): this trainer (left) beside the hangar's low-wing trainer (right)
  I('wingpos', 'HILO', 'High or low wing', 'types', 'High wing or low wing',
    'A high wing is attached on top of the fuselage, like this trainer\'s (left). A low wing is attached below it, like the second trainer\'s (right). A mid wing sits in between.', 'High wing: on top · low wing: below',
    { scene: P({ view: 'front', compare: true, hl: ['wing'], alt: 'Two trainers from the front, side by side, their wings highlighted' }),
      right: (m) => (m === 'spindle' ? 'On top of the fuselage (high wing)' : 'Below the fuselage (low wing)'),
      options: ['On top of the fuselage (high wing)', 'Below the fuselage (low wing)', 'Through the middle (mid wing)'], view: 'front', q: 'Where is this airplane\'s wing attached?' }),
  I('gearkind', 'RETR', 'Fixed or retractable gear', 'types', 'Fixed gear or retractable gear',
    'Fixed gear stays down all the time, like this trainer\'s (left, in flight). Retractable gear folds up after takeoff to cut drag, like the second trainer\'s (right); its pilot lowers it again before landing, and it needs a gear position indicator.', 'Fixed: always down · retractable: folds up',
    { scene: P({ view: 'q-front', compare: true, flight: true, hl: ['gear'], alt: 'Two trainers in flight, side by side: one with its wheels down, one with no wheels showing' }),
      right: (m) => (m === 'spindle' ? 'Fixed gear (always down)' : 'Retractable gear (folds up)'),
      options: ['Fixed gear (always down)', 'Retractable gear (folds up)', 'Floats', 'Skids'], view: 'q-front', flight: true, q: 'This airplane is flying. What kind of landing gear does it have?' }),
  I('bracing', 'STRT', 'Struts or cantilever', 'types', 'Strut-braced wing or cantilever wing',
    'Many high-wing airplanes brace each wing with a strut from the wing to the lower fuselage, like this trainer (left). A cantilever wing has no outside bracing: spars inside the wing carry the load, like the second trainer\'s low wing (right).', 'Strut: outside brace · cantilever: none',
    { scene: P({ view: 'front', compare: true, hl: ['struts'], alt: 'Two trainers from the front, side by side, one with its wing braces highlighted' }),
      right: (m) => (m === 'spindle' ? 'A strut under each wing' : 'No outside braces (cantilever)'),
      options: ['A strut under each wing', 'No outside braces (cantilever)', 'Wires between two wings'], view: 'front', q: 'How is this airplane\'s wing held to the fuselage?' }),
  I('entry', 'DOOR', 'Doors or canopy', 'types', 'Cabin doors or a canopy',
    'This trainer has a cabin door on each side, hinged at its front edge, each with a window (left). The second trainer has a clear canopy that slides back to let you climb in (right).', 'Doors: hinged at the side · canopy: slides back',
    { scene: P({ view: 'q-front', zoom: 0.55, compare: true, pose: { doors: 1 }, alt: 'Two trainers from the front left, side by side, both opened to let people in' }),
      right: (m) => (m === 'spindle' ? 'Through a door on each side' : 'Under a canopy that slides back'),
      options: ['Through a door on each side', 'Under a canopy that slides back', 'Through a door at the back'], view: 'q-front', zoom: 0.6, pose: { doors: 1 }, q: 'How do people get into this airplane?' })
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
  steer: "Steer on the ground with the rudder pedals (nosewheel) and brakes, not the control wheel.",
  wingpos: "High wing: attached on top of the fuselage. Low wing: attached below it. Mid wing: in between.",
  gearkind: "Fixed gear stays down; retractable gear folds up in flight and must be lowered before landing.",
  bracing: "A strut braces a wing from outside; a cantilever wing has no outside braces, only spars inside.",
  entry: "Some trainers have a door on each side of the cabin; others have a canopy that slides back."
};
// Every card's one-line MISS text is also its why line (shown after a miss when a question has none of its own).
for (const it of ITEMS) if (MISS[it.id]) it.why = MISS[it.id];

const BY_ID = new Map(ITEMS.map((i) => [i.id, i]));
// A 3D scene (src/lib/plane3d.js spec) wrapped for the page: { plane: spec }.
function P(spec) { return { plane: spec }; }
const PART_IDS = ITEMS.filter((i) => i.group === 'parts').map((i) => i.id);
const SURFACE_IDS = ITEMS.filter((i) => i.group === 'surfaces').map((i) => i.id);
// Highlighting a group also lights its pieces, so those may not be wrong options.
const OVERLAP = { empennage: ['hstab', 'vstab'], hstab: ['empennage'], vstab: ['empennage'] };

// ---------------- prompts ----------------
function choose(item, { q, right, wrong, scene = null, detail, hint }, rng) {
  const opts = shuffle(rng, uniq([right, ...wrong.filter((w) => w !== right)]).slice(0, 4));
  const ans = opts.indexOf(right);
  return {
    label: item.label, items: [item.id], question: q, hint: hint || `Press 1-${opts.length}.`, scene, why: detail || MISS[item.id],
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

// Which camera shows each part best, and which parts move (they loop in intros and "what does it do" questions).
export const PART_VIEW = {
  fuselage: 'q-front', wing: 'q-front', empennage: 'q-rear', hstab: 'q-rear', vstab: 'q-rear', gear: 'gear', powerplant: 'nose',
  aileron: 'wing-rear', elevator: 'tail', rudder: 'tail', flaps: 'wing-rear', trimtab: 'tail'
};
const MOVES = { aileron: { surface: 'aileron' }, elevator: { surface: 'elevator' }, rudder: { surface: 'rudder' }, flaps: { surface: 'flaps', amp: 1, period: 3.4 }, trimtab: { surface: 'trim', amp: 1, period: 3.2 } };
const VIEW_ALT = { 'q-front': 'from the front left', 'q-rear': 'from behind on the left', gear: 'from low in front', nose: 'up close at the nose', 'wing-rear': 'from behind and above', tail: 'up close at the tail', 'tail-rear': 'from behind the tail', left: 'from the left side', rear: 'from behind', top: 'from above' };
/** The 3D scene for a part: its best view, the part highlighted; `move` = its surface moves back and forth. No label. */
export function partScene(id, { move = false, view = PART_VIEW[id] } = {}) {
  const spec = { view, hl: [id], alt: `The airplane ${VIEW_ALT[view] || ''}, one part highlighted`.replace('  ', ' ') };
  if (move && MOVES[id]) spec.loop = { amp: 0.9, period: 2.8, ...MOVES[id] };
  return P(spec);
}
const AXIS_VIEW = { longitudinal: 'q-rear', lateral: 'left', vertical: 'top' };
/** The axis line through the CG, the airplane rocking about it (still frame with reduced motion). */
export function axisScene(axis) {
  return P({ view: AXIS_VIEW[axis], flight: true, axis, swing: { deg: axis === 'vertical' ? 12 : 15, period: 3.2 }, alt: 'The airplane in flight rocking about a line through its center of gravity, with a curved arrow' });
}
/** The cockpit library's 3D control wheel alone (yokeOnly), easing from center to `to` and back. No caption. */
const wheelScene = (to) => P({ view: 'cockpit', yoke: to, yokeOnly: true, alt: 'The control wheel, seen from the pilot\'s seat, moving' });
const neutral = (view, extra = {}) => P({ view, flight: true, alt: `The airplane in flight ${VIEW_ALT[view] || ''}`, ...extra });

function partPrompt(item, rng) {
  const pool = item.group === 'parts' ? PART_IDS : SURFACE_IDS;
  const others = shuffle(rng, pool.filter((id) => id !== item.id && !(OVERLAP[item.id] || []).includes(id)));
  if (rng() < 0.5) {
    return choose(item, { q: item.group === 'parts' ? 'What is the highlighted part called?' : 'What is the highlighted control surface called?',
      right: item.name, wrong: others.map((id) => BY_ID.get(id).name), scene: partScene(item.id) }, rng);
  }
  // "What does it do?": a control surface moves, so the motion is part of the picture
  return choose(item, { q: item.group === 'parts' ? 'What is the highlighted part for?' : 'What does the highlighted surface do? (Watch it move.)',
    right: item.job, wrong: others.map((id) => BY_ID.get(id).job), scene: partScene(item.id, { move: item.group === 'surfaces' }) }, rng);
}

const EXTRA = {
  // still pictures: the motion would show the answer
  aileron: (item, rng) => choose(item, { q: 'How do the two ailerons move when you turn the control wheel?', right: 'Opposite to each other',
    wrong: ['Both up together', 'Both down together', 'Only the one on the low wing moves'], scene: partScene('aileron') }, rng),
  // the flap switch has just gone DOWN (flaps still at 0): the wings have not moved yet, so the picture can't answer it
  flaps: (item, rng) => choose(item, { q: 'The pilot puts the flap switch down to extend the flaps. The flaps on both wings:', right: 'Move down together',
    wrong: ['Move opposite to each other', 'Move up together', 'Fold back into the fuselage'],
    scene: P({ ...partScene('flaps').plane, cockpit: { part: 'flaps', set: { deg: 0, command: 1 } }, alt: 'The flap switch beside the wings seen from behind and above, one part highlighted' }) }, rng),
  // no picture: highlighting the tab would point at the answer
  trimtab: (item, rng) => choose(item, { q: 'Where is a trim tab found?', right: 'On the trailing edge of a control surface',
    wrong: ['On the leading edge of the wing', 'On the propeller', 'Under the fuselage'] }, rng),
  gear: (item, rng) => choose(item, { q: 'Two main wheels and a nosewheel. What is this landing gear called?', right: 'Tricycle gear',
    wrong: ['Conventional (tailwheel) gear', 'Retractable floats', 'Skids'], scene: partScene('gear'),
    detail: 'Nosewheel = tricycle gear; a wheel at the tail instead = conventional, or tailwheel, gear.' }, rng)
};

function axisPrompt(item, rng) {
  const surf = AXES[item.surface];
  const scene = axisScene(item.axis);
  const kind = pick(rng, ['motion', 'axis', 'surface']);
  if (kind === 'motion') return choose(item, { q: 'The airplane rocks the way the curved arrow shows. What is this motion called?', right: surf.motion, wrong: ['Roll', 'Pitch', 'Yaw'], scene }, rng);
  if (kind === 'axis') return choose(item, { q: 'It turns about the bright line through its center of gravity. Which axis is that?', right: surf.axis, wrong: ['Longitudinal axis', 'Lateral axis', 'Vertical axis'], scene }, rng);
  const name = { aileron: 'The ailerons', elevator: 'The elevator', rudder: 'The rudder' };
  // the moving surface would give it away, so this one turns the axis line on without the rocking
  const still = P({ ...scene.plane, swing: undefined, attitude: { longitudinal: { bank: 14 }, lateral: { pitch: 10 }, vertical: { yaw: 10 } }[item.axis] });
  return choose(item, { q: 'Which control surface turns the airplane about the bright line (the curved arrow shows the motion)?', right: name[item.surface], wrong: [...Object.values(name), 'The flaps'], scene: still }, rng);
}

const DIR = { up: 'Up', down: 'Down', left: 'Left', right: 'Right' };
const HANDS = {
  'wheel-pitch': (item, rng) => {
    const k = pick(rng, ['keys-up', 'keys-down', 'elevator', 'nose']);
    if (k === 'keys-up') return wheelKeys(item, { q: 'You want the nose to come up. What do you do with the control wheel?', want: 'back', scene: neutral('left', { attitude: { pitch: 10 } }) });
    if (k === 'keys-down') return wheelKeys(item, { q: 'You want the nose to go down. What do you do with the control wheel?', want: 'forward', scene: neutral('left', { attitude: { pitch: -8 } }) });
    const back = rng() < 0.5;
    const r = surfaceResponse(back ? 'wheel-back' : 'wheel-forward');
    // the 3D control wheel alone, moving one way and back (seen from the pilot's seat); no caption
    const scene = wheelScene({ pitch: back ? 1 : -1 });
    if (k === 'elevator') {
      return choose(item, { q: `The control wheel moves as shown. Which way does the elevator's trailing edge move?`,
        right: DIR[r.elevator], wrong: ['Up', 'Down', 'Left', 'Right'], scene }, rng);
    }
    return choose(item, { q: 'The control wheel moves as shown. Where does the nose go?', right: `Nose ${r.nose}`,
      wrong: ['Nose up', 'Nose down', 'Nose left', 'Nose right'], scene }, rng);
  },
  'wheel-roll': (item, rng) => {
    const k = pick(rng, ['keys', 'aileron', 'roll']);
    const turn = rng() < 0.5 ? 'left' : 'right';
    const r = surfaceResponse(`wheel-${turn}`);
    if (k === 'keys') {
      const low = rng() < 0.5 ? 'left' : 'right';
      return wheelKeys(item, { q: `You want to lower the ${low} wing. What do you do with the control wheel?`, want: low, scene: neutral('rear') });
    }
    if (k === 'aileron') {
      return choose(item, { q: 'The control wheel turns as shown (from the pilot\'s seat). Which aileron goes up?', right: r.rightAileron === 'up' ? 'The right aileron' : 'The left aileron',
        wrong: ['The right aileron', 'The left aileron', 'Both ailerons', 'Neither aileron'], scene: wheelScene({ roll: turn === 'right' ? 1 : -1 }) }, rng);
    }
    return choose(item, { q: 'The control wheel turns as shown (from the pilot\'s seat). What does the airplane do?', right: `Rolls ${r.roll}, ${r.roll} wing down`,
      wrong: ['Rolls left, left wing down', 'Rolls right, right wing down', 'Nose goes up', 'Nose goes down'], scene: wheelScene({ roll: turn === 'right' ? 1 : -1 }) }, rng);
  },
  pedals: (item, rng) => {
    // The cockpit library's pedals (a separate 3D part: Spindle's cabin has none). Seen from behind, so left is left.
    const side = rng() < 0.5 ? 'left' : 'right';
    const r = surfaceResponse(`pedal-${side}`), yaw = side === 'right' ? 1 : -1;
    if (rng() < 0.5) {
      // the pedals alone (like the control-wheel questions): the airplane would show the answer
      return choose(item, { q: 'The rudder pedals move as shown (seen from behind, where the pilot sits). Which way does the nose yaw?', right: `Nose ${r.nose}`,
        wrong: ['Nose left', 'Nose right', 'Nose up', 'Nose down'], scene: pedalsOnly({ yaw }) }, rng);
    }
    // the rudder deflected (still); pick the pedals that did it from three still pictures of the pedals alone
    const scene = P({ view: 'tail-above', hl: ['rudder'], pose: { controls: { rudder: yaw * 0.9 } }, alt: 'The tail from behind and above, the rudder deflected to one side' });
    const pics = shuffle(rng, [{ id: 'left', yaw: -1 }, { id: 'right', yaw: 1 }, { id: 'even', yaw: 0 }]);
    const ans = pics.findIndex((p) => p.id === side);
    const words = { left: 'left pedal forward', right: 'right pedal forward', even: 'pedals even' };
    return {
      label: item.label, items: [item.id], question: 'The rudder has moved as shown (seen from behind and above). Which picture shows the pedals (seen from behind, where the pilot sits)?',
      hint: `Press 1-${pics.length}.`, scene,
      answer: { type: 'choose', options: pics.map((p, k) => ({ label: `Picture ${k + 1}`, scene: pedalsOnly({ yaw: p.yaw }, null), size: 120 })) },
      text: `Picture ${ans + 1} (${words[side]})`, solution: ans,
      why: MISS[item.id], check: (i) => ({ correct: Number(i) === ans, expected: `Picture ${ans + 1} (${words[side]})`, detail: MISS[item.id] })
    };
  },
  turn: (item, rng) => {
    const scene = neutral('rear', { attitude: { bank: 20 } });
    if (rng() < 0.5) {
      return choose(item, { q: 'In flight, which controls start a turn by banking the wings?', right: 'The ailerons (turn the control wheel)',
        wrong: ['The rudder alone (pedals)', 'The elevator (pull back)', 'The flaps'], scene }, rng);
    }
    return choose(item, { q: 'Once the airplane is banked, what makes it turn?', right: 'Part of the wing\'s lift, tilted sideways',
      wrong: ['The rudder pushing the tail around', 'The propeller pulling sideways', 'The flaps'], scene }, rng);
  },
  adverse: (item, rng) => {
    if (rng() < 0.5) {
      const turn = rng() < 0.5 ? 'left' : 'right';
      return choose(item, { q: `You roll into a ${turn} bank with the ailerons and no rudder. Which way does the nose first swing?`, right: 'Away from the turn',
        wrong: ['Into the turn', 'Straight up', 'It does not swing'], scene: neutral('rear', { attitude: { bank: turn === 'right' ? 14 : -14 }, yoke: { roll: turn === 'right' ? 0.8 : -0.8 } }),
        detail: 'The rising wing has more lift and drag, so the nose swings away from the turn. Rudder toward the turn fixes it.' }, rng);
    }
    // the pedals even (no rudder yet) beside the airplane rolling right with the ailerons: the picture asks, it doesn't answer
    return choose(item, { q: 'What do you use to stop adverse yaw while rolling into a turn?', right: 'Rudder in the direction of the turn',
      wrong: ['Rudder away from the turn', 'More elevator back pressure', 'Less power'],
      scene: neutral('rear', { attitude: { bank: 14 }, pose: { controls: { aileron: 0.7 } }, cockpit: { part: 'pedals', set: { yaw: 0 } }, alt: 'The airplane in flight seen from behind, rolling right, and the rudder pedals even' }) }, rng);
  }
};

// The engine knobs are the cockpit library's plungers (a separate 3D part beside Spindle's nose), always still in
// questions. "Which knob is it?" hides the placards: pilots find these knobs by shape and color.
const whichKnob = (item, kind, rng) => choose(item, { q: `Pilots find engine knobs by feel and look. Which of these knobs is usually the ${{ throttle: 'throttle', mixture: 'mixture control', carbHeat: 'carburetor heat' }[kind]}?`,
  right: KNOB_LOOK[kind], wrong: Object.values(KNOB_LOOK), scene: engineScene(kind, { placards: false, only: true }),
  detail: 'Throttle: smooth, round and usually black. Mixture: usually red with a serrated edge. Carburetor heat: square-cornered.' }, rng);
const PANEL = {
  throttle: (item, rng) => {
    const k = pick(rng, ['what', 'tach', 'which']);
    if (k === 'which') return whichKnob(item, 'throttle', rng);
    if (k === 'what') {
      return choose(item, { q: 'What does the throttle control?', right: 'Engine power (fuel and air into the engine)',
        wrong: ['The ratio of fuel to air', 'Warm air for the carburetor', 'The elevator trim'], scene: engineScene('throttle') }, rng);
    }
    return choose(item, { q: 'In an airplane with a fixed-pitch propeller, which gauge shows what the throttle is doing?', right: 'The tachometer (rpm)',
      wrong: ['The airspeed indicator', 'The fuel gauge', 'The heading indicator'], scene: engineScene('throttle') }, rng);
  },
  mixture: (item, rng) => {
    const k = pick(rng, ['what', 'lean', 'which']);
    if (k === 'which') return whichKnob(item, 'mixture', rng);
    if (k === 'what') {
      return choose(item, { q: 'What does the mixture control set?', right: 'The ratio of fuel to air',
        wrong: ['Engine power (fuel and air into the engine)', 'Warm air for the carburetor', 'The elevator trim'], scene: engineScene('mixture') }, rng);
    }
    return choose(item, { q: 'You climb to a high cruising altitude. The air is thinner, so the mixture is now too rich. What do you do?', right: 'Lean the mixture (less fuel)',
      wrong: ['Make the mixture richer', 'Pull the carburetor heat', 'Trim nose-down'], scene: engineScene('mixture') }, rng);
  },
  carb: (item, rng) => {
    const k = pick(rng, ['what', 'when', 'which']);
    if (k === 'which') return whichKnob(item, 'carbHeat', rng);
    if (k === 'what') {
      return choose(item, { q: 'What does the carburetor heat control do?', right: 'Warms the intake air to stop carburetor ice',
        wrong: ['Heats the cabin', 'Sets the fuel-to-air ratio', 'Warms the engine oil'], scene: engineScene('carbHeat') }, rng);
    }
    return choose(item, { q: 'Carburetor ice is possible and you are about to close the throttle for a long descent. When should carburetor heat go on?', right: 'Before you close the throttle',
      wrong: ['Only after the engine runs rough', 'Never with the throttle closed', 'Only on the ground'], scene: engineScene('carbHeat') }, rng);
  },
  trim: (item, rng) => {
    const k = pick(rng, ['need', 'tab', 'why']);
    if (k === 'need') {
      const back = rng() < 0.5;
      return choose(item, { q: `You keep holding ${back ? 'back' : 'forward'} pressure on the control wheel to stay level. What trim do you need?`,
        right: back ? 'Nose-up trim' : 'Nose-down trim', wrong: ['Nose-up trim', 'Nose-down trim', 'No trim; keep holding it'] }, rng);
    }
    if (k === 'tab') {
      const up = rng() < 0.5;
      const r = surfaceResponse(up ? 'trim-nose-up' : 'trim-nose-down');
      // the trim wheel alone, rolled that way (still): the tab beside it would show the answer
      return choose(item, { q: `You roll the trim wheel to ${up ? 'nose-up' : 'nose-down'} as shown. Which way does the elevator trim tab's trailing edge move?`, right: DIR[r.trimTab],
        wrong: ['Up', 'Down', 'It does not move'], scene: P({ view: 'cockpit', cockpit: { part: 'trim', set: { trim: up ? 1 : -1 } }, cockpitOnly: true, alt: 'The trim wheel on its pedestal, seen from the pilot\'s seat' }),
        detail: 'The tab moves opposite to the way it pushes the elevator: tab down pushes the elevator up, and the nose comes up.' }, rng);
    }
    return choose(item, { q: 'When do you trim?', right: 'After setting attitude and power, until no pressure is needed',
      wrong: ['Before takeoff only', 'Instead of using the control wheel', 'Only when the engine fails'] }, rng);
  },
  steer: (item, rng) => {
    if (rng() < 0.5) {
      return choose(item, { q: 'How do you steer a typical tricycle-gear trainer while taxiing?', right: 'Rudder pedals (and brakes)',
        wrong: ['Turn the control wheel', 'The ailerons', 'The throttle alone'] }, rng);
    }
    // full right pedal, no brakes yet, the nosewheel steered right: the toe brakes are there, untouched
    return choose(item, { q: 'With full rudder pedal already in, you need a tighter taxi turn. What helps?', right: 'Brake on the inside of the turn',
      wrong: ['Turn the control wheel further', 'Extend the flaps', 'Pull the mixture'],
      scene: P({ view: 'gear', hl: ['nosewheel'], cockpit: { part: 'pedals', set: { yaw: 1 } }, alt: 'The rudder pedals beside the nosewheel, one pedal pushed fully forward' }) }, rng);
  }
};

// Airplane types: one of the two trainers (picked at random), on its own; the picture shows its kind, the words don't.
const TYPE_ALT = { wingpos: 'A trainer from the front', gearkind: 'A trainer in flight from the front left', bracing: 'A trainer from the front', entry: 'A trainer from the front left, opened to let people in' };
function typePrompt(item, rng) {
  if (rng() < 0.5) return comparePrompt(item, rng);
  const model = rng() < 0.5 ? 'spindle' : 'needle';
  const spec = { model, view: item.view, alt: TYPE_ALT[item.id] };
  if (item.flight) spec.flight = true;
  if (item.pose) spec.pose = item.pose;
  if (item.zoom) spec.zoom = item.zoom;
  return choose(item, { q: item.q, right: item.right(model), wrong: item.options, scene: P(spec) }, rng);
}

// Compare questions (docs/COURSE-API.md "Compare questions"): both trainers side by side, sides chosen at random
// (plane3d compare 'swap' puts Needle on the left). Either "which one has X?" (Left or Right) or "what is different?",
// where the other options are things the two share (one engine, a tail, three wheels on the ground).
export const COMPARE = {
  wingpos: { view: 'front', diff: 'Where the wing is attached', which: [['Which of the two has a low wing?', 'needle', 'The low wing is attached below the fuselage; the high wing sits on top of it.'],
    ['Which of the two has a high wing?', 'spindle', 'The high wing sits on top of the fuselage; the low wing is attached below it.']] },
  gearkind: { view: 'q-front', flight: true, diff: 'Whether its wheels show in flight', which: [['Both are flying. Which one has retractable gear?', 'needle', 'Retractable gear folds up after takeoff, so no wheels show in flight.'],
    ['Both are flying. Which one has fixed gear?', 'spindle', 'Fixed gear stays down all the time, so its wheels show in flight.']] },
  bracing: { view: 'front', diff: 'Outside braces under the wing', which: [['Which one has a cantilever wing (no outside braces)?', 'needle', 'A cantilever wing has no outside braces; spars inside carry the load.'],
    ['Which one has a strut under each wing?', 'spindle', 'A strut runs from each wing down to the lower fuselage, outside the wing.']] },
  entry: { view: 'q-front', zoom: 0.55, pose: { doors: 1 }, diff: 'How people get in', which: [['Which one do you climb into under a canopy that slides back?', 'needle', 'The canopy is the clear cover that slides back; the other trainer opens a door on each side.'],
    ['Which one do you enter through a door on each side?', 'spindle', 'The doors are hinged at the side of the cabin; the other trainer has a sliding canopy.']] }
};
const SHARED = ['The number of engines', 'Whether it has a tail', 'The number of wheels on the ground'];
function comparePrompt(item, rng) {
  const c = COMPARE[item.id];
  const swap = rng() < 0.5;
  const spec = { view: c.view, compare: swap ? 'swap' : true, alt: 'Two trainers side by side' };
  if (c.flight) spec.flight = true;
  if (c.pose) spec.pose = c.pose;
  if (c.zoom) spec.zoom = c.zoom;
  const base = { kind: 'compare', label: item.label, items: [item.id], scene: P(spec) };
  if (rng() < 0.65) {
    const [q, model, why] = c.which[Math.floor(rng() * c.which.length)];
    const left = swap ? 'needle' : 'spindle';
    const ans = model === left ? 0 : 1;
    const text = ans === 0 ? 'Left' : 'Right';
    return { ...base, question: q, hint: 'Press 1 (left) or 2 (right).', why, text, solution: ans,
      answer: { type: 'choose', options: [{ label: 'Left' }, { label: 'Right' }] },
      check: (i) => ({ correct: Number(i) === ans, expected: text, detail: why }) };
  }
  const q = c.flight ? 'Both are flying. What is different between them?' : 'What is different between these two trainers?';
  const wrong = c.flight ? ['The number of engines', 'Whether it has a tail', 'The number of propellers'] : SHARED;
  return { ...choose(item, { q, right: c.diff, wrong, scene: base.scene, detail: MISS[item.id] }, rng), kind: 'compare' };
}

export function makePrompt(itemId, rng) {
  const item = BY_ID.get(itemId);
  if (!item) throw new Error('unknown item ' + itemId);
  if (item.group === 'parts' || item.group === 'surfaces') {
    if (EXTRA[itemId] && rng() < 0.3) return EXTRA[itemId](item, rng);
    return partPrompt(item, rng);
  }
  if (item.group === 'axes') return axisPrompt(item, rng);
  if (item.group === 'hands') return HANDS[itemId](item, rng);
  if (item.group === 'types') return typePrompt(item, rng);
  return PANEL[itemId](item, rng);
}

// Guess before the lesson (docs/COURSE-API.md "pretest"): one ungraded question shown before these intros.
export const PRETESTS = {
  yaw: { question: 'Take a guess: which control swings the nose left and right?', options: ['The ailerons', 'The elevator', 'The rudder', 'The flaps'], answer: 2 },
  pedals: { question: 'Take a guess: what do the pilot\'s feet move in flight?', options: ['The rudder', 'The flaps', 'The throttle', 'The elevator'], answer: 0 },
  adverse: { question: 'Take a guess: you roll right with the ailerons alone. Which way does the nose swing first?', options: ['Right, into the turn', 'Left, away from the turn', 'It does not move'], answer: 1 }
};

function introFor(item) {
  // parts and surfaces: the part highlighted, a control surface moving; axes: the line and the rocking; the rest as set
  const scene = item.axis ? axisScene(item.axis) : item.scene !== undefined ? item.scene : partScene(item.id, { move: true });
  const intro = { title: item.title, text: item.note ? `${item.text} (${item.note})` : item.text, scene, answer: item.answer };
  if (PRETESTS[item.id]) intro.pretest = PRETESTS[item.id];
  return intro;
}

const GROUP_IDS = ['parts', 'surfaces', 'axes', 'hands', 'panel', 'types'];
const POOLS = Object.fromEntries(GROUP_IDS.map((g) => [g, ITEMS.filter((i) => i.group === g).map((i) => i.id)]));

export const course = {
  id: 'parts',
  kind: 'visual',
  title: 'Airplane parts and what each control does',
  summary: 'The main parts of a typical trainer, the control surfaces, the three axes, and what the control wheel, rudder pedals, throttle, mixture, carburetor heat and trim do, shown on a live 3D model of a high-wing trainer, and how it differs from a low-wing trainer with retractable gear; a study aid in plain words.',
  items: ITEMS,
  pools: { ...POOLS, all: ITEMS.map((i) => i.id) },
  startSet: { parts: 3, surfaces: 2, axes: 2, hands: 2, panel: 2, types: 2 },
  levels: [
    { id: 'parts', title: 'Main parts', pool: 'parts', single: true, make: (ctx) => makePrompt(ctx.pick('parts').id, ctx.rng) },
    { id: 'surfaces', title: 'Control surfaces', pool: 'surfaces', single: true, make: (ctx) => makePrompt(ctx.pick('surfaces').id, ctx.rng) },
    { id: 'axes', title: 'The three axes', pool: 'axes', single: true, make: (ctx) => makePrompt(ctx.pick('axes').id, ctx.rng) },
    { id: 'hands', title: 'Wheel and pedals', pool: 'hands', single: true, make: (ctx) => makePrompt(ctx.pick('hands').id, ctx.rng) },
    { id: 'panel', title: 'Engine, trim, taxi', pool: 'panel', single: true, make: (ctx) => makePrompt(ctx.pick('panel').id, ctx.rng) },
    { id: 'types', title: 'Airplane types', pool: 'types', single: true, make: (ctx) => makePrompt(ctx.pick('types').id, ctx.rng) }
  ],
  autoLevel(cards, rng) { return this.levels[Math.floor(rng() * this.levels.length)]; },
  itemById: (id) => BY_ID.get(id) || null,
  gridLabel: (item) => ({ big: item.short, small: item.label }),
  intro(itemId) { return introFor(BY_ID.get(itemId)); },
  // Every airplane picture is the 3D Spindle model (Needle beside it or alone in 'types'); thumbnails are cached stills.
  renderScene(container, scene, { size = 280, thumb = false } = {}) {
    container.innerHTML = '';
    if (!scene || !scene.plane) return;
    const width = thumb ? Math.min(size, 140) : Math.round(size * 1.15), height = Math.round(width * 0.7);
    if (thumb) planeThumb(container, scene.plane, { width, height });
    else mountPlane(container, scene.plane, { width, height });
  },
  keysLine: 'Choices: 1-4 · Control wheel: arrows (↑ push, ↓ pull, ← →) or 1-4 · ?: show the answer · Esc: pause',
  sources: [
    { title: "Pilot's Handbook of Aeronautical Knowledge, FAA-H-8083-25C: Chapter 3 Aircraft Construction (major components, fuselage, wings, empennage, landing gear, powerplant), Chapter 6 Flight Controls (figure 6-4 axes; ailerons, adverse yaw, elevator, rudder, flaps, trim tabs), Chapter 7 Aircraft Systems (throttle, mixture control, carburetor heat). The B revision teaches the same.", url: 'https://www.faa.gov/regulations_policies/handbooks_manuals/aviation/phak' },
    { title: 'Airplane Flying Handbook, FAA-H-8083-3C: Chapter 2 Ground Operations (taxiing: steering with rudder pedals and brakes), Chapter 3 Basic Flight Maneuvers (effect and use of flight controls; level turns), Chapter 9 Approaches and Landings (what flaps do on an approach)', url: 'https://www.faa.gov/regulations_policies/handbooks_manuals/aviation/airplane_handbook' }
  ]
};

export default course;
