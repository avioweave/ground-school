// tachometer.js - tachometer: how fast the engine (and, in a simple airplane, the propeller) spins.
//
// Reads state.rpm (revolutions per minute). Arcs come from options, like the airspeed indicator.

import { startDial, ticks, markings, needle, text, angleFor, COLORS } from '../draw/dial.js';

export default {
  type: 'tachometer',
  title: 'Tachometer',
  reads: ['rpm'],
  about:
    'How fast the engine turns, in revolutions per minute (RPM), counted in hundreds: "25" means 2,500 RPM. In ' +
    'an airplane with a simple fixed propeller this is the main sign of how much power the engine makes. The ' +
    'green arc is the normal range for continuous use; the red line is the maximum.',
  options: {
    min: 0,
    max: 3500,
    every: 100,
    major: 500,
    // made-up numbers; use your engine's limits
    arcs: [{ from: 2100, to: 2700, color: 'green' }],
    lines: [{ at: 2700, color: 'red' }],
  },
  draw(ctx, w, h, state, o) {
    startDial(ctx, w, h);
    const scale = { min: o.min, max: o.max, start: 225, end: 495 };   // 7:30 round to 4:30, like a car's
    markings(ctx, scale, o.arcs, o.lines);
    ticks(ctx, scale, { every: o.every, major: o.major, label: (v) => v / 100 });
    text(ctx, 'RPM', 0, -32, 13, COLORS.dim);
    text(ctx, 'x 100', 0, 34, 11, COLORS.dim);
    needle(ctx, angleFor(state.rpm, scale), 86);
  },
};
