// Chart Supplement: reading a printed airport entry (formerly the
// Airport/Facility Directory). Location identifier, elevation, traffic
// pattern altitude, the two-line runway data block (direction, dimensions,
// surface, weight bearing capacity, lighting, slope), the Communications
// section order (SFA/CTAF/UNICOM/ATIS then FSS/APP/TOWER/GND/CLNC DEL),
// weather data source codes, common remarks abbreviations, and the
// NOTAM-related field-condition (FICON) line and Runway Condition Code
// scale used to report winter/contaminated surfaces. This is about the
// printed-entry TEXT format, not sectional chart symbols (see `charts`)
// or airport signs/markings/lighting hardware (see `airport`).
//
// Sourced live from the FAA Chart Supplement Alaska front matter, Section
// 1 "Airport/Facility Directory Legend" (edition effective 3 Sep 2026 to
// 29 Oct 2026, aeronav.faa.gov/afd/03SEP2026/AK_front_03SEP2026.pdf,
// fetched 2026-12-31) for the sample entry and every legend item quoted
// below (location identifier, elevation, TPA, runway data/designation/
// dimensions/surface/weight bearing/lighting/slope, airport/military
// remarks, weather data sources, communications section and terminal
// service abbreviations), and from the current Aeronautical Information
// Manual 4-3-9 "Runway Condition Reports" and FAA Notice N JO 7930.107
// "Field Condition (FICON) Reporting" (amending Order 7930.2, para 5-1-4)
// for the FICON NOTAM line format and the Runway Condition Code (RwyCC)
// scale, fetched 2026-12-31. A study aid, not for navigation: chart
// supplement data changes every 56 days; always use the current edition.

import { sceneHtml } from './draw.js';

