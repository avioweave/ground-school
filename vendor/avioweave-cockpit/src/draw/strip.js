// strip.js - rows of labeled engine bars (the glass panel's engine strip). Shared by the engine-strip gauge and the
// MFD's optional strip down its left side, so both look the same.

import { textAt, num, clamp, color, COLORS } from './dial.js';

export const ROW_HEIGHT = 29;

// Made-up trainer ranges. { field, label, min, max, digits, bands: [{ from, to, color }] }
export const ENGINE_ROWS = [
  { field: 'rpm', label: 'RPM', min: 0, max: 3000, digits: 0, bands: [{ from: 2100, to: 2700, color: 'green' }, { from: 2700, to: 3000, color: 'red' }] },
  { field: 'manifold', label: 'MAN IN', min: 10, max: 35, digits: 1, bands: [{ from: 15, to: 25, color: 'green' }, { from: 30, to: 35, color: 'red' }] },
  { field: 'fuelFlow', label: 'FFLOW GPH', min: 0, max: 20, digits: 1, bands: [{ from: 3, to: 13, color: 'green' }] },
  { field: 'oilPressure', label: 'OIL PSI', min: 0, max: 120, digits: 0, bands: [{ from: 0, to: 25, color: 'red' }, { from: 60, to: 90, color: 'green' }, { from: 115, to: 120, color: 'red' }] },
  { field: 'oilTemp', label: 'OIL \u00b0F', min: 50, max: 250, digits: 0, bands: [{ from: 100, to: 245, color: 'green' }, { from: 245, to: 250, color: 'red' }] },
  { field: 'egt', label: 'EGT \u00b0F', min: 1000, max: 1700, digits: 0, bands: [] },
  { field: 'cht', label: 'CHT \u00b0F', min: 100, max: 500, digits: 0, bands: [{ from: 200, to: 435, color: 'green' }, { from: 480, to: 500, color: 'red' }] },
  { field: 'fuelLeft', label: 'FUEL L GAL', min: 0, max: 26, digits: 1, bands: [{ from: 0, to: 3, color: 'yellow' }] },
  { field: 'fuelRight', label: 'FUEL R GAL', min: 0, max: 26, digits: 1, bands: [{ from: 0, to: 3, color: 'yellow' }] },
  { field: 'volts', label: 'VOLTS', min: 16, max: 32, digits: 1, bands: [{ from: 25, to: 29, color: 'green' }] },
  { field: 'amps', label: 'AMPS', min: -60, max: 60, digits: 0, bands: [] },
];

// Draw the rows starting at (x, y), `w` units wide, `rowH` units per row.
export function drawStrip(ctx, x, y, w, rows, state, rowH = ROW_HEIGHT) {
  rows.forEach((r, i) => {
    const top = y + i * rowH, k = rowH / ROW_HEIGHT;
    const v = num(state[r.field]);
    textAt(ctx, r.label, x, top + 6 * k, 9 * Math.min(1, k * 1.1), COLORS.dim, 'left', 700);
    textAt(ctx, v.toFixed(r.digits ?? 0), x + w, top + 6 * k, 11 * Math.min(1, k * 1.1), COLORS.text, 'right', 700);
    const by = top + 15 * k, span = r.max - r.min || 1;
    const xFor = (val) => x + ((clamp(val, r.min, r.max) - r.min) / span) * w;
    ctx.fillStyle = '#2a2f36'; ctx.fillRect(x, by, w, 5);
    for (const b of r.bands || []) { ctx.fillStyle = color(b.color); ctx.fillRect(xFor(b.from), by, xFor(b.to) - xFor(b.from), 5); }
    const px = xFor(v);
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.moveTo(px, by + 6); ctx.lineTo(px - 4.5, by - 3); ctx.lineTo(px + 4.5, by - 3); ctx.closePath(); ctx.fill();
  });
}
