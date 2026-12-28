// suction.js - suction (vacuum) gauge: is the engine-driven vacuum pump spinning the gyros?
//
// Reads state.suction (inches of mercury below the outside air pressure). In many classic trainers the attitude
// indicator and the heading indicator are air-driven gyros; a pump on the engine sucks air through them. Too
// little suction and those two instruments slowly give wrong answers without any warning flag.

import { startDial, ticks, markings, needle, text, fine, angleFor, COLORS } from '../draw/dial.js';

export default {
  type: 'suction',
  title: 'Suction',
  reads: ['suction'],
  about:
    'Shows the vacuum that spins the air-driven gyros (in many classic trainers, the attitude and heading ' +
    'indicators). The needle should sit in the green arc once the engine runs. If it drops, those two gyros slow ' +
    'down and drift or tilt without any warning flag, so the pilot cross-checks them against the turn ' +
    'coordinator, which usually runs on electricity. Units: inches of mercury.',
  options: {
    min: 0,
    max: 10,
    arcs: [{ from: 4.5, to: 5.5, color: 'green' }],   // made-up trainer range
    lines: [],
  },
  draw(ctx, w, h, state, o) {
    startDial(ctx, w, h);
    const scale = { min: o.min, max: o.max, start: -120, end: 120 };
    markings(ctx, scale, o.arcs, o.lines);
    ticks(ctx, scale, { every: 0.5, major: 2, labelRadius: 66, labelSize: 16 });
    text(ctx, 'SUCTION', 0, 44, 12, COLORS.dim);
    fine(ctx, 'INCHES OF MERCURY', 0, 60, 8);
    needle(ctx, angleFor(state.suction, scale), 86, { tail: 0.12 });
  },
};
