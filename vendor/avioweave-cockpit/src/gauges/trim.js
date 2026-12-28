// trim.js - trim position indicators: elevator, rudder and aileron trim, each with its own knob.
//
// Reads state.elevatorTrim (+ = nose up), state.rudderTrim (+ = nose right) and state.aileronTrim (+ = right wing
// down), each -1 .. +1. Trim tabs hold a control surface where the pilot wants it, so their hands and feet can
// relax. Controls: the three knobs (0.05 a click, Shift: 0.25).

import { startPanel, text, textAt, fine, clamp, num, COLORS } from '../draw/dial.js';
import { drawControls } from '../draw/controls.js';

const FW = 232, FH = 200;
const knob = (id, field, label, short, x, y) => ({ id, label, short, kind: 'knob', x, y, r: 11, field, step: 0.05, bigStep: 0.25, min: -1, max: 1 });
const controls = [
  knob('elevator', 'elevatorTrim', 'Elevator trim', 'ELEV', 34, 176),
  knob('aileron', 'aileronTrim', 'Aileron trim', '', 214, 78),
  knob('rudder', 'rudderTrim', 'Rudder trim', '', 214, 150),
];

function pointerDown(ctx, x, y) {       // a triangle pointing down at a horizontal scale
  ctx.fillStyle = COLORS.airplane;
  ctx.beginPath(); ctx.moveTo(x, y + 2); ctx.lineTo(x - 7, y - 10); ctx.lineTo(x + 7, y - 10); ctx.closePath(); ctx.fill();
}

function horizontal(ctx, label, value, y, left, right) {
  const x0 = 88, x1 = 176, mid = (x0 + x1) / 2;
  text(ctx, label, mid, y - 22, 11, COLORS.dim, 700);
  ctx.strokeStyle = COLORS.text; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x1, y); ctx.stroke();
  for (let i = 0; i <= 8; i++) {
    const x = x0 + (i / 8) * (x1 - x0), big = i % 4 === 0;
    ctx.lineWidth = big ? 2 : 1; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y + (big ? 10 : 6)); ctx.stroke();
  }
  textAt(ctx, left, x0 - 6, y + 4, 11, COLORS.text, 'right', 700);
  textAt(ctx, right, x1 + 5, y + 4, 11, COLORS.text, 'left', 700);
  pointerDown(ctx, mid + clamp(num(value), -1, 1) * (x1 - x0) / 2, y);
}

export default {
  type: 'trim',
  title: 'Trim',
  frame: { width: FW, height: FH },
  reads: ['elevatorTrim', 'rudderTrim', 'aileronTrim'],
  about:
    'Trim tabs are small hinged strips on the control surfaces that hold them where the pilot wants, so they don\'t ' +
    'have to keep pushing. Elevator trim (left) is set for takeoff before the flight and changed with every change ' +
    'of speed. Rudder trim fights the single-engine airplane\'s LEFT-TURNING TENDENCY: at high power and low speed ' +
    '(takeoff and climb) the engine\'s torque, the propeller\'s spiral slipstream hitting the left side of the fin, ' +
    'P-factor (the descending right blade bites harder at high angles of attack) and gyroscopic precession all yaw ' +
    'the nose left. The ball slides right; the pilot holds right rudder ("step on the ball") or sets right rudder ' +
    'trim. Aileron trim (where fitted) evens out uneven fuel or passengers.',
  options: {},
  controls,
  draw(ctx, w, h, state) {
    startPanel(ctx, w, h, FW, FH, '#15181c');
    fine(ctx, 'TRIM', FW / 2, 14, 9);
    // elevator: vertical scale, nose down at the top (like the trim wheel turned forward)
    const x = 34, y0 = 40, y1 = 140, mid = (y0 + y1) / 2;
    ctx.strokeStyle = COLORS.text; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x, y0); ctx.lineTo(x, y1); ctx.stroke();
    for (let i = 0; i <= 8; i++) {
      const y = y0 + (i / 8) * (y1 - y0), big = i % 4 === 0;
      ctx.lineWidth = big ? 2 : 1; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + (big ? 10 : 6), y); ctx.stroke();
    }
    ctx.fillStyle = 'rgba(47,178,74,0.55)'; ctx.fillRect(x - 6, mid + 4, 4, 16);          // takeoff range
    text(ctx, 'NOSE DN', x + 8, y0 - 12, 9, COLORS.text, 700);
    text(ctx, 'NOSE UP', x + 8, y1 + 12, 9, COLORS.text, 700);
    fine(ctx, 'T/O', x - 14, mid + 12, 7);
    const py = mid + clamp(num(state.elevatorTrim), -1, 1) * (y1 - y0) / 2;
    ctx.fillStyle = COLORS.airplane;
    ctx.beginPath(); ctx.moveTo(x + 2, py); ctx.lineTo(x + 16, py - 7); ctx.lineTo(x + 16, py + 7); ctx.closePath(); ctx.fill();
    horizontal(ctx, 'AILERON', state.aileronTrim, 78, 'L', 'R');
    horizontal(ctx, 'RUDDER', state.rudderTrim, 150, 'L', 'R');
    drawControls(ctx, controls, state);
  },
};
