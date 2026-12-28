// magnetos.js - the ignition (magneto) switch and key: OFF, R, L, BOTH, START.
//
// Reads state.magnetos (0 OFF, 1 R, 2 L, 3 BOTH, 4 START). Control: click the right half of the key to turn it
// clockwise, the left half to turn it back. A real key springs back from START to BOTH when let go; your simulator
// does that (the demo does it after the engine catches).

import { startDial, text, polar, num, clamp, roundRect, circle, COLORS } from '../draw/dial.js';

const POS = ['OFF', 'R', 'L', 'BOTH', 'START'];
const ANGLES = [-60, -30, 0, 30, 62];         // clock angles of the five positions
const RAD = Math.PI / 180;

const controls = [
  { id: 'key', label: 'Ignition key (click left / right half to turn)', kind: 'knob', x: 0, y: 6, r: 46,
    field: 'magnetos', values: [0, 1, 2, 3, 4] },
];

export default {
  type: 'magnetos',
  title: 'Magnetos / key',
  reads: ['magnetos'],
  about:
    'The ignition switch. An airplane engine has two independent ignition systems, each with its own magneto (a ' +
    'small generator that makes the spark, so the engine keeps running even if the battery dies) and its own spark ' +
    'plug in every cylinder. BOTH is used for flight; before takeoff the pilot checks R and L one at a time (the ' +
    'RPM drops a little on each). START works the starter motor and springs back to BOTH. OFF grounds the ' +
    'magnetos: a propeller should always be treated as live anyway.',
  options: {},
  controls,
  draw(ctx, w, h, state) {
    startDial(ctx, w, h);
    const v = clamp(Math.round(num(state.magnetos)), 0, 4);
    POS.forEach((p, i) => {
      const [x, y] = polar(76, ANGLES[i]);
      text(ctx, p, x, y + 4, p.length > 3 ? 13 : 16, i === v ? COLORS.airplane : COLORS.text, 800);
    });
    // key cylinder
    ctx.fillStyle = '#05070a'; circle(ctx, 40, 0, 6); ctx.fill();
    const g = ctx.createRadialGradient(-10, -6, 4, 0, 6, 38);
    g.addColorStop(0, '#d9dde1'); g.addColorStop(1, '#7d858d');
    ctx.fillStyle = g; circle(ctx, 36, 0, 6); ctx.fill();
    // the key, turned to its position
    ctx.save();
    ctx.translate(0, 6); ctx.rotate(ANGLES[v] * RAD);
    ctx.fillStyle = '#2b2f34'; roundRect(ctx, -9, -44, 18, 70, 6); ctx.fill();
    ctx.fillStyle = '#4a5058'; roundRect(ctx, -6, -40, 12, 62, 4); ctx.fill();
    ctx.fillStyle = COLORS.airplane; ctx.fillRect(-1.5, -38, 3, 14);
    ctx.restore();
    text(ctx, 'MAGNETOS', 0, 72, 11, COLORS.dim);
  },
};
