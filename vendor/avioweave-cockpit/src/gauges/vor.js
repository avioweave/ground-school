// vor.js - VOR indicator with a course deviation needle (CDI) and an OBS knob.
//
// Reads state.navCourse (the course set with the OBS knob), state.navBearing (bearing from the airplane to the VOR
// station; null = no signal) and state.glideslope (null = none). The needle and the TO/FROM flag are worked out
// from those with cdi() in src/nav.js, the way the receiver does it.
// Control: the OBS (omni bearing selector) knob at the lower left turns the course card (state.navCourse).

import { startDial, text, fine, clamp, num, circle, roundRect, COLORS } from '../draw/dial.js';
import { compassRose, cdiDots } from '../draw/rose.js';
import { drawControls } from '../draw/controls.js';
import { cdi } from '../nav.js';

const controls = [
  { id: 'obs', label: 'OBS knob: set the course', short: 'OBS', kind: 'knob', x: -84, y: 84, r: 13,
    field: 'navCourse', step: 1, bigStep: 10, wrap: 360 },
];

export default {
  type: 'vor',
  title: 'VOR / CDI',
  reads: ['navCourse', 'navBearing', 'glideslope'],
  about:
    'Navigation by radio beacons called VORs. Turn the OBS knob (lower left) to the course you want to fly to or ' +
    'from the station; it shows at the top. The vertical needle then shows where that course line is: needle right ' +
    '= the course is to your right, so turn toward the needle. Each dot is 2 degrees off course. TO or FROM says ' +
    'whether that course takes you toward the station or away from it; the red OFF flag means no usable signal. ' +
    'The needle does not care which way the nose points, only where the airplane is.',
  options: {
    fullScale: 10,      // degrees off course for the needle all the way over (5 dots of 2 degrees)
  },
  controls,
  draw(ctx, w, h, state, o) {
    startDial(ctx, w, h);
    const course = num(state.navCourse);
    compassRose(ctx, course, { outer: 97, labelRadius: 76, size: 13, letterSize: 15 });
    // course index at the top, reciprocal at the bottom
    ctx.fillStyle = COLORS.airplane;
    ctx.beginPath(); ctx.moveTo(0, -84); ctx.lineTo(-7, -96); ctx.lineTo(7, -96); ctx.closePath(); ctx.fill();
    ctx.fillStyle = COLORS.dim;
    ctx.beginPath(); ctx.moveTo(0, 84); ctx.lineTo(-5, 94); ctx.lineTo(5, 94); ctx.closePath(); ctx.fill();
    // inner face
    ctx.fillStyle = '#0b0d10'; circle(ctx, 62); ctx.fill();
    const nav = cdi(course, state.navBearing, o.fullScale);
    cdiDots(ctx, 50, { y: 0 });
    ctx.fillStyle = COLORS.text; circle(ctx, 3); ctx.fill();
    // TO / FROM triangle and OFF flag
    if (nav.toFrom) {
      const up = nav.toFrom === 'TO';
      ctx.fillStyle = COLORS.text;
      ctx.beginPath();
      ctx.moveTo(30, up ? -30 : 30); ctx.lineTo(22, up ? -18 : 18); ctx.lineTo(38, up ? -18 : 18); ctx.closePath(); ctx.fill();
      text(ctx, nav.toFrom, 30, up ? -8 : 8, 9, COLORS.text);
    } else {
      ctx.fillStyle = '#d42a2a'; roundRect(ctx, 14, -26, 32, 14, 2); ctx.fill();
      text(ctx, 'OFF', 30, -19, 10, '#fff', 800);
    }
    fine(ctx, 'NAV', -30, -22, 9);
    // glideslope needle (horizontal), only when there is one
    if (Number.isFinite(state.glideslope)) {
      const gy = -clamp(state.glideslope, -1, 1) * 44;
      ctx.fillStyle = COLORS.text; ctx.fillRect(-52, gy - 1.6, 104, 3.2);
    }
    // the needle hangs from the top of the inner face and swings left/right
    ctx.save();
    circle(ctx, 62); ctx.clip();
    const x = nav.needle * 50;
    ctx.fillStyle = nav.toFrom ? COLORS.text : '#8a9096';
    ctx.fillRect(x - 2, -60, 4, 120);
    ctx.restore();
    drawControls(ctx, controls, state);
  },
};
