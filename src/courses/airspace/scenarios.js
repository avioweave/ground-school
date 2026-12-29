// Airspace scenarios on the fictional chart (NOT FOR NAVIGATION): position,
// altitude and what ATC said, all at once. Backed by the item texts and their
// sources: AIM 3-2-3 (Class B clearance), 3-2-4 and 3-2-5 (two-way radio
// communication for Class C and D), the Chart Users' Guide (the numbers).
// Nothing here is unverified.
export const SCENARIOS = [
  { id: 'shelf-standby', items: ['c-shelf', 'enter-cd'],
    q: 'You approach Port Halden\'s outer Class C ring (51 over 23) at 3,000 ft MSL and call. Approach answers: "Aircraft calling Port Halden Approach, stand by." What now?',
    right: 'Stay outside until they use your callsign', wrong: ['Go in: they answered, so you may enter', 'Go in: 3,000 ft is under the Class C shelf', 'Go in, and squawk 7600 to be safe'],
    why: '3,000 ft is inside the 2,300-5,100 ft shelf, and two-way radio needs your callsign; stay outside.' },
  { id: 'over-d', items: ['d-box', 'enter-cd'],
    q: 'You will fly over Cedar Gap airport (37 in a dashed box) at 4,500 ft MSL, VFR, without talking to the tower. Do you need to call?',
    right: 'No: 4,500 ft is above the Class D ceiling', wrong: ['Yes: you always call over a tower airport', 'Yes: 4,500 ft is inside the Class D', 'Only if it is night'],
    why: 'The box means Class D up to 3,700 ft MSL; at 4,500 ft you are above it.' },
  { id: 'radar-contact', items: ['enter-b', 'cls-b'],
    q: 'Near a Class B, the controller says: "November 123AB, radar contact, maintain VFR." Your route goes through the Class B. May you enter?',
    right: 'No: wait for a Class B clearance', wrong: ['Yes: radar contact is enough to enter', 'Yes: they answered with your callsign', 'Yes, if you stay below 10,000 ft'],
    why: 'Radar contact is not a clearance; Class B needs "cleared into the Class Bravo airspace" (AIM 3-2-3).' }
];
