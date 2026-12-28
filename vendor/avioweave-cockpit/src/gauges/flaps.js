// flaps.js - flap position indicator: how far the wing flaps are lowered.
//
// Reads state.flaps (degrees: 0 = up). The detent marks (the positions the flap lever clicks into) come
// from options.

import { startDial, text, clamp, num, COLORS } from '../draw/dial.js';

const RAD = Math.PI / 180;

export default {
  type: 'flaps',
  title: 'Flaps',
  reads: ['flaps'],
  about:
    'How far the flaps are down. Flaps are hinged panels at the back of the wings. Lowering them lets the ' +
    'airplane fly slower without stalling (and adds drag), which helps for landing and some takeoffs. Up (0) ' +
    'for normal flying; lowered in steps, usually 10, 20 and 30 degrees. They may only be lowered at speeds ' +
    'inside the white arc on the airspeed indicator.',
  options: {
    detents: [0, 10, 20, 30],   // degrees; the last one is "full"
  },
  draw(ctx, w, h, state, o) {
    startDial(ctx, w, h);
    const max = Math.max(...o.detents, 1);
    const f = clamp(num(state.flaps), 0, max);
    text(ctx, 'FLAPS', 0, -66, 13, COLORS.dim);

    // a wing seen from the side; the flap at its back edge tilts down by the real angle
    const hingeX = 18, hingeY = -8;
    ctx.fillStyle = '#cfd6dd';
    ctx.beginPath();
    ctx.moveTo(-70, hingeY); ctx.quadraticCurveTo(-66, -26, -30, -26);
    ctx.lineTo(hingeX, -18); ctx.lineTo(hingeX, hingeY + 2); ctx.closePath(); ctx.fill();
    ctx.save();
    ctx.translate(hingeX, hingeY - 4);
    ctx.rotate(f * RAD);
    ctx.fillStyle = COLORS.airplane;
    ctx.beginPath(); ctx.moveTo(0, -6); ctx.lineTo(46, -1); ctx.lineTo(46, 1); ctx.lineTo(0, 6); ctx.closePath(); ctx.fill();
    ctx.restore();

    // scale along the bottom: one mark per detent, a pointer under the current position
    const x0 = -60, x1 = 60, y = 52;
    const xFor = (deg) => x0 + (deg / max) * (x1 - x0);
    ctx.strokeStyle = COLORS.text; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x1, y); ctx.stroke();
    for (const d of o.detents) {
      ctx.beginPath(); ctx.moveTo(xFor(d), y - 8); ctx.lineTo(xFor(d), y); ctx.stroke();
      text(ctx, d === 0 ? 'UP' : d, xFor(d), y - 18, 11);
    }
    ctx.fillStyle = COLORS.airplane;
    ctx.beginPath(); ctx.moveTo(xFor(f), y + 2); ctx.lineTo(xFor(f) - 6, y + 14); ctx.lineTo(xFor(f) + 6, y + 14); ctx.closePath(); ctx.fill();
    text(ctx, `${Math.round(f)}\u00b0`, 0, 80, 14);
  },
};
