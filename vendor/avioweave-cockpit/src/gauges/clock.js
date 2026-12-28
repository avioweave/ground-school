// clock.js - an analog clock with a stopwatch.
//
// Reads state.time (seconds since midnight, local time). Pilots time legs of a flight and fuel with it.
// Control (0.2.0): the button at the upper right starts, stops and resets the stopwatch (state.timerRunning,
// timerStart, timerHold); the elapsed time shows in the small window as minutes:seconds.

import { startDial, tick, text, polar, needle, num, COLORS } from '../draw/dial.js';
import { drawControls } from '../draw/controls.js';

// Seconds on the stopwatch for a state.
export const elapsedOf = (s) => Math.max(0, s.timerRunning ? num(s.time) - num(s.timerStart) : num(s.timerHold));

const controls = [
  { id: 'stopwatch', label: 'Stopwatch: start / stop / reset', short: 'ET', kind: 'button', x: 84, y: -84, r: 12,
    lit: (s) => !!s.timerRunning,
    action: (s) => {
      if (s.timerRunning) return { timerRunning: 0, timerHold: elapsedOf(s) };             // stop
      if (num(s.timerHold) > 0) return { timerHold: 0, timerStart: num(s.time) };          // reset
      return { timerRunning: 1, timerStart: num(s.time) - num(s.timerHold) };              // start
    } },
];

export default {
  type: 'clock',
  title: 'Clock',
  reads: ['time', 'timerRunning', 'timerStart', 'timerHold'],
  about:
    'An ordinary clock with a stopwatch. Pilots use it to time things: how long until the next turn, how long the ' +
    'fuel has been burning, or a 2-minute standard-rate circle. Press the ET button (elapsed time, upper right) to ' +
    'start the stopwatch, again to stop it, and once more to reset it; the window shows minutes:seconds.',
  options: {
    seconds: true,      // show the second hand
  },
  controls,
  draw(ctx, w, h, state, o) {
    startDial(ctx, w, h);
    for (let i = 0; i < 60; i++) tick(ctx, i * 6, i % 5 ? 6 : 13, i % 5 ? 1.5 : 3);
    for (let n = 1; n <= 12; n++) text(ctx, n, ...polar(72, n * 30), 17);
    text(ctx, 'CLOCK', 0, -38, 10, COLORS.dim);
    // stopwatch window, low on the face where the hands only pass briefly
    const et = elapsedOf(state);
    const mm = Math.floor(et / 60) % 100, ss = Math.floor(et % 60);
    ctx.fillStyle = '#000'; ctx.fillRect(-26, 42, 52, 18);
    ctx.strokeStyle = COLORS.dim; ctx.lineWidth = 1; ctx.strokeRect(-26, 42, 52, 18);
    text(ctx, `${String(mm).padStart(2, '0')}:${String(ss).padStart(2, '0')}`, 0, 51.5, 12, state.timerRunning ? COLORS.airplane : COLORS.text);
    const t = ((num(state.time) % 86400) + 86400) % 86400;
    needle(ctx, ((t / 3600) % 12) * 30, 50, { width: 9, hub: 0 });          // hour hand
    needle(ctx, ((t / 60) % 60) * 6, 80, { width: 6, hub: 6 });             // minute hand
    if (o.seconds) needle(ctx, Math.floor(t % 60) * 6, 86, { width: 2, fill: COLORS.red, hub: 3 });
    drawControls(ctx, controls, state);
  },
};
