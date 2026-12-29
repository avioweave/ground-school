// Worked example: trip fuel with the day VFR reserve (src/lib/worked.js). TIME, then FUEL, then the 30-minute day
// VFR reserve (14 CFR 91.151(a)(1)), with the course's ranges (ground speed 80-170 kt, burn 6-14 gal/h).
// PHAK FAA-H-8083-25C chapter 16.
const between = (rng, lo, hi, step = 1) => lo + step * Math.floor(rng() * (Math.floor((hi - lo) / step) + 1));
const r1 = (n) => Math.round(n * 10) / 10;
export function tripFuelProblem(rng) {
  // Not exactly 30 minutes: then the trip fuel would equal the reserve and the last step could be copied.
  let gs, d, gph, t;
  do { gs = between(rng, 80, 170, 5); d = between(rng, 40, 220, 1); gph = between(rng, 60, 140, 5) / 10; t = Math.round((60 * d) / gs); } while (t === 30);
  const leg = r1((gph * t) / 60), res = r1(gph / 2), total = r1(leg + res);
  const min = (v) => `${v} min`, gal = (v) => `${Number(v).toFixed(1)} gal`;
  return {
    title: 'Trip fuel, day VFR',
    given: [['Distance', `${d} NM`], ['Ground speed', `${gs} kt`], ['Fuel burn', `${gph} gal/h`], ['Reserve', '30 min (day VFR)']],
    steps: [
      { label: 'TIME', work: `${d} NM at ${gs} kt`, value: t, show: min(t), showFor: min, wrong: [Math.round((60 * gs) / d), Math.round((d / gs) * 100), Math.round(d / gs * 30)].filter((v) => v !== t), pad: 4,
        wrongWork: [`${gs} NM at ${d} kt`, `${d} NM at ${gph} kt`, `${d} × ${gs} ÷ 60`], why: `TIME takes distance and ground speed: ${d} ÷ ${gs} h = ${t} min.` },
      { label: 'FUEL for the trip', work: `${gph} gal/h for ${t} min`, value: leg, show: gal(leg), showFor: gal, wrong: [r1(gph * t / 10), r1(gph * 60 / t), r1(leg + gph)], pad: 0.6,
        wrongWork: [`${gph} gal/h for ${t} h`, `${gph} × 60 ÷ ${t}`, `${gs} kt for ${t} min`], why: `FUEL takes the burn and the time: ${gph} × ${t}/60 = ${leg.toFixed(1)} gal.` },
      { label: 'With the reserve', work: `${leg.toFixed(1)} + ${gph} gal/h × 0.5 h`, value: total, show: gal(total), showFor: gal, wrong: [leg, r1(leg + gph * 0.75), r1(leg + gph)], pad: 0.8,
        wrongWork: [`${leg.toFixed(1)} + ${gph} gal/h × 0.75 h`, `${leg.toFixed(1)} + 30`, `${leg.toFixed(1)} alone`], why: `Day VFR needs fuel for 30 more minutes at normal cruise (14 CFR 91.151): ${leg.toFixed(1)} + ${res.toFixed(1)} gal.` }
    ]
  };
}
