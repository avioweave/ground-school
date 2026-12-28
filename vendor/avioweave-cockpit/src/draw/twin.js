// twin.js - two small half-moon meters stacked inside one round gauge (fuel left/right, oil temp/pressure).
//
// Trick: each little meter is drawn with the same helpers as a big dial, just moved down/up and shrunk,
// so it gets ticks, colored arcs and a needle for free.

import { startDial, ticks, markings, needle, text, angleFor, COLORS } from './dial.js';

// Where things go, in dial units (rim = 100). Exported so a test can check that nothing overlaps:
// the bottom meter's needle swings up toward the top meter's label, so that label must stay below the
// needle's highest tip (pivot - needle * scale). The needles have no tail, so they never poke down into
// their own label either.
export const TWIN = {
  pivots: [2, 78],      // y of the top meter's pivot, then of the bottom one
  scale: 0.62,          // each meter is a full dial shrunk to 62 %
  sweep: 60,            // needles swing from -60 to +60 degrees (10 to 2 o'clock)
  needle: 80,           // needle length before shrinking (a bit shorter than the ticks at 97)
  labelY: 18,           // label center under the pivot, before shrinking
  labelSize: 16,
};

// meters: two objects { label, value, min, max, every, major, arcs, lines, ends: ['E', 'F'] }
export function drawTwin(ctx, w, h, title, meters) {
  startDial(ctx, w, h);
  text(ctx, title, 0, -84, 10, COLORS.dim);
  meters.slice(0, 2).forEach((m, i) => {
    ctx.save();
    ctx.translate(0, TWIN.pivots[i]);
    ctx.scale(TWIN.scale, TWIN.scale);
    const scale = { min: m.min, max: m.max, start: -TWIN.sweep, end: TWIN.sweep };
    markings(ctx, scale, m.arcs, m.lines);
    ticks(ctx, scale, { every: m.every, major: m.major, label: () => '' });
    if (m.ends) {                                   // words or numbers at both ends of the scale
      text(ctx, m.ends[0], -80, -10, 18);         // below the needle's 10 and 2 o'clock end stops,
      text(ctx, m.ends[1], 80, -10, 18);          // so a needle at empty/full never sits on the word
    }
    text(ctx, m.label, 0, TWIN.labelY, TWIN.labelSize, COLORS.dim);   // under the pivot: its own needle never goes there
    needle(ctx, angleFor(m.value, scale), TWIN.needle, { width: 8, hub: 9, tail: 0 });
    ctx.restore();
  });
}
