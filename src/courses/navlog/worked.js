// Worked examples for a nav log leg (src/lib/worked.js), using the course's own leg maker, the fictional chart's
// 6°W variation and the fictional deviation card. PHAK FAA-H-8083-25C chapter 16. Not for navigation.
const d3 = (n) => String(((Math.round(n) % 360) + 360) % 360 || 360).padStart(3, '0');
const wrap = (n) => ((n % 360) + 360) % 360 || 360;
const sgn = (n) => (n > 0 ? `+${n}` : n < 0 ? `−${-n}` : '0');
const lr = (n) => `${n >= 0 ? 'R' : 'L'}${Math.abs(n)}`;

export function headingProblem(rng, { randomLeg, deviationFor, VAR }) {
  // A leg where every step changes the number (no step can be copied from the line above).
  let leg, tc, wca, th, mh, dev, ch;
  do {
    leg = randomLeg(rng); tc = Math.round(leg.tc); wca = Math.round(leg.wca);
    th = wrap(tc + wca); mh = wrap(th + (VAR.dir === 'W' ? VAR.deg : -VAR.deg)); dev = deviationFor(mh); ch = wrap(mh + dev);
  } while (dev === 0 || new Set([tc, th, mh, ch]).size < 4);
  const hdg = (v) => `${d3(v)}°`;
  const mhWrong = wrap(th + (VAR.dir === 'W' ? -VAR.deg : VAR.deg));
  return {
    title: `Heading: ${leg.from} → ${leg.to}`,
    given: [['True course', hdg(tc)], ['Wind correction', `${lr(wca)} (from the flight computer)`], ['Variation', `${VAR.deg}°${VAR.dir}`], ['Deviation card', [-30, 0, 30].map((k) => { const h = wrap(Math.round(mh / 30) * 30 + k); return `${d3(h)} ${sgn(deviationFor(h))}`; }).join(' · ')]],
    steps: [
      { label: 'True heading', work: `${d3(tc)} ${wca >= 0 ? '+' : '−'} ${Math.abs(wca)}`, value: th, show: hdg(th), showFor: hdg, wrong: [wrap(tc - wca), tc, wrap(tc + 2 * wca)].filter((v) => v !== th), pad: 5,
        wrongWork: [`${d3(tc)} ${wca >= 0 ? '−' : '+'} ${Math.abs(wca)}`, `${d3(tc)} + ${VAR.deg}`, `${d3(tc)} + 0`], why: `Wind from the ${wca >= 0 ? 'right: add' : 'left: subtract'} the correction: ${d3(tc)} ${wca >= 0 ? '+' : '−'} ${Math.abs(wca)} = ${d3(th)}.` },
      { label: 'Magnetic heading', work: `${d3(th)} ${VAR.dir === 'W' ? '+' : '−'} ${VAR.deg} (${VAR.dir})`, value: mh, show: hdg(mh), showFor: hdg, wrong: [mhWrong, th, wrap(mh + dev)].filter((v) => v !== mh), pad: 3,
        wrongWork: [`${d3(th)} ${VAR.dir === 'W' ? '−' : '+'} ${VAR.deg} (${VAR.dir})`, `${d3(tc)} ${VAR.dir === 'W' ? '+' : '−'} ${VAR.deg}`, `${d3(th)} + ${dev}`], why: `West is best (add), east is least (subtract): ${d3(th)} ${VAR.dir === 'W' ? '+' : '−'} ${VAR.deg} = ${d3(mh)}.` },
      { label: 'Compass heading', work: `${d3(mh)} ${dev < 0 ? '−' : '+'} ${Math.abs(dev)} (card)`, value: ch, show: hdg(ch), showFor: hdg, wrong: [wrap(mh - dev), mh, wrap(th + dev)].filter((v) => v !== ch), pad: 2,
        wrongWork: [`${d3(mh)} ${dev < 0 ? '+' : '−'} ${Math.abs(dev)} (card)`, `${d3(th)} ${dev < 0 ? '−' : '+'} ${Math.abs(dev)}`, `${d3(mh)} + ${VAR.deg}`], why: `Use the card entry nearest the magnetic heading: ${d3(mh)} ${sgn(dev)} = ${d3(ch)}.` }
    ]
  };
}

export function timeProblem(rng, { randomLeg, addMinutes }) {
  const leg = randomLeg(rng);
  const gs = Math.round(leg.gs), nm = Math.round(leg.nm), burn = leg.burn;
  const ete = Math.round((60 * nm) / gs), fuel = Math.round(((burn * ete) / 60) * 10) / 10;
  const over = 1400 + 5 * Math.floor(rng() * 12), eta = addMinutes(over, ete);
  const min = (v) => `${v} min`, gal = (v) => `${v.toFixed(1)} gal`, clk = (v) => `${String(v).padStart(4, '0')}`;
  const pad4 = (s) => String(s).padStart(4, '0');
  return {
    title: `Time and fuel: ${leg.from} → ${leg.to}`,
    given: [['Distance', `${nm} NM`], ['Ground speed', `${gs} kt`], ['Fuel burn', `${burn} gal/h`], ['Over the start', `${pad4(over)} Z`]],
    steps: [
      { label: 'Time en route', work: `${nm} ÷ ${gs} × 60`, value: ete, show: min(ete), showFor: min, wrong: [Math.round((60 * gs) / nm) % 600, Math.round((nm / gs) * 100), Math.round((60 * nm) / leg.tas)].filter((v) => v !== ete), pad: 3,
        wrongWork: [`${gs} ÷ ${nm} × 60`, `${nm} × ${gs} ÷ 60`, `${nm} ÷ ${leg.tas} × 60`], why: `Time = distance ÷ ground speed: ${nm} ÷ ${gs} h = ${ete} min (ground speed, not airspeed).` },
      { label: 'Leg fuel', work: `${burn} × ${ete} ÷ 60`, value: fuel, show: gal(fuel), showFor: gal, wrong: [Math.round(burn * ete) / 10, Math.round(burn * (ete / 100) * 10) / 10, burn], pad: 0.4,
        wrongWork: [`${burn} × ${ete}`, `${burn} ÷ ${ete} × 60`, `${burn} × 60 ÷ ${ete}`], why: `Fuel = burn × time in hours: ${burn} × ${ete}/60 = ${fuel.toFixed(1)} gal.` },
      { label: 'Arrival time', work: `${pad4(over)} + ${ete} min`, value: eta, show: `${eta} Z`, showFor: (v) => `${clk(v)} Z`, wrong: [pad4(over + ete), addMinutes(over, ete + 10), addMinutes(over, ete - 10), addMinutes(over, ete + 60)].filter((v) => v !== eta).slice(0, 3).map((v) => `${v} Z`),
        wrongWork: [`${pad4(over)} + ${ete} (as hundreds)`, `${pad4(over)} − ${ete} min`, `${pad4(over)} + ${nm} min`], why: `Add the minutes to the clock time (60 minutes to the hour): ${pad4(over)} + ${ete} min = ${eta} Z.` }
    ]
  };
}
