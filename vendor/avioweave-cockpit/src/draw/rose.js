// rose.js - a turning compass card (ticks every 5 degrees, N E S W and the tens), shared by the heading-style
// gauges: VOR, HSI, ADF and the glass panel's heading arc.

import { tick, text, polar } from './dial.js';

const RAD = Math.PI / 180;
const LABELS = { 0: 'N', 90: 'E', 180: 'S', 270: 'W' };

// Draw the card turned so that `top` (degrees) sits at 12 o'clock. Radii in dial units.
export function compassRose(ctx, top, { outer = 97, labelRadius = 70, size = 16, letterSize = 19, color = '#f2f2f2', every = 30 } = {}) {
  ctx.save();
  ctx.rotate(-top * RAD);
  for (let d = 0; d < 360; d += 5) tick(ctx, d, d % 10 ? 6 : 12, d % 30 ? 1.5 : 2.5, color, outer);
  for (let d = 0; d < 360; d += every) {
    const [x, y] = polar(labelRadius, d);
    ctx.save();
    ctx.translate(x, y); ctx.rotate(d * RAD);
    text(ctx, LABELS[d] || d / 10, 0, 0, LABELS[d] ? letterSize : size, color);
    ctx.restore();
  }
  ctx.restore();
}

// The course deviation bar with its dots: needle = -1..1 (+ = right), drawn along x, `half` = full-scale offset.
export function cdiDots(ctx, half, { y = 0, r = 3.2, color = '#f2f2f2', count = 5 } = {}) {
  ctx.strokeStyle = color; ctx.lineWidth = 1.6;
  for (let i = 1; i <= count; i++) {
    for (const s of [-1, 1]) { ctx.beginPath(); ctx.arc(s * (half * i) / count, y, r, 0, 2 * Math.PI); ctx.stroke(); }
  }
}

export { LABELS as CARDINALS };
