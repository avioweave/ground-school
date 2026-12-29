// Aerodynamics basics: the four forces, the wing and lift, drag and ground
// effect, stalls and spins, turns and load factor. Plain-language summaries
// of the FAA Pilot's Handbook of Aeronautical Knowledge (FAA-H-8083-25C,
// chapters 4, 5 and 6) and the Airplane Flying Handbook (FAA-H-8083-3C,
// chapter 5). Written in our own words; drawings are made by ./draw.js.

import { airfoilSvg, liftSvg, dragSvg, loadCurveSvg, spinSvg, stallSvg, cardsSvg, loadFactor } from './draw.js';
import { planeScene, PLANE_DRAWINGS } from './plane-scenes.js';
import { mountPlane, planeThumb } from '../../lib/plane3d.js';

const pick = (rng, list) => list[Math.floor(rng() * list.length)];
const shuffle = (rng, list) => { const a = list.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const uniq = (a) => [...new Set(a)];

// ---------------- pure relations (PHAK 25C chapter 5) ----------------
export { loadFactor };
/** Lift changes with the square of airspeed (same AOA, same air): factor k in speed -> k² in lift. */
export const liftRatio = (speedRatio) => speedRatio * speedRatio;
/** Stall speed rises with the square root of the load factor. */
export const stallSpeedAt = (vs1g, g) => vs1g * Math.sqrt(g);
/** Limit load factors by category (PHAK 25C chapter 5, Load Factors in Aircraft Design). */
export const LIMITS = { normal: [3.8, -1.52], utility: [4.4, -1.76], acrobatic: [6.0, -3.0] };
const fmtG = (n) => (Math.abs(n - Math.round(n)) < 0.005 ? `${Math.round(n)}` : n.toFixed(2).replace(/0$/, '')) + ' G';

// ---------------- items ----------------
const I = (id, short, label, group, title, text, scene, answer) => ({ id, short, label, group, title, text, scene, answer });
export const ITEMS = [
  // The four forces
  I('lift', 'LIFT', 'Lift', 'forces', 'Lift: at right angles to the flight path',
    'Lift is made by the air flowing over the wing. It acts at right angles to the flight path (and to the relative wind). In level flight it holds the airplane up against weight.', { d: 'forces', hl: 'lift', labels: true }, 'Lift'),
  I('weight', 'WT', 'Weight', 'forces', 'Weight: straight down',
    'Weight is the airplane, people, fuel and baggage pulled down by gravity. It always acts straight down, through the center of gravity (CG).', { d: 'forces', hl: 'weight', labels: true }, 'Weight'),
  I('thrust', 'THR', 'Thrust', 'forces', 'Thrust: forward',
    'Thrust is the forward push or pull of the engine and propeller. It works against drag and, as a rule, acts along the airplane\'s length.', { d: 'forces', hl: 'thrust', labels: true }, 'Thrust'),
  I('drag', 'DRAG', 'Drag', 'forces', 'Drag: backward',
    'Drag is the air holding the airplane back: the wing, the body and everything sticking out disturb the air. It acts rearward, along the relative wind.', { d: 'forces', hl: 'drag', labels: true }, 'Drag'),
  I('balance', 'BAL', 'Steady flight', 'forces', 'Steady flight: opposing forces cancel',
    'In steady flight (level, climbing or descending at a constant speed) the opposing forces cancel: lift balances weight and thrust balances drag. That does not make all four equal; lift and weight are much bigger than thrust and drag. More thrust with the same angle of attack makes the airplane speed up and climb.', { d: 'forces', labels: true }, 'Lift = weight, thrust = drag'),
  I('pfactor', 'P', 'P-factor', 'forces', 'Left-turning tendency: P-factor',
    'At a high angle of attack (a climb with power) the propeller blade moving down takes a bigger bite of air than the blade moving up. The pull moves to the right side of the propeller and yaws the nose to the left; the pilot holds right rudder. Torque, the spiraling slipstream and gyroscopic action also push the nose left.', { d: 'cards', cards: [{ big: '↓', small: 'down blade:\nbigger bite' }, { big: 'L', small: 'nose yaws\nleft' }, { big: 'R', small: 'hold right\nrudder' }] }, 'Nose yaws left; hold right rudder'),
  I('adverse', 'YAW', 'Adverse yaw', 'forces', 'Adverse yaw: the nose starts the wrong way',
    'Rolling with the ailerons, the wing that goes up makes more lift and also more drag. That drag swings the nose away from the turn, opposite the bank. Rudder in the direction of the turn keeps the nose lined up. It is strongest at low airspeed.', { d: 'cards', cards: [{ big: '↑', small: 'rising wing:\nmore drag' }, { big: '↔', small: 'nose yaws away\nfrom the turn' }, { big: 'RUD', small: 'rudder toward\nthe turn' }] }, 'Nose yaws opposite the bank; use rudder toward the turn'),
  // The wing and lift
  I('chord', 'CHRD', 'Chord line', 'wing', 'The chord line',
    'The chord line is a straight line from the wing\'s leading edge (the round front) to its trailing edge (the thin back). It is the wing\'s reference line for measuring angles.', { d: 'airfoil', hl: 'chord', labels: true, show: ['chord'] }, 'Chord line'),
  I('relwind', 'WIND', 'Relative wind', 'wing', 'The relative wind',
    'The relative wind is the airflow the wing feels because it moves through the air. It is parallel to the flight path and opposite to it: climb, and the relative wind comes from ahead and below.', { d: 'airfoil', hl: 'wind', labels: true, show: ['wind', 'chord', 'path'] }, 'Relative wind'),
  I('aoa', 'AOA', 'Angle of attack', 'wing', 'Angle of attack (AOA)',
    'The angle of attack is the angle between the chord line and the relative wind. Pulling the control back raises it, and lift goes up with it, until the critical angle is reached.', { d: 'airfoil', hl: 'aoa', labels: true }, 'Angle between chord line and relative wind'),
  I('bernoulli', 'BERN', 'Faster air, lower pressure', 'wing', 'Bernoulli: faster air has lower pressure',
    'When a moving fluid speeds up, its pressure drops (Bernoulli\'s principle). Air over the curved top of the wing moves faster than the air underneath, so the pressure on top is lower and the wing is pushed up.', { d: 'lift', kind: 'pressure', labels: true }, 'Pressure drops where the air speeds up'),
  I('newton', 'NEWT', 'Air pushed down', 'wing', 'Newton: push air down, get pushed up',
    'The wing turns the air flowing past it downward (downwash). For every action there is an equal and opposite reaction (Newton\'s third law), so the air pushes the wing up. Both ideas work together whenever a wing makes lift.', { d: 'lift', kind: 'downwash', labels: true }, 'The air pushes the wing up'),
  I('speed2', 'V²', 'Lift and airspeed', 'wing', 'Lift grows with the square of airspeed',
    'At the same angle of attack, lift changes with the square of the airspeed: twice the speed gives four times the lift, half the speed one quarter. That is why the angle of attack must go up as you slow down to stay level.', { d: 'cards', cards: [{ big: '×2', small: 'airspeed' }, { big: '×4', small: 'lift' }, { big: '÷2', small: 'airspeed' }, { big: '÷4', small: 'lift' }] }, 'Double speed, four times the lift'),
  I('density', 'ρ', 'Air density', 'wing', 'Thin air makes less lift',
    'Lift and drag both go down when the air is less dense. Air is thinner when it is high, hot or humid (at 18,000 ft it is about half as dense as at sea level). To make the same lift at the same angle of attack, the airplane must fly at a higher true airspeed.', { d: 'cards', cards: [{ big: 'HIGH', small: 'altitude' }, { big: 'HOT', small: 'temperature' }, { big: 'WET', small: 'humid air' }] }, 'Thinner air: more true airspeed for the same lift'),
  // Drag and ground effect
  I('parasite', 'PAR', 'Parasite drag', 'drag', 'Parasite drag rises with speed',
    'Parasite drag is all the drag that does nothing for lift: the shape of the airplane (form drag), air streams meeting where parts join (interference drag) and air rubbing the skin (skin friction). It grows with the square of the airspeed.', { d: 'drag', hl: 'parasite', labels: true }, 'Grows with speed'),
  I('induced', 'IND', 'Induced drag', 'drag', 'Induced drag falls with speed',
    'Induced drag is the price of making lift: air spills around the wingtips into vortices and the lift tilts back. It is biggest at low speed and high angle of attack, and shrinks with the square of the airspeed.', { d: 'drag', hl: 'induced', labels: true }, 'Biggest at low speed'),
  I('ldmax', 'L/D', 'Least total drag', 'drag', 'The bottom of the total drag curve',
    'Add the two kinds of drag and you get a U-shaped total drag curve. At its lowest point total drag is smallest and the lift-to-drag ratio is at its maximum (L/D max). Slower or faster than that, total drag is higher.', { d: 'drag', hl: 'min', labels: true }, 'L/D max: the least total drag'),
  I('vortex', 'VTX', 'Wingtip vortices', 'drag', 'Wingtip vortices: heavy, clean, slow',
    'Air spilling around the wingtips rolls up into vortices behind every wing that makes lift. They are strongest behind an aircraft that is heavy, clean (gear and flaps up) and slow, so they are worst near takeoff and landing. They sink and drift with the wind.', { d: 'cards', cards: [{ big: 'HVY', small: 'heavy' }, { big: 'CLN', small: 'clean' }, { big: 'SLOW', small: 'slow' }] }, 'Heavy, clean and slow'),
  I('ground', 'GND', 'Ground effect', 'drag', 'Ground effect: the cushion near the runway',
    'Close to the ground, the surface squeezes the tip vortices and downwash, so induced drag drops. The effect is small at one wingspan up and large within a fraction of a wingspan (a quarter span: about 24 percent less induced drag). The airplane floats in the flare and can lift off below the speed it needs to climb. Leaving ground effect, it needs more angle of attack and more thrust.', { d: 'ground', labels: true }, 'Less induced drag near the ground'),
  // Stalls and spins
  I('stall', 'STL', 'What a stall is', 'stall', 'A stall: past the critical angle',
    'A stall happens when the wing goes past its critical angle of attack and the air breaks away from the top. The wing does not stop making lift, but it cannot make enough. It can happen at any airspeed, in any attitude and at any power setting.', { d: 'stall', aoa: 22, labels: true }, 'Exceeding the critical angle of attack'),
  I('critical', 'CRIT', 'The critical angle', 'stall', 'The critical angle stays the same',
    'An airplane always stalls at the same angle of attack (about 16 to 20 degrees for most designs), whatever its weight, load factor, airspeed or density altitude. What changes is the stall speed: more weight or a steeper turn means a higher stall speed. Ice, snow or frost can make the wing stall at a smaller angle.', { d: 'cards', cards: [{ big: '16-20°', small: 'typical\ncritical AOA' }, { big: 'SAME', small: 'at any weight\nor speed' }, { big: 'ICE', small: 'stalls\nsooner' }] }, 'The same angle at any weight or speed'),
  I('recover', 'RCVR', 'Stall recovery', 'stall', 'Stall recovery: reduce the angle of attack first',
    'In a training airplane: first push forward to lower the angle of attack until the stall warning stops, then roll the wings level, then add power as needed, then return smoothly to the flight path. Power alone does not end a stall; only a lower angle of attack does.', { d: 'cards', cards: [{ big: '1', small: 'nose down:\nless AOA' }, { big: '2', small: 'wings\nlevel' }, { big: '3', small: 'add\npower' }, { big: '4', small: 'back to the\nflight path' }] }, 'Lower the angle of attack, level the wings, add power'),
  I('cg', 'CG', 'CG and stalls', 'stall', 'Where the weight sits changes the stall',
    'A forward center of gravity needs more tail down-force, so the wing carries more load and stalls at a higher speed. A CG behind the aft limit is the most dangerous: the elevator may not be able to lower the nose to recover from a stall or spin.', { d: 'cards', cards: [{ big: 'FWD', small: 'higher\nstall speed' }, { big: 'AFT', small: 'hard to\nrecover' }] }, 'Forward: higher stall speed; too far aft: may not recover'),
  I('spin', 'SPIN', 'Spin', 'stall', 'A spin: a stall plus yaw',
    'A spin is an aggravated stall: at least one wing is stalled and the airplane yaws, so it corkscrews down. The general recovery (when the flight manual gives none): power to idle, ailerons neutral, full opposite rudder, then brisk forward elevator; once the rotation stops, rudder neutral and ease out of the dive.', { d: 'spin', labels: true }, 'Power idle, ailerons neutral, opposite rudder, elevator forward'),
  // Turns and load factor
  I('turn', 'TURN', 'What turns the airplane', 'load', 'The horizontal part of lift turns you',
    'Bank, and lift tilts with the wings. Its vertical part holds the airplane up; its horizontal part pulls it around the turn. The rudder does not turn the airplane; it keeps the tail following the nose (coordination).', { d: 'turn', bank: 30, labels: true }, 'The horizontal part of lift'),
  I('bank60', '60°', 'Load factor at 60°', 'load', '60 degrees of bank: 2 G',
    'In a level, coordinated turn the wing must carry more than the airplane\'s weight. At 60 degrees of bank the load factor is 2 G: the wing holds up twice the weight. Load factor climbs fast beyond 45 to 50 degrees.', { d: 'curve', mark: 60 }, '2 G'),
  I('bankg', 'n', 'Load factor by bank', 'load', 'Load factor = 1 / cos(bank)',
    'In a level, coordinated turn the load factor is 1 divided by the cosine of the bank angle: 30 degrees about 1.15 G, 45 degrees about 1.41 G, 60 degrees 2 G, 80 degrees about 5.76 G. A level 90-degree turn is impossible.', { d: 'curve', mark: 45 }, '30° 1.15 G · 45° 1.41 G · 60° 2 G'),
  I('vsg', 'VS√', 'Stall speed and G', 'load', 'Stall speed grows with the square root of G',
    'Stall speed rises with the square root of the load factor. At 2 G (a 60-degree level turn) it is about 1.41 times the normal stall speed; at 4 G it doubles: an airplane that stalls at 50 knots can stall at 100 knots.', { d: 'cards', cards: [{ big: '1 G', small: 'stall speed\n× 1' }, { big: '2 G', small: 'stall speed\n× 1.41' }, { big: '4 G', small: 'stall speed\n× 2' }] }, 'Times the square root of the load factor'),
  I('limits', 'LIM', 'Limit load factors', 'load', 'How many G an airplane is built for',
    'Limit load factors by category: normal +3.8 to −1.52 G; utility (mild aerobatics, including spins) +4.4 to −1.76 G; acrobatic +6 to −3 G. The structure is built for 1.5 times these limits without failing (the factor of safety), but it may bend.', { d: 'cards', cards: [{ big: '3.8', small: 'normal\n(−1.52)' }, { big: '4.4', small: 'utility\n(−1.76)' }, { big: '6.0', small: 'acrobatic\n(−3.0)' }] }, 'Normal +3.8/−1.52, utility +4.4/−1.76'),
  I('va', 'VA', 'Maneuvering speed', 'load', 'Design maneuvering speed (VA)',
    'Below the design maneuvering speed you can move one flight control, one time, all the way, in one axis, in smooth air, without damaging the airplane. It does not protect against several full inputs or inputs in more than one axis at once. Slow to it or below in rough air.', { d: 'cards', cards: [{ big: '1', small: 'control' }, { big: '1', small: 'time' }, { big: '1', small: 'axis' }, { big: 'AIR', small: 'smooth' }] }, 'One full control input, one axis, smooth air')
];
// One plain line on why, shown after a miss (the item texts' sources: PHAK FAA-H-8083-25C chapters 4-5, AFH chapter 5).
const WHY = {
  "lift": "Lift acts at right angles to the flight path and the relative wind; in level flight it holds the airplane up.",
  "weight": "Weight is gravity: it always acts straight down, through the center of gravity.",
  "thrust": "Thrust from the engine and propeller pushes or pulls forward, against drag.",
  "drag": "Drag is the air holding the airplane back; it acts rearward, along the relative wind.",
  "balance": "In steady flight lift balances weight and thrust balances drag; the four are not equal.",
  "pfactor": "At a high angle of attack the down-going blade bites more air, so the nose yaws left: hold right rudder.",
  "chord": "The chord line runs straight from the leading edge to the trailing edge: the wing's reference line.",
  "relwind": "The relative wind is parallel and opposite to the flight path: climb, and it comes from ahead and below.",
  "aoa": "Angle of attack is measured between the chord line and the relative wind, not the horizon.",
  "bernoulli": "Air speeds up over the curved top; faster air has lower pressure, so the wing is pushed up.",
  "newton": "The wing turns air downward; by Newton's third law the air pushes the wing up.",
  "density": "Thinner air (high, hot, humid) makes less lift, so the same lift takes more true airspeed.",
  "parasite": "Parasite drag (form, interference, skin friction) grows with the square of airspeed.",
  "induced": "Induced drag comes from making lift; it is biggest slow, at a high angle of attack, and shrinks with speed.",
  "ldmax": "Total drag is least where the parasite and induced drag curves add up lowest: L/D max.",
  "vortex": "Vortices are strongest behind a heavy, clean, slow aircraft: worst near takeoff and landing.",
  "ground": "Near the runway the ground squeezes the tip vortices and downwash, so induced drag drops.",
  "stall": "A stall is exceeding the critical angle of attack, at any airspeed, attitude or power.",
  "critical": "The wing always stalls at the same critical angle; weight and G change only the stall speed.",
  "recover": "Only lowering the angle of attack ends a stall; then wings level, then power.",
  "cg": "A forward CG needs more tail down-force, so the wing stalls at a higher speed; too far aft, it may not recover.",
  "spin": "With no flight manual steps: power idle, ailerons neutral, full opposite rudder, then elevator forward.",
  "turn": "Banking tilts lift; its horizontal part turns the airplane. The rudder only keeps it coordinated.",
  "bank60": "At 60 degrees of bank the load factor is 1 ÷ cos 60° = 2 G.",
  "limits": "Normal category +3.8/−1.52 G, utility +4.4/−1.76 G, acrobatic +6/−3 G.",
  "va": "Below VA one full control input, in one axis, in smooth air, will not damage the airplane."
};
for (const it of ITEMS) if (WHY[it.id]) it.why = WHY[it.id];
const BY_ID = new Map(ITEMS.map((i) => [i.id, i]));

// ---------------- prompts ----------------
function choose(item, { q, right, wrong, scene = null, detail = item.text, why = detail && detail.length <= 120 ? detail : item.why, hint }, rng) {
  const opts = shuffle(rng, uniq([right, ...shuffle(rng, wrong.filter((w) => w !== right))]).slice(0, 4));
  const ans = opts.indexOf(right);
  return { label: item.label, items: [item.id], question: q, hint: hint || `Press 1-${opts.length}.`, scene,
    answer: { type: 'choose', options: opts.map((o) => ({ label: o })) }, text: right, solution: ans,
    why, check: (i) => ({ correct: Number(i) === ans, expected: right, detail }) };
}
const caseOf = (rng, cases) => pick(rng, cases);
const FORCE_OPTS = ['Lift', 'Weight', 'Thrust', 'Drag'];
const forceQ = (item, rng) => choose(item, { q: 'Which force does the highlighted arrow show?', right: item.label, wrong: FORCE_OPTS, scene: { d: 'forces', hl: item.id }, detail: item.text }, rng);
const PART_OPTS = { chord: 'Chord line', wind: 'Relative wind', aoa: 'Angle of attack', path: 'Flight path' };

export const MAKERS = {
  lift: forceQ, weight: forceQ, thrust: forceQ, drag: forceQ,
  balance: (item, rng) => choose(item, caseOf(rng, [
    { q: 'An airplane flies straight and level at a steady speed. How do the four forces compare?', right: 'Lift equals weight and thrust equals drag',
      wrong: ['All four forces are equal', 'Lift is greater than weight', 'Thrust is greater than drag'] },
    { q: 'In level flight the pilot adds power and keeps the same angle of attack. What happens?', right: 'The airplane speeds up and starts to climb',
      wrong: ['Nothing changes', 'It slows down', 'It descends'] }
  ]), rng),
  pfactor: (item, rng) => choose(item, { q: 'Climbing at a high angle of attack with full power, the propeller blade moving down takes a bigger bite of air. Which way does the nose yaw, and what fixes it?',
    right: 'Left; hold right rudder', wrong: ['Right; hold left rudder', 'Up; push forward', 'It does not yaw'] }, rng),
  adverse: (item, rng) => {
    const dir = pick(rng, ['left', 'right']);
    const other = dir === 'left' ? 'right' : 'left';
    return choose(item, { q: `You roll into a ${dir} turn with the ailerons and no rudder. Which way does the nose first swing?`,
      right: `To the ${other}, away from the turn`, wrong: [`Further ${dir}, into the turn`, 'Straight down', 'It does not move'],
      detail: `The rising (${other}) wing makes more drag, so the nose swings ${other}. Add ${dir} rudder with the ailerons.` }, rng);
  },
  chord: (item, rng) => choose(item, { q: 'What is the highlighted dashed line on this wing section?', right: PART_OPTS.chord,
    wrong: [PART_OPTS.wind, PART_OPTS.path, 'Mean camber line'], scene: { d: 'airfoil', hl: 'chord', show: ['chord'], aoa: 4 + Math.floor(rng() * 6) } }, rng),
  relwind: (item, rng) => choose(item, caseOf(rng, [
    { q: 'What do the highlighted arrows show?', right: PART_OPTS.wind, wrong: [PART_OPTS.chord, 'Downwash', 'Thrust'], scene: { d: 'airfoil', hl: 'wind', show: ['wind', 'chord'] } },
    { q: 'An airplane is climbing. From which direction does the air meet the wing?', right: 'Opposite the flight path: from ahead and below', wrong: ['From straight above', 'From behind', 'Along the chord line, whatever the path'] }
  ]), rng),
  aoa: (item, rng) => choose(item, caseOf(rng, [
    { q: 'The highlighted angle is measured between which two lines?', right: 'The chord line and the relative wind',
      wrong: ['The wing and the horizon', 'The fuselage and the ground', 'The flight path and the horizon'], scene: { d: 'airfoil', hl: 'aoa', aoa: 6 + Math.floor(rng() * 6) } },
    { q: 'What happens to the angle of attack when the pilot pulls the control back?', right: 'It increases', wrong: ['It decreases', 'It stays the same', 'It drops to zero'] }
  ]), rng),
  bernoulli: (item, rng) => choose(item, { q: 'Air moves faster over the curved top of the wing than under it. What happens to the pressure on top?',
    right: 'It is lower than underneath', wrong: ['It is higher than underneath', 'It is the same', 'It is the same as inside the cabin'], scene: { d: 'lift', kind: 'pressure' } }, rng),
  newton: (item, rng) => choose(item, { q: 'The wing turns the passing air downward. By Newton\'s third law, what does the air do to the wing?',
    right: 'Pushes it up', wrong: ['Pulls it down', 'Nothing', 'Pushes it backward only'], scene: { d: 'lift', kind: 'downwash' } }, rng),
  speed2: (item, rng) => {
    const c = pick(rng, [{ k: 2, from: 60, to: 120 }, { k: 2, from: 80, to: 160 }, { k: 3, from: 40, to: 120 }, { k: 0.5, from: 140, to: 70 }, { k: 0.5, from: 100, to: 50 }]);
    const r = liftRatio(c.k);
    const NAME = { 0.25: 'One quarter as much', 0.5: 'Half as much', 1: 'The same', 2: 'Twice as much', 3: 'Three times as much', 4: 'Four times as much', 6: 'Six times as much', 8: 'Eight times as much', 9: 'Nine times as much' };
    const WRONG = { 2: [2, 1, 8], 3: [3, 6, 1], 0.5: [0.5, 1, 2] };
    return choose(item, { q: `Same angle of attack, same air. The airspeed goes from ${c.from} to ${c.to} knots. How much lift does the wing make now?`,
      right: NAME[r], wrong: WRONG[c.k].map((x) => NAME[x]), detail: `Lift changes with the square of the speed: ×${c.k} speed gives ×${r} lift.` }, rng);
  },
  density: (item, rng) => choose(item, caseOf(rng, [
    { q: 'A hot, humid afternoon at a high airport. Compared with a cold, dry day at sea level, to make the same lift at the same angle of attack the airplane needs:',
      right: 'A higher true airspeed', wrong: ['A lower true airspeed', 'The same true airspeed', 'Less angle of attack at the same speed'] },
    { q: 'At about what altitude is the air half as dense as at sea level?', right: '18,000 ft', wrong: ['5,000 ft', '10,000 ft', '40,000 ft'] },
    { q: 'Which air is the least dense?', right: 'Warm and humid', wrong: ['Cold and dry', 'Cold and humid', 'Warm and dry'] }
  ]), rng),
  parasite: (item, rng) => choose(item, { q: 'The highlighted curve keeps rising as the airplane goes faster. Which drag is it?', right: 'Parasite drag',
    wrong: ['Induced drag', 'Total drag', 'Wave drag'], scene: { d: 'drag', hl: 'parasite' } }, rng),
  induced: (item, rng) => choose(item, caseOf(rng, [
    { q: 'The highlighted curve is biggest at low speed and shrinks as speed rises. Which drag is it?', right: 'Induced drag', wrong: ['Parasite drag', 'Total drag', 'Skin friction'], scene: { d: 'drag', hl: 'induced' } },
    { q: 'Which drag exists only because the wing is making lift?', right: 'Induced drag', wrong: ['Form drag', 'Skin friction', 'Interference drag'] }
  ]), rng),
  ldmax: (item, rng) => choose(item, { q: 'What is true at the circled point, the bottom of the total drag curve?', right: 'Total drag is least and the lift-to-drag ratio is greatest',
    wrong: ['The wing is about to stall', 'Parasite drag is zero', 'The airplane is at its top speed'], scene: { d: 'drag', hl: 'min' } }, rng),
  vortex: (item, rng) => choose(item, caseOf(rng, [
    { q: 'Behind which aircraft are the wingtip vortices strongest?', right: 'Heavy, clean and slow', wrong: ['Light, with flaps down and fast', 'Light and fast', 'Any aircraft on the ground'] },
    { q: 'What causes wingtip vortices?', right: 'High-pressure air under the wing spilling around the tips to the low pressure on top', wrong: ['Exhaust from the engine', 'The propeller wash only', 'Air rubbing the skin of the wing'] }
  ]), rng),
  ground: (item, rng) => choose(item, { detail: 'Within a fraction of a wingspan of the ground, induced drag drops: the airplane floats. Climbing out needs more angle of attack.', ...caseOf(rng, [
    { q: 'In the flare, just above the runway, the airplane keeps floating. Why?', right: 'Induced drag drops close to the ground', wrong: ['Parasite drag drops close to the ground', 'The engine makes more power', 'The air near the runway is thinner'], scene: { d: 'ground' } },
    { q: 'An airplane lifts off and climbs out of ground effect. What changes?', right: 'Induced drag goes up and it needs more angle of attack', wrong: ['Induced drag goes down', 'It needs less angle of attack', 'Nothing changes'] },
    { q: 'Where is ground effect strong enough to notice?', right: 'Within a fraction of a wingspan of the surface', wrong: ['Up to about 1,000 ft above the ground', 'Up to about 10 wingspans above the ground', 'Only after the wheels touch'] }
  ]) }, rng),
  stall: (item, rng) => choose(item, caseOf(rng, [
    { q: 'What makes a wing stall?', right: 'Exceeding the critical angle of attack', wrong: ['Flying below a fixed airspeed', 'The engine stopping', 'Raising the nose above the horizon'], scene: { d: 'stall', aoa: 22 } },
    { q: 'Can a wing stall at a high airspeed, or with the nose low?', right: 'Yes, at any airspeed and any attitude', wrong: ['No, only at low airspeed', 'Only with the nose high', 'Only with the engine at idle'] },
    { q: 'When a wing stalls, how much lift does it make?', right: 'Some, but not enough to hold the airplane up', wrong: ['None at all', 'More than before', 'Exactly the same'] }
  ]), rng),
  critical: (item, rng) => choose(item, caseOf(rng, [
    { q: 'The airplane is heavier today. What happens to the critical angle of attack?', right: 'It stays the same', wrong: ['It gets bigger', 'It gets smaller', 'It drops to zero'] },
    { q: 'What does frost or ice on the wing do to the stall?', right: 'The wing stalls at a smaller angle of attack', wrong: ['Nothing, if the engine is warm', 'The wing stalls at a bigger angle of attack', 'It lowers the stall speed'] },
    { q: 'About how big is the critical angle of attack for most airplanes?', right: '16 to 20 degrees', wrong: ['2 to 4 degrees', '45 degrees', '90 degrees'] }
  ]), rng),
  recover: (item, rng) => choose(item, caseOf(rng, [
    { q: 'The stall warning sounds and the airplane stalls. What is the first thing to do?', right: 'Lower the nose to reduce the angle of attack', wrong: ['Add full power and hold the nose up', 'Roll the wings level first', 'Pull back to hold altitude'] },
    { q: 'Which order is right for a stall recovery in a training airplane?', right: 'Reduce angle of attack, level the wings, add power', wrong: ['Add power, level the wings, reduce angle of attack', 'Level the wings, pull back, add power', 'Add power, pull back, level the wings'] }
  ]), rng),
  cg: (item, rng) => choose(item, caseOf(rng, [
    { q: 'The airplane is loaded with its center of gravity near the forward limit. Compared with an aft CG, its stall speed is:', right: 'Higher', wrong: ['Lower', 'The same', 'Zero'] },
    { q: 'Why is a center of gravity behind the aft limit dangerous?', right: 'The elevator may not lower the nose to recover from a stall', wrong: ['The stall speed becomes very high', 'The airplane cannot take off at all', 'The engine runs hotter'] }
  ]), rng),
  spin: (item, rng) => choose(item, caseOf(rng, [
    { q: 'Which is true in every spin?', right: 'At least one wing is stalled', wrong: ['Neither wing is stalled', 'The airspeed is very high', 'The engine has stopped'], scene: { d: 'spin' } },
    { q: 'Without a recovery procedure from the flight manual, what is the general spin recovery?', right: 'Power idle, ailerons neutral, full opposite rudder, elevator forward', wrong: ['Full power, ailerons against the spin, pull back', 'Power idle, ailerons with the spin, pull back', 'Full power, rudder with the spin, elevator back'] }
  ]), rng),
  turn: (item, rng) => choose(item, { q: 'In a coordinated, banked turn, what force actually pulls the airplane around the turn?', right: 'The horizontal part of lift',
    wrong: ['The rudder', 'Thrust', 'Weight'], scene: { d: 'turn', bank: pick(rng, [20, 30, 40]) } }, rng),
  bank60: (item, rng) => choose(item, { q: 'Level, coordinated turn at 60 degrees of bank. What is the load factor?', right: '2 G',
    wrong: ['1 G', '1.5 G', '3 G', '4 G'], scene: { d: 'turn', bank: 60 } }, rng),
  bankg: (item, rng) => {
    const bank = pick(rng, [30, 45, 80]);
    const all = { 30: '1.15 G', 45: '1.41 G', 60: '2 G', 80: '5.76 G' };
    const right = fmtG(loadFactor(bank));
    return choose(item, { q: `Level, coordinated turn at ${bank} degrees of bank. About what load factor?`, right,
      wrong: Object.values(all).filter((v) => v !== right).concat(['1 G']), scene: { d: 'turn', bank },
      detail: `Load factor = 1 / cos(${bank}°) ≈ ${loadFactor(bank).toFixed(2)} G.` }, rng);
  },
  vsg: (item, rng) => {
    const vs = pick(rng, [45, 48, 50, 55, 60]);
    const c = pick(rng, [{ g: 4, why: '4 G' }, { g: 2, why: '2 G (a 60-degree level turn)' }]);
    const v = Math.round(stallSpeedAt(vs, c.g));
    const others = uniq([vs, Math.round(vs * c.g), Math.round(vs * (c.g === 4 ? Math.SQRT2 : 2)), Math.round(vs * 1.19)].filter((x) => x !== v));
    return choose(item, { q: `An airplane stalls at ${vs} knots in level flight. About what is its stall speed at ${c.why}?`,
      right: `${v} knots`, wrong: others.map((x) => `${x} knots`), detail: `Stall speed × √${c.g} = ${vs} × ${Math.sqrt(c.g).toFixed(2)} ≈ ${v} knots.` }, rng);
  },
  limits: (item, rng) => choose(item, caseOf(rng, [
    { q: 'What are the limit load factors for the normal category?', right: '+3.8 to −1.52 G', wrong: ['+4.4 to −1.76 G', '+6.0 to −3.0 G', '+2.0 to −1.0 G'] },
    { q: 'What are the limit load factors for the utility category?', right: '+4.4 to −1.76 G', wrong: ['+3.8 to −1.52 G', '+6.0 to −3.0 G', '+9.0 to −4.5 G'] },
    { q: 'An airplane\'s structure must hold how many times its limit load without failing (the factor of safety)?', right: '1.5 times', wrong: ['1.1 times', '3 times', '10 times'] }
  ]), rng),
  va: (item, rng) => choose(item, caseOf(rng, [
    { q: 'Below the design maneuvering speed, which is safe in smooth air?', right: 'One full movement of one flight control, in one axis',
      wrong: ['Full control in all three axes at once', 'Any number of full back-and-forth inputs', 'Nothing; it is a minimum speed'] },
    { q: 'You fly into rough air. What speed should you slow to?', right: 'The maneuvering speed or below', wrong: ['The never-exceed speed', 'The stall speed', 'Any speed; turbulence never matters'] }
  ]), rng)
};

export function makePrompt(itemId, rng) {
  const item = BY_ID.get(itemId);
  return MAKERS[itemId](item, rng);
}

export function sceneHtml(scene, size) {
  switch (scene.d) {
    case 'airfoil': return airfoilSvg(scene, size);
    case 'lift': return liftSvg(scene.kind, scene, size);
    case 'drag': return dragSvg(scene, size);
    case 'curve': return loadCurveSvg(scene, size);
    case 'spin': return spinSvg(scene, size);
    case 'stall': return stallSvg(scene, size);
    case 'cards': return cardsSvg(scene.cards, size);
    default: return '';
  }
}

const GROUPS = ['forces', 'wing', 'drag', 'stall', 'load'];
const POOLS = Object.fromEntries(GROUPS.map((g) => [g, ITEMS.filter((i) => i.group === g).map((i) => i.id)]));
const lv = (id, title) => ({ id, title, pool: id, single: true, make: (ctx) => makePrompt(ctx.pick(id).id, ctx.rng) });

// Guess before the lesson (docs/COURSE-API.md "pretest"): one ungraded question shown before these intros.
export const PRETESTS = {
  stall: { question: 'Take a guess: what makes a wing stall?', options: ['Flying too slowly', 'Going past its critical angle of attack', 'The engine stopping', 'Carrying too much weight'], answer: 1 },
  critical: { question: 'Take a guess: in a steep turn, the wing stalls at what angle of attack, compared with level flight?', options: ['A higher angle', 'A lower angle', 'The same angle'], answer: 2 },
  speed2: { question: 'Take a guess: at the same angle of attack, twice the airspeed gives how much lift?', options: ['The same', 'Twice as much', 'Four times as much', 'Half as much'], answer: 2 },
  bank60: { question: 'Take a guess: in a level turn at 60 degrees of bank, how much load do the wings carry?', options: ['The same as level flight', '1.5 times', '2 times', '4 times'], answer: 2 }
};

export const course = {
  id: 'aero',
  kind: 'visual',
  title: 'Aerodynamics basics: forces, stalls, load factor',
  summary: 'The four forces, how a wing makes lift, the kinds of drag and ground effect, what a stall and a spin are and how to recover, and how bank angle raises the load factor and the stall speed. Airplane pictures are the 3D trainer with force arrows (not to scale); the other drawings are schematic.',
  items: ITEMS,
  pools: { ...POOLS, all: ITEMS.map((i) => i.id) },
  startSet: { forces: 4, wing: 3, drag: 2, stall: 2, load: 2 },
  levels: [lv('forces', 'The four forces'), lv('wing', 'The wing and lift'), lv('drag', 'Kinds of drag'), lv('stall', 'Stalls and spins'), lv('load', 'Turns and load factor')],
  autoLevel(cards, rng) { return this.levels[Math.floor(rng() * this.levels.length)]; },
  itemById: (id) => BY_ID.get(id) || null,
  gridLabel: (item) => ({ big: item.short, small: item.label }),
  intro(itemId) { const i = BY_ID.get(itemId); return { title: i.title, text: i.text, scene: i.scene, answer: i.answer, ...(PRETESTS[itemId] ? { pretest: PRETESTS[itemId] } : {}) }; },
  renderScene(container, scene, { size = 280, thumb = false } = {}) {
    container.innerHTML = '';
    if (!scene) return;
    if (PLANE_DRAWINGS.includes(scene.d)) {   // the real 3D airplane with force arrows (./plane-scenes.js)
      const width = thumb ? Math.min(size, 140) : Math.round(size * 1.15), height = Math.round(width * 0.7);
      (thumb ? planeThumb : mountPlane)(container, planeScene(scene), { width, height });
      return;
    }
    container.innerHTML = sceneHtml(scene, thumb ? Math.min(size, 140) : Math.round(size * 1.15));
  },
  keysLine: '1-4 answer · ? shows the answer · Enter next',
  sources: [
    { title: "Pilot's Handbook of Aeronautical Knowledge, FAA-H-8083-25C: Chapter 4 Principles of Flight (Bernoulli, Newton, the airfoil and chord line), Chapter 5 Aerodynamics of Flight (the four forces, lift and the lift equation, air density, parasite and induced drag, L/D, wingtip vortices, ground effect, forces in turns, stalls and the critical angle of attack, CG and stalls, left-turning tendencies, load factors, limit load factors, design maneuvering speed), Chapter 6 Flight Controls (adverse yaw), Glossary (relative wind). The B revision covers the same topics.", url: 'https://www.faa.gov/regulations_policies/handbooks_manuals/aviation/phak' },
    { title: 'Airplane Flying Handbook, FAA-H-8083-3C: Chapter 5 Maintaining Aircraft Control: Upset Prevention and Recovery Training (stall recovery template, spin awareness and the spin recovery template)', url: 'https://www.faa.gov/regulations_policies/handbooks_manuals/aviation/airplane_handbook' }
  ]
};

export default course;
