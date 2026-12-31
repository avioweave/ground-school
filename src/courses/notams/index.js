// Preflight info: the NOTAM system (classes D/FDC/military/pointer/
// international, AIM 5-1-3), reading a NOTAM's coded format, temporary
// flight restriction (TFR) basics and categories (disaster/hazard
// 91.137, VIP/Presidential 91.141, aerial demonstrations & major
// sporting events "stadium TFR" 91.145), the 14 CFR 91.103 required
// preflight-action information list, and the weather briefing types
// available from Flight Service (standard/abbreviated/outlook/inflight,
// AIM 7-1-5). This is the preflight-PLANNING half of "getting ready to
// fly"; the companion `wxcharts` course covers PIREPs/AIRMETs/SIGMETs/
// winds aloft/prog charts/GFA and `weather` covers METAR/TAF, so this
// course does not repeat weather-product content.
// Sourced from the current, live AIM chapter 5 section 1 (5-1-3 NOTAM
// System), AIM chapter 3 section 5 (3-5-3 Temporary Flight
// Restrictions), AIM chapter 7 section 1 (7-1-5 Preflight Briefing), and
// the current eCFR text of 14 CFR 91.103, 91.137, 91.141 and 91.145
// (fetched live 2026-12-31; see `sources` below). Facts are quoted or
// closely paraphrased from those texts, not written from memory.

import { sceneHtml } from './draw.js';

