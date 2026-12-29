// Emergencies: engine failure (glide, field, checklist, after takeoff,
// partial power), fire on the ground and in the air, electrical and cabin
// fires, getting help (121.5, radar help, the ELT) and lost procedures.
// Plain-language summaries of the FAA Airplane Flying Handbook
// (FAA-H-8083-3C chapters 9 and 18), the Pilot's Handbook of Aeronautical
// Knowledge (FAA-H-8083-25C chapters 7 and 16), the AIM (6-2, 6-3), 14 CFR
// 91.207 and the Aviation Maintenance Technician Handbook - General
// (FAA-H-8083-30B, engine starting). Generic guidance: the airplane's own
// checklist comes first. Transponder codes and MAYDAY / PAN-PAN wording are
// drilled in the distress course; this course only points to them.

import { fieldsSvg, takeoffSvg, smokeSvg, radioSvg, lostSvg, cardsSvg, glideSvg, planeLayers } from './draw.js';
import { planeComposite } from '../../lib/plane3d.js';
import { scenarioLevel, metShare } from '../../lib/scenario.js';
import { SCENARIOS } from './scenarios.js';

const pick = (rng, list) => list[Math.floor(rng() * list.length)];
const shuffle = (rng, list) => { const a = list.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const uniq = (a) => [...new Set(a)];

const I = (id, short, label, group, title, text, scene, answer) => ({ id, short, label, group, title, text, scene, answer });
const C = (...cards) => ({ d: 'cards', cards: cards.map(([big, small]) => ({ big, small })) });
export const ITEMS = [
  // Engine failure
  I('glide', 'GLD', 'Engine stops', 'engine', 'Engine quits: fly the airplane at best glide',
    'If the engine stops, keep flying. Pitch for the best glide speed in the flight manual and trim for it: above that speed, let it slow; below it, lower the nose at once. Best glide gives the most distance for the altitude you have.', { d: 'glide', labels: true }, 'Pitch for best glide and trim'),
  I('stretch', 'STR', 'Stretching a glide', 'engine', 'Pulling the nose up does not stretch a glide',
    'If the field looks too far, raising the nose below best glide speed makes the airplane sink faster and land shorter, and risks a stall. Hold best glide; if the field is out of reach, pick another one.', C(['↑', 'nose up'], ['↓↓', 'sinks\nfaster'], ['STALL', 'risk']), 'It glides shorter and risks a stall'),
  I('field', 'FLD', 'Choosing a field', 'engine', 'Choose a field you can surely reach',
    'Pick a field well inside gliding range, as long and smooth as you can find, and land into the wind (lower groundspeed). Watch for wires, poles along roads, ditches and slopes. From high up, choose the general area first; change your mind at most once.', { d: 'fields', hl: 'good', labels: true, figure: 'emergencies-field-from-air' }, 'Within reach, long, smooth, into the wind'),
  I('restart', 'FUEL', 'Restart checks', 'engine', 'Look for the reason: fuel first',
    'While gliding toward the field, check the items that might restart the engine: fuel selector (switch to the other tank, even if the gauge shows fuel), fuel quantity, fuel pump, mixture, magnetos (ignition) and carburetor heat. Many forced landings were a selector set to an empty tank.', C(['SEL', 'switch\ntanks'], ['PUMP', 'fuel\npump'], ['MIX', 'mixture'], ['MAGS', 'ignition'], ['CARB', 'carb\nheat']), 'Fuel selector, pump, mixture, mags, carb heat'),
  I('aftertko', 'TKO', 'Failure after takeoff', 'engine', 'Low after takeoff: land ahead',
    'If the engine fails in the climb right after takeoff, lower the nose at once to glide, and land straight ahead or with a slight turn. Turning back to the runway ("the impossible turn") loses a lot of height and risks a stall; it is only for pilots trained in it who know they can make it.', { d: 'takeoff', labels: true }, 'Lower the nose, land ahead or slightly to the side'),
  I('touchdown', 'TD', 'Before touchdown', 'engine', 'Before an off-airport touchdown',
    'Fly the airplane first. Once the landing is assured: flaps as needed on final, fuel and ignition off, and the master switch off when you no longer need electric power (less fire risk). Touch down at the slowest controllable speed, wings level, not nose-low.', C(['FLAP', 'when sure\nto make it'], ['OFF', 'fuel and\nignition'], ['SLOW', 'slowest\nsafe speed']), 'Fuel and ignition off, touch down slowly'),
  I('energy', 'V²', 'Groundspeed and impact', 'engine', 'Twice the groundspeed, four times the energy',
    'The destructive energy in a crash landing grows with the square of the groundspeed: double the speed, four times the energy. Landing into the wind and at the slowest safe speed matters more than finding a perfect field.', C(['×2', 'groundspeed'], ['×4', 'energy']), 'Four times the energy'),
  I('partial', 'PART', 'Partial power', 'engine', 'Rough engine or partial power',
    'A rough-running engine or falling rpm may be carburetor ice: apply carburetor heat. Use whatever power is left to reach a better place, and land as soon as practical; a gradually failing engine is a reason for a precautionary landing before it becomes a forced one.', C(['CARB', 'heat on'], ['USE', 'power that\nis left'], ['LAND', 'soon, by\nchoice']), 'Carb heat, use what is left, land soon'),
  I('types', 'TYPE', 'Forced or precautionary', 'engine', 'Forced, precautionary, ditching',
    'A forced landing is immediate: the airplane cannot keep flying (an engine failure). A precautionary landing is planned while flight is still possible but unwise (weather, lost, low fuel, a sick engine). Ditching is a landing on water. Precautionary is safer: you still have power and time.', C(['FORCED', 'cannot\nkeep flying'], ['PREC', 'can, but\nshould not'], ['WATER', 'ditching']), 'Forced: must land now; precautionary: chosen'),
  // Fire and smoke
  I('startfire', 'STRT', 'Fire during start', 'fire', 'Engine fire while starting',
    'If a fire starts in the engine intake while starting, keep cranking: the engine may start and draw the fire in. If it does not start and the fire keeps burning, stop the start attempt and put the fire out with an extinguisher (follow the airplane\'s checklist).', { d: 'smoke', kind: 'start', labels: true }, 'Keep cranking; if no start, stop and put it out'),
  I('enginefire', 'EFIR', 'Engine fire in flight', 'fire', 'Engine fire in flight: shut off the fuel',
    'Unless the checklist says otherwise: mixture to idle cutoff and fuel selector off, leaving the ignition on so the fuel left in the lines burns away. If the fire goes out, do not restart the engine. Then a forced landing; an emergency descent may be needed.', { d: 'smoke', kind: 'fuel', labels: true }, 'Mixture idle cutoff, fuel off, do not restart'),
  I('oilfire', 'OIL', 'Oil or fuel fire', 'fire', 'Black smoke: oil; bright orange flames: fuel',
    'Thick black smoke points to an oil-fed fire; bright orange flames to a fuel-fed fire. With an oil fire, stopping the propeller (where possible) stops the engine-driven pump feeding it.', { d: 'smoke', kind: 'oil', labels: true }, 'Black smoke = oil, orange flames = fuel'),
  I('master', 'MSTR', 'Keep the radio?', 'fire', 'Engine fire: think before the master switch',
    'Some checklists turn the master switch off for an engine fire. Unless the fire is electrical or a crash landing is about to happen, keeping it on lets you call for help and keeps your transponder visible to ATC.', C(['ON', 'radio and\ntransponder'], ['OFF', 'electrical fire\nor crash']), 'Leave it on unless electrical fire or crash'),
  I('elecfire', 'ELEC', 'Electrical fire', 'fire', 'Electrical fire: the smell of hot insulation',
    'An electrical fire usually shows first as the smell of burning insulation. Look for the faulty circuit (circuit breakers, instruments, radios, lights). If you cannot find and isolate it, turn the battery master and alternator off, and land as soon as possible.', C(['SMELL', 'burning\ninsulation'], ['CB', 'find the\ncircuit'], ['OFF', 'master and\nalternator']), 'Find the circuit, or master and alternator off'),
  I('cabinfire', 'CAB', 'Cabin fire', 'fire', 'Cabin fire: extinguisher, then vents',
    'Shut down the faulty system and use the fire extinguisher first; then open the vents to clear the smoke. If the smoke gets worse with the vents open, close them at once: more air is feeding the fire. Land as soon as possible.', { d: 'smoke', kind: 'cabin', labels: true }, 'Extinguisher first, then vents; close if worse'),
  I('descent', 'DESC', 'Emergency descent', 'fire', 'Emergency descent: down fast, within limits',
    'To get down fast (fire, smoke): power idle, a bank of about 30 to 45 degrees to keep positive G and look below, gear and flaps as the manufacturer recommends, and never past the never-exceed, flap or gear speeds (and maneuvering speed in turbulence).', C(['IDLE', 'power'], ['30-45°', 'bank'], ['VNE', 'never past\nthe limits']), 'Idle, 30-45° bank, stay within speed limits'),
  // Help
  I('freq', '121', 'Emergency frequency', 'help', 'The emergency frequency: 121.5',
    '121.5 MHz is the civil emergency frequency (243.0 is the military one). Direction-finding stations, most towers and radar facilities listen to it. Its range is line of sight, so altitude helps. Squawk codes and the MAYDAY / PAN-PAN calls are drilled in the distress course.', { d: 'radio', freq: '121.50', labels: true }, '121.5 MHz'),
  I('getHelp', 'HELP', 'Getting help', 'help', 'In trouble: climb, call, cooperate',
    'In distress or urgency (AIM 6-3-2): climb if you can, for radio range and radar coverage; keep your assigned transponder code if you are talking to ATC, otherwise set the emergency code; call (121.5 if nothing else) with who you are, the problem, position, altitude, fuel in minutes and people on board; then comply with the help offered and ask when unsure.', C(['CLIMB', 'if able'], ['CALL', 'say the\nproblem'], ['CODE', 'see the\ndistress course'], ['DO', 'comply,\nask']), 'Climb, call, comply'),
  I('radar', 'VEC', 'Radar help', 'help', 'Radar help is advice; you still fly',
    'A radar facility can give vectors to a VFR pilot in difficulty who can talk to it and is in radar coverage. The vectors are advisory: you stay responsible for flying the airplane safely and for staying out of clouds.', { d: 'radio', freq: '121.50' }, 'Vectors are advice; the pilot stays responsible'),
  I('elt', 'ELT', 'ELT frequencies', 'help', 'The ELT: 406 for satellites, 121.5 for homing',
    'The emergency locator transmitter switches on by itself in a crash. Older analog units transmit on 121.5 and 243.0 MHz; satellites stopped listening to those in 2009. A 406 MHz ELT is picked up by satellites and also sends a weak 121.5 signal that searchers home in on.', { d: 'radio', freq: '406', elt: true, labels: true }, '406 MHz to satellites, 121.5 for homing'),
  I('elttest', 'TEST', 'ELT testing', 'help', 'Testing an analog ELT',
    'Test an analog (121.5) ELT only in the first 5 minutes after the hour, for no more than three sweeps of the tone; 406 MHz units by the manufacturer\'s instructions. Before shutting down after a flight, listen on 121.5 to make sure your ELT did not go off by accident.', { d: 'radio', freq: '121.50', elt: true }, 'First 5 minutes after the hour, three sweeps'),
  I('eltrule', 'BAT', 'ELT battery rule', 'help', 'ELT batteries and inspection (14 CFR 91.207)',
    'Replace (or recharge) the ELT battery after 1 cumulative hour of use or when half its useful life has passed. The ELT must be inspected every 12 calendar months.', C(['1 h', 'of use'], ['50%', 'of battery\nlife'], ['12', 'months:\ninspect']), '1 hour of use or 50% of life; inspect every 12 months'),
  // Lost
  I('fivec', '5C', 'The five Cs', 'lost', 'Lost: the five Cs',
    'A memory aid for being lost, built from the AIM and handbook advice: Climb (radio and radar range, a wider view), Communicate (ask for help on any frequency, 121.5 if needed), Confess (say you are lost; do not wait), Comply (follow the help you get), Conserve (reduce power to save fuel and time).', C(['CLIMB', ''], ['CALL', 'communicate'], ['SAY', 'confess'], ['DO', 'comply'], ['FUEL', 'conserve']), 'Climb, communicate, confess, comply, conserve'),
  I('lostclimb', 'UP', 'Why climb when lost', 'lost', 'Why climb when lost',
    'Higher up, radios and navigation receivers reach farther and radar can see you, and you can see more landmarks. Mind clouds and traffic.', { d: 'lost', labels: true }, 'Radio, navigation and radar reach farther'),
  I('landmark', 'TOWN', 'Finding yourself', 'lost', 'Finding your position again',
    'Look for big landmarks: a town name on a water tower, rivers, highways, railroads, lakes. Two VOR radials crossing give a fix, and a GPS shows the nearest airport. A controller may give radar vectors, or a direction-finding steer: you hold the transmit button for a few seconds while they take a bearing.', { d: 'lost', labels: true, figure: 'emergencies-lost-town' }, 'Landmarks, two VOR radials, GPS, radar or DF'),
  I('lowfuel', 'LOW', 'Lost and low on fuel', 'lost', 'Lost and running low: land by choice',
    'Being lost, low on fuel or trapped by weather are reasons for a precautionary landing while you still have power and daylight to pick a field. Waiting until the tanks are dry turns it into a forced landing.', C(['LOST', ''], ['LOW', 'fuel'], ['LAND', 'while you\nstill can']), 'A precautionary landing while you still have power')
];
const BY_ID = new Map(ITEMS.map((i) => [i.id, i]));

function choose(item, { q, right, wrong, scene = null, why, detail = why || item.text }, rng) {
  const opts = shuffle(rng, uniq([right, ...shuffle(rng, uniq(wrong).filter((w) => w !== right))]).slice(0, 4));
  const ans = opts.indexOf(right);
  return { label: item.label, items: [item.id], question: q, hint: `Press 1-${opts.length}.`, scene, why,
    answer: { type: 'choose', options: opts.map((o) => ({ label: o })) }, text: right, solution: ans,
    check: (i) => ({ correct: Number(i) === ans, expected: right, detail }) };
}
const cases = (item, rng, list) => choose(item, pick(rng, list), rng);

export const MAKERS = {
  glide: (it, rng) => cases(it, rng, [
    { q: 'Cruising along, the engine suddenly stops. What do you do first?', why: "Keep flying first: best glide speed gives the most distance from the height you have left.", right: 'Pitch for the best glide speed and trim', wrong: ['Try to restart before anything else', 'Call ATC before touching the controls', 'Pull the nose up to hold altitude'] },
    { q: 'The engine stops while you are below the best glide speed. What should you do?', why: "Below best glide you lose distance and get closer to a stall; lowering the nose gets the speed back.", right: 'Lower the nose at once to reach it', wrong: ['Raise the nose to slow further', 'Add flaps right away', 'Hold the attitude and wait'] }
  ]),
  stretch: (it, rng) => cases(it, rng, [
    { q: 'Gliding with no engine, the field looks a little too far. What happens if you raise the nose below best glide speed?', why: "Below best glide, a higher nose only adds drag: you sink faster, land shorter and risk a stall.", right: 'The airplane sinks faster and lands shorter', wrong: ['It glides farther', 'Nothing changes', 'It climbs a little'] },
    { q: 'Your chosen field is out of gliding reach. What now?', why: "A glide cannot be stretched; only a field inside gliding range is a real choice.", right: 'Choose another field you can reach', wrong: ['Raise the nose to stretch the glide', 'Lower the flaps fully to float', 'Keep going and hope'] }
  ]),
  field: (it, rng) => cases(it, rng, [
    { q: 'Engine out, gliding. Which field is the best choice?', why: "Within reach, long and smooth, into the wind: the slowest touchdown with the fewest obstacles.", right: 'The highlighted long, smooth field, landing into the wind', wrong: ['The short field with wires at its edge', 'The plowed field across the furrows', 'The field beyond the dashed circle'], scene: { d: 'fields', hl: 'good' } },
    { q: 'Why land into the wind in a forced landing?', why: "A headwind lowers the groundspeed, so there is less energy to absorb at touchdown.", right: 'It lowers the groundspeed at touchdown', wrong: ['It raises the stall speed', 'The engine may restart', 'It is required by the rules'] },
    { q: 'Starting high above the ground with an engine failure, what should you pick first?', why: "Pick the area first, then the exact spot as you get lower; change your mind at most once.", right: 'The general area, then the exact spot', wrong: ['The exact spot right away and never change', 'Nothing until 1,000 ft above the ground', 'The nearest road, always'] }
  ]),
  restart: (it, rng) => cases(it, rng, [
    { q: 'While gliding to a field, which checks might bring the engine back?', why: "They cover fuel, mixture, ignition and carb ice; many forced landings were an empty tank selected.", right: 'Fuel selector, fuel pump, mixture, magnetos, carb heat', wrong: ['Flaps, lights, radio volume', 'Seat belts and doors only', 'Trim and the parking brake'] },
    { q: 'The fuel gauge shows fuel in the selected tank, but the engine quit. Should you still switch tanks?', why: "Gauges can be wrong; many forced landings were a selector left on an empty tank.", right: 'Yes, gauges can be wrong', wrong: ['No, the gauge proves it is not fuel', 'Only after landing', 'Only if ATC says so'] }
  ]),
  aftertko: (it, rng) => cases(it, rng, [
    { q: 'The engine quits at 300 ft just after takeoff. For most pilots, the safest choice is:', why: "Down low there is no height for a turn back; landing ahead under control is safer.", right: 'Lower the nose and land ahead or slightly to the side', wrong: ['Turn back to the runway at once', 'Pull up and try to hold altitude', 'Make a steep turn to look for a field behind'], scene: { d: 'takeoff' } },
    { q: 'Why is turning back to the runway after a low engine failure so dangerous?', why: "A turn back while slow and low loses a lot of height and risks a stall.", right: 'The turn loses a lot of height and risks a stall', wrong: ['Runways are closed after a takeoff', 'The engine always restarts anyway', 'It is never allowed by the rules'] }
  ]),
  touchdown: (it, rng) => cases(it, rng, [
    { q: 'An off-airport landing is assured. What do you switch off before touchdown?', why: "Fuel and ignition off lowers the fire risk; keep the master until radio and flaps are done.", right: 'Fuel and ignition, then the master when power is no longer needed', wrong: ['Nothing; leave everything on', 'The master switch first, before the radio call', 'Only the lights'] },
    { q: 'At what speed should you touch down in a forced landing?', why: "Crash energy grows with the square of the speed, so touch down as slowly as you safely can.", right: 'The slowest speed that is still under control', wrong: ['Faster than normal, to be safe', 'Best glide speed all the way to the ground', 'Below the stall speed'] }
  ]),
  energy: (it, rng) => choose(it, { q: 'If your touchdown groundspeed doubles, the energy to be absorbed in a crash landing becomes about:', why: "Energy grows with the square of the speed: twice the speed, 2 \u00d7 2 = 4 times the energy.", right: 'Four times as much', wrong: ['Twice as much', 'The same', 'Half as much'] }, rng),
  partial: (it, rng) => cases(it, rng, [
    { q: 'The engine starts running rough and rpm slowly drops in humid air. What is a likely fix to try?', why: "Rough running and falling rpm in humid air point to carburetor ice; carb heat melts it.", right: 'Apply carburetor heat', wrong: ['Lean the mixture fully', 'Turn off one magneto and leave it', 'Climb at full power'] },
    { q: 'The engine is slowly losing power but still running. What is the best plan?', why: "Land by choice while there is power left, before it turns into a forced landing.", right: 'Use the power left and land soon, by choice', wrong: ['Keep going to the destination', 'Shut it down at once and glide', 'Climb as high as possible and circle'] }
  ]),
  types: (it, rng) => cases(it, rng, [
    { q: 'Lost and low on fuel, you land in a field while the engine still runs. What kind of landing is that?', why: "Flight was still possible but unwise, and you chose to land: that is precautionary.", right: 'A precautionary landing', wrong: ['A forced landing', 'Ditching', 'A normal landing'] },
    { q: 'The engine has stopped and cannot be restarted. What kind of landing follows?', why: "The airplane cannot keep flying, so it must land now: that is a forced landing.", right: 'A forced landing', wrong: ['A precautionary landing', 'A normal landing', 'A touch-and-go'] }
  ]),
  startfire: (it, rng) => cases(it, rng, [
    { q: 'Starting the engine, you see a fire at the air intake. What is the first thing to try?', why: "If the engine starts, it draws the intake fire in and the fire goes out.", right: 'Keep cranking so the engine starts and draws it in', wrong: ['Stop cranking at once and open the door', 'Add full throttle without cranking', 'Turn on the landing light'], scene: { d: 'smoke', kind: 'start' } },
    { q: 'You kept cranking but the engine will not start and the fire keeps burning. Now:', why: "More cranking will not help now; stop and fight the fire with the extinguisher, per the checklist.", right: 'Stop the start attempt and put the fire out with an extinguisher', wrong: ['Keep cranking until the battery is flat', 'Taxi away from the fire', 'Wait in the cabin for it to go out'] }
  ]),
  enginefire: (it, rng) => cases(it, rng, [
    { q: 'Engine fire in flight. Unless the checklist says otherwise, what do you do first?', why: "Shutting off the fuel starves the fire; that comes before anything else.", right: 'Mixture to idle cutoff and fuel selector off', wrong: ['Full throttle to blow it out', 'Turn the ignition off and leave the fuel on', 'Open the cabin vents wide'], scene: { d: 'smoke', kind: 'fuel' } },
    { q: 'After shutting off the fuel, the engine fire goes out. Should you restart the engine?', why: "Restarting could feed the fire again; with the fire out, plan a forced landing.", right: 'No, plan a forced landing', wrong: ['Yes, right away', 'Yes, after one minute', 'Only if the oil pressure looks fine'] },
    { q: 'Why leave the ignition on after shutting off the fuel for an engine fire?', why: "The running engine burns the fuel left in the lines, so it cannot feed the fire.", right: 'To burn up the fuel still in the lines', wrong: ['To keep the radios on', 'To keep the propeller turning for lift', 'Because the checklist never mentions it'] }
  ]),
  oilfire: (it, rng) => cases(it, rng, [
    { q: 'Thick black smoke pours from the engine. What is probably burning?', why: "Thick black smoke points to an oil-fed fire.", right: 'Oil', wrong: ['Fuel', 'Wiring', 'The tires'], scene: { d: 'smoke', kind: 'oil' } },
    { q: 'Bright orange flames come from the engine cowling. What is probably burning?', why: "Bright orange flames point to a fuel-fed fire.", right: 'Fuel', wrong: ['Oil', 'Hydraulic fluid only', 'Nothing; it is a reflection'], scene: { d: 'smoke', kind: 'fuel' } }
  ]),
  master: (it, rng) => choose(it, { q: 'Engine fire (not electrical), no crash landing yet. Why might you keep the master switch on?', why: "The radio and transponder need the master; switch it off for an electrical fire or just before a crash.", right: 'To call for help and stay visible on the transponder',
    wrong: ['To keep the engine running', 'Because it puts out the fire', 'To keep the flaps working at any cost'] }, rng),
  elecfire: (it, rng) => cases(it, rng, [
    { q: 'You smell burning insulation in the cockpit. What kind of fire is it likely to be?', why: "The smell of burning insulation is usually the first sign of an electrical fire.", right: 'An electrical fire', wrong: ['An engine fuel fire', 'An oil fire', 'A brake fire'] },
    { q: 'Electrical fire and you cannot find the faulty circuit. What do you do?', why: "With the master and alternator off, no electrical power can keep feeding the fire.", right: 'Turn the master and alternator off and land as soon as possible', wrong: ['Turn every switch on to find it', 'Open the vents and continue', 'Pull the mixture to idle cutoff'] }
  ]),
  cabinfire: (it, rng) => cases(it, rng, [
    { q: 'Fire in the cabin. Which comes first?', why: "Put the fire out first; fresh air from the vents before that can feed it.", right: 'Use the extinguisher, then open the vents', wrong: ['Open the vents, then use the extinguisher', 'Open the door', 'Turn up the heater'], scene: { d: 'smoke', kind: 'cabin' } },
    { q: 'You open the cabin vents and the smoke gets worse. What now?', why: "Worse smoke with the vents open means the extra air is feeding the fire.", right: 'Close them at once', wrong: ['Open them wider', 'Open the door too', 'Ignore it'] }
  ]),
  descent: (it, rng) => cases(it, rng, [
    { q: 'Which is part of an emergency descent?', why: "Idle power and a steep bank lose height fast while staying inside the airplane's speed limits.", right: 'Power idle and a 30 to 45 degree bank, within speed limits', wrong: ['Full power and a steep dive past the never-exceed speed', 'Wings level at cruise power', 'A spin to lose height quickly'] },
    { q: 'Why bank about 30 to 45 degrees in an emergency descent?', why: "The bank keeps positive G and lets you look below for traffic and a place to land.", right: 'To keep positive G and look for traffic and a field below', wrong: ['To raise the stall speed', 'To keep the engine cool', 'Because straight descents are not allowed'] }
  ]),
  freq: (it, rng) => cases(it, rng, [
    { q: 'What is the civil emergency frequency?', why: "121.5 MHz is the civil emergency frequency; 243.0 is the military one.", right: '121.5 MHz', wrong: ['122.8 MHz', '118.0 MHz', '135.0 MHz'], scene: { d: 'radio' } },
    { q: 'Who listens to 121.5 MHz?', why: "121.5 is monitored by direction-finding stations, most towers and radar facilities.", right: 'Direction-finding stations, most towers and radar facilities', wrong: ['Nobody, it is for testing', 'Only military aircraft', 'Only airline pilots'] }
  ]),
  getHelp: (it, rng) => cases(it, rng, [
    { q: 'In an urgent situation, why climb if you can?', why: "Higher up, your radio reaches farther and radar can see you.", right: 'Better radio range and radar coverage', wrong: ['To burn off fuel', 'Because ATC requires it in every case', 'To cool the engine'] },
    { q: 'You are talking to ATC on an assigned transponder code when trouble starts. What about the code?', why: "ATC already sees you on that code; keep it unless told to change (AIM 6-3-2).", right: 'Keep the assigned code unless told otherwise', wrong: ['Turn the transponder off', 'Pick any code', 'Switch to standby'] },
    { q: 'After calling for help and getting advice, what should you do?', why: "Comply so you and ATC follow the same plan, and ask whenever something is unclear.", right: 'Comply, and ask when unsure', wrong: ['Change frequency to look for more help', 'Stop talking to save battery', 'Ignore it if you disagree, without saying so'] }
  ]),
  radar: (it, rng) => choose(it, { q: 'A controller gives you radar vectors because you are in difficulty (VFR). Who is responsible for flying safely?', why: "Radar vectors to a VFR pilot are advice; the pilot stays responsible and must stay out of clouds.", right: 'You, the pilot',
    wrong: ['The controller', 'Nobody, it is an emergency', 'The airport manager'] }, rng),
  elt: (it, rng) => cases(it, rng, [
    { q: 'Which ELT frequency do satellites listen to?', why: "Satellites listen only for 406 MHz; they stopped listening to 121.5 and 243.0 in 2009.", right: '406 MHz', wrong: ['121.5 MHz', '243.0 MHz', '118.0 MHz'], scene: { d: 'radio', elt: true } },
    { q: 'A 406 MHz ELT also transmits weakly on another frequency. Which, and why?', why: "Satellites find the area; the weak 121.5 signal lets searchers home in on the exact spot.", right: '121.5 MHz, so searchers can home in', wrong: ['243.0 MHz, for satellites', '122.8 MHz, to talk to the pilot', 'None; it uses only 406'] },
    { q: 'An airplane has an old 121.5 MHz ELT only. Who can hear it after a crash?', why: "Satellites stopped listening to 121.5 in 2009, so only nearby receivers on 121.5 hear it.", right: 'A nearby ATC facility or an aircraft listening on 121.5', wrong: ['The satellites, worldwide', 'Nobody, it is not a real ELT', 'Only the owner\'s phone'] }
  ]),
  elttest: (it, rng) => cases(it, rng, [
    { q: 'When may you test an analog (121.5) ELT?', why: "The AIM allows analog ELT tests only in the first 5 minutes after the hour, three sweeps at most.", right: 'In the first 5 minutes after the hour, for up to three sweeps', wrong: ['Any time, for as long as you like', 'Only in flight', 'At exactly noon, for one minute'], scene: { d: 'radio', elt: true } },
    { q: 'After landing, before shutting down, why tune 121.5 MHz?', why: "An ELT can go off in a hard landing; catching it on 121.5 prevents a false alarm and search.", right: 'To check that your ELT did not go off by accident', wrong: ['To get the weather', 'To close your flight plan', 'To test the radio volume'] }
  ]),
  eltrule: (it, rng) => cases(it, rng, [
    { q: 'When must an ELT battery be replaced or recharged?', why: "14 CFR 91.207: replace after 1 cumulative hour of use or half the battery's useful life.", right: 'After 1 cumulative hour of use, or at 50% of its useful life', wrong: ['Every 24 months, no matter what', 'Only when the ELT stops working', 'After 10 hours of use'] },
    { q: 'How often must an ELT be inspected?', why: "14 CFR 91.207 requires an ELT inspection within every 12 calendar months.", right: 'Within 12 calendar months of the last inspection', wrong: ['Every 100 hours only', 'Every 24 months', 'Never, if it has not been used'] }
  ]),
  fivec: (it, rng) => cases(it, rng, [
    { q: 'Which list is the five Cs for a lost pilot?', why: "The lost-pilot memory aid: climb, communicate, confess, comply, conserve.", right: 'Climb, communicate, confess, comply, conserve', wrong: ['Circle, continue, calm, call, check', 'Climb, cruise, check, cancel, close', 'Communicate, cancel, crash, comply, climb'] },
    { q: 'In the five Cs, what does "confess" mean?', why: "Saying early that you are lost gets help while you still have fuel and choices.", right: 'Admit to ATC that you are lost, early', wrong: ['Write it in the logbook later', 'Tell your passengers only', 'Wait until you are sure you are lost'] },
    { q: 'In the five Cs, what does "conserve" mean?', why: "Less power burns less fuel, which buys time to find your way.", right: 'Reduce power to save fuel', wrong: ['Save the radio battery by not calling', 'Keep the same altitude no matter what', 'Turn off the transponder'] }
  ]),
  lostclimb: (it, rng) => choose(it, { q: 'You are lost. Why does climbing (clear of clouds and traffic) help?', why: "Height extends radio, navigation and radar range and shows you more landmarks.", right: 'Radios, navigation and radar reach farther, and you see more',
    wrong: ['The air is warmer up high', 'Fuel lasts longer the higher you climb, always', 'GPS works only above 5,000 ft'], scene: { d: 'lost' } }, rng),
  landmark: (it, rng) => cases(it, rng, [
    { q: 'Lost near a small town. What can often tell you where you are?', why: "Many towns paint their name on the water tower: a quick position fix.", right: 'The town name painted on the water tower', wrong: ['The color of the roofs', 'The number of cars', 'The clouds above the town'], scene: { d: 'lost' } },
    { q: 'A controller offers a direction-finding steer. What will you be asked to do?', why: "Holding the transmit button lets the station take a bearing on your signal.", right: 'Hold the transmit button for a few seconds', wrong: ['Turn off the radio', 'Fly in circles until found', 'Read out your fuel gauges'] },
    { q: 'With a VOR receiver, how can you find your position?', why: "A radial from each of two VORs crosses the other at your position.", right: 'Cross two radials from two stations', wrong: ['Tune one station and read the frequency', 'Listen for the strongest signal', 'You cannot; VORs give no position'] }
  ]),
  lowfuel: (it, rng) => choose(it, { q: 'Lost, with fuel getting low and daylight fading. What is usually the safest plan?', why: "Landing by choice with power and daylight beats a forced landing with dry tanks.", right: 'A precautionary landing while you still have power',
    wrong: ['Keep searching until the tanks run dry', 'Climb as high as possible and wait', 'Turn off the engine to save fuel'] }, rng)
};

export function makePrompt(itemId, rng) { return MAKERS[itemId](BY_ID.get(itemId), rng); }

export function sceneHtml(scene, size) {
  switch (scene.d) {
    case 'fields': return fieldsSvg(scene, size);
    case 'takeoff': return takeoffSvg(scene, size);
    case 'smoke': return smokeSvg(scene.kind, scene, size);
    case 'radio': return radioSvg(scene, size);
    case 'lost': return lostSvg(scene, size);
    case 'glide': return glideSvg(scene, size);
    case 'cards': return cardsSvg(scene.cards, size);
    default: return '';
  }
}

const GROUPS = ['engine', 'fire', 'help', 'lost'];
const POOLS = Object.fromEntries(GROUPS.map((g) => [g, ITEMS.filter((i) => i.group === g).map((i) => i.id)]));
const lv = (id, title) => ({ id, title, pool: id, single: true, make: (ctx) => makePrompt(ctx.pick(id).id, ctx.rng) });

export const course = {
  id: 'emergencies',
  kind: 'visual',
  title: 'Emergencies: engine failure, fire, help, lost',
  summary: 'What to do when the engine quits (best glide, choosing a field, restart checks, after takeoff, partial power), fires on the ground and in the air, electrical and cabin fires, getting help (121.5, radar help, the ELT) and the lost procedures. Generic guidance: the airplane\'s own checklist comes first. Squawk codes and MAYDAY calls are in the distress course.',
  items: ITEMS,
  pools: { ...POOLS, all: ITEMS.map((i) => i.id) },
  startSet: { engine: 3, fire: 3, help: 2, lost: 2 },
  levels: [lv('engine', 'When the engine quits'), lv('fire', 'Fire and smoke'), lv('help', 'Radio and the ELT'), lv('lost', 'Lost procedures'),
    scenarioLevel(SCENARIOS, { title: 'Scenarios: what now?' })],
  // Scenarios join Auto once half the cards are met (each mixes several of them).
  autoLevel(cards, rng) { const open = this.levels.filter((l) => l.kind !== 'scenario' || metShare(this, cards) >= 0.5); return open[Math.floor(rng() * open.length)]; },
  // A scenario that needs an unmet card first teaches that card (its intro, then its own question).
  introPrompt: (id, ctx) => makePrompt(id, ctx.rng),
  itemById: (id) => BY_ID.get(id) || null,
  gridLabel: (item) => ({ big: item.short, small: item.label }),
  intro(itemId) { const i = BY_ID.get(itemId); return { title: i.title, text: i.text, scene: i.scene, answer: i.answer }; },
  renderScene(container, scene, { size = 280, thumb = false } = {}) {
    container.innerHTML = '';
    if (!scene) return;
    const px = thumb ? Math.min(size, 140) : Math.round(size * 1.15);
    // Scenes with an airplane show the 3D trainer (the plain drawing without WebGL or as a thumbnail).
    const layers = thumb ? null : planeLayers(scene, px);
    if (layers && planeComposite(container, layers)) return;
    container.innerHTML = sceneHtml(scene, px);
  },
  keysLine: '1-4 answer · ? shows the answer · Enter next',
  sources: [
    { title: 'Airplane Flying Handbook, FAA-H-8083-3C: Chapter 18 Emergency Procedures (emergency landings, terrain selection, engine failure after takeoff, emergency descents, in-flight engine, electrical and cabin fires) and Chapter 9 Approaches and Landings (simulated emergency landings, best glide, restart checks, never stretch a glide)', url: 'https://www.faa.gov/regulations_policies/handbooks_manuals/aviation/airplane_handbook' },
    { title: "Pilot's Handbook of Aeronautical Knowledge, FAA-H-8083-25C: Chapter 16 Navigation (Lost Procedures, 16-34) and Chapter 7 Aircraft Systems (carburetor ice). The B revision covers the same topics.", url: 'https://www.faa.gov/regulations_policies/handbooks_manuals/aviation/phak' },
    { title: 'Aeronautical Information Manual: 6-2-1 radar service for VFR aircraft in difficulty, 6-2 emergency locator transmitters (frequencies, testing, false alarms), 6-3-1 and 6-3-2 distress and urgency procedures (121.5 MHz, obtaining emergency assistance)', url: 'https://www.faa.gov/air_traffic/publications/atpubs/aim_html/chap6_section_2.html' },
    { title: '14 CFR 91.207 Emergency locator transmitters (battery replacement, 12-month inspection)', url: 'https://www.ecfr.gov/current/title-14/part-91/section-91.207' },
    { title: 'Aviation Maintenance Technician Handbook - General, FAA-H-8083-30B: Safety, Ground Operations, and Servicing, Engine Starting and Operation (fire during the starting procedure)', url: 'https://www.faa.gov/regulations_policies/handbooks_manuals/aviation/amtg_handbook.pdf' }
  ]
};

export default course;
