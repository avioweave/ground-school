// Airport signs, markings, lighting and runway numbers.
// Generic illustrations drawn from scratch (draw.js) following the
// descriptions in the AIM chapter 2; no real airport is shown.

import { signSvg, markingSvg, beaconSvg, vasiSvg, papiSvg, lightsSvg, runwayCompassSvg, parallelSvg } from './draw.js';

const pickOne = (rng, list) => list[Math.floor(rng() * list.length)];
const shuffle = (rng, list) => { const a = list.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const num = (s) => Number(String(s ?? '').replace(/[^0-9.-]/g, ''));

// ---------------- runway numbers (pure) ----------------

/** Runway number for a magnetic heading: heading / 10, rounded; 0 becomes 36. */
export function runwayNumber(magHeading) {
  const n = Math.round((((magHeading % 360) + 360) % 360) / 10);
  return n === 0 ? 36 : n;
}
/** The number at the other end of the same runway. */
export function oppositeEnd(n) {
  const o = (n + 18) % 36;
  return o === 0 ? 36 : o;
}
/** Read "09", "9", "rwy 9", "9L" as 9; NaN if there is no number. */
export function readRunway(input) {
  const m = String(input ?? '').match(/\d{1,2}/);
  return m ? Number(m[0]) : NaN;
}

// ---------------- recognition items ----------------
// scene: what renderScene draws. meaning: the answer as an option label.

const SIGN = (panels) => ({ sign: panels });
export const RECOG = [
  // Signs (AIM 2-3-8 and following)
  { id: 'sign-hold', group: 'sign', short: '4-22', label: 'Holding position sign',
    title: 'Runway holding position sign', meaning: 'Stop here: runway ahead, enter only with a clearance',
    text: 'Red with white numbers: a mandatory sign. It stands at the hold line where a taxiway meets a runway (here runway 4-22). Do not go past it without a clearance from the tower; at a non-towered airport, stop and look before you go.',
    scene: SIGN([{ kind: 'mandatory', text: '4-22' }]) },
  { id: 'sign-noentry', group: 'sign', short: 'NO', label: 'No entry sign',
    title: 'No entry sign', meaning: 'Aircraft must not enter here',
    text: 'Red with a white circle and bar: a mandatory sign. Aircraft may not enter this area, for example a one-way exit or a road.',
    scene: SIGN([{ kind: 'noentry' }]) },
  { id: 'sign-ils', group: 'sign', short: 'ILS', label: 'ILS critical area sign',
    title: 'ILS critical area holding position sign', meaning: 'Hold here when told to, to keep clear of an instrument landing signal',
    text: 'Red with white "ILS": a mandatory sign. When the tower says "hold short of the ILS critical area", stop here so your airplane does not disturb the landing signal.',
    scene: SIGN([{ kind: 'ils' }]) },
  { id: 'sign-loc-twy', group: 'sign', short: 'B', label: 'Taxiway location sign',
    title: 'Taxiway location sign', meaning: 'You are on taxiway B',
    text: 'Black with a yellow letter and yellow border: a location sign. It tells you which taxiway you are on now.',
    scene: SIGN([{ kind: 'location', text: 'B' }]) },
  { id: 'sign-loc-rwy', group: 'sign', short: '22', label: 'Runway location sign',
    title: 'Runway location sign', meaning: 'You are on runway 22',
    text: 'Black with yellow numbers and a yellow border: a location sign showing which runway you are on.',
    scene: SIGN([{ kind: 'location', text: '22' }]) },
  { id: 'sign-dir', group: 'sign', short: '←A', label: 'Direction sign',
    title: 'Direction sign', meaning: 'Taxiway A goes off to the left',
    text: 'Yellow with black letters and an arrow: a direction sign. It shows which way another taxiway goes at the next intersection.',
    scene: SIGN([{ kind: 'direction', text: 'A', arrow: 'left', arrowSide: 'left' }, { kind: 'location', text: 'B' }]) },
  { id: 'sign-dest', group: 'sign', short: 'RAMP', label: 'Destination sign',
    title: 'Destination sign', meaning: 'This way to the ramp (parking area)',
    text: 'Yellow with black letters and an arrow, naming a place instead of a taxiway: a destination sign, for example the ramp, fuel or a runway.',
    scene: SIGN([{ kind: 'destination', text: 'RAMP', arrow: 'right', arrowSide: 'right' }]) },
  { id: 'sign-boundary', group: 'sign', short: 'BNDY', label: 'Runway boundary sign',
    title: 'Runway boundary sign', meaning: 'Past this point you are clear of the runway',
    text: 'Yellow with a black picture of the hold line. You see it while leaving a runway: once your whole airplane is past it, you are clear of the runway.',
    scene: SIGN([{ kind: 'boundary' }]) },
  { id: 'sign-distance', group: 'sign', short: '3', label: 'Distance remaining sign',
    title: 'Runway distance remaining sign', meaning: '3,000 feet of runway left',
    text: 'Black with a white number, beside the runway: thousands of feet of runway still ahead.',
    scene: SIGN([{ kind: 'distance', text: '3' }]) },
  // Markings (AIM 2-3)
  { id: 'mk-hold', group: 'marking', short: '‖┆', label: 'Hold line',
    title: 'Runway holding position marking', meaning: 'Hold line: stop on the solid-line side',
    ask: 'stop on the solid-line side; cross only with a clearance',
    text: 'Four yellow lines across the taxiway, two solid and two dashed. Coming from the taxiway you meet the solid lines first: stop before them unless cleared onto the runway. From the runway side (dashed first) you may cross to leave the runway.',
    scene: { marking: 'hold' } },
  { id: 'mk-threshold', group: 'marking', short: '||||', label: 'Threshold',
    title: 'Threshold markings', meaning: 'The start of the runway for landing (threshold)',
    ask: 'the start of the part of the runway you land on',
    text: 'A row of white stripes across the runway near its end marks the threshold, the beginning of the part you land on. The runway number is painted just beyond it.',
    scene: { marking: 'threshold' } },
  { id: 'mk-aiming', group: 'marking', short: '▮ ▮', label: 'Aiming point',
    title: 'Aiming point marking', meaning: 'Aiming point, about 1,000 feet past the threshold',
    ask: 'two broad bars to aim for, about 1,000 feet down the runway',
    text: 'Two broad white bars, one each side of the centerline, about 1,000 feet past the threshold: a visual aiming point for landing.',
    scene: { marking: 'aiming' } },
  { id: 'mk-tdz', group: 'marking', short: '≡ =', label: 'Touchdown zone',
    title: 'Touchdown zone markings', meaning: 'Touchdown zone: groups of bars every 500 feet',
    ask: 'groups of bars every 500 feet that help you judge distance',
    text: 'Groups of three, two and one white bars in pairs along the runway, every 500 feet: they mark the touchdown zone and help you judge distance.',
    scene: { marking: 'tdz' } },
  { id: 'mk-displaced', group: 'marking', short: '↑↑|', label: 'Displaced threshold',
    title: 'Displaced threshold', meaning: 'Displaced threshold: taxi and take off here, but do not land before the bar',
    ask: 'taxi and take off here, but do not land before the bar',
    text: 'White arrows leading to a white bar across the runway. The arrowed part may be used for taxi, takeoff and rolling out, but not for touching down when landing this way.',
    scene: { marking: 'displaced' } },
  { id: 'mk-closed', group: 'marking', short: 'X', label: 'Closed',
    title: 'Closed runway or taxiway', meaning: 'Closed: do not use',
    ask: 'do not use this runway or taxiway',
    text: 'A large X on a runway or taxiway means it is closed.',
    scene: { marking: 'closed' } },
  { id: 'mk-twy', group: 'marking', short: '│', label: 'Taxiway lines',
    title: 'Taxiway centerline and edge markings', meaning: 'Taxiway: follow the yellow centerline; double yellow lines are the edge',
    ask: 'follow the yellow centerline; double yellow lines are the edge',
    text: 'Taxiway markings are yellow; runway markings are white. Keep the nose wheel on the single yellow centerline. Solid double yellow lines mark the taxiway edge: the pavement beyond is not for taxiing.',
    scene: { marking: 'twy-edge' } },
  // Lights (AIM 2-1, 2-2)
  { id: 'lt-rwy-edge', group: 'light', short: 'WHT', label: 'Runway edge lights', color: 'White',
    title: 'Runway edge lights', meaning: 'Runway edge lights (white)',
    text: 'White lights line both edges of a runway. On instrument runways the last 2,000 feet (or half the runway) show yellow, a caution zone.',
    scene: { lights: 'runway-edge' } },
  { id: 'lt-taxi-edge', group: 'light', short: 'BLU', label: 'Taxiway edge lights', color: 'Blue',
    title: 'Taxiway edge lights', meaning: 'Taxiway edge lights (blue)',
    text: 'Blue lights line the edges of taxiways. "Blue for taxi."',
    scene: { lights: 'taxi-edge' } },
  { id: 'lt-taxi-center', group: 'light', short: 'GRN', label: 'Taxiway centerline lights', color: 'Green',
    title: 'Taxiway centerline lights', meaning: 'Taxiway centerline lights (green)',
    text: 'Some taxiways have green lights set into the centerline.',
    scene: { lights: 'taxi-center' } },
  { id: 'lt-threshold', group: 'light', short: 'G/R', label: 'Threshold lights', color: 'Green toward you when landing',
    title: 'Threshold and runway end lights', meaning: 'Threshold lights (green when landing; red at the far end)',
    text: 'A row of lights across the runway end. Landing, you see them green: the runway starts here. The same row shows red toward the runway, so the far end looks red: the runway ends there.',
    scene: { lights: 'threshold' } }
];

const BEACONS = [
  { type: 'civil', label: 'Lighted land airport' },
  { type: 'water', label: 'Water airport (seaplanes)' },
  { type: 'heliport', label: 'Heliport' },
  { type: 'military', label: 'Military airport' }
];
const PAPI = [
  { white: 4, label: 'Well above the glide path' },
  { white: 3, label: 'Slightly above the glide path' },
  { white: 2, label: 'On the glide path' },
  { white: 1, label: 'Slightly below the glide path' },
  { white: 0, label: 'Well below the glide path' }
];
const VASI = [
  { state: 'high', label: 'Too high' },
  { state: 'on', label: 'On the glide path' },
  { state: 'low', label: 'Too low' }
];

const SPECIAL = [
  { id: 'rwy-number', group: 'runway', short: '÷10', label: 'Runway number', mode: 'typed',
    title: 'Runway numbers', text: 'A runway is numbered by its magnetic direction divided by 10 and rounded: a runway pointing 274° magnetic is runway 27. Headings near north (355-004) are runway 36, never 0.',
    scene: { runway: { heading: 274, numbers: ['27', '9'] } }, answer: '274° → runway 27' },
  { id: 'rwy-opposite', group: 'runway', short: '±18', label: 'Other end', mode: 'choose',
    title: 'The other end of the runway', text: 'The two ends of a runway point opposite ways, 180° apart, so their numbers differ by 18: runway 9 is runway 27 from the other end; 4 is 22.',
    scene: { runway: { heading: 90, numbers: ['9', '27'] } }, answer: 'Runway 9 / 27' },
  { id: 'rwy-parallel', group: 'runway', short: 'L C R', label: 'Parallel runways', mode: 'choose',
    title: 'Parallel runways: L, C and R', text: 'Parallel runways share a number and add L (left), C (center) or R (right), as seen by a pilot landing that way.',
    scene: { parallel: { base: '27', hl: 0 } }, answer: 'The left one, as you land: 27L' },
  { id: 'beacon', group: 'light', short: 'BCN', label: 'Rotating beacon', mode: 'choose',
    title: 'Airport rotating beacon', text: 'Flashing white and green: a lighted land airport. White and yellow: a water airport. White, yellow and green: a heliport. Two quick white flashes between green ones: a military airport. Seen in daytime at a towered airport, it may mean the weather is below basic VFR minimums.',
    scene: { beacon: 'civil' }, answer: 'White and green: a lighted land airport' },
  { id: 'vasi', group: 'light', short: 'VASI', label: 'VASI', mode: 'choose',
    title: 'VASI: two bars of lights', text: 'A VASI has a near and a far bar. "Red over white, you\'re all right": far bar red, near bar white. Both white: too high. Both red: too low.',
    scene: { vasi: 'on' }, answer: 'Red over white: on the glide path' },
  { id: 'papi', group: 'light', short: 'PAPI', label: 'PAPI', mode: 'choose',
    title: 'PAPI: four lights in a row', text: 'Two white and two red: on the glide path. More white: higher (three white slightly high, four white well above). More red: lower (three red slightly low, four red well below).',
    scene: { papi: 2 }, answer: 'Two white, two red: on the glide path' }
];

export const ITEMS = [...SPECIAL, ...RECOG.map((r) => ({ ...r, mode: 'choose' }))];
// One plain line on why, shown after a miss (the item texts' sources: AIM chapter 2, sections 1 and 3).
const WHY = {
  "beacon": "White-green: land airport; white-yellow: water; white-yellow-green: heliport; two whites between greens: military.",
  "sign-hold": "Red with white numbers is a mandatory sign at the hold line: go past it only with a clearance.",
  "sign-noentry": "The white circle and bar on red is a mandatory no-entry sign: aircraft may not go in.",
  "sign-ils": "Red \"ILS\" is a mandatory sign: when told to, hold there so you do not disturb the landing signal.",
  "sign-dir": "Yellow with black letters and an arrow is a direction sign: another taxiway goes that way.",
  "sign-dest": "A yellow sign with an arrow naming a place (ramp, fuel, a runway) is a destination sign.",
  "sign-boundary": "The boundary sign shows the hold line from the runway side: once past it, you are clear.",
  "mk-hold": "Coming from the taxiway you meet the solid lines first: stop before them unless cleared.",
  "mk-threshold": "The row of white stripes near the runway end marks the threshold, where landing may begin.",
  "mk-aiming": "Two broad white bars about 1,000 ft past the threshold are the aiming point.",
  "mk-tdz": "Pairs of three, two and one bars every 500 ft mark the touchdown zone and help judge distance.",
  "mk-displaced": "Before a displaced threshold you may taxi, take off and roll out, but not touch down landing that way.",
  "mk-twy": "Taxiway markings are yellow, runway markings white: follow the single yellow centerline.",
  "lt-rwy-edge": "White lights line runway edges; on instrument runways the last 2,000 ft show yellow, a caution zone.",
  "lt-threshold": "Threshold lights show green to a landing airplane and red from the runway side: the runway ends there.",
  "lt-taxi-edge": "Taxiway edge lights are blue: \"blue for taxi\". Runway edges are white.",
  "lt-taxi-center": "Lights set into a taxiway centerline are green.",
  "mk-closed": "A large X on a runway or taxiway means it is closed.",
  "sign-distance": "Black with a white number beside the runway: thousands of feet of runway left.",
  "sign-loc-rwy": "Black with yellow numbers and a yellow border is a location sign: the runway you are on.",
  "sign-loc-twy": "Black with a yellow letter and border is a location sign: the taxiway you are on now."
};
for (const it of ITEMS) if (WHY[it.id]) it.why = WHY[it.id];
const BY_ID = new Map(ITEMS.map((i) => [i.id, i]));

// ---------------- prompt makers ----------------

function recogPrompt(item, rng) {
  const same = RECOG.filter((r) => r.group === item.group && r.id !== item.id);
  const others = shuffle(rng, same).slice(0, 3);
  const reverse = item.group !== 'light' ? rng() < 0.4 : rng() < 0.5;
  if (item.group === 'light' && reverse) {
    const colors = shuffle(rng, ['White', 'Blue', 'Green', 'Red', 'Yellow'].filter((c) => c !== item.color.split(' ')[0])).slice(0, 3);
    const opts = shuffle(rng, [item.color, ...colors]);
    const ans = opts.indexOf(item.color);
    return {
      label: item.label, items: [item.id], question: `What color are ${item.label.toLowerCase()}?`, hint: 'Press 1-4.', scene: null,
      answer: { type: 'choose', options: opts.map((o) => ({ label: o })) }, text: item.color, solution: ans,
      why: item.why, check: (i) => ({ correct: Number(i) === ans, expected: item.color, detail: item.text })
    };
  }
  const all = shuffle(rng, [item, ...others]);
  const ans = all.indexOf(item);
  if (reverse) {
    return {
      label: item.label, items: [item.id], question: `Which one means: ${(item.ask || item.meaning).toLowerCase()}?`, hint: 'Press 1-4.', scene: null,
      answer: { type: 'choose', options: all.map((o, k) => ({ label: `Picture ${k + 1}`, scene: o.scene, size: item.group === 'marking' ? 124 : 150 })) }, text: item.title, solution: ans,
      why: item.why, check: (i) => ({ correct: Number(i) === ans, expected: item.title, detail: item.text })
    };
  }
  return {
    label: item.label, items: [item.id], question: item.group === 'sign' ? 'What does this sign tell you?' : item.group === 'marking' ? 'What does this marking mean?' : 'What are these lights?',
    hint: 'Press 1-4.', scene: item.scene,
    answer: { type: 'choose', options: all.map((o) => ({ label: o.meaning })) }, text: item.meaning, solution: ans,
    why: item.why, check: (i) => ({ correct: Number(i) === ans, expected: item.meaning, detail: item.text })
  };
}

export const MAKERS = {
  'rwy-number'(item, rng) {
    let h;
    do { h = 1 + Math.floor(rng() * 360); } while (h % 10 === 5);
    const n = runwayNumber(h);
    const hs = String(h).padStart(3, '0');
    return {
      label: item.label, items: [item.id], question: `The arrow is your landing direction: ${hs}° magnetic. What runway are you landing on?`,
      hint: 'Divide by 10 and round. Type it, then press Enter.', placeholder: 'For example 27',
      scene: { runway: { heading: h } }, answer: { type: 'typed' }, text: String(n), solution: String(n),
      why: `${hs} ÷ 10 = ${(h / 10).toFixed(1)}, rounded: ${n}.`,
      check(input) {
        const v = readRunway(input);
        const ok = v === n;
        let detail = `${hs} ÷ 10 = ${(h / 10).toFixed(1)}, rounded: ${n}.`;
        if (v === 0) detail += ' There is no runway 0: headings near north are runway 36.';
        else if (v === oppositeEnd(n)) detail += ' That is the number at the other end.';
        return { correct: ok, expected: String(n), detail, why: detail };
      }
    };
  },
  'rwy-opposite'(item, rng) {
    const n = 1 + Math.floor(rng() * 36);
    const o = oppositeEnd(n);
    const cands = [o, n, ((n + 9 - 1) % 36) + 1, ((n + 27 - 1) % 36) + 1, ((o + 1 - 1) % 36) + 1];
    const opts = [...new Set(cands)].slice(0, 4);
    const sh = shuffle(rng, opts);
    const ans = sh.indexOf(o);
    return {
      label: item.label, items: [item.id], question: `You are on runway ${n}. What number is at the other end?`, hint: 'The other end points the opposite way (180° around). Press 1-4.',
      scene: { runway: { heading: (n * 10) % 360, numbers: [String(n), '?'], show: true } }, answer: { type: 'choose', options: sh.map((x) => ({ label: String(x) })) },
      text: String(o), solution: ans,
      why: `${n} ${n > 18 ? '- 18' : '+ 18'} = ${o}: the same runway seen from the other end.`, check: (i) => ({ correct: Number(i) === ans, expected: String(o), detail: `${n} ${n > 18 ? '- 18' : '+ 18'} = ${o}: the same runway seen from the other end.` })
    };
  },
  'rwy-parallel'(item, rng) {
    const base = 1 + Math.floor(rng() * 36);
    const hl = Math.floor(rng() * 3);
    const right = `${base}${'LCR'[hl]}`;
    const opts = shuffle(rng, [`${base}L`, `${base}C`, `${base}R`, `${oppositeEnd(base)}${'LCR'[hl]}`]);
    const ans = opts.indexOf(right);
    return {
      label: item.label, items: [item.id], question: `Three parallel runways ${base}. What is the highlighted one called?`, hint: 'Left and right as seen while landing. Press 1-4.',
      scene: { parallel: { base: String(base), hl } }, answer: { type: 'choose', options: opts.map((x) => ({ label: x })) }, text: right, solution: ans,
      why: `As you land it is on your ${['left', 'center', 'right'][hl].replace('center', 'middle')}: ${right}.`, check: (i) => ({ correct: Number(i) === ans, expected: right, detail: `As you land it is on your ${['left', 'center', 'right'][hl].replace('center', 'middle')}: ${right}.` })
    };
  },
  beacon(item, rng) {
    const b = pickOne(rng, BEACONS);
    const opts = shuffle(rng, BEACONS);
    const ans = opts.indexOf(b);
    return {
      label: item.label, items: [item.id], question: 'What kind of airport has this beacon?', hint: 'Press 1-4.',
      scene: { beacon: b.type }, answer: { type: 'choose', options: opts.map((o) => ({ label: o.label })) }, text: b.label, solution: ans,
      why: item.why, check: (i) => ({ correct: Number(i) === ans, expected: b.label, detail: item.text.split('. Seen')[0] + '.' })
    };
  },
  vasi(item, rng) {
    const v = pickOne(rng, VASI);
    const ans = VASI.indexOf(v);
    return {
      label: item.label, items: [item.id], question: 'On final approach you see this VASI. Where are you?', hint: 'Press 1-3.',
      scene: { vasi: v.state }, answer: { type: 'choose', options: VASI.map((o) => ({ label: o.label })) }, text: v.label, solution: ans,
      why: 'Red over white, you\'re all right; white over white, high; red over red, low.', check: (i) => ({ correct: Number(i) === ans, expected: v.label, detail: 'Red over white, you\'re all right; white over white, high; red over red, low.' })
    };
  },
  papi(item, rng) {
    const p = pickOne(rng, PAPI);
    const others = shuffle(rng, PAPI.filter((x) => x !== p)).slice(0, 3);
    const opts = [...others, p].sort((a, b) => b.white - a.white);
    const ans = opts.indexOf(p);
    return {
      label: item.label, items: [item.id], question: 'On final approach you see this PAPI. Where are you?', hint: 'Press 1-4.',
      scene: { papi: p.white }, answer: { type: 'choose', options: opts.map((o) => ({ label: o.label })) }, text: p.label, solution: ans,
      why: `${p.white} white, ${4 - p.white} red. Two of each is on the glide path; more white is higher.`, check: (i) => ({ correct: Number(i) === ans, expected: p.label, detail: `${p.white} white, ${4 - p.white} red. Two of each is on the glide path; more white is higher.` })
    };
  }
};

export function makePrompt(itemId, rng) {
  const item = BY_ID.get(itemId);
  return MAKERS[itemId] ? MAKERS[itemId](item, rng) : recogPrompt(item, rng);
}

// ---------------- scenes ----------------

export function sceneSvg(scene, size, opts = {}) {
  if (scene.sign) return signSvg(scene.sign, size, 'An airport sign (illustration)');
  if (scene.marking) return markingSvg(scene.marking, size, { thumb: !!opts.thumb });
  if (scene.lights) return lightsSvg(scene.lights, size);
  if (scene.beacon) return beaconSvg(scene.beacon, size);
  if (scene.vasi) return vasiSvg(scene.vasi, size);
  if (scene.papi !== undefined) return papiSvg(scene.papi, size);
  if (scene.runway) return runwayCompassSvg(scene.runway.heading, size, { showNumbers: !!scene.runway.numbers, numbers: scene.runway.numbers || [] });
  if (scene.parallel) return parallelSvg(scene.parallel.base, size, scene.parallel.hl);
  return '';
}

const POOLS = {
  runways: SPECIAL.filter((s) => s.group === 'runway').map((s) => s.id),
  signs: RECOG.filter((r) => r.group === 'sign').map((r) => r.id),
  markings: RECOG.filter((r) => r.group === 'marking').map((r) => r.id),
  lights: ['beacon', 'vasi', 'papi', ...RECOG.filter((r) => r.group === 'light').map((r) => r.id)]
};

export const course = {
  id: 'airport',
  kind: 'visual',
  title: 'Airport signs, markings & lights',
  summary: 'Runway numbers, taxiway and runway signs, pavement markings, the rotating beacon, VASI and PAPI glide path lights, and the colors of airport lights. Generic illustrations, not any real airport.',
  items: ITEMS,
  pools: { ...POOLS, all: ITEMS.map((i) => i.id) },
  startSet: { runways: 2, signs: 3, markings: 2, lights: 2 },
  levels: [
    { id: 'runways', title: 'Runway numbers', pool: 'runways', single: true, make: (ctx) => makePrompt(ctx.pick('runways').id, ctx.rng) },
    { id: 'signs', title: 'Signs', pool: 'signs', single: true, make: (ctx) => makePrompt(ctx.pick('signs').id, ctx.rng) },
    { id: 'markings', title: 'Markings', pool: 'markings', single: true, make: (ctx) => makePrompt(ctx.pick('markings').id, ctx.rng) },
    { id: 'lights', title: 'Lights', pool: 'lights', single: true, make: (ctx) => makePrompt(ctx.pick('lights').id, ctx.rng) }
  ],
  autoLevel(cards, rng) {
    // Runway numbers first, then everything mixed.
    const started = (pool) => POOLS[pool].some((id) => cards[id] && cards[id].introducedAt);
    if (!started('signs')) return rng() < 0.6 ? this.levels[0] : this.levels[1];
    return this.levels[Math.floor(rng() * this.levels.length)];
  },
  itemById: (id) => BY_ID.get(id) || null,
  gridLabel: (item) => ({ big: item.short, small: item.label }),
  intro(itemId) {
    const item = BY_ID.get(itemId);
    return { title: item.title, text: item.text, scene: item.scene, answer: item.answer || item.meaning };
  },
  renderScene(container, scene, { size = 280, thumb = false } = {}) {
    container.innerHTML = '';
    if (!scene) return;
    container.innerHTML = sceneSvg(scene, thumb ? Math.min(size, 160) : size, { thumb });
  },
  sources: [
    { title: 'Aeronautical Information Manual (FAA), Chapter 2: Aeronautical Lighting and Other Airport Visual Aids (rotating beacons, VASI, PAPI, runway and taxiway lights, markings and signs)', url: 'https://www.faa.gov/air_traffic/publications/atpubs/aim_html/' },
    { title: "Pilot's Handbook of Aeronautical Knowledge, FAA-H-8083-25B, Chapter 14 Airport Operations (current revision: FAA-H-8083-25C)", url: 'https://www.faa.gov/regulations_policies/handbooks_manuals/aviation/phak' }
  ]
};

export default course;
