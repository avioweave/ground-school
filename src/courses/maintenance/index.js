// Preventive maintenance: what an owner-pilot may legally do under 14 CFR
// Part 43 Appendix A(c), the required logbook entry (43.9), 100-hour vs.
// annual inspections and who may sign each off (43.7, 43.11, 91.409,
// 65.87, 65.95), and airworthiness directive (AD) compliance basics (Part
// 39, 91.403, 91.417). Sourced from the current eCFR text of 14 CFR Part
// 43 (incl. Appendix A), Part 39, and 14 CFR 65.87/65.95 and 91.403/
// 91.409/91.417 (fetched 2026-12-31; see `sources` below). The exact
// enumerated preventive-maintenance task list is quoted, not paraphrased
// from memory. A study aid, not legal advice: always check the current
// rule and the aircraft's own maintenance manual before doing any work.

import { sceneHtml } from './draw.js';

const shuffle = (rng, list) => { const a = list.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const uniq = (a) => [...new Set(a)];

// ---------------- facts (unit-tested; 14 CFR 43 Appendix A as currently in force) ----------------
/** Appendix A(c): the exact enumerated preventive-maintenance tasks used by this course (a representative
 *  subset of the 29 numbered items; quoted, not paraphrased). Each maps to its paragraph number. */
export const APPENDIX_A_C_ITEMS = {
  1: 'Removal, installation, and repair of landing gear tires.',
  3: 'Servicing landing gear shock struts by adding oil, air, or both.',
  5: 'Replacing defective safety wiring or cotter keys.',
  6: 'Lubrication not requiring disassembly other than removal of nonstructural items such as cover plates, cowlings, and fairings.',
  8: 'Replenishing hydraulic fluid in the hydraulic reservoir.',
  15: 'Replacing seats or seat parts with replacement parts approved for the aircraft, not involving disassembly of any primary structure or operating system.',
  19: 'Replacing any cowling not requiring removal of the propeller or disconnection of flight controls.',
  20: 'Replacing or cleaning spark plugs and setting of spark plug gap clearance.',
  23: 'Cleaning or replacing fuel and oil strainers or filter elements.',
  24: 'Replacing and servicing batteries.'
};
/** Appendix A(b) major-repair items (NOT preventive maintenance): used only as distractors below. */
export const MAJOR_REPAIR_EXAMPLES = [
  'Repairing a cracked wing spar', 'Overhauling a controllable-pitch propeller', "Rewinding the field coil of an electrical accessory",
  'Welding a fuselage longeron', 'Repairing a landing gear brace strut', 'Disassembling the crankcase of a reciprocating engine',
  'Calibrating radio equipment', 'Splicing a wing rib', 'Repairing a monocoque wing skin'
];
/** 91.409: inspection intervals. */
export const ANNUAL_MONTHS = 12;      // 91.409(a)(1): within the preceding 12 calendar months
export const HUNDRED_HOUR_HOURS = 100; // 91.409(b): within the preceding 100 hours of time in service
export const HUNDRED_HOUR_OVERAGE = 10; // 91.409(b): may be exceeded by up to 10 hours en route to the inspection

// ---------------- items ----------------
const I = (id, short, label, group, title, text, answer, scene, miss, qs) => ({ id, short, label, group, title, text, answer, scene, miss, qs });

export const ITEMS = [
  // ---- who may do preventive maintenance, and who approves it ----
  I('who', 'WHO', 'Who may perform preventive maintenance', 'who', 'Who may perform preventive maintenance',
    'Under 14 CFR 43.3(g), except for holders of a sport pilot certificate, the holder of a pilot certificate issued under Part 61 may perform preventive maintenance on any aircraft that pilot owns or operates, as long as it is not used under Part 121, 129, or 135. (A sport pilot may do the same, but only on an aircraft with a special light-sport airworthiness certificate.)',
    'A pilot certificate holder (private or higher), on an aircraft that pilot owns or operates, not operated under Part 121, 129 or 135',
    { view: 'cards', cards: [{ big: 'PILOT\nCERT.', small: '61, not just\nsport pilot' }, { big: 'OWNS OR\nOPERATES', small: 'the\naircraft' }, { big: 'NOT PART\n121/129/135', small: 'own-use\nflying only' }] },
    'A Part 61 pilot (not sport) may do preventive maintenance on their own aircraft, not under 121/129/135.',
    [
      ['Under 14 CFR 43.3(g), who may legally perform preventive maintenance on a privately owned airplane?', 'A pilot certificate holder (not sport) who owns or operates the aircraft', ['Anyone with any FAA certificate, including a student pilot alone', 'Only a certificated mechanic', 'Only the manufacturer']],
      ['A renter pilot (not an owner) wants to add air to a nosewheel strut themselves. Does 43.3(g) allow this?', 'Yes: 43.3(g) covers an aircraft the pilot "owns or operates", not only owns', ['No: only the registered owner may ever do it', 'No: renters may never touch the aircraft', 'Only with written permission from the FAA']],
      ['A sport pilot wants to do preventive maintenance on a standard-category rental airplane. Is this allowed under 43.3(g)?', 'No: a sport pilot may only do this on a light-sport special airworthiness aircraft', ['Yes, on any aircraft they are current to fly', 'Yes, but only with an instructor present', 'No, sport pilots can never perform preventive maintenance']]
    ]),
  I('approve', 'APR', 'Approving it for return to service', 'who', 'Returning the aircraft to service yourself',
    'Under 14 CFR 43.7(f), a person holding at least a private pilot certificate may approve an aircraft for return to service after performing preventive maintenance under 43.3(g). A student pilot or recreational/sport pilot doing the work still needs this signing authority met correctly: a sport pilot may do it only under 43.7(h), for a light-sport aircraft.',
    'A person holding at least a private pilot certificate (43.7(f)); a sport pilot only for a light-sport aircraft (43.7(h))',
    { view: 'cards', cards: [{ big: 'PRIVATE\nPILOT+', small: 'certificate,\nminimum' }, { big: 'SELF\nAPPROVES', small: 'for the work\nperformed' }] },
    'A private pilot (or higher) may approve their own preventive maintenance (43.7(f)).',
    [
      ['After doing allowed preventive maintenance under 43.3(g), who may approve that aircraft for return to service?', 'A person holding at least a private pilot certificate (14 CFR 43.7(f))', ['Nobody; a mechanic must always sign it off', 'Any certificated pilot, including a student pilot alone', 'Only an airframe & powerplant mechanic']]
    ]),
  I('complexlimit', 'CPLX', 'The "no complex assembly" limit', 'who', 'The limit: no complex assembly operations',
    'Appendix A(c) opens by limiting preventive maintenance to the listed work, "provided it does not involve complex assembly operations." Even a listed task becomes a mechanic\'s job if doing it, in a given case, would require complex assembly.',
    'It never involves complex assembly operations, even for a listed task',
    { view: 'cards', cards: [{ big: 'LISTED\nTASK', small: 'from\nAppendix A(c)' }, { big: 'NO COMPLEX\nASSEMBLY', small: 'or it is not\npreventive\nmaintenance' }] },
    'Appendix A(c) preventive maintenance can never involve complex assembly operations.',
    [
      ['Appendix A(c) limits preventive maintenance in what general way, even for a listed task?', 'It may not involve complex assembly operations', ['It may only be done at an airport', 'It may only be done in daylight', 'It may only be done once per year']]
    ]),
  // ---- the exact Appendix A(c) task list ----
  I('tires', 'TIRE', 'Landing gear tires', 'list', 'Landing gear tires',
    'Appendix A(c)(1): "Removal, installation, and repair of landing gear tires."',
    'Removal, installation, and repair of landing gear tires',
    { view: 'list', title: 'Appendix A(c) — tires', lines: ['(1) Removal, installation, and repair', 'of landing gear tires.'] },
    'Appendix A(c)(1) allows removing, installing and repairing landing gear tires.',
    [
      ['Which of these is explicitly listed as preventive maintenance in 14 CFR Part 43 Appendix A(c)?', 'Removal, installation, and repair of landing gear tires', ['Repairing a cracked wing spar', 'Overhauling a controllable-pitch propeller', 'Repairing a landing gear brace strut']]
    ]),
  I('shockstrut', 'STRT', 'Landing gear shock struts', 'list', 'Landing gear shock struts',
    'Appendix A(c)(3): "Servicing landing gear shock struts by adding oil, air, or both."',
    'Servicing landing gear shock struts by adding oil, air, or both',
    { view: 'list', title: 'Appendix A(c) — shock struts', lines: ['(3) Servicing landing gear shock', 'struts by adding oil, air, or both.'] },
    'Appendix A(c)(3) allows servicing shock struts by adding oil, air, or both.',
    [
      ['An owner-pilot adds air to a low landing gear shock strut. Is this on the Appendix A(c) preventive-maintenance list?', 'Yes: 43 Appendix A(c)(3), servicing shock struts by adding oil, air, or both', ['No: struts always need a mechanic', 'Yes, but only with a mechanic supervising', 'No: this counts as a major repair']]
    ]),
  I('safetywire', 'SAFW', 'Safety wire and cotter keys', 'list', 'Safety wire and cotter keys',
    'Appendix A(c)(5): "Replacing defective safety wiring or cotter keys."',
    'Replacing defective safety wiring or cotter keys',
    { view: 'list', title: 'Appendix A(c) — safety wire', lines: ['(5) Replacing defective safety', 'wiring or cotter keys.'] },
    'Appendix A(c)(5) allows replacing defective safety wiring or cotter keys.',
    [
      ['Which task is listed in Appendix A(c) as preventive maintenance?', 'Replacing defective safety wiring or cotter keys', ['Rewinding the field coil of an electrical accessory', 'Calibrating radio equipment', 'Splicing a wing rib']]
    ]),
  I('lubrication', 'LUBE', 'Lubrication', 'list', 'Lubrication',
    'Appendix A(c)(6): "Lubrication not requiring disassembly other than removal of nonstructural items such as cover plates, cowlings, and fairings."',
    'Lubrication not requiring disassembly other than removing nonstructural items (cover plates, cowlings, fairings)',
    { view: 'list', title: 'Appendix A(c) — lubrication', lines: ['(6) Lubrication not requiring', 'disassembly other than cover', 'plates, cowlings, and fairings.'] },
    'Appendix A(c)(6) allows lubrication that needs no disassembly beyond nonstructural covers.',
    [
      ['Appendix A(c)(6) allows lubrication as preventive maintenance, with what limit?', 'No disassembly beyond nonstructural items like cover plates, cowlings, and fairings', ['It is unlimited, any disassembly is fine', 'It only applies to the landing gear', 'It only applies once a year']]
    ]),
  I('hydraulicfluid', 'HYDF', 'Hydraulic reservoir fluid', 'list', 'Hydraulic reservoir fluid',
    'Appendix A(c)(8): "Replenishing hydraulic fluid in the hydraulic reservoir."',
    'Replenishing hydraulic fluid in the hydraulic reservoir',
    { view: 'list', title: 'Appendix A(c) — hydraulic fluid', lines: ['(8) Replenishing hydraulic fluid', 'in the hydraulic reservoir.'] },
    'Appendix A(c)(8) allows replenishing hydraulic fluid in the reservoir.',
    [
      ['Which of these is listed in Appendix A(c)?', 'Replenishing hydraulic fluid in the hydraulic reservoir', ['Disassembling a complex hydraulic power valve', 'Overhauling a pressure-type hydraulic pump', 'Repairing a hydraulic line fitting inside a wing']]
    ]),
  I('seats', 'SEAT', 'Seats and seat parts', 'list', 'Seats and seat parts',
    'Appendix A(c)(15): "Replacing seats or seat parts with replacement parts approved for the aircraft, not involving disassembly of any primary structure or operating system."',
    'Replacing seats or seat parts with approved replacement parts, not involving disassembly of primary structure or an operating system',
    { view: 'list', title: 'Appendix A(c) — seats', lines: ['(15) Replacing seats or seat parts', 'with approved replacement parts,', 'no primary structure disassembly.'] },
    'Appendix A(c)(15): replacing seats/seat parts with approved parts, no structural disassembly.',
    [
      ['An owner-pilot swaps a worn seat for an FAA-approved replacement seat, with no disassembly of the airframe structure. Allowed under Appendix A(c)?', 'Yes: Appendix A(c)(15) covers replacing seats or seat parts with approved parts', ['No: any seat work needs a mechanic', 'Yes, but only on the pilot\'s own seat, never a passenger seat', 'No: seats are part of the primary structure']]
    ]),
  I('cowling', 'COWL', 'Cowling', 'list', 'Cowling',
    'Appendix A(c)(19): "Replacing any cowling not requiring removal of the propeller or disconnection of flight controls."',
    'Replacing any cowling not requiring removal of the propeller or disconnection of flight controls',
    { view: 'list', title: 'Appendix A(c) — cowling', lines: ['(19) Replacing any cowling not', 'requiring propeller removal or', 'disconnecting flight controls.'] },
    'Appendix A(c)(19): cowling that needs no propeller removal or control disconnection.',
    [
      ['Which cowling work is preventive maintenance under Appendix A(c)(19)?', 'A cowling that needs no propeller removal or disconnecting flight controls', ['Replacing any cowling, regardless of what else must come off', 'Only cleaning the cowling, never replacing it', 'Replacing cowling only on multiengine aircraft']]
    ]),
  I('sparkplugs', 'PLUG', 'Spark plugs', 'list', 'Spark plugs',
    'Appendix A(c)(20): "Replacing or cleaning spark plugs and setting of spark plug gap clearance."',
    'Replacing or cleaning spark plugs and setting spark plug gap clearance',
    { view: 'list', title: 'Appendix A(c) — spark plugs', lines: ['(20) Replacing or cleaning spark', 'plugs and setting the gap', 'clearance.'] },
    'Appendix A(c)(20) allows replacing/cleaning spark plugs and setting the gap.',
    [
      ['An owner-pilot cleans the spark plugs and resets the gap clearance. Is this on the Appendix A(c) list?', 'Yes: Appendix A(c)(20), spark plugs, cleaning and gap clearance', ['No: engine ignition parts always need a mechanic', 'Yes, but only replacing, never cleaning', 'No: this is a powerplant major repair']]
    ]),
  I('oilfilter', 'OILF', 'Fuel and oil strainers/filters', 'list', 'Fuel and oil strainers or filter elements',
    'Appendix A(c)(23): "Cleaning or replacing fuel and oil strainers or filter elements."',
    'Cleaning or replacing fuel and oil strainers or filter elements',
    { view: 'list', title: 'Appendix A(c) — filters', lines: ['(23) Cleaning or replacing fuel', 'and oil strainers or filter', 'elements.'] },
    'Appendix A(c)(23) allows cleaning or replacing fuel and oil strainers/filter elements.',
    [
      ['Which filter-related task is listed in Appendix A(c)?', 'Cleaning or replacing fuel and oil strainers or filter elements', ['Overhauling a pressure-type fuel pump', 'Calibrating the fuel quantity indicating system', 'Rebuilding a fuel tank']],
      ['An owner-pilot wants to change the engine oil filter at the oil change interval. Which Appendix A(c) item covers the filter element itself?', '(23): cleaning or replacing fuel and oil strainers or filter elements', ['There is no listed item for any filter', '(6): lubrication, filters are never separately listed', 'Only a mechanic may ever touch an oil filter']]
    ]),
  I('battery', 'BATT', 'Batteries', 'list', 'Batteries',
    'Appendix A(c)(24): "Replacing and servicing batteries."',
    'Replacing and servicing batteries',
    { view: 'list', title: 'Appendix A(c) — batteries', lines: ['(24) Replacing and servicing', 'batteries.'] },
    'Appendix A(c)(24) allows replacing and servicing batteries.',
    [
      ['Which of these is explicitly listed in Appendix A(c)?', 'Replacing and servicing batteries', ['Rewinding the field coil of an electrical accessory', 'Calibrating radio equipment', 'Repairing a cracked wing spar']]
    ]),
  // ---- the logbook entry (43.9) ----
  I('entrycontent', 'ENT', 'What the entry must contain', 'logbook', 'The logbook entry: what it must contain',
    'Under 14 CFR 43.9(a), the entry must contain: (1) a description (or reference to data acceptable to the Administrator) of the work performed; (2) the date of completion; (3) the name of the person performing the work, if other than the person approving it; and (4) the signature, certificate number, and kind of certificate held by the person approving the work for return to service.',
    'A description of the work and completion date, the worker\'s name (if different from the approver), and the approver\'s signature, certificate number, and kind of certificate',
    { view: 'list', title: '43.9(a) logbook entry', lines: ['(1) Description of work performed', '(2) Date of completion', '(3) Name of worker (if not approver)', '(4) Signature, certificate #, kind'] },
    '43.9(a): work description, date, worker\'s name if different, signature/cert #/kind.',
    [
      ['Under 14 CFR 43.9(a), which four things must a preventive-maintenance logbook entry contain?', 'Work description, date, worker\'s name if different, and signature/cert #/kind', ['Only the date and a dollar cost', 'Only the owner\'s name and the aircraft tail number', 'Only a mechanic stamp, nothing else']],
      ['An owner-pilot changes the spark plugs and signs the logbook themselves. What must that entry include besides the description and date?', 'The pilot\'s signature, certificate number, and the kind of certificate held', ['Nothing else is required', 'A second pilot\'s countersignature', 'The aircraft\'s original purchase price']]
    ]),
  I('entryname', 'NAME', 'Naming the worker', 'logbook', 'When the entry must name the worker',
    'Under 43.9(a)(3), the entry must give the name of the person who performed the work only if that person is different from the person approving the work (43.9(a)(4)). If the same person both did and approved the work, only the approver\'s signature, certificate number, and kind of certificate are needed.',
    'Only when the person doing the work is different from the person approving it',
    { view: 'cards', cards: [{ big: 'SAME\nPERSON', small: 'did + approved:\nno extra name' }, { big: 'DIFFERENT\nPERSON', small: 'name the\nworker too' }] },
    '43.9(a)(3): name the worker only when a different person approves the work.',
    [
      ['An owner-pilot both performs and approves their own preventive maintenance. Must the entry separately name "the person performing the work"?', 'No: only required when it differs from the approver (43.9(a)(3))', ['Yes, always, even when it is the same person', 'No, a name is never required', 'Only if a mechanic also happened to be present']]
    ]),
  I('entryscope', 'SCOP', 'What the signature approves', 'logbook', 'What the signature approves',
    'Under 43.9(a)(4), the signature "constitutes the approval for return to service only for the work performed." It does not certify the whole aircraft\'s overall condition beyond that specific work.',
    'Only the specific work performed, not the aircraft\'s overall condition',
    { view: 'cards', cards: [{ big: 'ONE\nENTRY', small: 'one piece\nof work' }, { big: 'APPROVES\nTHAT WORK', small: 'not the whole\naircraft' }] },
    '43.9(a)(4): the signature approves return to service only for the work actually performed.',
    [
      ['A pilot signs a logbook entry for replacing a spark plug. What does that signature legally approve, under 43.9(a)(4)?', 'Only that spark plug work, not the aircraft\'s overall condition', ['The aircraft\'s overall airworthiness for the next year', 'Every open discrepancy on the aircraft', 'Nothing; a mechanic must countersign it too']]
    ]),
  // ---- inspections: 100-hour vs. annual, and who signs ----
  I('annualinterval', 'A12', 'Annual inspection interval', 'inspect', 'The annual inspection: every 12 calendar months',
    'Under 14 CFR 91.409(a)(1), no person may operate an aircraft unless it has had an annual inspection, in accordance with Part 43, within the preceding 12 calendar months, approved for return to service by a person authorized under 43.7.',
    'Within the preceding 12 calendar months',
    { view: 'bars', a: { label: 'Annual\n(months)', value: 12, max: 100 }, b: { label: '100-hour\n(hours)', value: 100, max: 100 }, hl: 0 },
    '91.409(a)(1): the annual inspection is due within the preceding 12 calendar months.',
    [
      ['How often must an annual inspection be done under 14 CFR 91.409(a)(1)?', 'Within the preceding 12 calendar months', ['Within the preceding 100 hours', 'Within the preceding 6 calendar months', 'Only once, at the time of manufacture']]
    ]),
  I('hundredinterval', 'H100', '100-hour inspection interval', 'inspect', 'The 100-hour inspection: for hire and instruction',
    'Under 91.409(b), an aircraft used to carry passengers for hire, or to give flight instruction for hire in an aircraft the instructor provides, needs an annual or 100-hour inspection within the preceding 100 hours of time in service. The 100-hour limit may be exceeded by up to 10 hours while en route to the inspection, and that extra time counts toward the next 100 hours.',
    'Within the preceding 100 hours of time in service, for hire operations (passengers or flight instruction); may run up to 10 hours over while en route to the inspection',
    { view: 'bars', a: { label: 'Annual\n(months)', value: 12, max: 100 }, b: { label: '100-hour\n(hours)', value: 100, max: 100 }, hl: 1 },
    '91.409(b): 100-hour inspection is for hire use; up to 10 hrs over, en route, is OK.',
    [
      ['Who needs a 100-hour inspection in addition to the annual, under 91.409(b)?', 'Aircraft used for hire: passengers for hire, or flight instruction for hire', ['Every aircraft, with no exceptions', 'Only aircraft over 12,500 pounds', 'Only aircraft flown at night']],
      ['An aircraft needing a 100-hour inspection is at 104 hours since its last one, en route to a shop that can do it. Is this allowed?', 'Yes: up to 10 extra hours en route to the inspection are allowed', ['No: the 100-hour limit is absolute', 'Yes, with no limit on the overage', 'No: this voids the aircraft\'s airworthiness certificate permanently']]
    ]),
  I('who100', 'W100', 'Who may sign off a 100-hour', 'inspect', 'Who may sign off a 100-hour inspection',
    'Under 14 CFR 65.87(a), a certificated mechanic with an airframe and/or powerplant rating may perform the 100-hour inspection required by Part 91 and approve the aircraft for return to service. No Inspection Authorization (IA) is needed for a 100-hour.',
    'A certificated airframe & powerplant (A&P) mechanic, with no Inspection Authorization needed',
    { view: 'cards', cards: [{ big: 'A&P\nMECHANIC', small: 'airframe/\npowerplant\nrating' }, { big: 'NO IA\nNEEDED', small: 'for a\n100-hour' }] },
    '65.87(a): an A&P mechanic may sign off a 100-hour inspection; no IA required.',
    [
      ['Who may perform and approve a 100-hour inspection for return to service, under 14 CFR 65.87(a)?', 'A certificated A&P mechanic; no Inspection Authorization is needed', ['Only a mechanic who also holds an Inspection Authorization', 'Only the aircraft owner', 'Only a repair station, never an individual mechanic']]
    ]),
  I('whoannual', 'WANN', 'Who may sign off an annual', 'inspect', 'Who may sign off an annual inspection',
    'Under 14 CFR 65.95(a)(2), only the holder of an Inspection Authorization (IA) may perform an annual inspection (or a certificated repair station, or the manufacturer for its own product under 43.3(j); a plain A&P mechanic without an IA cannot sign off an annual).',
    'Only a mechanic holding an Inspection Authorization (IA) — or a certificated repair station, or the manufacturer for its own product',
    { view: 'cards', cards: [{ big: 'IA\nHOLDER', small: 'Inspection\nAuthorization' }, { big: 'PLAIN A&P\nCANNOT', small: 'sign an\nannual alone' }] },
    '65.95(a)(2): an annual needs an Inspection Authorization (IA) holder, not a plain A&P.',
    [
      ['A certificated A&P mechanic without an Inspection Authorization wants to sign off an annual inspection alone. Is this allowed under 65.95(a)(2)?', 'No: an annual inspection requires an Inspection Authorization (IA)', ['Yes: any A&P mechanic may sign an annual', 'Yes, as long as the owner is present', 'No: only the FAA itself may sign an annual']],
      ['Which inspection needs an Inspection Authorization (IA) to sign off, that a plain A&P mechanic cannot sign off alone?', 'The annual inspection', ['The 100-hour inspection', 'Neither; both need an IA', 'Neither; neither needs an IA']]
    ]),
  I('entry4311', 'E311', 'The inspection record entry', 'inspect', 'The inspection record entry (43.11)',
    'Under 14 CFR 43.11(a), the person approving or disapproving an aircraft after a Part 91 inspection must enter: (1) the type of inspection and a brief description of its extent; (2) the date of the inspection and the aircraft\'s total time in service; (3) the signature, certificate number, and kind of certificate held by the approving person; and (4), if airworthy, a statement certifying the aircraft was inspected and found airworthy.',
    'The type and extent of the inspection, the date and aircraft total time in service, the signature/certificate number/kind of certificate, and an airworthy-condition statement',
    { view: 'list', title: '43.11(a) inspection entry', lines: ['(1) Type & extent of inspection', '(2) Date + total time in service', '(3) Signature, cert #, kind', '(4) Airworthy-condition statement'] },
    '43.11(a): type/extent, date + total time, signature/cert #/kind, airworthy statement.',
    [
      ['An inspection entry under 43.11(a) must include the date and what else, that a routine maintenance entry under 43.9 does not require?', 'The aircraft\'s total time in service', ['The aircraft\'s purchase price', 'The pilot\'s home address', 'The weather at the time of inspection']],
      ['If the aircraft is found airworthy after an annual inspection, what must the entry include per 43.11(a)(4)?', 'A statement certifying it was inspected and found airworthy', ['Nothing extra; the signature alone is enough', 'A list of every part on the aircraft', 'The next scheduled oil change date']]
    ]),
  // ---- airworthiness directives (AD) ----
  I('addef', 'ADDF', 'What an AD is', 'ad', 'What an airworthiness directive is',
    'Under 14 CFR 39.3, airworthiness directives are legally enforceable rules issued by the FAA that apply to aircraft, aircraft engines, propellers, and appliances.',
    'A legally enforceable FAA rule applying to aircraft, engines, propellers, or appliances',
    { view: 'cards', cards: [{ big: 'AD', small: 'airworthiness\ndirective' }, { big: 'LEGALLY\nENFORCEABLE', small: 'FAA\nrule' }] },
    '39.3: an AD is a legally enforceable FAA rule for aircraft, engines, propellers, or appliances.',
    [
      ['Under 14 CFR 39.3, what is an airworthiness directive (AD)?', 'A legally enforceable FAA rule for aircraft, engines, propellers, or appliances', ['A voluntary manufacturer service bulletin', 'A non-binding safety recommendation', 'An insurance company requirement']]
    ]),
  I('adresponsible', 'ADOW', 'Who is responsible for AD compliance', 'ad', 'Who is responsible for AD compliance',
    'Under 14 CFR 91.403(a), the owner or operator of an aircraft is primarily responsible for keeping it airworthy, including compliance with Part 39 (airworthiness directives). An aircraft is not airworthy if an applicable AD has not been complied with.',
    'The owner or operator of the aircraft',
    { view: 'cards', cards: [{ big: 'OWNER OR\nOPERATOR', small: 'primarily\nresponsible' }, { big: 'COMPLY\nWITH PART 39', small: 'to stay\nairworthy' }] },
    '91.403(a): the owner/operator is primarily responsible for AD compliance.',
    [
      ['Under 14 CFR 91.403(a), who is primarily responsible for making sure an aircraft complies with its applicable airworthiness directives?', 'The owner or operator of the aircraft', ['The mechanic who last worked on it', 'The FAA', 'The aircraft manufacturer, for the life of the aircraft']]
    ]),
  I('adviolation', 'ADVI', 'Flying with a non-complied AD', 'ad', 'Operating with a non-complied AD',
    'Under 14 CFR 39.7, anyone who operates a product (aircraft, engine, propeller, or appliance) that does not meet the requirements of an applicable airworthiness directive is in violation of that section.',
    'It is a violation of 14 CFR 39.7 to operate it',
    { view: 'cards', cards: [{ big: 'AD NOT\nCOMPLIED', small: 'with an\napplicable AD' }, { big: 'OPERATING\n= VIOLATION', small: '14 CFR\n39.7' }] },
    '39.7: operating a product that does not meet an applicable AD is a violation of that section.',
    [
      ['An aircraft has an overdue, applicable airworthiness directive that has not been complied with. Under 14 CFR 39.7, what happens if it is flown anyway?', 'Operating it is a violation of 39.7', ['Nothing, as long as the owner intends to fix it soon', 'It is only a problem if the AD involves the engine', 'It becomes a violation only after an accident']]
    ]),
  I('adrecord', 'ADRC', 'The AD status record', 'ad', 'The AD status record',
    'Under 14 CFR 91.417(a)(2)(v), the owner or operator must keep records showing the current status of applicable airworthiness directives, including, for each: the method of compliance, the AD number and revision date, and (if the AD requires recurring action) the time and date when the next action is required.',
    'For each applicable AD: the method of compliance, the AD number and revision date, and, if recurring, when the next action is due',
    { view: 'list', title: '91.417(a)(2)(v) AD status record', lines: ['Method of compliance', 'AD number and revision date', 'Next due time/date if recurring'] },
    '91.417(a)(2)(v): record the method, AD number/revision date, and next due date if recurring.',
    [
    ['Under 91.417(a)(2)(v), the AD records must show, for each applicable AD, which three things?', 'Method, AD number & revision date, and next due date if recurring', ['Only the AD number, nothing else', 'Only the date the aircraft was purchased', 'Only the mechanic\'s phone number']]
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

const GROUP_IDS = ['who', 'list', 'logbook', 'inspect', 'ad'];
const POOLS = Object.fromEntries(GROUP_IDS.map((g) => [g, ITEMS.filter((i) => i.group === g).map((i) => i.id)]));

export const course = {
  id: 'maintenance',
  kind: 'visual',
  title: 'Preventive maintenance',
  summary: 'What an owner-pilot may legally do under 14 CFR Part 43 Appendix A (tires, shock struts, safety wire, lubrication, hydraulic fluid, seats, cowling, spark plugs, filters, batteries, and more — and the "no complex assembly" limit), the required logbook entry (43.9), 100-hour vs. annual inspections and who may sign each off, and airworthiness directive (AD) compliance basics. A study aid, not legal advice.',
  items: ITEMS,
  pools: { ...POOLS, all: ITEMS.map((i) => i.id) },
  startSet: { who: 2, list: 3, logbook: 2, inspect: 2, ad: 2 },
  levels: [
    { id: 'who', title: 'Who may do it', pool: 'who', single: true, make: (ctx) => makePrompt(ctx.pick('who').id, ctx.rng) },
    { id: 'list', title: 'The Appendix A(c) task list', pool: 'list', single: true, make: (ctx) => makePrompt(ctx.pick('list').id, ctx.rng) },
    { id: 'logbook', title: 'The logbook entry', pool: 'logbook', single: true, make: (ctx) => makePrompt(ctx.pick('logbook').id, ctx.rng) },
    { id: 'inspect', title: '100-hour vs. annual', pool: 'inspect', single: true, make: (ctx) => makePrompt(ctx.pick('inspect').id, ctx.rng) },
    { id: 'ad', title: 'Airworthiness directives', pool: 'ad', single: true, make: (ctx) => makePrompt(ctx.pick('ad').id, ctx.rng) }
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
    { title: '14 CFR Part 43, including Appendix A (eCFR, full text fetched 2026-12-31, title 14 issue date 2026-12-28): 43.3 persons authorized, 43.7 return to service, 43.9 maintenance record content, 43.11 inspection record content, Appendix A(c) preventive maintenance task list', url: 'https://www.ecfr.gov/current/title-14/chapter-I/subchapter-C/part-43' },
    { title: '14 CFR 65.87 and 65.95 (eCFR): who may sign a 100-hour inspection vs. who needs an Inspection Authorization for an annual', url: 'https://www.ecfr.gov/current/title-14/chapter-I/subchapter-D/part-65' },
    { title: '14 CFR 91.403, 91.409 and 91.417 (eCFR): airworthiness responsibility, inspection intervals, and maintenance/AD records', url: 'https://www.ecfr.gov/current/title-14/chapter-I/subchapter-F/part-91' },
    { title: '14 CFR Part 39 (eCFR): definition of an airworthiness directive and the effect of non-compliance', url: 'https://www.ecfr.gov/current/title-14/chapter-I/subchapter-B/part-39' }
  ]
};

export default course;
