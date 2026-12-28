// ammeter.js - ammeter and voltmeter in one dial: is the alternator charging the battery?
//
// Reads state.amps (+ = charging the battery, - = the battery is being drained) on top and state.volts below.

import { drawTwin } from '../draw/twin.js';

export default {
  type: 'ammeter',
  title: 'Ammeter / voltmeter',
  reads: ['amps', 'volts'],
  about:
    'Top: the ammeter, current into (+) or out of (-) the battery. Right after starting the engine it shows a ' +
    'strong charge that settles near zero; a needle staying on the minus side means the alternator is not working ' +
    'and the battery is running everything until it goes flat. Bottom: the voltmeter. With the engine running the ' +
    'alternator holds the system near 28 volts; battery alone reads about 24. (A 14-volt airplane reads half.)',
  options: {
    amps: { min: -60, max: 60, arcs: [], lines: [] },
    volts: { min: 16, max: 32, arcs: [{ from: 25, to: 29, color: 'green' }], lines: [{ at: 31, color: 'red' }] },
  },
  draw(ctx, w, h, state, o) {
    const a = o.amps, v = o.volts;
    drawTwin(ctx, w, h, 'ELECTRICAL', [
      { label: 'AMPS', value: state.amps, min: a.min, max: a.max, every: 10, major: 60, arcs: a.arcs, lines: a.lines, ends: ['\u2212', '+'] },
      { label: 'VOLTS', value: state.volts, min: v.min, max: v.max, every: 2, major: 8, arcs: v.arcs, lines: v.lines, ends: [v.min, v.max] },
    ]);
  },
};
