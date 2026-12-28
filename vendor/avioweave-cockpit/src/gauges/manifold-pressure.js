// manifold-pressure.js - manifold pressure gauge: how hard the engine is breathing.
//
// Reads state.manifold (inches of mercury). With the engine stopped it shows the outside air pressure (about 30 at
// sea level); at idle the throttle chokes it to 10-15; at full throttle it rises toward the outside pressure again.

import { startDial, ticks, markings, needle, text, fine, angleFor, COLORS } from '../draw/dial.js';

export default {
  type: 'manifold-pressure',
  title: 'Manifold pressure',
  reads: ['manifold'],
  about:
    'The air pressure inside the engine\'s intake, in inches of mercury. It shows how much power the engine makes ' +
    'on airplanes whose propeller keeps a constant RPM (there the tachometer alone can\'t tell you). Engine off it ' +
    'reads the outside air pressure (about 30 at sea level, less up high); opening the throttle raises it toward ' +
    'that value. Pilots set power with this gauge and the RPM together.',
  options: {
    min: 10,
    max: 35,
    arcs: [{ from: 15, to: 25, color: 'green' }],      // made-up trainer range
    lines: [{ at: 30, color: 'red' }],
  },
  draw(ctx, w, h, state, o) {
    startDial(ctx, w, h);
    const scale = { min: o.min, max: o.max, start: -120, end: 120 };
    markings(ctx, scale, o.arcs, o.lines);
    ticks(ctx, scale, { every: 1, major: 5, labelRadius: 66, labelSize: 16 });
    text(ctx, 'MAN PRESS', 0, 46, 11, COLORS.dim);
    fine(ctx, 'IN HG', 0, 62, 9);
    needle(ctx, angleFor(state.manifold, scale), 86, { tail: 0.12 });
  },
};
