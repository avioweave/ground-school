// oil.js - engine oil temperature (top) and oil pressure (bottom).
//
// Reads state.oilTemp (degrees Fahrenheit) and state.oilPressure (pounds per square inch, psi).

import { drawTwin } from '../draw/twin.js';

export default {
  type: 'oil',
  title: 'Oil',
  reads: ['oilTemp', 'oilPressure'],
  about:
    'Engine oil temperature (top) and oil pressure (bottom). Oil keeps the engine from wearing itself out. ' +
    'Green is normal, red marks the limits. Pressure should come up within seconds of starting the engine; ' +
    'temperature rises slowly, often taking minutes. A pilot glances at both during the whole flight.',
  options: {
    temp: { min: 50, max: 250, arcs: [{ from: 100, to: 245, color: 'green' }], lines: [{ at: 245, color: 'red' }] },
    pressure: {
      min: 0, max: 120,
      arcs: [{ from: 60, to: 90, color: 'green' }],
      lines: [{ at: 25, color: 'red' }, { at: 115, color: 'red' }],
    },
  },
  draw(ctx, w, h, state, o) {
    const t = o.temp, p = o.pressure;
    drawTwin(ctx, w, h, 'OIL', [
      { label: 'TEMP \u00b0F', value: state.oilTemp, min: t.min, max: t.max, every: 25, major: 100, arcs: t.arcs, lines: t.lines, ends: [t.min, t.max] },
      { label: 'PRESS PSI', value: state.oilPressure, min: p.min, max: p.max, every: 10, major: 60, arcs: p.arcs, lines: p.lines, ends: [p.min, p.max] },
    ]);
  },
};
