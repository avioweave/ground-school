// Weather hazards: how the mechanics behind dangerous weather work and how
// to recognize them in flight - atmospheric stability, front hazards,
// thunderstorm life cycle and hazards, structural icing, fog formation,
// wind shear and mountain wave/rotor. This is the hazard-mechanics half of
// weather ground school; the companion `weather` course covers reading
// METARs/TAFs, basic cloud and front symbols and VFR minimums. Carburetor
// icing is covered in the `systems` course and is not repeated here.
// Sourced from the Aviation Weather Handbook (FAA-H-8083-28B) and the
// Pilot's Handbook of Aeronautical Knowledge (FAA-H-8083-25C) chapter 12,
// Weather Theory - fetched and checked against the current PDFs, not
// written from memory.

import { sceneHtml } from './draw.js';

const shuffle = (rng, list) => { const a = list.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const pick = (rng, list) => list[Math.floor(rng() * list.length)];
const uniq = (a) => [...new Set(a)];

// ---------------- items ----------------
const I = (id, short, label, group, title, text, scene) => ({ id, short, label, group, title, text, scene });
export const ITEMS = [
  // Atmospheric stability (PHAK ch. 12, "Atmospheric Stability")
  I('stab-lapse', 'LAPS', 'Lapse rates', 'stability', 'Lapse rates: how fast rising air cools',
    'As air rises it expands and cools; as it sinks it is compressed and warms. This is adiabatic cooling/heating. Unsaturated (dry) air cools about 3\u00b0C per 1,000 ft (the dry adiabatic lapse rate); saturated (moist, cloudy) air cools more slowly, about 1.1\u00b0C to 2.8\u00b0C per 1,000 ft, because condensing water releases heat. The standard atmosphere itself averages about 2\u00b0C per 1,000 ft.',
    { stability: 'stable' }),
  I('stab-compare', 'STAB', 'Stable vs. unstable air', 'stability', 'Stable and unstable air',
    'A stable atmosphere resists vertical motion: a lifted parcel of air cools faster than the air around it, so it sinks back and small disturbances damp out. An unstable atmosphere does the opposite: a lifted parcel stays warmer than its surroundings and keeps rising on its own, producing turbulence, towering clouds and showers or thunderstorms. Cool, dry air tends to be stable; warm, moist air is the most unstable.',
    { stability: 'unstable' }),
  I('stab-inversion', 'INV', 'Temperature inversion', 'stability', 'Temperature inversion',
    'Normally temperature drops with altitude. A temperature inversion is the opposite: a shallow layer where temperature rises with altitude, often on a clear, calm night as the ground cools the air just above it. The warmer air above acts like a lid, trapping cooler air, haze, smoke and moisture below it and often producing fog or low clouds.',
    { stability: 'inversion' }),
  // Fronts (PHAK ch. 12, "Fronts")
  I('front-warm', 'WARM', 'Warm front hazards', 'fronts', 'Warm front: slow-moving, low ceilings ahead',
    'A warm front is warm air sliding up and over colder air it is replacing, moving slowly (10-25 mph). Ahead of it, expect cirriform and stratiform clouds, fog and low ceilings with poor visibility in rain or drizzle, lasting up to a day or two as the front approaches; cumulonimbus and thunderstorms can be embedded in summer. It can take a long time to pass, so plan to wait it out rather than push under it.',
    { front: 'warm' }),
  I('front-cold', 'COLD', 'Cold front hazards', 'fronts', 'Cold front: fast-moving, a narrow violent band',
    'A cold front is cold, dense air plowing under warmer air, moving faster (25-30 mph, sometimes up to 60). It forces the warm air up quickly, building towering cumulus and cumulonimbus in a narrow band along the front: heavy showers, gusty winds, hail, and sometimes a squall line or tornadoes. The violent weather is concentrated right at the front and clears quickly behind it, unlike a warm front\u2019s long buildup.',
    { front: 'cold' }),
  I('front-stationary', 'STAT', 'Stationary front', 'fronts', 'Stationary front: weather that parks for days',
    'A stationary front forms when two air masses meet with neither one advancing. The boundary stops moving and the mixed warm-front and cold-front style weather - low ceilings, poor visibility, periods of rain - can sit over the same area for several days until one air mass finally wins out.',
    { front: 'stationary' }),
  I('front-occluded', 'OCCL', 'Occluded front', 'fronts', 'Occluded front: a cold front catching a warm front',
    'An occluded front happens when a faster cold front catches up to a slower warm front and lifts it off the ground. Warm-front weather (low clouds, rain) arrives first, immediately followed by cold-front weather (showers, gusty winds); if the lifted air is unstable, embedded thunderstorms, rain and fog are likely - a mix of both fronts\u2019 hazards along one boundary.',
    { front: 'occluded' }),
  // Thunderstorms (PHAK ch. 12, "Thunderstorms")
  I('ts-stages', 'STG', 'Thunderstorm life-cycle stages', 'thunderstorm', 'Three stages: cumulus, mature, dissipating',
    'Every thunderstorm passes through three stages. Cumulus: moisture and instability drive a strong updraft, building the cloud, with no precipitation reaching the ground yet. Mature (about 15 minutes in, the most violent stage): rain or hail becomes too heavy to support, falling and dragging air down, so strong updrafts and downdrafts exist side by side - the most violent turbulence and hazards. Dissipating: downdrafts spread out and overcome the updraft, the top spreads into an anvil shape, and the storm weakens.',
    { tsStage: 'mature' }),
  I('ts-hazards', 'HAZ', 'Thunderstorm hazards & clearance', 'thunderstorm', 'Stay well clear of a thunderstorm',
    'A single thunderstorm can contain severe turbulence, hail, damaging lightning, heavy rain, and updrafts and downdrafts exceeding 3,000 feet per minute; you cannot tell which hazards a given storm has by looking at it. Light aircraft cannot fly over a severe thunderstorm (tops can reach 50,000-60,000 ft) or safely under one; the rule of thumb is to stay at least 20 nautical miles away from a storm showing severe or extreme radar echoes, since hail can fall well outside the cloud.',
    { tsHazard: 'hail' }),
  I('ts-microburst', 'MBST', 'Microbursts & gust fronts', 'thunderstorm', 'Microbursts and gust fronts: sudden wind shear',
    'A microburst is a strong, localized downdraft under a thunderstorm, 1-2 miles across, that spreads out at the surface; it can produce headwind-to-tailwind shifts of 30-90 knots and downdrafts up to 6,000 feet per minute, dropping an airplane\u2019s performance drastically within seconds. A gust front is the leading edge of this outflow air, often well ahead of the storm\u2019s rain, bringing a sudden, gusty wind shift and turbulence even before the storm itself arrives.',
    { tsHazard: 'microburst' }),
  I('ts-hail', 'HAIL', 'Hail', 'thunderstorm', 'Hail: ice built up by repeated updrafts',
    'Hail forms when supercooled drops freeze and other drops keep freezing onto them as the storm\u2019s updrafts and downdrafts carry the growing ice up and down, sometimes to sizes larger than a softball. Hail competes with turbulence as a thunderstorm\u2019s greatest hazard to aircraft, and can fall in clear air several miles from the storm, so rain at the surface does not mean the air above is free of hail.',
    { tsHazard: 'hail' }),
  I('ts-lightning', 'LTNG', 'Lightning', 'thunderstorm', 'Lightning: a hazard anywhere in or near the storm',
    'A lightning strike can puncture the skin of an airplane and damage radios and navigation equipment; nearby lightning can also blind a pilot at night and induce errors in the magnetic compass, and its discharges can disrupt low- and medium-frequency radio communication. Severe storms generally produce more frequent lightning, but any thunderstorm can produce a dangerous strike.',
    { tsHazard: 'lightning' }),
  // Structural icing (AWH ch. 20, "Icing"; PHAK ch. 12 low clouds/icing mention). Carburetor icing: see the systems course.
  I('icing-rime', 'RIME', 'Rime ice', 'icing', 'Rime ice: rough, milky, instant freezing',
    'Rime ice forms when small, supercooled water droplets freeze almost instantly on striking the airplane, trapping air and producing rough, milky, opaque ice that grows forward into the airstream. It is the most frequently reported icing type and favors colder temperatures and smaller droplets; its jagged texture disrupts airflow over the wing.',
    { icing: 'rime' }),
  I('icing-clear', 'CLR', 'Clear (glaze) ice', 'icing', 'Clear ice: glossy, slow freezing, the most dangerous',
    'Clear (glaze) ice forms when large, supercooled droplets freeze slowly: only part of the drop freezes on impact while the rest flows back and smears over the surface before it freezes, so it is glossy, denser and harder to see than rime. It often builds horn-shaped ridges near the leading edge that disrupt a larger area of airflow than rime ice, and freezing rain/drizzle (supercooled large drops) is a particularly hazardous source of it.',
    { icing: 'clear' }),
  I('icing-mixed', 'MIX', 'Mixed ice', 'icing', 'Mixed ice: rime and clear together',
    'Mixed ice is a combination of rime and clear ice, forming as droplet size, liquid water content and temperature vary in small pockets along the flight path. It shows as layers of relatively clear and opaque ice, and shares clear ice\u2019s hazards: it can spread beyond the reach of de-ice or anti-ice equipment and is harder to remove than rime alone.',
    { icing: 'mixed' }),
  I('icing-conditions', 'COND', 'When structural icing forms', 'icing', 'Icing needs supercooled water and 0\u00b0C or colder',
    'Structural icing needs visible moisture (cloud or precipitation) made of supercooled water droplets and an airframe temperature at or below freezing; most icing occurs between 0\u00b0C and -20\u00b0C, with about half of reports between -8\u00b0C and -12\u00b0C, commonly near 10,000 ft. In general rime favors colder air, clear ice favors air warmer than about -10\u00b0C, and mixed ice falls in between - general guidance, not a guarantee.',
    { icing: 'mixed' }),
  I('icing-effect', 'EFCT', 'What icing does to the airplane', 'icing', 'Icing: lift down, drag up, control risk',
    'Even ice no thicker than coarse sandpaper on the wing\u2019s leading edge or upper surface can cut lift by up to 30 percent and raise drag by up to 40 percent, and larger buildups are worse; the actual weight of the ice matters far less than the airflow disruption it causes. Adding power and raising the nose to compensate increases the angle of attack, letting more ice collect on the underside - in moderate-to-severe icing an airplane can stall at a higher speed and lower angle of attack than normal, or become uncontrollable.',
    { icing: 'clear' }),
  // Fog (PHAK ch. 12, "Fog")
  I('fog-radiation', 'RAD', 'Radiation fog', 'fog', 'Radiation fog: clear, calm nights in low ground',
    'Radiation fog forms on clear nights with little or no wind, typically in low-lying valleys, as the ground radiates away heat and cools the air just above it to its dew point. It usually burns off within a few hours after sunrise as the ground warms; fog less than 20 feet thick is called ground fog.',
    { fog: 'radiation' }),
  I('fog-advection', 'ADV', 'Advection fog', 'fog', 'Advection fog: warm moist air over a cold surface',
    'Advection fog forms when a layer of warm, moist air moves over a colder surface; unlike radiation fog, it needs wind to form - winds up to about 15 knots help it form and intensify, while winds above about 15 knots usually lift it into low stratus instead. It is common where sea breezes carry moist air over cooler land, and can persist for days rather than burning off with the morning sun.',
    { fog: 'advection' }),
  I('fog-upslope', 'UPSL', 'Upslope fog', 'fog', 'Upslope fog: moist air forced up rising terrain',
    'Upslope fog forms when moist, stable air is forced to rise over sloping terrain such as a mountain range, cooling as it climbs until it reaches saturation. Like advection fog it needs wind to form and sustain it, and it may not clear with the morning sun; it can extend to greater heights than radiation fog.',
    { fog: 'upslope' }),
  I('fog-steam', 'STM', 'Steam fog (sea smoke)', 'fog', 'Steam fog: cold dry air over much warmer water',
    'Steam fog (sea smoke) forms when cold, dry air moves over much warmer water; the water evaporates into the cold air and rises, looking like smoke rising off the surface. It is common over water bodies in the coldest part of the year and is commonly linked with low-level turbulence and icing.',
    { fog: 'steam' }),
  // Wind shear (PHAK ch. 12, "Low-Level Wind Shear")
  I('windshear-lowlevel', 'SHR', 'Low-level wind shear', 'windmtn', 'Low-level wind shear: close to the ground, close to danger',
    'Wind shear is a sudden, drastic change in wind speed and/or direction over a very short distance, and it can occur at any altitude, but low-level wind shear is especially hazardous because of how close the aircraft is to the ground when it happens. It is commonly linked with passing fronts, thunderstorms (microbursts), temperature inversions and strong winds aloft; a tailwind quickly becoming a headwind raises airspeed, while a headwind becoming a tailwind suddenly drops it - either way the pilot must react at once.',
    { tsHazard: 'microburst' }),
  // Mountain wave / rotor (AWH ch. 16, "Mountain Weather")
  I('mtn-wave', 'WAVE', 'Mountain wave', 'windmtn', 'Mountain wave: turbulence far from the mountain',
    'When strong wind crosses a mountain range, it can set up a standing wave downwind of the ridge, much like water flowing over a rock in a stream. A vertically propagating wave can carry its effects to great heights (sometimes over 60,000 ft) well above the actual mountain, and if the wave \u201cbreaks\u201d it produces localized updrafts, downdrafts and turbulence that can affect an aircraft at virtually any altitude in the area, plus strong downslope winds on the lee side.',
    { mountain: 'wave' }),
  I('mtn-rotor', 'ROTR', 'Mountain wave rotor', 'windmtn', 'Rotor: severe turbulence near or below ridge level',
    'A rotor is a horizontal, often invisible band of rotating air that develops near or below ridge level on the lee side of a mountain, under a wave crest. It can bring severe to extreme turbulence and wind shear, and the rolling motion can exceed an aircraft\u2019s roll control authority; rotor zones should always be avoided, and from a distance a rotor cloud can look deceptively like an ordinary cumulus cloud.',
    { mountain: 'rotor' }),
  I('mtn-lenticular', 'LENT', 'Standing lenticular clouds', 'windmtn', 'Lenticular clouds: the visible sign of mountain wave',
    'Standing lenticular clouds are smooth, lens-shaped clouds that form in the crest of a mountain wave and stay almost fixed in place even in strong wind, since air is constantly flowing through the stationary wave pattern. Seeing one (or a stack of several) over or downwind of mountains is a visual warning of strong mountain wave activity and probable turbulence below and around it, even on an otherwise clear day.',
    { mountain: 'lenticular' })
];

// One short line shown after a miss (<= 110 characters).
export const MISS = {
  'stab-lapse': 'Dry air cools about 3\u00b0C/1,000 ft rising; moist air cools more slowly, 1.1-2.8\u00b0C/1,000 ft.',
  'stab-compare': 'Stable air resists vertical motion; unstable air keeps rising once lifted, building turbulence.',
  'stab-inversion': 'An inversion is a layer where temperature rises with altitude, trapping air and haze below it.',
  'front-warm': 'Warm fronts move slowly: long low ceilings, poor visibility and rain ahead of the front.',
  'front-cold': 'Cold fronts move fast: a narrow, violent band of showers, gusts and hail, then clearing.',
  'front-stationary': 'Neither air mass advances; mixed front weather can sit over an area for days.',
  'front-occluded': 'A fast cold front catches a warm front, lifting it: warm-front weather then cold-front weather.',
  'ts-stages': 'Cumulus builds, mature is most violent (up and down drafts together), dissipating weakens.',
  'ts-hazards': 'Stay at least 20 NM from a severe thunderstorm; hail and turbulence can extend beyond the cloud.',
  'ts-microburst': 'A microburst: a strong, spreading downdraft; a gust front can arrive well ahead of the rain.',
  'ts-hail': 'Repeated up-and-down drafts grow hail; it can fall in clear air miles from the storm.',
  'ts-lightning': 'Lightning can strike anywhere in or near a thunderstorm and damage radios or the compass.',
  'icing-rime': 'Rime ice: rough, milky, opaque \u2013 small droplets freezing almost instantly.',
  'icing-clear': 'Clear (glaze) ice: glossy and smooth or lumpy \u2013 large droplets freezing slowly, very hazardous.',
  'icing-mixed': 'Mixed ice is layers of rime and clear ice together, from varying droplet size and temperature.',
  'icing-conditions': 'Icing needs supercooled moisture and 0\u00b0C or colder; most occurs between 0\u00b0C and -20\u00b0C.',
  'icing-effect': 'Even sandpaper-rough ice can cut lift 30% and add 40% drag; it can also raise the stall speed.',
  'fog-radiation': 'Radiation fog: clear, calm night, low ground cools; usually burns off after sunrise.',
  'fog-advection': 'Advection fog: warm moist air over a cold surface; needs wind, may linger for days.',
  'fog-upslope': 'Upslope fog: moist air forced up rising terrain; needs wind, may not burn off with the sun.',
  'fog-steam': 'Steam fog (sea smoke): cold dry air over much warmer water, looking like rising smoke.',
  'windshear-lowlevel': 'Low-level wind shear is especially dangerous near the ground; fronts, storms, inversions cause it.',
  'mtn-wave': 'A mountain wave can carry turbulence to great heights, far above and downwind of the ridge.',
  'mtn-rotor': 'A rotor is severe turbulence near or below ridge level on the lee side \u2013 always avoid it.',
  'mtn-lenticular': 'Lens-shaped standing lenticular clouds mark a mountain wave crest and warn of turbulence.'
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

const STABILITY = {
  'stab-lapse': (item, rng) => pick(rng, [
    () => choose(item, { q: 'Rising, unsaturated (dry) air cools at about what rate?', right: '3\u00b0C per 1,000 ft',
      wrong: ['1\u00b0C per 1,000 ft', '6\u00b0C per 1,000 ft', '0.5\u00b0C per 1,000 ft'] }, rng),
    () => choose(item, { q: 'Why does saturated (moist, cloudy) air cool more slowly than dry air as it rises?', right: 'Condensing water releases heat into the rising air',
      wrong: ['It is denser than dry air', 'It absorbs sunlight', 'It mixes with the ground below it'] }, rng),
    () => choose(item, { q: 'What is the adiabatic process?', right: 'Temperature change from expansion (rising) or compression (sinking), with no heat added or removed',
      wrong: ['Heat added by the sun to a rising parcel', 'Heat lost to the ground by conduction', 'A change caused only by condensation'] }, rng)
  ])(),
  'stab-compare': (item, rng) => pick(rng, [
    () => choose(item, { q: 'A parcel of air is lifted and cools faster than the air around it, so it sinks back. The atmosphere here is:', right: 'Stable',
      wrong: ['Unstable', 'Saturated', 'In an inversion'] }, rng),
    () => choose(item, { q: 'Warm, moist tropical air is typically:', right: 'The most unstable kind of air',
      wrong: ['The most stable kind of air', 'Immune to turbulence', 'Only found at high altitude'] }, rng),
    () => choose(item, { q: 'What does unstable air tend to produce?', right: 'Turbulence, towering clouds and showers or thunderstorms',
      wrong: ['Smooth air and poor visibility', 'Only high, thin cirrus clouds', 'Calm, clear skies'] }, rng)
  ])(),
  'stab-inversion': (item, rng) => pick(rng, [
    () => choose(item, { q: 'A temperature inversion is a layer where:', right: 'Temperature rises with altitude instead of falling',
      wrong: ['Temperature falls faster than normal with altitude', 'Pressure rises with altitude', 'Wind reverses direction every few minutes'] }, rng),
    () => choose(item, { q: 'A surface inversion commonly forms:', right: 'On a clear, calm night as the ground cools the air above it',
      wrong: ['On a windy, overcast afternoon', 'Only over the ocean', 'Only above 20,000 ft'] }, rng),
    () => choose(item, { q: 'What can an inversion layer trap close to the ground?', right: 'Cooler air, haze, smoke and moisture, often with fog or low clouds',
      wrong: ['Only radio signals', 'Nothing; inversions have no effect on weather', 'Only dust, never moisture'] }, rng)
  ])()
};

const FRONTS = {
  'front-warm': (item, rng) => pick(rng, [
    () => choose(item, { q: 'Ahead of an approaching warm front, expect:', right: 'Low ceilings, poor visibility and rain or drizzle, lasting up to a day or two',
      wrong: ['A short, violent band of showers that clears in an hour', 'Clear skies and rising pressure', 'Snow only, regardless of season'] }, rng),
    () => choose(item, { q: 'Roughly how fast does a typical warm front move?', right: '10 to 25 mph',
      wrong: ['25 to 30 mph', '60 mph or more', 'It does not move once formed'] }, rng),
    () => choose(item, { q: 'A warm front is:', right: 'Warm air sliding up and over the colder air it is replacing',
      wrong: ['Cold air plowing under warmer air', 'Two air masses that do not move at all', 'A fast-moving cold front catching a warm front'] }, rng)
  ])(),
  'front-cold': (item, rng) => pick(rng, [
    () => choose(item, { q: 'A cold front\u2019s weather is typically:', right: 'A narrow, violent band of showers, gusty winds and hail right at the front',
      wrong: ['A wide, gentle area of steady rain for a day or two', 'No weather change at all', 'Only light haze with no precipitation'] }, rng),
    () => choose(item, { q: 'Roughly how fast does a typical cold front move?', right: '25 to 30 mph (sometimes faster)',
      wrong: ['10 to 25 mph', '2 to 5 mph', 'Cold fronts never move'] }, rng),
    () => choose(item, { q: 'After a cold front passes, the weather usually:', right: 'Clears rapidly, with cooler temperatures and gusty winds',
      wrong: ['Stays poor for another full day', 'Warms up immediately', 'Produces a new warm front right away'] }, rng)
  ])(),
  'front-stationary': (item, rng) => pick(rng, [
    () => choose(item, { q: 'A stationary front forms when:', right: 'Two air masses meet and neither one is advancing',
      wrong: ['A cold front catches a warm front', 'Warm air replaces cold air quickly', 'Air pressure is unusually high everywhere'] }, rng),
    () => choose(item, { q: 'Weather along a stationary front can:', right: 'Sit over the same area for several days',
      wrong: ['Only last a few minutes', 'Never include rain', 'Always clear within an hour'] }, rng)
  ])(),
  'front-occluded': (item, rng) => pick(rng, [
    () => choose(item, { q: 'An occluded front forms when:', right: 'A faster cold front catches up to a slower warm front and lifts it',
      wrong: ['Two warm fronts meet', 'A warm front speeds up and outruns a cold front', 'High pressure builds in over a stationary front'] }, rng),
    () => choose(item, { q: 'Passing through an occluded front, you can expect:', right: 'Warm-front weather first, immediately followed by cold-front weather',
      wrong: ['Only clear, calm air throughout', 'Cold-front weather, then nothing else', 'The same single type of weather the whole time'] }, rng)
  ])()
};

const THUNDERSTORM = {
  'ts-stages': (item, rng) => pick(rng, [
    () => choose(item, { q: 'Which thunderstorm stage is the most violent?', right: 'Mature',
      wrong: ['Cumulus', 'Dissipating', 'They are all equally violent'] }, rng),
    () => choose(item, { q: 'In the cumulus stage, a thunderstorm has:', right: 'A building updraft, with no precipitation reaching the ground yet',
      wrong: ['Updrafts and downdrafts together', 'Only downdrafts, with the storm weakening', 'An anvil top already formed'] }, rng),
    () => choose(item, { q: 'A storm enters the dissipating stage when:', right: 'Downdrafts spread out and overcome the updraft',
      wrong: ['The updraft suddenly doubles in strength', 'Precipitation first reaches the ground', 'Lightning stops completely but rain continues'] }, rng)
  ])(),
  'ts-hazards': (item, rng) => pick(rng, [
    () => choose(item, { q: 'How far should you stay from a thunderstorm giving a severe or extreme radar echo?', right: 'At least 20 nautical miles',
      wrong: ['At least 2 nautical miles', 'At least 100 nautical miles', 'Distance does not matter if you stay above it'] }, rng),
    () => choose(item, { q: 'Can you tell which hazards a thunderstorm contains just by looking at it?', right: 'No - any combination of hazards is possible without visible warning',
      wrong: ['Yes - color always tells you', 'Yes - size always tells you', 'Only storms with visible lightning have hazards'] }, rng),
    () => choose(item, { q: 'Severe thunderstorm tops can reach:', right: '50,000 to 60,000 ft, well above light aircraft',
      wrong: ['About 5,000 ft, easily overflown', '12,000 ft, within reach of most light aircraft', 'They never exceed 20,000 ft'] }, rng)
  ])(),
  'ts-microburst': (item, rng) => pick(rng, [
    () => choose(item, { q: 'A microburst is:', right: 'A strong, localized downdraft that spreads out at the surface',
      wrong: ['A small updraft that lifts an aircraft gently', 'A brief lull in the wind before a storm', 'A type of lightning strike'] }, rng),
    () => choose(item, { q: 'A microburst can change performance how quickly?', right: 'In seconds, with wind shifts of 30-90 knots',
      wrong: ['Over several hours, gradually', 'It has no effect on airspeed', 'Only after landing is complete'] }, rng),
    () => choose(item, { q: 'A gust front is:', right: 'The leading edge of a storm\u2019s outflow, which can arrive well ahead of the rain',
      wrong: ['The trailing edge of a storm, after all rain has passed', 'A front that only forms over mountains', 'Another name for a warm front'] }, rng)
  ])(),
  'ts-hail': (item, rng) => pick(rng, [
    () => choose(item, { q: 'Hail forms when:', right: 'Freezing drops are carried up and down by drafts, growing larger each pass',
      wrong: ['Rain simply freezes once at the ground', 'Only in winter clouds with no updrafts', 'Snowflakes clump together in calm air'] }, rng),
    () => choose(item, { q: 'Rain is falling at the surface under a thunderstorm. Does that mean there is no hail aloft?', right: 'No - hail can still exist above, even with rain at the surface',
      wrong: ['Yes - rain and hail never occur in the same storm', 'Yes - hail only falls before any rain starts', 'Hail cannot form unless the surface temperature is below freezing'] }, rng)
  ])(),
  'ts-lightning': (item, rng) => pick(rng, [
    () => choose(item, { q: 'A nearby lightning strike at night can:', right: 'Blind the pilot and disrupt the magnetic compass',
      wrong: ['Have no effect on the pilot or instruments', 'Only affect airplanes without radios', 'Only matter if it strikes the fuel tank'] }, rng),
    () => choose(item, { q: 'Where in or near a thunderstorm can lightning strike an aircraft?', right: 'Almost anywhere in or near the storm',
      wrong: ['Only in the exact center of the cloud', 'Only below the cloud base', 'Only during the dissipating stage'] }, rng)
  ])()
};

const ICING = {
  'icing-rime': (item, rng) => pick(rng, [
    () => choose(item, { q: 'Rime ice looks and forms how?', right: 'Rough, milky and opaque; small droplets freeze almost instantly',
      wrong: ['Glossy and clear; large droplets freeze slowly', 'Perfectly smooth and invisible', 'Only as a thin layer of frost on the ground'] }, rng),
    () => choose(item, { q: 'Rime ice is most likely to form:', right: 'With colder temperatures and smaller supercooled droplets',
      wrong: ['With warmer temperatures and larger droplets', 'Only in clear air with no visible moisture', 'Only on the ground, never in flight'] }, rng)
  ])(),
  'icing-clear': (item, rng) => pick(rng, [
    () => choose(item, { q: 'Clear (glaze) ice forms when:', right: 'Large supercooled droplets freeze slowly, flowing back before they fully freeze',
      wrong: ['Small droplets freeze the instant they strike', 'Water vapor deposits directly without any liquid stage', 'Ice crystals simply stick to a cold windshield'] }, rng),
    () => choose(item, { q: 'Why is clear ice often more hazardous than rime ice?', right: 'It builds horn-shaped ridges and is harder to see, disrupting more airflow',
      wrong: ['It is always much thinner than rime ice', 'It never forms near the leading edge', 'It cannot form at any altitude above the freezing level'] }, rng),
    () => choose(item, { q: 'Freezing rain and freezing drizzle are examples of:', right: 'Supercooled large drops, a hazardous source of clear icing',
      wrong: ['Rime icing conditions only', 'Carburetor icing conditions', 'Conditions that cannot cause structural icing'] }, rng)
  ])(),
  'icing-mixed': (item, rng) => pick(rng, [
    () => choose(item, { q: 'Mixed ice is:', right: 'A combination of rime and clear ice in layers',
      wrong: ['A separate third type unrelated to rime or clear ice', 'Only frost, never actual ice', 'Ice found only on propellers'] }, rng),
    () => choose(item, { q: 'Mixed icing shares which hazard with clear ice?', right: 'It can spread beyond de-ice/anti-ice equipment and is hard to remove',
      wrong: ['It is always easier to remove than rime alone', 'It cannot affect the wings, only the tail', 'It only occurs below 0\u00b0F'] }, rng)
  ])(),
  'icing-conditions': (item, rng) => pick(rng, [
    () => choose(item, { q: 'Structural icing needs visible moisture and an airframe temperature:', right: 'At or below 0\u00b0C (freezing)',
      wrong: ['Above 10\u00b0C', 'Exactly -40\u00b0C or colder', 'Icing needs no particular temperature'] }, rng),
    () => choose(item, { q: 'Most structural icing reports occur in which temperature range?', right: '0\u00b0C to -20\u00b0C',
      wrong: ['20\u00b0C to 30\u00b0C', '-40\u00b0C to -60\u00b0C', 'Only exactly at 0\u00b0C'] }, rng),
    () => choose(item, { q: 'As a general rule, clear ice is favored by air that is:', right: 'Warmer than about -10\u00b0C',
      wrong: ['Colder than about -15\u00b0C', 'Always exactly 0\u00b0C', 'Warmer than 32\u00b0F at the surface only'] }, rng)
  ])(),
  'icing-effect': (item, rng) => pick(rng, [
    () => choose(item, { q: 'Ice no rougher than coarse sandpaper on the wing can cut lift by about:', right: '30 percent',
      wrong: ['2 percent', '75 percent', 'It has no measurable effect'] }, rng),
    () => choose(item, { q: 'Why is raising the nose to compensate for icing a problem?', right: 'It increases angle of attack, letting more ice collect underneath',
      wrong: ['It has no real effect on ice collection', 'It only matters at night', 'It reduces drag, so it is always safe'] }, rng),
    () => choose(item, { q: 'In moderate-to-severe icing, an airplane may stall:', right: 'At a higher speed and lower angle of attack than normal',
      wrong: ['At exactly the same speed as always', 'Only at a much lower speed than normal', 'Icing cannot affect stall speed'] }, rng)
  ])()
};

const FOG = {
  'fog-radiation': (item, rng) => pick(rng, [
    () => choose(item, { q: 'Radiation fog is most likely on a:', right: 'Clear, calm night, often in a low-lying valley',
      wrong: ['Windy, overcast afternoon', 'Rainy, windy morning over the ocean', 'Hot, humid afternoon with thunderstorms'] }, rng),
    () => choose(item, { q: 'Radiation fog typically:', right: 'Burns off within a few hours after sunrise',
      wrong: ['Never clears once it forms', 'Only forms over open water', 'Requires strong wind to form'] }, rng)
  ])(),
  'fog-advection': (item, rng) => pick(rng, [
    () => choose(item, { q: 'Advection fog forms when:', right: 'Warm, moist air moves over a colder surface',
      wrong: ['The ground simply cools on a calm night', 'Dry air moves over a warm lake', 'A front stalls for several days'] }, rng),
    () => choose(item, { q: 'Unlike radiation fog, advection fog:', right: 'Needs wind to form, and may persist for days',
      wrong: ['Needs no wind at all', 'Only forms at night', 'Always clears by mid-morning'] }, rng)
  ])(),
  'fog-upslope': (item, rng) => pick(rng, [
    () => choose(item, { q: 'Upslope fog forms when:', right: 'Moist, stable air is forced to rise over sloping terrain',
      wrong: ['Cold air sinks into a valley', 'Warm air moves over warm water', 'A thunderstorm\u2019s gust front passes'] }, rng),
    () => choose(item, { q: 'Like advection fog, upslope fog:', right: 'Needs wind to form and may not clear with the morning sun',
      wrong: ['Forms only in perfectly calm air', 'Always clears within the hour', 'Only occurs over flat terrain'] }, rng)
  ])(),
  'fog-steam': (item, rng) => pick(rng, [
    () => choose(item, { q: 'Steam fog (sea smoke) forms when:', right: 'Cold, dry air moves over much warmer water',
      wrong: ['Warm air moves over cold water', 'The ground radiates heat away on a clear night', 'Moist air rises over a mountain range'] }, rng),
    () => choose(item, { q: 'Steam fog is commonly linked with:', right: 'Low-level turbulence and icing',
      wrong: ['Clear, perfectly smooth air', 'Only daytime hours in summer', 'High-altitude cirrus clouds'] }, rng)
  ])()
};

const WINDMTN = {
  'windshear-lowlevel': (item, rng) => pick(rng, [
    () => choose(item, { q: 'Low-level wind shear is especially hazardous because:', right: 'The aircraft is close to the ground when it happens',
      wrong: ['It only happens above 30,000 ft', 'It never occurs near fronts or thunderstorms', 'It only affects very large aircraft'] }, rng),
    () => choose(item, { q: 'A tailwind that quickly becomes a headwind will:', right: 'Suddenly increase airspeed and performance',
      wrong: ['Suddenly decrease airspeed and performance', 'Have no effect on airspeed', 'Only matter during cruise flight'] }, rng),
    () => choose(item, { q: 'Low-level wind shear is commonly associated with:', right: 'Passing fronts, thunderstorms, temperature inversions and strong winds aloft',
      wrong: ['Only clear, calm high-pressure days', 'Only daytime thermal activity', 'Only conditions above 10,000 ft'] }, rng)
  ])(),
  'mtn-wave': (item, rng) => pick(rng, [
    () => choose(item, { q: 'A mountain wave forms when:', right: 'Strong wind crosses a mountain range and sets up a standing wave downwind',
      wrong: ['Air is perfectly calm near a mountain', 'A thunderstorm forms directly over a ridge', 'Fog settles into a mountain valley'] }, rng),
    () => choose(item, { q: 'A mountain wave\u2019s turbulence can affect an aircraft:', right: 'At virtually any altitude, sometimes far above the mountain itself',
      wrong: ['Only within 500 ft of the ridge top', 'Only below the mountain\u2019s base', 'Never above 10,000 ft'] }, rng)
  ])(),
  'mtn-rotor': (item, rng) => pick(rng, [
    () => choose(item, { q: 'A rotor typically develops:', right: 'Near or below ridge level on the lee (downwind) side of a mountain',
      wrong: ['Directly over the windward slope', 'Only well above the mountain, near the tropopause', 'Only in completely clear, cloudless air'] }, rng),
    () => choose(item, { q: 'From a distance, a rotor cloud can look like:', right: 'An ordinary, fairly harmless cumulus cloud',
      wrong: ['A cumulonimbus with visible lightning', 'A thin line of cirrus', 'Nothing - rotors are always invisible'] }, rng),
    () => choose(item, { q: 'What should a pilot do with a known rotor zone?', right: 'Avoid it; it can bring severe turbulence beyond roll control authority',
      wrong: ['Fly directly through it at a slow airspeed', 'Circle inside it to burn off altitude', 'Ignore it if the wind seems light at the surface'] }, rng)
  ])(),
  'mtn-lenticular': (item, rng) => pick(rng, [
    () => choose(item, { q: 'A standing lenticular cloud over a mountain is a visual sign of:', right: 'Strong mountain wave activity and likely turbulence',
      wrong: ['Perfectly smooth air ahead', 'An approaching cold front only', 'Carburetor icing conditions'] }, rng),
    () => choose(item, { q: 'Why does a lenticular cloud appear to stay in one place in a strong wind?', right: 'Air flows through the stationary wave pattern that shapes the cloud',
      wrong: ['The cloud is anchored to the mountain by ice', 'There is no wind at that altitude', 'It is actually drifting, just very slowly'] }, rng)
  ])()
};

export function makePrompt(itemId, rng) {
  const item = BY_ID.get(itemId);
  if (!item) throw new Error('unknown item ' + itemId);
  if (item.group === 'stability') return STABILITY[itemId](item, rng);
  if (item.group === 'fronts') return FRONTS[itemId](item, rng);
  if (item.group === 'thunderstorm') return THUNDERSTORM[itemId](item, rng);
  if (item.group === 'icing') return ICING[itemId](item, rng);
  if (item.group === 'fog') return FOG[itemId](item, rng);
  return WINDMTN[itemId](item, rng);
}

// Guess before the lesson (docs/COURSE-API.md "pretest"): one ungraded question before these intros.
export const PRETESTS = {
  'ts-microburst': { question: 'Take a guess: can a storm\u2019s dangerous wind shear reach you before any rain does?', options: ['No, never', 'Yes, well ahead of the rain', 'Only after the storm passes', 'Only at night'], answer: 1 },
  'mtn-lenticular': { question: 'Take a guess: a smooth, lens-shaped cloud sitting still over a mountain in strong wind warns of what?', options: ['Calm air ahead', 'Strong turbulence', 'An approaching warm front', 'Carburetor icing'], answer: 1 }
};

const GROUP_IDS = ['stability', 'fronts', 'thunderstorm', 'icing', 'fog', 'windmtn'];
const POOLS = Object.fromEntries(GROUP_IDS.map((g) => [g, ITEMS.filter((i) => i.group === g).map((i) => i.id)]));

export const course = {
  id: 'weatherhazards',
  kind: 'visual',
  title: 'Weather hazards',
  summary: 'The mechanics behind dangerous weather and how to recognize it: atmospheric stability, front hazards, thunderstorm life cycle and hazards, structural icing, fog formation, wind shear and mountain wave/rotor turbulence. Pairs with the weather course (METARs/TAFs, clouds, fronts, VFR minimums); carburetor icing is in the systems course.',
  items: ITEMS,
  pools: { ...POOLS, all: ITEMS.map((i) => i.id) },
  startSet: { stability: 2, fronts: 2, thunderstorm: 2, icing: 2, fog: 2, windmtn: 2 },
  levels: [
    { id: 'stability', title: 'Atmospheric stability', pool: 'stability', single: true, make: (ctx) => makePrompt(ctx.pick('stability').id, ctx.rng) },
    { id: 'fronts', title: 'Front hazards', pool: 'fronts', single: true, make: (ctx) => makePrompt(ctx.pick('fronts').id, ctx.rng) },
    { id: 'thunderstorm', title: 'Thunderstorms', pool: 'thunderstorm', single: true, make: (ctx) => makePrompt(ctx.pick('thunderstorm').id, ctx.rng) },
    { id: 'icing', title: 'Structural icing', pool: 'icing', single: true, make: (ctx) => makePrompt(ctx.pick('icing').id, ctx.rng) },
    { id: 'fog', title: 'Fog', pool: 'fog', single: true, make: (ctx) => makePrompt(ctx.pick('fog').id, ctx.rng) },
    { id: 'windmtn', title: 'Wind shear & mountain hazards', pool: 'windmtn', single: true, make: (ctx) => makePrompt(ctx.pick('windmtn').id, ctx.rng) }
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
    { title: 'Aviation Weather Handbook, FAA-H-8083-28B: Chapter 13 Atmospheric Stability, Chapter 11 Air Masses/Fronts, Chapter 16 Mountain Weather (mountain waves, rotors, lenticular clouds), Chapter 20 Icing (rime/clear/mixed structural icing)', url: 'https://www.faa.gov/sites/faa.gov/files/FAA-H-8083-28B.pdf' },
    { title: "Pilot's Handbook of Aeronautical Knowledge, FAA-H-8083-25C, Chapter 12 Weather Theory (atmospheric stability, fronts, thunderstorms, low-level wind shear and microbursts, fog types)", url: 'https://www.faa.gov/regulations_policies/handbooks_manuals/aviation/phak/chapter-12-weather-theory' }
  ]
};

export default course;
