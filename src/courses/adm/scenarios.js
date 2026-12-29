// Decision-making scenarios: short situations that need several of the
// course's facts at once. Backed by the item texts and their sources: PHAK
// FAA-H-8083-25C chapter 2 (hazardous attitudes, PAVE, IMSAFE, 3P, CARE, TEAM,
// operational pitfalls, external pressures), the Risk Management Handbook
// FAA-H-8083-2A (risk matrix, personal minimums), AIM 8-1-1 (fitness for
// flight, medication) and AFH FAA-H-8083-3C chapter 9 (go-arounds).
// Nothing here is unverified.
export const SCENARIOS = [
  { id: 'dinner', items: ['external', 'getthere'],
    q: 'Friends are waiting for you at dinner across the state. The forecast now shows clouds lowering along your route, below your personal minimums. Best choice?',
    right: 'Delay or cancel; tell them you will be late', wrong: ['Leave right now, before it gets any worse', 'Go, and fly lower under the clouds if needed', 'Let a passenger make the call for you'],
    why: 'Pressure to arrive feeds get-there-itis; plan for delays and accept them (PHAK chapter 2).' },
  { id: 'cold-pills', items: ['imsafe', 'minimums'],
    q: 'You slept 4 hours, have a head cold and took a cold medicine this morning. The weather is perfect. Should you fly?',
    right: 'No: illness, medicine and fatigue rule it out', wrong: ['Yes: the weather is perfect for flying', 'Yes, after a strong cup of coffee first', 'Yes, if you stay in the traffic pattern'],
    why: 'IMSAFE checks the pilot, not the weather: Illness, Medication and Fatigue are each reasons to stay home.' },
  { id: 'lowering', items: ['scud', 'vfrimc'],
    q: 'The clouds keep lowering. You have come down from 2,500 to 1,200 ft above the ground to stay under them, and it looks darker ahead. What now?',
    right: 'Turn back toward the better weather', wrong: ['Go lower to keep the ground in sight', 'Climb into the clouds and level off', 'Speed up to get through it sooner'],
    why: 'Following a dropping cloud deck is scud running; turn around or land before you are trapped.' },
  { id: 'shortcut', items: ['anti', 'principles'],
    q: 'A pilot thinks: "That airspace rule is silly. Nobody will notice if I cut through." Which attitude is it, and what is its antidote?',
    right: 'Anti-authority: follow the rules', wrong: ['Macho: taking chances is foolish', 'Impulsivity: not so fast, think first', 'Resignation: I can make a difference'],
    why: 'Seeing rules as silly is anti-authority; the antidote is "Follow the rules. They are usually right."' },
  { id: 'nick', items: ['hazard', 'matrix', 'severity'],
    q: 'Preflight: a nick in a propeller blade. A crack could occasionally follow, and a failed blade would be catastrophic. What does the risk matrix say?',
    right: 'High risk: no-go until it is fixed', wrong: ['Medium risk: go, and keep an eye on it', 'Low risk: small nicks are normal wear', 'No risk at all until it actually cracks'],
    why: 'Occasional likelihood with catastrophic severity is high risk: no-go unless the risk is lowered (RMH 2A).' },
  { id: 'dare', items: ['peer', 'macho', 'minimums'],
    q: 'Two club pilots just took off into a gusty crosswind beyond your personal limit and tease you to follow. What do you do?',
    right: 'Stay down: your limits are your own', wrong: ['Go: if they can handle it, so can you', 'Go now, but only once around the pattern', 'Let them decide for you over the radio'],
    why: 'Deciding to match others instead of the facts is peer pressure; your personal minimums still apply.' },
  { id: 'crosswind', items: ['team', 'minimums'],
    q: 'Today\'s crosswind is 12 knots. The flight manual allows 15, but you have only practiced up to 8. You still want the practice. Which choice lowers the risk?',
    right: 'Mitigate: fly it with an instructor', wrong: ['Accept: go alone, it is within the manual', 'Transfer: ask the tower to decide for you', 'Ignore it: crosswind limits are only advice'],
    why: 'Flying with an instructor mitigates the risk; alone, your limit stays 8 knots until more training.' },
  { id: 'high-final', items: ['behind', 'nocheck'],
    q: 'Busy pattern: the turn to base surprised you, you missed the landing checklist, and you are high and fast on final. Safest move?',
    right: 'Go around and set up again', wrong: ['Dive at the runway to make it', 'Land long and brake hard', 'Skip the checklist this one time'],
    why: 'Surprised and unready means behind the aircraft; a go-around buys time to catch up and run the checklist.' }
];
