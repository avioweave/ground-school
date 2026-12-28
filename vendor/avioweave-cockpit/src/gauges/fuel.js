// fuel.js - fuel quantity: how much fuel is left in the left and right wing tanks.
//
// Reads state.fuelLeft and state.fuelRight (gallons, or whatever unit you set in options.unit).

import { drawTwin } from '../draw/twin.js';

export default {
  type: 'fuel',
  title: 'Fuel',
  reads: ['fuelLeft', 'fuelRight'],
  about:
    'How much fuel is left in each wing tank (left on top, right below), from E (empty) to F (full). Small ' +
    'airplanes usually keep fuel in both wings. The FAA handbook warns that these gauges only have to be ' +
    'accurate when they read empty, so pilots also look into the tanks before every flight.',
  options: {
    capacity: 26,        // a full tank, in `unit`
    unit: 'GAL',
    arcs: [],            // e.g. [{ from: 0, to: 3, color: 'yellow' }]
    lines: [{ at: 0, color: 'red' }],
  },
  draw(ctx, w, h, state, o) {
    const meter = (label, value) => ({
      label, value, min: 0, max: o.capacity, every: o.capacity / 8, major: o.capacity / 2,
      arcs: o.arcs, lines: o.lines, ends: ['E', 'F'],
    });
    drawTwin(ctx, w, h, `FUEL ${o.unit}`, [meter('LEFT', state.fuelLeft), meter('RIGHT', state.fuelRight)]);
  },
};
