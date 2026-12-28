// airspeed.js - airspeed indicator: how fast the airplane moves through the air, in knots.
//
// Reads state.airspeed (knots). The colored arcs come from options, never from a built-in airplane:
// every airplane has its own speeds, printed in its flight manual.

import { startDial, ticks, markings, needle, text, fine, angleFor, COLORS } from '../draw/dial.js';

export default {
  type: 'airspeed',
  title: 'Airspeed',
  reads: ['airspeed'],
  about:
    'How fast the airplane moves through the air, in knots (1 knot = 1.15 mph). Too slow and the wing stops ' +
    'lifting (a stall); too fast and the airplane can be damaged. The colored arcs mark those limits: white = ' +
    'speeds where the flaps may be down, green = normal flying, yellow = smooth air only, red line = never exceed.',
  options: {
    min: 0,
    max: 200,
    every: 5,           // small tick each 5 knots
    major: 20,          // number each 20 knots
    unit: 'KNOTS',
    // Made-up numbers for a small trainer. Replace them with the speeds from your airplane's manual.
    arcs: [
      { from: 40, to: 85, color: 'white', inner: true },   // flap operating range (VS0 to VFE)
      { from: 48, to: 128, color: 'green' },               // normal operating range (VS1 to VNO)
      { from: 128, to: 160, color: 'yellow' },             // caution range (VNO to VNE)
    ],
    lines: [{ at: 160, color: 'red' }],                     // never exceed (VNE)
  },
  draw(ctx, w, h, state, o) {
    startDial(ctx, w, h);
    // min at 1 o'clock-ish, max almost a full turn later; the gap near 12 o'clock is where real dials put "0"
    const scale = { min: o.min, max: o.max, start: 15, end: 345 };
    markings(ctx, scale, o.arcs, o.lines);
    ticks(ctx, scale, { every: o.every, major: o.major, label: (v) => (v === o.min ? '' : v) });
    // words in the upper left: the needle only goes there near the top of the scale (above about 150 knots),
    // so they stay readable while parked, taking off, cruising and landing
    fine(ctx, 'AIRSPEED', -22, -31, 10);
    text(ctx, o.unit, -22, -17, 11, COLORS.dim);
    needle(ctx, angleFor(state.airspeed, scale), 90, { tail: 0.1 });   // short tail: clear of the words
  },
};
