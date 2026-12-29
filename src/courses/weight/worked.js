// Worked examples for the loaded-CG arithmetic (src/lib/worked.js): the same trainer and example numbers as the rest
// of the course (empty 1,500 lb at 57 in, front seats 66, fuel 63, baggage 115, datum 10 in ahead of the firewall on
// Spindle, CG limits 56-64, 2,400 lb maximum). PHAK FAA-H-8083-25C chapter 10; example numbers, not a real airplane.
const f0 = (n) => Math.round(n).toLocaleString('en-US');
const f1 = (n) => (Math.round(n * 10) / 10).toLocaleString('en-US', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const between = (rng, lo, hi, step = 1) => lo + step * Math.floor(rng() * (Math.floor((hi - lo) / step) + 1));

export function cgProblem(rng, P) {
  const st = P.stations;
  const front = between(rng, 300, 380, 10), gal = between(rng, 20, 40, 5), bag = between(rng, 20, 80, 10);
  const fuel = gal * 6, empM = P.emptyWeight * P.emptyArm, frontM = front * st.front, bagM = bag * st.baggage, fuelM = fuel * st.fuel;
  const W = P.emptyWeight + front + fuel + bag, M = empM + frontM + fuelM + bagM, cg = M / W;
  const lb = (v) => `${f0(v)} lb`, inlb = (v) => `${f0(v)} in-lb`, inch = (v) => `${f1(v)} in`;
  return {
    title: 'Loaded CG',
    given: [['Empty', `${f0(P.emptyWeight)} lb × ${P.emptyArm} in = ${f0(empM)} in-lb`], ['Front seats', `${front} lb × ${st.front} in = ${f0(frontM)} in-lb`],
      ['Baggage', `${bag} lb × ${st.baggage} in = ${f0(bagM)} in-lb`], ['Fuel', `${gal} gal at ${st.fuel} in`]],
    steps: [
      { label: 'Fuel weight', work: `${gal} gal × 6 lb`, value: fuel, show: lb(fuel), showFor: lb, wrong: [gal * 7.5, Math.round(gal * 6.8), gal], pad: 30,
        wrongWork: [`${gal} gal × 7.5 lb`, `${gal} gal ÷ 6 lb`, `${gal} gal × 6.8 lb`], why: `Avgas weighs 6 lb per gallon: ${gal} × 6 = ${f0(fuel)} lb.` },
      { label: 'Fuel moment', work: `${f0(fuel)} lb × ${st.fuel} in`, value: fuelM, show: inlb(fuelM), showFor: inlb, wrong: [gal * st.fuel, fuel * st.front, fuel * st.baggage], pad: 600,
        wrongWork: [`${gal} gal × ${st.fuel} in`, `${f0(fuel)} lb ÷ ${st.fuel} in`, `${f0(fuel)} lb × ${st.front} in`], why: `Moment = weight × arm: ${f0(fuel)} lb × ${st.fuel} in = ${f0(fuelM)} in-lb.` },
      { label: 'Total weight', work: `${f0(P.emptyWeight)} + ${front} + ${fuel} + ${bag}`, value: W, show: lb(W), showFor: lb, wrong: [W - fuel, W - bag, W - P.emptyWeight], pad: 50,
        wrongWork: [`${f0(P.emptyWeight)} + ${front} + ${bag}`, `${front} + ${fuel} + ${bag}`, `${f0(P.emptyWeight)} + ${front} + ${gal} + ${bag}`], why: `Add every weight, fuel included: ${f0(W)} lb (the maximum is ${f0(P.maxWeight)}).` },
      { label: 'Total moment', work: `${f0(empM)} + ${f0(frontM)} + ${f0(fuelM)} + ${f0(bagM)}`, value: M, show: inlb(M), showFor: inlb, wrong: [M - fuelM, M - bagM, M - empM], pad: 2000,
        wrongWork: [`${f0(empM)} + ${f0(frontM)} + ${f0(bagM)}`, `${f0(frontM)} + ${f0(fuelM)} + ${f0(bagM)}`, `${f0(empM)} × ${f0(frontM)}`], why: `Add every moment, the fuel moment included: ${f0(M)} in-lb.` },
      { label: 'CG', work: `${f0(M)} ÷ ${f0(W)}`, value: Math.round(cg * 10) / 10, show: inch(cg), showFor: inch,
        wrong: [Math.round(((P.emptyArm + st.front + st.fuel + st.baggage) / 4) * 10) / 10, Math.round(((M - fuelM) / (W - fuel)) * 10) / 10, Math.round((M / P.emptyWeight) * 10) / 10], pad: 1.5,
        wrongWork: [`${f0(W)} ÷ ${f0(M)}`, `${f0(M)} − ${f0(W)}`, `(${P.emptyArm} + ${st.front} + ${st.fuel} + ${st.baggage}) ÷ 4`], why: `CG = total moment ÷ total weight = ${f1(cg)} in (limits ${P.cgFwd}-${P.cgAft}).` }
    ]
  };
}
