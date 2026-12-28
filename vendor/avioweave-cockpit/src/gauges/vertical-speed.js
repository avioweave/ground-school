// vertical-speed.js - vertical speed indicator (VSI): how fast the airplane climbs or descends.
//
// Reads state.verticalSpeed (feet per minute, + = climbing). Zero is at 9 o'clock; the needle swings up
// for a climb and down for a descent.

import { startDial, ticks, text, fine, needle, angleFor, COLORS } from '../draw/dial.js';

export default {
  type: 'vertical-speed',
  title: 'Vertical speed',
  reads: ['verticalSpeed'],
  about:
    'How fast you climb or descend, in feet per minute. Needle level on 0 (pointing left) = level flight; ' +
    'needle up = climbing, down = descending. "5" means 500 feet per minute. A real one lags: after the nose ' +
    'moves it takes about 6 to 9 seconds to settle on the new rate, though it starts moving the right way at once.',
  options: {
    max: 2000,          // feet per minute at each end of the scale
    every: 100,
    major: 500,
  },
  draw(ctx, w, h, state, o) {
    startDial(ctx, w, h);
    // zero at 9 o'clock; climbs go clockwise over the top, descents under the bottom, and both ends meet at
    // 3 o'clock, so the top number is written only once there
    const scale = { min: -o.max, max: o.max, start: 90, end: 450 };
    ticks(ctx, scale, { every: o.every, major: o.major, label: (v) => (v === -o.max ? '' : v === 0 ? '0' : Math.abs(v) / 100) });
    // words on the right half: in everyday flying (within 1,000 ft/min) the needle stays on the left half
    text(ctx, 'UP', 28, -32, 12, COLORS.dim);
    text(ctx, 'DOWN', 28, 32, 12, COLORS.dim);
    fine(ctx, 'VERTICAL SPEED', 38, -17, 8);
    fine(ctx, '100 FT PER MIN', 38, 17, 8);
    needle(ctx, angleFor(state.verticalSpeed, scale), 88, { tail: 0.1 });
  },
};
