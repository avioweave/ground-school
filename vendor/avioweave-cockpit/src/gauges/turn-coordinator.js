// turn-coordinator.js - turn coordinator: how fast the airplane is turning, and whether the turn is "clean".
//
// Reads state.turnRate (degrees per second, + = turning right) and state.slip (the ball: -1 = all the way
// left, 0 = centered, +1 = all the way right).

import { startDial, tick, text, fine, clamp, num, circle, RIM, COLORS } from '../draw/dial.js';

const RAD = Math.PI / 180;

export default {
  type: 'turn-coordinator',
  title: 'Turn coordinator',
  reads: ['turnRate', 'slip'],
  about:
    'Shows how fast you are turning. When the little airplane\'s wing sits on the lower mark ("L" or "R"), the ' +
    'airplane turns 3 degrees each second: a full circle in 2 minutes, called a standard-rate turn. The ball ' +
    'below shows whether the turn is coordinated: ball centered = clean turn. If it slides, pilots "step on ' +
    'the ball" (press the rudder pedal on the ball\'s side). It does not show pitch.',
  options: {
    standardRate: 3,         // degrees per second marked by the "L"/"R" index (a 2-minute full circle)
    standardAngle: 20,       // how far the little airplane tilts at standard rate, in degrees
  },
  draw(ctx, w, h, state, o) {
    startDial(ctx, w, h);
    // index marks: level (90 / 270) and standard rate, on both sides
    for (const a of [90, 270]) tick(ctx, a, 14, 4, '#fff');
    for (const a of [90 + o.standardAngle, 270 - o.standardAngle]) tick(ctx, a, 14, 4, '#fff');
    text(ctx, 'L', -74, 44, 16);
    text(ctx, 'R', 74, 44, 16);
    fine(ctx, 'TURN COORDINATOR', 0, -50, 9);
    text(ctx, '2 MIN', 0, 72, 11, COLORS.dim);
    fine(ctx, 'NO PITCH INFORMATION', 0, 85, 7);

    // the little airplane, seen from behind, tilts with the turn rate (stops at 1.5x standard rate)
    const rate = clamp(num(state.turnRate) / o.standardRate, -1.5, 1.5);
    ctx.save();
    ctx.rotate(rate * o.standardAngle * RAD);
    ctx.fillStyle = '#fff';
    ctx.fillRect(-RIM * 0.7, -3, RIM * 1.4, 6);       // wings
    ctx.fillRect(-3, -18, 6, 15);                      // tail fin
    ctx.fillRect(-14, -14, 28, 4);                     // tail plane
    circle(ctx, 9); ctx.fill();                        // body
    ctx.restore();

    // the inclinometer: a curved glass tube with a black ball, at the bottom
    const tubeY = 40, tubeHalf = 34;
    ctx.fillStyle = '#d8d2b8';
    ctx.beginPath();
    ctx.moveTo(-tubeHalf, tubeY - 6);
    ctx.quadraticCurveTo(0, tubeY + 10, tubeHalf, tubeY - 6);
    ctx.lineTo(tubeHalf, tubeY + 8);
    ctx.quadraticCurveTo(0, tubeY + 24, -tubeHalf, tubeY + 8);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#000'; ctx.lineWidth = 1.5;
    for (const x of [-9, 9]) { ctx.beginPath(); ctx.moveTo(x, tubeY - 1); ctx.lineTo(x, tubeY + 17); ctx.stroke(); }
    const s = clamp(num(state.slip), -1, 1);
    const bx = s * (tubeHalf - 8);
    const by = tubeY + 8 - (s * s) * 7 ;                // the tube curves up at the ends
    ctx.fillStyle = '#111'; circle(ctx, 6.5, bx, by); ctx.fill();
  },
};
