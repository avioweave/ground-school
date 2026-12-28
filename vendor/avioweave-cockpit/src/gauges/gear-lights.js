// gear-lights.js - landing gear position lights and the gear handle (retractable-gear airplanes).
//
// Reads state.gearNose, state.gearLeft, state.gearRight (1 = down and locked, 0 = up, in between = moving),
// state.gearHandle (1 = handle down) and state.master (the lights need power).
// Control: the gear handle (a wheel-shaped knob, as on real ones) toggles state.gearHandle; your simulator moves
// the gear itself. Unlit lamps are drawn as dark lenses (0.2.1: they used to be a dim green that read as "green").
// Exported for tests: where each lamp sits, in frame units.

import { startPanel, roundRect, circle, text, fine, num, COLORS } from '../draw/dial.js';
import { drawControls } from '../draw/controls.js';

const FW = 200, FH = 200;
export const LAMPS = { nose: [62, 52], left: [30, 120], right: [94, 120], transit: [39.5, 163] };   // transit: a corner of the lamp, clear of its label
const controls = [
  { id: 'handle', label: 'Gear handle (up / down)', short: '', kind: 'button', x: 160, y: 100, w: 44, h: 150,
    field: 'gearHandle', toggle: true, hidden: true },
];

export default {
  type: 'gear-lights',
  title: 'Landing gear',
  frame: { width: FW, height: FH },
  reads: ['gearNose', 'gearLeft', 'gearRight', 'gearHandle', 'master'],
  about:
    'On airplanes whose wheels fold up in flight: three green lights = all three wheels down and locked, ready to ' +
    'land. The red light shines while the gear is moving. No lights = gear up. The handle has a little wheel on ' +
    'its end so it can be found by touch; pilots check "three green" before every landing.',
  options: {},
  controls,
  draw(ctx, w, h, state) {
    startPanel(ctx, w, h, FW, FH, '#15181c');
    const power = num(state.master) > 0;
    const legs = [['NOSE', state.gearNose, 62, 52], ['LEFT', state.gearLeft, 30, 120], ['RIGHT', state.gearRight, 94, 120]];
    const moving = legs.some(([, v]) => num(v, 1) > 0.01 && num(v, 1) < 0.99);
    for (const [label, v, x, y] of legs) {
      const down = num(v, 1) >= 0.99;
      ctx.fillStyle = '#000'; circle(ctx, 17, x, y); ctx.fill();
      ctx.fillStyle = power && down ? '#3fdc6a' : '#1b1d1f'; circle(ctx, 13, x, y); ctx.fill();   // unlit = dark lens, not dim green
      fine(ctx, label, x, y + 26, 8, COLORS.dim);
    }
    // in-transit light
    ctx.fillStyle = '#000'; roundRect(ctx, 34, 158, 56, 22, 3); ctx.fill();
    ctx.fillStyle = power && moving ? '#ff3b30' : '#1f1b1b'; roundRect(ctx, 37, 161, 50, 16, 2); ctx.fill();
    text(ctx, 'IN TRANSIT', 62, 169, 7, power && moving ? '#111' : '#5b5050', 800);
    fine(ctx, 'GEAR', 62, 16, 10);
    // the handle: slot, lever and wheel
    const handleDown = num(state.gearHandle, 1) >= 0.5;
    ctx.fillStyle = '#05070a'; roundRect(ctx, 152, 34, 16, 132, 6); ctx.fill();
    text(ctx, 'UP', 160, 22, 10, COLORS.text, 700);
    text(ctx, 'DN', 160, 180, 10, COLORS.text, 700);
    const hy = handleDown ? 148 : 52;
    ctx.strokeStyle = '#c7ccd1'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(160, 100); ctx.lineTo(160, hy); ctx.stroke();
    ctx.fillStyle = '#e8e8e8'; circle(ctx, 14, 160, hy); ctx.fill();
    ctx.fillStyle = '#5b636c'; circle(ctx, 6, 160, hy); ctx.fill();
    drawControls(ctx, controls, state);
  },
};
