// Aeromedical factors: the four kinds of hypoxia, symptoms, altitudes and the
// oxygen rule, time of useful consciousness, hyperventilation, carbon
// monoxide, dehydration, fatigue, ear and sinus blocks, decompression sickness
// and flying after scuba diving, alcohol and medication rules, and the
// vestibular, visual and landing illusions. Plain-language summaries of PHAK
// FAA-H-8083-25C chapter 17, AIM chapter 8 section 1 and 14 CFR 91.17 and
// 91.211, in our own words. A study aid, not medical advice: questions about
// your own health go to an aviation medical examiner (AME).

import { sceneHtml } from './draw.js';

const shuffle = (rng, list) => { const a = list.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const pick = (rng, list) => list[Math.floor(rng() * list.length)];
const uniq = (a) => [...new Set(a)];

// ---------------- facts used by the questions (unit-tested) ----------------
export const HYPOXIA_TYPES = { hypoxic: 'Hypoxic hypoxia', hypemic: 'Hypemic hypoxia', stagnant: 'Stagnant hypoxia', histotoxic: 'Histotoxic hypoxia' };
/** 14 CFR 91.211(a): who must use or be provided supplemental oxygen at a cabin pressure altitude. */
export function oxygenRule(ft) {
  if (ft > 15000) return 'crew always; every occupant provided';
  if (ft > 14000) return 'crew always';
  if (ft > 12500) return 'crew after 30 minutes';
  return 'none required';
}
/** AIM 8-1-2(d) / PHAK 25C ch. 17: recommended wait before flying after scuba diving, hours. */
export function diveWait({ decoStop, aboveFt8000 }) {
  if (aboveFt8000) return 24;
  return decoStop ? 24 : 12;
}
/** 14 CFR 91.17(a): may this person act as a crewmember? */
export function mayFlyAfterAlcohol({ hoursSinceDrink, bac, impaired = false }) {
  return hoursSinceDrink >= 8 && bac < 0.04 && !impaired;
}
/** PHAK 25C figure 17-1, time of useful consciousness (no supplemental oxygen). */
export const TUC = { 25000: '3 to 5 minutes', 28000: '2½ to 3 minutes', 30000: '1 to 2 minutes', 35000: '30 to 60 seconds', 40000: '15 to 20 seconds' };
// Landing illusions (AIM 8-1-5c, PHAK figure 17-7): what you feel and what you then do.
const FEEL = {
  low: 'You feel too high, so you fly too low',
  high: 'You feel too low, so you fly too high',
  far: 'You feel too far away, so you fly too low',
  close: 'You feel too close, so you fly too high',
  pitch: 'You feel nose-up, so you steepen the approach'
};
export const APPROACH_EFFECT = { narrow: 'low', wide: 'high', upslope: 'low', downslope: 'high', featureless: 'low', rain: 'low', haze: 'far', fog: 'pitch', lights: 'close' };
export const ILLUSION_NAMES = {
  leans: 'The leans', coriolis: 'Coriolis illusion', spiral: 'Graveyard spiral', somatogravic: 'Somatogravic illusion',
  elevator: 'Elevator illusion', autokinesis: 'Autokinesis', falsehorizon: 'False horizon'
};

// ---------------- items ----------------
const I = (id, short, label, group, title, text, answer, scene) => ({ id, short, label, group, title, text, answer, scene });
const AME = 'see an aviation medical examiner (AME)';
export const ITEMS = [
  // hypoxia and breathing
  I('hypoxic', 'HYPX', 'Hypoxic hypoxia', 'hypoxia', 'Hypoxic hypoxia: not enough oxygen in',
    'The body as a whole cannot get enough oxygen. For pilots the cause is altitude: the air is still about 21 percent oxygen, but its pressure is lower, so less gets into the blood.',
    'Altitude: lower oxygen pressure', { chain: true, broken: 'air' }),
  I('hypemic', 'HYPM', 'Hypemic hypoxia', 'hypoxia', 'Hypemic hypoxia: the blood cannot carry it',
    'The blood cannot carry enough oxygen. The most common cause is carbon monoxide; anemia, blood loss and a recent blood donation can do it too.',
    'Carbon monoxide, anemia, blood donation', { chain: true, broken: 'blood' }),
  I('stagnant', 'STAG', 'Stagnant hypoxia', 'hypoxia', 'Stagnant hypoxia: the blood is not flowing',
    'Oxygen-rich blood is not moving to the tissues that need it: high G forces in flight, cold that cuts circulation to hands and feet, or an arm that "falls asleep".',
    'High G, cold, poor circulation', { chain: true, broken: 'flow' }),
  I('histotoxic', 'HIST', 'Histotoxic hypoxia', 'hypoxia', 'Histotoxic hypoxia: the cells cannot use it',
    'Enough oxygen reaches the cells, but they cannot use it. Alcohol, other drugs such as narcotics, and poisons cause it.',
    'Alcohol, drugs, poisons', { chain: true, broken: 'cells' }),
  I('symptoms', 'SYMP', 'Hypoxia symptoms', 'hypoxia', 'Hypoxia: the signs and the cure',
    'Early signs can be euphoria and a carefree feeling; then headache, slow reactions, poor judgment, drowsiness, tingling, blue lips and nails (cyanosis) and narrowing vision. It can feel normal. Treat it with oxygen or by descending.',
    'Often feels fine; use oxygen or descend', { body: 'breath', note: 'Euphoria · headache · poor judgment · blue lips' }),
  I('altitudes', 'ALT', 'Altitude effects', 'hypoxia', 'How high before it matters',
    'Night vision fades from as low as 5,000 ft cabin altitude. In a healthy pilot other big effects usually start above 12,000 ft. The AIM encourages oxygen above 10,000 ft by day and above 5,000 ft at night.',
    'Night vision from 5,000 ft; oxygen advised above 10,000 by day', { ladder: true, show: [5000, 10000] }),
  I('oxygen', 'O2', 'The oxygen rule', 'hypoxia', 'The oxygen rule (14 CFR 91.211)',
    'Cabin altitude above 12,500 ft up to 14,000 ft MSL: the required crew uses oxygen after 30 minutes there. Above 14,000 ft: the crew uses it the whole time. Above 15,000 ft: every occupant must be provided oxygen.',
    '12,500 (after 30 min) · 14,000 (always) · 15,000 (everyone provided)', { ladder: true, show: [12500, 14000, 15000] }),
  I('tuc', 'TUC', 'Useful consciousness', 'hypoxia', 'Time of useful consciousness',
    'The longest time a pilot can still make and carry out sensible, life-saving decisions without supplemental oxygen. Above 10,000 ft it shrinks fast: about 3 to 5 minutes at 25,000 ft and 1 to 2 minutes at 30,000 ft.',
    '25,000 ft: 3 to 5 min · 30,000 ft: 1 to 2 min', { ladder: true, show: [], figure: 'aeromed-oxygen-cannula' }),
  I('hyperv', 'HYPV', 'Hyperventilation', 'hypoxia', 'Hyperventilation: breathing too much',
    'Fast, deep breathing, often from stress, blows off too much carbon dioxide: dizziness, tingling, hot and cold feelings, muscle spasms. Slow your breathing, talk aloud, or breathe into a bag. On oxygen? Check the oxygen first.',
    'Slow the breathing; talk aloud', { body: 'breath', note: 'Too much CO₂ breathed out' }),
  // body and medicine
  I('co', 'CO', 'Carbon monoxide', 'body', 'Carbon monoxide: no color, no smell',
    'Engine exhaust leaking into a cabin heater can bring in carbon monoxide, which grabs the blood about 200 times more easily than oxygen. Headache, drowsiness, dizziness or an exhaust smell: heater off, fresh air vents open, oxygen if you have it.',
    'Heater off, fresh air on, oxygen if available', { body: 'co', note: 'Exhaust leak into the cabin heat' }),
  I('dehydration', 'H2O', 'Dehydration', 'body', 'Dehydration: drink before you are thirsty',
    'Heat, wind, altitude, coffee, tea and alcohol dry you out. The first noticeable effect is fatigue. Thirst comes late, so drink regularly: the handbook suggests 2 to 4 quarts of water every 24 hours.',
    'First sign is fatigue; thirst comes too late', { body: 'water', note: 'Drink regularly, not just when thirsty' }),
  I('fatigue', 'TIRD', 'Fatigue', 'body', 'Fatigue: acute or chronic',
    'Acute fatigue (a long day, little sleep) is fixed by rest and a good night\'s sleep; if you have it, stay on the ground. Chronic fatigue builds over a long time, is not fixed by one night\'s sleep, and needs a physician.',
    'Acute: rest. Chronic: see a physician', { body: 'sleep', note: 'No training overcomes fatigue in the air' }),
  I('earblock', 'EAR', 'Ear block', 'body', 'Ear block: mostly on the way down',
    'Air escapes the middle ear easily in a climb; in a descent you must open the tube to the throat: swallow, yawn, or pinch the nose and blow gently. A cold or allergy can block it. Do not fly congested; if pain stays after landing, see a doctor.',
    'Descent: swallow, yawn, or pinch and blow gently', { body: 'ear', note: 'Eardrum pushed in on descent' }),
  I('sinusblock', 'SINU', 'Sinus block', 'body', 'Sinus block',
    'Congestion can plug the small openings of the sinuses, most often during descent. It brings sharp pain above the eyes or in the cheeks, where it can even make the upper teeth ache. Avoid it by not flying with a cold or allergy.',
    'Most often in descent; cheeks, brow, upper teeth', { body: 'sinus', note: 'Above the eyebrows and in the cheeks' }),
  I('diving', 'DIVE', 'Flying after diving', 'body', 'Flying after scuba diving',
    'Diving loads the body with extra nitrogen. Before flying up to 8,000 ft wait at least 12 hours after a dive with no decompression stops, and 24 hours after one that needed stops. Above 8,000 ft, wait 24 hours after any dive.',
    '12 h (no stops) · 24 h (stops) · 24 h above 8,000 ft', { body: 'dive', note: '12 h · 24 h · 24 h above 8,000 ft' }),
  I('dcs', 'DCS', 'Decompression sickness', 'body', 'Decompression sickness at altitude',
    'Low pressure lets dissolved nitrogen form bubbles; joint pain ("the bends") is the most common sign. Use 100 percent oxygen, descend, land and get checked by an AME or a hyperbaric specialist, even if it goes away.',
    'Oxygen, descend, land, get checked', { body: 'dcs', note: 'Nitrogen bubbles: the bends' }),
  I('alcohol', '8 H', 'Alcohol rule', 'body', 'Alcohol: the rule (14 CFR 91.17)',
    'No acting as a crewmember within 8 hours after any alcoholic drink, while under the influence, or with a blood or breath alcohol of 0.04 or more. All three must be met. A pilot also may not carry a passenger who appears drunk, except a patient under care in an emergency.',
    '8 hours, under 0.04, and not under the influence', { body: 'alcohol', note: '8 hours · under 0.04 · not impaired' }),
  I('alcoholbody', 'HANG', 'Alcohol in the body', 'body', 'Alcohol lasts longer than you think',
    'The body needs about 3 hours to clear one drink, a hangover still impairs you, and altitude multiplies the effect. The AIM suggests 12 to 24 hours between bottle and throttle, depending on how much you drank.',
    'AIM: allow 12 to 24 hours', { body: 'alcohol', note: 'A hangover is still impairment' }),
  I('meds', 'MEDS', 'Medication', 'body', 'Medication and flying',
    `No flying on any drug that affects your faculties against safety. Cold and allergy pills can cause drowsiness and make hypoxia worse. Wait at least 48 hours after the first dose of a new medicine. In doubt, ${AME}.`,
    `In doubt, ${AME}`, { body: 'meds', note: 'Ask an AME before you fly on it' }),
  // spatial disorientation (AIM 8-1-5b, PHAK ch. 17)
  I('leans', 'LEAN', 'The leans', 'spatial', 'The leans',
    'After a slow bank you did not notice, leveling the wings feels like banking the other way. You may lean, or roll back into the old bank. The most common illusion.',
    'Level wings feel like a bank the other way', { illusion: 'leans', note: 'Level, but it feels banked the other way' }),
  I('coriolis', 'CORI', 'Coriolis illusion', 'spatial', 'Coriolis illusion',
    'In a long, steady turn, a quick head movement (looking down for a chart) can make you feel rotation on a whole different axis. The most overwhelming illusion: keep head movements small.',
    'Head movement in a long turn', { illusion: 'coriolis', note: 'A head movement during a long turn' }),
  I('spiral', 'SPRL', 'Graveyard spiral', 'spatial', 'Graveyard spiral',
    'In a long, steady turn you stop feeling the turn and notice only the altitude loss. Pulling back to stop the descent tightens the spiral and you lose even more height.',
    'Pulling back tightens the spiral', { illusion: 'spiral', note: 'Banked and descending, but it feels level' }),
  I('somatogravic', 'SOMA', 'Somatogravic illusion', 'spatial', 'Somatogravic illusion',
    'Fast acceleration, such as on takeoff, feels like the nose pitching up, so a pilot may push into a dive. Fast deceleration feels nose-down, so a pilot may pull into a stall.',
    'Acceleration feels like nose-up', { illusion: 'somatogravic', note: 'Speeding up feels like nose-up' }),
  I('elevator', 'ELEV', 'Elevator illusion', 'spatial', 'Elevator illusion',
    'An updraft lifting the airplane feels like a climb, so the pilot pushes the nose down. A downdraft feels like a descent, so the pilot pulls the nose up.',
    'Updraft feels like a climb', { illusion: 'elevator', note: 'An updraft feels like a climb' }),
  I('autokinesis', 'AUTO', 'Autokinesis', 'spatial', 'Autokinesis',
    'In the dark, a single still light stared at for many seconds seems to move. Trying to line up with it can cost you control. Keep your eyes moving.',
    'A still light seems to move', { illusion: 'autokinesis', note: 'A still light seems to wander' }),
  I('falsehorizon', 'HRZN', 'False horizon', 'spatial', 'False horizon',
    'A sloping cloud top, an obscured horizon, or ground lights and stars mixed in the dark can be mistaken for the horizon, so you line the wings up with the wrong line.',
    'Sloping clouds or lights taken for the horizon', { illusion: 'falsehorizon', note: 'A sloping cloud top taken for the horizon' }),
  I('instruments', 'TRST', 'Trust the instruments', 'spatial', 'Coping with spatial disorientation',
    'Without outside visual references, your inner ear and seat of the pants mislead you. Get instrument training before flying where there is no horizon, avoid sudden head movements, and trust the instruments over your feelings.',
    'Believe the instruments, not your body', { illusion: 'instruments' }),
  // landing illusions (AIM 8-1-5c, PHAK figure 17-7)
  I('rwywidth', 'WDTH', 'Runway width', 'landing', 'Runway width illusion',
    'A narrower runway than you are used to makes you feel too high, so you fly a low approach and may land short. A wider one does the opposite: you feel too low, level off high and land hard or long.',
    'Narrow: feel high, fly low', { approach: 'narrow', path: true, note: 'Narrow runway: low approach' }),
  I('rwyslope', 'SLOP', 'Runway slope', 'landing', 'Runway and terrain slope illusion',
    'An upsloping runway or terrain makes you feel too high, so you fly a low approach. A downsloping runway makes you feel too low, so you fly a high approach.',
    'Upslope: feel high, fly low', { approach: 'upslope', path: true, note: 'Upsloping runway: low approach' }),
  I('featureless', 'DARK', 'Featureless terrain', 'landing', 'Featureless terrain: the "black hole"',
    'Over water, dark land or fresh snow, with no ground features, you feel higher than you are and fly a low approach. Use the altimeter and a glide path light or glideslope.',
    'Feel high, fly low', { approach: 'featureless', path: true, note: 'No ground features: low approach', figure: 'aeromed-black-hole' }),
  I('atmosphere', 'HAZE', 'Rain, haze and fog', 'landing', 'Rain, haze and fog',
    'Rain on the windshield makes you feel higher and haze makes the runway seem farther away: both lead to a low approach. Flying into fog feels like pitching up, so pilots steepen the approach, often abruptly.',
    'Rain, haze: low approach. Fog: steepen', { approach: 'haze', path: true, note: 'Haze: runway seems farther, low approach' }),
  I('groundlights', 'LITE', 'Ground lighting', 'landing', 'Ground lighting illusions',
    'Bright runway and approach lights with dark land around them make the runway seem closer, so you fly a high approach. A road or a lit train can also be mistaken for runway lights.',
    'Bright lights: feel close, fly high', { approach: 'lights', path: true, note: 'Bright lights: high approach' })
];

// One short line shown after a miss (<= 110 characters).
export const MISS = {
  hypoxic: 'Hypoxic: not enough oxygen gets in, as at altitude where the oxygen pressure is lower.',
  hypemic: 'Hypemic: the blood cannot carry oxygen. Carbon monoxide is the most common cause.',
  stagnant: 'Stagnant: the blood is not flowing to the tissues, as under high G or in the cold.',
  histotoxic: 'Histotoxic: the cells cannot use the oxygen, from alcohol, drugs or poisons.',
  symptoms: 'Hypoxia can feel fine or even euphoric. Treat it with supplemental oxygen or by descending.',
  altitudes: 'Night vision fades from 5,000 ft. AIM: oxygen above 10,000 ft by day, 5,000 ft at night.',
  oxygen: 'Over 12,500: crew after 30 min. Over 14,000: crew always. Over 15,000: everyone provided oxygen.',
  tuc: 'Useful consciousness shrinks fast with altitude: 3 to 5 min at 25,000 ft, 1 to 2 min at 30,000 ft.',
  hyperv: 'Hyperventilation: slow the breathing, talk aloud or use a bag. On oxygen, check the oxygen first.',
  co: 'Carbon monoxide has no color or smell. Heater off, fresh air vents open, oxygen if you have it.',
  dehydration: 'Dehydration shows first as fatigue, and thirst comes late. Drink water regularly.',
  fatigue: 'Acute fatigue: rest and stay on the ground. Chronic fatigue needs a physician.',
  earblock: 'Ear blocks happen mostly in descent: swallow, yawn, or pinch the nose and blow gently.',
  sinusblock: 'Sinus blocks happen most often in descent: pain at the brow or cheeks, even the upper teeth.',
  diving: 'After diving: 12 h (no stops) or 24 h (stops) up to 8,000 ft; 24 h above 8,000 ft.',
  dcs: 'Decompression sickness: 100% oxygen, descend, land, get checked even if it goes away.',
  alcohol: 'No flying within 8 hours of a drink, under the influence, or at 0.04 or more.',
  alcoholbody: 'About 3 hours per drink, hangovers still impair, and altitude makes it worse. AIM: 12 to 24 h.',
  meds: 'No drug that affects your faculties. New medicine: wait 48 h. In doubt, ask an AME.',
  leans: 'The leans: after an unnoticed slow bank, leveling the wings feels like banking the other way.',
  coriolis: 'Coriolis: a head movement in a long turn feels like rotation on another axis.',
  spiral: 'Graveyard spiral: the turn feels level; pulling back tightens the spiral.',
  somatogravic: 'Somatogravic: acceleration feels nose-up (pilot dives); deceleration feels nose-down.',
  elevator: 'Elevator illusion: an updraft feels like a climb, so the pilot pushes the nose down.',
  autokinesis: 'Autokinesis: a single still light in the dark seems to move if you stare at it.',
  falsehorizon: 'False horizon: sloping clouds or ground lights mistaken for the real horizon.',
  instruments: 'Without outside references your body misleads you: trust the instruments.',
  rwywidth: 'Narrow runway: feel high, fly low. Wide runway: feel low, fly high.',
  rwyslope: 'Upslope: feel high, fly low. Downslope: feel low, fly high.',
  featureless: 'Featureless terrain (water, dark, snow): feel high, fly low.',
  atmosphere: 'Rain: feel high. Haze: feel far. Both give a low approach. Fog: feel nose-up, steepen.',
  groundlights: 'Bright lights in dark surroundings: the runway seems close, so you fly high.'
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

const HYPOXIA_CASES = {
  hypoxic: ['You climb to 14,000 ft with no supplemental oxygen.', 'At altitude the air holds the same share of oxygen, but at lower pressure.'],
  hypemic: ['A cracked exhaust lets carbon monoxide in through the cabin heater.', 'You donated blood yesterday and fly today.'],
  stagnant: ['Pulling high G in a steep turn keeps blood from reaching the brain.', 'Cold weather cuts the circulation to your hands and feet.'],
  histotoxic: ['Alcohol in the blood keeps the cells from using the oxygen they get.', 'A poison stops the cells from using oxygen.']
};
function hypoxiaType(item, rng) {
  const names = Object.values(HYPOXIA_TYPES);
  if (rng() < 0.35) return choose(item, { q: 'The crossed-out link shows where oxygen gets stuck. Which kind of hypoxia is it?', right: HYPOXIA_TYPES[item.id], wrong: names, scene: { chain: true, broken: item.scene.broken, labels: true } }, rng);
  return choose(item, { q: `${pick(rng, HYPOXIA_CASES[item.id])} Which kind of hypoxia?`, right: HYPOXIA_TYPES[item.id], wrong: names }, rng);
}

const HYP = {
  symptoms: (item, rng) => {
    const k = pick(rng, ['early', 'danger', 'treat']);
    if (k === 'early') return choose(item, { q: 'Which can be one of the first signs of hypoxia?', right: 'A happy, carefree feeling',
      wrong: ['Sharp ear pain', 'Feeling of tumbling backward', 'Itching skin'] }, rng);
    if (k === 'danger') return choose(item, { q: 'Why is hypoxia so dangerous to a pilot?', right: 'It can feel as if everything is normal',
      wrong: ['It always causes sudden pain', 'It only happens above 25,000 ft', 'It is easy to feel coming'] }, rng);
    return choose(item, { q: 'You suspect hypoxia. What fixes it?', right: 'Supplemental oxygen, or descend',
      wrong: ['Breathe faster', 'Climb above the clouds', 'Drink coffee'] }, rng);
  },
  altitudes: (item, rng) => {
    const k = pick(rng, ['night', 'day', 'nightO2', 'sig']);
    const opts = ['5,000 ft', '10,000 ft', '12,000 ft', '15,000 ft'];
    if (k === 'night') return choose(item, { q: 'Night vision can start to fade at cabin altitudes as low as:', right: '5,000 ft', wrong: opts }, rng);
    if (k === 'day') return choose(item, { q: 'For best protection, the AIM encourages oxygen by day above:', right: '10,000 ft', wrong: opts }, rng);
    if (k === 'nightO2') return choose(item, { q: 'For best protection, the AIM encourages oxygen at night above:', right: '5,000 ft', wrong: opts }, rng);
    return choose(item, { q: 'In a healthy pilot, the big effects of hypoxia (other than night vision) usually do not appear below:', right: '12,000 ft', wrong: opts }, rng);
  },
  oxygen: (item, rng) => {
    const cases = [
      { ft: 12500, q: 'Cabin altitude 13,500 ft MSL for 45 minutes. What does the rule require?', right: 'Crew uses oxygen for the time over 30 minutes' },
      { ft: 14000, q: 'Cabin altitude 14,500 ft MSL. What does the rule require?', right: 'Crew uses oxygen the whole time there' },
      { ft: 15000, q: 'Cabin altitude 15,500 ft MSL. What does the rule require for passengers?', right: 'Each one must be provided oxygen' }
    ];
    const c = pick(rng, cases);
    return choose(item, { q: c.q, right: c.right, wrong: ['Crew uses oxygen for the time over 30 minutes', 'Crew uses oxygen the whole time there', 'Each one must be provided oxygen', 'Nothing until 18,000 ft'],
      scene: { ladder: true, show: [], hl: c.ft, hideHl: true } }, rng);
  },
  tuc: (item, rng) => {
    const k = pick(rng, ['what', '25', '30']);
    if (k === 'what') return choose(item, { q: 'What is time of useful consciousness?', right: 'Time left to act sensibly without oxygen',
      wrong: ['Time until you fall asleep at night', 'Time a CO detector takes to react', 'Time to clear a blocked ear'] }, rng);
    const ft = k === '25' ? 25000 : 30000;
    return choose(item, { q: `About how long is the time of useful consciousness at ${ft.toLocaleString('en-US')} ft MSL (handbook figure)?`, right: TUC[ft],
      wrong: Object.values(TUC).concat(['About an hour']) }, rng);
  },
  hyperv: (item, rng) => {
    const k = pick(rng, ['what', 'fix', 'o2']);
    if (k === 'what') return choose(item, { q: 'A tense moment, and you notice fast, deep breathing, dizziness and tingling fingers. Likely cause?', right: 'Breathing out too much carbon dioxide',
      wrong: ['Too much oxygen in the cabin', 'A sinus block', 'The leans'] }, rng);
    if (k === 'o2') return choose(item, { q: 'You are on supplemental oxygen and feel symptoms like hyperventilation. First step?', right: 'Check the oxygen system is working',
      wrong: ['Breathe faster', 'Climb higher', 'Ignore it; it is only stress'] }, rng);
    return choose(item, { q: 'What helps with hyperventilation?', right: 'Slow the breathing and talk aloud',
      wrong: ['Breathe faster and deeper', 'Climb to get cooler air', 'Take an allergy pill'] }, rng);
  }
};

const BODY = {
  co: (item, rng) => {
    if (rng() < 0.5) return choose(item, { q: 'Heater on, and you get a headache and feel drowsy. What do you do first?', right: 'Heater off, fresh air vents open',
      wrong: ['Turn the heater up', 'Climb higher', 'Close all the vents'], scene: { body: 'co' } }, rng);
    return choose(item, { q: 'Why is carbon monoxide hard to notice?', right: 'It has no color and no smell',
      wrong: ['It only appears above 10,000 ft', 'It smells like fuel', 'It shows on the oil gauge'] }, rng);
  },
  dehydration: (item, rng) => {
    if (rng() < 0.5) return choose(item, { q: 'What is usually the first noticeable effect of dehydration?', right: 'Fatigue',
      wrong: ['Blue lips', 'Ear pain', 'Seeing lights move'] }, rng);
    return choose(item, { q: 'Why should you drink before you feel thirsty on a long, hot flight?', right: 'Thirst comes too late',
      wrong: ['Water prevents ear blocks', 'Coffee works better than water', 'Thirst means hypoxia'] }, rng);
  },
  fatigue: (item, rng) => {
    if (rng() < 0.5) return choose(item, { q: 'You slept badly after a long, hard day. Best choice?', right: 'Rest and stay on the ground',
      wrong: ['Fly; experience makes up for it', 'Drink coffee and go', 'Fly, but only at night'] }, rng);
    return choose(item, { q: 'Tired for weeks, and a good night\'s sleep does not help. What then?', right: 'See a physician',
      wrong: ['Fly more to get used to it', 'Use more caffeine', 'Nothing; it will pass'] }, rng);
  },
  earblock: (item, rng) => {
    const k = pick(rng, ['when', 'fix', 'cold']);
    if (k === 'when') return choose(item, { q: 'When is equalizing your ears usually harder?', right: 'During descent',
      wrong: ['During climb', 'In level cruise', 'On the ground'], scene: { body: 'ear' } }, rng);
    if (k === 'cold') return choose(item, { q: 'You have a cold and a stuffy nose. Best way to avoid an ear block?', right: 'Do not fly until it clears',
      wrong: ['Use nasal spray and go', 'Descend faster', 'Hold your breath on the way down'] }, rng);
    return choose(item, { q: 'Your ears feel blocked in the descent. What can help?', right: 'Swallow, yawn, or pinch and blow gently',
      wrong: ['Climb back and stay up', 'Breathe faster', 'Turn the heater on'], scene: { body: 'ear' } }, rng);
  },
  sinusblock: (item, rng) => {
    if (rng() < 0.5) return choose(item, { q: 'When does a sinus block happen most often?', right: 'During descent',
      wrong: ['During climb', 'In level cruise', 'During taxi'], scene: { body: 'sinus' } }, rng);
    return choose(item, { q: 'A block in the cheek sinuses (maxillary) can make what ache?', right: 'The upper teeth',
      wrong: ['The knees', 'The lower back', 'The fingertips'], scene: { body: 'sinus' } }, rng);
  },
  diving: (item, rng) => {
    const cases = [
      [{ decoStop: false, aboveFt8000: false }, 'A dive with no decompression stops; you will fly at 6,500 ft. Wait at least:'],
      [{ decoStop: true, aboveFt8000: false }, 'A dive that needed decompression stops; you will fly at 6,500 ft. Wait at least:'],
      [{ decoStop: false, aboveFt8000: true }, 'A dive with no decompression stops; you will fly at 9,500 ft. Wait at least:']
    ];
    const [c, q] = pick(rng, cases);
    return choose(item, { q, right: `${diveWait(c)} hours`, wrong: ['12 hours', '24 hours', '4 hours', '48 hours'] }, rng);
  },
  dcs: (item, rng) => {
    if (rng() < 0.5) return choose(item, { q: 'What is the most common sign of altitude decompression sickness?', right: 'Joint pain (the bends)',
      wrong: ['Ear pain in a climb', 'A light that seems to move', 'Feeling nose-up'] }, rng);
    return choose(item, { q: 'Signs of decompression sickness fade as you descend. What now?', right: 'Keep on oxygen, land and get checked',
      wrong: ['Climb back to cruise', 'Continue the trip as planned', 'Move the sore joint to work out the pain'] }, rng);
  },
  alcohol: (item, rng) => {
    const k = pick(rng, ['rule', 'case', 'case2']);
    if (k === 'rule') return choose(item, { q: 'Which is the federal alcohol rule for crewmembers?', right: '8 hours, under 0.04, and not under the influence',
      wrong: ['4 hours, and under 0.08', '8 hours, and under 0.08', '12 hours, any level after that'] }, rng);
    if (k === 'case') return choose(item, { q: 'Last drink 9 hours ago, but a test shows 0.05. May you fly?', right: 'No: it must be under 0.04',
      wrong: ['Yes: 8 hours have passed', 'Yes, as a student pilot', 'Yes, below 10,000 ft'] }, rng);
    return choose(item, { q: 'One beer 6 hours ago, and you feel fine. May you fly now?', right: 'No: wait the full 8 hours',
      wrong: ['Yes, if under 0.04', 'Yes, with a passenger who is a pilot', 'Yes, during the day'] }, rng);
  },
  alcoholbody: (item, rng) => {
    const k = pick(rng, ['clear', 'aim', 'hang']);
    if (k === 'clear') return choose(item, { q: 'About how long does the body need to clear the alcohol in one drink?', right: 'About 3 hours',
      wrong: ['About 30 minutes', 'About 1 hour', 'About 24 hours'] }, rng);
    if (k === 'aim') return choose(item, { q: 'How long does the AIM suggest between bottle and throttle, as a good practice?', right: '12 to 24 hours, by how much you drank',
      wrong: ['Exactly 8 hours', '4 hours', '1 hour per drink'] }, rng);
    return choose(item, { q: 'Flying with a hangover:', right: 'You are still impaired',
      wrong: ['Is fine after 8 hours', 'Is cured by coffee', 'Is cured by oxygen'] }, rng);
  },
  meds: (item, rng) => {
    const k = pick(rng, ['new', 'doubt', 'cold']);
    if (k === 'new') return choose(item, { q: 'You start a new medicine. How long after the first dose should you wait before flying?', right: 'At least 48 hours',
      wrong: ['1 hour', '8 hours', 'No wait'], scene: { body: 'meds' } }, rng);
    if (k === 'cold') return choose(item, { q: 'Many cold and allergy pills can cause drowsiness. What else can they do?', right: 'Make you more prone to hypoxia',
      wrong: ['Prevent hypoxia', 'Sharpen night vision', 'Stop the leans'] }, rng);
    return choose(item, { q: 'You are not sure whether a medicine is safe for flying. Who should you ask?', right: 'An aviation medical examiner',
      wrong: ['Air traffic control', 'Another student pilot', 'Nobody; just fly'], scene: { body: 'meds' } }, rng);
  }
};

const SPATIAL_CASES = {
  leans: ['After a long, gentle turn you never felt, you level the wings and feel banked the other way.'],
  coriolis: ['In a long steady turn, you bend down to pick up a dropped chart and feel a tumbling rotation.'],
  spiral: ['In a long turn you notice only the altitude dropping, pull back, and descend even faster.'],
  somatogravic: ['On a dark night takeoff, the fast acceleration makes you feel the nose is pitching up.'],
  elevator: ['A sudden updraft lifts the airplane and you feel you are climbing, so you push the nose down.'],
  autokinesis: ['On a dark night, a single light you stare at seems to drift around.'],
  falsehorizon: ['You line the wings up with a sloping cloud top, thinking it is the horizon.']
};
const SPATIAL_DO = {
  leans: 'Roll back into the old bank, or lean', coriolis: 'Maneuver hard to stop a rotation that is not there',
  spiral: 'Pull back, tightening the spiral', somatogravic: 'Push the nose down into a dive',
  elevator: 'Push the nose down', autokinesis: 'Chase the light and lose control', falsehorizon: 'Fly the wings level with the wrong line'
};
function spatialPrompt(item, rng) {
  if (item.id === 'instruments') {
    if (rng() < 0.5) return choose(item, { q: 'In clouds your body says you are turning, but the attitude indicator shows level flight. Believe:', right: 'The flight instruments',
      wrong: ['Your inner ear', 'The seat of your pants', 'Whichever feels stronger'] }, rng);
    return choose(item, { q: 'Which habit helps prevent spatial disorientation in a turn?', right: 'Avoid sudden head movements',
      wrong: ['Close your eyes briefly', 'Stare at one light', 'Look around quickly and often'] }, rng);
  }
  const names = Object.values(ILLUSION_NAMES);
  if (rng() < 0.65) {
    const scene = rng() < 0.5 ? { illusion: item.id } : null;
    return choose(item, { q: `${pick(rng, SPATIAL_CASES[item.id])} Which illusion is this?`, right: ILLUSION_NAMES[item.id], wrong: names, scene }, rng);
  }
  return choose(item, { q: `What does a pilot who believes this illusion tend to do? (${ILLUSION_NAMES[item.id]})`, right: SPATIAL_DO[item.id],
    wrong: Object.values(SPATIAL_DO), scene: { illusion: item.id } }, rng);
}

const LANDING_CASES = {
  rwywidth: [['narrow', 'You land at an airport whose runway is much narrower than at home. What is the usual illusion?'],
    ['wide', 'You land on a runway much wider than you are used to. What is the usual illusion?']],
  rwyslope: [['upslope', 'The runway ahead slopes uphill. What is the usual illusion?'], ['downslope', 'The runway ahead slopes downhill. What is the usual illusion?']],
  featureless: [['featureless', 'A night approach over dark water with no lights below. What is the usual illusion?'],
    ['featureless', 'An approach over unbroken fresh snow. What is the usual illusion?']],
  atmosphere: [['rain', 'Heavy rain on the windshield during the approach. What is the usual illusion?'], ['haze', 'Thick haze on the approach. What is the usual illusion?'],
    ['fog', 'You fly into fog on the approach. What is the usual illusion?']],
  groundlights: [['lights', 'A very bright runway with almost no other lights around it. What is the usual illusion?']]
};
function landingPrompt(item, rng) {
  const [kind, q] = pick(rng, LANDING_CASES[item.id]);
  return choose(item, { q, right: FEEL[APPROACH_EFFECT[kind]], wrong: Object.values(FEEL), scene: { approach: kind } }, rng);
}

export function makePrompt(itemId, rng) {
  const item = BY_ID.get(itemId);
  if (!item) throw new Error('unknown item ' + itemId);
  if (HYPOXIA_TYPES[itemId]) return hypoxiaType(item, rng);
  if (HYP[itemId]) return HYP[itemId](item, rng);
  if (BODY[itemId]) return BODY[itemId](item, rng);
  if (item.group === 'spatial') return spatialPrompt(item, rng);
  return landingPrompt(item, rng);
}

const GROUP_IDS = ['hypoxia', 'body', 'spatial', 'landing'];
const POOLS = Object.fromEntries(GROUP_IDS.map((g) => [g, ITEMS.filter((i) => i.group === g).map((i) => i.id)]));

export const course = {
  id: 'aeromed',
  kind: 'visual',
  title: 'Aeromedical factors',
  summary: 'How the body copes with flying: the four kinds of hypoxia, the oxygen rule, hyperventilation, carbon monoxide, dehydration, fatigue, ear and sinus blocks, flying after diving, alcohol and medication rules, and the illusions that fool your senses. A study aid, not medical advice: ask an aviation medical examiner about your own health.',
  items: ITEMS,
  pools: { ...POOLS, all: ITEMS.map((i) => i.id) },
  startSet: { hypoxia: 2, body: 2, spatial: 2, landing: 2 },
  levels: [
    { id: 'hypoxia', title: 'Oxygen and breathing', pool: 'hypoxia', single: true, make: (ctx) => makePrompt(ctx.pick('hypoxia').id, ctx.rng) },
    { id: 'body', title: 'Body and medicine', pool: 'body', single: true, make: (ctx) => makePrompt(ctx.pick('body').id, ctx.rng) },
    { id: 'spatial', title: 'Senses that mislead', pool: 'spatial', single: true, make: (ctx) => makePrompt(ctx.pick('spatial').id, ctx.rng) },
    { id: 'landing', title: 'Approach illusions', pool: 'landing', single: true, make: (ctx) => makePrompt(ctx.pick('landing').id, ctx.rng) }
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
  keysLine: 'Choices: 1-4 · ?: show the answer · Esc: pause',
  sources: [
    { title: "Pilot's Handbook of Aeronautical Knowledge, FAA-H-8083-25C (2023), Chapter 17 Aeromedical Factors: hypoxia types and symptoms, time of useful consciousness (figure 17-1), hyperventilation, middle ear and sinus problems, spatial disorientation and illusions, optical illusions (figure 17-7), carbon monoxide, fatigue, dehydration, alcohol, drugs, decompression sickness and scuba diving", url: 'https://www.faa.gov/regulations_policies/handbooks_manuals/aviation/phak' },
    { title: 'Aeronautical Information Manual, Chapter 8 Section 1: 8-1-1 Fitness for Flight (alcohol, medication, fatigue, IMSAFE), 8-1-2 Effects of Altitude (hypoxia, ear block, sinus block, decompression sickness after scuba diving), 8-1-3 Hyperventilation, 8-1-4 Carbon Monoxide, 8-1-5 Illusions in Flight', url: 'https://www.faa.gov/air_traffic/publications/atpubs/aim_html/chap8_section_1.html' },
    { title: 'The rules themselves (US government, public domain): 14 CFR 91.17 Alcohol or drugs, 14 CFR 91.211 Supplemental oxygen', url: 'https://www.ecfr.gov/current/title-14/chapter-I/subchapter-F/part-91' }
  ]
};

export default course;
