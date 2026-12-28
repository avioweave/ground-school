// controls.js - draws the knobs, buttons and switches a gauge declares in its `controls` list (see
// gauges/registry.js), so what you see is exactly where a click lands. Call drawControls() at the end of a gauge's
// draw(), with the canvas still in the gauge's own units.

import { circle, roundRect, text, fine, COLORS } from './dial.js';

const RAD = Math.PI / 180;

// A round knurled knob, like an altimeter's pressure-setting knob. `turn` (degrees) spins the grip marks a
// little with the value, so you can see it move.
export function drawKnob(ctx, x, y, r, { turn = 0, label = '', labelSide = 'below' } = {}) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = '#05070a'; circle(ctx, r + 1.5); ctx.fill();               // shadow ring
  const g = ctx.createRadialGradient(-r * 0.35, -r * 0.4, r * 0.1, 0, 0, r);
  g.addColorStop(0, '#5a626c'); g.addColorStop(1, '#23282e');
  ctx.fillStyle = g; circle(ctx, r); ctx.fill();
  ctx.rotate(turn * RAD);
  ctx.strokeStyle = '#121519'; ctx.lineWidth = Math.max(0.8, r * 0.09);
  for (let a = 0; a < 360; a += 30) {                                          // grip ridges around the edge
    const c = Math.cos(a * RAD), s = Math.sin(a * RAD);
    ctx.beginPath(); ctx.moveTo(c * r * 0.72, s * r * 0.72); ctx.lineTo(c * r * 0.98, s * r * 0.98); ctx.stroke();
  }
  ctx.strokeStyle = '#e8e8e8'; ctx.lineWidth = Math.max(1, r * 0.14);         // index line
  ctx.beginPath(); ctx.moveTo(0, -r * 0.2); ctx.lineTo(0, -r * 0.7); ctx.stroke();
  ctx.restore();
  if (label) fine(ctx, label, x, labelSide === 'above' ? y - r - 7 : y + r + 7, 7, COLORS.dim);
}

// A push button with a label; `lit` lights its little bar (green by default), like an autopilot mode key.
export function drawButton(ctx, x, y, w, h, label, { lit = false, color = '#3fdc6a', size } = {}) {
  ctx.fillStyle = '#05070a'; roundRect(ctx, x - w / 2 - 1, y - h / 2 - 1, w + 2, h + 2, 4); ctx.fill();
  ctx.fillStyle = '#2b3138'; roundRect(ctx, x - w / 2, y - h / 2, w, h, 3); ctx.fill();
  ctx.fillStyle = lit ? color : '#14181c';
  ctx.fillRect(x - w * 0.3, y - h / 2 + 3, w * 0.6, Math.max(2, h * 0.12));
  text(ctx, label, x, y + h * 0.1, size ?? Math.min(h * 0.42, (w * 1.6) / Math.max(2, label.length)), '#e6e9ec', 700);
}

// A toggle switch seen from the front: a lever up (on) or down (off), label above.
export function drawSwitch(ctx, x, y, w, h, label, on) {
  const u = Math.min(w, h * 0.8);
  ctx.fillStyle = '#0b0d10'; roundRect(ctx, x - u * 0.22, y - h * 0.18, u * 0.44, h * 0.36, 3); ctx.fill();
  ctx.fillStyle = '#9aa4ae'; circle(ctx, u * 0.12, x, y); ctx.fill();
  const tipY = on ? y - h * 0.32 : y + h * 0.32;
  ctx.strokeStyle = '#d7dce1'; ctx.lineCap = 'round'; ctx.lineWidth = u * 0.11;
  ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, tipY); ctx.stroke();
  ctx.lineCap = 'butt';
  ctx.fillStyle = '#f2f2f2'; circle(ctx, u * 0.1, x, tipY); ctx.fill();
  if (label) {
    // long labels go on two lines ("FUEL PUMP" -> FUEL / PUMP), all at one size so the row looks even
    const words = String(label).split(' ');
    const lines = words.length > 1 && label.length > 6 ? [words.slice(0, -1).join(' '), words[words.length - 1]] : [label];
    const size = Math.min(10, (w * 1.6) / Math.max(5, ...lines.map((l) => l.length)));
    lines.forEach((l, i) => text(ctx, l, x, y - h * 0.5 - 2 - (lines.length - 1 - i) * (size + 1), size, COLORS.text, 700));
  }
  text(ctx, on ? 'ON' : 'OFF', x, y + h * 0.5 + 3, 8, on ? '#3fdc6a' : COLORS.dim, 700);
}

// Draw every control of a gauge in its declared spot.
export function drawControls(ctx, controls, state = {}) {
  for (const c of controls) {
    if (c.hidden) continue;
    const lit = typeof c.lit === 'function' ? !!c.lit(state) : false;
    if (c.kind === 'knob') {
      const v = c.field && Number.isFinite(state[c.field]) ? state[c.field] : 0;
      drawKnob(ctx, c.x, c.y, c.r ?? 10, { turn: (v / (c.step || 1)) * 15, label: c.short ?? '' });
    } else if (c.kind === 'switch') {
      drawSwitch(ctx, c.x, c.y, c.w ?? 30, c.h ?? 40, c.short ?? c.label, lit);
    } else if (c.kind === 'button') {
      drawButton(ctx, c.x, c.y, c.w ?? (c.r ?? 8) * 2, c.h ?? (c.r ?? 8) * 2, c.short ?? '', { lit });
    }
  }
}
