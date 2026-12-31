// ATC services: VFR flight following (radar traffic advisories, workload
// permitting), transponder/squawk codes (1200 VFR; 7500/7600/7700
// emergency codes), ADS-B Out requirements (where required, per 14 CFR
// 91.225), and basic clearance/instruction readback (14 CFR 91.123,
// AIM 4-4-7). Sourced from the current AIM Chapter 4 (Air Traffic
// Control) paragraphs 4-1-15, 4-1-18, 4-1-20, 4-4-7, AIM Chapter 6
// (Emergency Procedures) paragraphs 6-2-2, 6-3-4, 6-4-2, and 14 CFR
// 91.215 and 91.225 (fetched live from faa.gov and ecfr.gov,
// 2026-12-31; see `sources` below). A study aid, not legal advice:
// always check the current AIM/CFR text.

import { sceneHtml } from './draw.js';

const shuffle = (rng, list) => { const a = list.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const uniq = (a) => [...new Set(a)];

// ---------------- facts (unit-tested; current AIM / 14 CFR text) ----------------
/** 14 CFR 91.225(d): airspace where ADS-B Out is required below 18,000 ft MSL (summarized, current rule). */
export const ADSB_REQUIRED_AREAS = [
  'Class B and Class C airspace areas',
  'Above the ceiling and within the lateral boundaries of Class B or C airspace, up to 10,000 ft MSL',
  'Class A airspace',
  'Within 30 NM of a Class B primary airport (the "Mode C veil"), surface up to 10,000 ft MSL',
  'Class E airspace at and above 10,000 ft MSL over the 48 contiguous states and DC, excluding airspace at and below 2,500 ft AGL'
];
/** Special-purpose squawk codes (AIM 6-2-2, 6-3-4, 6-4-2). */
export const SQUAWK_CODES = { vfr: '1200', hijack: '7500', lostcomm: '7600', emergency: '7700' };
/** RAIM minimum satellites (AIM 1-1-17), reused here only for the clearance/ADS-B "how many sats" distractor-free facts; not used directly. */

// ---------------- items ----------------
const I = (id, short, label, group, title, text, answer, scene, miss, qs) => ({ id, short, label, group, title, text, answer, scene, miss, qs });

export const ITEMS = [
  // ---- VFR flight following ----
  I('ffwhat', 'FF', 'What flight following is', 'follow', 'VFR flight following: what it is',
    'Under AIM 4-1-15, Radar Traffic Information Service alerts a pilot to radar targets that may be close enough to their position or route to warrant attention. "Flight following" is this traffic-advisory service used by a VFR aircraft in radio contact with ATC; it is not the same as IFR separation.',
    'A radar traffic-advisory service: ATC points out other traffic observed on radar that may be close to your position or route',
    { view: 'cards', cards: [{ big: 'RADAR\nTARGETS', small: 'nearby\ntraffic' }, { big: 'ADVISORY\nONLY', small: 'not IFR\nseparation' }] },
    'AIM 4-1-15: flight following is a radar traffic-advisory service, not IFR separation.',
    [
      ['What does VFR "flight following" provide to a pilot, under AIM 4-1-15?', 'A radar traffic-advisory service: ATC points out traffic that may be close to your position or route', ['Guaranteed separation from all other traffic, as with IFR', 'An instrument approach clearance', 'A clearance into any airspace with no further action needed']],
      ['Is flight following the same thing as IFR radar separation?', 'No: it is a traffic-advisory service for VFR aircraft, not IFR separation', ['Yes, they provide identical guarantees', 'Yes, but only above 10,000 ft', 'No, flight following is only for military aircraft']]
    ]),
  I('ffrequest', 'REQ', 'Requesting flight following', 'follow', 'How to request flight following',
    'AIM 4-1-18 says a pilot requesting radar traffic information should give position, altitude, aircraft call sign, aircraft type, radar beacon code (if transponder equipped), and destination and/or route of flight, typically to the nearest approach control or center frequency.',
    'Give your position, altitude, call sign, aircraft type, transponder code (if equipped), and destination/route',
    { view: 'list', title: 'Requesting flight following', lines: ['Position', 'Altitude', 'Call sign & aircraft type', 'Transponder code (if equipped)', 'Destination / route of flight'] },
    'AIM 4-1-18: give position, altitude, call sign, type, code, and destination/route when requesting it.',
    [
      ['What should a VFR pilot state when requesting flight following, per AIM 4-1-18?', 'Position, altitude, call sign, aircraft type, transponder code (if equipped), and destination/route', ['Only the aircraft N-number', 'Only the destination airport', 'Fuel on board and number of souls, nothing else']]
    ]),
  I('ffworkload', 'WKL', 'Workload-permitting disclaimer', 'follow', 'Flight following is workload permitting',
    'AIM 4-1-15 states controllers possess complete discretion in providing traffic advisories: factors such as radar limitations, traffic volume, controller workload, and frequency congestion may prevent the service, and "the controller\'s reason against providing or continuing to provide the service...is not subject to question." AIM 4-1-18 likewise ties vectoring and sequencing for VFR aircraft to a workload-permitting basis.',
    'Workload permitting: controllers have complete discretion, and may decline or stop the service at any time without having to explain',
    { view: 'cards', cards: [{ big: 'CONTROLLER\nDISCRETION', small: 'complete,\nper AIM 4-1-15' }, { big: 'MAY STOP\nANY TIME', small: 'no reason\nowed' }] },
    'AIM 4-1-15: traffic advisories are entirely at the controller\'s discretion, workload permitting.',
    [
      ['A VFR pilot is receiving flight following when ATC says "radar service terminated, squawk VFR." Must ATC justify this?', 'No: AIM 4-1-15 gives controllers complete discretion over the service; no reason need be given', ['Yes, ATC must state a specific reason', 'No, but only if the pilot files a complaint first', 'This can never happen once the service starts']],
      ['Flight following traffic advisories and VFR radar vectoring are both provided on what basis, per the AIM?', 'Workload permitting', ['Guaranteed once requested, no exceptions', 'Only below 5,000 ft AGL', 'Only to aircraft on an IFR flight plan']]
    ]),
  I('ffseeavoid', 'SEE', 'Still see-and-avoid', 'follow', 'Flight following does not replace see-and-avoid',
    'AIM 4-1-15 states plainly that radar traffic information "is not intended to relieve the pilot of the responsibility for continual vigilance to see and avoid other aircraft."',
    'No: the pilot remains responsible for continual vigilance to see and avoid other traffic',
    { view: 'cards', cards: [{ big: 'ATC\nCALLS\nTRAFFIC', small: 'advisory\nonly' }, { big: 'PILOT\nSTILL\nSEES & AVOIDS', small: 'responsibility\nnever shifts' }] },
    'AIM 4-1-15: traffic advisories never relieve the pilot of the duty to see and avoid.',
    [
      ['Does receiving flight following relieve a VFR pilot of the responsibility to see and avoid other aircraft?', 'No: AIM 4-1-15 says it does not relieve that responsibility', ['Yes, ATC becomes fully responsible for separation', 'Yes, but only in Class B airspace', 'Only if the other traffic also has flight following']]
    ]),
  I('ffcancel', 'END', 'Ending flight following', 'follow', 'Ending flight following',
    'AIM 4-1-15 instructs that when VFR radar advisory service is no longer desired, the pilot should advise the controller before changing frequencies, then change the transponder code to 1200, if applicable (unless a different code was separately required).',
    'Advise the controller before changing frequencies, then squawk 1200 (if no other code is required)',
    { view: 'list', title: 'Ending flight following', lines: ['Tell the controller first', 'Then squawk 1200 (if applicable)', 'Then change frequency'] },
    'AIM 4-1-15: tell the controller, then squawk 1200 (if applicable), before changing frequency.',
    [
      ['A VFR pilot on flight following no longer wants the service. What should they do, per AIM 4-1-15?', 'Advise the controller before changing frequencies, then squawk 1200 if applicable', ['Simply change frequency without saying anything', 'Squawk 7600 to signal they are leaving', 'Nothing; the controller will always terminate it first']]
    ]),
  // ---- transponder / squawk codes ----
  I('sq1200', 'V', 'Squawk 1200: VFR', 'squawk', 'Code 1200: VFR, no code assigned',
    'AIM 4-1-20 says, unless otherwise instructed by an ATC facility, a VFR pilot should adjust the transponder/ADS-B to reply on Mode 3/A code 1200, regardless of altitude.',
    '1200',
    { view: 'squawk', digits: '1200', caption: 'VFR, no code\nassigned by ATC', hl: false },
    'AIM 4-1-20: squawk 1200 for VFR unless ATC assigns a different code, at any altitude.',
    [
      ['What transponder code should a VFR pilot squawk when no other code has been assigned by ATC?', '1200', ['7700', '7600', '0000']],
      ['Does the VFR code 1200 change with altitude?', 'No: AIM 4-1-20 says squawk 1200 regardless of altitude, unless ATC instructs otherwise', ['Yes, 1200 only applies below 10,000 ft', 'Yes, above 18,000 ft it becomes 7000', 'No, but only below 3,000 ft AGL']]
    ]),
  I('sq7500', 'HJK', 'Squawk 7500: hijack', 'squawk', 'Code 7500: unlawful interference (hijack)',
    'AIM 6-3-4 covers Code 7500: this code "will never be assigned by ATC without having received a pilot request for this code." Setting 7500 signals unlawful interference (hijacking). If a pilot cannot say so by radio, the AIM also recognizes the phrase "transponder seven five zero zero."',
    '7500 — unlawful interference (hijack)',
    { view: 'squawk', digits: '7500', caption: 'Unlawful\ninterference', hl: true },
    'AIM 6-3-4: 7500 signals unlawful interference (hijack); ATC never assigns it unaided.',
    [
      ['What does squawking 7500 signal to ATC, per AIM 6-3-4?', 'Unlawful interference (hijacking)', ['A general emergency', 'Lost two-way radio communication', 'A request for flight following']],
      ['Under AIM 6-3-4, will ATC ever assign code 7500 to a pilot on its own initiative?', 'No: ATC will not assign it without the pilot first requesting/reporting that code', ['Yes, ATC assigns it routinely to any aircraft', 'Yes, whenever a radio failure is suspected', 'Yes, to every aircraft entering Class B airspace']]
    ]),
  I('sq7600', 'NRD', 'Squawk 7600: lost comm', 'squawk', 'Code 7600: two-way radio communications failure',
    'AIM 6-4-2 says a pilot who experiences two-way radio communications failure should adjust the transponder to code 7600.',
    '7600 — two-way radio communications failure',
    { view: 'squawk', digits: '7600', caption: 'Lost two-way\nradio comms', hl: true },
    'AIM 6-4-2: squawk 7600 for a two-way radio communications failure.',
    [
      ['A pilot loses the ability to transmit and receive on the radio. What transponder code should be set, per AIM 6-4-2?', '7600', ['7700', '7500', '1200']],
      ['What does code 7600 tell ATC?', 'The aircraft has a two-way radio communications failure', ['The aircraft has an unlawful-interference situation', 'The aircraft is requesting flight following', 'The aircraft is a military flight']]
    ]),
  I('sq7700', 'EMG', 'Squawk 7700: emergency', 'squawk', 'Code 7700: general emergency',
    'AIM 6-2-2 instructs a pilot in a distress or urgency condition to squawk code 7700, which normally triggers an alarm or special indicator at all radar control positions where the code is displayed.',
    '7700 — general emergency (distress or urgency)',
    { view: 'squawk', digits: '7700', caption: 'General\nemergency', hl: true },
    'AIM 6-2-2: squawk 7700 for a distress or urgency condition; it alerts every radar position.',
    [
      ['What transponder code signals a general emergency (distress or urgency), per AIM 6-2-2?', '7700', ['7600', '7500', '1200']],
      ['What normally happens at ATC radar facilities when 7700 is set, per AIM 6-2-2?', 'It normally triggers an alarm or special indicator at every radar control position', ['Nothing happens until the pilot also calls on the radio', 'The transponder is automatically disabled', 'It only alerts military radar']]
    ]),
  I('sqtransit', 'AVO', 'Avoid passing through emergency codes', 'squawk', 'Avoid passing through 7500/7600/7700 when changing codes',
    'AIM 4-1-20 warns pilots to avoid inadvertently selecting codes 7500, 7600, or 7700 while changing from one assigned code to another, since those codes (and the discrete codes in the 7600-7677 and 7700-7777 ranges) trigger special indications at automated facilities.',
    'Dial around them: select an intermediate code so the transponder never briefly shows 7500, 7600, or 7700',
    { view: 'list', title: 'Changing codes safely', lines: ['Going 2700 to 7200?', 'Do not pass through 7700', 'Select an intermediate code first', '(e.g. 2200, then 7200)'] },
    'AIM 4-1-20: avoid dialing through 7500/7600/7700 when changing to a new assigned code.',
    [
      ['Why should a pilot avoid rolling the transponder dial straight through 7700 when changing from one assigned code to another?', 'AIM 4-1-20: passing through 7700 (or 7500/7600) can trigger a false alarm at ATC facilities', ['It would damage the transponder', 'It is not actually a concern; any path between codes is fine', 'Codes must always be entered one digit at a time regardless of path']]
    ]),
  I('sqident', 'IDT', 'Press IDENT only when asked', 'squawk', 'Press IDENT only when ATC asks',
    'AIM 4-1-20 phraseology shows ATC requests IDENT by name ("squawk ident," "ident") to positively confirm the target on the scope; a pilot should press IDENT only when requested, not on their own initiative.',
    'Press IDENT only when ATC specifically requests it',
    { view: 'cards', cards: [{ big: 'ATC SAYS\n"IDENT"', small: 'confirms the\ntarget' }, { big: 'PILOT\nPRESSES\nIDENT', small: 'only then' }] },
    'AIM 4-1-20: press IDENT only when ATC requests it, to confirm the correct target.',
    [
      ['When should a pilot press the transponder\'s IDENT button, per AIM 4-1-20 phraseology?', 'Only when ATC specifically requests it', ['At any time the pilot feels like it', 'Only during an emergency', 'Once per flight, as a habit']]
    ]),
  // ---- ADS-B Out requirements ----
  I('adsbwhat', 'WHT', 'What ADS-B Out does', 'adsb', 'What ADS-B Out broadcasts',
    'Automatic Dependent Surveillance-Broadcast (ADS-B) Out equipment broadcasts an aircraft\'s GPS-derived position, altitude, velocity, and identification so ATC and other suitably equipped aircraft can track it, as covered by 14 CFR 91.225 and 91.227.',
    'The aircraft\'s GPS-derived position, altitude, velocity, and identification, broadcast automatically',
    { view: 'cards', cards: [{ big: 'GPS\nPOSITION', small: 'own-ship\nderived' }, { big: 'BROADCAST\nAUTOMATIC', small: 'to ATC &\nother aircraft' }] },
    '91.225/91.227: ADS-B Out broadcasts GPS-derived position, altitude, velocity, and ID automatically.',
    [
      ['What does ADS-B Out equipment broadcast about an aircraft, per 14 CFR 91.225/91.227?', 'Its GPS-derived position, altitude, velocity, and identification', ['Only the pilot\'s name', 'Only the fuel remaining', 'Nothing unless ATC interrogates it, like a Mode A transponder']]
    ]),
  I('adsbwhere', 'WHR', 'Where ADS-B Out is required', 'adsb', 'Where ADS-B Out is required',
    'Under 14 CFR 91.225, ADS-B Out is required (unless ATC authorizes otherwise) in Class A airspace; Class B and Class C airspace; above the B/C shelf up to 10,000 ft MSL; within 30 NM of certain Class B primary airports, surface to 10,000 ft MSL; and in Class E at/above 10,000 ft MSL over the 48 states and DC, excluding at/below 2,500 ft AGL.',
    'Class A, B, and C airspace; above the B/C shelf up to 10,000 ft MSL; within 30 NM of certain Class B airports; and Class E at/above 10,000 ft MSL (excluding at/below 2,500 ft AGL)',
    { view: 'list', title: '91.225(d): ADS-B Out required in', lines: ['Class A, B, C airspace', 'Above B/C shelf to 10,000 ft MSL', 'Within 30 NM of some Class B fields', 'Class E at/above 10,000 ft MSL', '(except at/below 2,500 ft AGL)'] },
    '91.225(d): ADS-B Out is required in Class A/B/C, the 30 NM Mode C veil, and Class E >= 10,000 ft MSL.',
    [
      ['A VFR pilot plans to fly within 30 nautical miles of a major Class B airport, below 10,000 ft MSL. Is ADS-B Out required there, per 91.225?', 'Yes: that 30 NM "Mode C veil" area requires ADS-B Out from the surface up to 10,000 ft MSL', ['No, ADS-B is only required inside Class B itself', 'No, ADS-B is never required for VFR aircraft', 'Yes, but only above 10,000 ft MSL']],
      ['Is ADS-B Out required to fly in Class E airspace at 8,000 ft MSL over typical terrain, away from any Class B/C shelf?', 'No: Class E ADS-B Out is required only at or above 10,000 ft MSL (excluding at/below 2,500 ft AGL)', ['Yes, all Class E airspace requires it', 'Yes, but only at night', 'No, Class E never requires ADS-B Out at any altitude']]
    ]),
  I('adsbexempt', 'EXM', 'Aircraft without an electrical system', 'adsb', 'Exception: aircraft never certificated with an engine-driven electrical system',
    'Under 91.225(e), an aircraft that was not originally certificated with an engine-driven electrical system (and has not since been fitted with one), including balloons and gliders, may operate without ADS-B Out in the 30 NM Mode C veil area, as long as that flight stays outside Class B or C airspace and below the Class B/C shelf (or 10,000 ft MSL, whichever is lower).',
    'No engine-driven electrical system ever certificated (or later fitted) — e.g. many balloons and gliders',
    { view: 'cards', cards: [{ big: 'NO ENGINE-\nDRIVEN\nELECTRICAL', small: 'e.g. some\nballoons,\ngliders' }, { big: 'EXEMPT\nIN THE\n30 NM AREA', small: 'stay clear of\nB/C shelf' }] },
    '91.225(e): aircraft never certificated with an engine-driven electrical system are exempt in the 30 NM area.',
    [
      ['Which kind of aircraft gets a limited exception from the ADS-B Out requirement in the 30 NM Class B "Mode C veil" area, under 91.225(e)?', 'One never certificated with an engine-driven electrical system (e.g. many gliders, balloons)', ['Any aircraft flown by a student pilot', 'Any aircraft manufactured before 1980', 'Any aircraft operating at night']]
    ]),
  I('adsbtransmit', 'TRX', 'Operate ADS-B Out in transmit mode', 'adsb', 'ADS-B Out: operate in transmit mode at all times',
    'Under 91.225(f), a person operating an aircraft equipped with ADS-B Out must operate it in the transmit mode at all times, except for narrow exceptions (an FAA-authorized sensitive government mission, or when otherwise directed by ATC because transmitting would jeopardize safe ATC functions).',
    'In transmit mode at all times, with only narrow FAA/ATC exceptions',
    { view: 'cards', cards: [{ big: 'ADS-B OUT\nINSTALLED', small: 'and\noperable' }, { big: 'TRANSMIT\nALWAYS', small: 'narrow\nexceptions\nonly' }] },
    '91.225(f): equipped ADS-B Out must run in transmit mode at all times, with only narrow exceptions.',
    [
      ['If an aircraft has operable ADS-B Out equipment installed, when must it be operated in transmit mode, per 91.225(f)?', 'At all times, except for narrow FAA- or ATC-authorized exceptions', ['Only inside Class B or C airspace', 'Only when the pilot requests flight following', 'Only above 10,000 ft MSL']]
    ]),
  // ---- clearance / instruction readback ----
  I('rbwhat', 'RB', 'What must be read back', 'readback', 'What to read back',
    'AIM 4-4-7b says pilots of airborne aircraft should read back those parts of ATC clearances and instructions containing altitude assignments, vectors, or runway assignments, as a means of mutual verification between pilot and controller.',
    'Altitude assignments, vectors (headings), and runway assignments',
    { view: 'list', title: 'AIM 4-4-7b: read back', lines: ['Altitude assignments', 'Vectors (headings)', 'Runway assignments'] },
    'AIM 4-4-7b: read back altitude assignments, vectors, and runway assignments.',
    [
      ['Per AIM 4-4-7, which three kinds of items should a pilot read back as a double check?', 'Altitude assignments, vectors, and runway assignments', ['Only the current temperature', 'Only traffic advisories', 'Only the airport\'s Unicom frequency']]
    ]),
  I('rbcallsign', 'CS', 'Include your call sign', 'readback', 'Include the call sign in every readback',
    'AIM 4-4-7b(1) says to include the aircraft identification in all readbacks and acknowledgments, so the controller can confirm which aircraft received the clearance or instruction — especially important with similar call signs on frequency.',
    'Include the aircraft\'s call sign in every readback',
    { view: 'cards', cards: [{ big: 'EVERY\nREADBACK', small: 'altitude,\nvector,\nrunway' }, { big: 'PLUS YOUR\nCALL SIGN', small: 'confirms\nwho it\nwas for' }] },
    'AIM 4-4-7b(1): include the aircraft call sign in every readback and acknowledgment.',
    [
      ['Why does AIM 4-4-7b(1) say to always include the call sign in a readback?', 'So the controller can confirm which specific aircraft received that clearance or instruction', ['Because it is required for radio licensing, not safety', 'It is only needed overseas', 'It replaces the need to read back any numbers']]
    ]),
  I('rborder', 'ORD', 'Read back in the same order', 'readback', 'Read back in the order given',
    'AIM 4-4-7b(2) says to read back altitudes, altitude restrictions, and vectors in the same sequence as they were given in the clearance or instruction.',
    'In the same sequence they were given',
    { view: 'cards', cards: [{ big: 'ATC\nGIVES\nORDER', small: 'altitude,\nthen heading...' }, { big: 'READ\nBACK SAME\nORDER', small: 'no\nreordering' }] },
    'AIM 4-4-7b(2): read altitudes, restrictions, and vectors back in the same order given.',
    [
      ['In what order should a pilot read back altitudes, altitude restrictions, and vectors, per AIM 4-4-7b(2)?', 'In the same sequence as given in the clearance or instruction', ['In whatever order is most convenient for the pilot', 'Always altitude first, regardless of how it was given', 'Reversed from how ATC gave them']]
    ]),
  I('rbuncertain', 'UNC', 'If uncertain, ask at once', 'readback', 'If uncertain, ask ATC immediately',
    'Under 14 CFR 91.123(a), each pilot-in-command who is uncertain of an ATC clearance or instruction shall immediately request clarification from ATC. Never read back a guess to fill a gap.',
    'Immediately request clarification from ATC (14 CFR 91.123(a)) — never guess',
    { view: 'cards', cards: [{ big: 'UNSURE\nWHAT WAS\nSAID', small: 'missed part\nof it' }, { big: 'ASK AT\nONCE', small: '91.123(a):\nimmediately' }] },
    '91.123(a): a pilot uncertain of a clearance must ask ATC for clarification immediately.',
    [
      ['A pilot only catches part of an ATC instruction over the radio. What does 14 CFR 91.123(a) require?', 'Immediately request clarification from ATC, rather than guessing', ['Read back what was heard and hope it was correct', 'Wait for the next transmission to clarify it', 'Ignore the missed part if it seemed unimportant']]
    ]),
  I('rbtaxi', 'TAX', 'Runway assignment on taxi/landing', 'readback', 'Initial readback of a taxi, departure, or landing clearance',
    'AIM 4-4-7b(4) says the initial readback of a taxi, departure, or landing clearance should include the runway assignment, including left, right, or center if applicable.',
    'Include the runway assignment (with left/right/center if applicable)',
    { view: 'list', title: 'AIM 4-4-7b(4): initial readback', lines: ['Taxi, departure, or landing', 'clearance:', 'include the runway,', 'with L/R/C if applicable'] },
    'AIM 4-4-7b(4): include the runway (with L/R/C) in the initial readback of taxi/departure/landing.',
    [
      ['ATC clears an aircraft to land on runway 27 Left. What must the initial readback include, per AIM 4-4-7b(4)?', 'The runway assignment, including "27 Left"', ['Only "roger"', 'Only the call sign, the runway is optional', 'The current wind, not the runway']]
    ])
];
const BY_ID = new Map(ITEMS.map((i) => [i.id, i]));

function choose(item, q, right, wrong, scene, rng, detail = item.miss) {
  const opts = shuffle(rng, uniq([right, ...wrong.filter((w) => w !== right)]).slice(0, 4));
  const ans = opts.indexOf(right);
  return {
    label: item.label, items: [item.id], question: q, hint: `Press 1-${opts.length}.`, scene: scene || item.scene,
    answer: { type: 'choose', options: opts.map((o) => ({ label: o })) }, text: right, solution: ans,
    check: (i) => ({ correct: Number(i) === ans, expected: right, detail })
  };
}

export function makePrompt(itemId, rng) {
  const item = BY_ID.get(itemId);
  if (!item) throw new Error('unknown item ' + itemId);
  const [q, right, wrong, scene = null] = item.qs[Math.floor(rng() * item.qs.length)];
  return choose(item, q, right, wrong, scene, rng);
}

const GROUP_IDS = ['follow', 'squawk', 'adsb', 'readback'];
const POOLS = Object.fromEntries(GROUP_IDS.map((g) => [g, ITEMS.filter((i) => i.group === g).map((i) => i.id)]));

export const course = {
  id: 'atc',
  kind: 'visual',
  title: 'ATC services',
  summary: 'VFR flight following (radar traffic advisories, workload permitting, and still see and avoid), transponder squawk codes (1200 VFR, and the 7500/7600/7700 emergency codes), ADS-B Out requirements (what it broadcasts, where it is required, the narrow exceptions), and basic clearance/instruction readback (what to read back, in what order, with your call sign, and asking when uncertain). A study aid, not legal advice.',
  items: ITEMS,
  pools: { ...POOLS, all: ITEMS.map((i) => i.id) },
  startSet: { follow: 2, squawk: 2, adsb: 2, readback: 2 },
  levels: [
    { id: 'follow', title: 'VFR flight following', pool: 'follow', single: true, make: (ctx) => makePrompt(ctx.pick('follow').id, ctx.rng) },
    { id: 'squawk', title: 'Transponder squawk codes', pool: 'squawk', single: true, make: (ctx) => makePrompt(ctx.pick('squawk').id, ctx.rng) },
    { id: 'adsb', title: 'ADS-B Out', pool: 'adsb', single: true, make: (ctx) => makePrompt(ctx.pick('adsb').id, ctx.rng) },
    { id: 'readback', title: 'Clearance/instruction readback', pool: 'readback', single: true, make: (ctx) => makePrompt(ctx.pick('readback').id, ctx.rng) }
  ],
  autoLevel(cards, rng) { return this.levels[Math.floor(rng() * this.levels.length)]; },
  itemById: (id) => BY_ID.get(id) || null,
  gridLabel: (item) => ({ big: item.short, small: item.label }),
  intro(itemId) { const i = BY_ID.get(itemId); return { title: i.title, text: i.text, scene: i.scene, answer: i.answer }; },
  renderScene(container, scene, { size = 280, thumb = false } = {}) {
    container.innerHTML = '';
    if (!scene) return;
    container.innerHTML = sceneHtml(scene, thumb ? Math.min(size, 140) : Math.round(size * 1.15));
  },
  keysLine: 'Choices: 1-4 · ?: show the answer · Esc: pause',
  sources: [
    { title: 'AIM Chapter 4, Section 1 (Services Available to Pilots; fetched live 2026-12-31): 4-1-15 Radar Traffic Information Service, 4-1-18 Radar Services for VFR Aircraft, 4-1-20 Transponder and ADS-B Out Operation', url: 'https://www.faa.gov/air_traffic/publications/aim_html/chap4_section_1.html' },
    { title: 'AIM Chapter 4, Section 4 (ATC Clearances and Aircraft Separation; fetched live 2026-12-31): 4-4-7 Pilot Responsibility upon Clearance Issuance (readback)', url: 'https://faa.gov/air_traffic/publications/atpubs/aim/aim0404.html' },
    { title: 'AIM Chapter 6 (Emergency Procedures; fetched live 2026-12-31): 6-2-2 Transponder Emergency Operation (7700), 6-3-4 Interception and Hijacking (7500), 6-4-2 Transponder Operation (7600)', url: 'https://www.faa.gov/air_traffic/publications/atpubs/aim_html/chap6_section_2.html' },
    { title: '14 CFR 91.215 ATC transponder and altitude reporting equipment and use (eCFR, fetched live 2026-12-31)', url: 'https://www.ecfr.gov/current/title-14/section-91.215' },
    { title: '14 CFR 91.225 Automatic Dependent Surveillance-Broadcast (ADS-B) Out equipment and use (eCFR, fetched live 2026-12-31)', url: 'https://www.ecfr.gov/current/title-14/section-91.225' },
    { title: '14 CFR 91.123(a) Compliance with ATC clearances and instructions (eCFR)', url: 'https://www.ecfr.gov/current/title-14/section-91.123' }
  ]
};

export default course;
