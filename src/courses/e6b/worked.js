// Worked example for time and fuel on a leg (src/lib/worked.js), the same ranges as the course's calculator
// questions (ground speed 80-170 kt, burn 6-14 gal/h). PHAK FAA-H-8083-25C chapter 16 (flight computer).
const between = (rng, lo, hi, step = 1) => lo + step * Math.floor(rng() * (Math.floor((hi - lo) / step) + 1));
export function legFuelProblem(rng) {
  const gs = between(rng, 80, 170, 5), d = between(rng, 30, 200, 1), gph = between(rng, 60, 140, 5) / 10;
  const t = Math.round((60 * d) / gs), fuel = Math.round(((gph * t) / 60) * 10) / 10;
  const min = (v) => `${v} min`, gal = (v) => `${v.toFixed(1)} gal`;
  return {
    title: 'Time and fuel for a leg',
    given: [['Distance', `${d} NM`], ['Ground speed', `${gs} kt`], ['Fuel burn', `${gph} gal/h`]],
    steps: [
      { label: 'Time', work: `${d} ÷ ${gs} × 60`, value: t, show: min(t), showFor: min, wrong: [Math.round((60 * gs) / d), Math.round((d / gs) * 100), Math.round(d / gs)].filter((v) => v !== t), pad: 4,
        wrongWork: [`${gs} ÷ ${d} × 60`, `${d} × ${gs} ÷ 60`, `${d} ÷ ${gs}`], why: `Time = distance ÷ ground speed, in hours × 60: ${d} ÷ ${gs} × 60 = ${t} min.` },
      { label: 'Fuel', work: `${gph} × ${t} ÷ 60`, value: fuel, show: gal(fuel), showFor: gal, wrong: [Math.round(gph * t) / 10, Math.round((gph * 60 / t) * 10) / 10, gph], pad: 0.5,
        wrongWork: [`${gph} × ${t}`, `${gph} × 60 ÷ ${t}`, `${gph} + ${t} ÷ 60`], why: `Fuel = gallons per hour × hours: ${gph} × ${t}/60 = ${fuel.toFixed(1)} gal.` }
    ]
  };
}
