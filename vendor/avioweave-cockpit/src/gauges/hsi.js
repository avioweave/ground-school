// hsi.js - horizontal situation indicator: the heading indicator and the VOR/CDI in one picture.
//
// Reads state.heading (+ state.dgError unless slaved), state.headingBug, state.navCourse, state.navBearing,
// state.glideslope. The yellow course arrow turns with the card; its middle part (the deviation bar) slides
// sideways off course, so the picture looks like the airplane over the course line seen from above.
// Controls: CRS knob (lower left, state.navCourse) and HDG knob (lower right, state.headingBug).

import { startDial, text, fine, clamp, num, circle, roundRect, COLORS } from '../draw/dial.js';
import { compassRose, cdiDots } from '../draw/rose.js';
import { drawControls } from '../draw/controls.js';
import { cdi } from '../nav.js';

const RAD = Math.PI / 180;
const wrap = (d) => ((d % 360) + 360) % 360;
const COURSE = '#f2c230';

const controls = [
  { id: 'course', label: 'Course knob (CRS)', short: 'CRS', kind: 'knob', x: -84, y: 84, r: 13,
    field: 'navCourse', step: 1, bigStep: 10, wrap: 360 },
  { id: 'bug', label: 'Heading bug knob (HDG)', short: 'HDG', kind: 'knob', x: 84, y: 84, r: 13,
    field: 'headingBug', step: 1, bigStep: 10, wrap: 360,
    action: (s, i) => ({ headingBug: wrap(Math.round(Number.isFinite(s.headingBug) ? s.headingBug : num(s.heading)) + i.delta * (i.big ? 10 : 1)) }) },
];

export default {
  type: 'hsi',
  title: 'HSI',
  reads: ['heading', 'dgError', 'headingBug', 'navCourse', 'navBearing', 'glideslope'],
  about:
    'The horizontal situation indicator joins the heading indicator and the VOR needle into one map-like picture: ' +
    'the card shows your heading at the top, the yellow arrow is the course you set with the CRS knob, and its ' +
    'loose middle piece is the course line itself: if it sits to the right of the little airplane, the course is ' +
    'to your right. Many are "slaved" to a remote magnetic sensor, so they do not drift like a plain heading ' +
    'indicator. The orange bug (HDG knob) marks the heading for the autopilot to fly.',
  options: {
    slaved: true,       // true: card follows a remote compass (no drift); false: shows heading + dgError like a gyro
    fullScale: 10,
  },
  controls,
  draw(ctx, w, h, state, o) {
    startDial(ctx, w, h);
    const card = wrap(num(state.heading) + (o.slaved ? 0 : num(state.dgError)));
    compassRose(ctx, card, { outer: 97, labelRadius: 76, size: 13, letterSize: 15 });
    // heading bug on the rim
    if (Number.isFinite(state.headingBug)) {
      ctx.save(); ctx.rotate((state.headingBug - card) * RAD);
      ctx.fillStyle = COLORS.airplane;
      ctx.fillRect(-8, -99, 5, 9); ctx.fillRect(3, -99, 5, 9);
      ctx.restore();
    }
    // lubber line
    ctx.fillStyle = COLORS.airplane;
    ctx.beginPath(); ctx.moveTo(0, -86); ctx.lineTo(-6, -98); ctx.lineTo(6, -98); ctx.closePath(); ctx.fill();
    // course arrow, deviation bar, TO/FROM
    const course = num(state.navCourse);
    const nav = cdi(course, state.navBearing, o.fullScale);
    ctx.save();
    ctx.rotate((course - card) * RAD);
    cdiDots(ctx, 44, { y: 0, r: 3 });
    ctx.fillStyle = COURSE; ctx.strokeStyle = COURSE; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(0, -62); ctx.lineTo(0, -34); ctx.stroke();          // arrow shaft (head end)
    ctx.beginPath(); ctx.moveTo(0, -66); ctx.lineTo(-7, -54); ctx.lineTo(7, -54); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(0, 34); ctx.lineTo(0, 62); ctx.stroke();            // tail
    ctx.fillStyle = nav.toFrom ? COURSE : '#8a9096';
    ctx.fillRect(nav.needle * 44 - 2.5, -32, 5, 64);                                // the deviation bar
    if (nav.toFrom) {
      const up = nav.toFrom === 'TO';
      ctx.fillStyle = COLORS.text;
      ctx.beginPath(); ctx.moveTo(20, up ? -26 : 26); ctx.lineTo(14, up ? -16 : 16); ctx.lineTo(26, up ? -16 : 16); ctx.closePath(); ctx.fill();
    }
    ctx.restore();
    if (!nav.toFrom) {
      ctx.fillStyle = '#d42a2a'; roundRect(ctx, -48, -30, 30, 13, 2); ctx.fill();
      text(ctx, 'NAV', -33, -23.5, 9, '#fff', 800);
    }
    // the little airplane, fixed
    ctx.strokeStyle = COLORS.airplane; ctx.lineWidth = 3.5; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, -14); ctx.lineTo(0, 14); ctx.moveTo(-14, -2); ctx.lineTo(14, -2); ctx.moveTo(-6, 11); ctx.lineTo(6, 11);
    ctx.stroke(); ctx.lineCap = 'butt';
    // glideslope scale on the right
    if (Number.isFinite(state.glideslope)) {
      for (const d of [-2, -1, 1, 2]) { ctx.strokeStyle = COLORS.text; ctx.lineWidth = 1.4; circle(ctx, 2.6, 52, d * 14); ctx.stroke(); }
      const gy = -clamp(state.glideslope, -1, 1) * 28;
      ctx.fillStyle = '#3fdc6a';
      ctx.beginPath(); ctx.moveTo(46, gy); ctx.lineTo(56, gy - 6); ctx.lineTo(56, gy + 6); ctx.closePath(); ctx.fill();
    }
    fine(ctx, o.slaved ? 'SLAVED' : 'FREE GYRO', 0, 46, 7);
    drawControls(ctx, controls, state);
  },
};
