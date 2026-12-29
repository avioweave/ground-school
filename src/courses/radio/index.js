// Radio calls & the airport weather recording.
// Non-towered traffic pattern calls on the CTAF, reading an AWOS or ATIS
// recording, and reading back ATC instructions. Calls are SPOKEN (speech
// recognition) or typed, and graded part by part with the page's scorer in
// spoken mode. Fictional airport, callsign and frequencies.
// See README.md for how this course can adopt the AvioWeave Radio Chatter
// library later.

import {
  LOCATION as L, AIRCRAFT as AC, sayChars, sayRunway, fill, slot, gradeBest,
  callsignSlot, shortCallsignSlot, runwaySlot, trafficSlot, airportEndSlot
} from './calls.js';
import { patternSvg, recordingHtml, messageHtml, LEGS } from './draw.js';

const pick = (rng, list) => list[Math.floor(rng() * list.length)];
const shuffle = (rng, list) => { const a = list.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const pad3 = (n) => String(n).padStart(3, '0');

// ---------------- templates (Radio Chatter style placeholders) ----------------
export const TEMPLATES = {
  departing: '{airportName} traffic, {callsign}, departing runway {runway}, {intent}, {airportName}.',
  downwind: '{airportName} traffic, {callsign}, left downwind runway {runway}, {intent}, {airportName}.',
  base: '{airportName} traffic, {callsign}, left base runway {runway}, {airportName}.',
  final: '{airportName} traffic, {callsign}, final runway {runway}, {intent}, {airportName}.',
  clear: '{airportName} traffic, {callsign}, clear of runway {runway}, {airportName}.',
  inbound: '{airportName} traffic, {callsign}, {miles} miles {dir}, inbound to land, will enter the forty-five for left downwind runway {runway}, {airportName}.'
};

const vars = (extra) => ({ airportName: L.airportName, callsign: `${AC.type} ${sayChars(AC.nNumber)}`, ...extra });

// ---------------- the speak tool answer ----------------
// beside: put the microphone next to the question instead of under a tall
// picture (the ATIS transcript), so the page does not scroll at 1280x700.
function speakAnswer(slots, model, placeholder, { beside = false, why = '' } = {}) {
  return {
    answer: { type: 'interactive', tool: 'radio-mic', start: null, options: { placeholder, ...(beside ? { beside: true } : {}) } },
    text: model,
    solution: { alternatives: [model] },
    check(v) {
      const alts = (v && v.alternatives) || [String(v ?? '')];
      const { r } = gradeBest(slots, alts);
      if (r.correct) return { correct: true, expected: model, detail: r.outOfOrder ? 'All there; the usual order is: who you call, who you are, where, what, who you call.' : '' };
      const detail = alts.join('').trim() ? `Missing: ${r.missing.join(', ')}.` : 'Nothing heard yet.';
      // The why line after a miss: what was missing, plus the reason when both fit on one line.
      return { correct: false, expected: model, detail, why: `${detail} ${why}`.length <= 120 ? `${detail} ${why}`.trim() : detail };
    }
  };
}

function patternCall(kind, rng) {
  const runway = pick(rng, L.runways);
  const intents = { departing: ['remaining in the pattern', 'departing to the north', 'departing to the east'], downwind: ['full stop', 'touch and go'], final: ['full stop', 'touch and go'] };
  const intent = intents[kind] ? pick(rng, intents[kind]) : '';
  const miles = pick(rng, [8, 10, 12]);
  const dir = pick(rng, ['north', 'south', 'east', 'west', 'northwest', 'southeast']);
  const model = fill(TEMPLATES[kind], vars({ runway: sayRunway(runway), intent, miles: sayChars(String(miles)), dir }));
  const where = {
    departing: slot('"departing runway …"', [`departing runway ${sayRunway(runway)}`, `departing runway ${runway}`, `taking off runway ${sayRunway(runway)}`, `taking off runway ${runway}`]),
    downwind: slot('"left downwind"', ['left downwind', 'left down wind']),
    base: slot('"left base"', ['left base']),
    final: slot('"final"', ['final', 'on final']),
    clear: slot('"clear of runway …"', [`clear of runway ${sayRunway(runway)}`, `clear of runway ${runway}`, `clear runway ${sayRunway(runway)}`, `clear runway ${runway}`]),
    inbound: slot('how far and which way', [`${sayChars(String(miles))} miles ${dir}`, `${miles} miles ${dir}`, `${miles} mile ${dir}`])
  }[kind];
  const slots = [trafficSlot(L.airportName), callsignSlot(), where];
  if (kind === 'inbound') slots.push(slot('"inbound to land"', ['inbound to land', 'inbound for landing', 'to land']), slot('"left downwind"', ['left downwind', 'left down wind']));
  if (!['departing', 'clear'].includes(kind)) slots.push(runwaySlot(runway));
  if (intent) slots.push(slot(`what you will do ("${intent}")`, [intent, intent.replace('departing', 'departure'), intent === 'remaining in the pattern' ? 'closed traffic' : intent], { optional: kind !== 'departing' }));
  slots.push(airportEndSlot(L.airportName));
  const legFor = { departing: 'departure', downwind: 'downwind', base: 'base', final: 'final', clear: null, inbound: 'entry' }[kind];
  const situation = {
    departing: `You are lined up on runway ${runway} at ${L.airportName} (no tower, CTAF ${L.ctaf}), about to take off, ${intent}.`,
    downwind: `You are on the left downwind for runway ${runway}, planning a ${intent}.`,
    base: `You just turned left base for runway ${runway}.`,
    final: `You are on final for runway ${runway}, ${intent}.`,
    clear: `You landed on runway ${runway} and your whole airplane is past the hold line on the taxiway.`,
    inbound: `You are ${miles} miles ${dir} of ${L.airportName}, coming in to land on runway ${runway} with a 45° entry to the left downwind.`
  }[kind];
  return { slots, model, situation, leg: legFor, runway };
}

// ---------------- recordings ----------------
const SKY = [
  { say: 'sky clear', meaning: 'Clear: no clouds reported', ceiling: null },
  { say: 'few clouds at two thousand five hundred', meaning: 'A few clouds at 2,500 ft above the ground: no ceiling', ceiling: null },
  { say: 'two thousand scattered', meaning: 'Scattered clouds at 2,000 ft above the ground: no ceiling', ceiling: null },
  { say: 'ceiling three thousand five hundred broken', meaning: 'Ceiling 3,500 ft above the ground, broken', ceiling: 3500 },
  { say: 'ceiling one thousand two hundred overcast', meaning: 'Ceiling 1,200 ft above the ground, overcast', ceiling: 1200 }
];

export function makeRecording(rng, kind = rng() < 0.5 ? 'awos' : 'atis') {
  const wdir = 10 * (1 + Math.floor(rng() * 36));
  const wspd = 3 + Math.floor(rng() * 15);
  const gust = rng() < 0.25 ? wspd + 6 + Math.floor(rng() * 6) : null;
  const vis = pick(rng, [10, 7, 5, 3]);
  const sky = pick(rng, SKY);
  const temp = 5 + Math.floor(rng() * 25);
  const dew = temp - (2 + Math.floor(rng() * 10));
  const alt = 2960 + Math.floor(rng() * 70);
  const letter = pick(rng, ['Alfa', 'Bravo', 'Charlie', 'Delta', 'Echo', 'Foxtrot', 'Golf', 'Hotel']);
  const time = `${pad3(10 + Math.floor(rng() * 13)).slice(1)}55`;
  const runway = wdir > 90 && wdir <= 270 ? L.tower.runways[0] : L.tower.runways[1];
  const lines = kind === 'awos'
    ? [`${L.airportName} automated weather observation, ${sayChars(time)} zulu.`]
    : [`${L.tower.name} information ${letter}, ${sayChars(time)} zulu.`];
  lines.push(`Wind ${sayChars(pad3(wdir))} at ${sayChars(String(wspd))}${gust ? `, gusts ${sayChars(String(gust))}` : ''}.`);
  lines.push(`Visibility ${sayChars(String(vis))}.`);
  lines.push(`${sky.say[0].toUpperCase() + sky.say.slice(1)}.`);
  lines.push(`Temperature ${sayChars(String(temp))}, dew point ${sayChars(String(dew))}.`);
  lines.push(`Altimeter ${sayChars(String(alt))}.`);
  if (kind === 'atis') {
    lines.push(`Landing and departing runway ${sayRunway(runway)}.`);
    lines.push(`Advise on initial contact you have information ${letter}.`);
  }
  return { kind, wdir, wspd, gust, vis, sky, temp, dew, alt, letter, time, runway, lines,
    title: kind === 'awos' ? `${L.airportName} AWOS` : `${L.tower.name} ATIS`, freq: kind === 'awos' ? L.awos : L.tower.atis };
}

const altStr = (a) => `${String(a).slice(0, 2)}.${String(a).slice(2)}`;

function recordingQuestion(item, rng, field) {
  const rec = makeRecording(rng, field === 'runway' || field === 'letter' ? 'atis' : undefined);
  const scene = { recording: { title: rec.title, freq: rec.freq, lines: rec.lines } };
  let q, right, wrong;
  switch (field) {
    case 'wind':
      q = 'What is the wind?';
      right = `From ${pad3(rec.wdir)}° at ${rec.wspd} knots${rec.gust ? `, gusts to ${rec.gust}` : ''}`;
      wrong = [`Toward ${pad3(rec.wdir)}° at ${rec.wspd} knots${rec.gust ? `, gusts to ${rec.gust}` : ''}`, `From ${pad3((rec.wdir + 180) % 360 || 360)}° at ${rec.wspd} knots${rec.gust ? `, gusts to ${rec.gust}` : ''}`, `From ${pad3(rec.wdir)}° at ${rec.wspd} miles per hour${rec.gust ? `, gusts to ${rec.gust}` : ''}`];
      break;
    case 'sky':
      q = 'What does the sky report mean?';
      right = rec.sky.meaning;
      wrong = shuffle(rng, SKY.filter((s) => s !== rec.sky).map((s) => s.meaning)).slice(0, 2).concat(rec.sky.ceiling ? [`Ceiling ${rec.sky.ceiling.toLocaleString('en-US')} ft above sea level`] : ['Ceiling 3,500 ft above sea level']);
      break;
    case 'altimeter':
      q = 'What do you set in the altimeter window?';
      right = altStr(rec.alt);
      wrong = [`${altStr(rec.alt + 10)}`, `${String(rec.alt).slice(0, 2)}${String(rec.alt).slice(2)} (millibars)`, `${altStr(rec.alt - 100)}`];
      break;
    case 'temp':
      q = 'Temperature and dew point?';
      right = `${rec.temp}°C, dew point ${rec.dew}°C`;
      wrong = [`${rec.temp}°F, dew point ${rec.dew}°F`, `${rec.dew}°C, dew point ${rec.temp}°C`, `${rec.temp}°C, ${rec.dew}% humidity`];
      break;
    case 'vis':
      q = 'What is the visibility?';
      right = `${rec.vis} statute miles`;
      wrong = [`${rec.vis} nautical miles`, `${rec.vis * 100} feet`, `${rec.vis} kilometers`];
      break;
    case 'runway':
      q = 'Which runway is in use?';
      right = `Runway ${rec.runway}`;
      wrong = [`Runway ${rec.runway === L.tower.runways[0] ? L.tower.runways[1] : L.tower.runways[0]}`, `Runway ${pad3(rec.wdir).slice(0, 2).replace(/^0/, '')}`, 'None: pick any runway'];
      break;
  }
  const opts = shuffle(rng, [...new Set([right, ...wrong])].slice(0, 4));
  const ans = opts.indexOf(right);
  return {
    label: item.label, items: [item.id], question: q, hint: 'Read the recording. Press 1-4.', scene,
    why: item.detail,
    answer: { type: 'choose', options: opts.map((o) => ({ label: o })) }, text: right, solution: ans,
    check: (i) => ({ correct: Number(i) === ans, expected: right, detail: item.detail })
  };
}

// ---------------- readbacks ----------------
function readback(kind, rng) {
  const t = L.tower;
  const cs = `${AC.type} ${sayChars(AC.short)}`;
  let atc, model, slots, from;
  if (kind === 'taxi') {
    const rw = pick(rng, ['17', '35']), cross = pick(rng, ['8', '26']), twy = pick(rng, ['alfa', 'bravo', 'charlie']);
    from = `${t.name} Ground`;
    atc = `${cs}, runway ${sayRunway(rw)}, taxi via ${twy}, hold short of runway ${sayRunway(cross)}.`;
    model = `Runway ${sayRunway(rw)}, taxi via ${twy}, hold short of runway ${sayRunway(cross)}, ${cs}.`;
    slots = [runwaySlot(rw), slot(`"via ${twy}"`, [twy]), slot(`"hold short of runway ${sayRunway(cross)}"`, [`hold short of runway ${sayRunway(cross)}`, `hold short runway ${sayRunway(cross)}`, `hold short of runway ${cross}`, `hold short runway ${cross}`, `hold short of ${sayRunway(cross)}`]), shortCallsignSlot()];
  } else if (kind === 'takeoff' || kind === 'land') {
    const rw = pick(rng, ['17', '35']);
    const what = kind === 'takeoff' ? 'cleared for takeoff' : 'cleared to land';
    from = `${t.name} Tower`;
    atc = `${cs}, runway ${sayRunway(rw)}, ${what}.`;
    model = `Runway ${sayRunway(rw)}, ${what}, ${cs}.`;
    slots = [slot(`"${what}"`, [what, kind === 'takeoff' ? 'cleared takeoff' : 'clear to land']), runwaySlot(rw), shortCallsignSlot()];
  } else if (kind === 'squawk') {
    const code = [0, 1, 2, 3].map(() => Math.floor(rng() * 8)).join('');
    const c = code === '1200' || code === '7500' || code === '7600' || code === '7700' ? '4271' : code;
    from = 'Departure';
    atc = `${cs}, squawk ${sayChars(c)}.`;
    model = `Squawk ${sayChars(c)}, ${cs}.`;
    slots = [slot(`the code ${sayChars(c)}`, [`squawk ${sayChars(c)}`, sayChars(c), c]), shortCallsignSlot()];
  } else if (kind === 'freq') {
    const fq = L.departure;
    from = `${t.name} Tower`;
    atc = `${cs}, contact departure ${sayChars(fq)}.`;
    model = `Departure ${sayChars(fq)}, ${cs}.`;
    slots = [slot(`the frequency ${sayChars(fq)}`, [sayChars(fq), fq, sayChars(fq).replace('point', 'decimal')]), shortCallsignSlot()];
  } else { // heading and altitude
    const hdg = 10 * (1 + Math.floor(rng() * 36));
    const alt = pick(rng, [3500, 4500, 5500]);
    const turn = rng() < 0.5 ? 'left' : 'right';
    const altSay = `${sayChars(String(alt).slice(0, 1))} thousand five hundred`;
    from = 'Departure';
    atc = `${cs}, turn ${turn} heading ${sayChars(pad3(hdg))}, climb and maintain ${altSay}.`;
    model = `${turn[0].toUpperCase() + turn.slice(1)} heading ${sayChars(pad3(hdg))}, climb and maintain ${altSay}, ${cs}.`;
    slots = [slot(`heading ${sayChars(pad3(hdg))}`, [`heading ${sayChars(pad3(hdg))}`, `heading ${pad3(hdg)}`, `heading ${hdg}`]),
      slot(`${alt.toLocaleString('en-US')} ft`, [altSay, String(alt), `${String(alt).slice(0, 1)} thousand 5 hundred`, `${String(alt).slice(0, 1)},500`]), shortCallsignSlot()];
  }
  return { from, atc, model, slots };
}

// ---------------- items ----------------
const MODEL_DOWNWIND = fill(TEMPLATES.downwind, vars({ runway: 'two one', intent: 'full stop' }));
const RAW_ITEMS = [
  // CTAF basics
  { id: 'ctaf', short: 'CTAF', label: 'Which frequency', group: 'pattern', title: 'At an airport with no tower: the CTAF',
    text: 'Where there is no control tower (or it is closed), pilots talk to each other on the Common Traffic Advisory Frequency, the CTAF, shown on the chart. Nobody gives clearances; each pilot announces where they are and what they will do.',
    scene: { message: { from: `${L.airportName} (no tower)`, text: `CTAF ${L.ctaf}: say who you are, where you are, what you are doing.` } }, answer: `CTAF ${L.ctaf}` },
  { id: 'order', short: '1-2-3', label: 'Order of a call', group: 'pattern', title: 'The parts of a pattern call, in order',
    text: '1) who you are calling ("Millbrook traffic"), 2) who you are (your callsign), 3) where you are, 4) what you are doing, 5) the airport name again, since several airports may share a frequency.',
    scene: { message: { from: 'Example', text: MODEL_DOWNWIND } }, answer: 'Airport traffic, callsign, where, what, airport' },
  { id: 'legs', short: 'LEGS', label: 'Pattern legs', group: 'pattern', title: 'The legs of the traffic pattern',
    text: 'After takeoff you fly the departure leg (straight out along the runway centerline), turn crosswind, then downwind (parallel to the runway, opposite your landing direction), base, and final. Arriving airplanes usually join at a 45° angle to the downwind. (The upwind leg is different: a path beside the runway, parallel to it, in the landing direction.)',
    scene: { pattern: { labels: true } }, answer: 'Departure, crosswind, downwind, base, final' },
  { id: 'std', short: '1000', label: 'Standard pattern', group: 'pattern', title: 'The standard pattern',
    text: 'Unless the airport says otherwise, pattern turns are to the left. A common pattern altitude for small airplanes is 1,000 ft above the ground. Join at a 45° angle to the downwind, at pattern altitude.',
    scene: { pattern: { leg: 'entry', labels: true } }, answer: 'Left turns, about 1,000 ft above the ground, 45° entry' },
  { id: 'unicom', short: 'UNI', label: 'What UNICOM does', group: 'pattern', title: 'UNICOM: advice, never clearances',
    text: 'A UNICOM is a ground station, often the fuel desk. It can tell you the wind, the runway most people are using, or about fuel and parking. It never clears you to land or take off.',
    scene: { message: { from: `${L.airportName} UNICOM`, text: 'Wind two zero zero at eight, most traffic using runway two one.' } }, answer: 'Advisories only' },
  // pattern calls (spoken)
  ...['inbound', 'downwind', 'base', 'final', 'clear', 'departing'].map((k) => ({
    id: 'call-' + k, short: { inbound: 'INBD', downwind: 'DNWD', base: 'BASE', final: 'FINL', clear: 'CLR', departing: 'DEP' }[k],
    label: { inbound: 'Inbound call', downwind: 'Downwind call', base: 'Base call', final: 'Final call', clear: 'Clear of the runway', departing: 'Departure call' }[k],
    group: 'calls', mode: 'speak', kind: k,
    title: { inbound: 'Call about 10 miles out', downwind: 'Call on downwind', base: 'Call on base', final: 'Call on final', clear: 'Call when clear of the runway', departing: 'Call before takeoff' }[k],
    text: {
      inbound: 'Make your first call about 10 miles out: how far and which way you are, that you will land, and how you will join the pattern.',
      downwind: 'On downwind, say "left downwind" and the runway, and whether it is a full stop or a touch and go.',
      base: 'Turning base, say "left base" and the runway.',
      final: 'On final, say "final" and the runway. Look for anyone on the runway.',
      clear: 'Once your whole airplane is past the hold line after landing, say you are clear of the runway, so the next pilot knows it is free.',
      departing: 'Before you roll, say which runway you are departing and what you will do: stay in the pattern or which way you are leaving.'
    }[k],
    example: () => fill(TEMPLATES[k], vars({ runway: 'two one', intent: { downwind: 'full stop', final: 'full stop', departing: 'remaining in the pattern' }[k] || '', miles: 'one zero', dir: 'south' })).replace(/, ,/g, ',')
  })),
  // recordings
  { id: 'awos-atis', short: 'A/A', label: 'AWOS or ATIS', group: 'wx', title: 'The airport weather recording',
    text: 'An AWOS (or ASOS) is a computer voice reading the current weather, around the clock. An ATIS is recorded by controllers at a towered airport, adds the runway in use and other notes, and has a letter code (information Alfa, Bravo …) that changes with each new recording.',
    scene: { recording: makeRecordingStatic('atis') }, answer: 'ATIS has a letter and the runway in use; AWOS is automated' },
  { id: 'wx-wind', short: 'WIND', label: 'Wind', group: 'wx', field: 'wind', title: 'Wind: where it comes FROM',
    text: 'Wind is given as the direction it blows FROM, in degrees, and its speed in knots. "Wind two seven zero at one zero" means from the west at 10 knots. Gusts are the peak speed.',
    detail: 'Wind is the direction it comes from, in knots.', answer: 'From 270° at 10 knots' },
  { id: 'wx-vis', short: 'VIS', label: 'Visibility', group: 'wx', field: 'vis', title: 'Visibility',
    text: 'Visibility on a US recording is in statute miles. "Visibility one zero" is 10 statute miles.',
    detail: 'Visibility is in statute miles.', answer: '10 statute miles' },
  { id: 'wx-sky', short: 'SKY', label: 'Sky and ceiling', group: 'wx', field: 'sky', title: 'Clouds and the ceiling',
    text: 'Cloud heights are feet above the ground. Few and scattered layers are not a ceiling; the lowest broken or overcast layer is the ceiling.',
    detail: 'Heights are above the ground; only broken or overcast makes a ceiling.', answer: 'Ceiling 3,500 ft above the ground, broken' },
  { id: 'wx-temp', short: 'T/D', label: 'Temperature', group: 'wx', field: 'temp', title: 'Temperature and dew point',
    text: 'Temperature and dew point are in degrees Celsius. When they are close together, fog or low clouds may form.',
    detail: 'Both are in degrees Celsius, temperature first.', answer: '22°C, dew point 14°C' },
  { id: 'wx-alt', short: 'ALTM', label: 'Altimeter', group: 'wx', field: 'altimeter', title: 'Altimeter setting',
    text: 'The altimeter setting is in inches of mercury: "altimeter two niner niner two" means set 29.92 in the altimeter window.',
    detail: 'Inches of mercury: the first two digits, a point, the last two.', answer: '29.92' },
  { id: 'wx-rwy', short: 'RWY', label: 'Runway in use', group: 'wx', field: 'runway', title: 'Runway in use (ATIS)',
    text: 'An ATIS tells you the runway in use ("landing and departing runway one seven"). It is usually the one most into the wind.',
    detail: 'The ATIS says the runway in use.', answer: 'Runway 17' },
  { id: 'wx-letter', short: 'INFO', label: 'Have the numbers', group: 'wx', mode: 'speak', title: 'Tell them you have the ATIS',
    text: 'On your first call to the tower or ground, say you have the ATIS by its letter: "… with information Bravo". It saves the controller reading it to you.',
    answer: `${L.tower.name} Ground, ${AC.type} ${sayChars(AC.nNumber)}, at the ramp, ready to taxi, with information Bravo.` },
  // readbacks
  ...['taxi', 'takeoff', 'land', 'squawk', 'freq', 'heading'].map((k) => ({
    id: 'rb-' + k, short: { taxi: 'HOLD', takeoff: 'TKOF', land: 'LAND', squawk: 'SQWK', freq: 'FREQ', heading: 'HDG' }[k],
    label: { taxi: 'Read back hold short', takeoff: 'Read back takeoff', land: 'Read back landing', squawk: 'Read back squawk', freq: 'Read back frequency', heading: 'Read back heading' }[k],
    group: 'readback', mode: 'speak', kind: k,
    title: { taxi: 'Read back taxi and hold short', takeoff: 'Read back a takeoff clearance', land: 'Read back a landing clearance', squawk: 'Read back a squawk code', freq: 'Read back a frequency change', heading: 'Read back headings and altitudes' }[k],
    text: {
      taxi: 'Read back the runway, the route, and every "hold short" instruction word for word, then your callsign. Never cross a runway you were told to hold short of.',
      takeoff: 'Read back the clearance and the runway, then your callsign. Saying the runway catches a wrong-runway mistake.',
      land: 'Read back "cleared to land" and the runway, then your callsign.',
      squawk: 'Read back the four-digit code, then your callsign, and set it in the transponder.',
      freq: 'Read back the frequency (and who to contact), then your callsign.',
      heading: 'Read back the heading and the altitude, then your callsign.'
    }[k]
  }))
];
// Teaching order: basics and the calls they lead to, interleaved.
const ORDER = ['ctaf', 'order', 'call-inbound', 'legs', 'call-downwind', 'call-base', 'call-final', 'std', 'call-clear', 'unicom', 'call-departing'];
export const ITEMS = [...ORDER.map((id) => RAW_ITEMS.find((i) => i.id === id)), ...RAW_ITEMS.filter((i) => !ORDER.includes(i.id))];
// One plain line on why for the spoken calls and readbacks, shown after a miss
// (AC 90-66C and AIM chapter 4, as in the item text).
const WHY = {
  'call-inbound': 'A first call about 10 miles out tells others where you are, that you will land and how you will join.',
  'call-downwind': 'Leg, runway and full stop or touch and go let the others plan around you.',
  'call-base': 'Saying the leg and runway on base helps traffic on downwind and final spot you.',
  'call-final': 'The final call warns anyone about to enter or use the runway.',
  'call-clear': 'Saying you are clear tells the next pilot the runway is free.',
  'call-departing': 'Runway and intentions before you roll tell others where you will be after takeoff.',
  'wx-letter': 'Saying the ATIS letter tells the controller you already have the weather and runway.',
  'rb-taxi': 'Hold-short instructions are read back word for word, so a mistake is caught before a runway.',
  'rb-takeoff': 'Reading back the runway with the clearance catches a wrong-runway mistake.',
  'rb-land': 'Reading back the runway with "cleared to land" confirms which runway you will land on.',
  'rb-squawk': 'Reading back the code lets ATC catch a wrong number before you set it.',
  'rb-freq': 'Reading back the frequency confirms where to call next, so you are not left on the wrong one.',
  'rb-heading': 'Reading back heading and altitude lets ATC catch a wrong number before you fly it.'
};
for (const it of ITEMS) if (WHY[it.id]) it.why = WHY[it.id];
const BY_ID = new Map(ITEMS.map((i) => [i.id, i]));

function makeRecordingStatic(kind) {
  const rec = makeRecording(() => 0.42, kind);
  return { title: rec.title, freq: rec.freq, lines: rec.lines };
}

const choose = (item, q, opts, right, scene, detail, rng) => {
  const sh = shuffle(rng, opts);
  const ans = sh.indexOf(right);
  return { label: item.label, items: [item.id], question: q, hint: `Press 1-${sh.length}.`, scene, why: detail,
    answer: { type: 'choose', options: sh.map((o) => ({ label: o })) }, text: right, solution: ans,
    check: (i) => ({ correct: Number(i) === ans, expected: right, detail }) };
};

export const MAKERS = {
  ctaf(item, rng) {
    return choose(item, `${L.airportName} has no control tower. Where do you make your pattern calls?`,
      [`The CTAF (${L.ctaf})`, 'Ground control', 'The emergency frequency 121.5', 'Nowhere: calls are only for towers'], `The CTAF (${L.ctaf})`, null,
      'At a non-towered airport, announce yourself on the CTAF.', rng);
  },
  order(item, rng) {
    const right = 'Airport traffic, callsign, where, what, airport';
    return choose(item, 'Which order is right for a pattern call at a non-towered airport?',
      [right, 'Callsign, airport traffic, what, where', 'Where, what, callsign', 'Airport traffic, where, callsign'], right,
      { message: { from: 'Example', text: MODEL_DOWNWIND } }, 'Who you call, who you are, where, what, who you call.', rng);
  },
  legs(item, rng) {
    const leg = pick(rng, Object.keys(LEGS));
    const right = LEGS[leg].label;
    const others = shuffle(rng, Object.values(LEGS).map((l) => l.label).filter((l) => l !== right)).slice(0, 3);
    return choose(item, 'Which part of the pattern is the airplane on?', [right, ...others], right, { pattern: { leg } },
      'Departure, crosswind, downwind, base, final; arrivals join at 45° to the downwind.', rng);
  },
  std(item, rng) {
    const qs = [
      { q: 'Unless the airport says otherwise, which way are pattern turns?', right: 'Left', opts: ['Left', 'Right', 'Either way', 'Toward the town'] },
      { q: 'A common pattern altitude for small airplanes is about:', right: '1,000 ft above the ground', opts: ['1,000 ft above the ground', '1,000 ft above sea level', '500 ft above the ground', '3,000 ft above the ground'] },
      { q: 'How do you usually join the pattern when arriving?', right: 'At a 45° angle to the downwind, at pattern altitude', opts: ['At a 45° angle to the downwind, at pattern altitude', 'Straight onto base from above', 'Cross over the runway at low altitude', 'Fly the final from 10 miles out without calling'] }
    ];
    const c = pick(rng, qs);
    return choose(item, c.q, c.opts, c.right, { pattern: { leg: 'entry', labels: true } }, 'Left turns, about 1,000 ft above the ground, 45° entry to downwind.', rng);
  },
  unicom(item, rng) {
    const right = 'Wind, runway most used, fuel and parking advice';
    return choose(item, 'What can the UNICOM tell you?', [right, 'Clearance to land', 'Clearance to take off', 'A transponder code'], right,
      { message: { from: `${L.airportName} UNICOM`, text: 'Wind two zero zero at eight, most traffic using runway two one.' } }, 'UNICOM gives advice only, never clearances.', rng);
  },
  'awos-atis'(item, rng) {
    const qs = [
      { q: 'Which recording has a letter code (information Alfa, Bravo …)?', right: 'ATIS', opts: ['ATIS', 'AWOS', 'Both', 'Neither'] },
      { q: 'Which recording is a computer voice reading the current weather, all day and night?', right: 'AWOS', opts: ['AWOS', 'ATIS', 'UNICOM', 'CTAF'] },
      { q: 'Which recording tells you the runway in use?', right: 'ATIS', opts: ['ATIS', 'AWOS', 'Neither', 'CTAF'] }
    ];
    const c = pick(rng, qs);
    return choose(item, c.q, c.opts, c.right, null, 'ATIS: towered airport, letter code, runway in use. AWOS: automated weather.', rng);
  },
  'wx-letter'(item, rng) {
    const rec = makeRecording(rng, 'atis');
    const model = `${L.tower.name} Ground, ${AC.type} ${sayChars(AC.nNumber)}, at the ramp, ready to taxi, with information ${rec.letter}.`;
    const slots = [slot(`"${L.tower.name} Ground"`, [`${L.tower.name} ground`], { first: true }), callsignSlot(),
      slot(`"information ${rec.letter}"`, [`information ${rec.letter}`, `with ${rec.letter}`, `information ${rec.letter.replace('Alfa', 'alpha')}`])];
    return { label: item.label, items: [item.id], question: 'You listened to this ATIS. Call ground: you are at the ramp, ready to taxi.', hint: 'Say it (Enter) or type it, then Enter.',
      scene: { recording: { title: rec.title, freq: rec.freq, lines: rec.lines } }, ...speakAnswer(slots, model, `${L.tower.name} Ground, ${AC.type} …`, { beside: true, why: item.why }) };
  }
};

export function makePrompt(itemId, rng) {
  const item = BY_ID.get(itemId);
  if (MAKERS[itemId]) return MAKERS[itemId](item, rng);
  if (item.field) return recordingQuestion(item, rng, item.field);
  if (item.group === 'calls') {
    const c = patternCall(item.kind, rng);
    return { label: item.label, items: [item.id], question: c.situation + ' Make the call.', hint: 'Say it (Enter) or type it, then Enter.',
      scene: c.leg ? { pattern: { leg: c.leg, runway: c.runway } } : { message: { from: 'Situation', text: c.situation } }, ...speakAnswer(c.slots, c.model, `${L.airportName} traffic, …`, { why: item.why }) };
  }
  const rb = readback(item.kind, rng);
  return { label: item.label, items: [item.id], question: 'Read it back.', hint: 'Say it (Enter) or type it, then Enter.',
    scene: { message: { from: rb.from, text: rb.atc } }, ...speakAnswer(rb.slots, rb.model, 'Runway …, November three alfa bravo', { why: item.why }) };
}

// ---------------- intro examples ----------------
function introFor(item) {
  if (item.group === 'calls') {
    const ex = item.example();
    return { title: item.title, text: item.text, scene: { message: { from: 'Example call', text: ex } }, answer: ex };
  }
  if (item.group === 'readback') {
    const rb = readback(item.kind, () => 0.3);
    return { title: item.title, text: item.text, scene: { message: { from: rb.from, text: rb.atc } }, answer: rb.model };
  }
  if (item.field) return { title: item.title, text: item.text, scene: { recording: makeRecordingStatic(item.field === 'runway' ? 'atis' : 'awos') }, answer: item.answer };
  if (item.id === 'wx-letter') return { title: item.title, text: item.text, scene: { message: { from: 'Example', text: item.answer } }, answer: item.answer };
  return { title: item.title, text: item.text, scene: item.scene, answer: item.answer };
}

export function sceneHtml(scene, size) {
  if (scene.pattern) return patternSvg({ ...scene.pattern, size });
  if (scene.recording) return recordingHtml({ ...scene.recording, size });
  if (scene.message) return messageHtml({ ...scene.message, size });
  return '';
}

const POOLS = {
  pattern: ITEMS.filter((i) => i.group === 'pattern' || i.group === 'calls').map((i) => i.id),
  wx: ITEMS.filter((i) => i.group === 'wx').map((i) => i.id),
  readback: ITEMS.filter((i) => i.group === 'readback').map((i) => i.id)
};

export const course = {
  id: 'radio',
  kind: 'visual',
  title: 'Radio calls & weather recordings',
  summary: 'Pattern calls at an airport without a tower, reading the airport weather recording (AWOS and ATIS), and reading back ATC instructions. Say the calls out loud or type them. Fictional airport and frequencies; not for navigation.',
  items: ITEMS,
  pools: { ...POOLS, all: ITEMS.map((i) => i.id) },
  startSet: { pattern: 3, wx: 2, readback: 2 },
  levels: [
    { id: 'pattern', title: 'Pattern calls (no tower)', pool: 'pattern', single: true, make: (ctx) => makePrompt(ctx.pick('pattern').id, ctx.rng) },
    { id: 'wx', title: 'Weather recordings', pool: 'wx', single: true, make: (ctx) => makePrompt(ctx.pick('wx').id, ctx.rng) },
    { id: 'readback', title: 'Readbacks', pool: 'readback', single: true, make: (ctx) => makePrompt(ctx.pick('readback').id, ctx.rng) }
  ],
  autoLevel(cards, rng) {
    const started = (pool) => POOLS[pool].some((id) => cards[id] && cards[id].introducedAt);
    if (!started('wx')) return rng() < 0.7 ? this.levels[0] : this.levels[1];
    return this.levels[Math.floor(rng() * 3)];
  },
  itemById: (id) => BY_ID.get(id) || null,
  gridLabel: (item) => ({ big: item.short, small: item.label }),
  intro(itemId) { return introFor(BY_ID.get(itemId)); },
  renderScene(container, scene, { size = 280, thumb = false } = {}) {
    container.innerHTML = '';
    if (!scene) return;
    container.innerHTML = sceneHtml(scene, thumb ? Math.min(size, 140) : Math.round(size * 1.15));
  },
  keysLine: 'Calls: Enter = speak (or type and Enter) · Choices: 1-4 · ?: show the answer · Esc: pause',
  sources: [
    { title: 'Aeronautical Information Manual (FAA), Chapter 4: Air Traffic Control (4-1-9 traffic advisory practices at airports without operating control towers; 4-2 radio communications phraseology; 4-3-3 traffic patterns; 4-4-7 pilot responsibility on receipt of a clearance, readbacks)', url: 'https://www.faa.gov/air_traffic/publications/atpubs/aim_html/' },
    { title: "Pilot's Handbook of Aeronautical Knowledge, FAA-H-8083-25B, Chapter 14 Airport Operations (radio communications, traffic patterns; current revision: FAA-H-8083-25C)", url: 'https://www.faa.gov/regulations_policies/handbooks_manuals/aviation/phak' },
    { title: 'Aviation Weather Services, AC 00-45 (automated weather observations and how they are reported)', url: 'https://www.faa.gov/regulations_policies/advisory_circulars' }
  ]
};

export default course;
