// Night flying: airplane light rules, airport beacons, runway and obstruction lights, pilot-controlled lighting, night
// vision, night illusions, and the night rules (the definition of night,
// position and anti-collision lights, passenger currency, night VFR fuel), and telling which way another airplane is
// going from its position lights.
// Plain-language summaries in our own words of 14 CFR 1.1, 61.57(b), 91.151
// and 91.209, AIM 2-1-4, 2-1-8, 2-1-9, 4-3-24, 8-1-5 and 8-1-6, PHAK
// FAA-H-8083-25C chapters 7 and 17 and the Airplane Flying Handbook FAA-H-8083-3C
// chapter 11. Drawings are made live as SVG (./draw.js); the other airplane is the
// real 3D trainer (Spindle, src/lib/plane3d.js) at night, only its own lights showing.

import { sceneHtml } from './draw.js';
import { mountPlane, planeThumb } from '../../lib/plane3d.js';

const shuffle = (rng, list) => { const a = list.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const pick = (rng, list) => list[Math.floor(rng() * list.length)];

// ---------------- facts used by the questions (unit-tested) ----------------
/** Airport beacons (AIM 2-1-9). */
export const BEACONS = {
  land: { flashes: 'White and green', marks: 'A lighted land airport' },
  water: { flashes: 'White and yellow', marks: 'A lighted water airport' },
  military: { flashes: 'Two quick white flashes, then green', marks: 'A military airport' },
  heliport: { flashes: 'Green, yellow and white', marks: 'A lighted heliport' }
};
/** Pilot-controlled lighting (AIM 2-1-8, table 2-1-3): clicks within 5 seconds -> intensity. */
export const PCL = { 7: 'Highest intensity available', 5: 'Medium or lower intensity', 3: 'Lowest intensity available', minutes: 15, window: 5 };
/**
 * Position lights (AFH FAA-H-8083-3C ch. 11, figure 11-4): red on the left wingtip, green on the right wingtip, white on
 * the tail. Each shines only into its own sector: red and green forward through 110 degrees to their own side, white
 * 140 degrees aft (the hangar's light coverage, after 14 CFR 23.1385-23.1401). So the colors you see say which way the
 * other airplane is going. `seen` = the steady lights a viewer sees in each case (unit-tested against the 3D model).
 */
export const DIRECTIONS = {
  toward: { answer: 'Coming toward you', seen: ['navLeft', 'navRight'], az: [0], el: [-10, -4, 0, 5, 12] },
  away: { answer: 'Going away from you', seen: ['tail'], az: [150, 165, 180, 195, 210], el: [-8, 0, 6, 12] },
  // off its right side (green) it moves across you from left to right; off its left side (red), from right to left
  l2r: { answer: 'Crossing from your left to your right', seen: ['navRight'], az: [72, 82, 90, 98], el: [-8, 0, 6, 12] },
  r2l: { answer: 'Crossing from your right to your left', seen: ['navLeft'], az: [262, 270, 278, 288], el: [-8, 0, 6, 12] }
};
const DIR_ANSWERS = Object.values(DIRECTIONS).map((d) => d.answer);
const DISTS = [220, 260, 320];
/** Another airplane (the Spindle trainer) at night: only its own lights, seen from `az` around it (0 = from dead ahead of it). */
export const nightPlane = (az, el = 4, dist = 260, extra = {}) => ({ plane: { night: true, blink: true, flight: true, from: { az, el, dist }, alt: "Another airplane's lights in the dark", ...extra } });
const dirScene = (rng, key) => { const d = DIRECTIONS[key]; return nightPlane(pick(rng, d.az), pick(rng, d.el), pick(rng, DISTS)); };

/** The night rules and their time windows. */
export const RULES = {
  positionLights: 'From sunset to sunrise',                                     // 14 CFR 91.209(a)
  night: 'End of evening to start of morning civil twilight',                  // 14 CFR 1.1
  currencyWindow: '1 hour after sunset to 1 hour before sunrise',              // 14 CFR 61.57(b)
  currency: { takeoffs: 3, landings: 3, fullStop: true, days: 90 },            // 14 CFR 61.57(b)(1)
  nightFuelMinutes: 45, dayFuelMinutes: 30,                                    // 14 CFR 91.151(a)
  darkAdaptMinutes: 30,                                                        // AIM 8-1-6, PHAK 25C ch. 17
  visionAltitude: 5000                                                         // AIM 8-1-6 (PHAK 25C: measurably above 4,000 ft)
};

// ---------------- items ----------------
const I = (id, group, short, label, title, text, answer, scene, qs) => ({ id, group, short, label, title, text, answer, scene, qs });
export const ITEMS = [
  // ---- airplane lights (the rules and the AIM's advice)
  I('lights-when', 'planes', 'SSSR', 'When position lights are on', 'Position lights: sunset to sunrise',
    'The rule (14 CFR 91.209) says an airplane may not be flown, or moved near a night flight operations area of an airport, from sunset to sunrise unless its position lights are on. That window starts earlier than "night" for logging.',
    'From sunset to sunrise', { view: 'timeline', hl: 'lights' },
    [() => ({ q: 'An airplane in flight must have lighted position lights during which period?', right: RULES.positionLights, wrong: ['From the end of civil twilight', '1 hour after sunset to 1 hour before sunrise', 'Only in poor visibility'] }),
      () => ({ q: 'You taxi out 10 minutes after sunset, while it is still fairly light. Must the position lights be on?', right: 'Yes, sunset has passed', wrong: ['No, not until civil twilight ends', 'No, not until 1 hour after sunset', 'Only if another airplane is near'] })]),
  I('anticollision', 'planes', 'ACL', 'Anti-collision lights', 'Anti-collision lights: on whenever you fly, day or night',
    'An airplane that has an anti-collision light system (a flashing beacon or strobes) must have it on whenever it is operated, day and night. The pilot in command may turn it off when that is safer, for example when strobes reflect back from haze or cloud.',
    'On day and night; off only when the pilot judges that safer', null,
    [() => ({ q: 'Your airplane has an anti-collision light system. When must it be on?', right: 'Whenever you operate it, day and night', wrong: ['Only from sunset to sunrise', 'Only at towered airports', 'Only above 10,000 feet'] }),
      () => ({ q: 'At night in haze, your strobes flash back off the haze and dazzle you. What may you do?', right: 'Turn them off, if you judge it safer', wrong: ['Nothing: they must stay on', 'Turn off the position lights', 'Climb into the haze'] })]),
  I('lights-on', 'planes', 'LTS', 'Landing lights on', 'Landing lights on near airports, day or night',
    'The FAA encourages pilots to turn on the landing light for takeoff, and whenever flying below 10,000 feet, day or night, especially within 10 miles of an airport, in poor visibility and where birds gather. Keep looking out anyway: not every airplane is lit.',
    'Below 10,000 feet, especially within 10 miles of an airport', null,
    [() => ({ q: 'The FAA encourages landing lights on, day or night, below what altitude?', right: '10,000 feet', wrong: ['3,000 feet', '18,000 feet', '1,000 feet'] }),
      () => ({ q: 'Within how many miles of an airport are landing lights especially encouraged?', right: '10 miles', wrong: ['2 miles', '30 miles', '50 miles'] })]),
  I('lights-runway', 'planes', 'RWYL', 'Lights on the runway', 'Lights when you enter the runway',
    'When entering the runway to take off or to line up and wait, turn on all exterior lights except the landing lights. Turn the landing lights on when cleared for takeoff, or as you start the takeoff roll at an airport without a working tower. Crossing a runway, all exterior lights are advised.',
    'All lights but the landing lights; landing lights at takeoff clearance', null,
    [() => ({ q: 'You line up and wait on the runway at night. Which lights should be on?', right: 'All exterior lights except landing lights', wrong: ['Only the position lights', 'No lights until cleared', 'Only the landing light'] }),
      () => ({ q: 'At a towered airport, when do the landing lights go on for takeoff?', right: 'When you are cleared for takeoff', wrong: ['When you start the engine', 'When you call ground', 'After you reach 1,000 feet'] })]),
  // ---- other airplanes: which way is it going? (AFH 3C ch. 11, figure 11-4)
  I('see-toward', 'traffic', 'G R', 'Red on your right, green on your left', 'Red on your right, green on your left: coming toward you',
    'Red is on the airplane\'s own left wingtip, green on its right. If you see both, with red on YOUR right and green on your left, you are looking at its nose: it is coming toward you, maybe on a collision course. Act now.',
    'Coming toward you', nightPlane(0, 8, 160, { night: 'moon', blink: false, alt: 'The trainer at night, nose toward you, its red and green wingtip lights lit' }), 'dir:toward'),
  I('see-away', 'traffic', 'W', 'White light only', 'Only the white tail light: going away from you',
    'The white light on the tail shines backward. If you see it but neither wingtip color, you are behind the airplane: it is going away from you, the way you are facing.',
    'Going away from you', nightPlane(180, 10, 160, { night: 'moon', blink: false, alt: 'The trainer at night from behind, its white tail light lit' }), 'dir:away'),
  I('see-l2r', 'traffic', 'G', 'Green light only', 'Only the green light: crossing from your left to your right',
    'Green is on the right wingtip and shines forward and to the right. Seeing green but no red or white means you are off the airplane\'s right side, so its nose points to your right: it is crossing from your left to your right.',
    'Crossing from your left to your right', nightPlane(90, 8, 160, { night: 'moon', blink: false, alt: 'The trainer at night from its right side, its green wingtip light lit' }), 'dir:l2r'),
  I('see-r2l', 'traffic', 'R', 'Red light only', 'Only the red light: crossing from your right to your left',
    'Red is on the left wingtip and shines forward and to the left. Seeing red but no green or white means you are off the airplane\'s left side, so its nose points to your left: it is crossing from your right to your left.',
    'Crossing from your right to your left', nightPlane(270, 8, 160, { night: 'moon', blink: false, alt: 'The trainer at night from its left side, its red wingtip light lit' }), 'dir:r2l'),
  I('see-beacon', 'traffic', 'BCN', 'The flashing beacon', 'The flashing red beacon: an airplane is there',
    'The anti-collision light flashes and shows all round (AIM 4-3-24: beacons or strobes, red or white; this airplane has a red beacon on top of the tail). It says an airplane is there, not which way it is going: read the steady wingtip and tail lights for that.',
    'It shows an airplane is there; the steady lights show its way', nightPlane(315, 14, 160, { night: 'moon', blink: false, alt: 'The trainer at night, its position lights and red beacon lit' }),
    [(rng) => ({ q: 'The red light on top of this airplane\'s tail flashes. What does that light tell you?', right: 'An airplane is there, not which way it goes', wrong: ['It is coming toward you', 'It is going away from you', 'It is about to land'], scene: dirScene(rng, pick(rng, Object.keys(DIRECTIONS))) }),
      () => ({ q: 'At night, which lights show which way another airplane is going?', right: 'The steady wingtip and tail lights', wrong: ['The flashing anti-collision beacon', 'The cabin lights', 'The landing light alone'] }),
      () => ({ q: 'You see a flashing red light far away, and no steady lights yet. What do you know?', right: 'An airplane is there, not which way it goes', wrong: ['It is coming toward you', 'It is crossing from your left', 'It is an airport beacon'] })]),
  // ---- airport lights
  I('bcn-land', 'airport', 'W G', 'Land airport beacon', 'White and green: a lighted land airport',
    'An airport beacon flashes as it turns, about 24 to 30 times a minute. Alternating white and green flashes mark a lighted land airport. Fly toward it until you can pick out the runway lights.',
    'White and green: a lighted land airport', { view: 'beacon', type: 'civil' }, 'beacon:land'),
  I('bcn-water', 'airport', 'W Y', 'Water airport beacon', 'White and yellow: a lighted water airport',
    'Alternating white and yellow flashes mark a lighted water airport, a seaplane base.',
    'White and yellow: a lighted water airport', { view: 'beacon', type: 'water' }, 'beacon:water'),
  I('bcn-military', 'airport', 'WWG', 'Military airport beacon', 'Two quick white flashes, then green: a military airport',
    'A military airport\'s beacon also flashes white and green, but its white flash comes as two quick flashes between the green ones.',
    'Two quick white flashes between green ones: a military airport', { view: 'beacon', type: 'military' }, 'beacon:military'),
  I('bcn-heliport', 'airport', 'GYW', 'Heliport beacon', 'Green, yellow and white: a lighted heliport',
    'A beacon that flashes green, yellow and white in turn marks a lighted heliport. Heliport beacons flash faster, 30 to 45 times a minute.',
    'Green, yellow and white: a lighted heliport', { view: 'beacon', type: 'heliport' }, 'beacon:heliport'),
  I('bcn-day', 'airport', 'DAY', 'Beacon on in daylight', 'A beacon on in daylight: maybe below VFR',
    'In Class B, C, D or E surface areas, a beacon turned on in daylight often means the visibility is under 3 miles or the ceiling under 1,000 feet, so a clearance is needed to land, take off or fly the pattern. Do not rely on the beacon alone: check the weather.',
    'The weather may be below VFR minimums; check it', { view: 'beacon', type: 'civil' },
    [() => ({ q: 'In a Class D surface area at noon, the airport beacon is on. What does that often mean?', right: 'The weather may be below VFR minimums', wrong: ['The tower has closed for the day', 'The runway lights are broken', 'Only military traffic may land'] }),
      () => ({ q: 'A beacon on in daylight often means conditions are below which values?', right: '3 miles visibility or a 1,000-foot ceiling', wrong: ['1 mile visibility or a 500-foot ceiling', '5 miles visibility or a 3,000-foot ceiling', '10 miles visibility'] })]),
  I('pcl-7', 'airport', '7×', 'Pilot-controlled lighting', 'Runway lights by radio: 7 clicks first',
    'At many airports without a tower open, you turn on the lights yourself by keying the microphone on the airport\'s lighting frequency. 7 clicks within 5 seconds gives the brightest setting; 5 gives medium or lower, 3 the lowest. Start with 7, then click fewer times to dim them.',
    '7 clicks within 5 seconds: brightest; then 5 or 3 to dim', { view: 'clicks', clicks: 7 },
    [() => ({ q: 'The airport\'s runway lights are radio-controlled. What do you key first?', right: 'The mic 7 times within 5 seconds', wrong: ['The mic 3 times within 5 seconds', 'The mic once, held for 5 seconds', 'The transponder ident button'] }),
      () => ({ q: 'Radio-controlled runway lights: what do 3 clicks within 5 seconds give?', right: PCL[3], wrong: [PCL[7], 'The lights turn off at once', 'The beacon only'] }),
      () => ({ q: 'Where do you find the frequency that turns on an airport\'s lights?', right: 'The Chart Supplement', wrong: ['Printed on the windsock', 'On the sectional chart only', 'In the airplane\'s flight manual'] })]),
  I('pcl-15', 'airport', '15m', 'Lights stay on 15 minutes', 'Radio-controlled lights stay on 15 minutes',
    'Lights you turn on by radio stay on for 15 minutes from the most recent keying. Key the mic again as you overfly the airport or just before final, so you are close enough for the receiver and have a full 15 minutes.',
    '15 minutes from the last keying; key again near the airport', { view: 'clicks', clicks: 7, note: 'on for 15 minutes' },
    [() => ({ q: 'After you key radio-controlled runway lights on, how long do they stay on?', right: '15 minutes from the last keying', wrong: ['5 minutes', '1 hour', 'Until you key them off'] }),
      () => ({ q: 'The lights are already on as you arrive. Why key the mic again before final?', right: 'To be sure of a full 15 minutes', wrong: ['To turn them off', 'To tell the tower you are there', 'It changes the runway in use'] })]),
  I('rwy-lights', 'airport', 'RWY', 'Runway and taxiway lights', 'Runway lights at night',
    'Runway edges are white. On instrument runways the last 2,000 feet (or half the runway, if less) show yellow: a caution zone. The end row shows green toward you as you land (the start) and red toward the runway (the far end). Taxiway edges are blue.',
    'White edges, yellow caution zone, green start, red end, blue taxiway', { view: 'runway', labels: true }, 'runway'),
  I('obstruction', 'airport', 'OBS', 'Obstruction lights', 'Red lights and flashing white mark obstructions',
    'Red lights, steady or flashing, mark obstructions such as towers. Very bright flashing white lights mark tall structures such as chimneys and towers, and the supports of power lines over rivers and gorges.',
    'Red or bright flashing white on a tall structure: an obstruction', { view: 'tower', kind: 'red' },
    [() => ({ q: 'You see these lights on something tall, away from any airport. What do they mark?', right: 'An obstruction, such as a tower', wrong: ['A lighted land airport', 'A heliport', 'A runway end'], scene: { view: 'tower', kind: 'red' } }),
      () => ({ q: 'Very bright flashing lights sit on top of a tall stack. What are they for?', right: 'To mark a tall structure', wrong: ['To mark a heliport', 'To mark a seaplane base', 'To show the wind direction'], scene: { view: 'tower', kind: 'white' } })]),
  // ---- night vision
  I('dark-adapt', 'vision', '30m', 'Dark adaptation', 'Dark adaptation: about 30 minutes',
    'In the dark your eyes slowly get more sensitive. Full dark adaptation takes about 30 minutes. A bright light for a second or more undoes much of it, so avoid bright lights before and during a night flight; you can close one eye while a bright light passes.',
    'About 30 minutes; a bright light starts it over', { view: 'adapt', minutes: 30, figure: 'night-dark-adaptation' },
    [() => ({ q: 'About how long do your eyes take to fully adapt to the dark?', right: 'About 30 minutes', wrong: ['About 2 minutes', 'About 5 minutes', 'About 2 hours'] }),
      () => ({ q: 'A bright light shines into your dark-adapted eyes for a few seconds. What happens?', right: 'Night vision is lost for a while', wrong: ['Nothing changes', 'Night vision gets sharper', 'Only colors look different'] }),
      () => ({ q: 'Bright lights are coming and you want to keep some night vision. What can you do?', right: 'Close one eye until they pass', wrong: ['Stare right at them', 'Turn up the cockpit lights', 'Blink quickly'] })]),
  I('off-center', 'vision', '10°', 'Off-center viewing', 'Look a little to one side',
    'The center of your eye works in bright light but has no rods, the cells that see in the dark. So at night a dim light can vanish if you look straight at it. Look about 5 to 10 degrees to one side, and move your eyes every 2 to 3 seconds.',
    'Look 5 to 10 degrees off center; move on every 2 to 3 seconds', { view: 'eye', look: 'off' },
    [() => ({ q: 'You want to see a dim light at night. Where should you look?', right: 'A little to one side of it', wrong: ['Straight at it', 'At the instrument panel', 'Only through the side window'] }),
      () => ({ q: 'Why can a dim light vanish if you look straight at it at night?', right: 'The eye\'s center has no rods', wrong: ['The windshield blocks it', 'Your eyes are too dark-adapted', 'The light is flashing'] }),
      () => ({ q: 'When scanning at night, how long should you look at each spot?', right: '2 to 3 seconds', wrong: ['10 seconds', 'Half a minute', 'Until it stops moving'] })]),
  I('red-light', 'vision', 'RED', 'Red cockpit light', 'Red light keeps night vision but hides chart colors',
    'Dim red light disturbs dark-adapted eyes least, but it distorts colors: magenta and yellow lines on a chart look red or disappear. Keep a dim white light ready for reading charts.',
    'Red protects night vision; use dim white to read charts', { view: 'cockpit', which: 'red' },
    [() => ({ q: 'Which cockpit light disturbs your dark-adapted eyes least?', right: 'Dim red light', wrong: ['Bright white light', 'The landing light', 'A phone screen at full brightness'] }),
      () => ({ q: 'What is the drawback of reading a chart under red light?', right: 'Some colors on the chart disappear', wrong: ['It ruins your night vision', 'It drains the battery', 'Nothing at all'] })]),
  I('vision-foes', 'vision', 'O2', 'What dulls night vision', 'What dulls night vision',
    'Night vision suffers above about 5,000 feet cabin altitude without extra oxygen, from carbon monoxide (smoking or exhaust), from too little vitamin A and after a long day in bright sun. Short strobe flashes do not hurt it.',
    'Altitude, carbon monoxide, poor diet, bright sun; not strobe flashes', null,
    [() => ({ q: 'Which of these does NOT dull your night vision?', right: 'Short anti-collision strobe flashes', wrong: ['Smoking (carbon monoxide)', 'A cabin altitude above 5,000 feet', 'Too little vitamin A'] }),
      () => ({ q: 'Without extra oxygen, above about what cabin altitude does night vision start to suffer?', right: '5,000 feet', wrong: ['12,500 feet', '14,000 feet', '18,000 feet'] })]),
  // ---- night illusions
  I('autokinesis', 'illusions', 'AUTO', 'Autokinesis', 'Autokinesis: a still light seems to move',
    'Stare at one light in the dark for several seconds and it seems to wander. A pilot who follows it can lose control. Keep your eyes moving and do not fixate on a single light.',
    'Autokinesis: keep your eyes moving', { view: 'wander', trail: true },
    [() => ({ q: 'You stare at a single light in the dark and it seems to drift. What is this called?', right: 'Autokinesis', wrong: ['False horizon', 'Black-hole approach', 'Flicker vertigo'], scene: { view: 'wander', trail: false } }),
      () => ({ q: 'How do you keep a lone light from seeming to wander?', right: 'Keep your eyes moving; do not stare', wrong: ['Stare harder at it', 'Close both eyes', 'Turn the cockpit lights up'] })]),
  I('false-horizon', 'illusions', 'HRZ', 'False horizon', 'False horizon: lights that look like the horizon',
    'With dark ground, scattered ground lights and stars, a sloping line of lights (a shoreline, a road) can look like the horizon. Level the wings with it and you fly banked. Check the attitude indicator.',
    'False horizon: trust the attitude indicator', { view: 'horizon', labels: true, figure: 'night-false-horizon' },
    [() => ({ q: 'Over dark water, a sloping line of shore lights looks level to you. What is this illusion?', right: 'False horizon', wrong: ['Autokinesis', 'Black-hole approach', 'Runway width illusion'], scene: { view: 'horizon', labels: false } }),
      () => ({ q: 'At night you cannot tell stars from ground lights. What keeps the wings level?', right: 'The attitude indicator', wrong: ['The brightest line of lights', 'The airspeed indicator', 'The magnetic compass'] })]),
  I('black-hole', 'illusions', 'HOLE', 'Black-hole approach', 'Black-hole approach: you feel too high and fly too low',
    'Landing over water or unlit land, the runway lights are the only lights. With nothing around them you feel higher than you are and fly too low an approach, risking landing short. Use the VASI or glide slope and the altimeter; go around if in doubt.',
    'You feel too high, fly too low and may land short', { view: 'blackhole', paths: true, figure: 'night-black-hole' },
    [() => ({ q: 'Approaching over dark water to a runway with nothing lit around it. What is the danger?', right: 'Flying too low and landing short', wrong: ['Flying too high and landing long', 'Landing too fast', 'Lining up with the wrong airport'], scene: { view: 'blackhole' } }),
      () => ({ q: 'Over unlit land toward a lone runway, you feel:', right: 'Higher than you really are', wrong: ['Lower than you really are', 'Faster than you really are', 'Exactly as high as you are'] }),
      () => ({ q: 'What helps most on an approach with no lights around the runway?', right: 'The VASI or glide slope and the altimeter', wrong: ['A steeper, faster approach', 'Looking for the beacon', 'Turning off the landing light'] })]),
  I('bright-runway', 'illusions', 'BRT', 'Bright runway lights', 'Bright runway lights seem closer: you fly too high',
    'Very bright runway and approach lights with few lights around them make the runway seem closer than it is, so pilots tend to fly a higher approach than normal.',
    'The runway seems closer; you tend to fly too high', { view: 'blackhole', paths: true, bright: true },
    [() => ({ q: 'Very bright runway lights, few lights around them. The runway seems near. What do you tend to do?', right: 'Fly a higher approach than normal', wrong: ['Fly a lower approach than normal', 'Land short of the runway', 'Turn final too early'], scene: { view: 'blackhole', bright: true } })]),
  I('ground-lights', 'illusions', 'ROAD', 'Ground lights mistaken for a runway', 'A lighted road can pass for a runway',
    'Lights along a straight path, like a highway or even a moving train, can be mistaken for runway or approach lights. Know where the airport is, find the beacon and match the light pattern to the airport diagram.',
    'A straight line of road lights can look like a runway', null,
    [() => ({ q: 'Why can a straight, lighted highway fool you at night?', right: 'It can look like runway lights', wrong: ['It hides the airport beacon', 'It makes the horizon tilt', 'It ruins dark adaptation'] })]),
  // ---- the night rules
  I('night-def', 'rules', 'CT', 'The definition of night', 'Night is civil twilight to civil twilight',
    '14 CFR 1.1 defines night as the time from the end of evening civil twilight to the beginning of morning civil twilight. Civil twilight ends when the sun\'s center is 6 degrees below the horizon. Night time you log, and night equipment rules, use this window.',
    'End of evening civil twilight to start of morning civil twilight', { view: 'timeline', hl: 'night' },
    [() => ({ q: 'Under 14 CFR 1.1, night is the time between:', right: RULES.night, wrong: ['Sunset and sunrise', '1 hour after sunset and 1 hour before sunrise', 'Full dark and first light'] }),
      () => ({ q: 'Evening civil twilight ends when the sun\'s center is how far below the horizon?', right: '6 degrees', wrong: ['1 degree', '12 degrees', '18 degrees'] })]),
  I('currency', 'rules', '3/90', 'Night passenger currency', 'Carrying passengers at night: 3 full-stop landings in 90 days',
    'To carry passengers from 1 hour after sunset to 1 hour before sunrise, you need, within the last 90 days, 3 takeoffs and 3 landings to a full stop made in that same window, as the sole pilot at the controls, in the same category, class and type.',
    '3 takeoffs and 3 full-stop landings, 1 hour after sunset to 1 hour before sunrise, in 90 days', { view: 'timeline', hl: 'currency' },
    [() => ({ q: 'To carry passengers at night, what must you have done within the last 90 days?', right: '3 takeoffs and 3 full-stop landings', wrong: ['3 touch-and-go landings', '1 full-stop landing', '5 takeoffs and landings of any kind'] }),
      () => ({ q: 'Those night currency landings must be made during which period?', right: RULES.currencyWindow, wrong: ['Sunset to sunrise', 'End to start of civil twilight', 'Any time of day'] }),
      () => ({ q: 'Night passenger currency counts landings made within how many days?', right: 'The last 90 days', wrong: ['The last 30 days', 'The last 60 days', 'The last 24 months'] })]),
  I('night-fuel', 'rules', '45m', 'Night VFR fuel', 'Night VFR fuel: plus 45 minutes',
    'Before a VFR flight at night in an airplane you need enough fuel, with the wind and forecast weather, to reach the first point of intended landing and then fly 45 more minutes at normal cruising speed. By day it is 30 minutes.',
    'To the first planned landing plus 45 minutes at normal cruise', { view: 'fuel' },
    [() => ({ q: 'Night VFR in an airplane: fuel to the first planned landing plus how long at normal cruise?', right: '45 minutes', wrong: ['30 minutes', '20 minutes', '60 minutes'] })])
];

// One short sentence shown after a miss (unit-tested: <= 110 characters).
export const MISS = {
  'lights-on': 'Landing lights are encouraged below 10,000 feet, especially within 10 miles of an airport.',
  'lights-runway': 'On the runway: all exterior lights but the landing lights; landing lights at takeoff clearance.',
  'lights-when': 'Position lights are required from sunset to sunrise (14 CFR 91.209).',
  anticollision: 'Anti-collision lights stay on day and night; the pilot may turn them off when that is safer.',
  'bcn-land': 'White and green flashes: a lighted land airport.',
  'bcn-water': 'White and yellow flashes: a lighted water airport.',
  'bcn-military': 'Two quick white flashes between green ones: a military airport.',
  'bcn-heliport': 'Green, yellow and white flashes: a lighted heliport.',
  'bcn-day': 'A beacon on in daylight often means under 3 miles or a ceiling under 1,000 ft. Check the weather.',
  'pcl-7': '7 clicks in 5 seconds: brightest. 5: medium or lower. 3: lowest. Frequency: Chart Supplement.',
  'pcl-15': 'Radio-controlled lights stay on 15 minutes from the last keying; key again near the airport.',
  'rwy-lights': 'Edges white, yellow caution zone at the far end, green where it starts, red at the end. Taxiways blue.',
  obstruction: 'Red, or very bright flashing white, on something tall marks an obstruction.',
  'dark-adapt': 'Full dark adaptation takes about 30 minutes; a bright light undoes it. Close one eye.',
  'off-center': 'The eye\'s center has no rods: look 5-10° to one side and move on every 2-3 seconds.',
  'red-light': 'Dim red light spares night vision but hides chart colors; read charts with dim white light.',
  'vision-foes': 'Altitude above 5,000 ft, carbon monoxide, poor diet and bright sun dull night vision. Strobes do not.',
  autokinesis: 'Autokinesis: a light you stare at seems to wander. Keep your eyes moving.',
  'false-horizon': 'A sloping line of lights can pass for the horizon. Trust the attitude indicator.',
  'black-hole': 'With no lights around the runway you feel high, fly low and may land short. Use VASI and altimeter.',
  'bright-runway': 'Bright runway lights seem closer, so pilots tend to fly a higher approach than normal.',
  'ground-lights': 'A straight row of road or train lights can look like a runway. Find the beacon and the pattern.',
  'night-def': '14 CFR 1.1: night = end of evening civil twilight to start of morning civil twilight (sun 6° down).',
  currency: 'Passengers at night: 3 takeoffs and 3 full-stop landings, 1 hr after sunset to 1 hr before sunrise, 90 days.',
  'night-fuel': 'Night VFR: fuel to the first planned landing plus 45 minutes at normal cruise (30 by day).',
  'see-toward': 'Red on your right, green on your left: you see its nose. It is coming toward you.',
  'see-away': 'White tail light only: you are behind it. It is going away from you.',
  'see-l2r': 'Green only: you see its right side, nose to your right. It is crossing from your left to your right.',
  'see-r2l': 'Red only: you see its left side, nose to your left. It is crossing from your right to your left.',
  'see-beacon': 'The flashing beacon shows an airplane is there; the steady wingtip and tail lights show its way.'
};

const BY_ID = new Map(ITEMS.map((i) => [i.id, i]));
const TOPIC = { planes: 'Airplane lights', traffic: 'Other airplanes at night', airport: 'Airport lights', vision: 'Night vision', illusions: 'Night illusions', rules: 'Night rules' };

// ---------------- prompts ----------------
function choose(item, { q, right, wrong, scene = null, detail }, rng) {
  const opts = shuffle(rng, [right, ...shuffle(rng, wrong.filter((w) => w !== right)).slice(0, 3)]);
  const ans = opts.indexOf(right);
  return {
    label: item.label, items: [item.id], question: q, hint: `Press 1-${opts.length}.`, scene,
    why: detail || MISS[item.id],
    answer: { type: 'choose', options: opts.map((o) => ({ label: o })) }, text: right, solution: ans,
    check: (i) => ({ correct: Number(i) === ans, expected: right, detail: detail || MISS[item.id] })
  };
}

const BEACON_SCENE = { land: 'civil', water: 'water', military: 'military', heliport: 'heliport' };
function beaconPrompt(item, kind, rng) {
  const b = BEACONS[kind];
  if (rng() < 0.6) {
    return choose(item, { q: 'You see this rotating beacon at night. What does it mark?', right: b.marks, wrong: Object.values(BEACONS).map((x) => x.marks), scene: { view: 'beacon', type: BEACON_SCENE[kind] } }, rng);
  }
  const what = { land: 'a lighted land airport', water: 'a lighted water airport', military: 'a military airport', heliport: 'a lighted heliport' }[kind];
  return choose(item, { q: `Which beacon flashes mark ${what}?`, right: b.flashes, wrong: Object.values(BEACONS).map((x) => x.flashes) }, rng);
}

// Which way is that airplane going? A picture of its lights (most of the time) or the same lights in words.
const IN_WORDS = {
  toward: 'You see a steady red light on your right and a steady green light on your left, a wingspan apart.',
  away: 'You see one steady white light and a flashing red one, but no red or green wingtip light.',
  l2r: 'You see a steady green light and a flashing red one, but no steady red or white light.',
  r2l: 'You see a steady red light and a flashing red one above it, but no green or white light.'
};
function directionPrompt(item, key, rng) {
  if (rng() < 0.75) {
    return choose(item, { q: 'Night: these are another airplane\'s lights. Which way is it going?', right: DIRECTIONS[key].answer, wrong: DIR_ANSWERS, scene: dirScene(rng, key) }, rng);
  }
  if (key === 'toward' && rng() < 0.5) {
    return choose(item, { q: 'Another airplane shows red on your right and green on your left. What should you think?', right: 'It may be on a collision course', wrong: ['It is flying your way, ahead of you', 'It is crossing well clear', 'It is parked on the ground'] }, rng);
  }
  return choose(item, { q: `${IN_WORDS[key]} Which way is that airplane going?`, right: DIRECTIONS[key].answer, wrong: DIR_ANSWERS }, rng);
}

const RUNWAY_PARTS = {
  edge: 'The edges of the runway',
  caution: 'Caution: the last 2,000 feet',
  threshold: 'Where the runway starts',
  end: 'The far end: the runway stops',
  taxi: 'The edges of a taxiway'
};
function runwayPrompt(item, rng) {
  const hl = pick(rng, Object.keys(RUNWAY_PARTS));
  return choose(item, { q: 'Landing at night, what do the bright (not dimmed) lights tell you?', right: RUNWAY_PARTS[hl], wrong: Object.values(RUNWAY_PARTS), scene: { view: 'runway', hl } }, rng);
}

export function makePrompt(itemId, rng) {
  const item = BY_ID.get(itemId);
  if (!item) throw new Error('unknown item ' + itemId);
  let p;
  if (typeof item.qs === 'string' && item.qs.startsWith('beacon:')) p = beaconPrompt(item, item.qs.slice(7), rng);
  else if (item.qs === 'runway') p = runwayPrompt(item, rng);
  else if (typeof item.qs === 'string' && item.qs.startsWith('dir:')) p = directionPrompt(item, item.qs.slice(4), rng);
  else p = choose(item, pick(rng, item.qs)(rng), rng);
  p.topic = TOPIC[item.group];
  return p;
}

const GROUP_IDS = Object.keys(TOPIC);
const POOLS = Object.fromEntries(GROUP_IDS.map((g) => [g, ITEMS.filter((i) => i.group === g).map((i) => i.id)]));

export const course = {
  id: 'night',
  kind: 'visual',
  title: 'Night flying',
  summary: 'Airplane light rules, which way another airplane is going from its lights, airport beacons and runway lights, turning on runway lights by radio, night vision, night illusions, and the night rules. Drawn live; a study aid in plain words, not legal advice.',
  items: ITEMS,
  pools: { ...POOLS, all: ITEMS.map((i) => i.id) },
  startSet: { planes: 2, traffic: 2, airport: 3, vision: 2, illusions: 2, rules: 2 },
  levels: GROUP_IDS.map((g) => ({ id: g, title: TOPIC[g], pool: g, single: true, make: (ctx) => makePrompt(ctx.pick(g).id, ctx.rng) })),
  autoLevel(cards, rng) { return this.levels[Math.floor(rng() * this.levels.length)]; },
  itemById: (id) => BY_ID.get(id) || null,
  gridLabel: (item) => ({ big: item.short, small: item.label }),
  intro(itemId) { const i = BY_ID.get(itemId); return { title: i.title, text: i.text, scene: i.scene, answer: i.answer }; },
  renderScene(container, scene, { size = 280, thumb = false } = {}) {
    container.innerHTML = '';
    if (!scene) return;
    if (scene.plane) {   // the real 3D trainer (night: only its own lights)
      const width = thumb ? Math.min(size, 140) : Math.round(size * 1.15), height = Math.round(width * 0.7);
      (thumb ? planeThumb : mountPlane)(container, scene.plane, { width, height });
      return;
    }
    container.innerHTML = sceneHtml(scene, thumb ? Math.min(size, 140) : Math.round(size * 1.15));
  },
  keysLine: 'Choices: 1-4 · ?: show the answer · Esc: pause',
  sources: [
    { title: '14 CFR 1.1 (definition of night), 61.57(b) (night takeoff and landing experience), 91.151(a) (VFR fuel), 91.209 (aircraft lights), eCFR, checked December 2026', url: 'https://www.ecfr.gov/current/title-14' },
    { title: 'Aeronautical Information Manual: 2-1-4 Runway Edge Light Systems, 2-1-8 Pilot Control of Airport Lighting, 2-1-9 Airport/Heliport Beacons, 4-3-24 Use of Aircraft Lights, 8-1-5 Illusions in Flight, 8-1-6 Vision in Flight', url: 'https://www.faa.gov/air_traffic/publications/atpubs/aim_html/' },
    { title: "Pilot's Handbook of Aeronautical Knowledge, FAA-H-8083-25C, Chapter 7 Aircraft Systems (position and anti-collision lights on the electrical system) and Chapter 17 Aeromedical Factors (night vision, night blind spot, dark adaptation, night vision illusions). The B revision teaches the same.", url: 'https://www.faa.gov/regulations_policies/handbooks_manuals/aviation/phak' },
    { title: 'Airplane Flying Handbook, FAA-H-8083-3C, Chapter 11 Night Operations (night vision, night illusions, position lights and figure 11-4: red left wingtip, green right, white tail, and how they show another airplane\'s direction; airport lighting, radio-controlled lights)', url: 'https://www.faa.gov/regulations_policies/handbooks_manuals/aviation/airplane_handbook' }
  ]
};

export default course;