const shuffle = (rng, list) => { const a = list.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const uniq = (a) => [...new Set(a)];

// ---------------- items ----------------
const I = (id, short, label, group, title, text, answer, scene, miss, qs) => ({ id, short, label, group, title, text, answer, scene, miss, qs });

export const ITEMS = [
  // ---- NOTAM classification (AIM 5-1-3) ----
  I('notam-d', 'NOTD', 'NOTAM (D): domestic', 'types', 'NOTAM (D): the everyday airport/navaid NOTAM',
    'AIM 5-1-3 says NOTAM (D) information is disseminated for all navigational facilities that are part of the National Airspace System, and all public-use aerodromes, seaplane bases and heliports listed in the Chart Supplement: taxiway closures, personnel/equipment near or crossing runways, and airport lighting aids that do not affect instrument approach criteria. Every NOTAM D starts with a keyword (RWY, TWY, APRON, AD, OBST, NAV, COM, SVC, AIRSPACE...) right after the location identifier.',
    'NOTAM (D): facilities/airports in the Chart Supplement — taxiway closures, equipment near runways, lighting not affecting approach criteria; starts with a keyword',
    { view: 'list', title: 'NOTAM (D) — domestic', lines: ['Navaids, public-use airports,', 'seaplane bases, heliports', '(Chart Supplement). Starts with', 'a keyword: RWY, TWY, OBST...'] },
    'NOTAM (D): Chart Supplement facilities; taxiway/runway/lighting items; starts with a keyword.',
    [
      ['What kind of NOTAM covers a closed taxiway at a public-use airport?', 'NOTAM (D)', ['An FDC NOTAM', 'A Military NOTAM', 'A Pointer NOTAM']],
      ['Under AIM 5-1-3, every NOTAM (D) must begin its text, after the location identifier, with:', 'A keyword (such as RWY, TWY, OBST, NAV, COM, SVC, or AIRSPACE)', ['A random four-digit number', 'The pilot\u2019s certificate number', 'The word "DOMESTIC"']]
    ]),
  I('notam-fdc', 'FDC', 'FDC NOTAMs: regulatory information', 'types', 'FDC NOTAMs: when something regulatory changes',
    'AIM 5-1-3 says FDC NOTAMs are issued when it is necessary to disseminate regulatory information, including amendments to published instrument approach procedures and other current aeronautical charts, Temporary Flight Restrictions (TFRs), high barometric pressure warnings, and GPS/WAAS status. Domestic security NOTAMs are also FDC NOTAMs.',
    'Regulatory information: amended instrument procedures/charts, TFRs, high-barometric-pressure warnings, security and GPS status',
    { view: 'list', title: 'FDC NOTAMs', lines: ['Regulatory changes:', 'amended IAPs/charts, TFRs,', 'security NOTAMs, GPS status,', 'high barometric pressure'] },
    'FDC NOTAMs carry regulatory info: amended approach procedures/charts, TFRs, security, GPS status.',
    [
      ['A new Temporary Flight Restriction is published as which class of NOTAM?', 'An FDC NOTAM', ['A NOTAM (D)', 'A Military NOTAM', 'A Pointer NOTAM']],
      ['FDC NOTAMs are issued mainly for:', 'Regulatory information, such as amended instrument approach procedures or charts', ['Routine taxiway closures only', 'Foreign-country airport data only', 'Weather observations only']]
    ]),
  I('notam-military', 'MIL', 'Military NOTAMs', 'types', 'Military NOTAMs',
    'AIM 5-1-3 says Military NOTAMs originate from the U.S. Air Force, Army, Marine Corps, or Navy and pertain to military or joint-use navigational aids/airports that are part of the National Airspace System. They are published in the International NOTAM format and should be reviewed by users of a military or joint-use facility.',
    'Issued by a U.S. armed service for a military or joint-use navaid/airport, in International NOTAM format',
    { view: 'list', title: 'Military NOTAMs', lines: ['Origin: Air Force, Army, Marine', 'Corps, or Navy', 'Subject: military/joint-use', 'navaids and airports'] },
    'Military NOTAMs: issued by a U.S. armed service, for a military/joint-use facility, International format.',
    [
      ['A NOTAM about a joint-use Air Force/civil airport, issued by the Air Force itself, is classified as:', 'A Military NOTAM', ['A NOTAM (D)', 'An FDC NOTAM', 'An International NOTAM issued by a foreign country']],
      ['Military NOTAMs are published in which format?', 'The International NOTAM format', ['A format unique to each branch of service', 'Plain English paragraphs only', 'The same keyword format as NOTAM (D) only']]
    ]),
  I('notam-pointer', 'PTR', 'Pointer NOTAMs', 'types', 'Pointer NOTAMs: pointing at more information',
    'AIM 5-1-3 says Pointer NOTAMs are issued to point to additional aeronautical information; when pointing to another NOTAM, the keyword in the pointer NOTAM must match the keyword in the original NOTAM. Pointer NOTAMs should be issued for, but are not limited to, TFRs, airshows, temporary Special Use Airspace, and major NAS system interruptions.',
    'A NOTAM that points a pilot to additional aeronautical information (e.g. a TFR or airshow), using the same keyword as the NOTAM it points to',
    { view: 'list', title: 'Pointer NOTAMs', lines: ['Point to more information', '(a TFR, an airshow, temporary', 'SUA, a major NAS outage).', 'Keyword must match the original.'] },
    'A Pointer NOTAM directs you to more information (TFR, airshow, temp SUA); its keyword matches the original.',
    [
      ['A Pointer NOTAM issued for an upcoming TFR is meant to:', 'Point pilots to additional information about that TFR', ['Cancel the TFR', 'Replace the need to check NOTAMs at all', 'Only apply to military aircraft']],
      ['When a Pointer NOTAM refers to another NOTAM, what must match between the two?', 'The keyword', ['The issuing FSS phone number', 'The pilot\u2019s departure airport', 'The aircraft tail number']]
    ]),
  I('notam-international', 'INTL', 'International NOTAMs', 'types', 'International NOTAMs: ICAO format',
    'AIM 5-1-3 says International NOTAMs are published in ICAO format per Annex 15 and distributed to multiple countries. Those issued by the U.S. NOTAM Office use Series A followed by 4 sequential numbers, a slash, and a 2-digit year. They largely duplicate U.S. Domestic NOTAM data and include a computer-parsable "Q" line with fields A (location/FIR) through G (lowest/highest altitude).',
    'Published in ICAO (Annex 15) format, distributed internationally; U.S.-issued ones use Series A + 4 digits/year and a Q line',
    { view: 'list', title: 'International NOTAMs', lines: ['ICAO Annex 15 format', 'U.S.: Series A + 4 digits / year', 'Q line: location, validity,', 'description, altitude limits'] },
    'International NOTAMs: ICAO Annex 15 format; U.S. issues them as Series A + 4 digits/year, with a Q line.',
    [
      ['International NOTAMs are published in a format set by:', 'ICAO Annex 15', ['14 CFR Part 91', 'The AIM alone, with no outside standard', 'Each individual airport'] ],
      ['A U.S.-issued International NOTAM number such as A0123/26 uses what numbering scheme?', 'Series A, 4 sequential digits, then the 2-digit year', ['The airport\u2019s 3-letter identifier plus the month', 'A random 6-digit code', 'The same keyword scheme as a NOTAM (D)']]
    ]),
  // ---- reading a NOTAM's coded format ----
  I('notam-lifecycle', 'LIFE', 'When a NOTAM starts and ends', 'reading', 'A NOTAM\u2019s life: up to 7 days ahead, cancelled when published or normal again',
    'AIM 5-1-3 says the NOTAM system provides time-critical aeronautical information that is temporary, or information to be published on charts later, or information from another operational publication. A NOTAM may be disseminated up to 7 days before the start of the activity it describes, and it is cancelled once that information is published on the chart or the temporary condition returns to normal.',
    'It may be issued up to 7 days before the activity starts, and is cancelled once published on the chart or the condition returns to normal',
    { view: 'cards', cards: [{ big: '7 DAYS\nAHEAD', small: 'earliest a\nNOTAM may\nbe issued' }, { big: 'CANCELLED', small: 'once charted\nor back to\nnormal' }] },
    'A NOTAM may post up to 7 days early; it is cancelled once charted or the condition is back to normal.',
    [
      ['How far in advance may a NOTAM be disseminated before the activity it describes begins?', 'Up to 7 days', ['Up to 24 hours', 'Up to 30 days', 'There is no limit'] ],
      ['A NOTAM is cancelled when:', 'Its information is published on the chart, or the temporary condition returns to normal', ['Exactly 24 hours after it is issued, no matter what', 'A pilot requests a briefing', 'Only when the FAA Administrator signs a new order']]
    ]),
  I('notam-keyword-read', 'KEY', 'Reading a NOTAM (D): the keyword line', 'reading', 'Decoding a sample NOTAM (D)',
    'A sample NOTAM (D), in AIM TBL 5-1-1 style: !BNA BNA RWY 18/36 CLSD YYMMDDHHMM-YYMMDDHHMM. The location identifier (BNA) is repeated, then the keyword RWY tells you this is about a runway, then the plain text says runway 18/36 is closed, then the effective and ending date-time group follows.',
    'Location identifier, then a keyword (here RWY), then plain text describing the condition, then the start-end date/time group',
    { view: 'list', title: 'BNA RWY 18/36 CLSD ...', lines: ['BNA — location', 'RWY — keyword (runway)', '18/36 CLSD — plain text', 'YYMMDDHHMM-YYMMDDHHMM — times'] },
    'Read left to right: location, keyword (what it\u2019s about), plain text, then the start-end times.',
    [
      ['In the NOTAM "!BNA BNA RWY 18/36 CLSD 2601151200-2601151800", what does the keyword RWY tell you?', 'That this NOTAM concerns a runway', ['That this is a regulatory FDC NOTAM', 'That the airport is BNA', 'That the closure is permanent'] ],
      ['In that same NOTAM, "2601151200-2601151800" gives:', 'The start and end date/time (year-month-day-hour-minute) the condition applies', ['The runway dimensions', 'The NOTAM\u2019s sequential number', 'The airport\u2019s elevation'] ]
    ]),
  // ---- TFR basics and categories ----
  I('tfr-why', 'WHY', 'Why TFRs are issued', 'tfr', 'Why a disaster/hazard TFR gets issued (91.137)',
    '14 CFR 91.137(a) lets the FAA issue a NOTAM establishing a temporary flight restriction to: (1) protect persons and property on the surface or in the air from a hazard associated with a surface incident; (2) provide a safe environment for disaster relief aircraft; or (3) prevent an unsafe congestion of sightseeing and other aircraft above an incident or event of high public interest.',
    'To protect persons/property from a surface hazard, to keep airspace safe for disaster relief aircraft, or to prevent unsafe congestion of sightseeing aircraft over an incident',
    { view: 'list', title: '91.137(a): why a TFR is issued', lines: ['(1) Protect from a surface hazard', '(2) Safe airspace for disaster', 'relief aircraft', '(3) Prevent sightseeing congestion'] },
    '91.137(a): protect from a hazard, keep airspace safe for relief aircraft, or stop sightseeing congestion.',
    [
      ['Under 14 CFR 91.137(a), a TFR may be established over a toxic chemical spill in order to:', 'Protect persons and property from the hazard', ['Let news helicopters get closer footage', 'Reduce airport noise complaints', 'Test new air traffic control software'] ],
      ['A TFR over a region hit by a flood is commonly issued to:', 'Provide a safe environment for disaster relief aircraft', ['Prevent any aircraft from ever flying there again', 'Allow unlimited sightseeing flights', 'Replace the need for NOTAMs about the flood'] ]
    ]),
  I('tfr-where', 'WHER', 'Where to check for a TFR', 'tfr', 'Where to check for a TFR before you fly',
    'AIM 5-1-3 tells pilots to check NOTAM information online via the Federal NOTAM System NOTAM Search (notams.aim.faa.gov/notamSearch), which includes TFR NOTAMs, or from a Flight Service briefing; online preflight resources also provide TFR graphics and plain-language interpretations. TFRs are published as FDC NOTAMs, so a NOTAM check — not just a weather check — is what reveals one.',
    'In a NOTAM check: the Federal NOTAM System NOTAM Search website, a Flight Service briefing, or an online TFR graphical/plain-language resource',
    { view: 'cards', cards: [{ big: 'NOTAM\nSEARCH', small: 'notams.aim.\nfaa.gov' }, { big: 'FLIGHT\nSERVICE', small: 'briefing by\nphone/online' }, { big: 'TFR\nGRAPHICS', small: 'plain-language\nresources' }] },
    'Check for TFRs in a NOTAM search, a Flight Service briefing, or a TFR graphical resource — they are FDC NOTAMs.',
    [
      ['Because a TFR is published as an FDC NOTAM, the way to find one before a flight is to:', 'Check NOTAMs (NOTAM Search, a Flight Service briefing, or a TFR graphical resource), not just the weather', ['Only look at the METAR', 'Only ask the fuel desk at the airport', 'TFRs cannot be checked in advance'] ],
      ['Besides a Flight Service briefing, where can a pilot look up current TFRs online?', 'The Federal NOTAM System NOTAM Search website', ['Only in the printed Chart Supplement', 'Only on a sectional chart purchased that day', 'TFRs are never published online'] ]
    ]),
  I('tfr-vip', 'VIP', 'VIP / Presidential TFRs (91.141)', 'tfr', 'VIP and Presidential TFRs',
    '14 CFR 91.141 says no person may operate an aircraft over or in the vicinity of any area to be visited or traveled by the President, the Vice President, or other public figures, contrary to the restrictions established by the Administrator and published in a NOTAM. These are commonly called VIP or Presidential TFRs.',
    'A restriction, published in a NOTAM under 91.141, around an area the President, Vice President, or another public figure is visiting or traveling through',
    { view: 'cards', cards: [{ big: 'PRESIDENT /\nVP / VIP', small: 'visiting or\ntraveling' }, { big: 'PUBLISHED\nIN A NOTAM', small: '14 CFR\n91.141' }] },
    '91.141: no flying over/near where the President, VP, or another public figure is, against the NOTAM\u2019d restriction.',
    [
      ['A TFR published because the Vice President is visiting a city is authorized under:', '14 CFR 91.141', ['14 CFR 91.137', '14 CFR 91.145', '14 CFR 91.103'] ],
      ['Under 91.141, a VIP TFR restricts flight:', 'Over or in the vicinity of an area visited or traveled by the President, Vice President, or other public figures', ['Only directly over the White House, nowhere else, ever', 'Only during a declared national emergency', 'Only for aircraft over 12,500 pounds'] ]
    ]),
  I('tfr-disaster', 'DIS', 'Disaster/hazard TFRs (91.137)', 'tfr', 'Disaster and hazard-area TFRs',
    '14 CFR 91.137 covers TFRs near disaster/hazard areas. Under a 91.137(a)(1) TFR (a surface hazard, such as a chemical spill), only aircraft participating in the hazard relief under the on-scene official\u2019s direction may enter. Under a 91.137(a)(2) TFR (disaster relief, such as a flood), relief aircraft, law-enforcement aircraft, IFR traffic, and certain other flights meeting listed conditions may enter.',
    'A TFR under 91.137(a)(1) (a surface hazard) or 91.137(a)(2) (disaster relief operations), each with its own list of aircraft allowed to enter',
    { view: 'list', title: '91.137: disaster/hazard TFRs', lines: ['(a)(1) Surface hazard — only', 'hazard-relief aircraft under the', 'on-scene official', '(a)(2) Disaster relief — relief,', 'law-enforcement, or IFR traffic'] },
    '91.137(a)(1) hazard, (a)(2) disaster relief: each lets in only specific aircraft meeting its own conditions.',
    [
      ['A TFR over a chemical plant fire, issued under 91.137(a)(1), may be entered by:', 'Aircraft participating in the hazard relief activities, under the on-scene official\u2019s direction', ['Any aircraft that stays above 500 ft', 'Any news aircraft without restriction', 'No aircraft, under any circumstance'] ],
      ['Which 91.137 category covers a TFR established to protect disaster-relief aircraft after a flood?', '91.137(a)(2)', ['91.137(a)(1)', '91.141', '91.145'] ]
    ]),
  I('tfr-stadium', 'STAD', '"Stadium" TFRs: demos & major sporting events (91.145)', 'tfr', 'Aerial demonstration and major sporting event TFRs',
    '14 CFR 91.145 lets the FAA issue a TFR NOTAM for an aerial demonstration (such as the Blue Angels, Thunderbirds, or Golden Knights) or a major sporting event (listed examples include the Olympics, World Series, and Indianapolis 500). A sporting-event TFR is normally limited to a 3-nautical-mile radius and 2,500 ft above the surface; an aerial-demonstration TFR is normally limited to a 5-nautical-mile radius and up to 17,000 ft MSL (13,000 ft AGL for some parachute operations).',
    'A NOTAM under 91.145, normally a 3 NM / 2,500 ft TFR over a major sporting event, or a 5 NM TFR (up to 17,000 ft MSL) over an aerial demonstration',
    { view: 'bars', a: { label: 'Sporting\nevent (NM)', value: 3, max: 5 }, b: { label: 'Aerial\ndemo (NM)', value: 5, max: 5 }, hl: 1 },
    '91.145 "stadium" TFR: normally 3 NM/2,500 ft for a sporting event, 5 NM for an aerial demonstration.',
    [
      ['A TFR over a nationally televised football game, like a "stadium TFR," is authorized under:', '14 CFR 91.145', ['14 CFR 91.137', '14 CFR 91.141', '14 CFR 91.103'] ],
      ['A major sporting event TFR under 91.145 is normally limited to what radius and altitude?', '3 nautical miles and 2,500 ft above the surface', ['50 nautical miles and FL180', '3 nautical miles with no altitude limit', '1 nautical mile and 500 ft'] ],
      ['Which of these is listed in 91.145 as an example needing a TFR?', 'The Indianapolis 500', ['A local town festival with no aircraft', 'A private backyard barbecue', 'A weekday commute flight'] ]
    ]),
  // ---- 14 CFR 91.103 required preflight-action information ----
  I('preflight-ifr', 'IFR', '91.103(a): IFR or away-from-the-airport flights', 'preflight', '91.103(a): weather, fuel, alternatives, ATC delays',
    '14 CFR 91.103(a) requires that, for a flight under IFR or a flight not in the vicinity of an airport, the pilot in command become familiar with weather reports and forecasts, fuel requirements, alternatives available if the planned flight cannot be completed, and any known traffic delays of which the pilot has been advised by ATC.',
    'Weather reports and forecasts, fuel requirements, alternatives if the flight cannot be completed, and known ATC traffic delays',
    { view: 'list', title: '91.103(a): IFR / away from the airport', lines: ['Weather reports and forecasts', 'Fuel requirements', 'Alternatives if unable to complete', 'Known ATC traffic delays'] },
    '91.103(a): weather, fuel, alternatives if unable to complete, and known ATC delays, for IFR/cross-country flights.',
    [
      ['Under 14 CFR 91.103(a), a pilot planning an IFR flight must become familiar with weather, fuel requirements, alternatives if the flight can\u2019t be completed, and:', 'Any known ATC traffic delays the pilot has been advised of', ['The manufacturer\u2019s suggested retail price of the aircraft', 'The home phone numbers of the destination\u2019s tower controllers', 'The pilot\u2019s own logbook total time'] ],
      ['91.103(a) applies specifically to which kind of flight?', 'A flight under IFR, or any flight not in the vicinity of an airport', ['Every flight, with no exception', 'Only flights above 10,000 ft MSL', 'Only flights carrying passengers for hire'] ]
    ]),
  I('preflight-any', 'ANY', '91.103(b): every flight — runway and distance data', 'preflight', '91.103(b): runway lengths and takeoff/landing distance, every flight',
    '14 CFR 91.103(b) requires that, for ANY flight, the pilot become familiar with runway lengths at airports of intended use, plus takeoff/landing distance data: from the approved flight manual when it has that data, or otherwise other reliable information for the aircraft, accounting for elevation, runway slope, weight, wind and temperature.',
    'Runway lengths at the airports to be used, and takeoff/landing distance data (from the approved flight manual, or other reliable information accounting for elevation, slope, weight, wind and temperature)',
    { view: 'list', title: '91.103(b): every flight', lines: ['Runway lengths, airports used', 'Takeoff/landing distance data', '(AFM data, or other reliable info:', 'elevation, slope, weight, wind, temp)'] },
    '91.103(b): runway lengths and takeoff/landing distance data (AFM or equivalent), for every flight, no exceptions.',
    [
      ['Unlike 91.103(a), the runway-length and takeoff/landing distance requirement in 91.103(b) applies to:', 'Every flight, including local VFR flights near the airport', ['Only IFR flights', 'Only flights longer than 50 NM', 'Only flights in aircraft over 12,500 lb'] ],
      ['For an aircraft whose flight manual does not contain takeoff/landing distance data, 91.103(b) says the pilot must use:', 'Other reliable information appropriate to the aircraft, accounting for elevation, runway slope, weight, wind and temperature', ['No distance information is required in that case', 'Only a rough visual guess', 'The distance data from a different, unrelated aircraft'] ]
    ]),
  // ---- weather briefing types from Flight Service (AIM 7-1-5) ----
  I('briefing-standard', 'STD', 'Standard Briefing', 'briefing', 'The Standard Briefing',
    'AIM 7-1-5 says you should request a Standard Briefing any time you are planning a flight and have not already received a previous briefing or preliminary information through online resources. The briefer gives, in sequence: adverse conditions, a "VFR flight not recommended" call if applicable, a synopsis, current conditions, the en route forecast, the destination forecast, winds aloft, NOTAMs, and ATC delays.',
    'The full briefing to request when you have not yet gotten any briefing or online preliminary information for the flight',
    { view: 'list', title: 'Standard Briefing (AIM 7-1-5)', lines: ['First briefing for the flight;', 'adverse conditions, VFR-not-', 'recommended, synopsis, current', 'conditions, forecasts, NOTAMs'] },
    'Request a Standard Briefing when you have had no earlier briefing or online preliminary info for this flight.',
    [
      ['You are planning a flight and have not yet gotten any briefing or checked online resources. Which briefing type should you request?', 'A Standard Briefing', ['An Abbreviated Briefing', 'An Outlook Briefing', 'An Inflight Briefing only'] ],
      ['A Standard Briefing includes, among other items, a call of "VFR flight not recommended" when:', 'Sky conditions or visibilities make VFR flight doubtful in the briefer\u2019s judgment', ['The pilot requests it by name, regardless of weather', 'Every flight, even in clear skies', 'Only for flights above 10,000 ft'] ]
    ]),
  I('briefing-abbreviated', 'ABR', 'Abbreviated Briefing', 'briefing', 'The Abbreviated Briefing',
    'AIM 7-1-5 says to request an Abbreviated Briefing when you need information to supplement mass-disseminated data, to update a previous briefing, or when you need only one or two specific items. Tell the briefer what information you already have and when, so the briefing covers only what has changed or what you still need.',
    'A shorter briefing to update an earlier one, supplement data you already have, or cover just one or two specific items',
    { view: 'list', title: 'Abbreviated Briefing', lines: ['Updates an earlier briefing,', 'supplements data you already', 'have, or covers one or two', 'specific items only'] },
    'Abbreviated Briefing: an update, a supplement to data you have, or just one or two specific items.',
    [
      ['A pilot already got a full briefing two hours ago and just wants to know if anything has changed. Which briefing should they request?', 'An Abbreviated Briefing', ['A Standard Briefing', 'An Outlook Briefing', 'A new flight plan only, no briefing'] ],
      ['When requesting an Abbreviated Briefing, the pilot should tell the briefer:', 'What information they already have and when they received it', ['Nothing; the briefer will repeat the full Standard Briefing anyway', 'Only their aircraft\u2019s tail number', 'Only their destination airport\u2019s elevation'] ]
    ]),
  I('briefing-outlook', 'OUT', 'Outlook Briefing', 'briefing', 'The Outlook Briefing',
    'AIM 7-1-5 says to request an Outlook Briefing whenever the proposed departure time is six or more hours away from the time of the briefing. It gives available forecast data for planning purposes only; a Standard or Abbreviated Briefing is still needed closer to departure for adverse conditions, current conditions, updated forecasts, winds aloft, and NOTAMs.',
    'A planning-only briefing requested when departure is 6 or more hours away; a Standard or Abbreviated Briefing is still needed closer to departure',
    { view: 'cards', cards: [{ big: '6+ HOURS\nOUT', small: 'departure far\nin the future' }, { big: 'PLANNING\nONLY', small: 'get a Standard/\nAbbreviated\nbriefing later' }] },
    'Outlook Briefing: request it 6+ hours before departure; it is for planning only, not a substitute later.',
    [
      ['A pilot is planning a flight that departs 10 hours from now and wants to see how the weather looks. Which briefing fits best right now?', 'An Outlook Briefing', ['A Standard Briefing', 'An Abbreviated Briefing', 'An Inflight Briefing'] ],
      ['After getting an Outlook Briefing, what should the pilot still do before departing?', 'Get a Standard or Abbreviated Briefing closer to departure time', ['Nothing further is needed', 'File a flight plan with no further briefing, ever', 'Wait exactly 6 more hours with no new briefing'] ]
    ]),
  I('briefing-inflight', 'INFL', 'Inflight Briefing', 'briefing', 'The Inflight Briefing',
    'AIM 7-1-5 says pilots are encouraged to self-brief using online resources, or get a preflight briefing by phone or in person (Alaska only) before departure, but when an update is needed by radio while airborne, the pilot should contact the nearest Flight Service Station to obtain that information.',
    'An update to a briefing obtained by radio, while airborne, by contacting the nearest Flight Service Station',
    { view: 'cards', cards: [{ big: 'WHILE\nAIRBORNE', small: 'already\nflying' }, { big: 'CONTACT\nNEAREST FSS', small: 'by radio' }] },
    'Inflight Briefing: contact the nearest FSS by radio, while airborne, for an update.',
    [
      ['A pilot already airborne wants an updated weather picture for the rest of the route. How should they get it?', 'Contact the nearest Flight Service Station by radio for an Inflight Briefing', ['Land immediately; inflight updates are not available', 'Wait until landing to call 1-800-WX-BRIEF', 'Only ATC, never Flight Service, can give inflight updates'] ]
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

const GROUP_IDS = ['types', 'reading', 'tfr', 'preflight', 'briefing'];
const POOLS = Object.fromEntries(GROUP_IDS.map((g) => [g, ITEMS.filter((i) => i.group === g).map((i) => i.id)]));

export const course = {
  id: 'notams',
  kind: 'visual',
  title: 'Preflight info',
  summary: 'The NOTAM system and its classes (NOTAM D, FDC, Military, Pointer, International), reading a NOTAM\u2019s coded format, temporary flight restriction (TFR) basics and categories (disaster/hazard, VIP/Presidential, aerial demonstrations and major sporting events), the 14 CFR 91.103 required preflight-action information list, and the weather briefing types available from Flight Service (Standard/Abbreviated/Outlook/Inflight). Pairs with `wxcharts` (PIREPs/AIRMETs/SIGMETs/winds aloft/prog charts/GFA) and `weather` (METAR/TAF); this course covers NOTAMs, TFRs and preflight planning, not weather products.',
  items: ITEMS,
  pools: { ...POOLS, all: ITEMS.map((i) => i.id) },
  startSet: { types: 3, reading: 1, tfr: 2, preflight: 1, briefing: 2 },
  levels: [
    { id: 'types', title: 'NOTAM classes', pool: 'types', single: true, make: (ctx) => makePrompt(ctx.pick('types').id, ctx.rng) },
    { id: 'reading', title: 'Reading a NOTAM', pool: 'reading', single: true, make: (ctx) => makePrompt(ctx.pick('reading').id, ctx.rng) },
    { id: 'tfr', title: 'Temporary flight restrictions', pool: 'tfr', single: true, make: (ctx) => makePrompt(ctx.pick('tfr').id, ctx.rng) },
    { id: 'preflight', title: '91.103: required preflight action', pool: 'preflight', single: true, make: (ctx) => makePrompt(ctx.pick('preflight').id, ctx.rng) },
    { id: 'briefing', title: 'Weather briefing types', pool: 'briefing', single: true, make: (ctx) => makePrompt(ctx.pick('briefing').id, ctx.rng) }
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
    { title: 'Aeronautical Information Manual, Chapter 5 Air Traffic Procedures, Section 1 Preflight (5-1-3 Notice to Airmen (NOTAM) System; live text fetched 2026-12-31)', url: 'https://www.faa.gov/air_traffic/publications/atpubs/aim_html/chap5_section_1.html' },
    { title: 'Aeronautical Information Manual, Chapter 3 Airspace, Section 5 Other Airspace Areas (3-5-3 Temporary Flight Restrictions; live text fetched 2026-12-31)', url: 'https://www.faa.gov/air_traffic/publications/atpubs/aim_html/chap3_section_5.html' },
    { title: 'Aeronautical Information Manual, Chapter 7 Safety of Flight, Section 1 Meteorology (7-1-5 Preflight Briefing: Standard/Abbreviated/Outlook/Inflight Briefings; live text fetched 2026-12-31)', url: 'https://www.faa.gov/air_traffic/publications/atpubs/aim_html/chap7_section_1.html' },
    { title: '14 CFR 91.103, 91.137, 91.141 and 91.145 (eCFR, full text fetched live 2026-12-31, title 14 issue date 2026-12-28): preflight action, disaster/hazard TFRs, VIP/Presidential TFRs, aerial demonstration and major sporting event TFRs', url: 'https://www.ecfr.gov/current/title-14/chapter-I/subchapter-F/part-91' }
  ]
};

export default course;
