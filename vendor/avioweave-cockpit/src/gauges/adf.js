// adf.js - ADF (automatic direction finder): a needle that points at a radio beacon (an NDB).
//
// Reads state.adfBearing (relative bearing: degrees clockwise from the nose to the beacon; null = no signal) and
// state.adfCard (the card's setting). Control: the HDG knob (lower left) turns the card.

import { startDial, text, fine, num, circle, roundRect, COLORS } from '../draw/dial.js';
import { compassRose } from '../draw/rose.js';
import { drawControls } from '../draw/controls.js';

const RAD = Math.PI / 180;

const controls = [
  { id: 'card', label: 'Card knob (HDG): set your heading at the top', short: 'HDG', kind: 'knob', x: -84, y: 84, r: 13,
    field: 'adfCard', step: 1, bigStep: 10, wrap: 360 },
];

export default {
  type: 'adf',
  title: 'ADF',
  reads: ['adfBearing', 'adfCard'],
  about:
    'The needle points at a radio beacon on the ground (a non-directional beacon, NDB), measured from the nose: ' +
    'needle straight up = the beacon is dead ahead. With the card knob the pilot turns the card so the airplane\'s ' +
    'heading is at the top; then the needle\'s head reads the magnetic bearing TO the beacon and its tail the ' +
    'bearing FROM it. Thunderstorms and coastlines can bend it.',
  options: {},
  controls,
  draw(ctx, w, h, state) {
    startDial(ctx, w, h);
    compassRose(ctx, num(state.adfCard), { outer: 97, labelRadius: 76, size: 13, letterSize: 15 });
    ctx.fillStyle = COLORS.airplane;
    ctx.beginPath(); ctx.moveTo(0, -84); ctx.lineTo(-6, -96); ctx.lineTo(6, -96); ctx.closePath(); ctx.fill();
    fine(ctx, 'ADF', 0, 30, 10);
    // little airplane
    ctx.strokeStyle = COLORS.dim; ctx.lineWidth = 3; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, -12); ctx.lineTo(0, 12); ctx.moveTo(-12, -2); ctx.lineTo(12, -2); ctx.moveTo(-5, 10); ctx.lineTo(5, 10); ctx.stroke();
    ctx.lineCap = 'butt';
    if (Number.isFinite(state.adfBearing)) {
      ctx.save(); ctx.rotate(state.adfBearing * RAD);
      ctx.fillStyle = COLORS.airplane;
      ctx.beginPath(); ctx.moveTo(0, -80); ctx.lineTo(-8, -60); ctx.lineTo(-2.5, -60); ctx.lineTo(-2.5, 70); ctx.lineTo(2.5, 70); ctx.lineTo(2.5, -60); ctx.lineTo(8, -60); ctx.closePath(); ctx.fill();
      ctx.fillRect(-7, 64, 14, 5);
      ctx.restore();
      ctx.fillStyle = '#444b53'; circle(ctx, 6); ctx.fill();
    } else {
      ctx.fillStyle = '#d42a2a'; roundRect(ctx, -18, 40, 36, 14, 2); ctx.fill();
      text(ctx, 'NO SIG', 0, 47, 8, '#fff', 800);
    }
    drawControls(ctx, controls, state);
  },
};
