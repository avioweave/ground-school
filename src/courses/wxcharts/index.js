// Weather charts & advisories: PIREPs, AIRMET/SIGMET/Convective SIGMET,
// winds aloft (FB) coding, surface analysis chart symbols, prog chart
// basics, and the Graphical Forecast Aid (GFA) at aviationweather.gov.
// This is the chart/advisory-PRODUCT half of weather ground school; the
// companion `weather` course covers METAR/TAF and VFR minimums, and
// `weatherhazards` covers the mechanics behind dangerous weather.
// Sourced from the Aviation Weather Handbook (FAA-H-8083-28B) chapters
// 24-27 and the AIM chapter 7, fetched and checked against the current
// live FAA pages (not written from memory). Winds-aloft coding in
// particular was checked against the current NWS/AIM coding rules,
// including the 9900 calm code and the 100-199/200+ knot conventions.

import { sceneHtml } from './draw.js';

const shuffle = (rng, list) => { const a = list.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const pick = (rng, list) => list[Math.floor(rng() * list.length)];
const uniq = (a) => [...new Set(a)];

// ---------------- items ----------------
const I = (id, short, label, group, title, text, scene) => ({ id, short, label, group, title, text, scene });
export const ITEMS = [
  // PIREPs (AWH ch. 24, Aircraft Observations; AIM 7-1-20/7-1-21)
  I('pirep-format', 'FMT', 'PIREP coded elements', 'pirep', 'PIREP: a short list of coded elements',
    'A pilot report (PIREP) is filed as UA (routine) or UUA (urgent), then a string of coded elements: /OV (location, usually a VOR with a radial and distance), /TM (time, UTC), /FL (altitude), /TP (aircraft type), /SK (sky cover), /WX (flight visibility and weather), /TA (temperature), /WV (wind), /TB (turbulence) and /IC (icing), plus /RM for remarks. You do not need to recite the format from memory: a ground station will ask for whatever it needs.',
    { pirep: 'format' }),
  I('pirep-read', 'READ', 'Reading a filed PIREP', 'pirep', 'Decoding a sample PIREP',
    'A sample PIREP: KCMH UA /OV APE230010/TM1516/FL085/TP BE20/SK BKN065/WX FV03SM HZ FU/TA 20/TB LGT. This decodes as: 10 NM southwest of the Appleton VOR; time 1516Z; altitude 8,500 ft; a Beechcraft 200; a broken cloud layer based at 6,500 ft; flight visibility 3 statute miles in haze and smoke; air temperature 20\u00b0C; light turbulence.',
    { pirep: 'read' }),
  I('pirep-solicit', 'SOL', 'When ATC must solicit a PIREP', 'pirep', 'ATC must ask for a PIREP under these conditions',
    'ATC must solicit PIREPs when the ceiling is at/below 5,000 ft, visibility (surface or aloft) is at/below 5 SM, or thunderstorms, icing of light degree+, turbulence of moderate degree+, wind shear, or volcanic ash are reported or forecast. Pilots are also urged to volunteer cloud bases/tops, flight visibility and winds/temperature aloft even in good weather.',
    { pirep: 'solicit' }),
  // SIGMET / AIRMET / Convective SIGMET (AIM 7-1-6 through 7-1-9)
  I('sigmet', 'SIG', 'SIGMET: for every aircraft', 'advisories', 'SIGMET: severe non-convective hazards, for all aircraft',
    'A SIGMET (WS) is an unscheduled advisory for severe, non-convective en route weather hazardous to ALL aircraft: severe icing, severe/extreme turbulence or CAT (none tied to thunderstorms), widespread dust/sandstorms below 3 SM visibility, or volcanic ash. Valid 4 hours (6 hours for tropical-cyclone or volcanic-ash SIGMETs), identified by letters November through Yankee, excluding Sierra and Tango (reserved for AIRMETs).',
    { advisory: 'sigmet' }),
  I('airmet-sierra', 'SIER', 'AIRMET Sierra: IFR / mountain obscuration', 'advisories', 'AIRMET Sierra: IFR conditions and mountain obscuration',
    'AIRMET Sierra covers IFR conditions (ceilings below 1,000 ft and/or visibility below 3 miles affecting over 50 percent of the area at one time) and/or extensive mountain obscuration.',
    { advisory: 'sierra' }),
  I('airmet-tango', 'TANG', 'AIRMET Tango: turbulence & strong wind', 'advisories', 'AIRMET Tango: turbulence, strong surface wind, low-level wind shear',
    'AIRMET Tango covers moderate turbulence, sustained surface winds of 30 knots or greater, and/or non-convective low-level wind shear.',
    { advisory: 'tango' }),
  I('airmet-zulu', 'ZULU', 'AIRMET Zulu: icing & freezing level', 'advisories', 'AIRMET Zulu: moderate icing and freezing level heights',
    'AIRMET Zulu covers moderate icing and gives freezing level heights.',
    { advisory: 'zulu' }),
  I('airmet-schedule', 'SCHD', 'AIRMET vs. SIGMET: who and how often', 'advisories', 'AIRMETs: lesser hazards, scheduled, for every pilot',
    'AIRMETs describe hazards too weak to need a SIGMET, but still significant - especially to VFR pilots and sensitive (light) aircraft. Over the contiguous U.S. they are issued on a schedule every 6 hours (every 8 hours in Alaska), with unscheduled updates as needed, unlike a SIGMET\u2019s unscheduled, as-needed issuance for severe hazards.',
    { advisory: 'schedule' }),
  I('convective-sigmet', 'CONV', 'Convective SIGMET: severe/embedded/line thunderstorms', 'advisories', 'Convective SIGMET: thunderstorm criteria, hourly, implies the works',
    'A Convective SIGMET (WST) covers severe thunderstorms (surface wind \u2265 50 kt, surface hail \u2265 3/4 inch, or tornadoes), embedded thunderstorms, a line of thunderstorms, or thunderstorms with heavy+ precipitation affecting 40% or more of an area of at least 3,000 sq mi. It implies severe+ turbulence, severe icing and low-level wind shear automatically. Issued for the western, central and eastern U.S. hourly at H+55 (\u201cNONE\u201d if nothing qualifies), currently valid up to 1 hour; not issued for Alaska or Hawaii.',
    { advisory: 'convective' }),
  // Winds and temperatures aloft (FB) forecast coding (AWH ch. 27.2)
  I('windsaloft-format', 'FMT2', 'Winds aloft: the DDff+TT code', 'windsaloft', 'Winds aloft (FB) format: DDff+TT',
    'The text winds and temperatures aloft forecast (FB) uses the symbolic form DDff+TT: DD is wind direction in tens of degrees true, ff is wind speed in knots, and +TT is temperature in Celsius with its sign. For example, 2018+00 at 9,000 ft decodes as wind from 200\u00b0 true at 18 knots, temperature 0\u00b0C.',
    { winds: 'format' }),
  I('windsaloft-calm', 'CALM', 'Winds aloft: 9900 means calm', 'windsaloft', '9900: light and variable, or under 5 knots',
    'Light and variable wind, or any forecast wind speed under 5 knots, is coded 9900 (no usable direction). The temperature group still follows it normally, e.g. 9900+10 means light and variable wind, temperature +10\u00b0C.',
    { winds: 'calm' }),
  I('windsaloft-highspeed', 'HISP', 'Winds aloft: the 100-199 knot trick', 'windsaloft', '100-199 kt: add 50 to direction, subtract 100 from speed',
    'Forecast wind speeds from 100 through 199 knots are coded by adding 50 to the two-digit direction code and subtracting 100 from the speed. For example, a forecast of 250\u00b0 at 145 knots is encoded 7545 (75 = 25+50 \u2192 250\u00b0; 45 = 145-100). To decode, do the reverse: subtract 50 from the direction code, add 100 to the speed code.',
    { winds: 'highspeed' }),
  I('windsaloft-200plus', 'P200', 'Winds aloft: 200 knots or more', 'windsaloft', '200 kt or greater is always coded as 199',
    'Forecast wind speeds of 200 knots or greater are simply coded as a speed of 199 (using the same +50 direction offset as the 100-199 knot range). For example, 7799 decodes as wind from 270\u00b0 at 199 knots or greater - the forecast cannot show a higher number than that.',
    { winds: '200plus' }),
  I('windsaloft-temp', 'TEMP', 'Winds aloft: the temperature sign rule', 'windsaloft', 'Temperature sign: shown through 24,000 ft, omitted above',
    'Temperature is given in degrees Celsius with its + or - sign for levels from 6,000 through 24,000 ft. Above 24,000 ft the sign is left off entirely, because temperatures at those altitudes are always negative; so 247242 at 30,000 ft means 240\u00b0 at 72 kt, -42\u00b0C (no minus sign printed).',
    { winds: 'temp' }),
  I('windsaloft-noforecast', 'NOFC', 'Winds aloft: no forecast close to the ground', 'windsaloft', 'No wind/temperature forecast near field elevation',
    'Wind forecasts are omitted for altitudes within 1,500 ft of a location\u2019s elevation, and temperature forecasts are omitted for altitudes within 2,500 ft of elevation, since they would not be meaningful that close to the surface.',
    { winds: 'noforecast' }),
  // Surface analysis chart (AWH ch. 25)
  I('surface-fronts', 'FRNT', 'Surface chart: front symbols', 'surface', 'Surface analysis: front symbols and colors',
    'On the surface analysis chart, a cold front is a blue line with triangular pips pointing the direction of movement; a warm front is a red line with rounded half-circles pointing the direction of movement; a stationary front alternates pips and half-circles on opposite sides of the line; an occluded front is purple, showing both pips and half-circles on the same side.',
    { surface: 'fronts' }),
  I('surface-pressure', 'PRES', 'Surface chart: H/L and isobars', 'surface', 'Surface analysis: pressure centers and isobar spacing',
    'High- and low-pressure centers are marked H and L on the surface analysis chart. Isobars (lines of equal pressure) are drawn around them; the closer together the isobars are, the stronger the pressure gradient and generally the stronger the wind in that area.',
    { surface: 'pressure' }),
  // Prog charts (AWH ch. 25/26; aviationweather.gov progchart help)
  I('progchart-purpose', 'PURP', 'Prog chart: the forecast, frame by frame', 'progchart', 'Prog charts forecast future positions, not current ones',
    'A prognostic (prog) chart forecasts where fronts, pressure centers and precipitation areas will be at specific future valid times - typically 12, 24, 36 and 48 hours ahead, each a separate snapshot. Unlike the surface analysis chart (which shows conditions now), a prog chart always answers \u201cwhere will this be at my ETA?\u201d, so checking the valid time on each panel matters as much as reading the symbols.',
    { prog: 'purpose' }),
  I('progchart-panels', 'PANL', 'Prog chart: two panels together', 'progchart', 'A standard surface prog pairs two panels',
    'A standard surface prog chart usually shows two panels for the same valid time: one shows the forecast surface pressure pattern (isobars, fronts, H/L centers), the other shows significant weather from those features (precipitation areas, IFR regions, turbulence). Read them together: the pressure panel shows where the systems will be, the weather panel shows what they will be doing there.',
    { prog: 'panels' }),
  I('progchart-ifr', 'IFRH', 'Prog chart: hatched areas mean IFR', 'progchart', 'Hatched areas on the sig-wx panel mark forecast IFR',
    'On the significant weather panel of a prog chart, hatched (cross-hatched) areas mark where IFR conditions are forecast: ceiling below 1,000 ft and/or visibility below 3 statute miles. Smooth outlines or shaded regions instead mark areas of expected precipitation, labeled by type.',
    { prog: 'ifr' }),
  // Graphical Forecast Aid / GFA (aviationweather.gov/gfa)
  I('gfa-overview', 'OVER', 'The GFA: the modern replacement for the text Area Forecast', 'gfa', 'GFA: an interactive tool at aviationweather.gov',
    'The Graphical Forecast Aid (GFA), at aviationweather.gov, replaced the legacy text Area Forecast (FA) over the contiguous U.S. in 2018. It is interactive: you pick a product, a valid time (a time slider lets you move forward and backward), and for some products an altitude, and it covers the surface up to FL480 with roughly hourly resolution.',
    { gfa: 'overview' }),
  I('gfa-layers', 'LAYR', 'The GFA: product layers you can select', 'gfa', 'GFA layers: 2-D surface products and 3-D altitude products',
    'The GFA steps through layers such as ceiling & visibility, clouds, precipitation, thunderstorms, winds, turbulence and icing, plus observations (METARs, PIREPs, radar) and SIGMET/G-AIRMET overlays. Winds, turbulence and icing are 3-D: you must pick a flight level. Ceiling/visibility, clouds, precipitation and thunderstorms are flat, surface-level layers with no altitude to pick.',
    { gfa: 'layers' })
];

// One short line shown after a miss (<= 110 characters).
export const MISS = {
  'pirep-format': 'UA/UUA then /OV /TM /FL /TP /SK /WX /TA /WV /TB /IC /RM \u2013 ask the ground station if unsure.',
  'pirep-read': '/OV APE230010 = 10 NM SW of Appleton VOR; /FL085 = 8,500 ft; /TB LGT = light turbulence.',
  'pirep-solicit': 'Ceiling \u2264 5,000 ft, vis \u2264 5 SM, TS, icing light+, turbulence moderate+, shear or volcanic ash.',
  'sigmet': 'SIGMET: severe icing/turbulence/CAT, dust/sandstorm, or volcanic ash \u2013 for ALL aircraft, valid 4 h.',
  'airmet-sierra': 'Sierra = IFR conditions and/or extensive mountain obscuration.',
  'airmet-tango': 'Tango = moderate turbulence, sustained surface wind \u226530 kt, and/or low-level wind shear.',
  'airmet-zulu': 'Zulu = moderate icing and freezing level heights.',
  'airmet-schedule': 'AIRMETs: lesser hazards, scheduled every 6 h, aimed especially at VFR/light-aircraft pilots.',
  'convective-sigmet': 'Severe/embedded/line thunderstorms; hourly at H+55; implies severe turb, icing and shear.',
  'windsaloft-format': 'DDff+TT: direction (tens of degrees true), speed (knots), then signed temperature (\u00b0C).',
  'windsaloft-calm': '9900 codes light and variable wind, or any forecast speed under 5 knots.',
  'windsaloft-highspeed': '100-199 kt: add 50 to the direction code, subtract 100 from the speed code.',
  'windsaloft-200plus': '200 kt or more is always coded as speed 199 (with the same +50 direction offset).',
  'windsaloft-temp': 'Temperature keeps its +/\u2212 sign through 24,000 ft; above that the sign is dropped (always negative).',
  'windsaloft-noforecast': 'No wind forecast within 1,500 ft of field elevation; no temperature within 2,500 ft.',
  'surface-fronts': 'Cold = blue pips, warm = red half-circles, stationary = alternating, occluded = purple both.',
  'surface-pressure': 'H and L mark pressure centers; closer-spaced isobars mean a stronger wind.',
  'progchart-purpose': 'A prog chart forecasts future positions (12/24/36/48 h snapshots), not current conditions.',
  'progchart-panels': 'One panel: pressure/fronts (where). The other: significant weather (what it is doing there).',
  'progchart-ifr': 'Hatched areas on the sig-wx panel mark forecast IFR (ceiling <1,000 ft and/or vis <3 SM).',
  'gfa-overview': 'The GFA (aviationweather.gov) replaced the text Area Forecast in 2018; surface to FL480.',
  'gfa-layers': 'Winds, turbulence and icing need a chosen altitude; ceiling/vis, clouds, precip, TS do not.'
};
for (const it of ITEMS) if (MISS[it.id]) it.why = MISS[it.id];
const BY_ID = new Map(ITEMS.map((i) => [i.id, i]));

// ---------------- prompt makers ----------------
function choose(item, { q, right, wrong, scene = item.scene, hint }, rng) {
  const opts = shuffle(rng, uniq([right, ...shuffle(rng, wrong.filter((w) => w !== right))]).slice(0, 4));
  const ans = opts.indexOf(right);
  const why = item.why;
  return {
    label: item.label, items: [item.id], question: q, hint: hint || `Press 1-${opts.length}.`, scene, why,
    answer: { type: 'choose', options: opts.map((o) => ({ label: o })) }, text: right, solution: ans,
    check: (i) => ({ correct: Number(i) === ans, expected: right, detail: why })
  };
}

const PIREP = {
  'pirep-format': (item, rng) => pick(rng, [
    () => choose(item, { q: 'What does the /OV element of a PIREP give?', right: 'Location, usually a VOR radial and distance',
      wrong: ['Sky cover', 'Aircraft type', 'Turbulence intensity'] }, rng),
    () => choose(item, { q: 'A PIREP coded /TB means:', right: 'Turbulence',
      wrong: ['Temperature', 'Time', 'Type of aircraft'] }, rng),
    () => choose(item, { q: 'How strictly must a pilot follow the PIREP format when reporting by radio?', right: 'Not very strictly - the ground station will ask for what it needs',
      wrong: ['Every element must be stated in the exact coded order', 'Only /OV and /TM may ever be given', 'PIREPs may only be filed in writing after landing'] }, rng)
  ])(),
  'pirep-read': (item, rng) => pick(rng, [
    () => choose(item, { q: 'In a PIREP, /FL085 means:', right: 'Altitude 8,500 ft',
      wrong: ['Flight level 85,000 ft', 'Frequency 108.5', 'Visibility 8.5 miles'] }, rng),
    () => choose(item, { q: 'In a PIREP, /TB LGT means:', right: 'Light turbulence',
      wrong: ['Light icing', 'Low ceiling', 'Low temperature'] }, rng),
    () => choose(item, { q: 'A PIREP\u2019s /OV APE230010 describes location as:', right: 'A radial and distance from a VOR (here, 10 NM on the 230 radial from APE)',
      wrong: ['An airport identifier only', 'A compass heading flown', 'A runway number'] }, rng)
  ])(),
  'pirep-solicit': (item, rng) => pick(rng, [
    () => choose(item, { q: 'ATC is required to solicit PIREPs when the ceiling is:', right: 'At or below 5,000 ft',
      wrong: ['At or below 500 ft only', 'At or above 10,000 ft', 'ATC never solicits PIREPs'] }, rng),
    () => choose(item, { q: 'What level of turbulence triggers a required PIREP solicitation?', right: 'Moderate or greater',
      wrong: ['Any turbulence at all, even light chop', 'Only extreme turbulence', 'Turbulence never triggers a solicitation'] }, rng),
    () => choose(item, { q: 'Besides hazards, pilots are encouraged to volunteer PIREPs about:', right: 'Cloud bases/tops, flight visibility, winds and temperature aloft, even in good weather',
      wrong: ['Nothing; PIREPs are only for emergencies', 'Only fuel prices at the destination', 'Only runway conditions'] }, rng)
  ])()
};

const ADVISORIES = {
  'sigmet': (item, rng) => pick(rng, [
    () => choose(item, { q: 'A SIGMET is intended for:', right: 'All categories of aircraft',
      wrong: ['Only VFR aircraft', 'Only light aircraft', 'Only airline aircraft'] }, rng),
    () => choose(item, { q: 'How long is a typical (non-tropical-cyclone, non-volcanic-ash) SIGMET valid?', right: '4 hours',
      wrong: ['30 minutes', '12 hours', 'Until the next scheduled briefing'] }, rng),
    () => choose(item, { q: 'SIGMET letter designators run from November through Yankee, excluding which two letters?', right: 'Sierra and Tango',
      wrong: ['Alpha and Bravo', 'X-ray and Zulu', 'Papa and Quebec'] }, rng),
    () => choose(item, { q: 'Which of these would trigger a SIGMET (not an AIRMET)?', right: 'Severe icing not associated with thunderstorms',
      wrong: ['Moderate turbulence', 'Sustained surface winds of 30 knots', 'Ceilings below 1,000 ft over half the area'] }, rng)
  ])(),
  'airmet-sierra': (item, rng) => pick(rng, [
    () => choose(item, { q: 'AIRMET Sierra covers:', right: 'IFR conditions and/or extensive mountain obscuration',
      wrong: ['Moderate icing and freezing levels', 'Moderate turbulence and strong surface wind', 'Severe thunderstorms'] }, rng),
    () => choose(item, { q: 'Which letter AIRMET would you check for widespread low ceilings and poor visibility?', right: 'Sierra',
      wrong: ['Tango', 'Zulu', 'A Convective SIGMET'] }, rng)
  ])(),
  'airmet-tango': (item, rng) => pick(rng, [
    () => choose(item, { q: 'AIRMET Tango covers:', right: 'Moderate turbulence, sustained surface winds \u226530 kt, and/or low-level wind shear',
      wrong: ['Moderate icing and freezing levels', 'IFR conditions and mountain obscuration', 'Severe or extreme turbulence not near thunderstorms'] }, rng),
    () => choose(item, { q: 'Sustained surface winds of 30 knots or greater are forecast in which AIRMET?', right: 'Tango',
      wrong: ['Sierra', 'Zulu', 'None - this always needs a SIGMET'] }, rng)
  ])(),
  'airmet-zulu': (item, rng) => pick(rng, [
    () => choose(item, { q: 'AIRMET Zulu covers:', right: 'Moderate icing and freezing level heights',
      wrong: ['IFR conditions and mountain obscuration', 'Moderate turbulence and strong surface wind', 'Severe thunderstorms'] }, rng),
    () => choose(item, { q: 'Which AIRMET would list the freezing level?', right: 'Zulu',
      wrong: ['Sierra', 'Tango', 'A Convective SIGMET'] }, rng)
  ])(),
  'airmet-schedule': (item, rng) => pick(rng, [
    () => choose(item, { q: 'Over the contiguous U.S., AIRMETs are issued:', right: 'On a schedule, every 6 hours, with unscheduled updates as needed',
      wrong: ['Only once a day', 'Only when requested by a pilot', 'Every 15 minutes, like a Convective SIGMET'] }, rng),
    () => choose(item, { q: 'AIRMETs are intended especially for:', right: 'All pilots, but especially VFR pilots and operators of sensitive (light) aircraft',
      wrong: ['Only airline jets above FL250', 'Only military aircraft', 'Only aircraft without weather radar'] }, rng),
    () => choose(item, { q: 'Compared with a SIGMET, an AIRMET covers hazards that are:', right: 'Less severe, but still significant',
      wrong: ['More severe in every case', 'Identical in severity, just a different name', 'Only relevant on the ground'] }, rng)
  ])(),
  'convective-sigmet': (item, rng) => pick(rng, [
    () => choose(item, { q: 'A Convective SIGMET for a severe thunderstorm can be triggered by surface winds of:', right: '50 knots or greater',
      wrong: ['20 knots or greater', '30 knots or greater', '10 knots or greater'] }, rng),
    () => choose(item, { q: 'What hail size at the surface can trigger a Convective SIGMET?', right: '3/4 inch in diameter or greater',
      wrong: ['Any hail at all, regardless of size', 'Only golf-ball size or larger', 'Hail is never a trigger'] }, rng),
    () => choose(item, { q: 'A Convective SIGMET implies which of these automatically?', right: 'Severe or greater turbulence, severe icing, and low-level wind shear',
      wrong: ['Clear air turbulence only', 'Nothing beyond the thunderstorm itself', 'Only icing, never turbulence'] }, rng),
    () => choose(item, { q: 'Convective SIGMETs are issued:', right: 'Hourly at H+55, for the western, central and eastern U.S.',
      wrong: ['Once a day for the whole country', 'Only for Alaska and Hawaii', 'Only when requested by ATC'] }, rng)
  ])()
};

const WINDSALOFT = {
  'windsaloft-format': (item, rng) => pick(rng, [
    () => choose(item, { q: 'In the winds aloft code DDff+TT, "ff" is:', right: 'Wind speed in knots',
      wrong: ['Wind direction in tens of degrees', 'Flight level', 'Forecast valid time'] }, rng),
    () => choose(item, { q: 'Decode 2018+00 (at 9,000 ft):', right: 'Wind from 200\u00b0 true at 18 kt, temperature 0\u00b0C',
      wrong: ['Wind from 20\u00b0 at 180 kt, temperature 0\u00b0C', 'Wind from 200\u00b0 at 18 kt, temperature 20\u00b0C', 'Wind calm, temperature 18\u00b0C'] }, rng),
    () => choose(item, { q: 'Wind direction in the FB winds aloft forecast is referenced to:', right: 'True north',
      wrong: ['Magnetic north', 'The nearest runway heading', 'Grid north only'] }, rng)
  ])(),
  'windsaloft-calm': (item, rng) => pick(rng, [
    () => choose(item, { q: 'A coded group of 9900 in the winds aloft forecast means:', right: 'Light and variable wind (or under 5 kt)',
      wrong: ['Wind from 99\u00b0 at 0 kt exactly', 'No forecast is available', 'Wind from 90\u00b0 at 90 kt'] }, rng),
    () => choose(item, { q: '9900+10 decodes as:', right: 'Light and variable wind, temperature +10\u00b0C',
      wrong: ['Wind 99\u00b0 at 0 kt, temperature +10\u00b0C', 'Wind 90\u00b0 at 10 kt', 'A missing forecast'] }, rng)
  ])(),
  'windsaloft-highspeed': (item, rng) => pick(rng, [
    () => choose(item, { q: 'A forecast of 250\u00b0 at 145 kt is encoded as:', right: '7545',
      wrong: ['2545', '2514', '7514'] }, rng),
    () => choose(item, { q: 'To encode a wind speed between 100 and 199 kt, you:', right: 'Add 50 to the direction code and subtract 100 from the speed',
      wrong: ['Subtract 50 from the direction code and add 100 to the speed', 'Add 100 to both direction and speed', 'Leave the code unchanged above 100 kt'] }, rng),
    () => choose(item, { q: 'Decoding 7545: the speed is:', right: '145 kt (45 + 100)',
      wrong: ['45 kt', '75 kt', '245 kt'] }, rng)
  ])(),
  'windsaloft-200plus': (item, rng) => pick(rng, [
    () => choose(item, { q: '7799 decodes as:', right: '270\u00b0 at 199 kt or greater',
      wrong: ['77\u00b0 at 99 kt', '270\u00b0 at 99 kt exactly', 'A missing forecast'] }, rng),
    () => choose(item, { q: 'How is a forecast wind of 215 knots coded?', right: 'The same as any wind 200 kt or greater: speed shown as 99 (199 kt)',
      wrong: ['As a six-digit group with the exact speed, 215', 'It cannot be forecast at all', 'As 9900'] }, rng)
  ])(),
  'windsaloft-temp': (item, rng) => pick(rng, [
    () => choose(item, { q: 'Above 24,000 ft, the temperature\u2019s minus sign is:', right: 'Omitted, because temperatures there are always negative',
      wrong: ['Always shown as a double minus', 'Replaced by a plus sign', 'Impossible to determine'] }, rng),
    () => choose(item, { q: '247242 at 30,000 ft decodes to a temperature of:', right: '\u221242\u00b0C',
      wrong: ['+42\u00b0C', '\u221224\u00b0C', '0\u00b0C'] }, rng),
    () => choose(item, { q: 'Below 24,000 ft, the temperature\u2019s sign is:', right: 'Always printed (+ or \u2212)',
      wrong: ['Never printed', 'Only printed if negative', 'Only printed above 18,000 ft'] }, rng)
  ])(),
  'windsaloft-noforecast': (item, rng) => pick(rng, [
    () => choose(item, { q: 'Wind forecasts are omitted for altitudes within how many feet of a location\u2019s elevation?', right: '1,500 ft',
      wrong: ['500 ft', '5,000 ft', 'Wind is always forecast at every level'] }, rng),
    () => choose(item, { q: 'Temperature forecasts are omitted for altitudes within how many feet of elevation?', right: '2,500 ft',
      wrong: ['500 ft', '1,000 ft', 'Temperature is never omitted'] }, rng)
  ])()
};

const SURFACE = {
  'surface-fronts': (item, rng) => pick(rng, [
    () => choose(item, { q: 'On a surface analysis chart, a cold front is drawn as:', right: 'A blue line with triangular pips',
      wrong: ['A red line with half-circles', 'A purple line with both symbols', 'A plain black dashed line'] }, rng),
    () => choose(item, { q: 'A warm front is drawn as:', right: 'A red line with rounded half-circles',
      wrong: ['A blue line with triangles', 'A purple line', 'A green dotted line'] }, rng),
    () => choose(item, { q: 'An occluded front\u2019s symbol is:', right: 'Purple, with both pips and half-circles on the same side',
      wrong: ['Blue only', 'Red only', 'Alternating pips and half-circles on opposite sides'] }, rng),
    () => choose(item, { q: 'A stationary front alternates pips and half-circles:', right: 'On opposite sides of the line',
      wrong: ['On the same side of the line', 'It uses no symbols at all', 'Only at its endpoints'] }, rng)
  ])(),
  'surface-pressure': (item, rng) => pick(rng, [
    () => choose(item, { q: 'On a surface analysis chart, closely spaced isobars indicate:', right: 'A strong pressure gradient and generally stronger wind',
      wrong: ['Calm, light wind', 'No useful information', 'An approaching occluded front only'] }, rng),
    () => choose(item, { q: 'A low-pressure center is labeled:', right: 'L',
      wrong: ['H', 'X', 'LP'] }, rng)
  ])()
};

const PROGCHART = {
  'progchart-purpose': (item, rng) => pick(rng, [
    () => choose(item, { q: 'A prog chart shows weather features:', right: 'At specific future valid times, as separate snapshots',
      wrong: ['Exactly as they are right now', 'Only as they were 24 hours ago', 'Averaged over the whole week'] }, rng),
    () => choose(item, { q: 'Typical surface prog forecast times are:', right: '12, 24, 36 and 48 hours ahead',
      wrong: ['1, 2, 3 and 4 minutes ahead', 'Only 1 week ahead', 'Only the current hour'] }, rng)
  ])(),
  'progchart-panels': (item, rng) => pick(rng, [
    () => choose(item, { q: 'A standard surface prog is usually shown as:', right: 'Two panels: pressure/fronts, and significant weather, for the same valid time',
      wrong: ['A single panel with no pressure information', 'Four unrelated panels for four different days', 'Only a satellite image'] }, rng),
    () => choose(item, { q: 'The pressure/fronts panel of a prog chart mainly tells you:', right: 'Where the systems will be',
      wrong: ['What precipitation type is expected', 'Whether conditions are IFR or VFR', 'The exact freezing level'] }, rng)
  ])(),
  'progchart-ifr': (item, rng) => pick(rng, [
    () => choose(item, { q: 'On the significant weather panel, a hatched area usually marks:', right: 'Forecast IFR conditions (ceiling <1,000 ft and/or vis <3 SM)',
      wrong: ['An area of calm wind', 'A no-fly zone', 'An area with no weather data at all'] }, rng),
    () => choose(item, { q: 'Smooth outlined or shaded regions on the sig-wx panel usually mark:', right: 'Areas of expected precipitation',
      wrong: ['IFR conditions only', 'Military operating areas', 'Radar coverage gaps'] }, rng)
  ])()
};

const GFA = {
  'gfa-overview': (item, rng) => pick(rng, [
    () => choose(item, { q: 'The GFA replaced which older product over the contiguous U.S.?', right: 'The text Area Forecast (FA)',
      wrong: ['The METAR', 'The TAF', 'The surface analysis chart'] }, rng),
    () => choose(item, { q: 'The GFA covers altitudes from:', right: 'The surface up to FL480',
      wrong: ['Only the surface up to 10,000 ft', 'Only FL180 and above', 'Only a single fixed cruising altitude'] }, rng),
    () => choose(item, { q: 'Where do you find the GFA?', right: 'aviationweather.gov',
      wrong: ['Only inside a paper Chart Supplement', 'Only by calling a Flight Service briefer', 'Only on a sectional chart'] }, rng)
  ])(),
  'gfa-layers': (item, rng) => pick(rng, [
    () => choose(item, { q: 'Which GFA products require choosing an altitude?', right: 'Winds, turbulence and icing',
      wrong: ['Ceiling & visibility, clouds and precipitation', 'None - every GFA layer is altitude-independent', 'Only clouds'] }, rng),
    () => choose(item, { q: 'The GFA can overlay observation data such as:', right: 'METARs and PIREPs',
      wrong: ['Only hand-drawn sketches', 'Nothing; the GFA is forecast-only', 'Only NOTAMs'] }, rng)
  ])()
};

export function makePrompt(itemId, rng) {
  const item = BY_ID.get(itemId);
  if (!item) throw new Error('unknown item ' + itemId);
  if (item.group === 'pirep') return PIREP[itemId](item, rng);
  if (item.group === 'advisories') return ADVISORIES[itemId](item, rng);
  if (item.group === 'windsaloft') return WINDSALOFT[itemId](item, rng);
  if (item.group === 'surface') return SURFACE[itemId](item, rng);
  if (item.group === 'progchart') return PROGCHART[itemId](item, rng);
  return GFA[itemId](item, rng);
}

// Guess before the lesson (docs/COURSE-API.md "pretest"): one ungraded question before these intros.
export const PRETESTS = {
  'windsaloft-200plus': { question: 'Take a guess: can a winds-aloft forecast ever print a speed over 199 knots?', options: ['Yes, any number', 'No - it is capped at 199', 'Only above 50,000 ft', 'Only for hurricanes'], answer: 1 },
  'convective-sigmet': { question: 'Take a guess: does a Convective SIGMET cover Alaska and Hawaii too?', options: ['Yes, all three regions', 'No - only the contiguous 48 states', 'Only Hawaii', 'Only Alaska'], answer: 1 }
};

const GROUP_IDS = ['pirep', 'advisories', 'windsaloft', 'surface', 'progchart', 'gfa'];
const POOLS = Object.fromEntries(GROUP_IDS.map((g) => [g, ITEMS.filter((i) => i.group === g).map((i) => i.id)]));

export const course = {
  id: 'wxcharts',
  kind: 'visual',
  title: 'Weather charts & advisories',
  summary: 'Reading PIREPs, telling AIRMET Sierra/Tango/Zulu apart from SIGMETs and Convective SIGMETs, decoding the winds-aloft (FB) text forecast, surface analysis chart symbols, prog chart basics, and the Graphical Forecast Aid (GFA) at aviationweather.gov. Pairs with the weather course (METAR/TAF/VFR minimums) and weatherhazards (hazard mechanics); this course is about the chart/advisory products themselves.',
  items: ITEMS,
  pools: { ...POOLS, all: ITEMS.map((i) => i.id) },
  startSet: { pirep: 2, advisories: 2, windsaloft: 2, surface: 1, progchart: 1, gfa: 1 },
  levels: [
    { id: 'pirep', title: 'PIREPs', pool: 'pirep', single: true, make: (ctx) => makePrompt(ctx.pick('pirep').id, ctx.rng) },
    { id: 'advisories', title: 'AIRMET / SIGMET / Convective SIGMET', pool: 'advisories', single: true, make: (ctx) => makePrompt(ctx.pick('advisories').id, ctx.rng) },
    { id: 'windsaloft', title: 'Winds aloft coding', pool: 'windsaloft', single: true, make: (ctx) => makePrompt(ctx.pick('windsaloft').id, ctx.rng) },
    { id: 'surface', title: 'Surface analysis chart', pool: 'surface', single: true, make: (ctx) => makePrompt(ctx.pick('surface').id, ctx.rng) },
    { id: 'progchart', title: 'Prog charts', pool: 'progchart', single: true, make: (ctx) => makePrompt(ctx.pick('progchart').id, ctx.rng) },
    { id: 'gfa', title: 'The Graphical Forecast Aid (GFA)', pool: 'gfa', single: true, make: (ctx) => makePrompt(ctx.pick('gfa').id, ctx.rng) }
  ],
  autoLevel(cards, rng) { return this.levels[Math.floor(rng() * this.levels.length)]; },
  itemById: (id) => BY_ID.get(id) || null,
  gridLabel: (item) => ({ big: item.short, small: item.label }),
  intro(itemId) {
    const it = BY_ID.get(itemId);
    const base = { title: it.title, text: it.text, scene: it.scene, answer: it.label };
    if (PRETESTS[it.id]) base.pretest = PRETESTS[it.id];
    return base;
  },
  renderScene(container, scene, { size = 280, thumb = false } = {}) {
    container.innerHTML = '';
    if (!scene) return;
    container.innerHTML = sceneHtml(scene, thumb ? Math.min(size, 140) : Math.round(size * 1.15));
  },
  keysLine: 'Choices: 1-4 \u00b7 ?: show the answer \u00b7 Esc: pause',
  sources: [
    { title: 'Aviation Weather Handbook, FAA-H-8083-28B: Chapter 24 Aircraft Observations and Reports (PIREP format), Chapter 25 Analysis Charts (surface analysis fronts/pressure symbols), Chapter 26 Advisories (SIGMET/AIRMET/Convective SIGMET), Chapter 27 Forecasts (FB winds and temperatures aloft coding, prog charts)', url: 'https://www.faa.gov/sites/faa.gov/files/FAA-H-8083-28B.pdf' },
    { title: 'Aeronautical Information Manual, Chapter 7 Safety of Flight, Section 1 Meteorology (7-1-6 through 7-1-9 inflight advisories; 7-1-18 through 7-1-21 PIREPs)', url: 'https://www.faa.gov/air_traffic/publications/atpubs/aim_html/chap7_section_1.html' },
    { title: 'Aviation Weather Center: Graphical Forecast Aid (GFA) and prog chart help pages', url: 'https://aviationweather.gov/gfa/help?page=tutorial/' }
  ]
};

export default course;
