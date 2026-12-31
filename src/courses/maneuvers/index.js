// Flight maneuvers visualized: the traffic pattern, steep turns, slow flight, stalls, ground reference maneuvers
// and landings. Plain-language summaries of the FAA Airplane Flying Handbook (FAA-H-8083-3C): chapter 5
// (Maintaining Aircraft Control: slow flight, stalls, spin awareness), chapter 7 (Ground Reference Maneuvers),
// chapter 8 (Airport Traffic Patterns), chapter 9 (Approaches and Landings) and chapter 10 (Performance
// Maneuvers: steep turns). Written in our own words; airplane pictures are the real 3D trainer (Spindle), never
// a drawn airplane (./plane-scenes.js); ground-track diagrams with no airplane icon are plain SVG (./draw.js).

import { cardsSvg, rectangularSvg, sturnSvg } from './draw.js';
import { planeScene, PLANE_DRAWINGS, LEG_HEADING } from './plane-scenes.js';
import { mountPlane, planeThumb } from '../../lib/plane3d.js';

const pick = (rng, list) => list[Math.floor(rng() * list.length)];
const shuffle = (rng, list) => { const a = list.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const uniq = (a) => [...new Set(a)];

// Load factor in a level, coordinated turn (same relation the aero course teaches): 1 / cos(bank).
export const loadFactor = (bankDeg) => 1 / Math.cos(bankDeg * Math.PI / 180);

// ---------------- items ----------------
const I = (id, short, label, group, title, text, scene, answer) => ({ id, short, label, group, title, text, scene, answer });
export const ITEMS = [
  // Airport traffic patterns (AFH 3C chapter 8)
  I('patlegs', 'LEGS', 'Pattern legs', 'pattern', 'The standard traffic pattern: five named legs',
    'A standard traffic pattern has five legs: departure (after takeoff, straight ahead), crosswind (roughly 90° to the runway), downwind (parallel to the runway, opposite direction), base (roughly 90° to the runway, the other side) and final (lined up with the runway to land). Left traffic is standard unless the airport says otherwise.',
    { d: 'pattern', leg: 'downwind', labels: true }, 'Departure, crosswind, downwind, base, final'),
  I('patentry', 'ENTRY', '45° entry to downwind', 'pattern', 'Entering the pattern: 45° to downwind',
    'At a non-towered airport, the normal way in is a 45° entry to the downwind leg, aimed at a point abeam the midpoint of the runway. Pattern altitude (commonly 1,000 ft AGL for light single-engine airplanes) is held until at least abeam the approach end of the runway.',
    { d: 'pattern', leg: 'downwind', labels: true }, '45° to the downwind leg, at midfield'),
  I('patdeparture', 'DEP', 'Departure leg is not upwind', 'pattern', 'The departure leg: not the same as upwind',
    'After takeoff, a pilot staying in the pattern continues straight ahead on the departure leg (climbing) and turns to crosswind beyond the departure end of the runway, within 300 ft of pattern altitude. "Upwind leg" is a separate name, used for a leg flown parallel to the runway, in the landing direction, alongside the pattern (not the straight-out departure climb).',
    { d: 'pattern', leg: 'departure', labels: true }, 'Climb straight ahead on departure; turn crosswind within 300 ft of pattern altitude'),
  I('patdirection', 'DIR', 'Standard turns', 'pattern', 'Standard turns: to the left',
    'Unless the airport\u2019s indicators or procedures say otherwise, traffic pattern turns are made to the left. Entering from the far side, a pilot crosses at least 500 ft above pattern altitude, descends well clear of the pattern, then turns to join the 45° entry.',
    { d: 'pattern', leg: 'crosswind', labels: true }, 'Left, unless the airport indicates right traffic'),
  // Steep turns (AFH 3C chapter 10)
  I('steepdef', 'STEEP', 'What makes a turn "steep"', 'steepturn', 'Steep turns: 45° to 60° of bank',
    'A steep turn is 45° to 60° of bank, flown as one or more 360°/720° turns. It builds smoothness and coordination, awareness of outside references, and the habit of scanning for traffic while dividing attention among several things at once.',
    { d: 'bank', bank: 50, labels: true }, '45° to 60° of bank'),
  I('steeploadfactor', 'nG', 'Load factor in a steep turn', 'steepturn', 'More bank, more load',
    'In a level, coordinated turn the load factor is 1 ÷ cos(bank). At 45° it is about 1.41 G; at 60° it is 2 G \u2014 the wings carry twice the airplane\u2019s weight. Load factor keeps climbing fast past 60°; a level 75° turn already exceeds a normal category airplane\u2019s 3.8 G limit.',
    { d: 'bank', bank: 60, labels: true }, '2 G at 60°'),
  I('steeprollout', 'ROUT', 'Timing the rollout', 'steepturn', 'Rollout: start at half the bank angle',
    'Roll out so the wings come level exactly on the heading the turn was started from. A rule of thumb: begin the rollout at half the bank angle\u2019s number of degrees before that heading. Starting a 60°-bank turn on a heading of 270°, begin rolling out 30° early, at 240°.',
    { d: 'bank', bank: 45, labels: true }, 'Half the bank angle, in degrees, before the heading'),
  I('steepoverbank', 'OVER', 'Overbanking tendency', 'steepturn', 'Holding the bank: opposite aileron',
    'In a steep turn the airplane tends to keep rolling deeper into the bank on its own (the outer wing travels faster and makes more lift). Holding a constant bank angle takes opposite aileron pressure; using only elevator to fix a nose-low, over-steep condition just steepens the bank further.',
    { d: 'bank', bank: 55, labels: true }, 'Opposite aileron pressure holds the bank constant'),
  // Slow flight (AFH 3C chapter 5)
  I('slowdef', 'SLOW', 'Slow flight: just above the stall warning', 'slowflight', 'Slow flight: low speed, high angle of attack, high power',
    'Slow flight is flown at a speed just above the stall warning for the configuration (about 5 to 10 knots above stall speed), holding altitude with a high angle of attack and more power than cruise. Single-engine practice stays no lower than 1,500 ft AGL.',
    { d: 'pitch', pitch: 10, labels: true }, 'Just above the stall warning speed'),
  I('slowconfig', 'CFG', 'Slow flight is flown dirty', 'slowflight', 'Usually flown in the landing configuration',
    'Slow flight is typically set up and evaluated in the landing configuration: gear down (if retractable) and flaps extended, after completing the before-landing checks, because it represents the final approach and landing phase of flight.',
    { d: 'pitch', pitch: 8, labels: true }, 'Gear and flaps in the landing position'),
  I('slowyaw', 'YAW', 'Left yaw at high power', 'slowflight', 'High power, low speed: hold right rudder',
    'At the high power and high angle of attack of slow flight, torque, P-factor and slipstream effect push the nose left. The closer the airplane sits to a 1 G stall, the more right rudder it takes to keep the ball centered.',
    { d: 'pitch', pitch: 10 }, 'Right rudder'),
  I('slowexit', 'EXIT', 'Leaving slow flight', 'slowflight', 'Exiting: add power, then lower the nose',
    'To leave slow flight: add power, and as airspeed and lift build, ease forward to lower the angle of attack while holding altitude. Then clean up \u2014 raise flaps and gear \u2014 anticipating the angle-of-attack change retracting them causes, so it doesn\u2019t cause a stall.',
    { d: 'pitch', pitch: 6 }, 'Add power first, then reduce the angle of attack'),
  // Stalls in the maneuvers context (AFH 3C chapter 5)
  I('stallsteps', 'RCVR', 'Stall recovery, four steps', 'stall', 'Recovery in a training airplane: AOA, wings, power, flightpath',
    'FAA\u2019s stall-recovery template (AFH 3C, Figure 5-10) has up to six steps for complex airplanes; a simple single-engine trainer uses four: reduce the angle of attack until the stall warning stops, roll the wings level with coordinated rudder, add power as needed, then return smoothly to the desired flightpath. Reducing the angle of attack always comes first.',
    { d: 'pitch', pitch: -8, stallBreak: true, labels: true }, 'Reduce angle of attack, level the wings, add power, return to flightpath'),
  I('stallimpending', 'IMP', 'Impending vs. full stall', 'stall', 'Impending: the warning; full: past the critical angle',
    'An impending stall is a stall warning (buffet, a horn, a light) before the critical angle of attack is actually reached. A full stall happens once the critical angle is exceeded: an uncommanded nose-down pitch (sometimes with a roll) that cannot be readily stopped without reducing the angle of attack.',
    { d: 'pitch', pitch: -6, stallBreak: true, labels: true }, 'Impending: warning only; full: past the critical angle, nose drops'),
  I('stallbasefinal', 'B2F', 'The dangerous one: base to final', 'stall', 'Power-off turning stall: base to final',
    'A power-off turning stall simulates what can happen if the controls are mishandled turning from the base leg to final \u2014 overshooting the centerline and tightening the turn with rudder (a skidding, cross-controlled turn) can stall and spin the airplane close to the ground, where there is little room to recover.',
    { d: 'bank', bank: 40, labels: true }, 'Overshooting final and skidding the turn tighter with rudder'),
  I('stalldeparture', 'DEP', 'Power-on stall: right after takeoff', 'stall', 'Power-on stall: an excessively nose-high climb',
    'A power-on stall is practiced to build awareness of what can happen if the nose gets pitched too high right after takeoff, in a climbing turn, or trying to clear an obstacle: high power, a steep climb attitude, and not enough airspeed.',
    { d: 'pitch', pitch: 18, labels: true }, 'Pitching too high, too slow, right after takeoff'),
  // Ground reference maneuvers (AFH 3C chapter 7)
  I('rectpurpose', 'RECT', 'The rectangular course', 'groundref', 'The rectangular course: practice for the pattern',
    'The rectangular course keeps the airplane an equal distance from all four sides of a square or rectangular field on the ground, correcting for wind the whole way around. It is practiced because it is a direct rehearsal for the airport traffic pattern.',
    { d: 'rect' }, 'An equal distance from all four sides, correcting for wind \u2014 rehearsal for the traffic pattern'),
  I('rectbank', 'BANK', 'Bank follows groundspeed', 'groundref', 'Steeper bank where groundspeed is higher',
    'Flying a constant-radius turn over the ground, the bank angle must change with groundspeed: steeper where the wind is pushing from behind (downwind, fastest groundspeed) and shallower where it is a headwind (upwind, slowest groundspeed). The steepest bank of the whole course comes turning from downwind onto base.',
    { d: 'bank', bank: 35, labels: true }, 'Steeper bank where groundspeed is highest (turning off the downwind leg)'),
  I('windcorrection', 'WCA', 'Wind correction angle in a turn', 'groundref', 'The base-to-upwind and the final turn are not 90°',
    'Correcting for drift changes the heading change needed in a turn. Already angled into the wind on base, the turn onto upwind takes LESS than 90° of heading change. The last turn, back onto downwind, takes MORE than 90°, because the wind keeps pushing the airplane wide as the turn progresses.',
    { d: 'sturn' }, 'Base-to-upwind: less than 90°. The turn back to downwind: more than 90°'),
  // Approaches and landings (AFH 3C chapter 9)
  I('landaim', 'AIM', 'The aiming point does not move', 'landing', 'A stabilized approach tracks a fixed aiming point',
    'On a stabilized approach, a point on the runway ahead \u2014 the aiming point \u2014 appears to stay still under a constant glide path; everything beyond it appears to move away, everything short of it appears to move closer. The airplane does not touch down there: the round out moves the touchdown point farther down the runway.',
    { d: 'pitch', pitch: -4 }, 'The aiming point stays visually still on a stabilized approach'),
  I('landroundout', 'FLARE', 'Round out at 10\u201320 ft', 'landing', 'Round out (flare): a slow, continuous pitch-up',
    'The round out starts about 10 to 20 ft above the runway: back-elevator pressure gradually raises the pitch attitude and angle of attack, slowing the descent as speed bleeds off, continuously until touchdown. Starting it too high needs a slower rate; a full-flap approach needs a faster pitch change, because the nose has farther to travel.',
    { d: 'pitch', pitch: 4 }, 'Smooth, continuous back pressure from about 10\u201320 ft to touchdown'),
  I('landgoaround', 'GA', 'Go-around: power, attitude, configuration', 'landing', 'A go-around is a normal maneuver, not a failure',
    'A go-around can become necessary at any point in the landing, for reasons that have nothing to do with the pilot\u2019s skill (traffic, a runway hazard, an unstable approach). Its three cardinal steps are power, attitude, configuration \u2014 in that order \u2014 and the real danger is delaying it, not flying it.',
    { d: 'pitch', pitch: 6 }, 'Power, attitude, configuration \u2014 and go around promptly, never out of pride')
];
// One plain line on why, shown after a miss (sources: AFH 3C chapters 5, 7, 8, 9, 10, written in our own words).
const WHY = {
  patlegs: 'The five legs, in order flown: departure, crosswind, downwind, base, final.',
  patentry: 'The normal non-towered entry is 45° to the downwind leg, aimed at the runway midpoint.',
  patdeparture: 'Departure is the straight-ahead climb after takeoff; upwind is a separate, parallel-to-the-runway leg name.',
  patdirection: 'Pattern turns are left unless the airport specifically indicates right traffic.',
  steepdef: 'AFH 3C defines a steep turn as 45° to 60° of bank.',
  steeploadfactor: 'Load factor = 1 / cos(bank); at 60° that is 1 / cos(60°) = 2 G.',
  steeprollout: 'Rolling out half the bank angle (in degrees) before the heading lines the wings up right on time.',
  steepoverbank: 'The outer wing travels faster and makes more lift, so it keeps rolling deeper: hold the bank with opposite aileron.',
  slowdef: 'Slow flight sits just above the stall warning speed, roughly 5\u201310 knots above stall speed.',
  slowconfig: 'Slow flight is normally flown gear and flaps down, to represent the approach-to-landing phase.',
  slowyaw: 'High power and a high angle of attack both add left-turning tendency; right rudder keeps it coordinated.',
  slowexit: 'Adding power first, then easing the angle of attack down, keeps the airplane from stalling as it speeds up.',
  stallsteps: 'Reduce angle of attack first, then wings level with rudder, then power, then back to the flightpath.',
  stallimpending: 'An impending stall warns before the critical angle; a full stall is past it, with an uncommanded nose drop.',
  stallbasefinal: 'Skidding the turn tighter with rudder to fix an overshoot is a classic setup for a base-to-final stall and spin.',
  stalldeparture: 'Power-on stalls rehearse the excessively nose-high, slow climb that risks a stall right after takeoff.',
  rectpurpose: 'The rectangular course is flown specifically because it rehearses the shape of the traffic pattern.',
  rectbank: 'Groundspeed is highest on the downwind-to-base turn (tailwind becoming crosswind), so that turn is the steepest.',
  windcorrection: 'Already crabbed into the wind on base, less turning reaches upwind; drifting wide on the last turn needs more than 90°.',
  landaim: 'A fixed-looking point on the runway ahead is the aiming point; the round out moves touchdown beyond it.',
  landroundout: 'The round out is a slow, continuous pitch-up starting about 10\u201320 ft up, ending right at touchdown.',
  landgoaround: 'Power, attitude, configuration, in that order; delay from pride or \u201clanding expectancy\u201d is the real hazard.'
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

export const MAKERS = {
  patlegs: (item, rng) => choose(item, caseOf(rng, [
    { q: 'In a standard traffic pattern, which leg comes right after the downwind leg?', right: 'Base', wrong: ['Crosswind', 'Final', 'Departure'], scene: { d: 'pattern', leg: LEG_HEADING.downwind !== undefined ? 'downwind' : 'downwind' } },
    { q: 'Which leg is flown parallel to the runway, in the opposite direction from landing?', right: 'Downwind', wrong: ['Crosswind', 'Base', 'Upwind'], scene: { d: 'pattern', leg: 'downwind' } },
    { q: 'Which leg lines the airplane up with the runway to land?', right: 'Final', wrong: ['Base', 'Crosswind', 'Downwind'], scene: { d: 'pattern', leg: 'final' } }
  ]), rng),
  patentry: (item, rng) => choose(item, { q: 'At a non-towered airport, what is the normal way to enter the traffic pattern?',
    right: 'A 45° entry to the downwind leg, at the runway midpoint', wrong: ['Straight in on final from any distance', 'A 90° entry crossing over the runway threshold', 'Entering on the base leg from any direction'],
    scene: { d: 'pattern', leg: 'downwind' } }, rng),
  patdeparture: (item, rng) => choose(item, { q: 'Right after takeoff, climbing straight ahead to stay in the pattern, which leg is the airplane on?',
    right: 'Departure leg', wrong: ['Upwind leg', 'Crosswind leg', 'Final leg'], scene: { d: 'pattern', leg: 'departure' },
    detail: 'The departure leg is the straight-ahead climb after takeoff; "upwind leg" names a different, parallel-to-the-runway leg.' }, rng),
  patdirection: (item, rng) => choose(item, { q: 'Unless the airport says otherwise, which way are traffic pattern turns made?',
    right: 'Left', wrong: ['Right', 'Either way, pilot\u2019s choice', 'Whichever way avoids the sun'], scene: { d: 'pattern', leg: 'crosswind' } }, rng),
  steepdef: (item, rng) => choose(item, { q: 'By the FAA\u2019s definition, what bank range makes a turn a "steep turn"?',
    right: '45° to 60°', wrong: ['15° to 30°', '30° to 45°', '60° to 90°'], scene: { d: 'bank', bank: 50 } }, rng),
  steeploadfactor: (item, rng) => {
    const bank = pick(rng, [45, 60]);
    const right = bank === 60 ? '2 G' : '1.41 G';
    return choose(item, { q: `Level, coordinated turn at ${bank}° of bank. About what load factor?`, right,
      wrong: ['1 G', '1.41 G', '2 G', '3 G'].filter((v) => v !== right), scene: { d: 'bank', bank },
      detail: `Load factor = 1 ÷ cos(${bank}°) ≈ ${loadFactor(bank).toFixed(2)} G.` }, rng);
  },
  steeprollout: (item, rng) => {
    const bank = pick(rng, [45, 50, 60]);
    const lead = Math.round(bank / 2);
    const heading = pick(rng, [90, 180, 270, 0].filter((h) => ((h - lead + 360) % 360) !== bank));   // avoid the answer echoing the bank angle's digits
    const start = ((heading - lead) + 360) % 360;
    return choose(item, { q: `A steep turn at ${bank}° of bank is started on a heading of ${heading}°. About what heading should the rollout begin at?`,
      right: `${start}°`, wrong: uniq([heading, (heading - bank + 360) % 360, (heading - bank * 2 + 360) % 360].filter((v) => v !== start && v !== bank)).map((v) => `${v}°`),
      scene: { d: 'bank', bank },
      detail: `Begin rolling out half the bank angle (${lead}°) before the target heading: ${heading}° \u2212 ${lead}° = ${start}°.` }, rng);
  },
  steepoverbank: (item, rng) => choose(item, { q: 'Holding a constant bank angle through a steep turn, what keeps the airplane from rolling in deeper on its own?',
    right: 'Opposite aileron pressure', wrong: ['Opposite rudder pressure', 'Forward elevator pressure', 'Nothing; it holds the bank by itself'], scene: { d: 'bank', bank: 55 } }, rng),
  slowdef: (item, rng) => choose(item, { q: 'Flying slow flight, about how far above the stall speed is the target airspeed?',
    right: '5 to 10 knots', wrong: ['At the stall speed itself', '20 to 30 knots', '40 to 50 knots'], scene: { d: 'pitch', pitch: 10 } }, rng),
  slowconfig: (item, rng) => choose(item, { q: 'Slow flight is typically set up and evaluated in which configuration?',
    right: 'Landing configuration: gear and flaps extended', wrong: ['Clean: gear and flaps up', 'Takeoff configuration only', 'Whatever configuration is fastest to set up'], scene: { d: 'pitch', pitch: 8 } }, rng),
  slowyaw: (item, rng) => choose(item, { q: 'In slow flight at high power, the nose tends to yaw left. What corrects it?',
    right: 'Right rudder', wrong: ['Left rudder', 'Aileron only', 'Reducing power'], scene: { d: 'pitch', pitch: 10 } }, rng),
  slowexit: (item, rng) => choose(item, { q: 'Leaving slow flight, what is the right order?',
    right: 'Add power, then ease the angle of attack down', wrong: ['Lower the angle of attack, then add power', 'Raise the flaps, then add power', 'Add power and raise the flaps at the same instant'], scene: { d: 'pitch', pitch: 6 } }, rng),
  stallsteps: (item, rng) => choose(item, { q: 'In a simple training airplane, what is the first step of stall recovery?',
    right: 'Reduce the angle of attack', wrong: ['Add full power', 'Level the wings', 'Pull back to stop the descent'], scene: { d: 'pitch', pitch: -8, stallBreak: true } }, rng),
  stallimpending: (item, rng) => choose(item, caseOf(rng, [
    { q: 'A stall warning sounds, but the wing has not yet reached its critical angle of attack. What is this?', right: 'An impending stall', wrong: ['A full stall', 'A spin', 'Not a real warning'], scene: { d: 'pitch', pitch: -6, stallBreak: true } },
    { q: 'The wing exceeds its critical angle of attack and the nose drops on its own. What is this?', right: 'A full stall', wrong: ['An impending stall', 'A spiral dive', 'Normal slow flight'], scene: { d: 'pitch', pitch: -6, stallBreak: true } }
  ]), rng),
  stallbasefinal: (item, rng) => choose(item, { q: 'Overshooting the extended runway centerline turning from base to final, what mistake risks a stall and spin close to the ground?',
    right: 'Tightening the turn with rudder (skidding) instead of more bank', wrong: ['Adding a little power', 'Lowering the flaps', 'Slowing down on the base leg'], scene: { d: 'bank', bank: 40 } }, rng),
  stalldeparture: (item, rng) => choose(item, { q: 'A power-on stall is practiced to rehearse what real situation?',
    right: 'Pitching too high, too slow, right after takeoff or in a climbing turn', wrong: ['Running out of fuel in cruise', 'A hard landing', 'Descending too fast on final'], scene: { d: 'pitch', pitch: 18 } }, rng),
  rectpurpose: (item, rng) => choose(item, { q: 'What is the rectangular course a direct rehearsal for?',
    right: 'The airport traffic pattern', wrong: ['A steep turn', 'A forced landing', 'An instrument approach'], scene: { d: 'rect' } }, rng),
  rectbank: (item, rng) => choose(item, { q: 'Flying the rectangular course, where is the steepest bank of the whole course?',
    right: 'Turning from the downwind leg onto base (highest groundspeed)', wrong: ['Turning from base onto upwind (lowest groundspeed)', 'Turning from upwind onto crosswind', 'The bank is the same in every turn'], scene: { d: 'bank', bank: 35 } }, rng),
  windcorrection: (item, rng) => choose(item, caseOf(rng, [
    { q: 'Turning from the base leg onto the upwind leg, already crabbed into the wind: is the heading change bigger or smaller than a quarter turn (90°)?', right: 'Less than 90°', wrong: ['More than 90°', 'Exactly 90°', 'There is no heading change'], scene: { d: 'sturn' } },
    { q: 'The last turn of the rectangular course, back onto the downwind leg: is the heading change bigger or smaller than a quarter turn (90°)?', right: 'More than 90°', wrong: ['Less than 90°', 'Exactly 90°', 'There is no heading change'], scene: { d: 'sturn' } }
  ]), rng),
  landaim: (item, rng) => choose(item, { q: 'On a stabilized approach, what does the aiming point on the runway appear to do?',
    right: 'Stay visually still under the nose', wrong: ['Move toward the airplane faster and faster', 'Move away down the runway', 'Move side to side'], scene: { d: 'pitch', pitch: -4 } }, rng),
  landroundout: (item, rng) => choose(item, { q: 'About how high above the runway does the round out (flare) normally begin?',
    right: '10 to 20 ft', wrong: ['At touchdown', '100 to 150 ft', '500 ft'], scene: { d: 'pitch', pitch: 4 } }, rng),
  landgoaround: (item, rng) => choose(item, caseOf(rng, [
    { q: 'What are the three cardinal steps of a go-around, in order?', right: 'Power, attitude, configuration', wrong: ['Configuration, attitude, power', 'Attitude, power, configuration', 'Power, configuration, attitude'], scene: { d: 'pitch', pitch: 6 } },
    { q: 'What makes a go-around dangerous?', right: 'Delaying it, not the maneuver itself', wrong: ['The maneuver is inherently dangerous at any point', 'Adding power too soon', 'Raising the flaps too soon'], scene: { d: 'pitch', pitch: 6 } }
  ]), rng)
};

export function makePrompt(itemId, rng) {
  const item = BY_ID.get(itemId);
  return MAKERS[itemId](item, rng);
}

export function sceneHtml(scene, size) {
  if (scene.d === 'rect') return rectangularSvg({ hl: null }, size);
  if (scene.d === 'sturn') return sturnSvg(size);
  if (scene.d === 'cards') return cardsSvg(scene.cards, size);
  return '';
}

const GROUPS = ['pattern', 'steepturn', 'slowflight', 'stall', 'groundref', 'landing'];
const POOLS = Object.fromEntries(GROUPS.map((g) => [g, ITEMS.filter((i) => i.group === g).map((i) => i.id)]));
const lv = (id, title) => ({ id, title, pool: id, single: true, make: (ctx) => makePrompt(ctx.pick(id).id, ctx.rng) });

export const PRETESTS = {
  patdeparture: { question: 'Take a guess: right after takeoff, climbing straight ahead, which leg is that?', options: ['Upwind leg', 'Departure leg', 'Crosswind leg'], answer: 1 },
  steeploadfactor: { question: 'Take a guess: in a level 60° banked turn, how much load do the wings carry?', options: ['The same as level flight', '1.5 times', '2 times', '4 times'], answer: 2 },
  stallbasefinal: { question: 'Take a guess: what makes the base-to-final turn the most dangerous place for a stall?', options: ['It happens low, with little room to recover', 'The airplane is going too fast', 'The engine is at full power'], answer: 0 }
};

export const course = {
  id: 'maneuvers',
  kind: 'visual',
  title: 'Flight maneuvers visualized',
  summary: 'The traffic pattern, steep turns, slow flight, stalls, ground reference maneuvers (the rectangular course and S-turns) and landings, as the Airplane Flying Handbook describes them. Airplane pictures are the real 3D trainer in attitude, bank or over a runway; ground-track shapes have no airplane icon.',
  items: ITEMS,
  pools: { ...POOLS, all: ITEMS.map((i) => i.id) },
  startSet: { pattern: 4, steepturn: 3, slowflight: 3, stall: 3, groundref: 2, landing: 2 },
  levels: [lv('pattern', 'The traffic pattern'), lv('steepturn', 'Steep turns'), lv('slowflight', 'Slow flight'), lv('stall', 'Stalls'), lv('groundref', 'Ground reference maneuvers'), lv('landing', 'Approaches and landings')],
  autoLevel(cards, rng) { return this.levels[Math.floor(rng() * this.levels.length)]; },
  itemById: (id) => BY_ID.get(id) || null,
  gridLabel: (item) => ({ big: item.short, small: item.label }),
  intro(itemId) { const i = BY_ID.get(itemId); return { title: i.title, text: i.text, scene: i.scene, answer: i.answer, ...(PRETESTS[itemId] ? { pretest: PRETESTS[itemId] } : {}) }; },
  renderScene(container, scene, { size = 280, thumb = false } = {}) {
    container.innerHTML = '';
    if (!scene) return;
    if (PLANE_DRAWINGS.includes(scene.d)) {   // the real 3D airplane: ./plane-scenes.js
      const width = thumb ? Math.min(size, 140) : Math.round(size * 1.15), height = Math.round(width * 0.7);
      (thumb ? planeThumb : mountPlane)(container, planeScene(scene), { width, height });
      return;
    }
    container.innerHTML = sceneHtml(scene, thumb ? Math.min(size, 140) : Math.round(size * 1.15));
  },
  keysLine: '1-4 answer · ? shows the answer · Enter next',
  sources: [
    { title: 'Airplane Flying Handbook, FAA-H-8083-3C: Chapter 5 Maintaining Aircraft Control (slow flight, stall recognition and recovery, impending and full stalls), Chapter 7 Ground Reference Maneuvers (rectangular course, S-turns, drift correction), Chapter 8 Airport Traffic Patterns (standard legs, 45° entry, departure leg, left traffic), Chapter 9 Approaches and Landings (stabilized approach, the aiming point, round out/flare, go-arounds), Chapter 10 Performance Maneuvers (steep turns, load factor, rollout timing, overbanking tendency).', url: 'https://www.faa.gov/regulations_policies/handbooks_manuals/aviation/airplane_handbook' },
    { title: "Pilot's Handbook of Aeronautical Knowledge, FAA-H-8083-25C: Chapter 5 Aerodynamics of Flight (load factor in turns, stalls), cross-checked against the Airplane Flying Handbook's maneuver-specific numbers.", url: 'https://www.faa.gov/regulations_policies/handbooks_manuals/aviation/phak' }
  ]
};

export default course;
