// Weather basics: decode METARs and TAFs, recognize clouds and fronts, and
// know the visibility and cloud-distance rules for flying by sight (VFR).
// Fictional station XMLB; reports are generated. Not for flight planning.

import { makeMetar, makeTaf, WX, COVER, OKTAS, windText, visText, layerText, altText, parseTemp } from './metar.js';
import { reportHtml, cloudSvg, frontSvg, clearanceSvg } from './draw.js';
import { scenarioLevel, metShare } from '../../lib/scenario.js';
import { SCENARIOS } from './scenarios.js';

const pick = (rng, list) => list[Math.floor(rng() * list.length)];
const shuffle = (rng, list) => { const a = list.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const ft = (n) => n.toLocaleString('en-US');
const uniq = (a) => [...new Set(a)];

function choose(item, { q, right, wrong, scene = null, why = item.why || item.detail || '', detail = why, hint }) {
  return (rng) => {
    const opts = shuffle(rng, uniq([right, ...wrong.filter((w) => w !== right)]).slice(0, 4));
    const ans = opts.indexOf(right);
    return { label: item.label, items: [item.id], question: q, hint: hint || `Press 1-${opts.length}.`, scene, why,
      answer: { type: 'choose', options: opts.map((o) => ({ label: o })) }, text: right, solution: ans,
      check: (i) => ({ correct: Number(i) === ans, expected: right, detail }) };
  };
}
const metarScene = (m, idx) => ({ report: { lines: [m.text], hl: idx, title: 'METAR' } });
const ti = (m, tok) => m.tokens.indexOf(tok);

// ---------------- VFR minimums (PHAK chapter 15 table) ----------------
export const VFR = {
  b: { name: 'Class B', vis: '3 SM', clear: true },
  cde: { name: 'Class C, D, or E below 10,000 ft MSL', vis: '3 SM', below: '500 ft', above: '1,000 ft', horiz: '2,000 ft' },
  e10k: { name: 'Class E at or above 10,000 ft MSL', vis: '5 SM', below: '1,000 ft', above: '1,000 ft', horiz: '1 SM' },
  gDayLow: { name: 'Class G, day, 1,200 ft above the ground or lower', vis: '1 SM', clear: true },
  gDayHigh: { name: 'Class G, day, above 1,200 ft above the ground (below 10,000 MSL)', vis: '1 SM', below: '500 ft', above: '1,000 ft', horiz: '2,000 ft' },
  gNight: { name: 'Class G at night (below 10,000 ft MSL)', vis: '3 SM', below: '500 ft', above: '1,000 ft', horiz: '2,000 ft' }
};
export const vfrText = (v) => (v.clear ? `${v.vis}; clear of clouds` : `${v.vis}; ${v.below} below, ${v.above} above, ${v.horiz} horizontal`);
const VFR_TEXTS = uniq(Object.values(VFR).map(vfrText));

// ---------------- items ----------------
const I = (id, short, label, group, title, text, extra = {}) => ({ id, short, label, group, title, text, ...extra });
export const ITEMS = [
  // METAR
  I('m-what', 'MTR', 'What a METAR is', 'metar', 'METAR: the airport weather report',
    'A METAR is a routine weather observation at an airport, made every hour (a SPECI is a special one when the weather changes a lot). It is written in a short code, always in the same order: station, day and time, wind, visibility, weather, clouds, temperature and dew point, altimeter, remarks.'),
  I('m-time', 'TIME', 'Day and time', 'metar', 'Day and time, in Zulu',
    'The group like 251753Z is the day of the month (25) and the time (17:53) in UTC, called Zulu (Z).'),
  I('m-wind', 'WIND', 'Wind', 'metar', 'Wind group',
    'Five or six digits then KT: direction it blows FROM (degrees true) and speed in knots. 27015G25KT = from 270° at 15 knots, gusts 25. VRB = variable; 00000KT = calm.'),
  I('m-vis', 'VIS', 'Visibility', 'metar', 'Visibility',
    'Visibility in statute miles, ending in SM: 10SM, 3SM, 1/2SM. In a TAF, P6SM means more than 6.'),
  I('m-wx', 'WX', 'Weather codes', 'metar', 'Weather codes',
    'Two-letter codes: RA rain, SN snow, DZ drizzle, BR mist, FG fog, HZ haze, TS thunderstorm, SH showers. A minus sign means light, no sign moderate, a plus sign heavy. VC means in the vicinity.'),
  I('m-sky', 'SKY', 'Cloud layers', 'metar', 'Cloud layers',
    'FEW (1/8-2/8 of the sky), SCT scattered (3/8-4/8), BKN broken (5/8-7/8), OVC overcast (8/8), then the height in hundreds of feet above the ground: BKN035 = broken at 3,500 ft. CLR = no clouds below 12,000 ft (automated).'),
  I('m-ceil', 'CEIL', 'The ceiling', 'metar', 'Which layer is the ceiling',
    'The ceiling is the lowest layer that is broken (BKN) or overcast (OVC), or the vertical visibility (VV) into a sky hidden by fog. FEW and SCT never make a ceiling.'),
  I('m-temp', 'T/D', 'Temperature', 'metar', 'Temperature and dew point',
    'Two numbers in degrees Celsius: temperature / dew point. M means minus: M02/M05 is -2°C, dew point -5°C. When the two are within a few degrees, expect fog or low clouds.'),
  I('m-alt', 'ALTM', 'Altimeter', 'metar', 'Altimeter setting',
    'A then four digits: inches of mercury. A2992 = set 29.92 in the altimeter.'),
  I('m-cat', 'CAT', 'Flight category', 'metar', 'Flight categories',
    'VFR: ceiling above 3,000 ft and visibility over 5 SM. Marginal VFR: ceiling 1,000-3,000 or visibility 3-5. IFR: ceiling 500 to below 1,000 or visibility 1 to below 3. Low IFR: below 500 ft or below 1 SM.'),
  // TAF
  I('t-what', 'TAF', 'What a TAF is', 'taf', 'TAF: the airport forecast',
    'A TAF is a forecast for the area within 5 statute miles of an airport, usually for 24 or 30 hours. It uses the same codes as a METAR, plus change groups: FM, TEMPO, PROB.'),
  I('t-valid', 'VALD', 'Valid period', 'taf', 'The valid period',
    'After the issue time comes the valid period: 2506/2606 means from the 25th at 0600Z to the 26th at 0600Z.'),
  I('t-fm', 'FM', 'FM: from', 'taf', 'FM: a lasting change',
    'FM251200 means: from the 25th at 1200Z, this new forecast replaces what came before.'),
  I('t-tempo', 'TMPO', 'TEMPO', 'taf', 'TEMPO: for short periods',
    'TEMPO 2516/2520 means: between 1600Z and 2000Z on the 25th, these conditions will come and go, each time for less than an hour, and less than half the period in all.'),
  I('t-prob', 'PROB', 'PROB30/40', 'taf', 'PROB30 or PROB40: a chance',
    'PROB30 means a 30 percent chance of those conditions in that period (PROB40 = 40 percent), often for thunderstorms.'),
  // clouds and fronts
  ...[['cumulus', 'Cumulus', 'Puffy, heaped clouds with flat bases. Fair weather, but bumpy (convection) under them.'],
    ['cumulonimbus', 'Cumulonimbus', 'The thunderstorm cloud: towering, often with an anvil top, heavy rain, hail, lightning and severe turbulence. Stay well away: at least 20 nautical miles from a severe one.'],
    ['stratus', 'Stratus', 'A low, flat, gray layer. Smooth air but low ceilings and poor visibility.'],
    ['nimbostratus', 'Nimbostratus', 'A thick, dark middle-to-low layer with steady rain or snow (nimbo- means rain).'],
    ['altocumulus', 'Altocumulus', 'Middle-level patches or rolls of puffy cloud (alto- means middle).'],
    ['cirrus', 'Cirrus', 'High, thin, wispy clouds of ice crystals (cirro- means high).'],
    ['lenticular', 'Standing lenticular', 'Smooth lens-shaped clouds that stay over or near mountains: a sign of strong mountain wave turbulence.']]
    .map(([k, name, text]) => I('c-' + k, { cumulus: 'CU', cumulonimbus: 'CB', stratus: 'ST', nimbostratus: 'NS', altocumulus: 'AC', cirrus: 'CI', lenticular: 'LENS' }[k], name, 'sky', name, text, { cloud: k })),
  ...[['cold', 'Cold front', 'Blue line with triangles pointing the way it moves. Cold air pushes under warm air: a narrow band of showers or thunderstorms, gusty winds, then clearing and cooler.'],
    ['warm', 'Warm front', 'Red line with half circles on the side it moves toward. Warm air slides up over cold air: a wide area of low clouds, steady rain and poor visibility ahead of it.'],
    ['stationary', 'Stationary front', 'Alternating blue triangles and red half circles on opposite sides: neither air mass is winning. Weather can stay put for days.'],
    ['occluded', 'Occluded front', 'Purple line with triangles and half circles on the same side: a cold front has caught up with a warm front. Mixed warm-front and cold-front weather.']]
    .map(([k, name, text]) => I('f-' + k, name.split(' ')[0].slice(0, 4).toUpperCase(), name, 'sky', name, text, { front: k })),
  I('spread', 'SPRD', 'Temperature/dew point spread', 'sky', 'When fog forms',
    'Dew point is the temperature at which the air is saturated. When the temperature and dew point are within about 2-4°C (and closing, as in the evening), fog or low clouds are likely.'),
  // VFR
  ...Object.entries(VFR).map(([k, v]) => I('v-' + k, { b: 'B', cde: 'CDE', e10k: 'E10K', gDayLow: 'G-LO', gDayHigh: 'G-HI', gNight: 'G-NT' }[k],
    v.name.replace(/ \(.*\)/, ''), 'vfr', `VFR: ${v.name}`,
    `To fly by sight (VFR) in ${v.name}, you need at least ${v.vis} visibility and ${v.clear ? 'must stay clear of clouds' : `must stay ${v.below} below, ${v.above} above and ${v.horiz} horizontally from clouds`}.`, { vfr: k })),
  I('v-basic', '1K/3', 'At the airport', 'vfr', 'VFR at an airport with controlled airspace to the surface',
    'To take off, land or fly in the traffic pattern VFR within controlled airspace that starts at the surface (such as Class D), the ceiling must be at least 1,000 ft and the visibility at least 3 SM.'),
  I('v-metar', 'GO?', 'Can I land VFR?', 'vfr', 'Use the METAR: VFR or not?',
    'Put it together: read the ceiling and visibility from the METAR and compare them with 1,000 ft and 3 SM for a Class D airport. Below that you would need a special VFR clearance, or an IFR clearance (which takes an instrument rating).')
];
// One plain line on why, shown after a miss (same sources as the item text:
// AC 00-45H, AIM 7-1, PHAK chapter 12, 14 CFR 91.155).
const WHY = {
  'm-what': 'A METAR is the routine hourly observation at an airport; a forecast would be a TAF.',
  'm-time': 'The time group is the day of the month, then hours and minutes in UTC, marked Z for Zulu.',
  'm-vis': 'Visibility is in statute miles, ending in SM; P6SM means more than 6.',
  'm-alt': 'The A group is inches of mercury: the first two digits, a point, the last two.',
  't-what': 'A TAF is the forecast for the area within 5 statute miles of an airport, usually 24 or 30 hours.',
  't-valid': 'The valid group is start day and hour / end day and hour, all in Zulu.',
  't-fm': 'FM marks a lasting change: from that time on, the new forecast replaces the old one.',
  't-tempo': 'TEMPO conditions come and go, each time for less than an hour, within the stated period.',
  't-prob': 'PROB30 or PROB40 is the chance, 30 or 40 percent, of those conditions in that period.',
  'c-cumulus': 'Puffy, heaped clouds with flat bases are cumulus.',
  'c-cumulonimbus': 'Towering, often with an anvil top: the thunderstorm cloud, cumulonimbus.',
  'c-stratus': 'A low, flat, gray layer without features is stratus.',
  'c-nimbostratus': 'A thick, dark layer with steady rain or snow is nimbostratus (nimbo- means rain).',
  'c-altocumulus': 'Middle-level patches or rolls of puffy cloud are altocumulus (alto- means middle).',
  'c-cirrus': 'High, thin, wispy clouds of ice crystals are cirrus.',
  'c-lenticular': 'Smooth lens shapes that stay over or near mountains are standing lenticulars: mountain wave.',
  'v-b': 'Class B asks only 3 SM and clear of clouds (14 CFR 91.155).',
  'v-cde': 'C, D and E below 10,000 MSL share 3 SM with 500 below, 1,000 above, 2,000 horizontal (14 CFR 91.155).',
  'v-e10k': 'At or above 10,000 MSL Class E needs more: 5 SM, 1,000 below and above, 1 SM horizontal (91.155).',
  'v-gDayLow': 'Low in Class G by day the minimum is only 1 SM and clear of clouds (14 CFR 91.155).',
  'v-gDayHigh': 'Above 1,200 ft AGL by day Class G keeps 1 SM but adds 500 below, 1,000 above, 2,000 horizontal.',
  'v-gNight': 'At night Class G below 10,000 MSL needs 3 SM and 500 below, 1,000 above, 2,000 horizontal (91.155).',
  'v-basic': 'In controlled airspace from the surface, VFR needs a 1,000 ft ceiling and 3 SM (14 CFR 91.155(c), (d)).'
};
for (const it of ITEMS) if (WHY[it.id]) it.why = WHY[it.id];
const BY_ID = new Map(ITEMS.map((i) => [i.id, i]));

// ---------------- prompt makers ----------------
const CLOUD_NAMES = ITEMS.filter((i) => i.cloud).map((i) => i.label);
const FRONT_NAMES = ITEMS.filter((i) => i.front).map((i) => i.label);

function metarPrompt(item, rng) {
  const m = makeMetar(rng);
  switch (item.id) {
    case 'm-what': return choose(item, { q: 'What is a METAR?', right: 'An airport weather observation, made every hour', wrong: ['An airport forecast for the next 24 hours', 'A pilot report of weather in flight', 'A warning of a thunderstorm over a large area'], scene: metarScene(m, []) })(rng);
    case 'm-time': return choose(item, { q: 'What does the highlighted group mean?', right: `Day ${m.day}, ${String(m.hh).padStart(2, '0')}:53 UTC (Zulu)`,
      wrong: [`Day ${m.day}, ${String(m.hh).padStart(2, '0')}:53 local time`, `${String(m.hh).padStart(2, '0')}:53 on day ${m.day}, valid for 24 hours`, `Month ${m.day % 12 || 12}, ${String(m.hh).padStart(2, '0')}:53 UTC`], scene: metarScene(m, [2]) })(rng);
    case 'm-wind': {
      const w = m.windP, right = windText(w);
      const wrong = w.calm || w.dir === 'VRB' ? ['From 000° at 0 knots, gusting', 'Wind not reported', 'From 360° at 5 knots', 'Variable at 0 miles per hour'] :
        [right.replace('From', 'Toward'), right.replace(/(\d+) knots/, '$1 miles per hour'), `From ${String((w.dir + 180) % 360 || 360).padStart(3, '0')}° at ${w.speed} knots${w.gust ? `, gusts ${w.gust}` : ''}`];
      return choose(item, { q: 'What is the wind?', right, wrong, scene: metarScene(m, [3]), why: 'Direction it blows FROM, then knots; G = gusts.' })(rng);
    }
    case 'm-vis': return choose(item, { q: 'What is the visibility?', right: visText(m.visSM), wrong: [visText(m.visSM).replace('statute', 'nautical'), `${m.vis.replace('SM', '')} kilometers`, `${m.vis.replace('SM', '')}00 feet`], scene: metarScene(m, [4]) })(rng);
    case 'm-wx': {
      const mm = m.wx.length ? m : makeMetar(rng, 'bad');
      const code = mm.wx[0];
      return choose(item, { q: `What does ${code} mean?`, right: WX[code], wrong: shuffle(rng, Object.values(WX).filter((v) => v !== WX[code])).slice(0, 3), scene: metarScene(mm, [mm.tokens.indexOf(code)]), why: '- light, + heavy; RA rain, SN snow, BR mist, FG fog, HZ haze, TS thunderstorm, SH showers, VC vicinity.' })(rng);
    }
    case 'm-sky': {
      const mm = m.parsedLayers.some((l) => l.feet !== null) ? m : makeMetar(rng, 'mixed');
      const idx = mm.parsedLayers.findIndex((l) => l.feet !== null);
      const l = mm.parsedLayers[idx], tok = mm.layers[idx];
      const right = layerText(l);
      const others = Object.keys(OKTAS).filter((c) => c !== l.cover);
      const wrong = [layerText({ ...l, cover: others[0] }), `${COVER[l.cover]} at ${ft(l.feet / 100)} ft above the ground`, `${COVER[l.cover]} at ${ft(l.feet)} ft above sea level`];
      return choose(item, { q: `What does ${tok} mean?`, right, wrong, scene: metarScene(mm, [ti(mm, tok)]), why: 'Cover, then hundreds of feet above the ground.' })(rng);
    }
    case 'm-ceil': {
      const right = m.ceiling === null ? 'No ceiling' : `${ft(m.ceiling)} ft`;
      const heights = m.parsedLayers.filter((l) => l.feet !== null).map((l) => `${ft(l.feet)} ft`);
      const wrong = uniq([...heights, 'No ceiling', `${ft((m.ceiling || 2500) + 1000)} ft`, `${ft(Math.max(100, (m.ceiling || 2500) - 500))} ft`]);
      return choose(item, { q: 'What is the ceiling?', right, wrong, scene: metarScene(m, m.layers.map((t) => ti(m, t))), why: 'The lowest BKN, OVC or VV layer; FEW and SCT do not count.' })(rng);
    }
    case 'm-temp': {
      const right = `${m.tempC}°C, dew point ${m.dewC}°C`;
      return choose(item, { q: 'Temperature and dew point?', right, wrong: [`${m.tempC}°F, dew point ${m.dewC}°F`, `${m.dewC}°C, dew point ${m.tempC}°C`, `${-m.tempC}°C, dew point ${-m.dewC}°C`], scene: metarScene(m, [ti(m, m.temp)]), why: 'Celsius; M means minus.' })(rng);
    }
    case 'm-alt': {
      const a = m.alt;
      return choose(item, { q: 'What do you set in the altimeter?', right: altText(a), wrong: [`${a} millibars`, altText(String(Number(a) + 100)), `${a.slice(0, 1)}.${a.slice(1)} inches of mercury`], scene: metarScene(m, [ti(m, 'A' + a)]) })(rng);
    }
    case 'm-cat': {
      const names = { VFR: 'VFR', MVFR: 'Marginal VFR', IFR: 'IFR', LIFR: 'Low IFR' };
      return choose(item, { q: 'Which flight category is this?', right: names[m.category], wrong: Object.values(names), scene: metarScene(m, [4, ...m.layers.map((t) => ti(m, t))]),
        why: 'The worse of the two decides: VFR >3,000 ft and >5 SM; MVFR 1,000-3,000 or 3-5; IFR 500-999 or 1-<3; LIFR lower.' })(rng);
    }
  }
  return null;
}

function tafPrompt(item, rng) {
  const t = makeTaf(rng);
  const sc = (line, hl) => ({ report: { lines: t.lines, line, hl, title: 'TAF' } });
  const h = (n) => String(n).padStart(2, '0');
  switch (item.id) {
    case 't-what': return choose(item, { q: 'What is a TAF?', right: 'A forecast for the area within 5 SM of an airport', wrong: ['An hourly observation at an airport', 'A forecast for a whole state', 'A report from a pilot in flight'], scene: sc(0, [0]) })(rng);
    case 't-valid': return choose(item, { q: 'When is this forecast valid?', right: `Day ${t.day} ${h(t.from)}00Z to day ${t.day + 1} ${h(t.from)}00Z`,
      wrong: [`Day ${t.day} from ${h(t.from)}00Z for 6 hours`, `Issued day ${t.day + 1} at ${h(t.from)}00Z`, `Day ${t.day} ${h(t.from)}00 local time to day ${t.day + 1} ${h(t.from)}00 local time`], scene: sc(0, [3]) })(rng);
    case 't-fm': return choose(item, { q: 'What does the highlighted group mean?', right: `From day ${t.day} at ${h(t.fmH)}00Z, this forecast replaces the one before`,
      wrong: [`Until day ${t.day} at ${h(t.fmH)}00Z`, `Temporarily, around ${h(t.fmH)}00Z`, `A 30 percent chance after ${h(t.fmH)}00Z`], scene: sc(1, [0]) })(rng);
    case 't-tempo': return choose(item, { q: 'What does the TEMPO line mean?', right: `Between ${h(t.tA)}00Z and ${h(t.tB)}00Z, 3 SM in light rain showers and a 1,500 ft ceiling at times, each for less than an hour`,
      wrong: [`From ${h(t.tA)}00Z on, 3 SM and a 1,500 ft ceiling for the rest of the forecast`, `A 30 percent chance of 3 SM between ${h(t.tA)}00Z and ${h(t.tB)}00Z`, `Between ${h(t.tA)}00Z and ${h(t.tB)}00Z the airport is closed`], scene: sc(2, [0, 1]) })(rng);
    case 't-prob': return choose(item, { q: `What does PROB${t.prob} mean here?`, right: `A ${t.prob} percent chance of thunderstorms, 1 SM and an 800 ft ceiling between ${h(t.tB)}00Z and ${h(t.pB)}00Z`,
      wrong: [`Thunderstorms for sure between ${h(t.tB)}00Z and ${h(t.pB)}00Z`, `Thunderstorms ${t.prob} miles away`, `${t.prob} minutes of thunderstorms`], scene: sc(3, [0, 1]) })(rng);
  }
  return null;
}

// Compare questions (docs/COURSE-API.md "Compare questions"): a cloud beside its look-alike, which is which.
export const LOOKALIKE = { cumulus: ['cumulonimbus', 'altocumulus'], cumulonimbus: ['cumulus'], stratus: ['nimbostratus'], nimbostratus: ['stratus'],
  altocumulus: ['cumulus', 'cirrus', 'lenticular'], cirrus: ['altocumulus'], lenticular: ['altocumulus'] };
function cloudCompare(item, rng) {
  const other = BY_ID.get('c-' + pick(rng, LOOKALIKE[item.cloud]));
  const ans = rng() < 0.5 ? 0 : 1;
  const sides = ans === 0 ? [item, other] : [other, item];
  const text = `${ans === 0 ? 'Left' : 'Right'} (${item.label.toLowerCase()})`;
  const why = `${item.why} The other one is ${other.label.toLowerCase()}.`.length <= 120 ? `${item.why} The other one is ${other.label.toLowerCase()}.` : item.why;
  return { kind: 'compare', label: item.label, items: [item.id], question: `Which one is ${item.label.toLowerCase()}?`, hint: 'Press 1 or 2.',
    scene: { compare: sides.map((s) => ({ cloud: s.cloud, figure: 'cloud-' + s.cloud })) }, why, text, solution: ans,
    answer: { type: 'choose', options: [{ label: 'Left' }, { label: 'Right' }] },
    check: (i) => ({ correct: Number(i) === ans, expected: text, detail: why }) };
}

function skyPrompt(item, rng) {
  if (item.cloud && rng() < 0.4) return cloudCompare(item, rng);
  if (item.cloud) return choose(item, { q: 'Which cloud is this?', right: item.label, wrong: shuffle(rng, CLOUD_NAMES.filter((n) => n !== item.label)).slice(0, 3), scene: { cloud: item.cloud, figure: 'cloud-' + item.cloud } })(rng);
  if (item.front) return choose(item, { q: 'Which front does this symbol show?', right: item.label, wrong: FRONT_NAMES, scene: { front: item.front }, why: item.text.split(':')[0] + '.' })(rng);
  // spread
  const t = 5 + Math.floor(rng() * 20);
  const close = rng() < 0.5;
  const d = close ? t - 1 - Math.floor(rng() * 2) : t - 10 - Math.floor(rng() * 6);
  const right = close ? 'Fog or low clouds are likely' : 'Fog is unlikely for now';
  return choose(item, { q: `Temperature ${t}°C, dew point ${d}°C, evening, light wind. What do you expect?`, right, wrong: ['Fog or low clouds are likely', 'Fog is unlikely for now', 'Thunderstorms for sure', 'Icing at the surface'], why: `The spread is ${t - d}°C; within about 2-4°C fog or low clouds are likely.` })(rng);
}

function vfrPrompt(item, rng) {
  if (item.vfr) {
    const v = VFR[item.vfr];
    return choose(item, { q: `${v.name}: minimum visibility and distance from clouds for VFR?`, right: vfrText(v), wrong: shuffle(rng, VFR_TEXTS.filter((x) => x !== vfrText(v))).slice(0, 3) })(rng);
  }
  if (item.id === 'v-basic') {
    return choose(item, { q: 'To land VFR at a Class D airport (no special clearance), the weather must be at least:', right: 'Ceiling 1,000 ft and visibility 3 SM',
      wrong: ['Ceiling 500 ft and visibility 1 SM', 'Ceiling 3,000 ft and visibility 5 SM', 'Clear of clouds and visibility 1 SM'] })(rng);
  }
  // v-metar
  const m = makeMetar(rng);
  const ok = (m.ceiling === null || m.ceiling >= 1000) && m.visSM >= 3;
  const right = ok ? 'Yes: ceiling and visibility are at or above 1,000 ft and 3 SM' : 'No: below 1,000 ft ceiling or 3 SM visibility';
  return choose(item, { q: 'This is the METAR at a Class D airport. May you land there VFR (no special clearance)?', right,
    wrong: ['Yes: ceiling and visibility are at or above 1,000 ft and 3 SM', 'No: below 1,000 ft ceiling or 3 SM visibility'], scene: metarScene(m, [4, ...m.layers.map((t) => ti(m, t))]),
    why: `Ceiling ${m.ceiling === null ? 'none' : ft(m.ceiling) + ' ft'}, visibility ${visText(m.visSM)}; you need 1,000 ft and 3 SM.`, hint: 'Press 1 or 2.' })(rng);
}

export function makePrompt(itemId, rng) {
  const item = BY_ID.get(itemId);
  if (item.group === 'metar') return metarPrompt(item, rng);
  if (item.group === 'taf') return tafPrompt(item, rng);
  if (item.group === 'sky') return skyPrompt(item, rng);
  return vfrPrompt(item, rng);
}

// ---------------- intro cards ----------------
const EX = makeMetar(() => 0.37, 'mixed');
// Guess before the lesson (docs/COURSE-API.md "pretest"): one ungraded question shown before these intros.
export const PRETESTS = {
  'c-cumulonimbus': { question: 'Take a guess: which cloud brings hail, lightning and severe turbulence?', options: ['Cirrus', 'Cumulonimbus', 'Stratus', 'Altocumulus'], answer: 1 },
  'c-cirrus': { question: 'Take a guess: thin, wispy clouds high in the sky are made of what?', options: ['Water droplets', 'Ice crystals', 'Dust', 'Smoke'], answer: 1 },
  'c-lenticular': { question: 'Take a guess: smooth, lens-shaped clouds that sit over mountains warn of what?', options: ['Fog', 'Strong turbulence', 'Calm air', 'Hail'], answer: 1 }
};

function introFor(item) {
  const base = { title: item.title, text: item.text };
  if (PRETESTS[item.id]) base.pretest = PRETESTS[item.id];
  // figure: a real-world picture slot (docs/FIGURES.md); the drawing shows until it arrives.
  if (item.cloud) return { ...base, scene: { cloud: item.cloud, figure: 'cloud-' + item.cloud }, answer: item.label };
  if (item.front) return { ...base, scene: { front: item.front }, answer: item.label };
  if (item.vfr) { const v = VFR[item.vfr]; return { ...base, scene: { vfr: item.vfr }, answer: vfrText(v) }; }
  if (item.group === 'metar' || item.id === 'v-metar') {
    const hl = { 'm-time': [2], 'm-wind': [3], 'm-vis': [4], 'm-wx': [5], 'm-sky': [6, 7], 'm-ceil': [6, 7], 'm-temp': [EX.tokens.indexOf(EX.temp)], 'm-alt': [EX.tokens.indexOf('A' + EX.alt)], 'm-cat': [4, 6, 7], 'v-metar': [4, 6, 7] }[item.id] || [];
    const ans = { 'm-what': 'Hourly airport observation', 'm-time': `Day ${EX.day}, ${String(EX.hh).padStart(2, '0')}:53 Zulu`, 'm-wind': windText(EX.windP), 'm-vis': visText(EX.visSM), 'm-wx': WX[EX.wx[0]],
      'm-sky': layerText(EX.parsedLayers[1]), 'm-ceil': EX.ceiling ? `${ft(EX.ceiling)} ft (the BKN layer)` : 'No ceiling', 'm-temp': `${EX.tempC}°C, dew point ${EX.dewC}°C`, 'm-alt': altText(EX.alt), 'm-cat': EX.category, 'v-metar': EX.ceiling >= 1000 && EX.visSM >= 3 ? 'Yes' : 'No' }[item.id];
    return { ...base, scene: metarScene(EX, hl), answer: ans };
  }
  if (item.group === 'taf') {
    const t = makeTaf(() => 0.37);
    const map = { 't-what': [0, [0]], 't-valid': [0, [3]], 't-fm': [1, [0]], 't-tempo': [2, [0, 1]], 't-prob': [3, [0, 1]] }[item.id];
    return { ...base, scene: { report: { lines: t.lines, line: map[0], hl: map[1], title: 'TAF' } }, answer: { 't-what': 'Forecast within 5 SM', 't-valid': `${t.valid}: day ${t.day} ${String(t.from).padStart(2, '0')}Z to day ${t.day + 1}`, 't-fm': `${t.fm}: from ${String(t.fmH).padStart(2, '0')}00Z on`, 't-tempo': 'At times, under an hour each', 't-prob': `${t.prob} percent chance` }[item.id] };
  }
  if (item.id === 'spread') return { ...base, scene: { figure: 'radiation-fog' }, answer: 'METAR ... 12/11: spread 1°C, fog likely' };
  return { ...base, scene: { vfr: 'gDayLow' }, answer: 'Ceiling 1,000 ft, visibility 3 SM' };
}

export function sceneHtml(scene, size) {
  if (scene.report) return reportHtml({ ...scene.report, size });
  if (scene.cloud) return cloudSvg(scene.cloud, size);
  if (scene.front) return frontSvg(scene.front, size);
  if (scene.vfr) { const v = VFR[scene.vfr]; return clearanceSvg(v, size); }
  return '';
}

const POOLS = Object.fromEntries(['metar', 'taf', 'sky', 'vfr'].map((g) => [g, ITEMS.filter((i) => i.group === g).map((i) => i.id)]));

export const course = {
  id: 'weather',
  kind: 'visual',
  title: 'Weather reports, clouds & VFR minimums',
  summary: 'Decode METARs and TAFs, recognize clouds and front symbols, and know the visibility and cloud-distance rules for flying by sight. Fictional reports; not for flight planning.',
  items: ITEMS,
  pools: { ...POOLS, all: ITEMS.map((i) => i.id), scenario: [...new Set(SCENARIOS.flatMap((s) => s.items))] },
  startSet: { metar: 3, taf: 2, sky: 3, vfr: 2 },
  levels: [
    { id: 'metar', title: 'METAR', pool: 'metar', single: true, make: (ctx) => makePrompt(ctx.pick('metar').id, ctx.rng) },
    { id: 'taf', title: 'TAF', pool: 'taf', single: true, make: (ctx) => makePrompt(ctx.pick('taf').id, ctx.rng) },
    { id: 'sky', title: 'Clouds and fronts', pool: 'sky', single: true, make: (ctx) => makePrompt(ctx.pick('sky').id, ctx.rng) },
    { id: 'vfr', title: 'VFR minimums', pool: 'vfr', single: true, make: (ctx) => makePrompt(ctx.pick('vfr').id, ctx.rng) },
    scenarioLevel(SCENARIOS, { title: 'Scenarios: go or no-go', pool: 'scenario' })
  ],
  autoLevel(cards, rng) {
    const started = (p) => POOLS[p].some((id) => cards[id] && cards[id].introducedAt);
    if (!started('taf')) return rng() < 0.75 ? this.levels[0] : this.levels[2];
    if (metShare(this, cards) >= 0.5 && rng() < 0.15) return this.levels[4];
    return this.levels[Math.floor(rng() * 4)];
  },
  introPrompt: (id, ctx) => makePrompt(id, ctx.rng),
  itemById: (id) => BY_ID.get(id) || null,
  gridLabel: (item) => ({ big: item.short, small: item.label }),
  intro(itemId) { return introFor(BY_ID.get(itemId)); },
  renderScene(container, scene, { size = 280, thumb = false } = {}) {
    container.innerHTML = '';
    if (!scene) return;
    container.innerHTML = sceneHtml(scene, thumb ? Math.min(size, 140) : Math.round(size * 1.15));
  },
  sources: [
    { title: 'Aviation Weather Services, AC 00-45H (METAR and TAF format and codes, flight categories)', url: 'https://www.faa.gov/regulations_policies/advisory_circulars' },
    { title: "Pilot's Handbook of Aeronautical Knowledge, FAA-H-8083-25B: Chapter 12 Weather Theory (clouds, fronts, dew point), Chapter 13 Aviation Weather Services, Chapter 15 Airspace (VFR visibility and cloud clearance table); current revision: FAA-H-8083-25C", url: 'https://www.faa.gov/regulations_policies/handbooks_manuals/aviation/phak' },
    { title: 'Aeronautical Information Manual (FAA), Chapter 7 Safety of Flight (meteorology)', url: 'https://www.faa.gov/air_traffic/publications/atpubs/aim_html/' },
    { title: '14 CFR 91.155 Basic VFR weather minimums (US government, public domain)', url: 'https://www.ecfr.gov/current/title-14/section-91.155' }
  ]
};

export { parseTemp };
export default course;
