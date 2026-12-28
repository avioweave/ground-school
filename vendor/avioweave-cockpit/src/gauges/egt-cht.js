// egt-cht.js - exhaust gas temperature (top) and cylinder head temperature (bottom).
//
// Reads state.egt and state.cht (degrees Fahrenheit).

import { drawTwin } from '../draw/twin.js';

export default {
  type: 'egt-cht',
  title: 'EGT / CHT',
  reads: ['egt', 'cht'],
  about:
    'Top: exhaust gas temperature (EGT), how hot the gases leaving the cylinders are. Pilots use it to lean the ' +
    'mixture: the hottest EGT means the fuel and air are mixed just right, and the manual says how far to the ' +
    'rich side to stay. Bottom: cylinder head temperature (CHT), how hot the engine itself is; a long climb at full ' +
    'power makes it rise, and the red line is the limit. Degrees Fahrenheit.',
  options: {
    egt: { min: 1000, max: 1700, arcs: [], lines: [] },
    cht: { min: 100, max: 500, arcs: [{ from: 200, to: 435, color: 'green' }], lines: [{ at: 500, color: 'red' }] },
  },
  draw(ctx, w, h, state, o) {
    const e = o.egt, c = o.cht;
    drawTwin(ctx, w, h, 'TEMP \u00b0F', [
      { label: 'EGT', value: state.egt, min: e.min, max: e.max, every: 50, major: 350, arcs: e.arcs, lines: e.lines, ends: [e.min, e.max] },
      { label: 'CHT', value: state.cht, min: c.min, max: c.max, every: 25, major: 200, arcs: c.arcs, lines: c.lines, ends: [c.min, c.max] },
    ]);
  },
};
