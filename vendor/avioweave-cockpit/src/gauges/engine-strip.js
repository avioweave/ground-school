// engine-strip.js - the glass panel's engine strip: every engine and fuel number as a labeled bar.
//
// Reads rpm, manifold, fuelFlow, oilPressure, oilTemp, egt, cht, fuelLeft, fuelRight, volts, amps. Each row comes
// from options.rows: { field, label, min, max, digits, bands: [{ from, to, color }] } (made-up trainer ranges).
// The MFD gauge can draw the same strip down its left side (its option engineStrip).

import { startPanel } from '../draw/dial.js';
import { drawStrip, ENGINE_ROWS, ROW_HEIGHT } from '../draw/strip.js';

const FW = 130;
const heightFor = (o) => 12 + Math.max(1, (o.rows || []).length) * ROW_HEIGHT;

export default {
  type: 'engine-strip',
  title: 'Engine strip',
  frame: (o) => ({ width: FW, height: heightFor(o) }),
  reads: ENGINE_ROWS.map((r) => r.field),
  about:
    'On a glass cockpit the round engine gauges become one column of bars beside the map: engine speed (RPM), ' +
    'manifold pressure, fuel flow, oil pressure and temperature, exhaust and cylinder head temperatures, fuel in ' +
    'each tank, volts and amps. The white pointer on each bar should stay in the green; the number is the exact ' +
    'value. The colors work like the arcs on round gauges.',
  options: { rows: ENGINE_ROWS },
  draw(ctx, w, h, state, o) {
    startPanel(ctx, w, h, FW, heightFor(o), '#0b0d10');
    drawStrip(ctx, 8, 10, FW - 16, o.rows || [], state);
  },
};
