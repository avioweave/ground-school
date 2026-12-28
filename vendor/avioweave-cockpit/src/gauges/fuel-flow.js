// fuel-flow.js - fuel flow gauge: how fast the engine is using fuel.
//
// Reads state.fuelFlow (gallons per hour).

import { startDial, ticks, markings, needle, text, fine, angleFor, COLORS } from '../draw/dial.js';

export default {
  type: 'fuel-flow',
  title: 'Fuel flow',
  reads: ['fuelFlow'],
  about:
    'How fast the engine burns fuel, in gallons per hour. Full power in a small trainer burns roughly 8 to 10 ' +
    'gallons an hour; cruise less. Pilots use it to plan how long the fuel lasts and when leaning the mixture ' +
    '(less fuel for the same air, used higher up) to check the change.',
  options: {
    min: 0,
    max: 20,
    unit: 'GPH',
    arcs: [{ from: 3, to: 13, color: 'green' }],       // made-up trainer range
    lines: [{ at: 17, color: 'red' }],
  },
  draw(ctx, w, h, state, o) {
    startDial(ctx, w, h);
    const scale = { min: o.min, max: o.max, start: -120, end: 120 };
    markings(ctx, scale, o.arcs, o.lines);
    ticks(ctx, scale, { every: 1, major: 4, labelRadius: 66, labelSize: 16 });
    text(ctx, 'FUEL FLOW', 0, 46, 11, COLORS.dim);
    fine(ctx, o.unit, 0, 62, 9);
    needle(ctx, angleFor(state.fuelFlow, scale), 86, { tail: 0.12 });
  },
};
