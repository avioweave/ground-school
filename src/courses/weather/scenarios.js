// Weather scenarios: a report or a forecast plus a decision that needs several
// of the course's facts at once. Backed by the item texts and their sources:
// AC 00-45H (METAR codes, ceiling), PHAK FAA-H-8083-25C chapter 12 (dew point
// spread, fronts), AIM chapter 7 (thunderstorm avoidance: at least 20 NM from a
// severe storm, never under the anvil) and 14 CFR 91.155 (1,000 ft and 3 SM).
// Station XMLB is fictional. Nothing here is unverified.
const report = (line) => ({ report: { lines: [line], hl: [], title: 'METAR' } });
export const SCENARIOS = [
  { id: 'low-ceiling', items: ['v-basic', 'm-ceil', 'v-metar'], scene: report('XMLB 251753Z 00000KT 5SM BR BKN008 OVC015 14/12 A3001'),
    q: 'This is the METAR at a Class D airport where you want to land VFR, with no special clearance. Can you?',
    right: 'No: the ceiling is 800 ft, below 1,000 ft', wrong: ['Yes: the visibility is 5 SM', 'Yes: a broken layer is not a ceiling', 'No: the visibility is below 3 SM'],
    why: 'BKN008 is an 800 ft ceiling; landing VFR at a Class D airport needs 1,000 ft and 3 SM (14 CFR 91.155).' },
  { id: 'evening-fog', items: ['spread', 'm-temp'], scene: report('XMLB 252253Z 00000KT 10SM CLR 12/11 A3001'),
    q: 'Evening, calm wind, and the air is cooling. You plan a local flight and to come back after dark. What is the biggest worry?',
    right: 'Fog or low clouds forming before you return', wrong: ['Thunderstorms building overhead', 'Strong, gusty winds', 'Clear-air turbulence'],
    why: 'A 1°C spread in cooling evening air makes fog or low clouds likely; be back early or plan elsewhere.' },
  { id: 'squall-line', items: ['c-cumulonimbus', 'f-cold'],
    q: 'A cold front lies across your route with a line of towering clouds topped by anvils. How do you plan the flight?',
    right: 'Stay at least 20 NM from the severe storms, or wait', wrong: ['Fly under the anvil, where it is smooth', 'Slip between two storms 5 miles apart', 'Fly through the lightest-looking part'],
    why: 'Cumulonimbus along a cold front bring hail and severe turbulence; stay 20 NM from severe ones (AIM chapter 7).' }
];