const shuffle = (rng, list) => { const a = list.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const uniq = (a) => [...new Set(a)];

// ---------------- facts (unit-tested; current Chart Supplement legend / AIM text) ----------------
export const RWYCC_SCALE = { dry: 6, poor: 1, nilBanned: 0 };
export const RWYCC_FROZEN_BRAKE_THRESHOLD = 4; // AIM 4-3-9: code 4 = level where braking/directional control is between good and medium, for frozen contaminants
export const BRAKING_ACTION_TERMS = ['Good', 'Good to medium', 'Medium', 'Medium to poor', 'Poor', 'Nil'];

const I = (id, short, label, group, title, text, answer, scene, miss, qs) => ({ id, short, label, group, title, text, answer, scene, miss, qs });

export const ITEMS = [
  // ---- the top of the entry: identifier, elevation, pattern altitude, beacon ----
  I('locid', 'LOCID', 'Location identifier', 'id', 'The location identifier',
    'A three- or four-character FAA code, followed by a four-character ICAO code when one is assigned. ATC uses this identifier instead of the airport name in flight plans and records. A zero is printed with a slash through it so it is never mistaken for the letter "O".',
    'A three- or four-character FAA code (plus a four-character ICAO code when assigned); zeros are slashed to tell them from the letter O',
    { view: 'line', title: 'Location identifier', lines: ['KORL', '', 'FAA code + ICAO code,', 'used by ATC instead of', 'the airport name'] },
    'The location identifier is the FAA code (plus ICAO code) ATC uses instead of the airport name.',
    [
      ['What is the Chart Supplement "location identifier" used for?', 'It is the code ATC uses in place of the airport name in flight plans, flight strips and records', ['It is only the elevation of the airport', 'It is the airport\'s traffic pattern altitude', 'It is the airport manager\'s phone extension']],
      ['Why does a Chart Supplement entry print a slash through a zero in an identifier like "K0RL"?', 'So the zero is never confused with the letter "O"', ['To mark the identifier as temporary', 'To show the airport is closed', 'To show the runway surface is unknown']]
    ]),
  I('elev', 'ELEV', 'Elevation', 'id', 'Elevation',
    'The highest point of an airport\'s usable runways, measured in feet above mean sea level (MSL). An airport at sea level is shown as "00"; an airport below sea level is shown with a minus sign before the figure.',
    'The highest point of the airport\'s usable runways, in feet MSL (shown as "00" at sea level, with a minus sign if below sea level)',
    { view: 'line', title: 'Elevation', lines: ['200', '', 'Highest point of the', 'usable runways, feet MSL'] },
    'Elevation is the highest point of the usable runways, in feet MSL.',
    [
      ['A Chart Supplement entry shows the airport elevation as 200. What does that figure represent?', 'The highest point of the airport\'s usable runways, in feet above mean sea level', ['The lowest point of the runways', 'The traffic pattern altitude', 'The height of the rotating beacon']],
      ['How is an airport exactly at sea level shown in the elevation field?', '"00"', ['Left blank', '"SL"', '"0 AGL"']]
    ]),
  I('tpa', 'TPA', 'Traffic pattern altitude', 'id', 'Traffic Pattern Altitude (TPA)',
    'The first figure shown is TPA above mean sea level; the second figure, in parentheses, is TPA above airport elevation. TPA is only published when it differs from the altitudes recommended in the AIM\'s Traffic Patterns discussion.',
    'First figure: TPA above MSL. Figure in parentheses: TPA above airport elevation. Published only when it differs from the AIM\'s recommended pattern altitude',
    { view: 'line', title: 'Traffic Pattern Altitude', lines: ['TPA-1000(800)', '', '1000 MSL, (800) above', 'airport elevation'] },
    'TPA-1000(800): 1000 ft MSL, which is 800 ft above the airport\'s own elevation.',
    [
      ['A Chart Supplement entry reads "TPA-1000(800)". What does the figure in parentheses mean?', 'TPA is 800 ft above the airport\'s own elevation (the first figure, 1000, is TPA above MSL)', ['800 ft is the runway length', '800 ft is the cloud ceiling', '800 is the airport\'s identifier code']],
      ['When does a Chart Supplement entry publish a Traffic Pattern Altitude figure at all?', 'Only when it differs from the altitudes the AIM recommends for traffic patterns', ['On every entry, always', 'Only for towered airports', 'Only when there is a rotating beacon']]
    ]),
  I('beacon', 'BCN', 'Rotating beacon', 'id', 'Rotating light beacon',
    '"B" in the entry indicates a rotating beacon is available. Rotating beacons operate from sunset to sunrise unless the Airport Remarks or Military Remarks segment says otherwise.',
    '"B" in the entry; it operates sunset to sunrise unless the remarks say otherwise',
    { view: 'line', title: 'Rotating beacon', lines: ['200  B  TPA-1000(800)', '', '"B" = rotating beacon', 'avbl, sunset to sunrise'] },
    'The letter "B" means a rotating beacon is available, operating sunset to sunrise unless remarked otherwise.',
    [
      ['A Chart Supplement entry includes a standalone "B" near the elevation. What does it mean?', 'A rotating beacon is available at the airport', ['The airport is closed at night ("B" for blackout)', 'The runway is bidirectional only', 'Braking action has been reported']],
      ['Unless the remarks say otherwise, when does a Chart Supplement airport\'s rotating beacon operate?', 'Sunset to sunrise', ['24 hours a day', 'Only during tower hours', 'Only when requested by radio']]
    ]),
  // ---- the runway data block ----
  I('rwydesig', 'RWYD', 'Runway designation', 'runway', 'Runway designation',
    'Runways are numbered from their magnetic orientation, rounded to the nearest 10 degrees (so a runway oriented about 184 degrees magnetic is "Runway 18"). Parallel runways add L (left), R (right) or C (center).',
    'Magnetic orientation rounded to the nearest 10 degrees; parallel runways add L, R or C',
    { view: 'line', title: 'Runway designation', lines: ['RWY 18-36', '', 'Rounded magnetic heading;', 'L/R/C for parallels'] },
    'A runway\'s number is its magnetic heading rounded to the nearest 10 degrees; L/R/C marks parallels.',
    [
      ['A runway is oriented about 184 degrees magnetic. What number would the Chart Supplement give it?', '18 (rounded to the nearest 10 degrees)', ['184', '20', '0']],
      ['An airport has two parallel runways both numbered 9. How does the Chart Supplement tell them apart?', 'It adds L (left), R (right) or, for a third parallel runway, C (center)', ['It adds "North" and "South" to the name', 'It gives the second runway a completely different number', 'It is not possible; parallel runways share one number with no suffix']]
    ]),
  I('rwydim', 'RWYDIM', 'Runway dimensions', 'runway', 'Runway dimensions',
    'Runway length and width are shown in feet. Length is runway end to end, including displaced thresholds, but excluding areas designed as overruns.',
    'Length and width in feet; length runs end to end (including displaced thresholds), excluding overrun areas',
    { view: 'line', title: 'Runway dimensions', lines: ['H12004X200', '', '12004 ft long,', '200 ft wide'] },
    'Runway length/width are in feet; length runs end to end including displaced thresholds, excluding overruns.',
    [
      ['A runway line reads "H12004X200". What do the two numbers mean?', 'The runway is 12,004 feet long and 200 feet wide', ['12,004 ft wide and 200 ft long', 'Elevation 12,004 ft, width 200 ft', 'Two separate runways, one 12,004 ft and one 200 ft']],
      ['Does the published runway length include a displaced threshold?', 'Yes, length runs end to end including displaced thresholds (but excludes overrun areas)', ['No, displaced thresholds are always subtracted first', 'No, only the usable landing distance beyond the threshold is shown', 'Length never includes thresholds of any kind']]
    ]),
  I('rwysurf', 'RWYSURF', 'Runway surface', 'runway', 'Runway surface',
    'A runway length prefixed with "H" is hard-surfaced (concrete, asphalt or part asphalt-concrete); without the "H" prefix the surface is sod, clay, etc. The exact composition (e.g. ASPH, CONC, GRVD for grooved, PFC for porous friction course) is shown in parentheses after the length and width.',
    'An "H" prefix on the length means hard-surfaced (concrete/asphalt); the composition (ASPH, CONC, GRVD, PFC, etc.) follows in parentheses',
    { view: 'line', title: 'Runway surface', lines: ['H12004X200', '(ASPH-CONC-GRVD)', '', 'H = hard-surfaced;', 'parens = composition'] },
    'The "H" prefix means hard-surfaced; the parenthetical codes (ASPH, CONC, GRVD...) give the exact composition.',
    [
      ['A runway line shows "H6000X150 (ASPH)". What does the "H" tell you?', 'The runway is hard-surfaced (concrete, asphalt, or part asphalt-concrete)', ['The runway has a hold-short line', 'The runway is heliport-only', 'The runway is unlighted']],
      ['A runway surface is shown as "(ASPH-CONC-GRVD)". What does GRVD mean?', 'The surface is grooved (to help drainage and braking)', ['The surface is gravel', 'The surface is graded but unpaved', 'The runway is closed for grading work']]
    ]),
  I('rwyweight', 'RWYWT', 'Weight bearing capacity', 'runway', 'Runway weight bearing capacity',
    'Shown as a realistic estimate, not a hard limit, in thousands of pounds (the last three figures are omitted, so "S-90" means about 90,000 lb). S/D/T/Q mean single/dual/triple/quadruple wheel gear configurations the runway can sustain. PCN/PCR numbers describe pavement strength under the ICAO ACN/PCN system.',
    'A realistic estimate in thousands of pounds (last three zeros omitted); S/D/T/Q mean single/dual/triple/quadruple wheel gear; PCN/PCR describe strength under the ACN/PCN system',
    { view: 'line', title: 'Weight bearing capacity', lines: ['S-90, D-160, 2D-300', 'PCN 80 R/B/W/T', '', 'S/D/T/Q = wheel gear type;', 'figure = thousands of lb'] },
    '"S-90" means about 90,000 lb on single-wheel gear; S/D/T/Q are single/dual/triple/quadruple wheel gear.',
    [
      ['A runway entry lists "D-160". What does the "D" mean, and roughly what weight?', 'Dual-wheel landing gear, about 160,000 lb', ['A "Dry" runway rated to 160 ft', 'Displaced threshold, 160 ft from the end', 'Declared distance of 160,000 ft']],
      ['Is published runway weight bearing capacity a strict legal operating limit?', 'No, it is a realistic estimate; heavier operations are a matter to arrange with the airport owner', ['Yes, it is an absolute maximum no aircraft may exceed', 'No, it is only a suggestion with no real engineering basis', 'Yes, but only for turbine aircraft']]
    ]),
  I('rwylight', 'RWYLT', 'Runway/approach lighting codes', 'runway', 'Runway and approach lighting abbreviations',
    'Common codes: MIRL/HIRL (medium/high intensity runway lights), REIL (runway end identifier lights), CL (centerline lights), TDZL (touchdown zone lights), PAPI (precision approach path indicator), MALSR (medium intensity approach lighting with runway alignment indicator lights), ALSF-1/ALSF-2 (high intensity approach lighting, sequenced flashing, Category I/II).',
    'MIRL/HIRL = medium/high intensity runway lights; REIL = runway end identifier lights; PAPI = precision approach path indicator; MALSR/ALSF = approach lighting systems',
    { view: 'list', title: 'Lighting abbreviations', lines: ['MIRL/HIRL \u2013 med/high intensity runway lts', 'REIL \u2013 runway end identifier lts', 'CL \u2013 centerline lights', 'TDZL \u2013 touchdown zone lights', 'PAPI \u2013 precision approach path ind.', 'MALSR \u2013 approach lts w/ alignment lts'] },
    'HIRL/MIRL are runway lights; REIL marks the runway end; PAPI/MALSR are approach-path aids.',
    [
      ['A runway line ends with "HIRL CL". What does this tell a pilot?', 'The runway has high intensity runway lights and centerline lights', ['The runway is closed and unlit', 'The runway has a high hold line and a clearance light', 'The runway requires a high-intensity clearance to land']],
      ['What does "REIL" mean on a Chart Supplement runway-end line?', 'Runway End Identifier Lights, which flash at the runway threshold', ['Runway Edge Illumination Line', 'Required Equipment In Local area', 'Runway Extension Indicator Light']],
      ['An entry shows "PAPI(P2R)\u2013GA 3.0\u00b0". What is PAPI?', 'A Precision Approach Path Indicator: lights showing whether the aircraft is on, above or below the glidepath', ['A type of runway surface treatment', 'A radio frequency code', 'A pilot reporting code for braking action']]
    ]),
  I('rwyslope', 'RWYSL', 'Runway slope', 'runway', 'Runway slope',
    'Runway slope is shown only when it is 0.3 percent or greater. On runways shorter than 8,000 feet the direction of the upslope is given (e.g. "0.3% up NW"); on runways 8,000 feet or longer the up or down slope is shown on the runway end line.',
    'Only shown when 0.3% or greater; direction of slope is given for runways under 8,000 ft, and up/down is given per runway end at 8,000 ft or longer',
    { view: 'line', title: 'Runway slope', lines: ['RWY 18: 0.3% up.', 'RWY 36: 0.4% down.', '', 'Shown only if', '0.3% or greater'] },
    'Runway slope is only published when it is 0.3% or greater.',
    [
      ['A runway\'s remarks say nothing about slope at all. What can you conclude?', 'The slope is less than 0.3%, so it was not published', ['The runway is perfectly flat with zero measurable slope', 'The data is simply missing and unknown', 'The runway must be under construction']],
      ['On a long runway (8,000 ft or more), how is slope shown?', 'As up or down on the specific runway end line (e.g. "RWY 18: 0.3% up")', ['Only as a single compass direction, with no up/down', 'Only in the Airport Remarks, never on the runway line', 'It is never shown on runways that long']]
    ]),
  // ---- the Communications section ----
  I('commorder', 'COMORD', 'Communications section order', 'comm', 'Communications: listing order',
    'The Communications section lists facilities in order: Single Frequency Approach (SFA), Common Traffic Advisory Frequency (CTAF), Aeronautical Advisory Station (UNICOM) or Automated UNICOM (AUNICOM), and Automatic Terminal Information Service (ATIS); then the FSS, Approach/Departure Control, Tower, Ground Control, GCO and Clearance Delivery, each with its frequency.',
    'SFA, then CTAF, then UNICOM/AUNICOM, then ATIS; then FSS, Approach/Departure Control, Tower, Ground, GCO, Clearance Delivery',
    { view: 'list', title: 'COMMUNICATIONS order', lines: ['SFA', 'CTAF', 'UNICOM / AUNICOM', 'ATIS', 'FSS, APP/DEP CON, TOWER,', 'GND CON, GCO, CLNC DEL'] },
    'The Communications line always starts SFA, CTAF, UNICOM/AUNICOM, ATIS before other facilities.',
    [
      ['In the Chart Supplement Communications section, which comes first on the line: CTAF or ATIS?', 'CTAF comes first; ATIS (and UNICOM/AUNICOM) follow it', ['ATIS comes first, then CTAF', 'They are always shown in alphabetical order, not a fixed order', 'Only one of the two is ever shown']],
      ['When an airport\'s CTAF and UNICOM use the same frequency, how is that shown?', 'As a single combined label, e.g. "CTAF/UNICOM 122.8"', ['Both are omitted, since they are redundant', 'As two separate, duplicate lines with the same number', 'The entry picks one name at random to print']]
    ]),
  I('ctafunicom', 'CTAF', 'CTAF and UNICOM', 'comm', 'CTAF and UNICOM',
    'CTAF (Common Traffic Advisory Frequency) is the common frequency pilots use at airports without an operating control tower, to self-announce position and intentions. UNICOM is a non-government air/ground radio facility that may provide airport information; AUNICOM is its automated, menu-driven version.',
    'CTAF is the shared self-announce frequency at airports without an operating tower; UNICOM is a non-government advisory facility (AUNICOM is its automated version)',
    { view: 'cards', cards: [{ big: 'CTAF', small: 'self-announce\nfreq., no twr' }, { big: 'UNICOM', small: 'non-govt\nadvisory radio' }] },
    'CTAF is the shared self-announce frequency; UNICOM is a non-government advisory radio facility.',
    [
      ['What is CTAF for?', 'It gets all vehicles and aircraft at an airport without an operating control tower on one common frequency', ['It is a government-only emergency frequency', 'It is the frequency reserved for the airport manager\'s office', 'It replaces the need for position reports entirely']],
      ['What does "AUNICOM" add over a plain UNICOM?', 'It is automated: weather, a radio check and advisories by mic clicks', ['It means the facility is staffed around the clock by a controller', 'It means the frequency is reserved for military use only', 'It is simply a second, backup UNICOM frequency']]
    ]),
  I('gco', 'GCO', 'Ground Communication Outlet', 'comm', 'GCO \u2014 Ground Communication Outlet',
    'A GCO is an unstaffed, remotely controlled ground/ground facility. Pilots at airports without the needed service can use four VHF "key clicks" to reach the appropriate ATC facility, or six key clicks to reach an FSS, to get a clearance or close a flight plan. It is meant to be used only on the ground.',
    'An unstaffed ground/ground facility: 4 key clicks reach ATC, 6 key clicks reach an FSS, used only while on the ground',
    { view: 'cards', cards: [{ big: '4 CLICKS', small: 'reach ATC\nfacility' }, { big: '6 CLICKS', small: 'reach an\nFSS' }] },
    'A GCO is used on the ground: 4 key clicks reach ATC, 6 reach an FSS, to get a clearance or close a flight plan.',
    [
      ['At an airport with a GCO, how many VHF microphone key clicks reach the appropriate ATC facility?', 'Four key clicks', ['Two key clicks', 'Six key clicks', 'One long key click']],
      ['Where is a GCO meant to be used from?', 'On the ground only (to get a clearance or close a VFR/IFR flight plan before or after flight)', ['Only while airborne over the airport', 'Only from the air traffic control tower cab', 'Only while taxiing at more than 20 knots']]
    ]),
  I('wxsource', 'WXSRC', 'Weather data source codes', 'comm', 'Weather Data Sources codes',
    'ASOS reports like an AWOS-3 plus precipitation type/intensity and freezing rain. AWOS variants add capability in steps: AWOS-A (altimeter only), AWOS-1 (altimeter, wind, usually temp/dew point/density altitude), AWOS-2 (AWOS-1 plus visibility), AWOS-3 (AWOS-2 plus cloud/ceiling). LAWRS is a staffed limited reporting station; TDWR flags Terminal Doppler Weather Radar.',
    'ASOS \u2248 AWOS-3 plus precipitation type/intensity; AWOS-1/2/3 add wind+temp, then visibility, then cloud/ceiling, in that order; LAWRS is staffed',
    { view: 'list', title: 'Weather data sources', lines: ['AWOS-1: altimeter, wind, temp', 'AWOS-2: + visibility', 'AWOS-3: + cloud/ceiling', 'ASOS: AWOS-3 + precip type', 'LAWRS: staffed observer station'] },
    'AWOS-1/2/3 add capability in order (wind/temp, then visibility, then cloud/ceiling); ASOS adds precipitation sensing.',
    [
      ['What does an AWOS-3 report that an AWOS-1 does not?', 'Visibility and cloud/ceiling data', ['Only the time of day', 'Wind direction only', 'Nothing; AWOS-1 and AWOS-3 report the same things']],
      ['What extra capability does ASOS add beyond an AWOS-3?', 'Precipitation identification and intensity, and freezing rain occurrence', ['A live human controller', 'Runway lighting control', 'GPS approach guidance']]
    ]),
  // ---- remarks and NOTAM file ----
  I('notamfile', 'NOTAMF', 'NOTAM FILE identifier', 'remarks', 'NOTAM FILE identifier',
    'Every public-use landing area has NOTAM service; its entry shows a "NOTAM FILE" identifier (e.g. "NOTAM FILE ORL") that tells you which file to check for current NOTAMs on that airport or navaid.',
    'The identifier shown after "NOTAM FILE" (e.g. ORL) tells you which file to check for current NOTAMs covering that airport or navaid',
    { view: 'line', title: 'NOTAM FILE', lines: ['NOTAM FILE ORL', '', 'Check this file for', 'current NOTAMs'] },
    '"NOTAM FILE ORL" tells you which NOTAM file covers that airport or navaid.',
    [
      ['An entry reads "NOTAM FILE ORL". What should a pilot do with that?', 'Check the ORL NOTAM file for current NOTAMs that apply to this airport', ['Nothing; it is only historical reference data', 'File a new NOTAM under that code before departure', 'Use it as the CTAF frequency']]
    ]),
  I('remarksabbrev', 'RMKABB', 'Airport remarks abbreviations', 'remarks', 'Airport Remarks abbreviations',
    'Airport Remarks are limited to essential, long-lasting information (conditions in effect more than 30 days). Common short forms include "invof" (in vicinity of), "dsplcd" (displaced), "avbl" (available), "indef" (indefinitely) and "PPR" (prior permission required).',
    '"invof" = in vicinity of; "dsplcd" = displaced; "avbl" = available; "indef" = indefinitely; "PPR" = prior permission required',
    { view: 'list', title: 'Remarks abbreviations', lines: ['invof \u2013 in vicinity of', 'dsplcd \u2013 displaced', 'avbl \u2013 available', 'indef \u2013 indefinitely', 'PPR \u2013 prior permission required'] },
    'invof = in vicinity of; dsplcd = displaced; avbl = available; indef = indefinitely.',
    [
      ['An Airport Remark reads "Deer invof arpt." What does "invof" mean?', 'In vicinity of', ['Inverted (upside down)', 'Invalid', 'In favor of']],
      ['A remark says a taxiway is "clsd indef." What does "indef" mean?', 'Indefinitely (no end date given)', ['Index', 'Indirect route only', 'Independent of tower control']],
      ['What kind of information goes into the Airport Remarks section at all?', 'Permanent or indefinite-nature information expected to remain in effect more than 30 days', ['Anything a pilot ever reports, regardless of duration', 'Only weather observations', 'Only the airport\'s radio frequencies']]
    ]),
  I('rgttfc', 'RGTTFC', '"Rgt tfc" \u2014 right traffic', 'remarks', '"Rgt tfc" on a runway end',
    '"Rgt tfc" on a runway\'s remarks means right turns should be made on both landing and takeoff for that specific runway end, instead of the standard left-hand traffic pattern.',
    'Right turns should be made on landing and takeoff for that specific runway end (the opposite of standard left traffic)',
    { view: 'line', title: 'Right traffic', lines: ['RWY 18: Rgt tfc.', '', 'Right turns in the', 'pattern for Rwy 18'] },
    '"Rgt tfc" means right-hand turns, not the standard left-hand pattern, for that runway end.',
    [
      ['A Chart Supplement entry for Runway 18 includes "Rgt tfc." What does that tell a pilot?', 'Make right turns in the traffic pattern for Runway 18, instead of the standard left turns', ['Only right-seat pilots may use that runway', 'Traffic should always go around the airport clockwise on every runway', 'The runway is one-way, right-hand aircraft only']]
    ]),
  // ---- NOTAM-related field condition reporting ----
  I('ficon', 'FICON', 'FICON NOTAM format', 'notam', 'FICON \u2014 Field Condition NOTAMs',
    'A FICON NOTAM reports contaminant conditions on runways, taxiways and aprons using a surface keyword (RWY/TWY/APRON) plus "FICON" and the condition, e.g. "...RWY 04 FICON 4/4/4 75 PRCT COMPACTED SN...". For runways this includes a runway condition code for each third (touchdown/midpoint/rollout).',
    'A surface keyword (RWY/TWY/APRON) + FICON + the condition, e.g. "RWY 04 FICON 4/4/4 75 PRCT COMPACTED SN"; runway FICONs give a condition code for each of the three runway thirds',
    { view: 'line', title: 'FICON NOTAM', lines: ['...RWY 04 FICON 4/4/4', '75 PRCT COMPACTED SN...', '', 'keyword + FICON + 3', 'runway-third codes'] },
    'A FICON NOTAM pairs a surface keyword (RWY/TWY/APRON) with "FICON" and a condition, with 3 codes per runway.',
    [
      ['A NOTAM reads "...RWY 04 FICON 4/4/4 75 PRCT COMPACTED SN...". What does "4/4/4" represent?', 'The Runway Condition Code for each of the three runway thirds: touchdown, midpoint and rollout', ['Four separate closed taxiways', 'The time of the report, repeated three times', 'Four engines required to use the runway']],
      ['Can a paved, Part 139-certificated runway have a stand-alone "braking action" NOTAM by itself?', 'No; braking action alone is used for non-paved surfaces, taxiways or aprons', ['Yes, any runway may post a stand-alone braking-action NOTAM', 'Only military runways are restricted this way', 'Only if the airport has no control tower']]
    ]),
  I('rwycc', 'RWYCC', 'Runway Condition Code (RwyCC)', 'notam', 'Runway Condition Code (RwyCC)',
    'Per AIM 4-3-9, the Runway Condition Code ranges from 6 (dry) down to 1 (poor). A code of 0 marks a NIL braking-action report and is prohibited from being reported in a FICON NOTAM. For frozen contaminants, a code of 4 is the level where braking/directional control is between good and medium.',
    'From 6 (dry) down to 1 (poor); 0 means NIL braking and may never appear in a FICON NOTAM; 4 marks the good/medium boundary for frozen contaminants',
    { view: 'line', title: 'Runway Condition Code', lines: ['6 = dry', '4 = good/medium boundary', '1 = poor', '0 = NIL, banned from FICON'] },
    'RwyCC runs 6 (dry) to 1 (poor); 0 means NIL braking and is never reported in a FICON NOTAM.',
    [
      ['On the AIM\'s Runway Condition Code scale, what does a value of 6 mean?', 'Dry (the best condition)', ['The worst possible condition', 'Six separate contaminant layers', 'The runway is closed']],
      ['Why can a Runway Condition Code of "0" never appear in a FICON NOTAM?', '0 marks a NIL braking-action report, which is prohibited from being reported that way', ['0 simply is not a valid number on any FAA scale', '0 means the runway has never been assessed', '0 means the code was entered in metric units']]
    ]),
  I('baterms', 'BATERM', 'Braking action report terms', 'notam', 'Braking action report terms',
    'The AIM keeps six plain-language braking action terms used in pilot and airport reports: Good, Good to medium, Medium, Medium to poor, Poor, and Nil. The Runway Condition Assessment Matrix (RCAM) ties these terms to the numeric Runway Condition Codes.',
    'Good, Good to medium, Medium, Medium to poor, Poor, Nil',
    { view: 'list', title: 'Braking action terms', lines: ['Good', 'Good to medium', 'Medium', 'Medium to poor', 'Poor', 'Nil'] },
    'The AIM\'s six braking action terms run Good, Good to medium, Medium, Medium to poor, Poor, Nil.',
    [
      ['Which of these is one of the AIM\'s six standard braking action report terms?', 'Medium to poor', ['Slick', 'Icy-bad', 'Caution advised']],
      ['What ties the plain-language braking action terms (good, medium, poor, nil...) to a number?', 'The Runway Condition Assessment Matrix (RCAM)', ['A pilot vote taken over the CTAF', 'There is no connection; they are unrelated systems', 'The aircraft\'s own onboard braking computer']]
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

const GROUP_IDS = ['id', 'runway', 'comm', 'remarks', 'notam'];
const POOLS = Object.fromEntries(GROUP_IDS.map((g) => [g, ITEMS.filter((i) => i.group === g).map((i) => i.id)]));

export const course = {
  id: 'chart-supplement',
  kind: 'visual',
  title: 'Chart Supplement',
  summary: 'Reading a printed Chart Supplement airport entry: the location identifier, elevation, traffic pattern altitude and rotating beacon; the two-line runway data block (designation, dimensions, surface, weight bearing capacity, lighting, slope); the Communications section order (CTAF/UNICOM/ATIS, then FSS/approach/tower/ground/clearance delivery); weather data source codes; common remarks abbreviations; and the NOTAM-related FICON line and Runway Condition Code scale. Not for navigation; the Chart Supplement is reissued every 56 days.',
  items: ITEMS,
  pools: { ...POOLS, all: ITEMS.map((i) => i.id) },
  startSet: { id: 3, runway: 3, comm: 2, remarks: 2, notam: 2 },
  levels: [
    { id: 'id', title: 'Top of the entry', pool: 'id', single: true, make: (ctx) => makePrompt(ctx.pick('id').id, ctx.rng) },
    { id: 'runway', title: 'The runway data block', pool: 'runway', single: true, make: (ctx) => makePrompt(ctx.pick('runway').id, ctx.rng) },
    { id: 'comm', title: 'Communications section', pool: 'comm', single: true, make: (ctx) => makePrompt(ctx.pick('comm').id, ctx.rng) },
    { id: 'remarks', title: 'Remarks and the NOTAM file', pool: 'remarks', single: true, make: (ctx) => makePrompt(ctx.pick('remarks').id, ctx.rng) },
    { id: 'notam', title: 'FICON and runway condition codes', pool: 'notam', single: true, make: (ctx) => makePrompt(ctx.pick('notam').id, ctx.rng) }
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
  keysLine: 'Choices: 1-4 \u00b7 ?: show the answer \u00b7 Esc: pause',
  sources: [
    { title: 'FAA Chart Supplement Alaska, Section 1 "Airport/Facility Directory Legend" (effective 3 Sep 2026 \u2013 29 Oct 2026, fetched 2026-12-31): location identifier, elevation, TPA, rotating beacon, runway data/designation/dimensions/surface/weight bearing capacity/lighting/slope, Airport and Military Remarks, NOTAM service, weather data sources, communications section and terminal service codes, sample annotated entry', url: 'https://aeronav.faa.gov/afd/03SEP2026/AK_front_03SEP2026.pdf' },
    { title: 'Aeronautical Information Manual 4-3-9, Runway Condition Reports (current edition, fetched 2026-12-31): Runway Condition Code scale, braking action report terms, Runway Condition Assessment Matrix', url: 'https://www.faa.gov/air_traffic/publications/atpubs/aim_html/chap4_section_3.html' },
    { title: 'FAA Notice N JO 7930.107, Field Condition (FICON) Reporting, amending Order 7930.2 para 5-1-4 (fetched 2026-12-31): FICON NOTAM surface keywords and format, runway-thirds codes, braking-action NOTAM restrictions', url: 'https://www.faa.gov/documentLibrary/media/Notice/N_JO_7930.107_Field_Condition_(FICON)_Reporting.pdf' }
  ]
};

export default course;
