// heading.js - heading indicator (directional gyro): which way the nose points, as a compass direction.
//
// Reads state.heading (the airplane's magnetic heading, degrees: 0 = north, 90 = east), state.dgError (how far the
// gyro's card has drifted, degrees; the card shows heading + dgError) and, if given, state.headingBug.
// Controls (0.2.0): the align knob (lower left) turns the card to match the magnetic compass (state.dgError);
// the heading-bug knob (lower right) moves the orange bug (state.headingBug).

import { startDial, tick, text, polar, num, COLORS } from '../draw/dial.js';
import { drawControls } from '../draw/controls.js';

const RAD = Math.PI / 180;
const RIM_TOP = 82;   // tip of the lubber-line triangle, just inside the tick marks
const LABELS = { 0: 'N', 90: 'E', 180: 'S', 270: 'W' };
const wrap = (d) => ((d % 360) + 360) % 360;

const controls = [
  { id: 'align', label: 'Align knob: turn the card to match the magnetic compass', short: 'PUSH', kind: 'knob',
    x: -84, y: 84, r: 13, field: 'dgError', step: 1, bigStep: 10,
    action: (s, i) => ({ dgError: Math.round((num(s.dgError) + i.delta * (i.big ? 10 : 1)) * 10) / 10 }) },
  { id: 'bug', label: 'Heading bug knob', short: 'HDG', kind: 'knob', x: 84, y: 84, r: 13,
    field: 'headingBug', step: 1, bigStep: 10, wrap: 360,
    action: (s, i) => ({ headingBug: wrap(Math.round(Number.isFinite(s.headingBug) ? s.headingBug : num(s.heading) + num(s.dgError)) + i.delta * (i.big ? 10 : 1)) }) },
];

export default {
  type: 'heading',
  title: 'Heading indicator',
  reads: ['heading', 'dgError', 'headingBug'],
  about:
    'Which way the nose points: read the number under the line at the top. N = north (0), E = east (90), ' +
    'S = south (180), W = west (270); the other numbers drop a zero (12 = 120 degrees). It is a gyroscope: steady ' +
    'in turns, where the magnetic compass swings, but it does not know where north is and slowly drifts. So after ' +
    'starting the engine (and again before takeoff) the pilot reads the magnetic compass while sitting still or ' +
    'taxiing straight and turns the knob at the lower left until this card matches it, then checks it about every ' +
    '15 minutes in straight, level, steady flight. The orange marker is the heading bug (knob at the lower right).',
  options: {},
  controls,
  draw(ctx, w, h, state) {
    startDial(ctx, w, h);
    const card = num(state.heading) + num(state.dgError);   // what the drifting gyro shows

    // the compass card turns: when you fly east (90), the card turns left so "E" is at the top
    ctx.save();
    ctx.rotate(-card * RAD);
    for (let d = 0; d < 360; d += 5) tick(ctx, d, d % 10 ? 6 : 12, d % 30 ? 1.5 : 2.5);
    for (let d = 0; d < 360; d += 30) {
      const [x, y] = polar(70, d);
      ctx.save();
      ctx.translate(x, y); ctx.rotate(d * RAD);          // letters stand up along the rim
      text(ctx, LABELS[d] || d / 10, 0, 0, LABELS[d] ? 20 : 16);
      ctx.restore();
    }
    if (Number.isFinite(state.headingBug)) {
      ctx.save();
      ctx.rotate(state.headingBug * RAD);
      ctx.fillStyle = COLORS.airplane;
      ctx.fillRect(-7, -99, 14, 8);
      ctx.restore();
    }
    ctx.restore();

    // fixed parts: the lubber line (the mark you read under) and a little airplane pointing up
    ctx.fillStyle = COLORS.airplane;
    ctx.beginPath(); ctx.moveTo(0, -RIM_TOP); ctx.lineTo(-6, -RIM_TOP - 12); ctx.lineTo(6, -RIM_TOP - 12); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = COLORS.airplane; ctx.lineWidth = 4; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, -28); ctx.lineTo(0, 26);         // body
    ctx.moveTo(-26, -2); ctx.lineTo(26, -2);       // wings
    ctx.moveTo(-10, 20); ctx.lineTo(10, 20);       // tail
    ctx.stroke();
    ctx.lineCap = 'butt';
    drawControls(ctx, controls, state);
  },
};
