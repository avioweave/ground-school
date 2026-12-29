// Emergencies scenarios: short situations that need several of the course's
// facts at once. Each line is backed by the item texts and their sources:
// AFH FAA-H-8083-3C chapter 18 (emergency landings, precautionary landing for
// "gradually developing engine trouble", fires, emergency descents) and
// chapter 9, PHAK FAA-H-8083-25C chapters 7 and 16, AIM 6-2 and 6-3.
// Nothing here is unverified.
export const SCENARIOS = [
  { id: 'quit-cruise', items: ['glide', 'field', 'restart'],
    q: 'Cruising at 3,500 ft, the engine suddenly quits. A long, smooth field lies 2 miles ahead, into the wind. What is your first move?',
    right: 'Pitch for best glide speed and trim', wrong: ['Try to restart before anything else', 'Turn back to the airport 10 miles behind', 'Call ATC before touching the controls'],
    why: 'Fly the airplane first: best glide buys the most time and distance; then the field, then the restart checks.' },
  { id: 'oil-pressure', items: ['partial', 'types', 'field'],
    q: 'At 3,500 ft, the oil pressure is dropping and the engine still runs. A good field is 4 miles behind you. What is your first move?',
    right: 'Turn toward the field while the engine runs', wrong: ['Press on to the destination 30 miles ahead', 'Climb higher first and watch the gauges', 'Shut the engine down now and glide there'],
    why: 'Engine trouble that is developing calls for a precautionary landing while power remains (AFH chapter 18).' },
  { id: 'low-takeoff', items: ['aftertko', 'energy'],
    q: 'The engine quits at 400 ft just after takeoff. The runway is behind you; open fields lie ahead and a little to the left. Best plan?',
    right: 'Lower the nose, land ahead with small turns', wrong: ['Turn back to the runway at once, steeply', 'Pull the nose up to hold your altitude', 'Make a steep turn to look for a field behind'],
    why: 'Down low a turn back loses too much height and risks a stall; land ahead under control, as slowly as you can.' },
  { id: 'fire-out', items: ['enginefire', 'master', 'descent'],
    q: 'Engine fire at 4,500 ft. You pulled the mixture to idle cutoff and shut off the fuel, and the flames are out. The airport is 6 miles away. Next?',
    right: 'Leave it off and plan a forced landing', wrong: ['Restart the engine to reach the airport', 'Turn the fuel back on to clear the lines', 'Climb to get more gliding range first'],
    why: 'A restart could feed the fire again; with the fire out, glide to a forced landing.' },
  { id: 'hot-radio', items: ['elecfire', 'cabinfire'],
    q: 'You smell burning insulation and see light smoke; one radio is too hot to touch. What first?',
    right: 'Switch that radio off and pull its breaker', wrong: ['Open every vent wide before anything else', 'Turn every switch on to find the fault', 'Pull the mixture to idle cutoff at once'],
    why: 'Isolate the faulty circuit to cut the fire\'s power; master and alternator off only if you cannot find it.' },
  { id: 'lost-sunset', items: ['lowfuel', 'fivec', 'types'],
    q: 'Lost over farmland with about 15 minutes of fuel left, the sun setting and no airport in sight. A long, smooth field is below. Best plan?',
    right: 'Land in that field by choice, now', wrong: ['Keep searching until you find an airport', 'Climb high and circle until help arrives', 'Turn off the engine to save fuel'],
    why: 'Lost, low on fuel and losing daylight: land by choice while you have power, not when the tanks are dry.' },
  { id: 'lost-low', items: ['getHelp', 'freq', 'lostclimb'],
    q: 'Lost at 1,500 ft above hilly ground with plenty of fuel and clear sky above. Nobody answers on the last frequency. What first?',
    right: 'Climb, then call on 121.5', wrong: ['Descend to read the road signs', 'Fly straight until a town appears', 'Turn off the radio to save the battery'],
    why: 'Higher up your radio reaches farther and radar can see you; 121.5 is watched by many facilities.' },
  { id: 'assured', items: ['touchdown', 'field'],
    q: 'Engine out, gliding on final to the field you chose. You will clearly make it. What do you do before touchdown?',
    right: 'Fuel and ignition off; touch down slowly', wrong: ['Leave everything on in case the engine restarts', 'Speed up for a firmer touchdown', 'Turn to a field farther away to check it'],
    why: 'Once landing is assured, fuel and ignition off lower the fire risk; the slowest safe touchdown means the least energy.' }
];
